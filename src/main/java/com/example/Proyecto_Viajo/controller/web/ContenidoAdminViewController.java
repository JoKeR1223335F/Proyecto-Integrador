package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de publicación, comentarios, reportes, moderación y notificaciones.
 */
@Controller
@RequestMapping("/admin")
public class ContenidoAdminViewController {

  @GetMapping("/publicaciones")
  public String publicaciones() {
    return "features/publicacion/listar";
  }

  @GetMapping("/publicaciones/formulario")
  public String formularioPublicacion() {
    return "features/publicacion/formulario";
  }

  @GetMapping("/comentarios")
  public String comentarios() {
    return "features/comentario/listar";
  }

  @GetMapping("/comentarios/formulario")
  public String formularioComentario() {
    return "features/comentario/formulario";
  }

  @GetMapping("/reportes-comentarios")
  public String reportesComentarios() {
    return "features/reporte-comentario/listar";
  }

  @GetMapping("/reportes-comentarios/formulario")
  public String formularioReporteComentario() {
    return "features/reporte-comentario/formulario";
  }

  @GetMapping("/moderaciones")
  public String moderaciones() {
    return "features/moderacion/listar";
  }

  @GetMapping("/moderaciones/formulario")
  public String formularioModeracion() {
    return "features/moderacion/formulario";
  }

  @GetMapping("/notificaciones")
  public String notificaciones() {
    return "features/notificacion/listar";
  }

  @GetMapping("/notificaciones/formulario")
  public String formularioNotificacion() {
    return "features/notificacion/formulario";
  }
}
