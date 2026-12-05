
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.PreferenciaVisitante;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PreferenciaVisitanteRepository
    extends JpaRepository<PreferenciaVisitante, Long> {

  List<PreferenciaVisitante> findByVisitante_Usuario_IdUsuarioOrderByFechaInicioDesc(Long usuarioId);
}
