package com.example.Proyecto_Viajo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {

  private final AccesoInterceptor accesoInterceptor;
  private final ApiAccesoInterceptor apiAccesoInterceptor;

  public WebConfig(
      AccesoInterceptor accesoInterceptor,
      ApiAccesoInterceptor apiAccesoInterceptor) {

    this.accesoInterceptor = accesoInterceptor;
    this.apiAccesoInterceptor = apiAccesoInterceptor;
  }

  @Override
  public void addInterceptors(InterceptorRegistry registry) {

    registry.addInterceptor(accesoInterceptor)
        .addPathPatterns(
            "/admin",
            "/admin/",
            "/admin/**",
            "/usuario",
            "/usuario/**")
        .excludePathPatterns(
            "/admin/login");

    registry.addInterceptor(apiAccesoInterceptor)
        .addPathPatterns("/api/**");
  }
}
