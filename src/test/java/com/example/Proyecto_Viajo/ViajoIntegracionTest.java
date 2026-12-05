package com.example.Proyecto_Viajo;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.sql.DriverManager;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ViajoIntegracionTest {

  private static final String ESQUEMA = "test_viajo_" + UUID.randomUUID().toString().replace("-", "");
  private static final String URL = entorno("SPRING_DATASOURCE_URL", "jdbc:postgresql://localhost:5432/proyecto_viajo");
  private static final String USUARIO = entorno("SPRING_DATASOURCE_USERNAME", "viajo_user");
  private static final String CLAVE = entorno("SPRING_DATASOURCE_PASSWORD", "viajo_password");
  private static final String CLAVE_ADMIN = UUID.randomUUID().toString();
  private static final String CLAVE_VISITANTE = "PruebaTemporal123";

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate db;
  @Autowired PasswordEncoder passwords;

  @DynamicPropertySource
  static void baseAislada(DynamicPropertyRegistry config) throws SQLException {
    ejecutar("CREATE SCHEMA " + ESQUEMA);
    config.add("spring.datasource.url", () -> URL);
    config.add("spring.datasource.username", () -> USUARIO);
    config.add("spring.datasource.password", () -> CLAVE);
    config.add("spring.datasource.hikari.schema", () -> ESQUEMA);
    config.add("spring.liquibase.default-schema", () -> ESQUEMA);
    config.add("VIAJO_ADMIN_PASSWORD", () -> CLAVE_ADMIN);
  }

  @AfterAll
  static void limpiarBaseAislada() throws SQLException {
    ejecutar("DROP SCHEMA IF EXISTS " + ESQUEMA + " CASCADE");
  }

  @Test
  void separaAccesoAnonimoVisitanteYAdministrador() throws Exception {
    mvc.perform(get("/admin")).andExpect(redirectedUrl("/admin/login"));
    mvc.perform(get("/api/roles")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/publico/destinos")).andExpect(status().isOk())
        .andExpect(header().exists("Content-Security-Policy"));
    var visitante = registrar();
    mvc.perform(get("/admin/roles").session(visitante.sesion())).andExpect(status().isForbidden());
    mvc.perform(get("/api/roles").session(visitante.sesion())).andExpect(status().isForbidden());
    mvc.perform(get("/admin").session(admin())).andExpect(status().isOk());
  }

  @Test
  void protegeEscriturasConCsrfYCierraSesionSoloPorPost() throws Exception {
    var sesion = registrar().sesion();
    mvc.perform(post("/api/usuarios/cerrar-sesion").session(sesion)).andExpect(status().isForbidden());
    mvc.perform(get("/logout").session(sesion)).andExpect(status().isMethodNotAllowed());
    mvc.perform(get("/usuario").session(sesion)).andExpect(status().isOk());
    conCsrf(post("/api/usuarios/cerrar-sesion"), sesion).andExpect(status().isNoContent());
    assertThat(sesion.isInvalid()).isTrue();
  }

  @Test
  void registraIntentosFallidosYRevocaElAccesoDeUnaCuentaInactiva() throws Exception {
    String alias = "admin" + UUID.randomUUID().toString().substring(0, 9);
    String correo = alias + "@example.com";
    long id = db.queryForObject("""
        INSERT INTO administrador (id_rol, usuario, correo, contrasena_hash, nombre_completo)
        VALUES (1, ?, ?, ?, 'Administrador de prueba') RETURNING id_administrador
        """, Long.class, alias, correo, passwords.encode(CLAVE_ADMIN));
    var sesion = new MockHttpSession();
    conCsrf(post("/admin/login").param("correo", correo).param("contrasena", "Incorrecta"), sesion)
        .andExpect(redirectedUrl("/admin/login"));
    assertThat(db.queryForObject("SELECT intentos_fallidos FROM administrador WHERE id_administrador = ?",
        Integer.class, id)).isEqualTo(1);
    conCsrf(post("/admin/login").param("correo", correo).param("contrasena", CLAVE_ADMIN), sesion)
        .andExpect(redirectedUrl("/admin"));
    mvc.perform(get("/api/roles").session(sesion)).andExpect(status().isOk());
    db.update("UPDATE administrador SET estado = 'INACTIVO' WHERE id_administrador = ?", id);
    mvc.perform(get("/api/roles").session(sesion)).andExpect(status().isForbidden());
  }

  @Test
  void restringeLosDatosPersonalesAlPropietario() throws Exception {
    var titular = registrar();
    var otraCuenta = registrar();
    long visitante = perfil(titular.id());
    perfil(otraCuenta.id());
    mvc.perform(get("/api/visitantes").session(titular.sesion()))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].idVisitante").value(visitante))
        .andExpect(jsonPath("$[0].usuario.contrasenaHash").doesNotExist());
    mvc.perform(get("/api/usuarios/" + titular.id()).session(otraCuenta.sesion()))
        .andExpect(status().isForbidden());
    var respuesta = mvc.perform(get("/api/usuarios/" + titular.id()).session(titular.sesion()))
        .andExpect(status().isOk()).andExpect(jsonPath("$.contrasenaHash").doesNotExist()).andReturn();
    String nombreUsuario = JsonPath.read(respuesta.getResponse().getContentAsString(), "$.usuario");
    jsonConCsrf(put("/api/usuarios/" + titular.id()), titular.sesion(), """
        {"nombres":"Nombre actualizado","apellidos":"Pruebas",
         "correo":"%s","usuario":"%s"}
        """.formatted(titular.correo(), nombreUsuario))
        .andExpect(status().isOk()).andExpect(jsonPath("$.nombres").value("Nombre actualizado"))
        .andExpect(jsonPath("$.rol.nombreRol").value("VISITANTE"));
    assertThat(db.queryForObject("SELECT contrasena_hash FROM usuario WHERE id_usuario = ?", String.class, titular.id()))
        .startsWith("$2");
  }

  @Test
  void asignaIdentificadorLibreYNormalizaTiposDeTurismo() throws Exception {
    var sesion = admin();
    jsonConCsrf(post("/api/roles"), sesion, """
        {"nombreRol":"REVISION","descripcion":"Prueba de la secuencia"}
        """).andExpect(status().isCreated()).andExpect(jsonPath("$.idRol", org.hamcrest.Matchers.greaterThan(2)));
    jsonConCsrf(post("/api/tipos-turismo"), sesion, """
        {"codigo":"Turismo Ecológico","descripcion":"Ecología","orden":5,"activo":true}
        """).andExpect(status().isCreated()).andExpect(jsonPath("$.codigo").value("turismo-ecologico"));
    jsonConCsrf(post("/api/tipos-turismo"), sesion, """
        {"codigo":"Turismo Ecologico","descripcion":"Otro registro"}
        """).andExpect(status().isConflict());
  }

  @Test
  void motivoDeFechaFuturaEsLegibleYLaFechaEsOpcional() throws Exception {
    var cuenta = registrar();
    var sesion = admin();
    String payload = """
        {"usuario":{"idUsuario":%s},"tipoTurismo":{"codigo":"cultural"},"fechaNacimiento":"%s"}
        """;
    jsonConCsrf(post("/api/visitantes"), sesion, payload.formatted(cuenta.id(), LocalDate.now().plusDays(2)))
        .andExpect(status().isBadRequest()).andExpect(content().string(containsString("posterior a hoy")));
    jsonConCsrf(post("/api/visitantes"), sesion,
        "{\"usuario\":{\"idUsuario\":" + cuenta.id() + "},\"tipoTurismo\":{\"codigo\":\"cultural\"}}")
        .andExpect(status().isCreated());
    mvc.perform(get("/admin/visitantes/formulario").param("usuarioId", cuenta.id().toString()).session(sesion))
        .andExpect(status().is3xxRedirection()).andExpect(header().string("Location", containsString("?id=")));
  }

  @Test
  void guardaLaPreferenciaDeLaCuentaAutenticada() throws Exception {
    var cuenta = registrar();
    long visitante = perfil(cuenta.id());
    mvc.perform(get("/usuario/preferencias").session(cuenta.sesion())).andExpect(status().isOk());
    conCsrf(post("/usuario/preferencias").param("codigo", "naturaleza"), cuenta.sesion())
        .andExpect(redirectedUrl("/usuario/preferencias"));
    assertThat(db.queryForObject("""
        SELECT id_tipo_turismo FROM preferencia_visitante WHERE id_visitante = ? AND activa = true
        """, String.class, visitante)).isEqualTo("naturaleza");
  }

  @Test
  void activaYEditaElPerfilDeVisitantePropioSinCambiarElRol() throws Exception {
    var cuenta = registrar();
    var otraCuenta = registrar();
    String ruta = "/usuario/visitante";
    mvc.perform(get(ruta)).andExpect(redirectedUrl("/login"));
    mvc.perform(get(ruta).session(cuenta.sesion())).andExpect(status().isOk())
        .andExpect(content().string(containsString("Activar mi perfil")));
    mvc.perform(get("/destinos").session(cuenta.sesion())).andExpect(status().isOk())
        .andExpect(content().string(containsString("data-activar-visitante=\"/usuario/visitante\"")));

    conCsrf(post(ruta).param("codigoTipoTurismo", "cultural")
        .param("fechaNacimiento", LocalDate.now().plusDays(1).toString()), cuenta.sesion())
        .andExpect(model().attributeHasFieldErrors("datos", "fechaNacimiento"));
    conCsrf(post(ruta).param("codigoTipoTurismo", "no-existe"), cuenta.sesion())
        .andExpect(model().attributeHasFieldErrors("datos", "codigoTipoTurismo"));
    mvc.perform(get("/api/visitantes").session(cuenta.sesion())).andExpect(jsonPath("$").isEmpty());

    conCsrf(post(ruta).param("codigoTipoTurismo", "cultural"), cuenta.sesion())
        .andExpect(redirectedUrl("/usuario"));
    long visitante = db.queryForObject("SELECT id_visitante FROM visitante WHERE id_usuario = ?",
        Long.class, cuenta.id());
    mvc.perform(get(ruta).session(cuenta.sesion())).andExpect(status().isOk())
        .andExpect(content().string(containsString("Editar perfil de visitante")));
    mvc.perform(get("/destinos").session(cuenta.sesion())).andExpect(status().isOk())
        .andExpect(content().string(containsString("data-puede-comentar=\"true\"")));

    var edicion = post(ruta).param("codigoTipoTurismo", "aventura")
        .param("telefono", "+51 999 111 222").param("paisResidencia", "Perú").param("fechaNacimiento", "2000-02-29");
    conCsrf(edicion, cuenta.sesion()).andExpect(redirectedUrl("/usuario"));
    mvc.perform(get("/api/visitantes").session(cuenta.sesion()))
        .andExpect(jsonPath("$.length()").value(1))
        .andExpect(jsonPath("$[0].idVisitante").value(visitante))
        .andExpect(jsonPath("$[0].usuario.rol.nombreRol").value("VISITANTE"))
        .andExpect(jsonPath("$[0].paisResidencia").value("Perú"))
        .andExpect(jsonPath("$[0].fechaNacimiento").value("2000-02-29"));
    mvc.perform(get("/api/visitantes").session(otraCuenta.sesion())).andExpect(jsonPath("$").isEmpty());
    mvc.perform(get("/api/roles").session(cuenta.sesion())).andExpect(status().isForbidden());

    conCsrf(post(ruta).param("codigoTipoTurismo", "aventura")
        .param("telefono", "+51 999 111 222").param("paisResidencia", "Perú").param("fechaNacimiento", "2000-02-29"),
        cuenta.sesion()).andExpect(redirectedUrl("/usuario"));
    assertThat(db.queryForObject("SELECT count(*) FROM preferencia_visitante WHERE id_visitante = ?",
        Integer.class, visitante)).isEqualTo(2);
    conCsrf(post("/usuario/preferencias").param("codigo", "naturaleza"), cuenta.sesion())
        .andExpect(redirectedUrl("/usuario/preferencias"));
    mvc.perform(get("/api/visitantes").session(cuenta.sesion()))
        .andExpect(jsonPath("$[0].tipoTurismo.codigo").value("naturaleza"))
        .andExpect(jsonPath("$[0].telefono").value("+51 999 111 222"));
  }

  @Test
  void publicaComentarioPendienteYNotificaSoloASuAutorAlRechazarlo() throws Exception {
    var autor = registrar();
    var autorPublicacion = registrar();
    conCsrf(post("/usuario/visitante").param("codigoTipoTurismo", "cultural"), autor.sesion())
        .andExpect(redirectedUrl("/usuario"));
    long visitante = db.queryForObject("SELECT id_visitante FROM visitante WHERE id_usuario = ?",
        Long.class, autor.id());
    long visitantePublicacion = perfil(autorPublicacion.id());
    long destino = destino(visitantePublicacion, "PUBLICADO");
    long publicacion = db.queryForObject("""
        INSERT INTO publicacion (id_destino, id_visitante, titulo, contenido, estado_moderacion)
        VALUES (?, ?, 'Experiencia en el destino', 'Una visita', 1) RETURNING id_publicacion
        """, Long.class, destino, visitantePublicacion);
    jsonConCsrf(post("/api/comentarios/registrar"), autor.sesion(), """
        {"idPublicacion":%s,"contenido":"Comentario de integración"}
        """.formatted(publicacion)).andExpect(status().isCreated())
        .andExpect(jsonPath("$.contenido").value("Comentario de integración"))
        .andExpect(jsonPath("$.autor").value(autor.usuario()));
    mvc.perform(get("/api/publico/destinos/" + destino))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.publicaciones[0].comentarios[0].contenido").value("Comentario de integración"))
        .andExpect(jsonPath("$.publicaciones[0].comentarios[0].autor").value(autor.usuario()))
        .andExpect(jsonPath("$.destino.visitante").doesNotExist());
    Long comentarioId = db.queryForObject("SELECT id_comentario FROM comentario WHERE id_publicacion = ?", Long.class, publicacion);
    assertThat(comentariosEnVista(publicacion)).isEqualTo(1);
    String decision = """
        {"tipoObjeto":"COMENTARIO","idObjeto":%s,"estadoModeracion":{"idEstado":%s}}
        """;
    var moderador = admin();
    jsonConCsrf(post("/api/moderaciones"), moderador, decision.formatted(comentarioId, 2))
        .andExpect(status().isCreated());
    mvc.perform(get("/api/publico/destinos/" + destino))
        .andExpect(jsonPath("$.publicaciones[0].comentarios[0].contenido").value("Comentario de integración"));
    for (int intento = 0; intento < 2; intento++) {
      jsonConCsrf(post("/api/moderaciones"), moderador, decision.formatted(comentarioId, 3))
          .andExpect(status().isCreated());
    }
    mvc.perform(get("/api/publico/destinos/" + destino))
        .andExpect(status().isOk()).andExpect(jsonPath("$.publicaciones.length()").value(1))
        .andExpect(jsonPath("$.publicaciones[0].comentarios").isEmpty());
    assertThat(comentariosEnVista(publicacion)).isZero();
    mvc.perform(get("/api/comentarios/" + comentarioId).session(moderador))
        .andExpect(jsonPath("$.estadoModeracion.nombreEstado").value("RECHAZADO"));
    long mensaje = db.queryForObject("""
        SELECT id_notificacion FROM notificacion
        WHERE id_visitante = ? AND mensaje LIKE '%: rechazado.'
        """, Long.class, visitante);
    mvc.perform(get("/usuario/mensajes").session(autor.sesion()))
        .andExpect(status().isOk()).andExpect(content().string(containsString("rechazado.")));
    mvc.perform(get("/usuario/mensajes").session(autorPublicacion.sesion()))
        .andExpect(status().isOk()).andExpect(content().string(not(containsString("Resultado de moderación"))));
    conCsrf(post("/usuario/mensajes/" + mensaje + "/leida"), autorPublicacion.sesion())
        .andExpect(status().isNotFound());
    conCsrf(post("/usuario/mensajes/" + mensaje + "/leida"), autor.sesion())
        .andExpect(redirectedUrl("/usuario/mensajes"));
    assertThat(db.queryForObject("SELECT leida FROM notificacion WHERE id_notificacion = ?", Boolean.class, mensaje))
        .isTrue();
  }

  @Test
  void creaPublicacionVisibleYRetiraLaConversacionCompletaAlRechazarla() throws Exception {
    var autor = registrar();
    var comentarista = registrar();
    long visitante = perfil(autor.id());
    perfil(comentarista.id());
    long destino = destino(visitante, "PUBLICADO");
    long borrador = destino(visitante, "BORRADOR");
    String ruta = "/publicaciones/nueva";
    mvc.perform(get(ruta)).andExpect(redirectedUrl("/login"));
    mvc.perform(get(ruta).session(autor.sesion())).andExpect(status().isOk())
        .andExpect(content().string(containsString("Nueva publicación")));
    mvc.perform(get("/api/publico/destinos/" + borrador)).andExpect(status().isNotFound());
    conCsrf(post(ruta).param("idDestino", String.valueOf(borrador))
        .param("titulo", "Experiencia en revisión").param("contenido", "Una experiencia"), autor.sesion())
        .andExpect(model().attributeHasFieldErrors("publicacion", "idDestino"));
    conCsrf(post(ruta).param("idDestino", String.valueOf(destino))
        .param("titulo", "Experiencia en revisión").param("contenido", "Una experiencia"), autor.sesion())
        .andExpect(redirectedUrl("/publicaciones"));
    long publicacion = db.queryForObject("""
        SELECT p.id_publicacion FROM publicacion p JOIN estado_moderacion em
        ON em.id_estado = p.estado_moderacion
        WHERE p.id_destino = ? AND p.id_visitante = ? AND em.nombre_estado = 'PENDIENTE'
        """, Long.class, destino, visitante);
    String enListado = "$[?(@.idPublicacion == %d)]".formatted(publicacion);
    mvc.perform(get("/api/publico/publicaciones"))
        .andExpect(jsonPath(enListado + ".titulo").value("Experiencia en revisión"));

    String entrada = """
        {"idPublicacion":%s,"contenido":"Parte de la conversación"}
        """.formatted(publicacion);
    jsonConCsrf(post("/api/comentarios/registrar"), comentarista.sesion(), entrada)
        .andExpect(status().isCreated());
    assertThat(comentariosEnVista(publicacion)).isEqualTo(1);

    var moderador = admin();
    jsonConCsrf(post("/api/moderaciones"), moderador, """
        {"tipoObjeto":"PUBLICACION","idObjeto":%s,"estadoModeracion":{"idEstado":3}}
        """.formatted(publicacion)).andExpect(status().isCreated());
    mvc.perform(get("/api/publico/publicaciones")).andExpect(jsonPath(enListado).isEmpty());
    mvc.perform(get("/api/publico/destinos/" + destino)).andExpect(jsonPath("$.publicaciones").isEmpty());
    assertThat(comentariosEnVista(publicacion)).isZero();
    jsonConCsrf(post("/api/comentarios/registrar"), comentarista.sesion(), entrada)
        .andExpect(status().isNotFound());
    mvc.perform(get("/api/destinos/" + destino + "/contenido").session(moderador))
        .andExpect(jsonPath("$.publicaciones[0].estado").value("RECHAZADO"))
        .andExpect(jsonPath("$.comentarios[0].autor").value(comentarista.usuario()))
        .andExpect(jsonPath("$.comentarios[0].texto").value("Parte de la conversación"));
    mvc.perform(get("/usuario/mensajes").session(autor.sesion()))
        .andExpect(content().string(containsString("Experiencia en revisión")))
        .andExpect(content().string(containsString("rechazado.")));
    mvc.perform(get("/usuario/mensajes").session(comentarista.sesion()))
        .andExpect(content().string(not(containsString("Resultado de moderación"))));
  }

  private int comentariosEnVista(long publicacion) {
    return db.queryForObject("SELECT count(*) FROM vw_comentarios_publicados WHERE id_publicacion = ?",
        Integer.class, publicacion);
  }

  @Test
  void rechazaArchivosQueNoSonImagenYConservaUnaPortadaPorDestino() throws Exception {
    long destino = destino(perfil(registrar().id()), "PUBLICADO");
    long otraGaleria = destino(perfil(registrar().id()), "PUBLICADO");
    long vieja = imagen(destino, "primera", true);
    long nueva = imagen(destino, "segunda", false);
    imagen(otraGaleria, "otro-destino", true);
    var sesion = admin();
    conCsrf(multipart("/api/destino-imagenes/subir")
        .file(new MockMultipartFile("archivo", "imagen.png", "image/png", "texto".getBytes()))
        .param("idDestino", String.valueOf(destino)), sesion).andExpect(status().isBadRequest());
    jsonConCsrf(put("/api/destino-imagenes/" + nueva), sesion, """
        {"textoAlternativo":"Nueva portada","orden":1,"esPrincipal":true}
        """).andExpect(status().isOk());
    mvc.perform(get("/api/publico/destinos/" + destino + "/imagenes"))
        .andExpect(jsonPath("$.length()").value(2))
        .andExpect(jsonPath("$[0].textoAlternativo").value("Nueva portada"));
    assertThat(db.queryForObject("SELECT es_principal FROM destino_imagen WHERE id_destino_imagen = ?", Boolean.class, vieja))
        .isFalse();
  }

  private Cuenta registrar() throws Exception {
    String alias = "viajero" + UUID.randomUUID().toString().substring(0, 9);
    String correo = alias + "@example.com";
    var sesion = new MockHttpSession();
    jsonConCsrf(post("/api/usuarios/registro"), sesion, """
        {"idRol":2,"nombres":"Viajero","apellidos":"Pruebas","correo":"%s","usuario":"%s","contrasena":"%s"}
        """.formatted(correo, alias, CLAVE_VISITANTE)).andExpect(status().isCreated());
    String antesDelLogin = sesion.getId();
    var resultado = jsonConCsrf(post("/api/usuarios/autenticar"), sesion, """
        {"correo":"%s","contrasena":"%s"}
        """.formatted(correo, CLAVE_VISITANTE)).andExpect(status().isOk()).andReturn();
    assertThat(sesion.getId()).isNotEqualTo(antesDelLogin);
    Number id = JsonPath.read(resultado.getResponse().getContentAsString(), "$.idUsuario");
    return new Cuenta(id.longValue(), correo, alias, sesion);
  }

  private MockHttpSession admin() throws Exception {
    var sesion = new MockHttpSession();
    conCsrf(post("/admin/login").param("correo", "admin@viajo.com").param("contrasena", CLAVE_ADMIN), sesion)
        .andExpect(redirectedUrl("/admin"));
    return sesion;
  }

  private ResultActions conCsrf(AbstractMockHttpServletRequestBuilder<?> solicitud, MockHttpSession sesion) throws Exception {
    var resultado = mvc.perform(get("/api/csrf").session(sesion)).andExpect(status().isOk()).andReturn();
    var token = JsonPath.parse(resultado.getResponse().getContentAsString());
    return mvc.perform(solicitud.session(sesion).header(token.read("$.headerName", String.class),
        token.read("$.token", String.class)));
  }

  private ResultActions jsonConCsrf(MockHttpServletRequestBuilder solicitud, MockHttpSession sesion, String json)
      throws Exception {
    return conCsrf(solicitud.contentType(MediaType.APPLICATION_JSON).content(json), sesion);
  }

  private long perfil(long usuario) {
    return db.queryForObject("""
        INSERT INTO visitante (id_usuario, id_tipo_turismo) VALUES (?, 'cultural') RETURNING id_visitante
        """, Long.class, usuario);
  }

  private long destino(long visitante, String estado) {
    return db.queryForObject("""
        INSERT INTO destino (id_categoria_destino, id_visitante, nombre, descripcion, ubicacion, estado)
        VALUES ((SELECT MIN(codigo) FROM categoria_destino), ?, 'Destino de prueba', 'Contenido', 'Ica', ?)
        RETURNING id_destino
        """, Long.class, visitante, estado);
  }

  private long imagen(long destino, String nombre, boolean principal) {
    return db.queryForObject("""
        INSERT INTO destino_imagen (id_destino, url_imagen, es_principal, orden) VALUES (?, ?, ?, 0)
        RETURNING id_destino_imagen
        """, Long.class, destino, "https://imagenes.example.com/" + nombre + ".png", principal);
  }

  private static void ejecutar(String sql) throws SQLException {
    try (var conexion = DriverManager.getConnection(URL, USUARIO, CLAVE); var sentencia = conexion.createStatement()) {
      sentencia.execute(sql);
    }
  }

  private static String entorno(String variable, String defecto) {
    return System.getenv().getOrDefault(variable, defecto);
  }

  private record Cuenta(Long id, String correo, String usuario, MockHttpSession sesion) {}
}
