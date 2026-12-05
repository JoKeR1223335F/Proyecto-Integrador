package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web del proceso de registro y su trazabilidad.
 */
@Controller
@RequestMapping("/admin")
public class ProcesoAdminViewController {

  @GetMapping("/solicitudes-registro")
  public String solicitudesRegistro() {
    return "features/solicitud-registro/listar";
  }

  @GetMapping("/solicitudes-registro/formulario")
  public String formularioSolicitudRegistro() {
    return "features/solicitud-registro/formulario";
  }

  @GetMapping("/solicitudes-registro/{id}")
  public String detalleSolicitudRegistro() {
    return "features/solicitud-registro/detalle";
  }

  @GetMapping("/errores-validacion")
  public String erroresValidacion() {
    return "features/error-validacion/listar";
  }

  @GetMapping("/errores-validacion/formulario")
  public String formularioErrorValidacion() {
    return "features/error-validacion/formulario";
  }

  @GetMapping("/confirmaciones-registro")
  public String confirmacionesRegistro() {
    return "features/confirmacion-registro/listar";
  }

  @GetMapping("/confirmaciones-registro/formulario")
  public String formularioConfirmacionRegistro() {
    return "features/confirmacion-registro/formulario";
  }

  @GetMapping("/incidentes-tecnicos")
  public String incidentesTecnicos() {
    return "features/incidente-tecnico/listar";
  }

  @GetMapping("/incidentes-tecnicos/formulario")
  public String formularioIncidenteTecnico() {
    return "features/incidente-tecnico/formulario";
  }

  @GetMapping("/bitacora-procesos")
  public String bitacoraProcesos() {
    return "features/bitacora-proceso/listar";
  }

  @GetMapping("/bitacora-procesos/formulario")
  public String formularioBitacoraProceso() {
    return "features/bitacora-proceso/formulario";
  }

  @GetMapping("/bitacora-procesos/{id}")
  public String detalleBitacoraProceso() {
    return "features/bitacora-proceso/detalle";
  }
}
