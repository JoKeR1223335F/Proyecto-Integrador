#!/usr/bin/env bash
set -euo pipefail
umask 077

cd "$(dirname "${BASH_SOURCE[0]}")/.."
raiz="$PWD"
estado="$raiz/.run"
jar="$estado/viajo.jar"
pid_archivo="$estado/viajo.pid"
puerto_app="${VIAJO_PORT:-8080}"
puerto_gestion="${VIAJO_MANAGEMENT_PORT:-8081}"
salud="http://127.0.0.1:$puerto_gestion/actuator/health/readiness"
mkdir -p "$estado"
exec 9>"$estado/despliegue.lock"
flock -n 9 || { echo "Ya hay otra operación de despliegue." >&2; exit 1; }

en_ejecucion() {
  [[ -r "$pid_archivo" ]] || return 1
  read -r pid < "$pid_archivo"
  [[ "$pid" =~ ^[1-9][0-9]+$ && -r "/proc/$pid/cmdline" ]] || return 1
  grep -zFxq -- "$jar" "/proc/$pid/cmdline"
}

detener() {
  if en_ejecucion; then
    kill -TERM "$pid"
    for ((intento=0; intento<30; intento++)); do
      if ! en_ejecucion; then break; fi
      sleep 1
    done
    if en_ejecucion; then
      echo "La aplicación no terminó; revisa $estado/viajo.log." >&2
      return 1
    fi
  fi
  rm -f -- "$pid_archivo"
}

comprobar_puertos() {
  local puerto
  for puerto in "$puerto_app" "$puerto_gestion"; do
    if [[ ! "$puerto" =~ ^[1-9][0-9]{0,4}$ ]] || (( puerto > 65535 )); then
      echo "Puerto inválido: $puerto" >&2
      return 1
    fi
    if [[ -n "$(ss -Hltn "sport = :$puerto")" ]]; then
      echo "El puerto $puerto ya está ocupado; no se inició otra instancia." >&2
      return 1
    fi
  done
}

desplegar() {
  if [[ "$puerto_app" == "$puerto_gestion" ]]; then
    echo "La aplicación y la gestión deben usar puertos diferentes." >&2
    return 1
  fi
  if ! en_ejecucion; then comprobar_puertos; fi
  if [[ ! -f .env.local ]]; then
    printf 'VIAJO_ADMIN_PASSWORD=%s\n' "$(openssl rand -hex 24)" > .env.local
    echo "Credencial inicial generada en .env.local (archivo privado)."
  fi
  if [[ ! -f docker/.env ]]; then
    install -m 600 docker/env-example docker/.env
  fi
  docker compose --env-file docker/.env -f docker/docker-compose.yml up -d --wait postgres

  echo "Verificando y empaquetando con Maven…"
  ./mvnw -B clean verify
  shopt -s nullglob
  local artefactos=(target/Proyecto-Viajo-*.jar)
  if (( ${#artefactos[@]} != 1 )); then
    echo "Se esperaba un único JAR ejecutable en target/." >&2
    return 1
  fi
  install -m 600 "${artefactos[0]}" "$estado/viajo.nuevo.jar"
  detener
  comprobar_puertos
  if [[ -f "$jar" ]]; then cp -p -- "$jar" "$estado/viajo.anterior.jar"; fi
  mv -f -- "$estado/viajo.nuevo.jar" "$jar"

  echo "Iniciando la aplicación Java y comprobando su disponibilidad…"
  # El proceso Java no debe conservar el bloqueo del script.
  nohup java -jar "$jar" > "$estado/viajo.log" 2>&1 < /dev/null 9>&- &
  printf '%s\n' "$!" > "$pid_archivo"
  for ((intento=0; intento<60; intento++)); do
    if curl --fail --silent --max-time 2 "$salud" > /dev/null && en_ejecucion; then
      echo "VIAJO listo en http://127.0.0.1:$puerto_app/"
      return
    fi
    if ! kill -0 "$(cat "$pid_archivo")" 2>/dev/null; then break; fi
    sleep 1
  done
  detener
  echo "No se alcanzó el estado listo. Consulta $estado/viajo.log." >&2
  return 1
}

case "${1:-deploy}" in
  deploy) desplegar ;;
  stop) detener ;;
  status)
    if en_ejecucion; then
      curl --fail --silent --show-error --max-time 3 "$salud"
      echo
    else
      echo "VIAJO detenido."
      exit 1
    fi
    ;;
  *) echo "Uso: bash deploy/viajo.sh [deploy|status|stop]" >&2; exit 2 ;;
esac
