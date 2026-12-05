package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.ErrorValidacion;
import com.example.Proyecto_Viajo.repository.ErrorValidacionRepository;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/errores-validacion")
public class ErrorValidacionController
    extends CrudController<ErrorValidacion, Long> {

  public ErrorValidacionController(
      ErrorValidacionRepository repository) {
    super(repository);
  }
}
