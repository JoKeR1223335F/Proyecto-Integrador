document.addEventListener("DOMContentLoaded", cargarPerfil);

const API = {
    usuarios: "/api/usuarios",
    visitantes: "/api/visitantes",
    preferencias: "/api/preferencias-visitante"
};

async function obtener(url) {
    const response = await fetch(url);

    if (!response.ok) {
        if (response.status === 404) {
            throw new Error("El usuario solicitado no existe.");
        }

        throw new Error(`No fue posible consultar ${url} (HTTP ${response.status}).`);
    }

    return response.json();
}

async function cargarPerfil() {
    const usuarioId = document.body.dataset.usuarioId;

    if (!usuarioId) {
        mostrarMensaje("No se encontró el identificador del usuario.", "danger");
        return;
    }

    try {
        const usuario = await obtener(`${API.usuarios}/${usuarioId}`);

        mostrarUsuario(usuario);

        const visitantes = await obtener(API.visitantes);

        const visitante = visitantes.find(function (registro) {
            return registro.usuario && registro.usuario.idUsuario === Number(usuarioId);
        });

        if (!visitante) {
            mostrarVisitante(null);
            mostrarPreferencia(null);
            return;
        }

        mostrarVisitante(visitante);

        const preferencias = await obtener(API.preferencias);

        const delVisitante = preferencias.filter(function (registro) {
            return registro.visitante &&
                registro.visitante.idVisitante === visitante.idVisitante;
        });

        const preferencia = delVisitante.find(function (registro) {
            return registro.activa === true;
        }) || delVisitante[0] || null;

        mostrarPreferencia(preferencia);

    } catch (error) {
        console.error("Error al cargar el perfil:", error);
        mostrarMensaje(error.message, "danger");
    }
}

function mostrarUsuario(usuario) {
    document.getElementById("nombreCompleto").textContent =
        `${usuario.nombres || ""} ${usuario.apellidos || ""}`.trim();

    document.getElementById("nombreUsuario").textContent =
        `@${usuario.usuario || "-"}`;

    document.getElementById("nombres").textContent =
        usuario.nombres || "-";

    document.getElementById("apellidos").textContent =
        usuario.apellidos || "-";

    document.getElementById("correo").textContent =
        usuario.correo || "-";

    document.getElementById("usuario").textContent =
        usuario.usuario || "-";

    document.getElementById("estado").textContent =
        usuario.estado === "A" ? "Activo" : "Inactivo";

    document.getElementById("rol").textContent =
        usuario.rol?.nombreRol || "-";
}

function mostrarVisitante(visitante) {
    document.getElementById("enlacePerfilVisitante").textContent = visitante
        ? "Editar perfil de visitante"
        : "Activar perfil de visitante";

    document.getElementById("fechaNacimiento").textContent =
        visitante?.fechaNacimiento || "Sin registrar";

    document.getElementById("paisResidencia").textContent =
        visitante?.paisResidencia || "Sin registrar";

    document.getElementById("telefono").textContent =
        visitante?.telefono || "Sin registrar";

    document.getElementById("tipoTurismo").textContent =
        visitante?.tipoTurismo?.descripcion || "Sin registrar";
}

function mostrarPreferencia(preferencia) {
    if (!preferencia) {
        document.getElementById("preferenciaNombre").textContent =
            "Sin preferencia";

        document.getElementById("preferenciaDescripcion").textContent =
            "Aún no has registrado una preferencia turística.";

        document.getElementById("preferenciaEstado").textContent =
            "Sin registrar";

        document.getElementById("preferenciaEstado").className =
            "badge bg-secondary";

        return;
    }

    document.getElementById("preferenciaNombre").textContent =
        preferencia.tipoTurismo?.descripcion || "Sin preferencia";

    document.getElementById("preferenciaDescripcion").textContent =
        `Código: ${preferencia.tipoTurismo?.codigo || "-"}`;

    document.getElementById("preferenciaEstado").textContent =
        preferencia.activa
            ? "Preferencia activa"
            : "Preferencia inactiva";

    document.getElementById("preferenciaEstado").className =
        preferencia.activa ? "badge bg-success" : "badge bg-secondary";
}

function mostrarMensaje(mensaje, tipo) {
    const elemento = document.getElementById("mensaje");

    if (!elemento) return;

    elemento.textContent = mensaje;
    elemento.className = `alert alert-${tipo}`;
}
