package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.LocalDate;

/**
 * Controlador web de visitantes y sus preferencias turísticas.
 */
@Controller("webVisitanteController")
@RequestMapping("/admin")
public class VisitanteController {

  private final VisitanteRepository visitanteRepository;

  public VisitanteController(VisitanteRepository visitanteRepository) {
    this.visitanteRepository = visitanteRepository;
  }

  @GetMapping("/visitantes")
  public String visitantes() {
    return "features/visitante/listar";
  }

  @GetMapping("/visitantes/formulario")
  public String formularioVisitante(
      @RequestParam(value = "usuarioId", required = false) Long usuarioId,
      Model model) {
    if (usuarioId != null) {
      var perfil = visitanteRepository.findByUsuario_IdUsuario(usuarioId);
      if (perfil.isPresent()) {
        return "redirect:/admin/visitantes/formulario?id=" + perfil.get().getIdVisitante();
      }
      model.addAttribute("usuarioPreseleccionado", usuarioId);
    }
    model.addAttribute("fechaMaximaNacimiento", LocalDate.now().toString());
    return "features/visitante/formulario";
  }

  @GetMapping("/preferencias-visitante")
  public String preferenciasVisitante() {
    return "features/preferencia-visitante/listar";
  }

  @GetMapping("/preferencias-visitante/formulario")
  public String formularioPreferenciaVisitante() {
    return "features/preferencia-visitante/formulario";
  }
}
