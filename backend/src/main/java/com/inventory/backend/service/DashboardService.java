package com.inventory.backend.service;

import com.inventory.backend.dto.DashboardDTO;
import com.inventory.backend.repository.ProductoRepository;
import com.inventory.backend.repository.VentaRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
public class DashboardService {
    private final ProductoRepository productoRepository;
    private final VentaRepository ventaRepository;

    public DashboardService(ProductoRepository productoRepository, VentaRepository ventaRepository) {
        this.productoRepository = productoRepository;
        this.ventaRepository = ventaRepository;
    }

    public DashboardDTO obtenerResumen() {
        return obtenerResumen(null, null);
    }

    public DashboardDTO obtenerResumen(LocalDate fechaInicio, LocalDate fechaFin) {
        Integer stockActual = productoRepository.sumarStockTotal();
        BigDecimal inversionStock = productoRepository.sumarInversionStock();

        Integer productosVendidos;
        BigDecimal ingresosVentas;
        BigDecimal inversionVendidos;
        BigDecimal costoInsumos;

        if (fechaInicio == null && fechaFin == null) {
            productosVendidos = ventaRepository.sumarCantidadProductosVendidos();
            ingresosVentas = ventaRepository.sumarIngresosVentas();
            inversionVendidos = ventaRepository.sumarCostoProductosVendidos();
            costoInsumos = ventaRepository.sumarCostoInsumosVentas();
        } else {
            if (fechaInicio != null && fechaFin != null && fechaInicio.isAfter(fechaFin)) {
                throw new IllegalArgumentException("La fecha de inicio no puede ser posterior a la fecha fin");
            }
            LocalDateTime inicio = (fechaInicio != null)
                    ? fechaInicio.atStartOfDay()
                    : LocalDateTime.of(1970, 1, 1, 0, 0);
            LocalDateTime finExclusivo = (fechaFin != null)
                    ? fechaFin.plusDays(1).atStartOfDay()
                    : LocalDateTime.of(2999, 12, 31, 0, 0);

            productosVendidos = ventaRepository.sumarCantidadProductosVendidosPorFecha(inicio, finExclusivo);
            ingresosVentas = ventaRepository.sumarIngresosVentasPorFecha(inicio, finExclusivo);
            inversionVendidos = ventaRepository.sumarCostoProductosVendidosPorFecha(inicio, finExclusivo);
            costoInsumos = ventaRepository.sumarCostoInsumosVentasPorFecha(inicio, finExclusivo);
        }

        BigDecimal inversionTotal = inversionStock.add(inversionVendidos);
        BigDecimal ganancias = ingresosVentas.subtract(inversionVendidos).subtract(costoInsumos);

        return new DashboardDTO(
                productosVendidos,
                stockActual,
                inversionStock,
                inversionVendidos,
                inversionTotal,
                ingresosVentas,
                costoInsumos,
                ganancias
        );
    }
}