package com.example.Proyecto_Viajo.controller;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestControllerAdvice(annotations = RestController.class)
public class ErroresApi {

  @ExceptionHandler(ResponseStatusException.class)
  public ResponseEntity<Map<String, String>> responder(ResponseStatusException error) {
    return ResponseEntity.status(error.getStatusCode())
        .body(Map.of("mensaje", error.getReason() == null ? "No se pudo completar la operación." : error.getReason()));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<Map<String, String>> responderIntegridad() {
    return ResponseEntity.status(HttpStatus.CONFLICT)
        .body(Map.of("mensaje", "Los datos ya existen o entran en conflicto con otro registro."));
  }
}
