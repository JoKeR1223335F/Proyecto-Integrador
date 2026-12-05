
const API_DESTINOS = "/api/publico/destinos";
const API_CATEGORIAS = "/api/categorias-destino";
const IMAGEN_DEFAULT = "https://placehold.co/600x400?text=Destino";

let destinos = [];
let categorias = [];
let categoriaSeleccionada = null;

document.addEventListener("DOMContentLoaded", () => {
    cargarCategorias();
    cargarDestinos();

    document.getElementById("buscador")
        .addEventListener("input", filtrarDestinos);
});

// ======================================
// CARGAR DESTINOS E IMÁGENES
// ======================================

async function cargarDestinos() {
    const contenedor = document.getElementById("contenedorDestinos");

    try {
        const respuesta = await fetch(API_DESTINOS);

        if (!respuesta.ok) {
            throw new Error("Error al consultar destinos");
        }

        destinos = await respuesta.json();

        // Consultar imágenes de cada destino
        destinos = await Promise.all(
            destinos.map(async destino => {
                try {
                    const respuestaImagen = await fetch(
                        `${API_DESTINOS}/${destino.idDestino}/imagenes`
                    );

                    if (!respuestaImagen.ok) {
                        return {
                            ...destino,
                            imagenPrincipal: null
                        };
                    }

                    const imagenes = await respuestaImagen.json();

                    const principal = imagenes.find(
                        imagen => imagen.esPrincipal === true
                    );

                    const imagen = principal ||
                        imagenes.sort((a, b) => a.orden - b.orden)[0];

                    return {
                        ...destino,
                        imagenPrincipal: imagen?.urlImagen || null
                    };

                } catch (error) {
                    console.error(
                        `Error cargando imágenes del destino ${destino.idDestino}`,
                        error
                    );

                    return {
                        ...destino,
                        imagenPrincipal: null
                    };
                }
            })
        );

        const cargando = document.getElementById("cargando");

        if (cargando) {
            cargando.remove();
        }

        mostrarDestinos(destinos);

    } catch (error) {
        console.error(error);

        contenedor.innerHTML = `
            <div class="col-12 text-center text-danger">
                No fue posible cargar los destinos.
            </div>
        `;
    }
}

// ======================================
// CARGAR CATEGORÍAS
// ======================================

async function cargarCategorias() {
    try {
        const respuesta = await fetch(API_CATEGORIAS);

        if (!respuesta.ok) {
            throw new Error("Error al consultar categorías");
        }

        categorias = await respuesta.json();

        const contenedor = document.getElementById("filtrosCategorias");

        contenedor.replaceChildren();
        [{ codigo: null, descripcion: "Todas" }, ...categorias].forEach(categoria => {
            const boton = elemento("button",
                "btn btn-filtro " + (categoria.codigo === null ? "btn-primary" : "btn-outline-primary"),
                categoria.descripcion);
            boton.type = "button";
            boton.id = `categoria-${categoria.codigo ?? "todas"}`;
            boton.addEventListener("click", () => seleccionarCategoria(categoria.codigo));
            contenedor.appendChild(boton);
        });

    } catch (error) {
        console.error("Error cargando categorías:", error);
    }
}

// ======================================
// SELECCIONAR CATEGORÍA
// ======================================

function seleccionarCategoria(codigo) {

    categoriaSeleccionada = codigo;

    // Actualizar apariencia de los botones
    document.querySelectorAll(".btn-filtro").forEach(boton => {
        boton.classList.remove("btn-primary");
        boton.classList.add("btn-outline-primary");
    });

    const botonActivo = document.getElementById(
        codigo ? `categoria-${codigo}` : "categoria-todas"
    );

    if (botonActivo) {
        botonActivo.classList.remove("btn-outline-primary");
        botonActivo.classList.add("btn-primary");
    }

    filtrarDestinos();
}

// ======================================
// MOSTRAR DESTINOS
// ======================================

function mostrarDestinos(lista) {

    const contenedor = document.getElementById("contenedorDestinos");
    const sinResultados = document.getElementById("sinResultados");

    contenedor.innerHTML = "";

    if (lista.length === 0) {
        sinResultados.classList.remove("d-none");
        return;
    }

    sinResultados.classList.add("d-none");

    lista.forEach(destino => {

        const columna = elemento("div", "col-md-6 col-lg-4");
        const tarjeta = elemento("div", "card destino-card shadow-sm");
        const imagen = document.createElement("img");
        imagen.src = destino.imagenPrincipal || IMAGEN_DEFAULT;
        imagen.alt = destino.nombre;
        imagen.addEventListener("error", () => { imagen.src = IMAGEN_DEFAULT; }, { once: true });
        const cuerpo = elemento("div", "card-body");
        const boton = elemento("button", "btn btn-outline-primary w-100", "Ver detalles");
        boton.addEventListener("click", () => verDetalles(destino));
        cuerpo.append(
            elemento("span", "badge bg-primary mb-2", destino.categoriaDestino?.descripcion || "Destino"),
            elemento("h5", "card-title fw-bold", destino.nombre),
            elemento("p", "destino-descripcion", destino.descripcion || "Descubre este increíble destino."),
            elemento("p", "text-muted small", `📍 ${destino.ubicacion || "Ubicación no disponible"}`),
            boton
        );
        tarjeta.append(imagen, cuerpo);
        columna.appendChild(tarjeta);
        contenedor.appendChild(columna);
    });
}

// ======================================
// FILTRAR DESTINOS
// ======================================

