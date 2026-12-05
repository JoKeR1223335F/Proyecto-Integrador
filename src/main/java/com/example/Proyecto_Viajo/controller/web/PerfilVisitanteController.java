package com.example.Proyecto_Viajo.controller.web;

import com.example.Proyecto_Viajo.model.Visitante;
import com.example.Proyecto_Viajo.repository.TipoTurismoRepository;
import com.example.Proyecto_Viajo.repository.VisitanteRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;
import org.springframework.format.annotation.DateTimeFormat;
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

import java.time.LocalDate;

@Controller
@RequestMapping("/usuario/visitante")
public class PerfilVisitanteController {

  private final VisitanteRepository visitantes;
  private final TipoTurismoRepository tipos;

  public PerfilVisitanteController(VisitanteRepository visitantes, TipoTurismoRepository tipos) {
    this.visitantes = visitantes;
    this.tipos = tipos;
  }

  @GetMapping
  public String formulario(@AuthenticationPrincipal Long usuarioId, Model model) {
    var perfil = visitantes.findByUsuario_IdUsuario(usuarioId).orElse(null);
    var datos = perfil == null ? new DatosVisitante("", "", "", null)
        : new DatosVisitante(perfil.getTipoTurismo().getCodigo(), perfil.getTelefono(),
            perfil.getPaisResidencia(), perfil.getFechaNacimiento());
    model.addAttribute("datos", datos);
    return mostrarFormulario(perfil, model);
  }

  @PostMapping
  @Transactional
  public String guardar(@AuthenticationPrincipal Long usuarioId,
      @Valid @ModelAttribute("datos") DatosVisitante datos, BindingResult errores,
      Model model, RedirectAttributes redirect) {
    var perfil = visitantes.findByUsuario_IdUsuario(usuarioId).orElse(null);
    if (errores.hasErrors()) {
      return mostrarFormulario(perfil, model);
    }

    var tipo = tipos.findById(datos.codigoTipoTurismo()).orElse(null);
    boolean tipoActual = perfil != null && datos.codigoTipoTurismo().equals(perfil.getTipoTurismo().getCodigo());
    if (tipo == null || (!Boolean.TRUE.equals(tipo.getActivo()) && !tipoActual)) {
      errores.rejectValue("codigoTipoTurismo", "tipo.noDisponible", "Selecciona un tipo de turismo activo.");
      return mostrarFormulario(perfil, model);
    }

    visitantes.guardarDatosDelPerfil(usuarioId, tipo.getCodigo(), textoOpcional(datos.telefono()),
        textoOpcional(datos.paisResidencia()), datos.fechaNacimiento());
    redirect.addFlashAttribute("mensajeVisitante", perfil == null
        ? "Tu perfil de visitante está activo. Ya puedes publicar y comentar."
        : "Los datos de tu perfil de visitante se actualizaron.");
    return "redirect:/usuario";
  }

  private String mostrarFormulario(Visitante perfil, Model model) {
    var tipoActual = perfil == null ? null : perfil.getTipoTurismo();
    model.addAttribute("editando", perfil != null);
    model.addAttribute("tipos", tipos.findByActivoTrueOrderByOrdenAscDescripcionAsc());
    model.addAttribute("tipoInactivo", tipoActual != null && !Boolean.TRUE.equals(tipoActual.getActivo())
        ? tipoActual : null);
    model.addAttribute("fechaMaximaNacimiento", LocalDate.now().toString());
    return "features/usuario/visitante";
  }

  private String textoOpcional(String valor) {
    return valor == null || valor.isBlank() ? null : valor.strip();
  }

  public record DatosVisitante(
      @NotBlank(message = "Selecciona un tipo de turismo.")
      @Size(max = 20, message = "El código de turismo no es válido.") String codigoTipoTurismo,
      @Size(max = 20, message = "El teléfono no puede superar los 20 caracteres.") String telefono,
      @Size(max = 100, message = "El país de residencia no puede superar los 100 caracteres.") String paisResidencia,
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
      @PastOrPresent(message = Visitante.MENSAJE_FECHA_NACIMIENTO) LocalDate fechaNacimiento) {}
}
