/*
 * Formulario genérico del panel de administración.
 * Sirve tanto para crear como para editar registros.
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

  const parametros = new URLSearchParams(window.location.search);
  const id = parametros.get("id");
  const editando = id !== null && id !== "";
  const alerta = document.getElementById("adminAlerta");
  const formulario = document.getElementById("adminForm");
  const contenedor = document.getElementById("adminFormFields");
  const titulo = document.getElementById("adminFormTitulo");
  const subtitulo = document.getElementById("adminFormSubtitulo");
  const nota = document.getElementById("adminFormNota");
  const cancelar = document.getElementById("adminCancelar");
  const guardar = document.getElementById("adminGuardar");

  let original = null;

  function camposFormulario() {
    return (config.fields || []).filter(function (campo) {
      return campo.form !== false;
    });
  }

  function esRequerido(campo) {
    if (campo.required) return true;
    if (campo.requiredOnCreate && !editando) return true;
    return false;
  }

  function crearEtiqueta(campo) {
    const etiqueta = document.createElement("label");
    etiqueta.htmlFor = "campo-" + campo.name;
    etiqueta.textContent = campo.label;

    if (esRequerido(campo)) {
      const marca = document.createElement("span");
      marca.className = "required";
      marca.textContent = " *";
      etiqueta.appendChild(marca);
    }

    return etiqueta;
  }

  function crearEntrada(campo, valor) {
    let entrada;

    if (campo.type === "textarea" || campo.type === "json") {
      entrada = document.createElement("textarea");
      entrada.rows = campo.type === "json" ? 7 : 3;
      entrada.className = campo.type === "json" ? "admin-json" : "";
    } else if (campo.type === "select" || campo.type === "relation") {
      entrada = document.createElement("select");
      const opciones = UI.opcionesDeCampo(campo);
      UI.agregarOpciones(entrada, opciones, UI.valorParaInput(campo, valor), !esRequerido(campo));
    } else if (campo.type === "checkbox") {
      entrada = document.createElement("input");
      entrada.type = "checkbox";
      entrada.className = "form-check-input";
    } else {
      entrada = document.createElement("input");
      entrada.type = campo.type === "email" ? "email"
        : campo.type === "password" ? "password"
        : campo.type === "number" ? "number"
        : campo.type === "date" ? "date"
        : campo.type === "datetime" ? "datetime-local"
        : "text";
    }

    entrada.id = "campo-" + campo.name;
    entrada.name = campo.name;

    if (entrada.type === "number" || entrada.type === "date") {
      if (campo.min !== undefined) entrada.min = campo.min;
      if (campo.max !== undefined) entrada.max = campo.max;
    } else if (campo.max && entrada.tagName !== "SELECT") {
      entrada.maxLength = campo.max;
    }
    if (campo.step && entrada.type === "number") entrada.step = campo.step;
    if (campo.pattern && entrada.tagName === "INPUT") entrada.pattern = campo.pattern;

    if (esRequerido(campo) && campo.type !== "checkbox") {
      entrada.required = true;
    }

    if (campo.type === "checkbox") {
      entrada.checked = Boolean(valor);
    } else if (campo.type === "datetime" || campo.type === "date") {
      entrada.value = UI.valorParaInput(campo, valor);
    } else if (campo.type !== "password") {
      entrada.value = valor === null || valor === undefined ? "" : String(valor);
    }

    if (campo.type === "password") {
      entrada.placeholder = editando ? "Dejar vacío para conservar" : "Hash BCrypt";
    }

    if (editando && campo.readonlyOnEdit) {
      if (entrada.tagName === "SELECT") {
        entrada.disabled = true;
      } else if (entrada.tagName === "INPUT" || entrada.tagName === "TEXTAREA") {
        entrada.readOnly = true;
      }
    }

    return entrada;
  }

  function agregarCampo(campo) {
    const grupo = document.createElement("div");
    grupo.className = "admin-field" + (campo.wide || campo.type === "json" || campo.type === "textarea" ? " admin-field-wide" : "");

    if (campo.type === "checkbox") {
      const check = document.createElement("div");
      check.className = "form-check";

      const valor = original ? UI.getPath(original, campo.name) : campo.defaultValue;
      const entrada = crearEntrada(campo, valor);
      const etiqueta = document.createElement("label");
      etiqueta.className = "form-check-label";
      etiqueta.htmlFor = entrada.id;
      etiqueta.textContent = campo.label;

      check.appendChild(entrada);
      check.appendChild(etiqueta);
      grupo.appendChild(check);
    } else {
      grupo.appendChild(crearEtiqueta(campo));
      const valor = original ? UI.getPath(original, campo.name) : campo.defaultValue;
      grupo.appendChild(crearEntrada(campo, valor));
    }

    if (campo.help) {
      const ayuda = document.createElement("div");
      ayuda.className = "admin-help";
      ayuda.textContent = campo.help;
      grupo.appendChild(ayuda);
    }

    contenedor.appendChild(grupo);
  }

  function mostrarError(mensaje) {
    UI.mostrarMensaje(alerta, mensaje, "danger");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function cargar() {
    try {
      UI.ocultarMensaje(alerta);
      await UI.cargarRelaciones(config);

      if (editando) {
        original = await UI.fetchJson(config.endpoint + "/" + encodeURIComponent(id));
      }

      titulo.textContent = (editando ? "Editar " : "Nuevo ") + config.singular;
      subtitulo.textContent = editando
        ? "Modifica la información del registro y guarda los cambios."
        : "Completa la información para crear un nuevo registro.";

      if (config.formNote) {
        nota.textContent = config.formNote;
        nota.classList.remove("d-none");
      }

      cancelar.href = config.basePath;

      contenedor.innerHTML = "";
      const campos = camposFormulario();

      if (campos.length === 0) {
        contenedor.innerHTML = '<div class="admin-empty"><p>Este formulario no tiene campos editables.</p></div>';
        return;
      }

      campos.forEach(agregarCampo);
    } catch (error) {
      contenedor.innerHTML = "";
      mostrarError("No se pudo cargar la información: " + error.message);
    }
  }

  function leerFormulario() {
    const valores = {};

    camposFormulario().forEach(function (campo) {
      const entrada = document.getElementById("campo-" + campo.name);
      if (!entrada) return;
      valores[campo.name] = UI.convertirValor(campo, entrada);
    });

    return valores;
  }

  async function guardarFormulario(evento) {
    evento.preventDefault();

    if (!formulario.checkValidity()) {
      formulario.classList.add("was-validated");
      formulario.reportValidity();
      return;
    }

    try {
      UI.ocultarMensaje(alerta);
      guardar.disabled = true;
      guardar.textContent = "Guardando...";

      const valores = leerFormulario();
      const payload = UI.construirPayload(config, original, valores);
      const url = editando
        ? config.endpoint + "/" + encodeURIComponent(id)
        : config.endpoint;

      await UI.fetchJson(url, {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const mensaje = editando ? "Registro actualizado correctamente." : "Registro creado correctamente.";
      window.location.href = config.basePath + "?ok=" + encodeURIComponent(mensaje);
    } catch (error) {
      mostrarError("No se pudo guardar: " + error.message);
    } finally {
      guardar.disabled = false;
      guardar.textContent = "Guardar";
    }
  }

  /* Inicio */

  formulario.addEventListener("submit", guardarFormulario);
  cargar();
})();
