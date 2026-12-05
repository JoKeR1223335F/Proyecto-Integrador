package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.IncidenteTecnico;
import com.example.Proyecto_Viajo.repository.IncidenteTecnicoRepository;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/incidentes-tecnicos")
public class IncidenteTecnicoController
    extends CrudController<IncidenteTecnico, Long> {

  public IncidenteTecnicoController(
      IncidenteTecnicoRepository repository) {
    super(repository);
  }
}
