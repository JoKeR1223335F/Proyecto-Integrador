/*
 * Configuración de todas las entidades del panel de administración.
 * Cada pantalla de catálogo o proceso usa una de estas definiciones.
 */
(function () {
  "use strict";

  const UI = window.AdminUI;

  function campo(nombre, etiqueta, tipo, extra) {
    return Object.assign({ name: nombre, label: etiqueta, type: tipo }, extra || {});
  }

  function relacion(nombre, etiqueta, endpoint, valueField, labelField, extra) {
    return Object.assign({
      name: nombre,
      label: etiqueta,
      type: "relation",
      endpoint: endpoint,
      valueField: valueField,
      labelField: labelField,
      payloadKey: valueField
    }, extra || {});
  }

  function textoUsuario(usuario) {
    if (!usuario) return "—";
    const nombre = [usuario.nombres, usuario.apellidos].filter(Boolean).join(" ").trim();
    const base = nombre || ("Usuario #" + usuario.idUsuario);
    return usuario.usuario ? base + " (@" + usuario.usuario + ")" : base;
  }

  function textoVisitante(visitante) {
    if (!visitante) return "—";
    const usuario = visitante.usuario ? textoUsuario(visitante.usuario) : "";
    return "#" + visitante.idVisitante + (usuario ? " — " + usuario : "");
  }

  const estadosUsuario = [
    { value: "A", label: "A — Activo" },
    { value: "I", label: "I — Inactivo" },
    { value: "B", label: "B — Bloqueado" }
  ];

  const estadosAdministrador = ["ACTIVO", "INACTIVO", "BLOQUEADO"];
  const estadosDestino = ["BORRADOR", "PUBLICADO", "ARCHIVADO"];
  const nivelesBitacora = ["INFO", "WARN", "ERROR", "DEBUG"];
  const tiposObjeto = ["PUBLICACION", "COMENTARIO", "DESTINO"];
  const tiposNotificacion = ["COMENTARIO", "MODERACION", "SISTEMA", "RESPUESTA"];
  const estadosReporte = ["PENDIENTE", "REVISADO", "DESCARTADO"];
  const estadosConfirmacion = ["PENDIENTE", "CONFIRMADA", "EXPIRADA"];

  const relacionRol = relacion("rol", "Rol", "/api/roles", "idRol", "nombreRol", {
    required: true,
    valueType: "number",
    optionLabel: function (fila) { return fila.nombreRol; }
  });

  const relacionUsuario = relacion("usuario", "Usuario", "/api/usuarios", "idUsuario", "usuario", {
    required: true,
    valueType: "number",
    optionLabel: textoUsuario
  });

  const relacionVisitante = relacion("visitante", "Visitante", "/api/visitantes", "idVisitante", "idVisitante", {
    valueType: "number",
    optionLabel: textoVisitante
  });

  const relacionTipoTurismo = relacion("tipoTurismo", "Tipo de turismo", "/api/tipos-turismo", "codigo", "descripcion", {
    required: true,
    optionLabel: function (fila) { return fila.codigo + " — " + fila.descripcion; }
  });

  const relacionEstadoRegistro = relacion("estadoRegistro", "Estado de registro", "/api/estados-registro", "codigo", "codigo", {
    required: true,
    optionLabel: function (fila) { return fila.codigo + " — " + fila.significado; }
  });

  const relacionEstadoModeracion = relacion("estadoModeracion", "Estado de moderación", "/api/estados-moderacion", "idEstado", "nombreEstado", {
    required: true,
    valueType: "number",
    optionLabel: function (fila) { return fila.nombreEstado + (fila.descripcion ? " — " + fila.descripcion : ""); }
  });

  const relacionMotivo = relacion("motivoRechazo", "Motivo de rechazo", "/api/motivos-rechazo", "idMotivo", "nombreMotivo", {
    valueType: "number",
    optionLabel: function (fila) { return fila.nombreMotivo + " (gravedad " + fila.gravedad + ")"; }
  });

  const relacionCategoria = relacion("categoriaDestino", "Categoría", "/api/categorias-destino", "codigo", "descripcion", {
    required: true,
    optionLabel: function (fila) { return fila.codigo + " — " + fila.descripcion; }
  });

  const relacionDestino = relacion("destino", "Destino", "/api/destinos", "idDestino", "nombre", {
    required: true,
    valueType: "number",
    optionLabel: function (fila) { return "#" + fila.idDestino + " — " + fila.nombre; }
  });

  const relacionPublicacion = relacion("publicacion", "Publicación", "/api/publicaciones", "idPublicacion", "titulo", {
    required: true,
    valueType: "number",
    optionLabel: function (fila) { return "#" + fila.idPublicacion + " — " + fila.titulo; }
  });

  const relacionComentario = relacion("comentario", "Comentario", "/api/comentarios", "idComentario", "idComentario", {
    required: true,
    valueType: "number",
    optionLabel: function (fila) { return "#" + fila.idComentario + " — " + UI.acortar(fila.contenido, 60); }
  });

  const relacionAdministrador = relacion("administrador", "Administrador", "/api/administradores", "idAdministrador", "nombreCompleto", {
    valueType: "number",
    optionLabel: function (fila) { return fila.nombreCompleto + " (@" + fila.usuario + ")"; }
  });

  const relacionSolicitudRegistro = relacion("solicitudRegistro", "Solicitud de registro", "/api/solicitudes-registro", "idSolicitudRegistro", "correo", {
    valueType: "number",
    optionLabel: function (fila) { return "#" + fila.idSolicitudRegistro + " — " + fila.correo; }
  });

  const relacionCampoFormulario = relacion("campoFormulario", "Campo del formulario", "/api/campos-formulario", "codigo", "etiqueta", {
    optionLabel: function (fila) { return fila.codigo + " — " + fila.etiqueta; }
  });

  const relacionReglaValidacion = relacion("reglaValidacion", "Regla de validación", "/api/reglas-validacion", "campo", "mensaje", {
    optionLabel: function (fila) { return fila.campo + " — " + UI.acortar(fila.mensaje, 50); }
  });

  window.ADMIN_ENTITIES = {

    /* ========================================================
       Catálogos
       ======================================================== */

    "roles": {
      endpoint: "/api/roles",
      idField: "idRol",
      basePath: "/admin/roles",
      singular: "rol",
      titleField: "nombreRol",
      searchFields: ["nombreRol", "descripcion"],
      defaultSort: { field: "idRol", dir: "asc" },
      fields: [
        campo("nombreRol", "Nombre del rol", "text", { required: true, max: 30, table: true }),
        campo("descripcion", "Descripción", "textarea", { max: 150, table: true, truncate: 80 })
      ]
    },

    "roles-proceso": {
      endpoint: "/api/roles-proceso",
      idField: "codigo",
      basePath: "/admin/roles-proceso",
      singular: "rol del proceso",
      titleField: "codigo",
      searchFields: ["codigo", "tipo", "responsabilidad"],
      defaultSort: { field: "codigo", dir: "asc" },
      fields: [
        campo("codigo", "Código", "text", { required: true, max: 20, table: true, readonlyOnEdit: true }),
        campo("tipo", "Tipo", "select", { required: true, table: true, options: ["HUMANO", "SISTEMA", "AUTOMATICO"] }),
        campo("responsabilidad", "Responsabilidad", "textarea", { required: true, max: 400, table: true, truncate: 90 })
      ]
    },

    "tipos-turismo": {
      endpoint: "/api/tipos-turismo",
      idField: "codigo",
      basePath: "/admin/tipos-turismo",
      singular: "tipo de turismo",
      titleField: "descripcion",
      searchFields: ["codigo", "descripcion"],
      defaultSort: { field: "orden", dir: "asc" },
      fields: [
        campo("codigo", "Código", "text", {
          required: true,
          max: 20,
          table: true,
          readonlyOnEdit: true,
          help: "Se guarda en minúsculas, sin tildes y con guiones en lugar de espacios. Ejemplo: Turismo Ecológico → turismo-ecologico."
        }),
        campo("descripcion", "Descripción", "text", { required: true, max: 80, table: true }),
        campo("orden", "Orden", "number", { required: true, integer: true, min: 0, table: true }),
        campo("activo", "Activo", "checkbox", { table: true, defaultValue: true })
      ]
    },

    "campos-formulario": {
      endpoint: "/api/campos-formulario",
      idField: "codigo",
      basePath: "/admin/campos-formulario",
      singular: "campo de formulario",
      titleField: "etiqueta",
      searchFields: ["codigo", "etiqueta"],
      defaultSort: { field: "codigo", dir: "asc" },
      fields: [
        campo("codigo", "Código", "text", { required: true, max: 30, table: true, readonlyOnEdit: true, pattern: "^[a-zA-Z0-9_]+$", help: "Identificador único del campo dinámico." }),
        campo("etiqueta", "Etiqueta visible", "text", { required: true, max: 60, table: true })
      ]
    },

    "reglas-validacion": {
      endpoint: "/api/reglas-validacion",
      idField: "campo",
      basePath: "/admin/reglas-validacion",
      singular: "regla de validación",
      titleField: "campo",
      hideId: true,
      searchFields: ["campo", "regla", "mensaje"],
      defaultSort: { field: "campo", dir: "asc" },
      fields: [
        relacion("campo", "Campo", "/api/campos-formulario", "codigo", "etiqueta", {
          required: true,
          table: true,
          readonlyOnEdit: true,
          payloadMode: "scalar",
          optionLabel: function (fila) { return fila.codigo + " — " + fila.etiqueta; }
        }),
        campo("regla", "Regla", "textarea", { required: true, max: 255, table: true, truncate: 70, help: "Expresión, patrón o descripción legible de la validación." }),
        campo("mensaje", "Mensaje de error", "textarea", { required: true, max: 120, table: true, truncate: 70 })
      ]
    },

    "estados-registro": {
      endpoint: "/api/estados-registro",
      idField: "codigo",
      basePath: "/admin/estados-registro",
      singular: "estado de registro",
      titleField: "codigo",
      searchFields: ["codigo", "significado", "accion"],
      defaultSort: { field: "codigo", dir: "asc" },
      fields: [
        campo("codigo", "Código", "text", { required: true, max: 30, table: true, readonlyOnEdit: true }),
        campo("significado", "Significado", "text", { required: true, max: 255, table: true }),
        campo("accion", "Acción", "text", { required: true, max: 255, table: true, truncate: 70 }),
        campo("esFinal", "Es estado final", "checkbox", { table: true })
      ]
    },

    "estados-moderacion": {
      endpoint: "/api/estados-moderacion",
      idField: "idEstado",
      basePath: "/admin/estados-moderacion",
      singular: "estado de moderación",
      titleField: "nombreEstado",
      searchFields: ["nombreEstado", "descripcion"],
      defaultSort: { field: "idEstado", dir: "asc" },
      fields: [
        campo("nombreEstado", "Nombre", "text", { required: true, max: 20, table: true }),
        campo("descripcion", "Descripción", "textarea", { max: 150, table: true, truncate: 80 })
      ]
    },

    "motivos-rechazo": {
      endpoint: "/api/motivos-rechazo",
      idField: "idMotivo",
      basePath: "/admin/motivos-rechazo",
      singular: "motivo de rechazo",
      titleField: "nombreMotivo",
      searchFields: ["nombreMotivo", "descripcion"],
      defaultSort: { field: "idMotivo", dir: "asc" },
      fields: [
        campo("nombreMotivo", "Nombre", "text", { required: true, max: 50, table: true }),
        campo("descripcion", "Descripción", "textarea", { max: 150, table: true, truncate: 80 }),
        campo("gravedad", "Gravedad", "select", {
          required: true, valueType: "number", table: true,
          options: [
            { value: 1, label: "1 — Baja" },
            { value: 2, label: "2 — Media" },
            { value: 3, label: "3 — Alta" }
          ]
        })
      ]
    },

    "categorias-destino": {
      endpoint: "/api/categorias-destino",
      idField: "codigo",
      basePath: "/admin/categorias-destino",
      singular: "categoría",
      titleField: "descripcion",
      searchFields: ["codigo", "descripcion"],
      defaultSort: { field: "codigo", dir: "asc" },
      fields: [
        campo("codigo", "Código", "text", { required: true, max: 20, table: true, readonlyOnEdit: true }),
        campo("descripcion", "Descripción", "text", { required: true, max: 80, table: true })
      ]
    },

    /* ========================================================
       Personas
       ======================================================== */

    "administradores": {
      endpoint: "/api/administradores",
      idField: "idAdministrador",
      basePath: "/admin/administradores",
      singular: "administrador",
      titleField: "nombreCompleto",
      searchFields: ["nombreCompleto", "usuario", "correo", "estado"],
      formNote: "El campo de contraseña recibe un hash BCrypt. Al editar, deja el campo vacío para conservar el hash actual.",
      fields: [
        Object.assign({}, relacionRol, { table: true }),
        campo("usuario", "Nombre de usuario", "text", { required: true, max: 50, table: true }),
        campo("correo", "Correo electrónico", "email", { required: true, max: 120, table: true }),
        campo("contrasenaHash", "Contraseña (hash BCrypt)", "password", { requiredOnCreate: true, max: 255, help: "Cadena BCrypt de la contraseña." }),
        campo("nombreCompleto", "Nombre completo", "text", { required: true, max: 100, table: true }),
        campo("estado", "Estado", "select", { required: true, table: true, options: estadosAdministrador, badge: true }),
        campo("intentosFallidos", "Intentos fallidos", "number", { integer: true, min: 0, table: true, defaultValue: 0, omitIfNull: true }),
        campo("ultimoAcceso", "Último acceso", "datetime", { table: true, form: false }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false }),
        campo("actualizadoEn", "Actualizado en", "datetime", { table: true, form: false })
      ],
      filters: [
        { field: "estado", label: "Todos los estados", options: estadosAdministrador }
      ]
    },

    "usuarios": {
      endpoint: "/api/usuarios",
      idField: "idUsuario",
      basePath: "/admin/usuarios",
      singular: "usuario",
      titleField: "usuario",
      searchFields: ["nombres", "apellidos", "usuario", "correo"],
      formNote: "El campo de contraseña recibe un hash BCrypt. Al editar, deja el campo vacío para conservar el hash actual.",
      fields: [
        Object.assign({}, relacionRol, { table: true }),
        campo("nombres", "Nombres", "text", { required: true, max: 60, table: true }),
        campo("apellidos", "Apellidos", "text", { required: true, max: 60, table: true }),
        campo("correo", "Correo electrónico", "email", { required: true, max: 100, table: true }),
        campo("usuario", "Nombre de usuario", "text", { required: true, max: 40, table: true }),
        campo("contrasenaHash", "Contraseña (hash BCrypt)", "password", { requiredOnCreate: true, max: 255, help: "Cadena BCrypt de la contraseña." }),
        campo("estado", "Estado", "select", {
          required: true, table: true, badge: true,
          options: estadosUsuario
        }),
        campo("fechaRegistro", "Fecha de registro", "datetime", { table: true, form: false })
      ],
      filters: [
        { field: "estado", label: "Todos los estados", options: estadosUsuario }
      ]
    },

    "visitantes": {
      endpoint: "/api/visitantes",
      idField: "idVisitante",
      basePath: "/admin/visitantes",
      singular: "visitante",
      titleField: "idVisitante",
      searchFields: ["telefono", "paisResidencia"],
      fields: [
        Object.assign({}, relacionUsuario, {
          table: true,
          defaultValue: document.body.dataset.usuarioPreseleccionado
        }),
        Object.assign({}, relacionTipoTurismo, { table: true }),
        campo("telefono", "Teléfono", "text", { max: 20, table: true }),
        campo("paisResidencia", "País de residencia", "text", { max: 100, table: true }),
        campo("fechaNacimiento", "Fecha de nacimiento", "date", {
          table: true,
          max: document.body.dataset.fechaMaximaNacimiento,
          help: "Opcional. La fecha de nacimiento no puede ser posterior a hoy."
        }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false })
      ]
    },

    "preferencias-visitante": {
      endpoint: "/api/preferencias-visitante",
      idField: "idPreferencia",
      basePath: "/admin/preferencias-visitante",
      singular: "preferencia",
      titleField: "idPreferencia",
      searchFields: [],
      fields: [
        Object.assign({}, relacionVisitante, { table: true, required: true }),
        Object.assign({}, relacionTipoTurismo, { table: true }),
        campo("fechaInicio", "Vigente desde", "datetime", { table: true, form: false }),
        campo("fechaFin", "Vigente hasta", "datetime", { table: true }),
        campo("activa", "Preferencia activa", "checkbox", { table: true, help: "Solo puede existir una preferencia activa por visitante." })
      ],
      formNote: "La fecha de inicio se asigna automáticamente al crear la preferencia. Si el visitante ya tiene una preferencia activa, crea esta como inactiva o edita la anterior."
    },

    /* ========================================================
       Viajes
       ======================================================== */

    "destinos": {
      endpoint: "/api/destinos",
      idField: "idDestino",
      basePath: "/admin/destinos",
      viewBasePath: "/admin/destinos",
      singular: "destino",
      titleField: "nombre",
      searchFields: ["nombre", "ubicacion", "distrito", "provincia", "departamento", "estado"],
      fields: [
        Object.assign({}, relacionCategoria, { table: true, required: true }),
        Object.assign({}, relacionVisitante, { table: true, required: true }),
        campo("nombre", "Nombre", "text", { required: true, max: 180, table: true }),
        campo("descripcion", "Descripción", "textarea", { required: true, table: true, truncate: 80 }),
        campo("ubicacion", "Ubicación", "text", { required: true, max: 250, table: true, truncate: 60 }),
        campo("distrito", "Distrito", "text", { max: 100 }),
        campo("provincia", "Provincia", "text", { max: 100 }),
        campo("departamento", "Departamento", "text", { max: 100 }),
        campo("latitud", "Latitud", "number", { step: "0.0000001", help: "Ejemplo: -14.0875000" }),
        campo("longitud", "Longitud", "number", { step: "0.0000001", help: "Ejemplo: -75.7633000" }),
        campo("estado", "Estado", "select", { required: true, table: true, options: estadosDestino, badge: true }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false }),
        campo("actualizadoEn", "Actualizado en", "datetime", { table: true, form: false })
      ],
      filters: [
        { field: "estado", label: "Todos los estados", options: estadosDestino }
      ]
    },

    "solicitudes-operacion": {
      endpoint: "/api/solicitudes-operacion",
      idField: "idSolicitudOperacion",
      basePath: "/admin/solicitudes-operacion",
      singular: "solicitud de operación",
      titleField: "idSolicitudOperacion",
      hideId: false
    },

    "destino-imagenes": {
      endpoint: "/api/destino-imagenes",
      idField: "idDestinoImagen",
      basePath: "/admin/destino-imagenes",
      singular: "imagen",
      titleField: "idDestinoImagen"
    },

    /* ========================================================
       Contenido
       ======================================================== */

    "publicaciones": {
      endpoint: "/api/publicaciones",
      idField: "idPublicacion",
      basePath: "/admin/publicaciones",
      singular: "publicación",
      titleField: "titulo",
      searchFields: ["titulo", "contenido"],
      fields: [
        Object.assign({}, relacionDestino, { table: true }),
        Object.assign({}, relacionVisitante, { table: true, required: true }),
        campo("titulo", "Título", "text", { required: true, max: 200, table: true }),
        campo("contenido", "Contenido", "textarea", { required: true, table: true, truncate: 90 }),
        Object.assign({}, relacionEstadoModeracion, { table: true }),
        campo("publicadaEn", "Publicada en", "datetime", { table: true }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false }),
        campo("actualizadoEn", "Actualizado en", "datetime", { table: true, form: false })
      ]
    },

    "comentarios": {
      endpoint: "/api/comentarios",
      idField: "idComentario",
      basePath: "/admin/comentarios",
      singular: "comentario",
      titleField: "idComentario",
      searchFields: ["contenido", "visitante.usuario.usuario"],
      fields: [
        Object.assign({}, relacionPublicacion, { table: true }),
        Object.assign({}, relacionVisitante, { label: "Usuario autor", table: true, required: true }),
        campo("contenido", "Contenido", "textarea", { required: true, table: true, truncate: 90 }),
        Object.assign({}, relacionEstadoModeracion, { table: true }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false }),
        campo("actualizadoEn", "Actualizado en", "datetime", { table: true, form: false })
      ]
    },

    "reportes-comentarios": {
      endpoint: "/api/reportes-comentarios",
      idField: "idReporte",
      basePath: "/admin/reportes-comentarios",
      singular: "reporte",
      titleField: "idReporte",
      searchFields: ["detalle", "estado"],
      fields: [
        Object.assign({}, relacionComentario, { table: true }),
        Object.assign({}, relacionVisitante, { table: true, required: true }),
        Object.assign({}, relacionMotivo, { table: true, required: true }),
        campo("detalle", "Detalle", "textarea", { max: 255, table: true, truncate: 80 }),
        campo("estado", "Estado", "select", { required: true, table: true, options: estadosReporte, badge: true }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false })
      ],
      filters: [
        { field: "estado", label: "Todos los estados", options: estadosReporte }
      ]
    },

    "moderaciones": {
      endpoint: "/api/moderaciones",
      idField: "idModeracion",
      basePath: "/admin/moderaciones",
      singular: "moderación",
      titleField: "idModeracion",
      searchFields: ["tipoObjeto", "observaciones"],
      fields: [
        Object.assign({}, relacionAdministrador, { table: true, form: false }),
        Object.assign({}, relacionEstadoModeracion, { table: true }),
        Object.assign({}, relacionMotivo, { table: true }),
        campo("tipoObjeto", "Tipo de objeto", "select", { required: true, table: true, options: tiposObjeto }),
        campo("idObjeto", "ID del objeto", "number", { required: true, integer: true, table: true }),
        campo("observaciones", "Observaciones", "textarea", { table: true, truncate: 80 }),
        campo("moderadoEn", "Moderado en", "datetime", { table: true, form: false })
      ]
    },

    "notificaciones": {
      endpoint: "/api/notificaciones",
      idField: "idNotificacion",
      basePath: "/admin/notificaciones",
      singular: "notificación",
      titleField: "titulo",
      searchFields: ["titulo", "mensaje", "tipo"],
      fields: [
        Object.assign({}, relacionVisitante, { table: true }),
        Object.assign({}, relacionAdministrador, { table: true }),
        campo("titulo", "Título", "text", { required: true, max: 180, table: true }),
        campo("mensaje", "Mensaje", "textarea", { required: true, table: true, truncate: 80 }),
        campo("tipo", "Tipo", "select", { required: true, table: true, options: tiposNotificacion }),
        campo("leida", "Leída", "checkbox", { table: true }),
        campo("creadoEn", "Creada en", "datetime", { table: true, form: false }),
        campo("leidaEn", "Leída en", "datetime")
      ],
      filters: [
        { field: "leida", label: "Todas", options: [{ value: "true", label: "Leídas" }, { value: "false", label: "No leídas" }] }
      ]
    },

    /* ========================================================
       Procesos y trazabilidad
       ======================================================== */

    "solicitudes-registro": {
      endpoint: "/api/solicitudes-registro",
      idField: "idSolicitudRegistro",
      basePath: "/admin/solicitudes-registro",
      viewBasePath: "/admin/solicitudes-registro",
      singular: "solicitud de registro",
      titleField: "correo",
      searchFields: ["correo", "observaciones", "tokenConfirmacionHash"],
      fields: [
        Object.assign({}, relacionUsuario, { table: true, required: false }),
        Object.assign({}, relacionEstadoRegistro, { table: true }),
        campo("correo", "Correo", "email", { required: true, max: 254, table: true }),
        campo("datosEnviados", "Datos enviados (JSON)", "json", { table: true, truncate: 70, wide: true }),
        campo("intentos", "Intentos", "number", { integer: true, min: 0, max: 3, table: true, defaultValue: 0, omitIfNull: true }),
        campo("fechaCreacion", "Fecha de creación", "datetime", { table: true, form: false }),
        campo("fechaUltimaActividad", "Última actividad", "datetime", { table: true, form: false }),
        campo("fechaFinalizacion", "Fecha de finalización", "datetime", { table: true }),
        campo("tokenConfirmacionHash", "Token de confirmación", "text", { max: 255 }),
        campo("expiraEn", "Expira en", "datetime", { table: true }),
        campo("observaciones", "Observaciones", "textarea", { table: true, truncate: 80, wide: true })
      ]
    },

    "errores-validacion": {
      endpoint: "/api/errores-validacion",
      idField: "idErrorValidacion",
      basePath: "/admin/errores-validacion",
      singular: "error de validación",
      titleField: "codigoError",
      searchFields: ["codigoError", "mensaje", "valorRecibido"],
      fields: [
        Object.assign({}, relacionSolicitudRegistro, { table: true, required: true }),
        Object.assign({}, relacionCampoFormulario, { table: true }),
        Object.assign({}, relacionReglaValidacion, { table: true }),
        campo("codigoError", "Código de error", "text", { required: true, max: 80, table: true }),
        campo("mensaje", "Mensaje", "textarea", { required: true, table: true, truncate: 80 }),
        campo("valorRecibido", "Valor recibido", "textarea", { table: true, truncate: 60 }),
        campo("creadoEn", "Creado en", "datetime", { table: true, form: false })
      ]
    },

    "confirmaciones-registro": {
      endpoint: "/api/confirmaciones-registro",
      idField: "idConfirmacion",
      basePath: "/admin/confirmaciones-registro",
      singular: "confirmación",
      titleField: "tokenHash",
      searchFields: ["tokenHash", "estado"],
      fields: [
        Object.assign({}, relacionSolicitudRegistro, { table: true, required: true }),
        campo("tokenHash", "Token hash", "text", { required: true, max: 255, table: true, truncate: 50 }),
        campo("enviadaEn", "Enviada en", "datetime", { table: true, form: false }),
        campo("expiraEn", "Expira en", "datetime", { required: true, table: true }),
        campo("confirmadaEn", "Confirmada en", "datetime", { table: true }),
        campo("estado", "Estado", "select", { required: true, table: true, options: estadosConfirmacion, badge: true })
      ],
      filters: [
        { field: "estado", label: "Todos los estados", options: estadosConfirmacion }
      ]
    },

    "incidentes-tecnicos": {
      endpoint: "/api/incidentes-tecnicos",
      idField: "idIncidente",
      basePath: "/admin/incidentes-tecnicos",
      singular: "incidente técnico",
      titleField: "codigo",
      searchFields: ["codigo", "mensaje", "detalleTecnico"],
      fields: [
        Object.assign({}, relacionSolicitudRegistro, { table: true }),
        campo("codigo", "Código", "text", { required: true, max: 100, table: true }),
        campo("mensaje", "Mensaje", "textarea", { required: true, table: true, truncate: 80 }),
        campo("detalleTecnico", "Detalle técnico", "textarea", { wide: true }),
        campo("resuelto", "Resuelto", "checkbox", { table: true }),
        campo("ocurridoEn", "Ocurrido en", "datetime", { table: true, form: false }),
        campo("resueltoEn", "Resuelto en", "datetime", { table: true })
      ],
      filters: [
        { field: "resuelto", label: "Todos", options: [{ value: "true", label: "Resueltos" }, { value: "false", label: "Pendientes" }] }
      ]
    },

    "bitacora-procesos": {
      endpoint: "/api/bitacora-procesos",
      idField: "idBitacora",
      basePath: "/admin/bitacora-procesos",
      viewBasePath: "/admin/bitacora-procesos",
      singular: "evento de bitácora",
      titleField: "evento",
      searchFields: ["proceso", "evento", "nivel", "descripcion"],
      fields: [
        Object.assign({}, relacionSolicitudRegistro, { table: true }),
        Object.assign({}, relacionUsuario, { table: true, required: false }),
        campo("proceso", "Proceso", "text", { required: true, max: 100, table: true }),
        campo("evento", "Evento", "text", { required: true, max: 100, table: true }),
        campo("nivel", "Nivel", "select", { required: true, table: true, options: nivelesBitacora, badge: true }),
        campo("descripcion", "Descripción", "textarea", { table: true, truncate: 90, wide: true }),
        campo("metadatos", "Metadatos (JSON)", "json", { table: true, truncate: 70, wide: true }),
        campo("creadoEn", "Registrado en", "datetime", { table: true, form: false })
      ],
      filters: [
        { field: "nivel", label: "Todos los niveles", options: nivelesBitacora }
      ]
    }
  };
})();
