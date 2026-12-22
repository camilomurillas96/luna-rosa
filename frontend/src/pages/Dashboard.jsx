import { useState, useEffect, useCallback } from 'react';
import { obtenerResumenDashboard } from '../services/api';

const MESES = [
  { value: 1, label: 'Enero' },
  { value: 2, label: 'Febrero' },
  { value: 3, label: 'Marzo' },
  { value: 4, label: 'Abril' },
  { value: 5, label: 'Mayo' },
  { value: 6, label: 'Junio' },
  { value: 7, label: 'Julio' },
  { value: 8, label: 'Agosto' },
  { value: 9, label: 'Septiembre' },
  { value: 10, label: 'Octubre' },
  { value: 11, label: 'Noviembre' },
  { value: 12, label: 'Diciembre' },
];

const pad2 = (n) => String(n).padStart(2, '0');

const obtenerFechaLocalISO = (date = new Date()) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const obtenerRangoMes = (anio, mes) => {
  const ultimoDia = new Date(anio, mes, 0).getDate();
  return {
    inicio: `${anio}-${pad2(mes)}-01`,
    fin: `${anio}-${pad2(mes)}-${pad2(ultimoDia)}`,
  };
};

const formatearFechaCorta = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export default function Dashboard() {
  const hoy = new Date();
  const anioActual = hoy.getFullYear();
  const mesActual = hoy.getMonth() + 1;

  const [modoFiltro, setModoFiltro] = useState('total'); // 'total' | 'mes' | 'rango'
  const [mesSeleccionado, setMesSeleccionado] = useState(mesActual);
  const [anioSeleccionado, setAnioSeleccionado] = useState(anioActual);
  const [fechaInicio, setFechaInicio] = useState(`${anioActual}-${pad2(mesActual)}-01`);
  const [fechaFin, setFechaFin] = useState(obtenerFechaLocalISO(hoy));

  const [resumen, setResumen] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const aniosDisponibles = [];
  for (let y = 2025; y <= anioActual + 1; y++) {
    aniosDisponibles.push(y);
  }

  const cargarResumen = useCallback(async () => {
    try {
      setError(null);

      let inicioParam;
      let finParam;

      if (modoFiltro === 'mes') {
        const rango = obtenerRangoMes(anioSeleccionado, mesSeleccionado);
        inicioParam = rango.inicio;
        finParam = rango.fin;
      } else if (modoFiltro === 'rango') {
        if (fechaInicio && fechaFin && fechaInicio > fechaFin) {
          setError('La fecha de inicio no puede ser mayor que la fecha fin.');
          setLoading(false);
          return;
        }
        inicioParam = fechaInicio || undefined;
        finParam = fechaFin || undefined;
      }

      setLoading(true);
      const data = await obtenerResumenDashboard(inicioParam, finParam);
      setResumen(data);
    } catch (err) {
      setError('Error al cargar el resumen. ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [modoFiltro, mesSeleccionado, anioSeleccionado, fechaInicio, fechaFin]);

  useEffect(() => {
    cargarResumen();
  }, [cargarResumen]);

  const formatearMoneda = (valor) => {
    if (!valor) return '$0.00';
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP' }).format(valor);
  };

  const obtenerEtiquetaPeriodo = () => {
    if (modoFiltro === 'total') return 'Histórico total';
    if (modoFiltro === 'mes') {
      const nombreMes = MESES.find((m) => m.value === mesSeleccionado)?.label || '';
      return `${nombreMes} ${anioSeleccionado}`;
    }
    if (fechaInicio && fechaFin) {
      return `${formatearFechaCorta(fechaInicio)} - ${formatearFechaCorta(fechaFin)}`;
    }
    if (fechaInicio) return `Desde ${formatearFechaCorta(fechaInicio)}`;
    if (fechaFin) return `Hasta ${formatearFechaCorta(fechaFin)}`;
    return 'Todas las fechas';
  };

  const etiquetaPeriodo = obtenerEtiquetaPeriodo();
  const esFiltrado = modoFiltro !== 'total';

  return (
    <div className="page-container">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <h2>📈 Resumen General del Negocio</h2>
        <button className="btn-action" onClick={cargarResumen}>Actualizar Datos</button>
      </div>

      {/* Selector de período: Total, Por Mes o Rango de Fechas */}
      <div style={styles.filterBox}>
        <div style={styles.modeTabs}>
          <button
            type="button"
            onClick={() => setModoFiltro('total')}
            style={{
              ...styles.modeBtn,
              ...(modoFiltro === 'total' ? styles.modeBtnActive : {}),
            }}
          >
            📊 Total Histórico
          </button>
          <button
            type="button"
            onClick={() => setModoFiltro('mes')}
            style={{
              ...styles.modeBtn,
              ...(modoFiltro === 'mes' ? styles.modeBtnActive : {}),
            }}
          >
            🗓️ Por Mes
          </button>
          <button
            type="button"
            onClick={() => setModoFiltro('rango')}
            style={{
              ...styles.modeBtn,
              ...(modoFiltro === 'rango' ? styles.modeBtnActive : {}),
            }}
          >
            📆 Rango de Fechas
          </button>
        </div>

        {modoFiltro === 'mes' && (
          <div style={styles.controlsRow}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Mes:</label>
              <select
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(Number(e.target.value))}
                style={styles.input}
              >
                {MESES.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Año:</label>
              <select
                value={anioSeleccionado}
                onChange={(e) => setAnioSeleccionado(Number(e.target.value))}
                style={styles.input}
              >
                {aniosDisponibles.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {modoFiltro === 'rango' && (
          <div style={styles.controlsRow}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Fecha Inicio:</label>
              <input
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                style={styles.input}
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Fecha Fin:</label>
              <input
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                style={styles.input}
              />
            </div>
          </div>
        )}

        <div style={styles.periodBadgeRow}>
          <span style={styles.periodBadge}>
            Mostrando: <strong>{etiquetaPeriodo}</strong>
          </span>
        </div>
      </div>

      {error && <p className="error-msg" style={{ marginTop: '15px' }}>{error}</p>}

      {loading && !resumen ? (
        <p style={{ marginTop: '20px' }}>Cargando resumen del negocio...</p>
      ) : !resumen ? (
        <p style={{ marginTop: '20px' }}>No hay datos disponibles.</p>
      ) : (
        <div style={{ ...styles.grid, opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s' }}>
          {/* Productos Vendidos */}
          <div style={{ ...styles.card, borderLeft: '5px solid #a29bfe' }}>
            <h3 style={styles.cardTitle}>Productos Vendidos</h3>
            <p style={styles.cardValue}>{resumen.productosVendidos || 0} unid.</p>
            <span style={styles.cardSubtitle}>{esFiltrado ? etiquetaPeriodo : 'Histórico'}</span>
          </div>

          {/* Stock Actual */}
          <div style={{ ...styles.card, borderLeft: '5px solid #ff9eb5' }}>
            <h3 style={styles.cardTitle}>Stock Actual</h3>
            <p style={styles.cardValue}>{resumen.stockActual || 0} unid.</p>
            <span style={styles.cardSubtitle}>En inventario actual</span>
          </div>

          {/* Inversión en Stock */}
          <div style={{ ...styles.card, borderLeft: '5px solid #ffeaa7' }}>
            <h3 style={styles.cardTitle}>Inversión en Stock</h3>
            <p style={styles.cardValue}>{formatearMoneda(resumen.inversionStock)}</p>
            <span style={styles.cardSubtitle}>Capital inmovilizado actual</span>
          </div>

          {/* Ingresos por Ventas */}
          <div style={{ ...styles.card, borderLeft: '5px solid #55efc4' }}>
            <h3 style={styles.cardTitle}>Ingresos por Ventas</h3>
            <p style={styles.cardValue}>{formatearMoneda(resumen.ingresosVentas)}</p>
            <span style={styles.cardSubtitle}>{esFiltrado ? `Ventas (${etiquetaPeriodo})` : 'Ventas totales'}</span>
          </div>

          {/* Inversión Total o Costo de lo Vendido según el modo */}
          {esFiltrado ? (
            <div style={{ ...styles.card, borderLeft: '5px solid #00cec9', gridColumn: '1 / -1' }}>
              <h3 style={styles.cardTitle}>Costo de Productos Vendidos</h3>
              <p style={styles.cardValue}>{formatearMoneda(resumen.inversionVendidos)}</p>
              <span style={styles.cardSubtitle}>Costo de la mercancía vendida en {etiquetaPeriodo}</span>
            </div>
          ) : (
            <div style={{ ...styles.card, borderLeft: '5px solid #00cec9', gridColumn: '1 / -1' }}>
              <h3 style={styles.cardTitle}>Inversión Total (Stock + Vendidos)</h3>
              <p style={styles.cardValue}>{formatearMoneda(resumen.inversionTotal)}</p>
              <span style={styles.cardSubtitle}>Dinero total invertido en el negocio</span>
            </div>
          )}

          {/* Costo de Insumos (Empaque interno) */}
          <div style={{ ...styles.card, borderLeft: '5px solid #fdcb6e' }}>
            <h3 style={styles.cardTitle}>Costo de Insumos</h3>
            <p style={styles.cardValue}>{formatearMoneda(resumen.costoInsumos)}</p>
            <span style={styles.cardSubtitle}>
              {esFiltrado ? `Empaques/detalles (${etiquetaPeriodo})` : 'Empaques y detalles internos'}
            </span>
          </div>

          {/* Ganancias */}
          <div style={{ ...styles.card, borderLeft: '5px solid #ff7675', gridColumn: '1 / -1', backgroundColor: '#fff0f5' }}>
            <h3 style={styles.cardTitle}>
              {esFiltrado ? `Utilidad del Período (${etiquetaPeriodo})` : 'Ganancias Totales (Utilidad)'}
            </h3>
            <p style={{ ...styles.cardValue, color: '#ff4757', fontSize: '2.5rem' }}>{formatearMoneda(resumen.ganancias)}</p>
            <span style={styles.cardSubtitle}>
              {esFiltrado
                ? 'Ingresos menos costo de productos e insumos en el período'
                : 'Dinero libre descontando productos e insumos'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  filterBox: {
    backgroundColor: '#fff9fb',
    border: '1px solid #ffd6e0',
    borderRadius: '10px',
    padding: '15px',
    marginBottom: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  modeTabs: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  modeBtn: {
    padding: '9px 16px',
    borderRadius: '20px',
    border: '1px solid #ffb6c1',
    backgroundColor: '#ffffff',
    color: '#555',
    fontWeight: '600',
    cursor: 'pointer',
    fontSize: '0.95rem',
    transition: 'all 0.2s',
  },
  modeBtnActive: {
    backgroundColor: '#ff9eb5',
    borderColor: '#ff9eb5',
    color: '#ffffff',
    boxShadow: '0 2px 8px rgba(255, 158, 181, 0.35)',
  },
  controlsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '15px',
    alignItems: 'flex-end',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    minWidth: '150px',
    flex: '1 1 160px',
    maxWidth: '240px',
  },
  label: {
    fontSize: '0.85rem',
    color: '#636e72',
    fontWeight: '600',
    marginBottom: '5px',
  },
  input: {
    padding: '8px 10px',
    borderRadius: '6px',
    border: '1px solid #ddd',
    backgroundColor: '#fff',
    fontSize: '0.95rem',
    outline: 'none',
  },
  periodBadgeRow: {
    display: 'flex',
    alignItems: 'center',
  },
  periodBadge: {
    fontSize: '0.88rem',
    color: '#d63074',
    backgroundColor: '#ffe4ec',
    padding: '5px 12px',
    borderRadius: '15px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '20px',
    marginTop: '20px'
  },
  card: {
    background: '#ffffff',
    padding: '20px',
    borderRadius: '10px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    transition: 'transform 0.2s',
  },
  cardTitle: {
    fontSize: '1rem',
    color: '#636e72',
    marginBottom: '10px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  cardValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#2d3436',
    margin: '5px 0'
  },
  cardSubtitle: {
    fontSize: '0.85rem',
    color: '#b2bec3',
    marginTop: '5px'
  }
};
