package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.controller.shared.CrudController;
import com.example.Proyecto_Viajo.model.Destino;
import com.example.Proyecto_Viajo.repository.DestinoRepository;
import com.example.Proyecto_Viajo.repository.ComentarioRepository;
import com.example.Proyecto_Viajo.repository.PublicacionRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/destinos")
public class DestinoController extends CrudController<Destino, Long> {

  private final PublicacionRepository publicaciones;
  private final ComentarioRepository comentarios;

  public DestinoController(DestinoRepository repository, PublicacionRepository publicaciones,
      ComentarioRepository comentarios) {
    super(repository);
    this.publicaciones = publicaciones;
    this.comentarios = comentarios;
  }

  @GetMapping("/{id}/contenido")
  @Transactional(readOnly = true)
  public Contenido contenido(@PathVariable Long id) {
    var publicacionesDestino = publicaciones.findByDestino_IdDestinoOrderByCreadoEnDesc(id).stream()
        .map(p -> new PublicacionResumen(p.getIdPublicacion(), p.getTitulo(), p.getEstadoModeracion().getNombreEstado()))
        .toList();
    var comentariosDestino = comentarios.findByPublicacion_Destino_IdDestinoOrderByCreadoEnAsc(id).stream()
        .map(c -> new ComentarioResumen(c.getIdComentario(), c.getPublicacion().getTitulo(),
            c.getVisitante().getUsuario().getUsuario(), c.getContenido(), c.getEstadoModeracion().getNombreEstado())).toList();
    return new Contenido(publicacionesDestino, comentariosDestino);
  }

  public record Contenido(List<PublicacionResumen> publicaciones, List<ComentarioResumen> comentarios) {}
  public record PublicacionResumen(Long idPublicacion, String titulo, String estado) {}
  public record ComentarioResumen(Long idComentario, String publicacion, String autor, String texto, String estado) {}
}
