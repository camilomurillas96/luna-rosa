import { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../services/api';
import logoUrl from '../assets/luna-rosa-.jpeg';

export default function Catalogo() {
  const [productos, setProductos] = useState([]);
  const [filter, setFilter] = useState('IN_STOCK'); // ALL | IN_STOCK
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [soloConFoto, setSoloConFoto] = useState(false);

  useEffect(() => {
    cargarProductos();
  }, []);

  const cargarProductos = async () => {
    try {
      const data = await apiFetch('/productos');
      setProductos(data || []);
    } catch (error) {
      console.error('No se pudieron cargar los productos', error);
    }
  };

  const categoriasDisponibles = useMemo(() => {
    const set = new Set(productos.map((p) => p.categoriaNombre).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [productos]);

  const productosFiltrados = useMemo(() => {
    return productos
      .filter((p) => {
        if (filter === 'IN_STOCK' && (p.stock || 0) <= 0) return false;
        if (categoriaFiltro && p.categoriaNombre !== categoriaFiltro) return false;
        if (soloConFoto && !p.imagenUrl) return false;
        return true;
      })
      .sort((a, b) => {
        // Primero productos con foto para que el catálogo luzca increíble
        const aImg = a.imagenUrl ? 0 : 1;
        const bImg = b.imagenUrl ? 0 : 1;
        if (aImg !== bImg) return aImg - bImg;
        return a.nombre.localeCompare(b.nombre);
      });
  }, [productos, filter, categoriaFiltro, soloConFoto]);

  const handlePrint = () => {
    window.print();
  };

  const formatearPrecio = (valor) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Number(valor) || 0);

  return (
    <div className="catalogo-container">
      {/* Barra de controles (solo visible en pantalla) */}
      <div className="catalogo-toolbar no-print">
        <div className="catalogo-toolbar-left">
          <h2 className="catalogo-toolbar-title">✨ Catálogo Boutique</h2>
          <span className="catalogo-count-badge">
            {productosFiltrados.length} {productosFiltrados.length === 1 ? 'producto' : 'productos'}
          </span>
        </div>

        <div className="catalogo-toolbar-controls">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="catalogo-select"
            aria-label="Filtrar disponibilidad"
          >
            <option value="IN_STOCK">Solo disponibles (Con stock)</option>
            <option value="ALL">Todos los productos</option>
          </select>

          <select
            value={categoriaFiltro}
            onChange={(e) => setCategoriaFiltro(e.target.value)}
            className="catalogo-select"
            aria-label="Filtrar por categoría"
          >
            <option value="">Todas las categorías</option>
            {categoriasDisponibles.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="catalogo-checkbox-label">
            <input
              type="checkbox"
              checked={soloConFoto}
              onChange={(e) => setSoloConFoto(e.target.checked)}
            />
            Solo con foto
          </label>

          <button type="button" className="catalogo-export-btn" onClick={handlePrint}>
            🖨️ Exportar Catálogo PDF
          </button>
        </div>
      </div>

      {/* Portada / Encabezado Boutique (visible en web y en PDF) */}
      <header className="catalogo-hero">
        <div className="catalogo-hero-logo-wrap">
          <img src={logoUrl} alt="Luna Rosa By DT" className="catalogo-hero-logo" />
        </div>
        <span className="catalogo-hero-kicker">✦ BY DT · BEAUTY &amp; ACCESSORIES ✦</span>
        <h1 className="catalogo-hero-title">Luna Rosa</h1>
        <p className="catalogo-hero-subtitle">
          {categoriaFiltro
            ? `Colección Exclusiva · ${categoriaFiltro}`
            : 'Catálogo Exclusivo de Maquillaje, Cuidado & Accesorios'}
        </p>
        <div className="catalogo-hero-divider">
          <span className="catalogo-hero-line" />
          <span className="catalogo-hero-star">✦</span>
          <span className="catalogo-hero-line" />
        </div>
      </header>

      {/* Grilla de Productos */}
      <div className="catalogo-grid">
        {productosFiltrados.map((prod) => (
          <article key={prod.id} className="catalogo-card">
            <div className="catalogo-media">
              {prod.categoriaNombre && (
                <span className="catalogo-cat-pill">{prod.categoriaNombre}</span>
              )}
              {prod.imagenUrl ? (
                <img src={prod.imagenUrl} alt={prod.nombre} className="catalogo-img" />
              ) : (
                <div className="catalogo-placeholder">
                  <img src={logoUrl} alt="" className="catalogo-placeholder-logo" />
                  <span>✨ Foto próximamente</span>
                </div>
              )}
            </div>

            <div className="catalogo-body">
              {prod.marcaNombre && (
                <span className="catalogo-brand">{prod.marcaNombre}</span>
              )}
              <h3 className="catalogo-name">{prod.nombre}</h3>
              {prod.descripcion && (
                <p className="catalogo-desc">{prod.descripcion}</p>
              )}
              <div className="catalogo-price-wrap">
                <span className="catalogo-price">{formatearPrecio(prod.precioVenta)}</span>
              </div>
            </div>
          </article>
        ))}
      </div>

      {productosFiltrados.length === 0 && (
        <div className="catalogo-empty">
          No hay productos que coincidan con estos filtros.
        </div>
      )}

      {/* Pie de catálogo */}
      <footer className="catalogo-footer">
        <span>✦ Luna Rosa By DT ✦</span>
        <p>Gracias por elegirnos para resaltar tu belleza 💖</p>
      </footer>
    </div>
  );
}
