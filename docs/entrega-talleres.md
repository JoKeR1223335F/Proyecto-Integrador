# Entrega de VIAJO: pruebas, seguridad, despliegue y monitoreo

Los porcentajes **60 %, 70 % y 80 %** corresponden a los hitos solicitados por la rúbrica. No son porcentajes de cobertura ni una calificación asignada.

**Verificación local — 05/12/2026:** Maven completó 35 pruebas (24 unitarias y 11 de integración), sin fallos. En Firefox se comprobó la activación y edición del perfil de visitante, la identificación del autor de los comentarios y el retiro y aviso tras moderar contenido. El JAR respondió con `UP` en vitalidad y disponibilidad; Prometheus comprobó el destino `viajo` con `up=1` y cargó cuatro reglas de alerta.

## Taller de Testing — avance al 60 %

**Entorno:** Java 21, PostgreSQL 17 y Maven Wrapper. Las pruebas de integración crean un esquema PostgreSQL exclusivo, aplican Liquibase completo y eliminan ese esquema al terminar. Los datos de la aplicación quedan fuera de la suite.

```bash
docker compose --env-file docker/.env -f docker/docker-compose.yml up -d --wait postgres
./mvnw -B clean verify
```

| Tipo | Qué verifica | Evidencia |
| --- | --- | --- |
| Unitaria, JUnit y Mockito | Contratos de los DAO de categorías, estados y motivos de rechazo | `src/test/java/com/example/Proyecto_Viajo/dao/impl/` |
| Integración, MockMvc y PostgreSQL | Registro, sesión, edición de perfil, preferencias, formularios de catálogo, visitantes y reglas de persistencia | `src/test/java/com/example/Proyecto_Viajo/ViajoIntegracionTest.java` |
| Regresión de contenido | Alta pública en estado pendiente → rechazo → retiro del contenido y notificación privada; corrección de portada y filtro por destino | Misma suite, con datos de prueba |
| Sintaxis y ejecución | Verificación de JavaScript con `node --check` y comprobación de disponibilidad del JAR contra PostgreSQL | `target/surefire-reports/` y `.run/viajo.log` tras desplegar |

Casos de frontera: fecha de nacimiento omitida y futura, código de turismo equivalente ya existente, operación sin sesión y archivo con extensión de imagen cuyo contenido no corresponde al formato. Los informes Surefire incluyen resultado, duración y clase de cada caso. El flujo de GitHub Actions conserva esos informes y publica el JAR solo cuando pasa la verificación.

**Recorrido de la moderación:** en **Mi perfil → Activar perfil de visitante**, el usuario selecciona su tipo de turismo y puede completar sus datos de contacto. Luego puede compartir una experiencia desde **Publicaciones → Crear publicación** y publicar comentarios desde **Destinos → Ver detalles**. Los comentarios identifican al autor por su nombre de usuario. Ambos contenidos están visibles mientras esperan revisión. En **Gestión → Moderaciones**, al rechazar un comentario se retira solo ese comentario; al rechazar una publicación se retira también su conversación del sitio público. El autor del contenido rechazado recibe el aviso en **Mensajes**. Gestión conserva los registros y sus estados.

## Taller de Pruebas de Seguridad — avance al 70 %

**Alcance:** pruebas defensivas de VIAJO en entorno local, con sesiones y datos de prueba. Spring Security aplica autenticación, autorización, protección CSRF y encabezados antes de que la petición llegue al controlador. Se revisaron también los contratos JSON, los archivos de configuración y el renderizado de contenido.

