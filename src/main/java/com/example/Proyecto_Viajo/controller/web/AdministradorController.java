package com.example.Proyecto_Viajo.controller.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Controlador web de administradores y usuarios.
 */
@Controller("webAdministradorController")
@RequestMapping("/admin")
public class AdministradorController {

  @GetMapping("/administradores")
  public String administradores() {
    return "features/administrador/listar";
  }

  @GetMapping("/administradores/formulario")
  public String formularioAdministrador() {
    return "features/administrador/formulario";
  }

  @GetMapping("/usuarios")
  public String usuarios() {
    return "features/usuario-admin/listar";
  }

  @GetMapping("/usuarios/formulario")
  public String formularioUsuario() {
    return "features/usuario-admin/formulario";
  }
}
