/*
 * Formulario dinámico generado desde campo_formulario y regla_validacion.
 * Al enviar crea una SolicitudRegistro real.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;
  const alerta = document.getElementById("adminAlerta");
  const formulario = document.getElementById("formularioDinamico");
  const contenedor = document.getElementById("formularioCampos");
  const reglasContenedor = document.getElementById("formularioReglas");
  const cantidad = document.getElementById("formularioCantidad");
  const enviar = document.getElementById("formularioEnviar");
  const detalle = document.getElementById("formularioDetalle");
  const preview = document.getElementById("formularioPreview");
  const exito = document.getElementById("formularioExito");
  const tarjeta = document.getElementById("formularioTarjeta");
  const exitoTexto = document.getElementById("formularioExitoTexto");
  const exitoEnlace = document.getElementById("formularioExitoEnlace");

  let campos = [];
  let reglasPorCampo = {};
  let estados = [];
  let estadoSeleccionado = null;

  function mostrarError(mensaje) {
    UI.mostrarMensaje(alerta, mensaje, "danger");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function esCorreo(codigo) {
    return /correo|email/i.test(codigo);
  }

  function esTelefono(codigo) {
    return /telefono|celular|movil/i.test(codigo);
  }

  function esContrasena(codigo) {
    return /contrasena|password|clave/i.test(codigo);
  }

  function tipoDeCampo(codigo) {
    if (esCorreo(codigo)) return "email";
    if (esTelefono(codigo)) return "tel";
    if (esContrasena(codigo)) return "password";
    if (/fecha|nacimiento|cumple/i.test(codigo)) return "date";
    if (/sitio|web|url|enlace/i.test(codigo)) return "url";
    return "text";
  }

  function analizarRegla(texto) {
    const regla = String(texto || "");
    const resultado = {
      min: null,
      max: null,
      soloDigitos: false,
      correo: false,
      requerido: !/opcional/i.test(regla)
    };

    const rango = regla.match(/entre\s+(\d+)\s+y\s+(\d+)/i);
    if (rango) {
      resultado.min = Number(rango[1]);
      resultado.max = Number(rango[2]);
    }

    const minimo = regla.match(/m[íi]nimo\s+(?:de\s+)?(\d+)/i);
    if (minimo && resultado.min === null) resultado.min = Number(minimo[1]);

    const maximo = regla.match(/m[áa]ximo\s+(?:de\s+)?(\d+)/i);
    if (maximo && resultado.max === null) resultado.max = Number(maximo[1]);

    if (/d[íi]gitos|num[ée]ric|solo n[úu]meros/i.test(regla)) {
      resultado.soloDigitos = true;
    }

    if (/correo|email/i.test(regla)) {
      resultado.correo = true;
    }

    return resultado;
  }

  function crearReglaVisual(regla) {
    const item = document.createElement("div");
    item.className = "mb-3 pb-3";
    item.style.borderBottom = "1px solid #edf1ef";

    const codigo = document.createElement("div");
    codigo.className = "d-flex align-items-center justify-content-between gap-2";
    const nombre = document.createElement("strong");
    nombre.style.fontSize = "0.82rem";
    nombre.textContent = regla.campo;
    codigo.appendChild(nombre);

    const badge = document.createElement("span");
    badge.className = "admin-badge admin-badge-info";
    badge.textContent = "Regla";
    codigo.appendChild(badge);
    item.appendChild(codigo);

    const descripcion = document.createElement("p");
    descripcion.className = "mb-1 mt-2";
    descripcion.style.fontSize = "0.8rem";
    descripcion.textContent = regla.regla;
    item.appendChild(descripcion);

    const mensaje = document.createElement("p");
    mensaje.className = "mb-0";
    mensaje.style.color = "#6d7c88";
    mensaje.style.fontSize = "0.75rem";
    mensaje.textContent = "Mensaje: " + regla.mensaje;
    item.appendChild(mensaje);

    return item;
  }

  function actualizarPreview() {
    if (!detalle || !preview) return;

    const datos = {};
    campos.forEach(function (campo) {
      const entrada = document.getElementById("campo-" + campo.codigo);
      if (!entrada) return;
      datos[campo.codigo] = esContrasena(campo.codigo)
        ? (entrada.value ? "••••••••" : "")
        : entrada.value;
    });

    preview.textContent = JSON.stringify(datos, null, 2);
    detalle.hidden = campos.length === 0;
  }

  function mensajeDeCampo(campo, tipo) {
    const regla = reglasPorCampo[campo.codigo];
    if (regla && regla.mensaje) return regla.mensaje;

    if (tipo === "correo") return "Ingresa un correo electrónico válido.";
    if (tipo === "telefono") return "Ingresa un teléfono válido.";
    return "El campo \"" + campo.etiqueta + "\" es obligatorio.";
  }

  function validar(campo, entrada, configuracion) {
    const valor = entrada.value.trim();
    let error = null;

    if (configuracion.requerido && valor === "") {
      error = mensajeDeCampo(campo, "obligatorio");
    } else if (valor !== "") {
      if ((configuracion.correo || entrada.type === "email") &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
        error = mensajeDeCampo(campo, "correo");
      } else if (configuracion.soloDigitos && !/^\+?[0-9]+$/.test(valor)) {
        error = mensajeDeCampo(campo, "telefono");
      } else if (configuracion.soloDigitos && configuracion.min !== null &&
        valor.replace(/\D/g, "").length < configuracion.min) {
        error = mensajeDeCampo(campo, "telefono");
      } else if (configuracion.soloDigitos && configuracion.max !== null &&
        valor.replace(/\D/g, "").length > configuracion.max) {
        error = mensajeDeCampo(campo, "telefono");
      } else if (configuracion.min !== null && !configuracion.soloDigitos &&
        valor.length < configuracion.min) {
        error = mensajeDeCampo(campo, "longitud");
      } else if (configuracion.max !== null && !configuracion.soloDigitos &&
        valor.length > configuracion.max) {
        error = mensajeDeCampo(campo, "longitud");
      }
    }

    marcarError(entrada, error);
    return !error;
  }

  function marcarError(entrada, mensaje) {
    const grupo = entrada.closest(".admin-field");
    if (!grupo) return;

    let error = grupo.querySelector(".admin-field-error");

    if (!mensaje) {
      entrada.classList.remove("is-invalid");
      if (error) error.remove();
      return;
    }

    entrada.classList.add("is-invalid");

    if (!error) {
      error = document.createElement("div");
      error.className = "admin-field-error";
      grupo.appendChild(error);
    }

    error.textContent = mensaje;
  }

  function crearCampo(campo) {
    const regla = reglasPorCampo[campo.codigo] || null;
    const configuracion = analizarRegla(regla ? regla.regla : "");
    const tipo = tipoDeCampo(campo.codigo);

    const grupo = document.createElement("div");
    grupo.className = "admin-field" + (tipo === "text" ? "" : "");

    const etiqueta = document.createElement("label");
    etiqueta.htmlFor = "campo-" + campo.codigo;
    etiqueta.textContent = campo.etiqueta;

    if (configuracion.requerido) {
      const marca = document.createElement("span");
      marca.className = "required";
      marca.textContent = " *";
      etiqueta.appendChild(marca);
    }
    grupo.appendChild(etiqueta);

    const entrada = document.createElement("input");
    entrada.type = tipo;
    entrada.id = "campo-" + campo.codigo;
    entrada.name = campo.codigo;
    entrada.autocomplete = esCorreo(campo.codigo) ? "email"
      : esTelefono(campo.codigo) ? "tel"
      : esContrasena(campo.codigo) ? "new-password"
      : "off";

    if (configuracion.requerido) entrada.required = true;

    if (configuracion.min !== null) {
      if (configuracion.soloDigitos && tipo === "tel") {
        entrada.pattern = "^\\+?[0-9]{" + configuracion.min + "," + configuracion.max + "}$";
      } else if (tipo === "text") {
        entrada.minLength = configuracion.min;
      }
    }

    if (configuracion.max !== null) {
      if (configuracion.soloDigitos && tipo === "tel") {
        entrada.maxLength = configuracion.max + 1;
      } else if (tipo === "text") {
        entrada.maxLength = configuracion.max;
      }
    }

    if (esTelefono(campo.codigo) && !configuracion.soloDigitos) {
      entrada.pattern = "^\\+?[0-9]{7,15}$";
    }

    if (esCorreo(campo.codigo)) {
      entrada.placeholder = "usuario@dominio.com";
    } else if (esTelefono(campo.codigo)) {
      entrada.placeholder = "+51 987654321";
    }

    grupo.appendChild(entrada);

    if (regla) {
      const ayuda = document.createElement("div");
      ayuda.className = "admin-rule";
      ayuda.textContent = "✓ " + regla.regla;
      grupo.appendChild(ayuda);
    }

    entrada.addEventListener("input", function () {
      validar(campo, entrada, configuracion);
      actualizarPreview();
    });

    entrada.addEventListener("blur", function () {
      if (entrada.value.trim() !== "") {
        validar(campo, entrada, configuracion);
      }
    });

    return grupo;
  }

  function prepararEstado() {
    estadoSeleccionado = estados.find(function (estado) {
      return estado.codigo === "EN_CAPTURA";
    }) || estados.find(function (estado) {
      return estado.esFinal === false;
    }) || estados[0] || null;
  }

  async function cargar() {
    try {
      const respuestas = await Promise.all([
        UI.fetchJson("/api/campos-formulario"),
        UI.fetchJson("/api/reglas-validacion"),
        UI.fetchJson("/api/estados-registro")
      ]);

      campos = Array.isArray(respuestas[0]) ? respuestas[0] : [];
      const reglas = Array.isArray(respuestas[1]) ? respuestas[1] : [];
      estados = Array.isArray(respuestas[2]) ? respuestas[2] : [];

      reglasPorCampo = {};
      reglas.forEach(function (regla) {
        reglasPorCampo[regla.campo] = regla;
      });

      reglasContenedor.innerHTML = "";
      if (reglas.length === 0) {
        reglasContenedor.innerHTML = '<p class="text-muted small mb-0">No hay reglas de validación configuradas.</p>';
      } else {
        reglas.forEach(function (regla) {
          reglasContenedor.appendChild(crearReglaVisual(regla));
        });
      }

      contenedor.innerHTML = "";

      if (campos.length === 0) {
        contenedor.innerHTML =
          '<div class="admin-empty"><h4>No hay campos configurados</h4>' +
          '<p>Agrega campos en el catálogo para generar el formulario dinámico.</p>' +
          '<a class="btn btn-viajo btn-sm" href="/admin/campos-formulario">Administrar campos</a></div>';
        cantidad.textContent = "0 campos";
        return;
      }

      campos.forEach(function (campo) {
        contenedor.appendChild(crearCampo(campo));
      });

      prepararEstado();
      cantidad.textContent = campos.length + (campos.length === 1 ? " campo" : " campos");
      enviar.disabled = false;
      actualizarPreview();
    } catch (error) {
      contenedor.innerHTML = "";
      mostrarError("No se pudo cargar el formulario: " + error.message);
    }
  }

  function obtenerValores() {
    const valores = {};

    campos.forEach(function (campo) {
      const entrada = document.getElementById("campo-" + campo.codigo);
      if (!entrada) return;
      valores[campo.codigo] = entrada.value.trim();
    });

    return valores;
  }

  function validarFormulario() {
    let valido = true;
    let primero = null;

    campos.forEach(function (campo) {
      const entrada = document.getElementById("campo-" + campo.codigo);
      if (!entrada) return;

      const regla = reglasPorCampo[campo.codigo];
      const configuracion = analizarRegla(regla ? regla.regla : "");
      const correcto = validar(campo, entrada, configuracion);

      if (!correcto) {
        valido = false;
        if (!primero) primero = entrada;
      }
    });

    if (primero) primero.focus();

    return valido;
  }

  function buscarCorreo(valores) {
    const codigoCorreo = Object.keys(valores).find(function (codigo) {
      return esCorreo(codigo);
    });

    return codigoCorreo ? valores[codigoCorreo] : null;
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();

    if (!validarFormulario()) {
      mostrarError("Revisa los campos marcados en rojo antes de enviar la solicitud.");
      return;
    }

    if (!estadoSeleccionado) {
      mostrarError("No hay estados de registro configurados. Crea un estado EN_CAPTURA para continuar.");
      return;
    }

    const valores = obtenerValores();
    const correo = buscarCorreo(valores);

    if (!correo) {
      mostrarError("El formulario necesita al menos un campo de correo electrónico.");
      return;
    }

    const cuerpo = {
      estadoRegistro: { codigo: estadoSeleccionado.codigo },
      correo: correo,
      datosEnviados: valores,
      intentos: 0,
      observaciones: "Solicitud creada desde el formulario dinámico del panel de administración."
    };

    try {
      UI.ocultarMensaje(alerta);
      enviar.disabled = true;
      enviar.textContent = "Enviando...";

      const solicitud = await UI.fetchJson("/api/solicitudes-registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo)
      });

      tarjeta.querySelector("#formularioDinamico").classList.add("d-none");
      exito.classList.remove("d-none");

      const id = solicitud && solicitud.idSolicitudRegistro;

      if (id) {
        exitoTexto.textContent = "La solicitud #" + id + " quedó en estado " +
          estadoSeleccionado.codigo + " y ya aparece en el listado del sistema.";
        exitoEnlace.href = "/admin/solicitudes-registro/" + encodeURIComponent(id);
      } else {
        exitoTexto.textContent = "La solicitud se guardó correctamente.";
        exitoEnlace.href = "/admin/solicitudes-registro";
      }
    } catch (error) {
      mostrarError("No se pudo registrar la solicitud: " + error.message);
      enviar.disabled = false;
      enviar.textContent = "Enviar solicitud";
    }
  }

  formulario.addEventListener("submit", enviarFormulario);

  cargar();
})();
