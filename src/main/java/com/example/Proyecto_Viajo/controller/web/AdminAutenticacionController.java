package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.model.Administrador;
import com.example.Proyecto_Viajo.service.AdministradorService;

import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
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

  public AdminAutenticacionController(
      AdministradorService administradorService) {

    this.administradorService = administradorService;
  }

  @GetMapping("/login")
  public String login(HttpSession session, Model model) {

    if (session.getAttribute("administradorId") != null) {
      return "redirect:/admin";
    }

    return "features/auth/admin-login";
  }

  @PostMapping("/login")
  public String autenticar(
      @RequestParam("correo") String correo,
      @RequestParam("contrasena") String contrasena,
      HttpSession session,
      RedirectAttributes redirect) {

    try {

      Administrador administrador = administradorService
          .autenticar(correo, contrasena);

      session.setAttribute(
          "administradorId",
          administrador.getIdAdministrador());

      session.setAttribute(
          "administradorNombre",
          administrador.getNombreCompleto());

      return "redirect:/admin";

    } catch (IllegalArgumentException e) {

      redirect.addFlashAttribute("error", e.getMessage());
      redirect.addFlashAttribute("correo", correo);

      return "redirect:/admin/login";
    }
  }

  @PostMapping("/logout")
  public String logout(HttpSession session) {
    session.invalidate();
    return "redirect:/admin/login?logout";
  }
}
