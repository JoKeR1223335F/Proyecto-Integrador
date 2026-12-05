package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.SessionAttribute;

@Controller
public class VistaController {

  private final VisitanteRepository visitantes;

  public VistaController(VisitanteRepository visitantes) {
    this.visitantes = visitantes;
  }

  @GetMapping("/destinos")
  public String destinos(@SessionAttribute(name = "usuarioId", required = false) Long usuarioId, Model model) {
    model.addAttribute("puedeComentar", usuarioId != null && visitantes.existsByUsuario_IdUsuario(usuarioId));
    return "features/destino/destinos";
  }

  @GetMapping("/publicaciones")
  public String publicaciones() {
    return "features/publicacion/publicaciones";
  }
}
