package com.inventory.backend.dto;

import java.math.BigDecimal;

public record InsumoDTO(
        Long id,
        String nombre,
        String descripcion,
        Integer stock,
        BigDecimal costoUnitario,
        Boolean activo
) {}
