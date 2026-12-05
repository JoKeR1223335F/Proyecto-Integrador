package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.TipoTurismo;
import com.example.Proyecto_Viajo.repository.TipoTurismoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.text.Normalizer;
import java.util.Locale;

@RestController
@RequestMapping("/api/tipos-turismo")
public class TipoTurismoController
    extends CrudController<TipoTurismo, String> {

  private final TipoTurismoRepository tipoTurismoRepository;

  public TipoTurismoController(TipoTurismoRepository repository) {
    super(repository);
    this.tipoTurismoRepository = repository;
  }

  @Override
  @PostMapping
  public ResponseEntity<?> crear(@RequestBody TipoTurismo tipoTurismo) {
    String codigo = tipoTurismo.getCodigo();
    if (codigo == null || codigo.isBlank()) {
      return ResponseEntity.badRequest().body("El código es obligatorio.");
    }

    codigo = Normalizer.normalize(codigo.strip(), Normalizer.Form.NFD)
        .replaceAll("\\p{M}+", "")
        .toLowerCase(Locale.ROOT)
        .replaceAll("\\s+", "-");

    if (!codigo.matches("[a-z0-9_-]{1,20}")) {
      return ResponseEntity.badRequest()
          .body("El código debe tener entre 1 y 20 caracteres: letras, números, guiones o guiones bajos.");
    }

    int insertados = tipoTurismoRepository.insertarSiNoExiste(
        codigo, tipoTurismo.getDescripcion(), tipoTurismo.getOrden(), tipoTurismo.getActivo());

    if (insertados == 0) {
      return ResponseEntity.status(HttpStatus.CONFLICT)
          .body("Ya existe un tipo de turismo con el código «" + codigo + "».");
    }

    tipoTurismo.setCodigo(codigo);
    return ResponseEntity.status(HttpStatus.CREATED).body(tipoTurismo);
  }
}
