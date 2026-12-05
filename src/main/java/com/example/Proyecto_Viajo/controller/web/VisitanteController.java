package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de visitantes y sus preferencias turísticas.
 */
@Controller("webVisitanteController")
@RequestMapping("/admin")
public class VisitanteController {

  @GetMapping("/visitantes")
  public String visitantes() {
    return "features/visitante/listar";
  }

  @GetMapping("/visitantes/formulario")
  public String formularioVisitante() {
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
