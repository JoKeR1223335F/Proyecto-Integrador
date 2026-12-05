/*
 * Resumen del panel general.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;
  const alerta = document.getElementById("adminAlerta");

  const estadisticas = {
    destinos: document.getElementById("statDestinos"),
    publicaciones: document.getElementById("statPublicaciones"),
    comentarios: document.getElementById("statComentarios"),
    usuarios: document.getElementById("statUsuarios"),
    visitantes: document.getElementById("statVisitantes"),
    solicitudes: document.getElementById("statSolicitudes"),
    operaciones: document.getElementById("statOperaciones"),
    notificaciones: document.getElementById("statNotificaciones")
  };

  function valor(lista) {
    return Array.isArray(lista) ? lista.length : 0;
  }

  function ordenarPorFecha(lista, campo) {
    return (lista || [])
      .slice()
      .sort(function (a, b) {
        return new Date(b[campo] || 0) - new Date(a[campo] || 0);
      });
  }

  function llenarLista(elemento, registros, crearContenido) {
    if (!elemento) return;
    elemento.innerHTML = "";

    if (!registros || registros.length === 0) {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.textContent = "Sin registros todavía.";
      li.appendChild(span);
      elemento.appendChild(li);
      return;
    }

    registros.forEach(function (registro) {
      const li = document.createElement("li");
      crearContenido(li, registro);
      elemento.appendChild(li);
    });
  }

  function itemConEnlace(texto, enlace, detalle) {
    return function (li) {
      const a = document.createElement("a");
      a.href = enlace;
      a.textContent = texto;
      a.style.color = "inherit";
      a.style.textDecoration = "none";
      a.style.fontWeight = "600";
      li.appendChild(a);

      const span = document.createElement("span");
      span.textContent = detalle;
      li.appendChild(span);
    };
  }

  async function cargar() {
    try {
      UI.ocultarMensaje(alerta);

      const respuestas = await Promise.allSettled([
        UI.fetchJson("/api/destinos"),
        UI.fetchJson("/api/publicaciones"),
        UI.fetchJson("/api/comentarios"),
        UI.fetchJson("/api/usuarios"),
        UI.fetchJson("/api/visitantes"),
        UI.fetchJson("/api/solicitudes-registro"),
        UI.fetchJson("/api/solicitudes-operacion"),
        UI.fetchJson("/api/notificaciones"),
        UI.fetchJson("/api/bitacora-procesos")
      ]);

      const datos = respuestas.map(function (respuesta) {
        return respuesta.status === "fulfilled" && Array.isArray(respuesta.value)
          ? respuesta.value
          : [];
      });

      const destinos = datos[0];
      const publicaciones = datos[1];
      const comentarios = datos[2];
      const usuarios = datos[3];
      const visitantes = datos[4];
      const solicitudes = datos[5];
      const operaciones = datos[6];
      const notificaciones = datos[7];
      const bitacora = datos[8];

      const pendientes = operaciones.filter(function (solicitud) {
        return solicitud.estado === "PENDIENTE";
      });

      if (estadisticas.destinos) estadisticas.destinos.textContent = valor(destinos);
      if (estadisticas.publicaciones) estadisticas.publicaciones.textContent = valor(publicaciones);
      if (estadisticas.comentarios) estadisticas.comentarios.textContent = valor(comentarios);
      if (estadisticas.usuarios) estadisticas.usuarios.textContent = valor(usuarios);
      if (estadisticas.visitantes) estadisticas.visitantes.textContent = valor(visitantes);
      if (estadisticas.solicitudes) estadisticas.solicitudes.textContent = valor(solicitudes);
      if (estadisticas.operaciones) estadisticas.operaciones.textContent = pendientes.length;
      if (estadisticas.notificaciones) estadisticas.notificaciones.textContent = valor(notificaciones);

      llenarLista(
        document.getElementById("listaOperaciones"),
        pendientes.slice(0, 5),
        function (li, solicitud) {
          itemConEnlace(
            solicitud.destino ? solicitud.destino.nombre : "Solicitud #" + solicitud.idSolicitudOperacion,
            "/admin/solicitudes-operacion",
            solicitud.tipoOperacion + " · " + UI.formatoFechaHora(solicitud.solicitadaEn)
          )(li);
        }
      );

      llenarLista(
        document.getElementById("listaDestinos"),
        ordenarPorFecha(destinos, "creadoEn").slice(0, 5),
        function (li, destino) {
          itemConEnlace(
            destino.nombre,
            "/admin/destinos/" + encodeURIComponent(destino.idDestino),
            destino.categoriaDestino ? destino.categoriaDestino.descripcion : "Destino"
          )(li);
        }
      );

      llenarLista(
        document.getElementById("listaPublicaciones"),
        ordenarPorFecha(publicaciones, "creadoEn").slice(0, 5),
        function (li, publicacion) {
          itemConEnlace(
            publicacion.titulo,
            "/admin/publicaciones/formulario?id=" + encodeURIComponent(publicacion.idPublicacion),
            publicacion.estadoModeracion ? publicacion.estadoModeracion.nombreEstado : "Sin estado"
          )(li);
        }
      );

      llenarLista(
        document.getElementById("listaBitacora"),
        ordenarPorFecha(bitacora, "creadoEn").slice(0, 5),
        function (li, evento) {
          itemConEnlace(
            evento.evento,
            "/admin/bitacora-procesos/" + encodeURIComponent(evento.idBitacora),
            evento.nivel + " · " + UI.formatoFechaHora(evento.creadoEn)
          )(li);
        }
      );
    } catch (error) {
      UI.mostrarMensaje(alerta, "No se pudieron cargar los indicadores: " + error.message, "danger");
    }
  }

  cargar();
})();
