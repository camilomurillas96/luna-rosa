import { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../services/api';
import { generarComprobantePDF } from '../utils/generarPDF';
import Pagination from '../components/Pagination';

export default function PuntoVenta() {
  const [productos, setProductos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroStock, setFiltroStock] = useState('disponibles'); // 'disponibles' | 'agotados' | 'todos'
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const [carrito, setCarrito] = useState([]);
  const [cliente, setCliente] = useState({ nombre: '', telefono: '' });
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [descuento, setDescuento] = useState(0);

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      const data = await apiFetch('/productos');
      setProductos(data);
    } catch (error) {
      console.error('Error al cargar productos', error);
    }
  };

  const categoriasDisponibles = useMemo(() => {
    const nombres = new Set(
      productos
        .map((p) => p.categoriaNombre)
        .filter(Boolean)
    );
    return Array.from(nombres).sort((a, b) => a.localeCompare(b));
  }, [productos]);

  const conteosStock = useMemo(() => {
    let disponibles = 0;
    let agotados = 0;
    for (const p of productos) {
      if ((p.stock || 0) > 0) disponibles += 1;
      else agotados += 1;
    }
    return { disponibles, agotados, todos: productos.length };
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    return productos
      .filter((p) => {
        const tieneStock = (p.stock || 0) > 0;
        if (filtroStock === 'disponibles' && !tieneStock) return false;
        if (filtroStock === 'agotados' && tieneStock) return false;

        if (filtroCategoria && p.categoriaNombre !== filtroCategoria) return false;

        if (!term) return true;
        return (
          p.nombre.toLowerCase().includes(term) ||
          (p.categoriaNombre && p.categoriaNombre.toLowerCase().includes(term)) ||
          (p.marcaNombre && p.marcaNombre.toLowerCase().includes(term))
        );
      })
      .sort((a, b) => {
        // En vista "todos", mostramos primero los que tienen stock
        const aStock = (a.stock || 0) > 0 ? 0 : 1;
        const bStock = (b.stock || 0) > 0 ? 0 : 1;
        if (aStock !== bStock) return aStock - bStock;
        return a.nombre.localeCompare(b.nombre);
      });
  }, [productos, searchTerm, filtroStock, filtroCategoria]);

  const totalPaginas = Math.max(1, Math.ceil(productosFiltrados.length / itemsPerPage));
  const paginaSegura = Math.min(currentPage, totalPaginas);
  const indexOfLastItem = paginaSegura * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const productosPaginados = productosFiltrados.slice(indexOfFirstItem, indexOfLastItem);

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleStockFilterChange = (modo) => {
    setFiltroStock(modo);
    setCurrentPage(1);
  };

  const handleCategoriaChange = (cat) => {
    setFiltroCategoria(cat);
    setCurrentPage(1);
  };

  const agregarAlCarrito = (producto) => {
    const itemExistente = carrito.find((item) => item.productoId === producto.id);
    if (itemExistente) {
      if (itemExistente.cantidad + 1 > producto.stock) {
        alert('No hay suficiente stock de este producto.');
        return;
      }
      setCarrito(carrito.map((item) =>
        item.productoId === producto.id
          ? { ...item, cantidad: item.cantidad + 1, subtotal: (item.cantidad + 1) * item.precioUnitario }
          : item
      ));
    } else {
      if (producto.stock < 1) {
        alert('Producto sin stock.');
        return;
      }
      setCarrito([...carrito, {
        productoId: producto.id,
        productoNombre: producto.nombre,
        cantidad: 1,
        precioUnitario: producto.precioVenta,
        subtotal: producto.precioVenta
      }]);
    }
  };

  const actualizarCantidad = (productoId, nuevaCantidad) => {
    if (nuevaCantidad < 1) return;
    const producto = productos.find((p) => p.id === productoId);
    if (producto && nuevaCantidad > producto.stock) {
      alert('La cantidad supera el stock disponible.');
      return;
    }
    setCarrito(carrito.map((item) =>
      item.productoId === productoId
        ? { ...item, cantidad: nuevaCantidad, subtotal: nuevaCantidad * item.precioUnitario }
        : item
    ));
  };

  const eliminarDelCarrito = (productoId) => {
    setCarrito(carrito.filter((item) => item.productoId !== productoId));
  };

  const subtotalCarrito = carrito.reduce((sum, item) => sum + item.subtotal, 0);
  const totalUnidadesCarrito = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  const calcularTotal = () => {
    return Math.max(0, subtotalCarrito - (Number(descuento) || 0));
  };

  const generarPDF = async () => {
    if (carrito.length === 0) {
      alert('El carrito está vacío.');
      return;
    }
    await generarComprobantePDF(carrito, cliente, metodoPago, calcularTotal(), Number(descuento) || 0, true);
  };

  const confirmarVenta = async () => {
    if (carrito.length === 0) {
      alert('Agrega productos al carrito primero.');
      return;
    }

    const ventaData = {
      total: calcularTotal(),
      descuento: Number(descuento) || 0,
      clienteNombre: cliente.nombre,
      clienteTelefono: cliente.telefono,
      metodoPago: metodoPago,
      detalles: carrito
    };

    try {
      await apiFetch('/ventas', {
        method: 'POST',
        body: JSON.stringify(ventaData)
      });
      alert('Venta registrada con éxito');
      setCarrito([]);
      setCliente({ nombre: '', telefono: '' });
      setDescuento(0);
      cargarProductos();
    } catch {
      alert('Error al procesar la venta');
    }
  };

  const irAlCarrito = () => {
    const el = document.getElementById('pos-nueva-venta');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="page-container">
      <div className="pos-layout">
        {/* Columna Izquierda: Productos */}
        <div className="pos-productos">
          <div className="pos-section-header">
            <h2>🛍️ Productos</h2>
            <span className="pos-count-pill">
              Mostrando {productosFiltrados.length} de {productos.length}
            </span>
          </div>

          {/* Buscador y Categoría */}
          <div className="pos-search-row">
            <input
              type="text"
              placeholder="Buscar producto por nombre, marca o categoría..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pos-search-input"
            />
            <select
              value={filtroCategoria}
              onChange={(e) => handleCategoriaChange(e.target.value)}
              className="pos-category-select"
              aria-label="Filtrar por categoría"
            >
              <option value="">Todas las categorías</option>
              {categoriasDisponibles.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Filtro rápido de Stock */}
          <div className="pos-stock-tabs">
            <button
              type="button"
              onClick={() => handleStockFilterChange('disponibles')}
              className={`pos-stock-tab ${filtroStock === 'disponibles' ? 'active' : ''}`}
            >
              ✅ Con stock ({conteosStock.disponibles})
            </button>
            <button
              type="button"
              onClick={() => handleStockFilterChange('agotados')}
              className={`pos-stock-tab ${filtroStock === 'agotados' ? 'active-warning' : ''}`}
            >
              ⚠️ Agotados ({conteosStock.agotados})
            </button>
            <button
              type="button"
              onClick={() => handleStockFilterChange('todos')}
              className={`pos-stock-tab ${filtroStock === 'todos' ? 'active' : ''}`}
            >
              📦 Todos ({conteosStock.todos})
            </button>
          </div>

          {/* Grid de Productos Paginado */}
          <div className="pos-product-grid">
            {productosPaginados.map((prod) => {
              const enCarrito = carrito.find((item) => item.productoId === prod.id);
              const sinStock = (prod.stock || 0) < 1;

              return (
                <div
                  key={prod.id}
                  onClick={() => agregarAlCarrito(prod)}
                  className={`pos-product-card ${sinStock ? 'out-of-stock' : ''} ${enCarrito ? 'in-cart' : ''}`}
                >
                  <div className="pos-card-top">
                    <h4 className="pos-card-title">{prod.nombre}</h4>
                    {enCarrito && (
                      <span className="pos-in-cart-badge">
                        🛒 {enCarrito.cantidad}
                      </span>
                    )}
                  </div>
                  <p className="pos-card-meta">
                    {prod.marcaNombre || 'Sin marca'} · {prod.categoriaNombre || 'Sin categoría'}
                  </p>
                  <div className="pos-card-bottom">
                    <strong className="pos-card-price">
                      ${Number(prod.precioVenta || 0).toLocaleString('es-CO')}
                    </strong>
                    <span className={`pos-stock-badge ${sinStock ? 'empty' : 'ok'}`}>
                      {sinStock ? 'Agotado (0)' : `Stock: ${prod.stock}`}
                    </span>
                  </div>
                </div>
              );
            })}
            {productosFiltrados.length === 0 && (
              <p className="pos-empty-msg">No se encontraron productos con estos filtros.</p>
            )}
          </div>

          <Pagination
            itemsPerPage={itemsPerPage}
            totalItems={productosFiltrados.length}
            paginate={setCurrentPage}
            currentPage={paginaSegura}
          />
        </div>

        {/* Columna Derecha: Carrito y Venta */}
        <div id="pos-nueva-venta" className="pos-carrito">
          <div className="pos-carrito-header">
            <h2>🛒 Nueva Venta</h2>
            {totalUnidadesCarrito > 0 && (
              <span className="pos-cart-count-pill">
                {totalUnidadesCarrito} {totalUnidadesCarrito === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>

          {/* Formulario Cliente */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.92rem' }}>
              Cliente (Opcional)
            </label>
            <input
              type="text"
              placeholder="Nombre completo"
              value={cliente.nombre}
              onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })}
              className="pos-field-input"
              style={{ marginBottom: '8px' }}
            />
            <input
              type="text"
              placeholder="Teléfono"
              value={cliente.telefono}
              onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })}
              className="pos-field-input"
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '0.92rem' }}>
              Método de Pago
            </label>
            <select
              value={metodoPago}
              onChange={(e) => setMetodoPago(e.target.value)}
              className="pos-field-input"
            >
              <option value="Efectivo">Efectivo</option>
              <option value="Transferencia">Transferencia</option>
            </select>
          </div>

          {/* Lista del carrito */}
          <div className="pos-cart-list">
            {carrito.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#888', padding: '15px 0' }}>
                El carrito está vacío. Toca un producto para agregarlo.
              </p>
            ) : (
              carrito.map((item) => (
                <div key={item.productoId} className="pos-cart-item">
                  <div className="pos-cart-item-info">
                    <strong>{item.productoNombre}</strong>
                    <div style={{ fontSize: '0.85em', color: '#666' }}>
                      ${Number(item.precioUnitario || 0).toLocaleString('es-CO')} c/u
                    </div>
                  </div>
                  <div className="pos-cart-item-controls">
                    <div className="pos-qty-box">
                      <button
                        type="button"
                        onClick={() => actualizarCantidad(item.productoId, item.cantidad - 1)}
                        className="pos-qty-btn"
                        aria-label="Disminuir cantidad"
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.cantidad}
                        onChange={(e) => actualizarCantidad(item.productoId, parseInt(e.target.value, 10) || 1)}
                        className="pos-qty-input"
                      />
                      <button
                        type="button"
                        onClick={() => actualizarCantidad(item.productoId, item.cantidad + 1)}
                        className="pos-qty-btn"
                        aria-label="Aumentar cantidad"
                      >
                        +
                      </button>
                    </div>
                    <strong className="pos-cart-item-subtotal">
                      ${Number(item.subtotal || 0).toLocaleString('es-CO')}
                    </strong>
                    <button
                      type="button"
                      onClick={() => eliminarDelCarrito(item.productoId)}
                      className="pos-remove-btn"
                      aria-label="Eliminar producto"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ borderTop: '2px dashed #f0c4d2', paddingTop: '14px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '15px', marginBottom: '10px' }}>
              <span>Subtotal:</span>
              <span>${subtotalCarrito.toLocaleString('es-CO')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '15px', marginBottom: '10px', color: '#e84393' }}>
              <span style={{ fontWeight: 'bold' }}>Bono / Descuento ($):</span>
              <input
                type="number"
                min="0"
                value={descuento}
                onChange={(e) => setDescuento(e.target.value)}
                style={{ width: '110px', padding: '6px 8px', borderRadius: '6px', border: '1px solid #ff85a2', textAlign: 'right' }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', fontWeight: 'bold', color: '#2d3436' }}>
              <span>Total a Pagar:</span>
              <span style={{ color: '#e84393' }}>${calcularTotal().toLocaleString('es-CO')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              type="button"
              onClick={generarPDF}
              style={{ backgroundColor: '#fff', color: '#e84393', border: '2px solid #ff85a2', padding: '11px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}
            >
              📄 Generar Comprobante PDF
            </button>
            <button
              type="button"
              onClick={confirmarVenta}
              style={{ backgroundColor: '#ff69b4', color: '#fff', border: 'none', padding: '14px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '17px', boxShadow: '0 4px 12px rgba(255, 105, 180, 0.3)' }}
            >
              ✅ Finalizar Venta
            </button>
          </div>
        </div>
      </div>

      {/* Botón flotante para ir rápido al carrito en celular/tablet */}
      {totalUnidadesCarrito > 0 && (
        <button type="button" onClick={irAlCarrito} className="pos-floating-cart">
          <span>🛒 Ver Venta ({totalUnidadesCarrito})</span>
          <strong>${calcularTotal().toLocaleString('es-CO')} ↓</strong>
        </button>
      )}
    </div>
  );
}
