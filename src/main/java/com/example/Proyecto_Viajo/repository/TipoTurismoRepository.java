
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.TipoTurismo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface TipoTurismoRepository
    extends JpaRepository<TipoTurismo, String> {

  List<TipoTurismo> findByActivoTrueOrderByOrdenAscDescripcionAsc();

  @Transactional
  @Modifying
  @Query(value = """
      INSERT INTO tipo_turismo (codigo, descripcion, orden, activo)
      VALUES (:codigo, :descripcion, :orden, :activo)
      ON CONFLICT (codigo) DO NOTHING
      """, nativeQuery = true)
  int insertarSiNoExiste(
      @Param("codigo") String codigo,
      @Param("descripcion") String descripcion,
      @Param("orden") Short orden,
      @Param("activo") Boolean activo);
}
