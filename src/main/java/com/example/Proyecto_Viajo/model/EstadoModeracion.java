package com.example.Proyecto_Viajo.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.List;

@Entity
@Table(name = "estado_moderacion")
@Getter
@Setter
@NoArgsConstructor
public class EstadoModeracion {

  public static final String PENDIENTE = "PENDIENTE";
  public static final List<String> ESTADOS_PUBLICOS = List.of(PENDIENTE, "APROBADO");

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id_estado")
  private Integer idEstado;

  @Column(name = "nombre_estado", nullable = false, unique = true, length = 20)
  private String nombreEstado;

  @Column(name = "descripcion", length = 150)
  private String descripcion;
}
