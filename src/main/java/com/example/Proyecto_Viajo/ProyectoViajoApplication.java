package com.example.Proyecto_Viajo;

import com.example.Proyecto_Viajo.config.RailwayDataSourceInitializer;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ProyectoViajoApplication {

	public static void main(String[] args) {
		var aplicacion = new SpringApplication(ProyectoViajoApplication.class);
		if (System.getenv("RAILWAY_DEPLOYMENT_ID") != null) {
			aplicacion.setAdditionalProfiles("railway");
		}
		aplicacion.addInitializers(new RailwayDataSourceInitializer());
		aplicacion.run(args);
	}

}
