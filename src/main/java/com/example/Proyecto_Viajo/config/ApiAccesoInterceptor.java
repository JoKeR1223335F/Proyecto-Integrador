package com.example.Proyecto_Viajo.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

/**
 * Protege la API REST.
 *
 * - Las consultas públicas del sitio (destinos, publicaciones, etc.) siguen
 *   siendo accesibles sin sesión.
 * - El login y el registro de visitantes son públicos.
 * - Cada visitante solo puede consultar y editar su propio usuario.
 * - El resto de operaciones (altas, bajas, cambios y catálogos internos)
 *   requieren una sesión de administrador.
 */
@Component
public class ApiAccesoInterceptor implements HandlerInterceptor {

  @Override
  public boolean preHandle(
      HttpServletRequest request,
      HttpServletResponse response,
      Object handler) throws Exception {

    String metodo = request.getMethod();

    // Las peticiones CORS de verificación no llevan credenciales.
    if ("OPTIONS".equalsIgnoreCase(metodo)) {
      return true;
    }

    String ruta = rutaRelativa(request);
    HttpSession session = request.getSession(false);

    boolean esAdministrador = session != null &&
        session.getAttribute("administradorId") != null;

    if (esAdministrador) {
      return true;
    }

    if (esPublico(ruta, metodo)) {
      return true;
    }

    Long usuarioId = usuarioId(session);

    if (usuarioId != null) {

      if (esUsuarioPropio(ruta, metodo, usuarioId) ||
          esRecursoDeVisitante(ruta, metodo)) {

        return true;
      }
    }

    int estado = usuarioId != null
        ? HttpServletResponse.SC_FORBIDDEN
        : HttpServletResponse.SC_UNAUTHORIZED;

    responder(response, estado, usuarioId != null
        ? "No tienes permisos para realizar esta operación."
        : "Debes iniciar sesión para realizar esta operación.");

    return false;
  }

  private String rutaRelativa(HttpServletRequest request) {
    String ruta = request.getRequestURI();
    String contexto = request.getContextPath();

    return contexto.isEmpty()
        ? ruta
        : ruta.substring(contexto.length());
  }

  private boolean esPublico(String ruta, String metodo) {

    if ("GET".equalsIgnoreCase(metodo)) {
      return esPrefijo(ruta, "/api/destinos") ||
          esPrefijo(ruta, "/api/publicaciones") ||
          esPrefijo(ruta, "/api/categorias-destino") ||
          esPrefijo(ruta, "/api/tipos-turismo") ||
          esPrefijo(ruta, "/api/destino-imagenes") ||
          esPrefijo(ruta, "/api/comentarios");
    }

    if ("POST".equalsIgnoreCase(metodo)) {
      return ruta.equals("/api/usuarios/registro") ||
          ruta.equals("/api/usuarios/autenticar") ||
          ruta.equals("/api/solicitudes-registro");
    }

    return false;
  }

  private boolean esUsuarioPropio(
      String ruta,
      String metodo,
      Long usuarioId) {

    if (!("GET".equalsIgnoreCase(metodo) ||
        "PUT".equalsIgnoreCase(metodo))) {
      return false;
    }

    String[] partes = ruta.split("/");

    // /api/usuarios/{id}
    if (partes.length == 4 &&
        "api".equals(partes[1]) &&
        "usuarios".equals(partes[2])) {

      try {
        return Long.valueOf(partes[3]).equals(usuarioId);
      } catch (NumberFormatException e) {
        return false;
      }
    }

    return false;
  }

  private boolean esRecursoDeVisitante(String ruta, String metodo) {

    boolean esLectura = "GET".equalsIgnoreCase(metodo);
    boolean esEscritura = "POST".equalsIgnoreCase(metodo) ||
        "PUT".equalsIgnoreCase(metodo);

    if (esLectura) {
      return esPrefijo(ruta, "/api/visitantes") ||
          esPrefijo(ruta, "/api/preferencias-visitante");
    }

    if (esEscritura) {
      return esPrefijo(ruta, "/api/preferencias-visitante") ||
          ruta.equals("/api/comentarios") ||
          ruta.equals("/api/reportes-comentarios") ||
          ruta.equals("/api/solicitudes-operacion");
    }

    return false;
  }

  private Long usuarioId(HttpSession session) {
    if (session == null) {
      return null;
    }

    Object valor = session.getAttribute("usuarioId");

    return valor instanceof Long id ? id : null;
  }

  private boolean esPrefijo(String ruta, String prefijo) {
    return ruta.equals(prefijo) || ruta.startsWith(prefijo + "/");
  }

  private void responder(
      HttpServletResponse response,
      int estado,
      String mensaje) throws IOException {

    response.setStatus(estado);
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    response.setCharacterEncoding("UTF-8");
    response.getWriter().write(
        "{\"mensaje\":\"" + mensaje + "\"}");
  }
}
