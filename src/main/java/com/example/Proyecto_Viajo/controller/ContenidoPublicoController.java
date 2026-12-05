package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.model.CategoriaDestino;
import com.example.Proyecto_Viajo.model.Comentario;
import com.example.Proyecto_Viajo.model.Destino;
import com.example.Proyecto_Viajo.model.Publicacion;
import com.example.Proyecto_Viajo.repository.ComentarioRepository;
import com.example.Proyecto_Viajo.repository.DestinoImagenRepository;
import com.example.Proyecto_Viajo.repository.DestinoRepository;
import com.example.Proyecto_Viajo.repository.PublicacionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import static com.example.Proyecto_Viajo.model.EstadoModeracion.ESTADOS_PUBLICOS;

@RestController
@RequestMapping("/api/publico")
@Transactional(readOnly = true)
public class ContenidoPublicoController {

  private final DestinoRepository destinos;
  private final DestinoImagenRepository imagenes;
  private final PublicacionRepository publicaciones;
  private final ComentarioRepository comentarios;

  public ContenidoPublicoController(DestinoRepository destinos, DestinoImagenRepository imagenes,
      PublicacionRepository publicaciones, ComentarioRepository comentarios) {
    this.destinos = destinos;
    this.imagenes = imagenes;
    this.publicaciones = publicaciones;
    this.comentarios = comentarios;
  }

  @GetMapping("/destinos")
  public List<DestinoPublico> listarDestinos() {
    return destinos.findByEstadoOrderByNombreAsc("PUBLICADO").stream().map(this::resumir).toList();
  }

  @GetMapping("/destinos/{id}/imagenes")
  public List<ImagenPublica> listarImagenes(@PathVariable Long id) {
    return imagenes.findByDestino_IdDestinoAndDestino_EstadoOrderByEsPrincipalDescOrdenAscIdDestinoImagenAsc(id, "PUBLICADO")
        .stream().filter(imagen -> esUrlSegura(imagen.getUrlImagen()))
        .map(imagen -> new ImagenPublica(imagen.getUrlImagen(), imagen.getTextoAlternativo(),
            imagen.getEsPrincipal(), imagen.getOrden())).toList();
  }

  @GetMapping("/destinos/{id}")
  public Detalle detalle(@PathVariable Long id) {
    Destino destino = destinos.findByIdDestinoAndEstado(id, "PUBLICADO")
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Destino no disponible."));
    var porPublicacion = comentarios.listarVisiblesPorDestino(id, ESTADOS_PUBLICOS)
        .stream().collect(Collectors.groupingBy(comentario -> comentario.getPublicacion().getIdPublicacion()));
    var contenido = publicaciones.findByDestino_IdDestinoAndEstadoModeracion_NombreEstadoInOrderByCreadoEnDesc(
        id, ESTADOS_PUBLICOS)
        .stream().map(publicacion -> resumir(publicacion,
            porPublicacion.getOrDefault(publicacion.getIdPublicacion(), List.of()))).toList();
    return new Detalle(resumir(destino), listarImagenes(id), contenido);
  }

  @GetMapping("/publicaciones")
  public List<PublicacionPublica> listarPublicaciones() {
    return publicaciones.findByEstadoModeracion_NombreEstadoInAndDestino_EstadoOrderByCreadoEnDesc(
        ESTADOS_PUBLICOS, "PUBLICADO")
        .stream().map(publicacion -> resumir(publicacion, List.of())).toList();
  }

  private DestinoPublico resumir(Destino destino) {
    return new DestinoPublico(destino.getIdDestino(), destino.getNombre(), destino.getDescripcion(),
        destino.getUbicacion(), destino.getDistrito(), destino.getProvincia(), destino.getDepartamento(),
        destino.getCategoriaDestino());
  }

  private PublicacionPublica resumir(Publicacion publicacion, List<Comentario> comentarios) {
    return new PublicacionPublica(publicacion.getIdPublicacion(), publicacion.getTitulo(), publicacion.getContenido(),
        publicacion.getVisitante().getUsuario().getUsuario(), publicacion.getPublicadaEn(), publicacion.getCreadoEn(),
        comentarios.stream().map(comentario -> new ComentarioPublico(comentario.getContenido(),
            comentario.getVisitante().getUsuario().getUsuario(), comentario.getCreadoEn())).toList());
  }

  private boolean esUrlSegura(String valor) {
    try {
      URI url = URI.create(valor);
      return "https".equalsIgnoreCase(url.getScheme()) && url.getHost() != null && url.getUserInfo() == null;
    } catch (IllegalArgumentException error) {
      return false;
    }
  }

  public record DestinoPublico(Long idDestino, String nombre, String descripcion, String ubicacion,
      String distrito, String provincia, String departamento, CategoriaDestino categoriaDestino) {}
  public record ImagenPublica(String urlImagen, String textoAlternativo, Boolean esPrincipal, Integer orden) {}
  public record ComentarioPublico(String contenido, String autor, LocalDateTime creadoEn) {}
  public record PublicacionPublica(Long idPublicacion, String titulo, String contenido, String autor,
      LocalDateTime publicadaEn, LocalDateTime creadoEn, List<ComentarioPublico> comentarios) {}
  public record Detalle(DestinoPublico destino, List<ImagenPublica> imagenes, List<PublicacionPublica> publicaciones) {}
}