| Control | Comprobación | Resultado esperado y criterio de cierre |
| --- | --- | --- |
| Autorización por perfil | Consultar Gestión y el CRUD con sesiones anónima, de visitante y administrativa | El anónimo debe iniciar sesión, el visitante recibe `403` y el administrador activo puede consultar |
| Ciclo de sesión | Registro, inicio, navegación, salida por POST | Cambia el identificador al iniciar; GET no cierra la sesión y POST válido sí |
| CSRF | Acción de escritura sin token y con token de la misma sesión | El servidor rechaza la primera y acepta la segunda si el usuario tiene permiso |
| Propiedad de datos | Consultar usuario ajeno, listar datos propios y marcar mensajes | La API niega el perfil ajeno; cada bandeja solo permite marcar mensajes propios |
| Privacidad | Revisar `GET` de usuarios y JSON público de los destinos | El hash no se serializa. El contenido público solo devuelve campos de publicación, sin correos, teléfonos ni entidades de cuentas |
| Moderación | Consultar contenido pendiente, rechazarlo y repetir la decisión | El contenido pendiente es visible; el rechazo lo retira y genera una sola notificación para su autor por transición efectiva |
| Validación de archivos | Validar formato, tamaño y alcance de una corrección de galería | Solo se aceptan imágenes reconocidas, hasta 5 MB y 25 megapíxeles; se mantiene una sola portada por destino |
| Configuración segura | Revisar cookie y endpoints de operación | Cookie de sesión `HttpOnly`, `SameSite=Lax`, sin identificador en URL; la gestión está limitada a loopback |

**Observaciones aplicadas**

1. La protección estaba distribuida en interceptores y algunos listados cargaban datos de otras cuentas. Se centralizó el acceso, se verifica el estado en base de datos y se restringen las consultas al propietario.
2. La edición devolvía el hash al navegador y reenviaba campos administrativos. Se ocultaron los hashes y el servidor conserva los campos de control cuando edita un visitante. Las escrituras llevan CSRF, incluida la salida.
3. Había una contraseña administrativa de demostración y credenciales del proveedor de imágenes en la configuración. Liquibase desactiva el valor conocido y la cuenta usa una credencial local de inicialización; la configuración del proveedor se lee de variables o de `.env.local`.
4. El catálogo público compartía datos con Gestión y renderizaba fichas mediante HTML interpolado. Ahora se exponen proyecciones públicas y el texto se inserta con `textContent`.
5. Las decisiones de moderación se guardaban sin actualizar necesariamente el contenido. La actualización de estado y la notificación se realizan en la misma transacción PostgreSQL.

**Pendientes de evaluación externa:** revisión del docente, inventario de vulnerabilidades de dependencias y validación TLS en un servidor público. Los secretos del proveedor previamente presentes en el historial deben rotarse en el proveedor; la integración no realiza cargas reales en Cloudinary. Esta revisión no equivale a una auditoría completa.

El árbol de dependencias se puede adjuntar a la evidencia con `./mvnw -B dependency:tree -DoutputFile=target/dependencias.txt`; el inventario por sí solo no es un análisis de vulnerabilidades.

## Taller de Despliegue — avance al 80 %

### Desplegar y comprobar

```bash
bash deploy/viajo.sh deploy
bash deploy/viajo.sh status
curl -fsS http://127.0.0.1:8081/actuator/health/liveness
curl -fsS http://127.0.0.1:8081/actuator/health/readiness
```

El despliegue usa PostgreSQL en Docker, Maven para probar y empaquetar, y Java 21 en el servidor para ejecutar el JAR. El host local sirve de entorno gratuito de demostración. No depende de una cuenta en un servicio de hosting. El empaquetado de CI deja el mismo JAR disponible como artefacto.

El script adquiere un bloqueo para evitar despliegues simultáneos. Solo reemplaza la instancia gestionada después de que pasa `verify`, conserva el JAR anterior y exige que el nuevo proceso responda con disponibilidad. Para ejecutar en desarrollo, con PostgreSQL levantado, se puede usar `./mvnw spring-boot:run`.

### Configuración del servidor

| Variable | Uso |
| --- | --- |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Conexión PostgreSQL. Si cambias la configuración de la base, expórtalas antes del despliegue para que las pruebas usen la misma instancia |
| `VIAJO_ADMIN_PASSWORD` | Inicialización de la cuenta `admin@viajo.com`, de 16 caracteres como mínimo y 72 bytes como máximo |
| `VIAJO_BIND_ADDRESS`, `VIAJO_PORT` | Interfaz y puerto de la aplicación; por defecto `127.0.0.1:8080` |
| `VIAJO_MANAGEMENT_PORT` | Puerto de salud y métricas, `8081` por defecto, siempre en loopback |
| `VIAJO_COOKIE_SECURE` | `true` cuando el sitio se sirve detrás de un proxy HTTPS |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Configuración del proveedor, necesaria para cargas nuevas |

