package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de las pantallas de catálogo.
 *
 * Solo decide qué plantilla Thymeleaf se muestra en cada ruta.
 * Los datos los pide la plantilla a la API REST (/api/...) con JavaScript.
 */
@Controller
@RequestMapping("/admin")
public class CatalogoViewController {

  @GetMapping("/categorias-destino")
  public String categoriasDestino() {
    return "features/categoria-destino/listar";
  }

  @GetMapping("/motivos-rechazo")
  public String motivosRechazo() {
    return "features/motivo-rechazo/listar";
  }

  @GetMapping("/estados-moderacion")
  public String estadosModeracion() {
    return "features/estado-moderacion/listar";
  }

  @GetMapping("/estados-registro")
  public String estadosRegistro() {
    return "features/estado-registro/listar";
  }
}
