
package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.EstadoModeracion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EstadoModeracionRepository
    extends JpaRepository<EstadoModeracion, Integer> {

  Optional<EstadoModeracion> findByNombreEstado(String nombreEstado);
}
