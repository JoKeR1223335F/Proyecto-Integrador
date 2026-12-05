package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de catálogos del panel de administración.
 *
 * Solo decide qué plantilla Thymeleaf se muestra en cada ruta.
 * Los datos los pide la plantilla a la API REST (/api/...) con JavaScript.
 */
@Controller
@RequestMapping("/admin")
public class CatalogoViewController {

  /* ==========================================================
     Roles y procesos
     ========================================================== */

  @GetMapping("/roles")
  public String roles() {
    return "features/rol/listar";
  }

  @GetMapping("/roles/formulario")
  public String formularioRol() {
    return "features/rol/formulario";
  }

  @GetMapping("/roles-proceso")
  public String rolesProceso() {
    return "features/rol-proceso/listar";
  }

  @GetMapping("/roles-proceso/formulario")
  public String formularioRolProceso() {
    return "features/rol-proceso/formulario";
  }

  /* ==========================================================
     Catálogos turísticos
     ========================================================== */

  @GetMapping("/tipos-turismo")
  public String tiposTurismo() {
    return "features/tipo-turismo/listar";
  }

  @GetMapping("/tipos-turismo/formulario")
  public String formularioTipoTurismo() {
    return "features/tipo-turismo/formulario";
  }

  @GetMapping("/categorias-destino")
  public String categoriasDestino() {
    return "features/categoria-destino/listar";
  }

  @GetMapping("/categorias-destino/formulario")
  public String formularioCategoriaDestino() {
    return "features/categoria-destino/formulario";
  }

  /* ==========================================================
     Catálogos del proceso de registro
     ========================================================== */

  @GetMapping("/campos-formulario")
  public String camposFormulario() {
    return "features/campo-formulario/listar";
  }

  @GetMapping("/campos-formulario/formulario")
  public String formularioCampoFormulario() {
    return "features/campo-formulario/formulario";
  }

  @GetMapping("/reglas-validacion")
  public String reglasValidacion() {
    return "features/regla-validacion/listar";
  }

  @GetMapping("/reglas-validacion/formulario")
  public String formularioReglaValidacion() {
    return "features/regla-validacion/formulario";
  }

  @GetMapping("/estados-registro")
  public String estadosRegistro() {
    return "features/estado-registro/listar";
  }

  @GetMapping("/estados-registro/formulario")
  public String formularioEstadoRegistro() {
    return "features/estado-registro/formulario";
  }

  /* ==========================================================
     Moderación
     ========================================================== */

  @GetMapping("/estados-moderacion")
  public String estadosModeracion() {
    return "features/estado-moderacion/listar";
  }

  @GetMapping("/estados-moderacion/formulario")
  public String formularioEstadoModeracion() {
    return "features/estado-moderacion/formulario";
  }

  @GetMapping("/motivos-rechazo")
  public String motivosRechazo() {
    return "features/motivo-rechazo/listar";
  }

  @GetMapping("/motivos-rechazo/formulario")
  public String formularioMotivoRechazo() {
    return "features/motivo-rechazo/formulario";
  }
}
