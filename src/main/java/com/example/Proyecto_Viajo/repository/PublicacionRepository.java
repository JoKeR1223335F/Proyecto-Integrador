
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Publicacion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PublicacionRepository
    extends JpaRepository<Publicacion, Long> {

  List<Publicacion> findByEstadoModeracion_NombreEstadoInAndDestino_EstadoOrderByCreadoEnDesc(
      List<String> estados, String destinoEstado);

  List<Publicacion> findByDestino_IdDestinoAndEstadoModeracion_NombreEstadoInOrderByCreadoEnDesc(
      Long idDestino, List<String> estados);

  List<Publicacion> findByDestino_IdDestinoOrderByCreadoEnDesc(Long idDestino);

  Optional<Publicacion> findByIdPublicacionAndEstadoModeracion_NombreEstadoInAndDestino_Estado(
      Long id, List<String> estados, String destinoEstado);
}
