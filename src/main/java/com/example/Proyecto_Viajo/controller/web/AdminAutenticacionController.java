package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.model.Administrador;
import com.example.Proyecto_Viajo.service.AdministradorService;
import com.example.Proyecto_Viajo.service.SesionService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

/**
 * Acceso y salida del panel de gestión.
 *
 * La sesión guarda administradorId y administradorNombre; el interceptor
 * de /admin/** exige esa sesión para permitir el acceso.
 */
@Controller
@RequestMapping("/admin")
public class AdminAutenticacionController {

  private final AdministradorService administradorService;
  private final SesionService sesiones;

  public AdminAutenticacionController(
      AdministradorService administradorService, SesionService sesiones) {

    this.administradorService = administradorService;
    this.sesiones = sesiones;
  }

  @GetMapping("/login")
  public String login(HttpSession session) {

    if (session.getAttribute("administradorId") != null) {
      return "redirect:/admin";
    }

    return "features/auth/admin-login";
  }

  @PostMapping("/login")
  public String autenticar(
      @RequestParam("correo") String correo,
      @RequestParam("contrasena") String contrasena,
      HttpServletRequest request, HttpServletResponse response,
      RedirectAttributes redirect) {

    try {

      Administrador administrador = administradorService
          .autenticar(correo, contrasena);

      sesiones.iniciar(request, response, administrador.getIdAdministrador(),
          "ADMINISTRADOR", administrador.getNombreCompleto());

      return "redirect:/admin";

    } catch (IllegalArgumentException e) {

      sesiones.registrarAcceso("ADMINISTRADOR", false);
      redirect.addFlashAttribute("error", "Credenciales incorrectas o cuenta no disponible.");
      redirect.addFlashAttribute("correo", correo);

      return "redirect:/admin/login";
    }
  }

  @PostMapping("/logout")
  public String logout(HttpServletRequest request, HttpServletResponse response) {
    sesiones.cerrar(request, response);
    return "redirect:/admin/login?logout";
  }
}
