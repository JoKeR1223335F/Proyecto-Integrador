package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.repository.TipoTurismoRepository;
import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import jakarta.servlet.http.HttpSession;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

@Controller
@RequestMapping("/usuario")
public class UsuarioViewController {

  private final VisitanteRepository visitantes;
  private final TipoTurismoRepository tipos;

  public UsuarioViewController(VisitanteRepository visitantes, TipoTurismoRepository tipos) {
    this.visitantes = visitantes;
    this.tipos = tipos;
  }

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
    model.addAttribute("visitante", visitantes.findByUsuario_IdUsuario(usuarioId).orElse(null));
    model.addAttribute("tipos", tipos.findByActivoTrueOrderByOrdenAscDescripcionAsc());

    return "features/usuario/preferencias";
  }

  @PostMapping("/preferencias")
  @Transactional
  public String cambiarPreferencia(@AuthenticationPrincipal Long usuarioId, @RequestParam String codigo,
      RedirectAttributes redirect) {
    var tipo = tipos.findById(codigo).filter(turismo -> Boolean.TRUE.equals(turismo.getActivo()));
    if (tipo.isEmpty() || visitantes.cambiarTipoTurismo(usuarioId, tipo.get()) == 0) {
      redirect.addFlashAttribute("error", "Necesitas un perfil de visitante y un tipo de turismo activo.");
    } else {
      redirect.addFlashAttribute("mensaje", "Preferencia actualizada.");
    }
    return "redirect:/usuario/preferencias";
  }

  private Long idSesion(HttpSession session) {
    return (Long) session.getAttribute("usuarioId");
  }
}
