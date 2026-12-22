package com.inventory.backend.controller;

import com.inventory.backend.dto.InsumoDTO;
import com.inventory.backend.dto.ReponerInsumoRequest;
import com.inventory.backend.service.InsumoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/insumos")
public class InsumoController {

    private final InsumoService insumoService;

    public InsumoController(InsumoService insumoService) {
        this.insumoService = insumoService;
    }

    @GetMapping
    public ResponseEntity<List<InsumoDTO>> listarActivos() {
        return ResponseEntity.ok(insumoService.listarActivos());
    }

    @GetMapping("/inactivos")
    public ResponseEntity<List<InsumoDTO>> listarInactivos() {
        return ResponseEntity.ok(insumoService.listarInactivos());
    }

    @PostMapping
    public ResponseEntity<InsumoDTO> crear(@RequestBody InsumoDTO dto) {
        return new ResponseEntity<>(insumoService.crear(dto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<InsumoDTO> actualizar(@PathVariable Long id, @RequestBody InsumoDTO dto) {
        return ResponseEntity.ok(insumoService.actualizar(id, dto));
    }

    @PostMapping("/{id}/reponer")
    public ResponseEntity<InsumoDTO> reponer(@PathVariable Long id, @RequestBody ReponerInsumoRequest request) {
        return ResponseEntity.ok(insumoService.reponer(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        insumoService.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/recuperar")
    public ResponseEntity<InsumoDTO> recuperar(@PathVariable Long id) {
        return ResponseEntity.ok(insumoService.recuperar(id));
    }
}
