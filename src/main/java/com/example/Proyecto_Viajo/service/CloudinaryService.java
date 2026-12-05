
package com.example.Proyecto_Viajo.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.Map;

@Service
public class CloudinaryService {

  private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
  private final Cloudinary cloudinary;
  private final boolean configurado;

  public CloudinaryService(Cloudinary cloudinary,
      @Value("${cloudinary.cloud-name}") String nombre,
      @Value("${cloudinary.api-key}") String llave,
      @Value("${cloudinary.api-secret}") String secreto) {
    this.cloudinary = cloudinary;
    this.configurado = !nombre.isBlank() && !llave.isBlank() && !secreto.isBlank();
  }

  public String subirImagen(MultipartFile archivo) {
    if (!configurado) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "El almacenamiento de imágenes no está configurado.");
    }
    try {

      Map<?, ?> resultado = cloudinary.uploader().upload(
          archivo.getBytes(),
          ObjectUtils.asMap(
              "folder", "viajo/destinos",
              "resource_type", "image"));

      if (resultado.get("secure_url") instanceof String url) return url;
      throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "El almacenamiento no devolvió una imagen.");

    } catch (IOException e) {
      log.atError().addKeyValue("tipo_error", e.getClass().getSimpleName()).log("Falló la carga de imagen");
      throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se pudo almacenar la imagen.");
    }
  }
}
