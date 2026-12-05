package com.example.Proyecto_Viajo.config;

import com.example.Proyecto_Viajo.repository.AdministradorRepository;
import com.example.Proyecto_Viajo.repository.UsuarioRepository;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;

import java.io.IOException;
import java.security.SecureRandom;

@Configuration
public class SecurityConfiguration {

  private final AdministradorRepository administradores;
  private final UsuarioRepository usuarios;

  public SecurityConfiguration(AdministradorRepository administradores, UsuarioRepository usuarios) {
    this.administradores = administradores;
    this.usuarios = usuarios;
  }

  @Bean
  SecurityFilterChain seguridad(HttpSecurity http, SecurityContextRepository contexto,
      CsrfTokenRepository csrf) throws Exception {
    var rutas = PathPatternRequestMatcher.withDefaults();
    var api = rutas.matcher("/api/**");
    var perfilVisitante = new OrRequestMatcher(rutas.matcher("/usuario/**"), rutas.matcher("/publicaciones/nueva"));

    return http
        .securityContext(config -> config.securityContextRepository(contexto))
        .csrf(config -> config.csrfTokenRepository(csrf))
        .requestCache(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable)
        .headers(headers -> headers.contentSecurityPolicy(csp -> csp.policyDirectives(
            "default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; "
                + "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                + "img-src 'self' https: data: blob:; object-src 'none'; "
                + "base-uri 'self'; frame-ancestors 'none'; form-action 'self'")))
        .authorizeHttpRequests(reglas -> reglas
            .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
            .requestMatchers("/", "/destinos", "/publicaciones", "/nosotros", "/login",
                "/registro", "/admin/login", "/css/**", "/js/**", "/img/**",
                "/images/**", "/favicon.ico").permitAll()
            .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**",
                "/actuator/prometheus", "/api/csrf", "/api/publico/**",
                "/api/categorias-destino", "/api/tipos-turismo").permitAll()
            .requestMatchers(HttpMethod.HEAD, "/api/publico/**",
                "/api/categorias-destino", "/api/tipos-turismo").permitAll()
            .requestMatchers(HttpMethod.POST, "/api/usuarios/autenticar",
                "/api/usuarios/registro").permitAll()
            .requestMatchers(HttpMethod.POST, "/logout", "/admin/logout",
                "/api/usuarios/cerrar-sesion").authenticated()
            .requestMatchers(HttpMethod.POST, "/api/comentarios/registrar")
                .access((auth, ruta) -> new AuthorizationDecision(esVisitante(auth.get())))
            .requestMatchers(HttpMethod.GET, "/logout", "/admin/logout").authenticated()
            .requestMatchers("/admin", "/admin/**")
                .access((auth, ruta) -> new AuthorizationDecision(esAdministrador(auth.get())))
            .requestMatchers(perfilVisitante)
                .access((auth, ruta) -> new AuthorizationDecision(esVisitante(auth.get())))
            .requestMatchers(rutas.matcher(HttpMethod.GET, "/api/usuarios/{id}"),
                rutas.matcher(HttpMethod.PUT, "/api/usuarios/{id}"),
                rutas.matcher(HttpMethod.HEAD, "/api/usuarios/{id}"))
                .access((auth, ruta) -> {
                  Authentication cuentaActual = auth.get();
                  return new AuthorizationDecision(esAdministrador(cuentaActual)
                      || (esVisitante(cuentaActual)
                          && cuentaActual.getPrincipal().toString().equals(ruta.getVariables().get("id"))));
                })
            .requestMatchers(HttpMethod.GET, "/api/visitantes", "/api/preferencias-visitante")
                .access((auth, ruta) -> new AuthorizationDecision(esVisitante(auth.get())
                    || esAdministrador(auth.get())))
            .requestMatchers("/api/**")
                .access((auth, ruta) -> new AuthorizationDecision(esAdministrador(auth.get())))
            .anyRequest().denyAll())
        .exceptionHandling(errores -> errores
            .defaultAuthenticationEntryPointFor((req, res, error) ->
                responder(res, 401, "Debes iniciar sesión."), api)
            .defaultAuthenticationEntryPointFor(new LoginUrlAuthenticationEntryPoint("/admin/login"),
                rutas.matcher("/admin/**"))
            .defaultAuthenticationEntryPointFor(new LoginUrlAuthenticationEntryPoint("/login"), perfilVisitante)
            .accessDeniedHandler((req, res, error) -> {
              if (api.matches(req)) {
                responder(res, 403, "Operación no autorizada o sesión expirada.");
              } else {
                res.sendError(HttpServletResponse.SC_FORBIDDEN);
              }
            }))
        .build();
  }

  private boolean esAdministrador(Authentication auth) {
    return auth.getPrincipal() instanceof Long id
        && tieneRol(auth, "ROLE_ADMINISTRADOR")
        && administradores.existsByIdAdministradorAndEstadoAndRol_NombreRol(id, "ACTIVO", "ADMINISTRADOR");
  }

  private boolean esVisitante(Authentication auth) {
    return auth.getPrincipal() instanceof Long id
        && tieneRol(auth, "ROLE_VISITANTE")
        && usuarios.existsByIdUsuarioAndEstado(id, "A");
  }

  private boolean tieneRol(Authentication auth, String rol) {
    return auth.getAuthorities().stream().anyMatch(autoridad -> rol.equals(autoridad.getAuthority()));
  }

  private void responder(HttpServletResponse response, int estado, String mensaje) throws IOException {
    response.setStatus(estado);
    response.setContentType("application/json");
    response.setCharacterEncoding("UTF-8");
    response.getWriter().write("{\"mensaje\":\"" + mensaje + "\"}");
  }

  @Bean
  SecurityContextRepository contextoSeguridad() {
    return new HttpSessionSecurityContextRepository();
  }

  @Bean
  CsrfTokenRepository tokensCsrf() {
    return new HttpSessionCsrfTokenRepository();
  }

  @Bean
  public SecureRandom secureRandom() {
    return new SecureRandom();
  }

}
