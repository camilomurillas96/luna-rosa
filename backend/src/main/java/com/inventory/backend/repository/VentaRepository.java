package com.inventory.backend.repository;

import com.inventory.backend.entity.Venta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public interface VentaRepository extends JpaRepository<Venta, Long> {

    @Query("SELECT COALESCE(SUM(v.total), 0) FROM Venta v WHERE v.activa = true")
    BigDecimal sumarIngresosVentas();

    @Query("SELECT COALESCE(SUM(d.cantidad), 0) FROM DetalleVenta d JOIN d.venta v WHERE v.activa = true")
    Integer sumarCantidadProductosVendidos();

    @Query("SELECT COALESCE(SUM(d.cantidad * d.producto.precioCosto), 0) FROM DetalleVenta d JOIN d.venta v WHERE v.activa = true")
    BigDecimal sumarCostoProductosVendidos();

    @Query("SELECT COALESCE(SUM(v.total), 0) FROM Venta v WHERE v.activa = true AND v.fecha >= :inicio AND v.fecha < :finExclusivo")
    BigDecimal sumarIngresosVentasPorFecha(@Param("inicio") LocalDateTime inicio, @Param("finExclusivo") LocalDateTime finExclusivo);

    @Query("SELECT COALESCE(SUM(d.cantidad), 0) FROM DetalleVenta d JOIN d.venta v WHERE v.activa = true AND v.fecha >= :inicio AND v.fecha < :finExclusivo")
    Integer sumarCantidadProductosVendidosPorFecha(@Param("inicio") LocalDateTime inicio, @Param("finExclusivo") LocalDateTime finExclusivo);

    @Query("SELECT COALESCE(SUM(d.cantidad * d.producto.precioCosto), 0) FROM DetalleVenta d JOIN d.venta v WHERE v.activa = true AND v.fecha >= :inicio AND v.fecha < :finExclusivo")
    BigDecimal sumarCostoProductosVendidosPorFecha(@Param("inicio") LocalDateTime inicio, @Param("finExclusivo") LocalDateTime finExclusivo);

    @Query("SELECT COALESCE(SUM(v.costoInsumos), 0) FROM Venta v WHERE v.activa = true")
    BigDecimal sumarCostoInsumosVentas();

    @Query("SELECT COALESCE(SUM(v.costoInsumos), 0) FROM Venta v WHERE v.activa = true AND v.fecha >= :inicio AND v.fecha < :finExclusivo")
    BigDecimal sumarCostoInsumosVentasPorFecha(@Param("inicio") LocalDateTime inicio, @Param("finExclusivo") LocalDateTime finExclusivo);
}
