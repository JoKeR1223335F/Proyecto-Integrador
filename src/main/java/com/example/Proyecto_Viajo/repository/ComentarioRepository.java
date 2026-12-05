
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Comentario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ComentarioRepository
    extends JpaRepository<Comentario, Long> {

  List<Comentario> findByPublicacion_Destino_IdDestinoOrderByCreadoEnAsc(Long idDestino);

  @Query("""
      select c from Comentario c
      where c.publicacion.destino.idDestino = :idDestino
        and c.publicacion.destino.estado = 'PUBLICADO'
        and c.publicacion.estadoModeracion.nombreEstado in :estados
        and c.estadoModeracion.nombreEstado in :estados
      order by c.creadoEn, c.idComentario
      """)
  List<Comentario> listarVisiblesPorDestino(@Param("idDestino") Long idDestino,
      @Param("estados") List<String> estados);
}
