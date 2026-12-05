package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.Visitante;
import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import jakarta.validation.ConstraintViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/visitantes")
public class VisitanteController
    extends CrudController<Visitante, Long> {

  private final VisitanteRepository visitantes;

  public VisitanteController(VisitanteRepository repository) {
    super(repository);
    this.visitantes = repository;
  }

  @Override
  @GetMapping
  public ResponseEntity<List<Visitante>> listar() {
    var cuenta = SecurityContextHolder.getContext().getAuthentication();
    if (cuenta.getAuthorities().stream().anyMatch(rol -> rol.getAuthority().equals("ROLE_VISITANTE"))) {
      return ResponseEntity.ok(visitantes.findByUsuario_IdUsuario((Long) cuenta.getPrincipal()).stream().toList());
    }
    return super.listar();
  }

  @ExceptionHandler(ConstraintViolationException.class)
  public ResponseEntity<String> responderValidacion(ConstraintViolationException error) {
    String mensaje = error.getConstraintViolations().iterator().next().getMessage();
    return ResponseEntity.badRequest().body(mensaje);
  }

  @ExceptionHandler(org.hibernate.exception.ConstraintViolationException.class)
  public ResponseEntity<String> responderRestriccion(org.hibernate.exception.ConstraintViolationException error) {
    String restriccion = error.getConstraintName();
    if ("chk_visitante_fecha_nacimiento".equals(restriccion)) {
      return ResponseEntity.badRequest().body(Visitante.MENSAJE_FECHA_NACIMIENTO);
    }
    if ("uq_visitante_usuario".equals(restriccion)) {
      return ResponseEntity.status(HttpStatus.CONFLICT)
          .body("El usuario ya tiene un perfil de visitante.");
    }
    throw error;
  }
}
