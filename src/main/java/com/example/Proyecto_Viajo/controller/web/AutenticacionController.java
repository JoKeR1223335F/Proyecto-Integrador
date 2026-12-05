package com.example.Proyecto_Viajo.controller.web;

import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * AutenticacionController
 */
@Controller
public class AutenticacionController {

  @GetMapping("/login")
  public String login(HttpSession session) {

    if (session.getAttribute("usuarioId") != null) {
      return "redirect:/usuario";
    }

    return "features/auth/login";
  }

  @GetMapping("/registro")
  public String registro(HttpSession session) {

    if (session.getAttribute("usuarioId") != null) {
      return "redirect:/usuario";
    }

    return "features/auth/registro";
  }

  @GetMapping("/logout")
  public String logout(HttpSession session) {

    session.invalidate();

    return "redirect:/";
  }
}
