package com.inventory.backend.service;

import com.inventory.backend.dto.DetalleVentaDTO;
import com.inventory.backend.dto.VentaDTO;
import com.inventory.backend.dto.VentaInsumoDTO;
import com.inventory.backend.entity.DetalleVenta;
import com.inventory.backend.entity.Insumo;
import com.inventory.backend.entity.Producto;
import com.inventory.backend.entity.Usuario;
import com.inventory.backend.entity.Venta;
import com.inventory.backend.entity.VentaInsumo;
import com.inventory.backend.exception.ResourceNotFoundException;
import com.inventory.backend.repository.InsumoRepository;
import com.inventory.backend.repository.ProductoRepository;
import com.inventory.backend.repository.UsuarioRepository;
import com.inventory.backend.repository.VentaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class VentaService {

    private final VentaRepository ventaRepository;
    private final ProductoRepository productoRepository;
    private final InsumoRepository insumoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProductoService productoService;

    public VentaService(VentaRepository ventaRepository, ProductoRepository productoRepository,
                        InsumoRepository insumoRepository, UsuarioRepository usuarioRepository,
                        ProductoService productoService) {
        this.ventaRepository = ventaRepository;
        this.productoRepository = productoRepository;
        this.insumoRepository = insumoRepository;
        this.usuarioRepository = usuarioRepository;
        this.productoService = productoService;
    }

    @Transactional
    public VentaDTO registrarVenta(VentaDTO dto, String username) {
        Venta venta = new Venta();
        venta.setFecha(LocalDateTime.now());
        venta.setTotal(dto.total());
        venta.setDescuento(dto.descuento() != null ? dto.descuento() : BigDecimal.ZERO);
        venta.setClienteNombre(dto.clienteNombre());
        venta.setClienteTelefono(dto.clienteTelefono());
        venta.setMetodoPago(dto.metodoPago());
        
        if (username != null) {
            Usuario usuario = usuarioRepository.findByUsername(username).orElse(null);
            venta.setUsuario(usuario);
        }

        for (DetalleVentaDTO detDTO : dto.detalles()) {
            Producto producto = productoRepository.findById(detDTO.productoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado: " + detDTO.productoId()));

            // Descontar stock y registrar movimiento
            productoService.registrarMovimiento(producto.getId(), "SALIDA", detDTO.cantidad(), "Venta de productos", username);

            DetalleVenta detalle = new DetalleVenta();
            detalle.setProducto(producto);
            detalle.setCantidad(detDTO.cantidad());
            detalle.setPrecioUnitario(detDTO.precioUnitario());
            detalle.setSubtotal(detDTO.subtotal());

            venta.addDetalle(detalle);
        }

        BigDecimal totalCostoInsumos = BigDecimal.ZERO;
        if (dto.insumos() != null && !dto.insumos().isEmpty()) {
            for (VentaInsumoDTO viDTO : dto.insumos()) {
                if (viDTO.cantidad() == null || viDTO.cantidad() <= 0) {
                    continue;
                }
                Insumo insumo = insumoRepository.findById(viDTO.insumoId())
                        .orElseThrow(() -> new ResourceNotFoundException("Insumo no encontrado: " + viDTO.insumoId()));

                int stockActual = insumo.getStock() != null ? insumo.getStock() : 0;
                if (stockActual < viDTO.cantidad()) {
                    throw new IllegalArgumentException("Stock insuficiente para el insumo: " + insumo.getNombre());
                }

                insumo.setStock(stockActual - viDTO.cantidad());
                insumoRepository.save(insumo);

                BigDecimal costoUnitario = insumo.getCostoUnitario() != null ? insumo.getCostoUnitario() : BigDecimal.ZERO;
                BigDecimal subtotal = costoUnitario.multiply(BigDecimal.valueOf(viDTO.cantidad()));
                totalCostoInsumos = totalCostoInsumos.add(subtotal);

                VentaInsumo ventaInsumo = new VentaInsumo();
                ventaInsumo.setInsumo(insumo);
                ventaInsumo.setCantidad(viDTO.cantidad());
                ventaInsumo.setCostoUnitario(costoUnitario);
                ventaInsumo.setSubtotal(subtotal);

                venta.addInsumo(ventaInsumo);
            }
        }
        venta.setCostoInsumos(totalCostoInsumos);

        Venta savedVenta = ventaRepository.save(venta);
        return mapToDTO(savedVenta);
    }

    @Transactional
    public VentaDTO anularVenta(Long id, String username) {
        Venta venta = ventaRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Venta no encontrada: " + id));

        if (!venta.getActiva()) {
            throw new RuntimeException("La venta ya está anulada");
        }

        venta.setActiva(false);

        for (DetalleVenta detalle : venta.getDetalles()) {
            // Devolver stock
            productoService.registrarMovimiento(
                    detalle.getProducto().getId(), 
                    "ENTRADA", 
                    detalle.getCantidad(), 
                    "Anulación de Venta #" + venta.getId(), 
                    username
            );
        }

        if (venta.getInsumos() != null) {
            for (VentaInsumo vi : venta.getInsumos()) {
                Insumo insumo = vi.getInsumo();
                int stockActual = insumo.getStock() != null ? insumo.getStock() : 0;
                insumo.setStock(stockActual + vi.getCantidad());
                insumoRepository.save(insumo);
            }
        }

        Venta savedVenta = ventaRepository.save(venta);
        return mapToDTO(savedVenta);
    }

    public List<VentaDTO> obtenerTodasLasVentas() {
        // Ordenamos por fecha descendente
        return ventaRepository.findAll().stream()
                .sorted((v1, v2) -> v2.getFecha().compareTo(v1.getFecha()))
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    private VentaDTO mapToDTO(Venta venta) {
        List<DetalleVentaDTO> detallesDTO = venta.getDetalles().stream().map(d -> new DetalleVentaDTO(
                d.getId(),
                d.getProducto().getId(),
                d.getProducto().getNombre(),
                d.getCantidad(),
                d.getPrecioUnitario(),
                d.getSubtotal()
        )).collect(Collectors.toList());

        List<VentaInsumoDTO> insumosDTO = venta.getInsumos() == null ? List.of() : venta.getInsumos().stream().map(vi -> new VentaInsumoDTO(
                vi.getId(),
                vi.getInsumo().getId(),
                vi.getInsumo().getNombre(),
                vi.getCantidad(),
                vi.getCostoUnitario(),
                vi.getSubtotal()
        )).collect(Collectors.toList());

        return new VentaDTO(
                venta.getId(),
                venta.getFecha(),
                venta.getTotal(),
                venta.getDescuento(),
                venta.getCostoInsumos() != null ? venta.getCostoInsumos() : BigDecimal.ZERO,
                venta.getClienteNombre(),
                venta.getClienteTelefono(),
                venta.getMetodoPago(),
                venta.getActiva(),
                venta.getUsuario() != null ? venta.getUsuario().getId() : null,
                venta.getUsuario() != null ? venta.getUsuario().getUsername() : null,
                detallesDTO,
                insumosDTO
        );
    }
}
