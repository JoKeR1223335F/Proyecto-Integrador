
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Destino;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.List;
import java.util.Optional;

public interface DestinoRepository
    extends JpaRepository<Destino, Long> {

  List<Destino> findByEstadoOrderByNombreAsc(String estado);

  Optional<Destino> findByIdDestinoAndEstado(Long id, String estado);

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<Destino> findByIdDestino(Long id);
}
