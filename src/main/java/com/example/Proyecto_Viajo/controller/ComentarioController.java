package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.Comentario;
import com.example.Proyecto_Viajo.model.EstadoModeracion;
import com.example.Proyecto_Viajo.repository.ComentarioRepository;
import com.example.Proyecto_Viajo.repository.EstadoModeracionRepository;
import com.example.Proyecto_Viajo.repository.PublicacionRepository;
import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/comentarios")
public class ComentarioController
    extends CrudController<Comentario, Long> {

  private final PublicacionRepository publicaciones;
  private final VisitanteRepository visitantes;
  private final EstadoModeracionRepository estados;

  public ComentarioController(ComentarioRepository repository, PublicacionRepository publicaciones,
      VisitanteRepository visitantes, EstadoModeracionRepository estados) {
    super(repository);
    this.publicaciones = publicaciones;
    this.visitantes = visitantes;
    this.estados = estados;
  }

  @PostMapping("/registrar")
  @Transactional
  public ResponseEntity<Map<String, String>> registrar(@AuthenticationPrincipal Long usuarioId,
      @RequestBody NuevoComentario entrada) {
    if (entrada.idPublicacion() == null || entrada.contenido() == null || entrada.contenido().isBlank()
        || entrada.contenido().strip().length() > 2000) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe un comentario de hasta 2000 caracteres.");
    }
    var publicacion = publicaciones.findByIdPublicacionAndEstadoModeracion_NombreEstadoInAndDestino_Estado(
        entrada.idPublicacion(), EstadoModeracion.ESTADOS_PUBLICOS, "PUBLICADO")
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "La publicación no está disponible."));
    var visitante = visitantes.findByUsuario_IdUsuario(usuarioId)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
            "Activa tu perfil de visitante desde Mi perfil para comentar."));
    var comentario = new Comentario();
    comentario.setVisitante(visitante);
    comentario.setPublicacion(publicacion);
    comentario.setContenido(entrada.contenido().strip());
    comentario.setEstadoModeracion(estados.findByNombreEstado(EstadoModeracion.PENDIENTE).orElseThrow());
    repository.save(comentario);
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(Map.of("mensaje", "Comentario publicado. Puedes consultar el resultado de la revisión en Mensajes.",
            "contenido", comentario.getContenido(), "autor", visitante.getUsuario().getUsuario()));
  }

  public record NuevoComentario(Long idPublicacion, String contenido) {}
}
