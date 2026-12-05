package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de destinos, galería de imágenes y solicitudes de operación.
 */
@Controller
@RequestMapping("/admin")
public class DestinoAdminViewController {

  /* ==========================================================
     Destinos
     ========================================================== */

  @GetMapping("/destinos")
  public String destinos() {
    return "features/destino/listar";
  }

  @GetMapping("/destinos/formulario")
  public String formularioDestino() {
    return "features/destino/formulario";
  }

  @GetMapping("/destinos/{id}")
  public String detalleDestino() {
    return "features/destino/detalle";
  }

  /* ==========================================================
     Imágenes de destinos
     ========================================================== */

  @GetMapping("/destino-imagenes")
  public String imagenes() {
    return "features/destino-imagen/listar";
  }

  @GetMapping("/destino-imagenes/formulario")
  public String formularioImagen() {
    return "features/destino-imagen/formulario";
  }

  /* ==========================================================
     Solicitudes de operación
     ========================================================== */

  @GetMapping("/solicitudes-operacion")
  public String solicitudesOperacion() {
    return "features/solicitud-operacion/listar";
  }

  @GetMapping("/solicitudes-operacion/formulario")
  public String formularioSolicitudOperacion() {
    return "features/solicitud-operacion/formulario";
  }
}
