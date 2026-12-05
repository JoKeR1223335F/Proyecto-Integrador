
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Notificacion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface NotificacionRepository
    extends JpaRepository<Notificacion, Long> {

  List<Notificacion> findByVisitante_Usuario_IdUsuarioOrderByCreadoEnDescIdNotificacionDesc(Long usuarioId);

  @Transactional
  @Modifying
  @Query("""
      update Notificacion n set n.leida = true, n.leidaEn = coalesce(n.leidaEn, local datetime)
      where n.idNotificacion = :id and n.visitante.idVisitante in (
        select v.idVisitante from Visitante v where v.usuario.idUsuario = :usuarioId
      )
      """)
  int marcarLeidaPropia(@Param("id") Long id, @Param("usuarioId") Long usuarioId);
}
