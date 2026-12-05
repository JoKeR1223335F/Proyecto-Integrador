package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.Administrador;
import com.example.Proyecto_Viajo.repository.AdministradorRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/administradores")
public class AdministradorController
    extends CrudController<Administrador, Long> {

  public AdministradorController(AdministradorRepository repository) {
    super(repository);
  }

  @Override
  @PutMapping("/{id}")
  @Transactional
  public ResponseEntity<Administrador> actualizar(@PathVariable Long id, @RequestBody Administrador cambios) {
    return repository.findById(id).map(actual -> {
      actual.setRol(cambios.getRol());
      actual.setUsuario(cambios.getUsuario());
      actual.setCorreo(cambios.getCorreo());
      actual.setNombreCompleto(cambios.getNombreCompleto());
      actual.setEstado(cambios.getEstado());
      actual.setIntentosFallidos(cambios.getIntentosFallidos());
      if (cambios.getContrasenaHash() != null && !cambios.getContrasenaHash().isBlank()) {
        actual.setContrasenaHash(cambios.getContrasenaHash());
      }
      return ResponseEntity.ok(actual);
    }).orElseGet(() -> ResponseEntity.notFound().build());
  }
}
