package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.repository.NotificacionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.server.ResponseStatusException;

@Controller
@RequestMapping("/usuario/mensajes")
public class MensajesController {

  private final NotificacionRepository notificaciones;

  public MensajesController(NotificacionRepository notificaciones) {
    this.notificaciones = notificaciones;
  }

  @GetMapping
  public String bandeja(@AuthenticationPrincipal Long usuarioId, Model model) {
    model.addAttribute("mensajes",
        notificaciones.findByVisitante_Usuario_IdUsuarioOrderByCreadoEnDescIdNotificacionDesc(usuarioId));
    return "features/usuario/mensajes";
  }

  @PostMapping("/{id}/leida")
  public String leer(@PathVariable Long id, @AuthenticationPrincipal Long usuarioId) {
    if (notificaciones.marcarLeidaPropia(id, usuarioId) == 0) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
    return "redirect:/usuario/mensajes";
  }
}
