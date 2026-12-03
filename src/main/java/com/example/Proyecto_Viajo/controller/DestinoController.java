
package com.example.Proyecto_Viajo.controller;

import com.example.Proyecto_Viajo.model.Destino;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/destinos")
@CrossOrigin(origins = "*")
public class DestinoController {

    private final List<Destino> destinos = new ArrayList<>();
    private final AtomicLong contador = new AtomicLong(0);
public DestinoController() {
    destinos.add(new Destino(
        contador.incrementAndGet(),
        "Machu Picchu",
        "Cusco, Perú",
        "Cultural",
        "Antigua ciudadela inca, considerada una de las maravillas del mundo.",
        "https://images.unsplash.com/photo-1526392060635-9d6019884377?w=900"
    ));

    destinos.add(new Destino(
        contador.incrementAndGet(),
        "Lago Titicaca",
        "Puno, Perú",
        "Naturaleza",
        "Lago navegable ubicado en los Andes, conocido por sus islas flotantes.",
        "https://images.unsplash.com/photo-1544144554-41d909fadcf3?w=900"
    ));

    destinos.add(new Destino(
        contador.incrementAndGet(),
        "Paracas",
        "Ica, Perú",
        "Aventura",
        "Destino turístico conocido por su reserva natural y sus paisajes costeros.",
        "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900"
    ));
}
   
    @GetMapping
    public List<Destino> listarDestinos() {
        return destinos;
    }

    @GetMapping("/{id}")
    public ResponseEntity<Destino> obtenerDestino(@PathVariable Long id) {
        return destinos.stream()
                .filter(d -> d.getId().equals(id))
                .findFirst()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

   
    @PostMapping
    public Destino registrarDestino(@RequestBody Destino destino) {
        destino.setId(contador.incrementAndGet());
        destinos.add(destino);
        return destino;
    }

    @PutMapping("/{id}")
    public ResponseEntity<Destino> actualizarDestino(
            @PathVariable Long id,
            @RequestBody Destino nuevoDestino) {

        for (int i = 0; i < destinos.size(); i++) {
            if (destinos.get(i).getId().equals(id)) {
                nuevoDestino.setId(id);
                destinos.set(i, nuevoDestino);
                return ResponseEntity.ok(nuevoDestino);
            }
        }

        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarDestino(@PathVariable Long id) {
        boolean eliminado = destinos.removeIf(d -> d.getId().equals(id));

        if (eliminado) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
