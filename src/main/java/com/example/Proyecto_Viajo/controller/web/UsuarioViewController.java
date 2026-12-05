package com.example.Proyecto_Viajo.controller.web;

import jakarta.servlet.http.HttpSession;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
@RequestMapping("/usuario")
public class UsuarioViewController {

  @GetMapping
  public String perfil(
      @RequestParam(value = "id", required = false) Long idUsuario,
      HttpSession session,
      Model model) {

    Long usuarioId = idSesion(session);

    if (idUsuario != null && !idUsuario.equals(usuarioId)) {
      return "redirect:/usuario";
    }

    model.addAttribute("usuarioId", usuarioId);

    return "features/usuario/perfil";
  }

  @GetMapping("/editar")
  public String editarPerfil(
      @RequestParam(value = "id", required = false) Long idUsuario,
      HttpSession session,
      Model model) {

    Long usuarioId = idSesion(session);

    if (idUsuario != null && !idUsuario.equals(usuarioId)) {
      return "redirect:/usuario/editar";
    }

    model.addAttribute("usuarioId", usuarioId);

    return "features/usuario/editar-perfil";
  }

  @GetMapping("/preferencias")
  public String preferencias(
      @RequestParam(value = "id", required = false) Long idUsuario,
      HttpSession session,
      Model model) {

    Long usuarioId = idSesion(session);

    if (idUsuario != null && !idUsuario.equals(usuarioId)) {
      return "redirect:/usuario/preferencias";
    }

    model.addAttribute("usuarioId", usuarioId);

    return "features/usuario/preferencias";
  }

  private Long idSesion(HttpSession session) {
    return (Long) session.getAttribute("usuarioId");
  }
}
