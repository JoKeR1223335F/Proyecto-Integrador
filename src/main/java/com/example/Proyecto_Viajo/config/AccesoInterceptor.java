package com.example.Proyecto_Viajo.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Controla el acceso a las páginas privadas:
 *
 * - /admin/**   requiere una sesión de administrador.
 * - /usuario/** requiere una sesión de usuario visitante.
 *
 * Las APIs quedan fuera de este interceptor.
 */
@Component
public class AccesoInterceptor implements HandlerInterceptor {

  @Override
  public boolean preHandle(
      HttpServletRequest request,
      HttpServletResponse response,
      Object handler) throws Exception {

    HttpSession session = request.getSession(false);
    String ruta = request.getRequestURI();
    String contexto = request.getContextPath();

    if (esRutaAdmin(ruta, contexto)) {

      if (session == null ||
          session.getAttribute("administradorId") == null) {

        response.sendRedirect(contexto + "/admin/login");
        return false;
      }

      return true;
    }

    if (esRutaUsuario(ruta, contexto)) {

      if (session == null ||
          session.getAttribute("usuarioId") == null) {

        response.sendRedirect(contexto + "/login?sesion=requerida");
        return false;
      }
    }

    return true;
  }

  private boolean esRutaAdmin(String ruta, String contexto) {
    return ruta.equals(contexto + "/admin") ||
        ruta.equals(contexto + "/admin/") ||
        ruta.startsWith(contexto + "/admin/");
  }

  private boolean esRutaUsuario(String ruta, String contexto) {
    return ruta.equals(contexto + "/usuario") ||
        ruta.startsWith(contexto + "/usuario/");
  }
}
