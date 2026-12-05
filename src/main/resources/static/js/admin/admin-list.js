/*
 * Listado genérico del panel de administración.
 * Usa window.ADMIN_ENTITY para localizar la configuración en ADMIN_ENTITIES.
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

  const estado = {
    datos: [],
    filtrados: [],
    pagina: 1,
    tamano: config.pageSize || 12,
    busqueda: "",
    filtro: ""
  };

  const alerta = document.getElementById("adminAlerta");
  const thead = document.getElementById("adminThead");
  const tbody = document.getElementById("adminTbody");
  const conteo = document.getElementById("adminConteo");
  const paginacion = document.getElementById("adminPaginacion");
  const buscador = document.getElementById("adminBuscar");
  const filtro = document.getElementById("adminFiltro");
  const botonNuevo = document.getElementById("adminNuevo");

  if (botonNuevo) {
    botonNuevo.href = config.basePath + "/formulario";
  }

  function camposTabla() {
    return (config.fields || []).filter(function (campo) {
      return campo.table === true;
    });
  }

  function mostrarError(mensaje) {
    UI.mostrarMensaje(alerta, mensaje, "danger");
  }

  function crearCeldaTexto(valor, truncar) {
    const td = document.createElement("td");
    const texto = valor === null || valor === undefined || valor === "" ? "—" : String(valor);

    if (truncar && texto.length > truncar) {
      const span = document.createElement("span");
      span.className = "admin-cell-truncate";
      span.textContent = texto;
      span.title = texto;
      td.appendChild(span);
    } else {
      td.textContent = texto;
    }

    return td;
  }

  function crearEncabezados() {
    thead.innerHTML = "";

    if (!config.hideId) {
      const th = document.createElement("th");
      th.textContent = config.idLabel || "ID";
      thead.appendChild(th);
    }

    camposTabla().forEach(function (campo) {
      const th = document.createElement("th");
      th.textContent = campo.label;
      thead.appendChild(th);
    });

    const acciones = document.createElement("th");
    acciones.className = "text-end";
    acciones.textContent = "Acciones";
    thead.appendChild(acciones);
  }

  function crearFiltro() {
    if (!filtro) return;

    if (!config.filters || config.filters.length === 0) {
      filtro.classList.add("d-none");
      return;
    }

    const definicion = config.filters[0];
    filtro.innerHTML = "";
    filtro.classList.remove("d-none");

    const opcionTodos = document.createElement("option");
    opcionTodos.value = "";
    opcionTodos.textContent = definicion.label || "Todos";
    filtro.appendChild(opcionTodos);

    (definicion.options || []).forEach(function (opcion) {
      const valor = opcion !== null && typeof opcion === "object" ? opcion.value : opcion;
      const texto = opcion !== null && typeof opcion === "object" ? opcion.label : opcion;
      const el = document.createElement("option");
      el.value = valor;
      el.textContent = texto;
      filtro.appendChild(el);
    });

    filtro.addEventListener("change", function () {
      estado.filtro = filtro.value;
      estado.pagina = 1;
      aplicarFiltros();
    });
  }

  function aplicarFiltros() {
    const busqueda = estado.busqueda.trim().toLowerCase();
    const definicion = config.filters && config.filters.length ? config.filters[0] : null;
    const camposBusqueda = config.searchFields && config.searchFields.length
      ? config.searchFields
      : camposTabla().map(function (campo) { return campo.name; });

    estado.filtrados = estado.datos.filter(function (fila) {
      let coincideBusqueda = true;
      let coincideFiltro = true;

      if (busqueda) {
        coincideBusqueda = camposBusqueda.some(function (ruta) {
          const valor = UI.getPath(fila, ruta);
          if (valor === null || valor === undefined) return false;
          return String(valor).toLowerCase().includes(busqueda);
        });
      }

      if (estado.filtro !== "" && definicion) {
        const valor = UI.getPath(fila, definicion.field);
        coincideFiltro = String(valor) === String(estado.filtro);
      }

      return coincideBusqueda && coincideFiltro;
    });

    const orden = config.defaultSort;
    if (orden) {
      estado.filtrados.sort(function (a, b) {
        const valorA = UI.getPath(a, orden.field);
        const valorB = UI.getPath(b, orden.field);
        let comparacion = 0;

        if (valorA === null || valorA === undefined) comparacion = 1;
        else if (valorB === null || valorB === undefined) comparacion = -1;
        else if (typeof valorA === "number" && typeof valorB === "number") comparacion = valorA - valorB;
        else comparacion = String(valorA).localeCompare(String(valorB), "es", { numeric: true });

        return orden.dir === "desc" ? -comparacion : comparacion;
      });
    }

    const totalPaginas = Math.max(1, Math.ceil(estado.filtrados.length / estado.tamano));
    if (estado.pagina > totalPaginas) estado.pagina = totalPaginas;

    dibujarFilas();
    dibujarPaginacion();
    actualizarConteo();
  }

  function dibujarFilas() {
    tbody.innerHTML = "";

    if (estado.filtrados.length === 0) {
      const fila = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 99;
      td.className = "admin-empty";
      td.innerHTML = "<h4>No hay registros</h4><p>Todavía no se ha creado ningún registro o la búsqueda no coincide.</p>";

      if (config.basePath) {
        const enlace = document.createElement("a");
        enlace.className = "btn btn-viajo btn-sm";
        enlace.href = config.basePath + "/formulario";
        enlace.textContent = "+ Crear el primero";
        td.appendChild(enlace);
      }

      fila.appendChild(td);
      tbody.appendChild(fila);
      return;
    }

    const inicio = (estado.pagina - 1) * estado.tamano;
    const pagina = estado.filtrados.slice(inicio, inicio + estado.tamano);

    pagina.forEach(function (fila) {
      const tr = document.createElement("tr");

      if (!config.hideId) {
        const tdId = document.createElement("td");
        tdId.className = "admin-id";
        tdId.textContent = UI.getPath(fila, config.idField);
        tr.appendChild(tdId);
      }

      camposTabla().forEach(function (campo) {
        const valorOriginal = UI.getPath(fila, campo.name);
        const valorVisible = UI.valorVisible(campo, fila);

        if (campo.type === "image" && valorOriginal) {
          const td = document.createElement("td");
          const img = document.createElement("img");
          img.src = valorOriginal;
          img.alt = campo.label;
          img.style.width = "52px";
          img.style.height = "40px";
          img.style.objectFit = "cover";
          img.style.borderRadius = "7px";
          td.appendChild(img);
          tr.appendChild(td);
          return;
        }

        if (campo.badge) {
          const td = document.createElement("td");
          td.appendChild(UI.crearBadge(valorVisible));
          tr.appendChild(td);
          return;
        }

        tr.appendChild(crearCeldaTexto(valorVisible, campo.truncate));
      });

      tr.appendChild(crearAcciones(fila));
      tbody.appendChild(tr);
    });
  }

  function crearAcciones(fila) {
    const td = document.createElement("td");
    td.className = "admin-actions";

    const id = UI.getPath(fila, config.idField);

    if (config.viewBasePath) {
      const ver = document.createElement("a");
      ver.className = "btn btn-sm btn-outline-secondary";
      ver.href = config.viewBasePath + "/" + encodeURIComponent(id);
      ver.textContent = "Ver";
      td.appendChild(ver);
    }

    if (config.basePath && config.canEdit !== false) {
      const editar = document.createElement("a");
      editar.className = "btn btn-sm btn-outline-secondary";
      editar.href = config.basePath + "/formulario?id=" + encodeURIComponent(id);
      editar.textContent = "Editar";
      td.appendChild(editar);
    }

    if (entidad === "usuarios") {
      const perfil = document.createElement("a");
      perfil.className = "btn btn-sm btn-outline-secondary";
      perfil.href = window.ADMIN_ENTITIES.visitantes.basePath + "/formulario?usuarioId=" + encodeURIComponent(id);
      perfil.textContent = "Perfil de visitante";
      td.appendChild(perfil);
    }

    if (config.canDelete !== false) {
      const eliminar = document.createElement("button");
      eliminar.type = "button";
      eliminar.className = "btn btn-sm btn-outline-danger";
      eliminar.textContent = "Eliminar";
      eliminar.addEventListener("click", function () {
        eliminarRegistro(fila);
      });
      td.appendChild(eliminar);
    }

    return td;
  }

  function dibujarPaginacion() {
    paginacion.innerHTML = "";
    const totalPaginas = Math.max(1, Math.ceil(estado.filtrados.length / estado.tamano));

    function boton(texto, pagina, deshabilitado, activo) {
      const el = document.createElement("button");
      el.type = "button";
      el.textContent = texto;
      el.disabled = Boolean(deshabilitado);
      if (activo) el.classList.add("active");
      el.addEventListener("click", function () {
        estado.pagina = pagina;
        dibujarFilas();
        dibujarPaginacion();
        actualizarConteo();
      });
      paginacion.appendChild(el);
    }

    boton("‹", estado.pagina - 1, estado.pagina === 1, false);

    let desde = Math.max(1, estado.pagina - 2);
    let hasta = Math.min(totalPaginas, desde + 4);
    desde = Math.max(1, hasta - 4);

    for (let i = desde; i <= hasta; i++) {
      boton(String(i), i, false, i === estado.pagina);
    }

    boton("›", estado.pagina + 1, estado.pagina === totalPaginas, false);
  }

  function actualizarConteo() {
    if (estado.filtrados.length === 0) {
      conteo.textContent = "0 registros";
      return;
    }
    const inicio = (estado.pagina - 1) * estado.tamano + 1;
    const fin = Math.min(estado.pagina * estado.tamano, estado.filtrados.length);
    conteo.textContent = "Mostrando " + inicio + "–" + fin + " de " + estado.filtrados.length + " registros";
  }

  async function cargar() {
    try {
      UI.ocultarMensaje(alerta);
      tbody.innerHTML = '<tr><td colspan="99" class="text-center py-5 text-muted">Cargando registros...</td></tr>';

      const respuestas = await Promise.all([
        UI.fetchJson(config.endpoint),
        UI.cargarRelaciones(config)
      ]);

      estado.datos = Array.isArray(respuestas[0]) ? respuestas[0] : [];
      estado.pagina = 1;
      aplicarFiltros();
    } catch (error) {
      tbody.innerHTML = "";
      mostrarError("No se pudo cargar la lista: " + error.message);
    }
  }

  async function eliminarRegistro(fila) {
    const id = UI.getPath(fila, config.idField);
    const titulo = UI.getPath(fila, config.titleField) || id;

    if (!window.confirm("¿Eliminar el registro \"" + titulo + "\"? Esta acción no se puede deshacer.")) {
      return;
    }

    try {
      await UI.fetchJson(config.endpoint + "/" + encodeURIComponent(id), { method: "DELETE" });
      UI.mostrarMensaje(alerta, "Registro eliminado correctamente.", "success");
      cargar();
    } catch (error) {
      mostrarError("No se pudo eliminar: " + error.message);
    }
  }

  /* Inicio */

  crearEncabezados();
  crearFiltro();

  if (buscador) {
    buscador.addEventListener("input", function () {
      estado.busqueda = buscador.value;
      estado.pagina = 1;
      aplicarFiltros();
    });
  }

  const parametros = new URLSearchParams(window.location.search);
  if (parametros.get("ok")) {
    UI.mostrarMensaje(alerta, parametros.get("ok"), "success");
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  cargar();
})();
