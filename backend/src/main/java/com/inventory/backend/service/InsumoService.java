package com.inventory.backend.service;

import com.inventory.backend.dto.InsumoDTO;
import com.inventory.backend.dto.ReponerInsumoRequest;
import com.inventory.backend.entity.Insumo;
import com.inventory.backend.exception.ResourceNotFoundException;
import com.inventory.backend.repository.InsumoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class InsumoService {

    private final InsumoRepository insumoRepository;

    public InsumoService(InsumoRepository insumoRepository) {
        this.insumoRepository = insumoRepository;
    }

    public List<InsumoDTO> listarActivos() {
        return insumoRepository.findByActivoTrueOrderByNombreAsc().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public List<InsumoDTO> listarInactivos() {
        return insumoRepository.findByActivoFalseOrderByNombreAsc().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public InsumoDTO crear(InsumoDTO dto) {
        if (dto.nombre() == null || dto.nombre().isBlank()) {
            throw new IllegalArgumentException("El nombre del insumo es obligatorio");
        }
        Insumo insumo = new Insumo();
        insumo.setNombre(dto.nombre().trim());
        insumo.setDescripcion(dto.descripcion() != null ? dto.descripcion().trim() : null);
        insumo.setStock(dto.stock() != null && dto.stock() >= 0 ? dto.stock() : 0);
        insumo.setCostoUnitario(dto.costoUnitario() != null && dto.costoUnitario().compareTo(BigDecimal.ZERO) >= 0
                ? dto.costoUnitario().setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO);
        insumo.setActivo(true);
        return mapToDTO(insumoRepository.save(insumo));
    }

    @Transactional
    public InsumoDTO actualizar(Long id, InsumoDTO dto) {
        Insumo insumo = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo no encontrado: " + id));

        if (dto.nombre() != null && !dto.nombre().isBlank()) {
            insumo.setNombre(dto.nombre().trim());
        }
        insumo.setDescripcion(dto.descripcion() != null ? dto.descripcion().trim() : null);
        if (dto.stock() != null && dto.stock() >= 0) {
            insumo.setStock(dto.stock());
        }
        if (dto.costoUnitario() != null && dto.costoUnitario().compareTo(BigDecimal.ZERO) >= 0) {
            insumo.setCostoUnitario(dto.costoUnitario().setScale(2, RoundingMode.HALF_UP));
        }
        return mapToDTO(insumoRepository.save(insumo));
    }

    @Transactional
    public InsumoDTO reponer(Long id, ReponerInsumoRequest request) {
        if (request == null || request.cantidad() == null || request.cantidad() <= 0) {
            throw new IllegalArgumentException("La cantidad a reponer debe ser mayor a cero");
        }
        if (request.costoTotal() == null || request.costoTotal().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("El costo total no puede ser negativo");
        }

        Insumo insumo = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo no encontrado: " + id));

        BigDecimal nuevoCostoUnitario = request.costoTotal()
                .divide(BigDecimal.valueOf(request.cantidad()), 2, RoundingMode.HALF_UP);

        insumo.setStock((insumo.getStock() != null ? insumo.getStock() : 0) + request.cantidad());
        insumo.setCostoUnitario(nuevoCostoUnitario);

        return mapToDTO(insumoRepository.save(insumo));
    }

    @Transactional
    public void eliminar(Long id) {
        Insumo insumo = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo no encontrado: " + id));
        insumo.setActivo(false);
        insumoRepository.save(insumo);
    }

    @Transactional
    public InsumoDTO recuperar(Long id) {
        Insumo insumo = insumoRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Insumo no encontrado: " + id));
        insumo.setActivo(true);
        return mapToDTO(insumoRepository.save(insumo));
    }

    private InsumoDTO mapToDTO(Insumo insumo) {
        return new InsumoDTO(
                insumo.getId(),
                insumo.getNombre(),
                insumo.getDescripcion(),
                insumo.getStock(),
                insumo.getCostoUnitario(),
                insumo.getActivo()
        );
    }
}
