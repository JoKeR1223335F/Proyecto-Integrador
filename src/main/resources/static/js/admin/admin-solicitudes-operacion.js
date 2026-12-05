/*
 * Solicitudes de operación sobre destinos.
 * Usa endpoints especiales: POST /api/solicitudes-operacion y
 * PUT /api/solicitudes-operacion/{id}/resolver.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;
  const alerta = document.getElementById("adminAlerta");
  const tabla = document.getElementById("solicitudTbody");
  const conteo = document.getElementById("solicitudConteo");
  const buscador = document.getElementById("solicitudBuscar");
  const filtroEstado = document.getElementById("solicitudEstado");

  let solicitudes = [];
  let destinos = [];
  let administradores = [];

  function mostrarError(mensaje) {
    UI.mostrarMensaje(alerta, mensaje, "danger");
  }

  function nombreDestino(solicitud) {
    if (!solicitud.destino) return "—";
    return "#" + solicitud.destino.idDestino + " — " + solicitud.destino.nombre;
  }

  function nombreAdministrador(solicitud) {
    if (!solicitud.administrador) return "—";
    return solicitud.administrador.nombreCompleto || solicitud.administrador.usuario;
  }

  function formularioCreacion() {
    const formulario = document.getElementById("solicitudForm");
    if (!formulario) return;

    const destino = document.getElementById("solicitudDestino");
    const guardar = document.getElementById("solicitudGuardar");

    UI.fetchJson("/api/destinos")
      .then(function (datos) {
        destinos = Array.isArray(datos) ? datos : [];
        destino.innerHTML = "";

        const vacio = document.createElement("option");
        vacio.value = "";
        vacio.textContent = "— Selecciona un destino —";
        destino.appendChild(vacio);

        destinos.forEach(function (item) {
          const opcion = document.createElement("option");
          opcion.value = item.idDestino;
          opcion.textContent = "#" + item.idDestino + " — " + item.nombre;
          destino.appendChild(opcion);
        });

        const parametros = new URLSearchParams(window.location.search);
        if (parametros.get("idDestino")) {
          destino.value = String(parametros.get("idDestino"));
        }
      })
      .catch(function (error) {
        mostrarError("No se pudieron cargar los destinos: " + error.message);
      });

    formulario.addEventListener("submit", async function (evento) {
      evento.preventDefault();

      if (!formulario.checkValidity()) {
        formulario.classList.add("was-validated");
        formulario.reportValidity();
        return;
      }

      const cuerpo = {
        idDestino: Number(destino.value),
        tipoOperacion: document.getElementById("solicitudTipo").value,
        motivo: document.getElementById("solicitudMotivo").value.trim()
      };

      try {
        UI.ocultarMensaje(alerta);
        guardar.disabled = true;
        guardar.textContent = "Creando...";

        await UI.fetchJson("/api/solicitudes-operacion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cuerpo)
        });

        window.location.href = "/admin/solicitudes-operacion?ok=" +
          encodeURIComponent("Solicitud creada correctamente.");
      } catch (error) {
        mostrarError("No se pudo crear la solicitud: " + error.message);
      } finally {
        guardar.disabled = false;
        guardar.textContent = "Crear solicitud";
      }
    });
  }

  function formularioResolucion() {
    const modalEl = document.getElementById("resolverModal");
    if (!modalEl) return;

    const modal = new bootstrap.Modal(modalEl);
    const formulario = document.getElementById("resolverForm");
    const alertaModal = document.getElementById("resolverAlerta");
    const resumen = document.getElementById("resolverResumen");
    const selectAdministrador = document.getElementById("resolverAdministrador");
    const selectEstado = document.getElementById("resolverEstado");
    const observaciones = document.getElementById("resolverObservaciones");
    const guardar = document.getElementById("resolverGuardar");
    let solicitudActual = null;

    UI.fetchJson("/api/administradores")
      .then(function (datos) {
        administradores = Array.isArray(datos) ? datos : [];
        selectAdministrador.innerHTML = "";

        const vacio = document.createElement("option");
        vacio.value = "";
        vacio.textContent = "— Selecciona un administrador —";
        selectAdministrador.appendChild(vacio);

        administradores.forEach(function (admin) {
          const opcion = document.createElement("option");
          opcion.value = admin.idAdministrador;
          opcion.textContent = admin.nombreCompleto + " (@" + admin.usuario + ")";
          selectAdministrador.appendChild(opcion);
        });
      })
      .catch(function (error) {
        console.warn("No se pudieron cargar los administradores", error);
      });

    modalEl.addEventListener("show.bs.modal", function () {
      if (!solicitudActual) return;
      resumen.textContent = "Solicitud #" + solicitudActual.idSolicitudOperacion +
        " · " + nombreDestino(solicitudActual) + " · " + solicitudActual.tipoOperacion;
      selectEstado.value = "APROBADA";
      observaciones.value = "";
      UI.ocultarMensaje(alertaModal);
    });

    formulario.addEventListener("submit", async function (evento) {
      evento.preventDefault();

      if (!formulario.checkValidity()) {
        formulario.classList.add("was-validated");
        formulario.reportValidity();
        return;
      }

      try {
        UI.ocultarMensaje(alertaModal);
        guardar.disabled = true;
        guardar.textContent = "Guardando...";

        await UI.fetchJson("/api/solicitudes-operacion/" +
          encodeURIComponent(solicitudActual.idSolicitudOperacion) + "/resolver", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idAdministrador: Number(selectAdministrador.value),
            estado: selectEstado.value,
            observaciones: observaciones.value.trim()
          })
        });

        modal.hide();
        UI.mostrarMensaje(alerta, "Solicitud resuelta correctamente.", "success");
        await cargarSolicitudes();
      } catch (error) {
        UI.mostrarMensaje(alertaModal, "No se pudo resolver: " + error.message, "danger");
      } finally {
        guardar.disabled = false;
        guardar.textContent = "Guardar decisión";
      }
    });

    return {
      abrir: function (solicitud) {
        solicitudActual = solicitud;
        modal.show();
      }
    };
  }

  let modalResolver = null;

  function accionesFila(solicitud) {
    const td = document.createElement("td");
    td.className = "admin-actions";

    if (solicitud.estado === "PENDIENTE" && modalResolver) {
      const resolver = document.createElement("button");
      resolver.type = "button";
      resolver.className = "btn btn-sm btn-viajo";
      resolver.textContent = "Resolver";
      resolver.addEventListener("click", function () {
        modalResolver.abrir(solicitud);
      });
      td.appendChild(resolver);
    }

    if (solicitud.destino) {
      const ver = document.createElement("a");
      ver.className = "btn btn-sm btn-outline-secondary";
      ver.href = "/admin/destinos/" + encodeURIComponent(solicitud.destino.idDestino);
      ver.textContent = "Destino";
      td.appendChild(ver);
    }

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "btn btn-sm btn-outline-danger";
    eliminar.textContent = "Eliminar";
    eliminar.addEventListener("click", function () {
      eliminarSolicitud(solicitud);
    });
    td.appendChild(eliminar);

    return td;
  }

  function dibujar() {
    const texto = (buscador ? buscador.value : "").trim().toLowerCase();
    const estado = filtroEstado ? filtroEstado.value : "";

    const filtradas = solicitudes.filter(function (solicitud) {
      const coincideEstado = !estado || solicitud.estado === estado;
      const destino = nombreDestino(solicitud).toLowerCase();
      const motivo = (solicitud.motivo || "").toLowerCase();
      const coincideTexto = !texto || destino.includes(texto) || motivo.includes(texto);
      return coincideEstado && coincideTexto;
    });

    tabla.innerHTML = "";

    if (filtradas.length === 0) {
      const fila = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.className = "admin-empty";
      td.innerHTML = "<h4>No hay solicitudes</h4><p>No se encontraron solicitudes con los filtros actuales.</p>";
      fila.appendChild(td);
      tabla.appendChild(fila);
      conteo.textContent = "0 solicitudes";
      return;
    }

    filtradas
      .slice()
      .sort(function (a, b) { return b.idSolicitudOperacion - a.idSolicitudOperacion; })
      .forEach(function (solicitud) {
        const fila = document.createElement("tr");

        const id = document.createElement("td");
        id.className = "admin-id";
        id.textContent = "#" + solicitud.idSolicitudOperacion;
        fila.appendChild(id);

        const destino = document.createElement("td");
        destino.textContent = nombreDestino(solicitud);
        fila.appendChild(destino);

        const tipo = document.createElement("td");
        tipo.textContent = solicitud.tipoOperacion;
        fila.appendChild(tipo);

        const estadoTd = document.createElement("td");
        estadoTd.appendChild(UI.crearBadge(solicitud.estado));
        fila.appendChild(estadoTd);

        const motivo = document.createElement("td");
        const span = document.createElement("span");
        span.className = "admin-cell-truncate";
        span.textContent = solicitud.motivo || "—";
        span.title = solicitud.motivo || "";
        motivo.appendChild(span);
        fila.appendChild(motivo);

        const admin = document.createElement("td");
        admin.textContent = nombreAdministrador(solicitud);
        fila.appendChild(admin);

        const fecha = document.createElement("td");
        fecha.textContent = UI.formatoFechaHora(solicitud.solicitadaEn);
        fila.appendChild(fecha);

        fila.appendChild(accionesFila(solicitud));
        tabla.appendChild(fila);
      });

    conteo.textContent = filtradas.length + (filtradas.length === 1 ? " solicitud" : " solicitudes");
  }

  async function cargarSolicitudes() {
    try {
      UI.ocultarMensaje(alerta);
      const datos = await UI.fetchJson("/api/solicitudes-operacion");
      solicitudes = Array.isArray(datos) ? datos : [];
      dibujar();
    } catch (error) {
      tabla.innerHTML = "";
      mostrarError("No se pudieron cargar las solicitudes: " + error.message);
    }
  }

  async function eliminarSolicitud(solicitud) {
    if (!window.confirm("¿Eliminar la solicitud #" + solicitud.idSolicitudOperacion + "? Esta acción no se puede deshacer.")) {
      return;
    }

    try {
      await UI.fetchJson("/api/solicitudes-operacion/" + encodeURIComponent(solicitud.idSolicitudOperacion), {
        method: "DELETE"
      });
      UI.mostrarMensaje(alerta, "Solicitud eliminada correctamente.", "success");
      await cargarSolicitudes();
    } catch (error) {
      mostrarError("No se pudo eliminar: " + error.message);
    }
  }

  function iniciarListado() {
    if (!tabla) return;

    modalResolver = formularioResolucion();

    if (buscador) buscador.addEventListener("input", dibujar);
    if (filtroEstado) filtroEstado.addEventListener("change", dibujar);

    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get("ok")) {
      UI.mostrarMensaje(alerta, parametros.get("ok"), "success");
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    cargarSolicitudes();
  }

  formularioCreacion();
  iniciarListado();
})();
