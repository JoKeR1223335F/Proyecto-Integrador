package com.example.Proyecto_Viajo.config;

import com.example.Proyecto_Viajo.service.AdministradorService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AdministradorInicialConfig {

  @Bean
  ApplicationRunner configurarAdministradorInicial(AdministradorService servicio,
      @Value("${VIAJO_ADMIN_PASSWORD:}") String contrasena) {
    return args -> servicio.configurarInicial(contrasena);
  }
}
