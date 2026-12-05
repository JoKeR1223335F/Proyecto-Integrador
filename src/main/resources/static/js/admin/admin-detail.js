/*
 * Detalle genérico del panel de administración.
 * Muestra todos los campos del registro y, en algunas entidades,
 * secciones relacionadas.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;
  const entidad = document.body.dataset.adminEntity;
  const config = window.ADMIN_ENTITIES[entidad];

  if (!config) {
    console.error("Entidad de administración no configurada: " + entidad);
    return;
  }

  const alerta = document.getElementById("adminAlerta");
  const contenido = document.getElementById("adminDetalleContenido");
  const titulo = document.getElementById("adminDetalleTitulo");
  const subtitulo = document.getElementById("adminDetalleSubtitulo");
  const volver = document.getElementById("adminVolver");
  const editar = document.getElementById("adminEditar");

  const partes = window.location.pathname.replace(/\/+$/, "").split("/");
  const id = decodeURIComponent(partes[partes.length - 1]);

  volver.href = config.basePath;
  editar.href = config.basePath + "/formulario?id=" + encodeURIComponent(id);

  function crearItem(etiqueta, valor, ancho) {
    const item = document.createElement("div");
    item.className = "admin-detail-item" + (ancho ? " admin-detail-wide" : "");

    const nombre = document.createElement("span");
    nombre.textContent = etiqueta;

    const valorEl = document.createElement("strong");
    valorEl.textContent = valor;

    item.appendChild(nombre);
    item.appendChild(valorEl);
    return item;
  }

  function crearJson(valor) {
    const item = document.createElement("div");
    item.className = "admin-detail-item admin-detail-wide";

    const nombre = document.createElement("span");
    nombre.textContent = "Detalle JSON";

    const pre = document.createElement("pre");
    pre.className = "admin-json-view";
    pre.textContent = UI.jsonBonito(valor) || "—";

    item.appendChild(nombre);
    item.appendChild(pre);
    return item;
  }

  function dibujarDetalle(registro) {
    contenido.innerHTML = "";

    const rejilla = document.createElement("div");
    rejilla.className = "admin-detail-grid";

    rejilla.appendChild(crearItem(config.idLabel || "ID", UI.getPath(registro, config.idField) ?? "—"));

    (config.fields || []).forEach(function (campo) {
      const valor = UI.getPath(registro, campo.name);

      if (campo.type === "json") {
        rejilla.appendChild(crearJson(valor));
        return;
      }

      rejilla.appendChild(crearItem(
        campo.label,
        campo.type === "checkbox" ? (valor ? "Sí" : "No") : UI.valorVisible(campo, registro),
        campo.type === "textarea"
      ));
    });

    contenido.appendChild(rejilla);
  }

  function crearTabla(tituloSeccion, filas, columnas) {
    const seccion = document.createElement("section");
    seccion.className = "admin-card mt-4";

    const cabecera = document.createElement("div");
    cabecera.className = "admin-card-header";
    const h3 = document.createElement("h3");
    h3.textContent = tituloSeccion;
    cabecera.appendChild(h3);
    seccion.appendChild(cabecera);

    if (!filas || filas.length === 0) {
      const vacio = document.createElement("div");
      vacio.className = "admin-empty";
      vacio.innerHTML = "<p>No hay registros relacionados.</p>";
      seccion.appendChild(vacio);
      return seccion;
    }

    const envoltura = document.createElement("div");
    envoltura.className = "table-responsive";

    const tabla = document.createElement("table");
    tabla.className = "table admin-table align-middle mb-0";

    const thead = document.createElement("thead");
    const filaHead = document.createElement("tr");
    columnas.forEach(function (columna) {
      const th = document.createElement("th");
      th.textContent = columna.label;
      filaHead.appendChild(th);
    });
    thead.appendChild(filaHead);
    tabla.appendChild(thead);

    const tbody = document.createElement("tbody");
    filas.forEach(function (fila) {
      const tr = document.createElement("tr");
      columnas.forEach(function (columna) {
        const td = document.createElement("td");
        const valor = columna.render ? columna.render(fila) : UI.getPath(fila, columna.field);

        if (columna.badge) {
          td.appendChild(UI.crearBadge(valor));
        } else if (columna.link) {
          const enlace = document.createElement("a");
          enlace.href = columna.link(fila);
          enlace.textContent = valor === null || valor === undefined || valor === "" ? "—" : String(valor);
          td.appendChild(enlace);
        } else {
          td.textContent = valor === null || valor === undefined || valor === "" ? "—" : String(valor);
        }

        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);
    envoltura.appendChild(tabla);
    seccion.appendChild(envoltura);

    return seccion;
  }

  async function cargarRelacionados(registro) {
    try {
      if (entidad === "destinos") {
        const [imagenes, relacionados] = await Promise.all([
          UI.fetchJson("/api/destino-imagenes/destino/" + encodeURIComponent(id)),
          UI.fetchJson("/api/destinos/" + encodeURIComponent(id) + "/contenido")
        ]);

        contenido.appendChild(crearTabla("Imágenes del destino", imagenes, [
          { label: "ID", field: "idDestinoImagen" },
          {
            label: "Vista previa",
            render: function (fila) {
              return fila.urlImagen ? "Ver imagen" : "—";
            },
            link: function (fila) { return fila.urlImagen; }
          },
          { label: "Texto alternativo", field: "textoAlternativo" },
          { label: "Principal", render: function (fila) { return fila.esPrincipal ? "Sí" : "No"; } },
          { label: "Orden", field: "orden" }
        ]));
        contenido.appendChild(crearTabla("Publicaciones del destino", relacionados.publicaciones, [
          { label: "Título", field: "titulo", link: fila => "/admin/publicaciones/formulario?id=" + fila.idPublicacion },
          { label: "Estado", field: "estado", badge: true }
        ]));
        contenido.appendChild(crearTabla("Comentarios de las publicaciones", relacionados.comentarios, [
          { label: "Publicación", field: "publicacion" },
          { label: "Usuario autor", field: "autor" },
          { label: "Comentario", field: "texto", link: fila => "/admin/comentarios/formulario?id=" + fila.idComentario },
          { label: "Estado", field: "estado", badge: true }
        ]));
      }

      if (entidad === "solicitudes-registro") {
        const [errores, confirmaciones, incidentes, bitacora] = await Promise.all([
          UI.fetchJson("/api/errores-validacion"),
          UI.fetchJson("/api/confirmaciones-registro"),
          UI.fetchJson("/api/incidentes-tecnicos"),
          UI.fetchJson("/api/bitacora-procesos")
        ]);

        function deLaSolicitud(fila) {
          return fila.solicitudRegistro &&
            String(fila.solicitudRegistro.idSolicitudRegistro) === String(id);
        }

        contenido.appendChild(crearTabla(
          "Errores de validación",
          (errores || []).filter(deLaSolicitud),
          [
            { label: "Campo", render: function (f) { return f.campoFormulario ? f.campoFormulario.codigo : "—"; } },
            { label: "Código", field: "codigoError" },
            { label: "Mensaje", field: "mensaje" },
            { label: "Valor recibido", field: "valorRecibido" },
            { label: "Creado", render: function (f) { return UI.formatoFechaHora(f.creadoEn); } }
          ]
        ));

        contenido.appendChild(crearTabla(
          "Confirmaciones",
          (confirmaciones || []).filter(deLaSolicitud),
          [
            { label: "ID", field: "idConfirmacion" },
            { label: "Estado", field: "estado", badge: true },
            { label: "Enviada", render: function (f) { return UI.formatoFechaHora(f.enviadaEn); } },
            { label: "Expira", render: function (f) { return UI.formatoFechaHora(f.expiraEn); } },
            { label: "Confirmada", render: function (f) { return UI.formatoFechaHora(f.confirmadaEn); } }
          ]
        ));

        contenido.appendChild(crearTabla(
          "Incidentes técnicos",
          (incidentes || []).filter(deLaSolicitud),
          [
            { label: "Código", field: "codigo" },
            { label: "Mensaje", field: "mensaje" },
            { label: "Resuelto", render: function (f) { return f.resuelto ? "Sí" : "No"; } },
            { label: "Ocurrido", render: function (f) { return UI.formatoFechaHora(f.ocurridoEn); } }
          ]
        ));

        contenido.appendChild(crearTabla(
          "Bitácora del proceso",
          (bitacora || []).filter(deLaSolicitud),
          [
            { label: "Proceso", field: "proceso" },
            { label: "Evento", field: "evento" },
            { label: "Nivel", field: "nivel", badge: true },
            { label: "Descripción", field: "descripcion" },
            { label: "Registrado", render: function (f) { return UI.formatoFechaHora(f.creadoEn); } }
          ]
        ));
      }
    } catch (error) {
      console.warn("No se pudieron cargar los registros relacionados.", error);
    }
  }

  async function cargar() {
    try {
      UI.ocultarMensaje(alerta);
      await UI.cargarRelaciones(config);

      const registro = await UI.fetchJson(config.endpoint + "/" + encodeURIComponent(id));
      const tituloRegistro = UI.getPath(registro, config.titleField);

      titulo.textContent = tituloRegistro
        ? String(tituloRegistro)
        : "Detalle del registro";
      subtitulo.textContent = config.singular.charAt(0).toUpperCase() + config.singular.slice(1) + " · " + config.idField + " " + id;

      dibujarDetalle(registro);
      await cargarRelacionados(registro);
    } catch (error) {
      contenido.innerHTML = "";
      UI.mostrarMensaje(alerta, "No se pudo cargar el detalle: " + error.message, "danger");
    }
  }

  cargar();
})();
