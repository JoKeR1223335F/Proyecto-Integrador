package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.Administrador;
import com.example.Proyecto_Viajo.model.Moderacion;
import com.example.Proyecto_Viajo.repository.ModeracionRepository;
import io.micrometer.core.instrument.MeterRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/moderaciones")
public class ModeracionController
    extends CrudController<Moderacion, Long> {

  private static final Logger log = LoggerFactory.getLogger(ModeracionController.class);
  private final MeterRegistry metricas;

  public ModeracionController(
      ModeracionRepository repository, MeterRegistry metricas) {
    super(repository);
    this.metricas = metricas;
  }

  @Override
  @PostMapping
  public ResponseEntity<?> crear(@RequestBody Moderacion moderacion) {
    moderacion.setIdModeracion(null);
    var administrador = new Administrador();
    administrador.setIdAdministrador((Long) SecurityContextHolder.getContext().getAuthentication().getPrincipal());
    moderacion.setAdministrador(administrador);
    var respuesta = super.crear(moderacion);
    metricas.counter("viajo.moderaciones.registradas", "tipo", moderacion.getTipoObjeto()).increment();
    log.atInfo().addKeyValue("tipo", moderacion.getTipoObjeto()).log("Moderación registrada");
    return respuesta;
  }

  @Override
  @PutMapping("/{id}")
  @Transactional
  public ResponseEntity<Moderacion> actualizar(@PathVariable Long id, @RequestBody Moderacion cambios) {
    return repository.findById(id).map(actual -> {
      actual.setEstadoModeracion(cambios.getEstadoModeracion());
      actual.setMotivoRechazo(cambios.getMotivoRechazo());
      actual.setObservaciones(cambios.getObservaciones());
      return ResponseEntity.ok(actual);
    }).orElseGet(() -> ResponseEntity.notFound().build());
  }
}