En un servidor Linux se puede usar el ejemplo `deploy/viajo.service`: adapta la ruta y el usuario de servicio, instala la unidad como administrador del servidor y ejecuta el JAR verificado con systemd. Usa el script o systemd para gestionar el proceso, según el entorno. Para publicar el sitio, termina HTTPS en el proxy y mantén PostgreSQL y los endpoints de gestión en loopback.

**Observaciones aplicadas:** unificar el arranque de dependencias, probar antes de sustituir el proceso, validar conexión además de puerto abierto y separar la configuración sensible del repositorio. Ante una falla posterior a una migración, revisa los registros y la compatibilidad del esquema antes de usar `.run/viajo.anterior.jar`; un cambio de JAR no revierte la base. Realiza y verifica un respaldo antes de aplicar migraciones en producción.

## Plan de monitoreo

Spring Boot Actuator expone solo salud y métricas en `127.0.0.1:8081`. Micrometer exporta métricas para Prometheus. La disponibilidad incluye el indicador PostgreSQL; la vitalidad se usa para saber si Java sigue operativo.

Con Prometheus y `promtool` instalados de forma nativa, desde la raíz:

```bash
promtool check config monitoring/prometheus.yml
prometheus --config.file=monitoring/prometheus.yml \
  --web.listen-address=127.0.0.1:9090 --storage.tsdb.path=.run/prometheus \
  --storage.tsdb.retention.time=7d
```

En [Prometheus](http://127.0.0.1:9090/) se pueden revisar el destino `viajo`, las series y las alertas. La configuración consulta métricas cada **15 segundos** y evalúa reglas cada **30 segundos**. Si cambias el puerto de gestión, actualiza el destino en `monitoring/prometheus.yml`.

| Señal | Consulta o indicador | Umbral inicial y respuesta |
| --- | --- | --- |
| Disponibilidad de Java y PostgreSQL | `health/liveness`, `health/readiness`, `up{job="viajo"}` | Sin métricas durante 2 min: comprueba el proceso y readiness. Si solo falla readiness, revisa PostgreSQL, credenciales y Liquibase |
| Errores de la aplicación | `http_server_requests_seconds_count`, etiqueta `status` | Más de 5 % de respuestas 5xx, con al menos 20 solicitudes en 5 min: localiza la ruta y el evento en los registros |
| Latencia HTTP | `http_server_requests_seconds_bucket`, percentil 95 | Más de 750 ms durante 5 min con al menos 20 solicitudes: revisa saturación, consultas y llamadas al proveedor |
| Presión en la base | `hikaricp_connections_pending` | Conexiones en espera durante 2 min: revisa transacciones activas y capacidad del pool |
| Recursos JVM | `jvm_memory_used_bytes`, `jvm_gc_pause_seconds_count`, `process_cpu_usage` | Revisa tendencia semanal y durante incidentes. Ajusta memoria o consultas respaldado por mediciones |
| Accesos | `viajo_autenticacion_total`, por `perfil` y `resultado` | Aumento sostenido de rechazos: revisa `WARN` y el estado de las cuentas |
| Moderación | `viajo_moderaciones_registradas_total`, por tipo de contenido | Confirma el incremento tras moderar; si falla la entrega, verifica la transacción y la bandeja del autor |

Los registros usan JSON Logstash con `@timestamp`, `level`, `logger_name` y `message`. `INFO` registra arranque y operaciones correctas; `WARN`, accesos rechazados; `ERROR`, fallas de infraestructura o de almacenamiento. Las métricas funcionales no usan correos, hashes, tokens ni IDs como etiquetas. Para un servidor permanente, limita la retención de logs del servicio y restringe su lectura al operador.

**Rutina:** revisar salud y versión después de cada despliegue, revisar series y alertas semanalmente y registrar eventos con hora, ruta, síntoma y acción aplicada. Las reglas se visualizan en Prometheus; un canal externo de avisos requeriría configurar Alertmanager por separado.
