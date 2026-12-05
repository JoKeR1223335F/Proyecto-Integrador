package com.example.Proyecto_Viajo.service;

import com.example.Proyecto_Viajo.dao.DestinoImagenDAO;

import com.example.Proyecto_Viajo.model.Destino;
import com.example.Proyecto_Viajo.model.DestinoImagen;
import com.example.Proyecto_Viajo.repository.DestinoImagenRepository;
import com.example.Proyecto_Viajo.repository.DestinoRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class DestinoImagenService {

  private final DestinoImagenDAO imagenDAO;
  private final DestinoRepository destinos;
  private final DestinoImagenRepository imagenes;
  private final CloudinaryService cloudinaryService;

  public DestinoImagenService(
      DestinoImagenDAO imagenDAO,
      DestinoRepository destinos, DestinoImagenRepository imagenes,
      CloudinaryService cloudinaryService) {
    this.imagenDAO = imagenDAO;
    this.destinos = destinos;
    this.imagenes = imagenes;
    this.cloudinaryService = cloudinaryService;
  }

  @Transactional
  public DestinoImagen subirImagen(
      MultipartFile archivo,
      Long idDestino,
      String textoAlternativo,
      Boolean esPrincipal,
      Integer orden) {

    if (archivo == null || archivo.isEmpty()) {
      throw new IllegalArgumentException(
          "Debe seleccionar una imagen.");
    }

    if (archivo.getSize() > 5 * 1024 * 1024) {
      throw new IllegalArgumentException(
          "La imagen no debe superar los 5 MB.");
    }

    validarImagen(archivo);
    validarDatos(textoAlternativo, orden);

    Destino destino = destinos.findByIdDestino(idDestino)
        .orElseThrow(() -> new IllegalArgumentException("El destino no existe."));

    String url = cloudinaryService.subirImagen(archivo);

    DestinoImagen imagen = new DestinoImagen();

    imagen.setDestino(destino);
    imagen.setUrlImagen(url);
    imagen.setTextoAlternativo(textoAlternativo);
    if (Boolean.TRUE.equals(esPrincipal)) imagenes.quitarPrincipal(idDestino);
    imagen.setEsPrincipal(Boolean.TRUE.equals(esPrincipal));
    imagen.setOrden(orden != null ? orden : 0);

    return imagenDAO.guardar(imagen);
  }

  @Transactional
  public DestinoImagen corregir(Long id, String textoAlternativo, Integer orden, Boolean principal) {
    validarDatos(textoAlternativo, orden);
    Long destinoId = imagenes.buscarDestinoId(id)
        .orElseThrow(() -> new IllegalArgumentException("La imagen no existe."));
    destinos.findByIdDestino(destinoId)
        .orElseThrow(() -> new IllegalArgumentException("El destino no existe."));
    DestinoImagen imagen = imagenes.findById(id)
        .orElseThrow(() -> new IllegalArgumentException("La imagen no existe."));
    if (Boolean.TRUE.equals(principal)) imagenes.quitarOtrasPrincipales(destinoId, id);
    imagen.setEsPrincipal(Boolean.TRUE.equals(principal));
    imagen.setTextoAlternativo(textoAlternativo);
    imagen.setOrden(orden == null ? 0 : orden);
    return imagen;
  }

  private void validarDatos(String textoAlternativo, Integer orden) {
    if ((textoAlternativo != null && textoAlternativo.length() > 250) || (orden != null && orden < 0)) {
      throw new IllegalArgumentException("Revisa el texto alternativo y el orden de la imagen.");
    }
  }

  private void validarImagen(MultipartFile archivo) {
    try (var datos = archivo.getInputStream(); var imagen = ImageIO.createImageInputStream(datos)) {
      var lectores = ImageIO.getImageReaders(imagen);
      if (!lectores.hasNext()) throw new IllegalArgumentException("El archivo debe ser PNG, JPEG o GIF.");
      var lector = lectores.next();
      try {
        lector.setInput(imagen);
        if (!Set.of("PNG", "JPEG", "GIF").contains(lector.getFormatName().toUpperCase(Locale.ROOT))) {
          throw new IllegalArgumentException("El archivo debe ser PNG, JPEG o GIF.");
        }
        if ((long) lector.getWidth(0) * lector.getHeight(0) > 25_000_000) {
          throw new IllegalArgumentException("La imagen no debe superar los 25 megapíxeles.");
        }
      } finally {
        lector.dispose();
      }
    } catch (IOException error) {
      throw new IllegalArgumentException("No se pudo leer la imagen.");
    }
  }

  @Transactional(readOnly = true)
  public List<DestinoImagen> listarPorDestino(Long idDestino) {
    return imagenDAO.listarPorDestino(idDestino);
  }

  @Transactional(readOnly = true)
  public List<DestinoImagen> listarTodos() {
    return imagenDAO.listarTodos();
  }

  @Transactional
  public void eliminar(Long id) {
    if (!imagenDAO.existePorId(id)) {
      throw new IllegalArgumentException("La imagen no existe.");
    }

    imagenDAO.eliminarPorId(id);
  }

  @Transactional(readOnly = true)
  public DestinoImagen buscarPorId(Long id) {
    return imagenDAO.buscarPorId(id)
        .orElseThrow(() -> new IllegalArgumentException("La imagen no existe."));
  }
}
