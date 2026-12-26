import { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../services/api';
import { obtenerInsumos } from '../services/insumoService';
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

  // Insumos internos (no aparecen en factura ni cotización)
  const [insumosDisponibles, setInsumosDisponibles] = useState([]);
  const [insumosVenta, setInsumosVenta] = useState([]);
  const [insumoSeleccionadoId, setInsumoSeleccionadoId] = useState('');
  const [insumoCantidad, setInsumoCantidad] = useState(1);

  useEffect(() => {
    cargarProductos();
    cargarInsumos();
  }, []);

  const cargarInsumos = async () => {
    try {
      const data = await obtenerInsumos();
      setInsumosDisponibles(data || []);
    } catch (error) {
      console.error('Error al cargar insumos', error);
    }
  };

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
        precioCosto: Number(producto.precioCosto) || 0,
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

  const agregarInsumoAVenta = () => {
    if (!insumoSeleccionadoId) return;
    const insumo = insumosDisponibles.find((i) => String(i.id) === String(insumoSeleccionadoId));
    if (!insumo) return;

    const cant = parseInt(insumoCantidad, 10) || 1;
    if (cant < 1) return;

    const existente = insumosVenta.find((item) => item.insumoId === insumo.id);
    const nuevaCantidad = existente ? existente.cantidad + cant : cant;

    if (nuevaCantidad > (insumo.stock || 0)) {
      alert(`No hay suficiente stock del insumo "${insumo.nombre}" (disponible: ${insumo.stock || 0}).`);
      return;
    }

    const costoUnit = Number(insumo.costoUnitario) || 0;
    if (existente) {
      setInsumosVenta(
        insumosVenta.map((item) =>
          item.insumoId === insumo.id
            ? { ...item, cantidad: nuevaCantidad, subtotal: Number((nuevaCantidad * costoUnit).toFixed(2)) }
            : item
        )
      );
    } else {
      setInsumosVenta([
        ...insumosVenta,
        {
          insumoId: insumo.id,
          insumoNombre: insumo.nombre,
          cantidad: nuevaCantidad,
          costoUnitario: costoUnit,
          subtotal: Number((nuevaCantidad * costoUnit).toFixed(2)),
        },
      ]);
    }
    setInsumoSeleccionadoId('');
    setInsumoCantidad(1);
  };

  const eliminarInsumoDeVenta = (insumoId) => {
    setInsumosVenta(insumosVenta.filter((item) => item.insumoId !== insumoId));
  };

  const costoTotalInsumos = insumosVenta.reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0);

  const subtotalCarrito = carrito.reduce((sum, item) => sum + item.subtotal, 0);
  const costoTotalProductos = carrito.reduce(
    (sum, item) => sum + (Number(item.precioCosto) || 0) * item.cantidad,
    0
  );
  const totalUnidadesCarrito = carrito.reduce((sum, item) => sum + item.cantidad, 0);

  const calcularTotal = () => {
    return Math.max(0, subtotalCarrito - (Number(descuento) || 0));
  };

  const gananciaEstimada = calcularTotal() - costoTotalProductos - costoTotalInsumos;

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
      detalles: carrito.map(({ productoId, productoNombre, cantidad, precioUnitario, subtotal }) => ({
        productoId,
        productoNombre,
        cantidad,
        precioUnitario,
        subtotal
      })),
      insumos: insumosVenta
    };

    try {
      await apiFetch('/ventas', {
        method: 'POST',
        body: JSON.stringify(ventaData)
      });
      alert('Venta registrada con éxito');
      setCarrito([]);
      setInsumosVenta([]);
      setCliente({ nombre: '', telefono: '' });
      setDescuento(0);
      cargarProductos();
      cargarInsumos();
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
                    <div>
                      <strong className="pos-card-price" style={{ display: 'block' }}>
                        ${Number(prod.precioVenta || 0).toLocaleString('es-CO')}
                      </strong>
                      <span style={{ fontSize: '0.75rem', color: '#8395a7' }}>
                        Costo: ${Number(prod.precioCosto || 0).toLocaleString('es-CO')}
                      </span>
                    </div>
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
                    <div style={{ fontSize: '0.83em', color: '#666' }}>
                      Venta: ${Number(item.precioUnitario || 0).toLocaleString('es-CO')} c/u{' '}
                      <span style={{ color: '#8395a7' }}>
                        · Costo: ${Number(item.precioCosto || 0).toLocaleString('es-CO')}
                      </span>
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

          {/* Insumos internos (empaque / detalles) */}
          <div
            style={{
              backgroundColor: '#fff9fb',
              border: '1px dashed #ff9eb5',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <strong style={{ fontSize: '0.9rem', color: '#d63074' }}>
                🎁 Insumos usados (Uso interno)
              </strong>
              <span style={{ fontSize: '0.78rem', color: '#888' }}>No sale en factura</span>
            </div>

            {insumosDisponibles.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#888' }}>
                Aún no tienes insumos creados. Créalos en el menú <strong>Insumos</strong>.
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: '6px', marginBottom: '8px' }}>
                  <select
                    value={insumoSeleccionadoId}
                    onChange={(e) => setInsumoSeleccionadoId(e.target.value)}
                    className="pos-field-input"
                    style={{ flex: 1, padding: '6px 8px', fontSize: '0.85rem' }}
                  >
                    <option value="">Seleccionar insumo...</option>
                    {insumosDisponibles
                      .filter((i) => (i.stock || 0) > 0)
                      .map((ins) => (
                        <option key={ins.id} value={ins.id}>
                          {ins.nombre} (${Number(ins.costoUnitario || 0).toLocaleString('es-CO')} · Stock: {ins.stock})
                        </option>
                      ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={insumoCantidad}
                    onChange={(e) => setInsumoCantidad(e.target.value)}
                    style={{ width: '58px', padding: '6px', borderRadius: '6px', border: '1px solid #ddd', textAlign: 'center' }}
                    aria-label="Cantidad de insumo"
                  />
                  <button
                    type="button"
                    onClick={agregarInsumoAVenta}
                    style={{
                      backgroundColor: '#ff9eb5',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '6px 10px',
                      cursor: 'pointer',
                      fontWeight: 'bold',
                      fontSize: '0.85rem',
                    }}
                  >
                    +
                  </button>
                </div>

                {insumosVenta.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    {insumosVenta.map((item) => (
                      <div
                        key={item.insumoId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '0.84rem',
                          backgroundColor: '#fff',
                          padding: '5px 8px',
                          borderRadius: '6px',
                          border: '1px solid #ffe4ec',
                        }}
                      >
                        <span>
                          {item.cantidad}x <strong>{item.insumoNombre}</strong>
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: '#d63074', fontWeight: '600' }}>
                            -${Number(item.subtotal || 0).toLocaleString('es-CO')}
                          </span>
                          <button
                            type="button"
                            onClick={() => eliminarInsumoDeVenta(item.insumoId)}
                            title="Quitar insumo"
                            style={{
                              backgroundColor: '#ffe0e0',
                              color: '#d63031',
                              border: '1px solid #ffb8b8',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              padding: '2px 7px',
                              fontSize: '0.82rem',
                              fontWeight: 'bold',
                              lineHeight: 1.2,
                            }}
                            aria-label="Quitar insumo"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.82rem',
                        color: '#636e72',
                        marginTop: '4px',
                        paddingTop: '4px',
                        borderTop: '1px solid #ffe4ec',
                      }}
                    >
                      <span>Descuento interno de ganancia:</span>
                      <strong style={{ color: '#d63074' }}>-${costoTotalInsumos.toLocaleString('es-CO')}</strong>
                    </div>
                  </div>
                )}
              </>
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

            {carrito.length > 0 && (
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: gananciaEstimada < 0 ? '#fff0f0' : '#f3fffb',
                  border: `1px solid ${gananciaEstimada < 0 ? '#ff7675' : '#b8f2e0'}`,
                  fontSize: '0.84rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#636e72' }}>
                  <span>Costo productos (compra):</span>
                  <strong>${costoTotalProductos.toLocaleString('es-CO')}</strong>
                </div>
                {costoTotalInsumos > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', color: '#636e72' }}>
                    <span>Costo insumos:</span>
                    <strong>${costoTotalInsumos.toLocaleString('es-CO')}</strong>
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: '5px',
                    borderTop: '1px dashed #dfe6e9',
                    fontWeight: 'bold',
                    color: gananciaEstimada < 0 ? '#d63031' : '#00876c',
                  }}
                >
                  <span>Ganancia estimada:</span>
                  <span>${gananciaEstimada.toLocaleString('es-CO')}</span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#8395a7', marginTop: '4px', textAlign: 'right' }}>
                  Solo visible aquí (no sale en PDF)
                </div>
              </div>
            )}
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
