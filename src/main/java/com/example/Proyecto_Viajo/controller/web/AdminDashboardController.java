package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web del panel general y del formulario dinámico.
 */
@Controller
@RequestMapping("/admin")
public class AdminDashboardController {

  @GetMapping({"", "/"})
  public String panel() {
    return "features/dashboard/index";
  }

  @GetMapping("/formulario-dinamico")
  public String formularioDinamico() {
    return "features/formulario-dinamico/index";
  }
}
