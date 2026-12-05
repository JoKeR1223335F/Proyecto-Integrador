package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.PreferenciaVisitante;
import com.example.Proyecto_Viajo.repository.PreferenciaVisitanteRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/preferencias-visitante")
public class PreferenciaVisitanteController
    extends CrudController<PreferenciaVisitante, Long> {

  private final PreferenciaVisitanteRepository preferencias;

  public PreferenciaVisitanteController(
      PreferenciaVisitanteRepository repository) {
    super(repository);
    this.preferencias = repository;
  }

  @Override
  @GetMapping
  public ResponseEntity<List<PreferenciaVisitante>> listar() {
    var cuenta = SecurityContextHolder.getContext().getAuthentication();
    if (cuenta.getAuthorities().stream().anyMatch(rol -> rol.getAuthority().equals("ROLE_VISITANTE"))) {
      return ResponseEntity.ok(preferencias.findByVisitante_Usuario_IdUsuarioOrderByFechaInicioDesc(
          (Long) cuenta.getPrincipal()));
    }
    return super.listar();
  }
}
