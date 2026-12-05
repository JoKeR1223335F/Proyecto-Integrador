/*
 * Utilidades compartidas por las pantallas del panel de administración.
 */
(function () {
  "use strict";

  function getPath(obj, path) {
    if (!obj || !path) return undefined;
    return path.split(".").reduce(function (acc, key) {
      return acc === null || acc === undefined ? undefined : acc[key];
    }, obj);
  }

  async function fetchJson(url, options) {
    const opciones = Object.assign({ credentials: "same-origin" }, options || {});
    const respuesta = await window.viajoFetch(url, opciones);

    if (respuesta.status === 401) {
      window.location.href = "/admin/login?sesion=expirada";
      throw new Error("La sesión de administrador ya no está activa.");
    }

    const texto = await respuesta.text();
    let datos = null;

    if (texto) {
      try {
        datos = JSON.parse(texto);
      } catch (e) {
        datos = texto;
      }
    }

    if (!respuesta.ok) {
      const mensaje = typeof datos === "string"
        ? datos
        : (datos && (datos.message || datos.error || datos.mensaje))
        || ("Error " + respuesta.status);
      throw new Error(mensaje);
    }

    return datos;
  }

  function formatoFecha(valor) {
    if (!valor) return "—";
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return String(valor);
    const esFechaSinHora = /^\d{4}-\d{2}-\d{2}$/.test(valor);
    return fecha.toLocaleDateString("es-PE", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: esFechaSinHora ? "UTC" : undefined
    });
  }

  function formatoFechaHora(valor) {
    if (!valor) return "—";
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) return String(valor);
    return fecha.toLocaleString("es-PE", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function acortar(valor, maximo) {
    if (valor === null || valor === undefined || valor === "") return "—";
    const texto = String(valor);
    const limite = maximo || 70;
    return texto.length > limite ? texto.slice(0, limite - 1) + "…" : texto;
  }

  function jsonBonito(valor) {
    if (valor === null || valor === undefined || valor === "") return "";
    if (typeof valor === "string") {
      try {
        return JSON.stringify(JSON.parse(valor), null, 2);
      } catch (e) {
        return valor;
      }
    }
    return JSON.stringify(valor, null, 2);
  }

  function varianteBadge(valor) {
    const texto = String(valor === null || valor === undefined ? "" : valor).toUpperCase();

    if (["ACTIVO", "APROBADO", "APROBADA", "CONFIRMADA", "RESUELTO", "PUBLICADO", "TRUE", "SÍ", "SI", "INFO", "ALMACENADO"].includes(texto)) {
      return "success";
    }
    if (["PENDIENTE", "BORRADOR", "EN_CAPTURA", "CORRECCION_REQUERIDA", "WARN", "ADVERTENCIA", "INACTIVO"].includes(texto)) {
      return "warning";
    }
    if (["RECHAZADO", "RECHAZADA", "BLOQUEADO", "ERROR", "FALLA_TECNICA", "CANCELADO_INACTIVIDAD", "EXPIRADA", "DESCARTADO"].includes(texto)) {
      return "danger";
    }
    if (["COMENTARIO", "MODERACION", "PUBLICACION", "SISTEMA", "DEBUG"].includes(texto)) {
      return "info";
    }
    return "secondary";
  }

  function crearBadge(texto) {
    const badge = document.createElement("span");
    badge.className = "admin-badge admin-badge-" + varianteBadge(texto);
    badge.textContent = texto === null || texto === undefined || texto === "" ? "—" : String(texto);
    return badge;
  }

  function mostrarMensaje(elemento, texto, tipo) {
    if (!elemento) return;
    elemento.className = "alert alert-" + (tipo || "info") + " admin-alert";
    elemento.textContent = texto;
    elemento.classList.remove("d-none");
  }

  function ocultarMensaje(elemento) {
    if (!elemento) return;
    elemento.className = "alert admin-alert d-none";
    elemento.textContent = "";
  }

  function clonar(valor) {
    return valor === null || valor === undefined ? valor : JSON.parse(JSON.stringify(valor));
  }

  function opcionesDeCampo(campo) {
    if (campo.type === "relation") {
      return (campo._rows || []).map(function (fila) {
        return {
          valor: fila[campo.valueField],
          texto: campo.optionLabel
            ? campo.optionLabel(fila)
            : fila[campo.labelField]
        };
      });
    }

    return (campo.options || []).map(function (opcion) {
      if (opcion !== null && typeof opcion === "object") {
        return { valor: opcion.value, texto: opcion.label };
      }
      return { valor: opcion, texto: opcion };
    });
  }

  async function cargarRelaciones(config) {
    const campos = (config.fields || []).filter(function (campo) {
      return campo.type === "relation" && campo.endpoint;
    });

    const endpoints = [];
    campos.forEach(function (campo) {
      if (!endpoints.includes(campo.endpoint)) endpoints.push(campo.endpoint);
    });

    const respuestas = await Promise.all(endpoints.map(function (endpoint) {
      return fetchJson(endpoint).catch(function (error) {
        console.warn("No se pudo cargar " + endpoint, error);
        return [];
      });
    }));

    const porEndpoint = {};
    endpoints.forEach(function (endpoint, indice) {
      porEndpoint[endpoint] = Array.isArray(respuestas[indice]) ? respuestas[indice] : [];
    });

    campos.forEach(function (campo) {
      campo._rows = porEndpoint[campo.endpoint] || [];
    });

    return config;
  }

  function valorRelacionDeFila(campo, fila) {
    const anidado = fila[campo.name];
    if (anidado === null || anidado === undefined) return null;
    if (typeof anidado === "object") {
      return getPath(anidado, campo.valueField);
    }
    return anidado;
  }

  function etiquetaRelacion(campo, fila) {
    const valor = valorRelacionDeFila(campo, fila);
    if (valor === null || valor === undefined) return "—";

    const encontrado = (campo._rows || []).find(function (opcion) {
      return String(opcion[campo.valueField]) === String(valor);
    });

    if (encontrado) {
      return campo.optionLabel
        ? campo.optionLabel(encontrado)
        : encontrado[campo.labelField];
    }

    return String(valor);
  }

  function valorVisible(campo, fila) {
    if (typeof campo.display === "function") {
      return campo.display(fila);
    }

    if (campo.type === "relation") {
      return etiquetaRelacion(campo, fila);
    }

    const valor = getPath(fila, campo.name);

    if (campo.format) {
      return campo.format(valor, fila);
    }

    if (campo.type === "datetime") return formatoFechaHora(valor);
    if (campo.type === "date") return formatoFecha(valor);
    if (campo.type === "json") return valor ? acortar(JSON.stringify(valor), 70) : "—";
    if (campo.type === "checkbox" || campo.type === "boolean") return valor ? "Sí" : "No";

    return valor === null || valor === undefined || valor === "" ? "—" : String(valor);
  }

  function valorParaInput(campo, valor) {
    if (valor === null || valor === undefined) return "";
    if (campo.type === "datetime") return String(valor).slice(0, 16);
    if (campo.type === "date") return String(valor).slice(0, 10);
    if (campo.type === "json") return jsonBonito(valor);
    if (campo.type === "password") return "";
    if (campo.type === "relation") {
      if (typeof valor === "object") return getPath(valor, campo.valueField) || "";
      return valor;
    }
    return valor;
  }

  function convertirValor(campo, entrada) {
    if (campo.type === "checkbox" || campo.type === "boolean") {
      return entrada.checked;
    }

    const valor = entrada.value.trim();

    if (campo.type === "json") {
      if (valor === "") return null;
      try {
        return JSON.parse(valor);
      } catch (e) {
        throw new Error("El campo \"" + campo.label + "\" debe contener un JSON válido.");
      }
    }

    if (valor === "") return null;

    if (campo.type === "number" || campo.valueType === "number") {
      const numero = Number(valor);
      if (Number.isNaN(numero)) {
        throw new Error("El campo \"" + campo.label + "\" debe ser numérico.");
      }
      return campo.integer ? Math.trunc(numero) : numero;
    }

    return valor;
  }

  function construirPayload(config, original, valores) {
    const payload = original ? clonar(original) : {};

    (config.fields || []).forEach(function (campo) {
      if (campo.form === false || campo.readonly === true) return;
      if (!Object.prototype.hasOwnProperty.call(valores, campo.name)) return;

      const valor = valores[campo.name];

      // En edición, una contraseña en blanco conserva el valor anterior.
      if (campo.type === "password" && original && (valor === null || valor === "")) {
        return;
      }

      // Campos opcionales que deben conservar el valor por defecto del modelo.
      if (campo.omitIfNull && (valor === null || valor === "")) {
        return;
      }

      if (campo.type === "relation") {
        if (valor === null || valor === "") {
          payload[campo.name] = null;
          return;
        }

        if (campo.payloadMode === "scalar") {
          payload[campo.name] = valor;
        } else {
          const llave = campo.payloadKey || campo.valueField;
          payload[campo.name] = {};
          payload[campo.name][llave] = valor;
        }
        return;
      }

      payload[campo.name] = valor;
    });

    if (original && config.idField) {
      payload[config.idField] = original[config.idField];
    }

    if (typeof config.beforeSave === "function") {
      config.beforeSave(payload, original);
    }

    return payload;
  }

  function agregarOpciones(select, opciones, valorActual, permitirVacio) {
    select.innerHTML = "";

    if (permitirVacio) {
      const vacio = document.createElement("option");
      vacio.value = "";
      vacio.textContent = "— Sin asignar —";
      select.appendChild(vacio);
    }

    opciones.forEach(function (opcion) {
      const elemento = document.createElement("option");
      elemento.value = opcion.valor === null || opcion.valor === undefined ? "" : opcion.valor;
      elemento.textContent = opcion.texto === null || opcion.texto === undefined ? "" : opcion.texto;
      select.appendChild(elemento);
    });

    if (valorActual !== null && valorActual !== undefined && valorActual !== "") {
      select.value = String(valorActual);
    } else if (permitirVacio) {
      select.value = "";
    }
  }

  window.AdminUI = {
    getPath: getPath,
    fetchJson: fetchJson,
    formatoFecha: formatoFecha,
    formatoFechaHora: formatoFechaHora,
    acortar: acortar,
    jsonBonito: jsonBonito,
    varianteBadge: varianteBadge,
    crearBadge: crearBadge,
    mostrarMensaje: mostrarMensaje,
    ocultarMensaje: ocultarMensaje,
    clonar: clonar,
    opcionesDeCampo: opcionesDeCampo,
    cargarRelaciones: cargarRelaciones,
    etiquetaRelacion: etiquetaRelacion,
    valorVisible: valorVisible,
    valorParaInput: valorParaInput,
    convertirValor: convertirValor,
    construirPayload: construirPayload,
    agregarOpciones: agregarOpciones
  };
})();
