package com.inventory.backend.dto;

import java.math.BigDecimal;

public record ReponerInsumoRequest(
        Integer cantidad,
        BigDecimal costoTotal
) {}
