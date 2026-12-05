package com.example.Proyecto_Viajo.repository;

import com.example.Proyecto_Viajo.model.Administrador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdministradorRepository
    extends JpaRepository<Administrador, Long> {

  Optional<Administrador> findByCorreoIgnoreCase(String correo);
}
