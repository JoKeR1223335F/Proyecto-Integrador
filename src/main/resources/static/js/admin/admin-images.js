/*
 * Galería y carga de imágenes de destinos.
 * La API solo expone listado por destino y subida multipart.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;
  const alerta = document.getElementById("adminAlerta");
  const galeria = document.getElementById("imagenGaleria");
  const selector = document.getElementById("imagenDestinoSelect");
  const conteo = document.getElementById("imagenConteo");
  const formulario = document.getElementById("imagenForm");

  function mostrarError(mensaje) {
    UI.mostrarMensaje(alerta, mensaje, "danger");
  }

  function textoDestino(destino) {
    return "#" + destino.idDestino + " — " + destino.nombre;
  }

  async function cargarDestinos() {
    const destinos = await UI.fetchJson("/api/destinos");
    return Array.isArray(destinos) ? destinos : [];
  }

  function llenarSelector(destinos, seleccionado) {
    selector.innerHTML = "";

    const vacio = document.createElement("option");
    vacio.value = "";
    vacio.textContent = "— Selecciona un destino —";
    selector.appendChild(vacio);

    destinos.forEach(function (destino) {
      const opcion = document.createElement("option");
      opcion.value = destino.idDestino;
      opcion.textContent = textoDestino(destino);
      selector.appendChild(opcion);
    });

    const parametros = new URLSearchParams(window.location.search);
    const inicial = seleccionado || parametros.get("idDestino") ||
      (destinos.length ? destinos[0].idDestino : "");

    if (inicial) {
      selector.value = String(inicial);
    }
  }

  function crearTarjeta(imagen) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "admin-gallery-card";

    const img = document.createElement("img");
    img.src = imagen.urlImagen;
    img.alt = imagen.textoAlternativo || "Imagen del destino";
    img.loading = "lazy";
    tarjeta.appendChild(img);

    const cuerpo = document.createElement("div");
    cuerpo.className = "admin-gallery-body";

    const titulo = document.createElement("h3");
    titulo.textContent = imagen.textoAlternativo || "Imagen #" + imagen.idDestinoImagen;
    cuerpo.appendChild(titulo);

    const detalles = document.createElement("p");
    detalles.textContent = "Orden " + imagen.orden + " · " + UI.formatoFecha(imagen.creadoEn);
    cuerpo.appendChild(detalles);

    const acciones = document.createElement("div");
    acciones.className = "admin-gallery-actions";

    if (imagen.esPrincipal) {
      const badge = document.createElement("span");
      badge.className = "admin-badge admin-badge-success";
      badge.textContent = "Principal";
      acciones.appendChild(badge);
    } else {
      const badge = document.createElement("span");
      badge.className = "admin-badge admin-badge-secondary";
      badge.textContent = "Galería";
      acciones.appendChild(badge);
    }

    const abrir = document.createElement("a");
    abrir.className = "btn btn-sm btn-outline-secondary";
    abrir.href = imagen.urlImagen;
    abrir.target = "_blank";
    abrir.rel = "noopener";
    abrir.textContent = "Abrir";
    acciones.appendChild(abrir);

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "btn btn-sm btn-outline-danger";
    eliminar.textContent = "Eliminar";
    eliminar.addEventListener("click", async function () {
      if (!window.confirm("¿Eliminar esta imagen de la galería? Esta acción no se puede deshacer.")) {
        return;
      }

      try {
        UI.ocultarMensaje(alerta);
        await UI.fetchJson("/api/destino-imagenes/" + encodeURIComponent(imagen.idDestinoImagen), {
          method: "DELETE"
        });
        UI.mostrarMensaje(alerta, "Imagen eliminada correctamente.", "success");
        cargarGaleria();
      } catch (error) {
        mostrarError("No se pudo eliminar la imagen: " + error.message);
      }
    });
    acciones.appendChild(eliminar);

    cuerpo.appendChild(acciones);
    cuerpo.appendChild(formularioCorreccion(imagen));
    tarjeta.appendChild(cuerpo);

    return tarjeta;
  }

  function formularioCorreccion(imagen) {
    const detalles = document.createElement("details");
    detalles.className = "mt-2";
    const titulo = document.createElement("summary");
    titulo.textContent = "Corregir imagen";
    const formulario = document.createElement("form");
    formulario.className = "d-grid gap-2 mt-2";
    const texto = document.createElement("input");
    texto.className = "form-control form-control-sm";
    texto.placeholder = "Texto alternativo";
    texto.setAttribute("aria-label", "Texto alternativo");
    texto.maxLength = 250;
    texto.value = imagen.textoAlternativo || "";
    const orden = document.createElement("input");
    orden.className = "form-control form-control-sm";
    orden.type = "number";
    orden.min = "0";
    orden.required = true;
    orden.value = imagen.orden;
    orden.setAttribute("aria-label", "Orden");
    const etiqueta = document.createElement("label");
    const principal = document.createElement("input");
    principal.type = "checkbox";
    principal.checked = imagen.esPrincipal;
    etiqueta.append(principal, " Usar como portada");
    const guardar = document.createElement("button");
    guardar.className = "btn btn-outline-primary btn-sm";
    guardar.textContent = "Guardar corrección";
    formulario.append(texto, orden, etiqueta, guardar);
    formulario.addEventListener("submit", async evento => {
      evento.preventDefault();
      guardar.disabled = true;
      try {
        await UI.fetchJson("/api/destino-imagenes/" + encodeURIComponent(imagen.idDestinoImagen), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            textoAlternativo: texto.value.trim(),
            orden: Number(orden.value),
            esPrincipal: principal.checked
          })
        });
        await cargarGaleria();
        UI.mostrarMensaje(alerta, "Imagen actualizada.", "success");
      } catch (error) {
        mostrarError(error.message);
      } finally {
        guardar.disabled = false;
      }
    });
    detalles.append(titulo, formulario);
    return detalles;
  }

  let versionGaleria = 0;

  async function cargarGaleria() {
    if (!galeria) return;

    const version = ++versionGaleria;
    const idDestino = selector.value;

    if (!idDestino) {
      galeria.innerHTML = '<div class="admin-empty"><h4>Selecciona un destino</h4><p>Elige un destino para revisar sus imágenes.</p></div>';
      conteo.textContent = "—";
      return;
    }

    galeria.innerHTML = '<div class="admin-empty"><p>Cargando imágenes...</p></div>';

    try {
      UI.ocultarMensaje(alerta);
      const imagenes = await UI.fetchJson("/api/destino-imagenes/destino/" + encodeURIComponent(idDestino));
      if (version !== versionGaleria) return;
      const lista = Array.isArray(imagenes) ? imagenes : [];

      galeria.innerHTML = "";
      conteo.textContent = lista.length + (lista.length === 1 ? " imagen" : " imágenes");

      if (lista.length === 0) {
        galeria.innerHTML =
          '<div class="admin-empty"><h4>Sin imágenes</h4>' +
          '<p>Este destino todavía no tiene fotografías en su galería.</p>' +
          '<a class="btn btn-viajo btn-sm" href="/admin/destino-imagenes/formulario?idDestino=' +
          encodeURIComponent(idDestino) + '">+ Subir la primera</a></div>';
        return;
      }

      lista.forEach(function (imagen) {
        galeria.appendChild(crearTarjeta(imagen));
      });
    } catch (error) {
      if (version !== versionGaleria) return;
      galeria.innerHTML = "";
      mostrarError("No se pudieron cargar las imágenes: " + error.message);
    }
  }

  function iniciarGaleria() {
    cargarDestinos()
      .then(function (destinos) {
        llenarSelector(destinos);
        selector.addEventListener("change", cargarGaleria);
        cargarGaleria();
      })
      .catch(function (error) {
        mostrarError("No se pudieron cargar los destinos: " + error.message);
      });

    const parametros = new URLSearchParams(window.location.search);
    if (parametros.get("ok")) {
      UI.mostrarMensaje(alerta, parametros.get("ok"), "success");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }

  function iniciarFormulario() {
    const campoDestino = document.getElementById("idDestino");
    const archivo = document.getElementById("archivo");
    const preview = document.getElementById("imagenPreview");
    const guardar = document.getElementById("imagenGuardar");

    cargarDestinos()
      .then(function (destinos) {
        campoDestino.innerHTML = "";

        const vacio = document.createElement("option");
        vacio.value = "";
        vacio.textContent = "— Selecciona un destino —";
        campoDestino.appendChild(vacio);

        destinos.forEach(function (destino) {
          const opcion = document.createElement("option");
          opcion.value = destino.idDestino;
          opcion.textContent = textoDestino(destino);
          campoDestino.appendChild(opcion);
        });

        const parametros = new URLSearchParams(window.location.search);
        const inicial = parametros.get("idDestino");
        if (inicial) campoDestino.value = String(inicial);
      })
      .catch(function (error) {
        mostrarError("No se pudieron cargar los destinos: " + error.message);
      });

    archivo.addEventListener("change", function () {
      const seleccionado = archivo.files && archivo.files[0];
      if (preview.src.startsWith("blob:")) URL.revokeObjectURL(preview.src);
      preview.classList.add("d-none");
      preview.removeAttribute("src");

      if (!seleccionado) return;

      if (seleccionado.type && !["image/jpeg", "image/png", "image/gif"].includes(seleccionado.type)) {
        mostrarError("Selecciona una imagen PNG, JPEG o GIF.");
        archivo.value = "";
        return;
      }

      if (seleccionado.size > 5 * 1024 * 1024) {
        mostrarError("La imagen no debe superar los 5 MB.");
        archivo.value = "";
        return;
      }

      UI.ocultarMensaje(alerta);
      preview.src = URL.createObjectURL(seleccionado);
      preview.classList.remove("d-none");
    });

    formulario.addEventListener("submit", async function (evento) {
      evento.preventDefault();

      if (!formulario.checkValidity()) {
        formulario.classList.add("was-validated");
        formulario.reportValidity();
        return;
      }

      const datos = new FormData();
      datos.append("archivo", archivo.files[0]);
      datos.append("idDestino", campoDestino.value);
      datos.append("textoAlternativo", document.getElementById("textoAlternativo").value.trim());
      datos.append("esPrincipal", document.getElementById("esPrincipal").checked ? "true" : "false");
      datos.append("orden", document.getElementById("orden").value || "0");

      try {
        UI.ocultarMensaje(alerta);
        guardar.disabled = true;
        guardar.textContent = "Subiendo...";

        await UI.fetchJson("/api/destino-imagenes/subir", {
          method: "POST",
          body: datos
        });

        window.location.href = "/admin/destino-imagenes?idDestino=" +
          encodeURIComponent(campoDestino.value) +
          "&ok=" + encodeURIComponent("Imagen subida correctamente.");
      } catch (error) {
        mostrarError("No se pudo subir la imagen: " + error.message);
      } finally {
        guardar.disabled = false;
        guardar.textContent = "Subir imagen";
      }
    });
  }

  if (galeria && selector) iniciarGaleria();
  if (formulario) iniciarFormulario();
})();
