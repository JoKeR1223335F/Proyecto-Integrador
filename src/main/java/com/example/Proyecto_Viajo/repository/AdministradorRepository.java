package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Administrador;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface AdministradorRepository
    extends JpaRepository<Administrador, Long> {

  @Lock(LockModeType.PESSIMISTIC_WRITE)
  Optional<Administrador> findByCorreoIgnoreCase(String correo);

  boolean existsByIdAdministradorAndEstadoAndRol_NombreRol(Long id, String estado, String rol);
}