function filtrarDestinos() {

    const busqueda = document.getElementById("buscador")
        .value.trim().toLowerCase();

    const filtrados = destinos.filter(destino => {

        // Buscar por nombre
        const coincideNombre =
            destino.nombre?.toLowerCase().includes(busqueda);

        // Buscar por código de categoría
        const coincideCategoria =
            categoriaSeleccionada === null ||
            destino.categoriaDestino?.codigo === categoriaSeleccionada;

        return coincideNombre && coincideCategoria;
    });

    mostrarDestinos(filtrados);
}

// ======================================
// VER DETALLES
// ======================================

function elemento(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
}

let detalleActual;

async function verDetalles(destino) {
    detalleActual?.abort();
    const solicitud = new AbortController();
    detalleActual = solicitud;
    const publicaciones = document.getElementById("modalPublicaciones");
    const galeria = document.getElementById("modalGaleria");
    const portada = document.getElementById("modalImagen");
    document.getElementById("modalTitulo").textContent = destino.nombre;
    document.getElementById("modalDescripcion").textContent = destino.descripcion || "Sin descripción disponible.";
    document.getElementById("modalUbicacion").textContent =
        [destino.ubicacion, destino.distrito, destino.provincia, destino.departamento].filter(Boolean).join(" · ");
    portada.src = destino.imagenPrincipal || IMAGEN_DEFAULT;
    portada.alt = destino.nombre;
    galeria.replaceChildren();
    publicaciones.textContent = "Cargando publicaciones y comentarios…";
    bootstrap.Modal.getOrCreateInstance(document.getElementById("modalDestino")).show();

    try {
        const respuesta = await fetch(`${API_DESTINOS}/${destino.idDestino}`, { signal: solicitud.signal });
        if (!respuesta.ok) throw new Error("No se pudo consultar el detalle del destino.");
        const detalle = await respuesta.json();
        if (solicitud.signal.aborted) return;
        detalle.imagenes.forEach(imagen => {
            const miniatura = elemento("button", "btn btn-sm btn-outline-primary");
            miniatura.type = "button";
            const foto = elemento("img", "rounded");
            foto.src = imagen.urlImagen;
            foto.alt = imagen.textoAlternativo || destino.nombre;
            foto.width = 80;
            miniatura.appendChild(foto);
            miniatura.addEventListener("click", () => {
                portada.src = foto.src;
                portada.alt = foto.alt;
            });
            galeria.appendChild(miniatura);
        });
        publicaciones.replaceChildren();
        if (!detalle.publicaciones.length) publicaciones.textContent = "Aún no hay publicaciones en este destino.";
        detalle.publicaciones.forEach(publicacion => {
            const articulo = elemento("article", "border rounded p-3 mb-3");
            articulo.append(
                elemento("h4", "h6", publicacion.titulo),
                elemento("small", "text-muted", `Publicado por ${publicacion.autor}`),
                elemento("p", "mt-2", publicacion.contenido),
                elemento("h5", "h6", "Comentarios")
            );
            const listaComentarios = elemento("ul", "list-unstyled");
            const avisoVacio = elemento("p", "text-muted", "Sin comentarios.");
            avisoVacio.hidden = publicacion.comentarios.length > 0;
            publicacion.comentarios.forEach(comentario => agregarComentario(listaComentarios, comentario));
            articulo.append(avisoVacio, listaComentarios);
            if (document.body.dataset.puedeComentar === "true") {
                articulo.appendChild(formularioComentario(publicacion.idPublicacion, comentario => {
                    avisoVacio.hidden = true;
                    agregarComentario(listaComentarios, comentario);
                }));
            } else if (document.body.dataset.activarVisitante) {
                const activar = elemento("a", "btn btn-sm btn-outline-primary", "Activar perfil para comentar");
                activar.href = document.body.dataset.activarVisitante;
                articulo.appendChild(activar);
            }
            publicaciones.appendChild(articulo);
        });
    } catch (error) {
        if (!solicitud.signal.aborted) publicaciones.textContent = error.message;
    }
}

function agregarComentario(lista, comentario) {
    const fila = elemento("li", "mb-1");
    const autor = comentario.autor.startsWith("@") ? comentario.autor : `@${comentario.autor}`;
    fila.append(elemento("strong", "text-body", autor), document.createTextNode(`: ${comentario.contenido}`));
    lista.appendChild(fila);
}

function formularioComentario(idPublicacion, mostrarComentario) {
    const formulario = elemento("form", "mt-3");
    const texto = elemento("textarea", "form-control mb-2");
    texto.rows = 2;
    texto.required = true;
    texto.maxLength = 2000;
    texto.placeholder = "Escribe un comentario";
    texto.setAttribute("aria-label", "Comentario");
    const boton = elemento("button", "btn btn-sm btn-outline-primary", "Publicar comentario");
    const estado = elemento("p", "small mt-2");
    estado.setAttribute("role", "status");
    formulario.append(texto, boton, estado);
    formulario.addEventListener("submit", async evento => {
        evento.preventDefault();
        boton.disabled = true;
        try {
            const respuesta = await window.viajoFetch("/api/comentarios/registrar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ idPublicacion, contenido: texto.value })
            });
            const datos = await respuesta.json();
            estado.textContent = datos.mensaje;
            if (respuesta.ok) {
                mostrarComentario(datos);
                formulario.reset();
            }
        } catch (error) {
            estado.textContent = "No se pudo enviar el comentario.";
        } finally {
            boton.disabled = false;
        }
    });
    return formulario;
}
