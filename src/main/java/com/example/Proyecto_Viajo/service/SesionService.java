package com.example.Proyecto_Viajo.service;

import io.micrometer.core.instrument.MeterRegistry;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SesionService {

  private static final Logger log = LoggerFactory.getLogger(SesionService.class);
  private final SecurityContextRepository contextos;
  private final CsrfTokenRepository csrf;
  private final MeterRegistry metricas;

  public SesionService(SecurityContextRepository contextos, CsrfTokenRepository csrf, MeterRegistry metricas) {
    this.contextos = contextos;
    this.csrf = csrf;
    this.metricas = metricas;
  }

  public void iniciar(HttpServletRequest request, HttpServletResponse response,
      Long id, String rol, String nombreAdministrador) {
    var sesion = request.getSession();
    request.changeSessionId();
    csrf.saveToken(null, request, response);
    sesion.removeAttribute("usuarioId");
    sesion.removeAttribute("administradorId");
    sesion.removeAttribute("administradorNombre");

    if ("ADMINISTRADOR".equals(rol)) {
      sesion.setAttribute("administradorId", id);
      sesion.setAttribute("administradorNombre", nombreAdministrador);
    } else {
      sesion.setAttribute("usuarioId", id);
    }

    var contexto = SecurityContextHolder.createEmptyContext();
    contexto.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(
        id, null, List.of(new SimpleGrantedAuthority("ROLE_" + rol))));
    SecurityContextHolder.setContext(contexto);
    contextos.saveContext(contexto, request, response);
    registrarAcceso(rol, true);
  }

  public void registrarAcceso(String perfil, boolean exitoso) {
    String resultado = exitoso ? "permitido" : "rechazado";
    metricas.counter("viajo.autenticacion", "perfil", perfil, "resultado", resultado).increment();
    if (exitoso) {
      log.atInfo().addKeyValue("perfil", perfil).log("Inicio de sesión correcto");
    } else {
      log.atWarn().addKeyValue("perfil", perfil).log("Inicio de sesión rechazado");
    }
  }

  public void cerrar(HttpServletRequest request, HttpServletResponse response) {
    var logout = new SecurityContextLogoutHandler();
    logout.setSecurityContextRepository(contextos);
    logout.logout(request, response, SecurityContextHolder.getContext().getAuthentication());
  }
}
