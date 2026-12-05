package com.example.Proyecto_Viajo.config;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import org.springframework.boot.jdbc.autoconfigure.JdbcConnectionDetails;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriUtils;

public class RailwayDataSourceInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  private static final String URL_INVALIDA =
      "DATABASE_URL debe ser una URL de PostgreSQL con servidor, base de datos, usuario y contraseña.";

  @Override
  public void initialize(ConfigurableApplicationContext contexto) {
    var entorno = contexto.getEnvironment();
    if (!entorno.matchesProfiles("railway") || StringUtils.hasText(entorno.getProperty("spring.datasource.url"))) {
      return;
    }

    String enlace = entorno.getProperty("DATABASE_URL");
    if (!StringUtils.hasText(enlace)) {
      throw new IllegalStateException(
          "En Railway, vincula DATABASE_URL al servicio PostgreSQL o configura SPRING_DATASOURCE_URL, "
              + "SPRING_DATASOURCE_USERNAME y SPRING_DATASOURCE_PASSWORD.");
    }

    contexto.getBeanFactory().registerSingleton("railwayJdbcConnectionDetails", convertir(enlace));
  }

  private JdbcConnectionDetails convertir(String enlace) {
    URI url;
    try {
      url = URI.create(enlace);
    } catch (IllegalArgumentException error) {
      // El mensaje del analizador puede incluir la contraseña.
      throw new IllegalStateException(URL_INVALIDA);
    }

    String esquema = url.getScheme();
    String credenciales = url.getRawUserInfo();
    String base = url.getRawPath();
    if (!("postgresql".equalsIgnoreCase(esquema) || "postgres".equalsIgnoreCase(esquema))
        || url.getHost() == null || base == null || base.length() < 2 || url.getRawFragment() != null
        || credenciales == null) {
      throw new IllegalStateException(URL_INVALIDA);
    }

    int separador = credenciales.indexOf(':');
    if (separador <= 0 || separador == credenciales.length() - 1) {
      throw new IllegalStateException(URL_INVALIDA);
    }

    String usuario = UriUtils.decode(credenciales.substring(0, separador), StandardCharsets.UTF_8);
    String contrasena = UriUtils.decode(credenciales.substring(separador + 1), StandardCharsets.UTF_8);
    String servidor = url.getRawAuthority().substring(credenciales.length() + 1);
    String opciones = url.getRawQuery() == null ? "" : "?" + url.getRawQuery();
    String jdbcUrl = "jdbc:postgresql://" + servidor + base + opciones;

    return new JdbcConnectionDetails() {
      @Override
      public String getJdbcUrl() {
        return jdbcUrl;
      }

      @Override
      public String getUsername() {
        return usuario;
      }

      @Override
      public String getPassword() {
        return contrasena;
      }
    };
  }
}
