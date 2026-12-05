package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.model.EstadoModeracion;
import com.example.Proyecto_Viajo.model.Publicacion;
import com.example.Proyecto_Viajo.repository.DestinoRepository;
import com.example.Proyecto_Viajo.repository.EstadoModeracionRepository;
import com.example.Proyecto_Viajo.repository.PublicacionRepository;
import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import java.time.LocalDateTime;
import java.util.List;

@Controller
@RequestMapping("/publicaciones/nueva")
public class NuevaPublicacionController {

  private final PublicacionRepository publicaciones;
  private final DestinoRepository destinos;
  private final VisitanteRepository visitantes;
  private final EstadoModeracionRepository estados;

  public NuevaPublicacionController(PublicacionRepository publicaciones, DestinoRepository destinos,
      VisitanteRepository visitantes, EstadoModeracionRepository estados) {
    this.publicaciones = publicaciones;
    this.destinos = destinos;
    this.visitantes = visitantes;
    this.estados = estados;
  }

  @GetMapping
  public String formulario(@AuthenticationPrincipal Long usuarioId, Model model) {
    model.addAttribute("publicacion", new FormularioPublicacion(null, "", ""));
    return mostrarFormulario(visitantes.existsByUsuario_IdUsuario(usuarioId), model);
  }

  @PostMapping
  @Transactional
  public String publicar(@AuthenticationPrincipal Long usuarioId,
      @Valid @ModelAttribute("publicacion") FormularioPublicacion formulario, BindingResult errores,
      Model model, RedirectAttributes redirect) {
    var visitante = visitantes.findByUsuario_IdUsuario(usuarioId);
    if (visitante.isEmpty() || errores.hasErrors()) {
      return mostrarFormulario(visitante.isPresent(), model);
    }

    var destino = destinos.findByIdDestinoAndEstado(formulario.idDestino(), "PUBLICADO");
    if (destino.isEmpty()) {
      errores.rejectValue("idDestino", "destino.noDisponible", "Selecciona un destino publicado.");
      return mostrarFormulario(true, model);
    }

    var publicacion = new Publicacion();
    publicacion.setVisitante(visitante.get());
    publicacion.setDestino(destino.get());
    publicacion.setTitulo(formulario.titulo().strip());
    publicacion.setContenido(formulario.contenido().strip());
    publicacion.setEstadoModeracion(estados.findByNombreEstado(EstadoModeracion.PENDIENTE).orElseThrow());
    publicacion.setPublicadaEn(LocalDateTime.now());
    publicaciones.save(publicacion);

    redirect.addFlashAttribute("mensaje", "Tu publicación ya está visible y queda pendiente de revisión.");
    return "redirect:/publicaciones";
  }

  private String mostrarFormulario(boolean tienePerfil, Model model) {
    model.addAttribute("tienePerfil", tienePerfil);
    model.addAttribute("destinos", tienePerfil ? destinos.findByEstadoOrderByNombreAsc("PUBLICADO") : List.of());
    return "features/publicacion/nueva";
  }

  public record FormularioPublicacion(
      @NotNull(message = "Selecciona un destino.") Long idDestino,
      @NotBlank(message = "Escribe un título.")
      @Size(max = 200, message = "El título no puede superar los 200 caracteres.") String titulo,
      @NotBlank(message = "Escribe el contenido de la publicación.") String contenido) {}
}
