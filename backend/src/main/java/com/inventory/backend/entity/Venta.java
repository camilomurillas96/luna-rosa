package com.inventory.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "venta")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Venta {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime fecha = LocalDateTime.now();

    @Column(nullable = false)
    private BigDecimal total;

    @Column(nullable = false)
    private BigDecimal descuento = BigDecimal.ZERO;

    @Column(name = "costo_insumos", nullable = false, precision = 10, scale = 2)
    private BigDecimal costoInsumos = BigDecimal.ZERO;

    @Column(name = "cliente_nombre")
    private String clienteNombre;
    
    @Column(name = "cliente_telefono")
    private String clienteTelefono;

    @Column(name = "metodo_pago", nullable = false)
    private String metodoPago;

    private Boolean activa = true;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id")
    private Usuario usuario;

    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DetalleVenta> detalles = new ArrayList<>();

    @OneToMany(mappedBy = "venta", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VentaInsumo> insumos = new ArrayList<>();

    public void addDetalle(DetalleVenta detalle) {
        detalles.add(detalle);
        detalle.setVenta(this);
    }

    public void addInsumo(VentaInsumo ventaInsumo) {
        insumos.add(ventaInsumo);
        ventaInsumo.setVenta(this);
    }
}
