
package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.dto.auth.LoginRequest;
import com.example.Proyecto_Viajo.dto.auth.LoginResponse;
import com.example.Proyecto_Viajo.dto.auth.RegistroRequest;
import com.example.Proyecto_Viajo.dto.auth.RegistroResponse;
import com.example.Proyecto_Viajo.model.Usuario;
import com.example.Proyecto_Viajo.repository.UsuarioRepository;
import com.example.Proyecto_Viajo.service.SesionService;
import com.example.Proyecto_Viajo.service.UsuarioService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController
    extends CrudController<Usuario, Long> {

  private final UsuarioService usuarioService;
  private final SesionService sesiones;

  public UsuarioController(
      UsuarioRepository repository,
      UsuarioService usuarioService, SesionService sesiones) {

    super(repository);
    this.usuarioService = usuarioService;
    this.sesiones = sesiones;
  }

  // ==========================================
  // AUTENTICAR USUARIO
  // ==========================================

  @PostMapping("/autenticar")
  public ResponseEntity<?> autenticar(
      @RequestBody LoginRequest request,
      HttpServletRequest servletRequest, HttpServletResponse response) {

    try {

      if (request == null ||
          request.correo() == null ||
          request.contrasena() == null ||
          request.correo().isBlank() ||
          request.contrasena().isBlank()) {

        return ResponseEntity.badRequest()
            .body(Map.of("mensaje", "Correo y contraseña son obligatorios."));
      }

      Long idUsuario = usuarioService.autenticar(
          request.correo().trim(),
          request.contrasena());

      sesiones.iniciar(servletRequest, response, idUsuario, "VISITANTE", null);

      return ResponseEntity.ok(
          new LoginResponse(idUsuario));

    } catch (IllegalArgumentException e) {
      sesiones.registrarAcceso("VISITANTE", false);

      return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
          .body(Map.of("mensaje", "Credenciales incorrectas."));
    }
  }

  // ==========================================
  // REGISTRAR USUARIO
  // ==========================================

  @PostMapping("/registro")
  public ResponseEntity<?> registrar(
      @RequestBody RegistroRequest request) {

    try {

      if (request == null) {
        return ResponseEntity.badRequest()
            .body("Los datos del registro son obligatorios");
      }

      RegistroResponse respuesta = usuarioService.registrar(request);

      return ResponseEntity
          .status(HttpStatus.CREATED)
          .body(respuesta);

    } catch (ResponseStatusException e) {
      return ResponseEntity.status(e.getStatusCode()).body(Map.of("mensaje", e.getReason()));
    }
  }

  // ==========================================
  // CERRAR SESIÓN
  // ==========================================

  @PostMapping("/cerrar-sesion")
  public ResponseEntity<?> cerrarSesion(
      HttpServletRequest request, HttpServletResponse response) {

    sesiones.cerrar(request, response);
    return ResponseEntity.noContent().build();
  }

  @Override
  @PutMapping("/{id}")
  public ResponseEntity<Usuario> actualizar(@PathVariable Long id, @RequestBody Usuario cambios) {
    return ResponseEntity.ok(usuarioService.actualizar(id, cambios));
  }
}
