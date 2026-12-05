package com.example.Proyecto_Viajo.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.jdbc.autoconfigure.JdbcConnectionDetails;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

class RailwayDataSourceInitializerTest {

  private final ApplicationContextRunner contexto = new ApplicationContextRunner(() -> {
    var aplicacion = new AnnotationConfigApplicationContext();
    aplicacion.setEnvironment(new MockEnvironment());
    return aplicacion;
  }).withInitializer(new RailwayDataSourceInitializer())
      .withPropertyValues("spring.profiles.active=railway");

  @Test
  void convierteLaUrlConCredencialesCodificadasYConservaLosParametros() {
    contexto.withPropertyValues(
        "DATABASE_URL=postgresql://viajo%2Badmin:clave%40%3A%2B@[fd00::1]:5440/base%20viajo?sslmode=require"
    ).run(aplicacion -> {
      var conexion = aplicacion.getBean(JdbcConnectionDetails.class);
      assertThat(conexion.getJdbcUrl()).isEqualTo("jdbc:postgresql://[fd00::1]:5440/base%20viajo?sslmode=require");
      assertThat(conexion.getUsername()).isEqualTo("viajo+admin");
      assertThat(conexion.getPassword()).isEqualTo("clave@:+");
    });
  }

  @Test
  void usaLaConfiguracionJdbcExplicitaAunqueDatabaseUrlSeaInvalida() {
    contexto.withPropertyValues(
        "spring.datasource.url=jdbc:postgresql://postgres:5432/viajo",
        "DATABASE_URL=postgresql://postgres:5432/viajo")
        .run(aplicacion -> assertThat(aplicacion).doesNotHaveBean(JdbcConnectionDetails.class));
  }

  @Test
  void convierteLaUriDePostgresqlPuestaEnSpringDatasourceUrl() {
    contexto.withPropertyValues(
        "spring.datasource.url=postgresql://postgres:clave-de-prueba@postgres.railway.internal:5432/railway",
        "DATABASE_URL=postgresql://otro:otra-clave@otro.railway.internal:5432/otra"
    ).run(aplicacion -> {
      var conexion = aplicacion.getBean(JdbcConnectionDetails.class);
      assertThat(conexion.getJdbcUrl()).isEqualTo("jdbc:postgresql://postgres.railway.internal:5432/railway");
      assertThat(conexion.getUsername()).isEqualTo("postgres");
      assertThat(conexion.getPassword()).isEqualTo("clave-de-prueba");
    });
  }

  @Test
  void indicaQueFaltaVincularLaBaseDeDatos() {
    contexto.run(aplicacion -> assertThat(aplicacion.getStartupFailure())
        .hasMessageContaining("vincula DATABASE_URL"));
  }

  @Test
  void evitaMostrarLaContrasenaCuandoLaUrlEsInvalida() {
    contexto.withPropertyValues("DATABASE_URL=postgresql://viajo:clave-temporal%@postgres/viajo")
        .run(aplicacion -> assertThat(aplicacion.getStartupFailure())
            .hasMessageContaining("No se pudo interpretar DATABASE_URL")
            .hasMessageContaining("SPRING_DATASOURCE_URL")
            .hasMessageNotContaining("clave-temporal")
            .hasNoCause());
  }
}
