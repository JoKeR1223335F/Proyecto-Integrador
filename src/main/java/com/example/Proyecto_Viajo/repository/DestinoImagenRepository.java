package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.DestinoImagen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DestinoImagenRepository
    extends JpaRepository<DestinoImagen, Long> {

  List<DestinoImagen> findByDestino_IdDestinoOrderByOrdenAsc(
      Long idDestino);

  List<DestinoImagen> findByDestino_IdDestinoAndDestino_EstadoOrderByEsPrincipalDescOrdenAscIdDestinoImagenAsc(
      Long idDestino, String estado);

  @Modifying
  @Query("update DestinoImagen i set i.esPrincipal = false where i.destino.idDestino = :id and i.esPrincipal = true")
  void quitarPrincipal(@Param("id") Long idDestino);

  @Query("select i.destino.idDestino from DestinoImagen i where i.idDestinoImagen = :id")
  Optional<Long> buscarDestinoId(@Param("id") Long id);

  @Modifying
  @Query("""
      update DestinoImagen i set i.esPrincipal = false
      where i.destino.idDestino = :destinoId and i.idDestinoImagen <> :imagenId and i.esPrincipal = true
      """)
  void quitarOtrasPrincipales(@Param("destinoId") Long destinoId, @Param("imagenId") Long imagenId);
}
