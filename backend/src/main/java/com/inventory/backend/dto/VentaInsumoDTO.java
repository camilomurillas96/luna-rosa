package com.inventory.backend.dto;

import java.math.BigDecimal;

public record VentaInsumoDTO(
        Long id,
        Long insumoId,
        String insumoNombre,
        Integer cantidad,
        BigDecimal costoUnitario,
        BigDecimal subtotal
) {}
