package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.service.SesionService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;

/**
 * AutenticacionController
 */
@Controller
public class AutenticacionController {

  private final SesionService sesiones;

  public AutenticacionController(SesionService sesiones) {
    this.sesiones = sesiones;
  }

  @GetMapping("/login")
  public String login(HttpSession session) {

    if (session.getAttribute("administradorId") != null) {
      return "redirect:/admin";
    }

    if (session.getAttribute("usuarioId") != null) {
      return "redirect:/usuario";
    }

    return "features/auth/login";
  }

  @GetMapping("/registro")
  public String registro(HttpSession session) {

    if (session.getAttribute("administradorId") != null) {
      return "redirect:/admin";
    }

    if (session.getAttribute("usuarioId") != null) {
      return "redirect:/usuario";
    }

    return "features/auth/registro";
  }

  @PostMapping("/logout")
  public String logout(HttpServletRequest request, HttpServletResponse response) {
    sesiones.cerrar(request, response);
    return "redirect:/";
  }
}
