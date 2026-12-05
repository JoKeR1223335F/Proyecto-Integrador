/*
 * Pantalla genérica de catálogo (listar, crear, editar y eliminar).
 * La configuración de cada pantalla viene en window.CATALOGO,
 * definida en su plantilla listar.html.
 */
(function () {
  "use strict";

  const cfg = window.CATALOGO;
  if (!cfg) {
    console.error("Falta la configuración window.CATALOGO");
    return;
  }

  const encabezadoTabla = document.getElementById("encabezadoTabla");
  const cuerpoTabla = document.getElementById("cuerpoTabla");
  const mensaje = document.getElementById("mensaje");
  const formulario = document.getElementById("formulario");
  const camposFormulario = document.getElementById("camposFormulario");
  const modalTitulo = document.getElementById("modalTitulo");
  const modal = new bootstrap.Modal(document.getElementById("modalFormulario"));

  // Aviso de error dentro del formulario (se muestra si falla el guardado)
  const errorFormulario = document.createElement("div");
  errorFormulario.className = "alert alert-danger d-none";
  errorFormulario.setAttribute("role", "alert");

  let editando = null; // registro que se está editando (null = nuevo)

  // ---------- Mensajes ----------

  function mostrarMensaje(texto, tipo) {
    mensaje.className = "alert alert-" + tipo;
    mensaje.textContent = texto;
  }

  function ocultarMensaje() {
    mensaje.className = "alert d-none";
    mensaje.textContent = "";
  }

  function mostrarErrorFormulario(texto) {
    errorFormulario.textContent = texto;
    errorFormulario.classList.remove("d-none");
  }

  function ocultarErrorFormulario() {
    errorFormulario.textContent = "";
    errorFormulario.classList.add("d-none");
  }

  // El servidor puede responder JSON o texto plano: se lee como texto
  // y se intenta interpretar como JSON solo si es posible.
  async function leerRespuesta(respuesta) {
    const texto = await respuesta.text();
    try {
      return JSON.parse(texto);
    } catch (e) {
      return texto;
    }
  }

  function textoDeError(datos, respuesta) {
    if (typeof datos === "string" && datos.trim() !== "") return datos;
    if (datos && datos.message) return datos.message;
    return "Error " + respuesta.status;
  }

  // ---------- Tabla ----------

  function crearEncabezado() {
    encabezadoTabla.innerHTML = "";

    if (!cfg.idManual) {
      encabezadoTabla.appendChild(celda("th", "ID"));
    }
    cfg.campos.forEach(function (campo) {
      encabezadoTabla.appendChild(celda("th", campo.etiqueta));
    });

    const acciones = celda("th", "Acciones");
    acciones.className = "text-end";
    encabezadoTabla.appendChild(acciones);
  }

  function celda(tipo, texto) {
    const el = document.createElement(tipo);
    el.textContent = texto;
    return el;
  }

  function valorVisible(campo, valor) {
    if (campo.tipo === "checkbox") return valor ? "Sí" : "No";
    if (valor === null || valor === undefined || valor === "") return "—";
    return String(valor);
  }

  function dibujarFilas(registros) {
    cuerpoTabla.innerHTML = "";

    if (registros.length === 0) {
      const fila = document.createElement("tr");
      const td = celda("td", "No hay registros todavía.");
      td.colSpan = 99;
      td.className = "text-center text-muted py-4";
      fila.appendChild(td);
      cuerpoTabla.appendChild(fila);
      return;
    }

    registros.forEach(function (registro) {
      const fila = document.createElement("tr");

      if (!cfg.idManual) {
        fila.appendChild(celda("td", registro[cfg.idCampo]));
      }
      cfg.campos.forEach(function (campo) {
        fila.appendChild(celda("td", valorVisible(campo, registro[campo.nombre])));
      });

      const acciones = document.createElement("td");
      acciones.className = "text-end text-nowrap";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn btn-sm btn-outline-secondary me-2";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", function () { abrirFormulario(registro); });

      const btnEliminar = document.createElement("button");
      btnEliminar.type = "button";
      btnEliminar.className = "btn btn-sm btn-outline-danger";
      btnEliminar.textContent = "Eliminar";
      btnEliminar.addEventListener("click", function () { eliminar(registro); });

      acciones.appendChild(btnEditar);
      acciones.appendChild(btnEliminar);
      fila.appendChild(acciones);

      cuerpoTabla.appendChild(fila);
    });
  }

  async function cargar() {
    try {
      const respuesta = await fetch(cfg.endpoint);
      const datos = await leerRespuesta(respuesta);

      if (!respuesta.ok) {
        throw new Error(textoDeError(datos, respuesta));
      }
      dibujarFilas(Array.isArray(datos) ? datos : []);
    } catch (error) {
      cuerpoTabla.innerHTML = "";
      mostrarMensaje("No se pudo cargar la lista: " + error.message, "danger");
    }
  }

  // ---------- Formulario ----------

  function crearCampo(campo, registro) {
    const grupo = document.createElement("div");
    grupo.className = campo.tipo === "checkbox" ? "form-check mb-3" : "mb-3";

    const id = "campo-" + campo.nombre;
    const etiqueta = document.createElement("label");
    etiqueta.htmlFor = id;
    etiqueta.textContent = campo.etiqueta + (campo.requerido ? " *" : "");

    let entrada;
    if (campo.tipo === "textarea") {
      entrada = document.createElement("textarea");
      entrada.rows = 3;
      entrada.className = "form-control";
    } else if (campo.tipo === "select") {
      entrada = document.createElement("select");
      entrada.className = "form-select";
      campo.opciones.forEach(function (op) {
        const opcion = document.createElement("option");
        opcion.value = op.valor;
        opcion.textContent = op.texto;
        entrada.appendChild(opcion);
      });
    } else if (campo.tipo === "checkbox") {
      entrada = document.createElement("input");
      entrada.type = "checkbox";
      entrada.className = "form-check-input";
    } else {
      entrada = document.createElement("input");
      entrada.type = "text";
      entrada.className = "form-control";
    }

    entrada.id = id;
    entrada.name = campo.nombre;
    if (campo.max) entrada.maxLength = campo.max;
    if (campo.requerido && campo.tipo !== "checkbox") entrada.required = true;

    const valor = registro ? registro[campo.nombre] : undefined;
    if (campo.tipo === "checkbox") {
      entrada.checked = Boolean(valor);
      etiqueta.className = "form-check-label";
    } else {
      etiqueta.className = "form-label";
      if (valor !== undefined && valor !== null) entrada.value = valor;
    }

    // El identificador manual no se puede cambiar al editar
    if (campo.soloCrear && registro) entrada.readOnly = true;

    if (campo.tipo === "checkbox") {
      grupo.appendChild(entrada);
      grupo.appendChild(etiqueta);
    } else {
      grupo.appendChild(etiqueta);
      grupo.appendChild(entrada);
    }
    return grupo;
  }

  function abrirFormulario(registro) {
    editando = registro || null;
    ocultarMensaje();
    formulario.classList.remove("was-validated");

    modalTitulo.textContent =
      (registro ? "Editar " : "Nuevo ") + cfg.nombre;

    camposFormulario.innerHTML = "";
    ocultarErrorFormulario();
    camposFormulario.appendChild(errorFormulario);
    cfg.campos.forEach(function (campo) {
      camposFormulario.appendChild(crearCampo(campo, registro));
    });

    modal.show();
  }

  function leerFormulario() {
    const datos = {};

    // Al editar un registro con id numérico, el id debe viajar en el cuerpo
    if (editando && !cfg.idManual) {
      datos[cfg.idCampo] = editando[cfg.idCampo];
    }

    cfg.campos.forEach(function (campo) {
      const entrada = document.getElementById("campo-" + campo.nombre);

      if (campo.tipo === "checkbox") {
        datos[campo.nombre] = entrada.checked;
      } else if (campo.numero) {
        datos[campo.nombre] = Number(entrada.value);
      } else {
        const texto = entrada.value.trim();
        datos[campo.nombre] = texto === "" ? null : texto;
      }
    });

    return datos;
  }

  async function guardar(evento) {
    evento.preventDefault();

    if (!formulario.checkValidity()) {
      formulario.classList.add("was-validated");
      return;
    }

    const datos = leerFormulario();
    const url = editando
      ? cfg.endpoint + "/" + encodeURIComponent(editando[cfg.idCampo])
      : cfg.endpoint;

    try {
      const respuesta = await fetch(url, {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
      });
      const resultado = await leerRespuesta(respuesta);

      if (!respuesta.ok) {
        throw new Error(textoDeError(resultado, respuesta));
      }

      modal.hide();
      mostrarMensaje(
        editando ? "Registro actualizado correctamente." : "Registro creado correctamente.",
        "success"
      );
      cargar();
    } catch (error) {
      // El formulario sigue abierto para que el usuario no pierda lo escrito
      mostrarErrorFormulario("No se pudo guardar: " + error.message);
    }
  }

  // ---------- Eliminar ----------

  async function eliminar(registro) {
    const identificador = registro[cfg.idCampo];
    if (!confirm("¿Eliminar el registro " + identificador + "?")) return;

    try {
      const respuesta = await fetch(
        cfg.endpoint + "/" + encodeURIComponent(identificador),
        { method: "DELETE" }
      );

      if (!respuesta.ok) {
        throw new Error(
          respuesta.status === 404
            ? "el registro ya no existe."
            : "puede que esté en uso por otros datos."
        );
      }

      mostrarMensaje("Registro eliminado correctamente.", "success");
      cargar();
    } catch (error) {
      mostrarMensaje("No se pudo eliminar: " + error.message, "danger");
    }
  }

  // ---------- Inicio ----------

  document.getElementById("btnNuevo").addEventListener("click", function () {
    abrirFormulario(null);
  });
  formulario.addEventListener("submit", guardar);

  crearEncabezado();
  cargar();
})();
