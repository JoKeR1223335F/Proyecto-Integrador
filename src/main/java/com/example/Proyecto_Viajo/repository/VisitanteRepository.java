
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.TipoTurismo;
import com.example.Proyecto_Viajo.model.Visitante;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface VisitanteRepository
    extends JpaRepository<Visitante, Long> {

  Optional<Visitante> findByUsuario_IdUsuario(Long idUsuario);

  boolean existsByUsuario_IdUsuario(Long idUsuario);

  @Modifying
  @Query(value = """
      INSERT INTO visitante (id_usuario, id_tipo_turismo, telefono, pais_residencia, fecha_nacimiento)
      VALUES (:usuarioId, :codigo, :telefono, :pais, :fechaNacimiento)
      ON CONFLICT (id_usuario) DO UPDATE SET
        id_tipo_turismo = EXCLUDED.id_tipo_turismo,
        telefono = EXCLUDED.telefono,
        pais_residencia = EXCLUDED.pais_residencia,
        fecha_nacimiento = EXCLUDED.fecha_nacimiento
      """, nativeQuery = true)
  void guardarDatosDelPerfil(@Param("usuarioId") Long usuarioId, @Param("codigo") String codigo,
      @Param("telefono") String telefono, @Param("pais") String pais, @Param("fechaNacimiento") LocalDate fechaNacimiento);

  @Modifying
  @Query("update Visitante v set v.tipoTurismo = :tipo where v.usuario.idUsuario = :usuarioId")
  int cambiarTipoTurismo(@Param("usuarioId") Long usuarioId, @Param("tipo") TipoTurismo tipo);
}
