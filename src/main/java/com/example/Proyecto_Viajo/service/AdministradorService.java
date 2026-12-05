package com.example.Proyecto_Viajo.service;

import com.example.Proyecto_Viajo.model.Administrador;
import com.example.Proyecto_Viajo.repository.AdministradorRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AdministradorService {

  private static final int MAX_INTENTOS = 5;

  private final AdministradorRepository administradorRepository;
  private final PasswordEncoder passwordEncoder;

  public AdministradorService(
      AdministradorRepository administradorRepository,
      PasswordEncoder passwordEncoder) {

    this.administradorRepository = administradorRepository;
    this.passwordEncoder = passwordEncoder;
  }

  @Transactional
  public Administrador autenticar(String correo, String contrasena) {

    if (correo == null || correo.isBlank() ||
        contrasena == null || contrasena.isBlank()) {

      throw new IllegalArgumentException(
          "Correo y contraseña son obligatorios.");
    }

    Administrador administrador = administradorRepository
        .findByCorreoIgnoreCase(correo.trim())
        .orElseThrow(() -> new IllegalArgumentException(
            "Credenciales incorrectas."));

    if ("BLOQUEADO".equals(administrador.getEstado())) {
      throw new IllegalArgumentException(
          "La cuenta está bloqueada. Contacta al administrador del sistema.");
    }

    if (!"ACTIVO".equals(administrador.getEstado())) {
      throw new IllegalArgumentException(
          "La cuenta se encuentra inactiva.");
    }

    if (!passwordEncoder.matches(
        contrasena,
        administrador.getContrasenaHash())) {

      int intentos = administrador.getIntentosFallidos() == null
          ? 0
          : administrador.getIntentosFallidos();

      intentos++;
      administrador.setIntentosFallidos(intentos);

      if (intentos >= MAX_INTENTOS) {
        administrador.setEstado("BLOQUEADO");
      }

      administradorRepository.save(administrador);

      throw new IllegalArgumentException(
          "Credenciales incorrectas.");
    }

    if (administrador.getRol() == null ||
        !"ADMINISTRADOR".equals(administrador.getRol().getNombreRol())) {

      throw new IllegalArgumentException(
          "La cuenta no tiene permisos de administrador.");
    }

    administrador.setIntentosFallidos(0);
    administrador.setUltimoAcceso(LocalDateTime.now());
    administradorRepository.save(administrador);

    return administrador;
  }
}
