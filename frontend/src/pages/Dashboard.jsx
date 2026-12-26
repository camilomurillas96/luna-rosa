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
    const num = Number(valor) || 0;
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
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

  const ingresoBruto = Number(resumen?.ingresosVentas) || 0;
  const costoProductos = Number(resumen?.inversionVendidos) || 0;
  const costoInsumos = Number(resumen?.costoInsumos) || 0;
  const gananciaNeta = Number(resumen?.ganancias) || 0;
  const margenPorcentaje = ingresoBruto > 0 ? ((gananciaNeta / ingresoBruto) * 100).toFixed(1) : '0.0';

  return (
    <div className="page-container">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <h2>📈 Resumen General del Negocio</h2>
        <button className="btn-action" onClick={cargarResumen}>
          🔄 Actualizar Datos
        </button>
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
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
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
                  <option key={y} value={y}>
                    {y}
                  </option>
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

      {error && (
        <p className="error-msg" style={{ marginTop: '15px' }}>
          {error}
        </p>
      )}

      {loading && !resumen ? (
        <p style={{ marginTop: '20px' }}>Cargando resumen del negocio...</p>
      ) : !resumen ? (
        <p style={{ marginTop: '20px' }}>No hay datos disponibles.</p>
      ) : (
        <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 0.2s', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* SECCIÓN 1: BALANCE DE VENTAS (BRUTO VS NETO) */}
          <section>
            <h3 style={styles.sectionTitle}>💰 Balance de Ventas ({etiquetaPeriodo})</h3>

            {/* Tarjetas principales: Ingreso Bruto y Ganancia Neta */}
            <div style={styles.heroGrid}>
              <div style={{ ...styles.heroCard, borderTop: '5px solid #00b894', background: 'linear-gradient(180deg, #f3fffb 0%, #ffffff 100%)' }}>
                <span style={{ ...styles.heroBadge, backgroundColor: '#dff9f0', color: '#00876c' }}>
                  💵 INGRESO BRUTO
                </span>
                <p style={{ ...styles.heroValue, color: '#00876c' }}>{formatearMoneda(ingresoBruto)}</p>
                <span style={styles.heroSubtitle}>
                  Total cobrado a clientes en ventas {esFiltrado ? `(${etiquetaPeriodo})` : 'totales'}
                </span>
              </div>

              <div style={{ ...styles.heroCard, borderTop: '5px solid #ff4757', background: 'linear-gradient(180deg, #fff0f5 0%, #ffffff 100%)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <span style={{ ...styles.heroBadge, backgroundColor: '#ffe0e6', color: '#d63074' }}>
                    ✨ GANANCIA NETA (UTILIDAD)
                  </span>
                  <span style={{ ...styles.heroBadge, backgroundColor: '#fff', border: '1px solid #ffb6c1', color: '#d63074' }}>
                    Margen: {margenPorcentaje}%
                  </span>
                </div>
                <p style={{ ...styles.heroValue, color: '#e84393' }}>{formatearMoneda(gananciaNeta)}</p>
                <span style={styles.heroSubtitle}>
                  Tu dinero libre real (descontando costo de productos e insumos)
                </span>
              </div>
            </div>

            {/* Desglose visual de la fórmula: Bruto - Costo Productos - Insumos = Neto */}
            <div style={styles.formulaBox}>
              <div style={styles.formulaTitle}>¿Cómo se calcula tu Ganancia Neta?</div>
              <div style={styles.formulaRow}>
                <div style={styles.formulaStep}>
                  <span style={styles.formulaLabel}>Ingreso Bruto</span>
                  <strong style={{ ...styles.formulaAmount, color: '#00876c' }}>{formatearMoneda(ingresoBruto)}</strong>
                </div>
                <span style={styles.formulaOp}>−</span>
                <div style={styles.formulaStep}>
                  <span style={styles.formulaLabel}>Costo productos vendidos</span>
                  <strong style={{ ...styles.formulaAmount, color: '#e17055' }}>{formatearMoneda(costoProductos)}</strong>
                </div>
                <span style={styles.formulaOp}>−</span>
                <div style={styles.formulaStep}>
                  <span style={styles.formulaLabel}>Insumos (empaques)</span>
                  <strong style={{ ...styles.formulaAmount, color: '#d63074' }}>{formatearMoneda(costoInsumos)}</strong>
                </div>
                <span style={styles.formulaOp}>=</span>
                <div style={{ ...styles.formulaStep, backgroundColor: '#fff0f5', borderColor: '#ffb6c1' }}>
                  <span style={{ ...styles.formulaLabel, color: '#d63074' }}>Ganancia Neta</span>
                  <strong style={{ ...styles.formulaAmount, color: '#e84393' }}>{formatearMoneda(gananciaNeta)}</strong>
                </div>
              </div>
            </div>
          </section>

          {/* SECCIÓN 2: INVENTARIO Y MOVIMIENTO */}
          <section>
            <h3 style={styles.sectionTitle}>📦 Estado del Inventario</h3>
            <div style={styles.inventoryGrid}>
              <div style={{ ...styles.card, borderLeft: '5px solid #a29bfe' }}>
                <span style={styles.cardIcon}>🛍️</span>
                <h4 style={styles.cardTitle}>Productos Vendidos</h4>
                <p style={styles.cardValue}>{resumen.productosVendidos || 0} unid.</p>
                <span style={styles.cardSubtitle}>
                  Unidades vendidas ({esFiltrado ? etiquetaPeriodo : 'Histórico'})
                </span>
              </div>

              <div style={{ ...styles.card, borderLeft: '5px solid #ff9eb5' }}>
                <span style={styles.cardIcon}>📦</span>
                <h4 style={styles.cardTitle}>Productos en Stock</h4>
                <p style={styles.cardValue}>{resumen.stockActual || 0} unid.</p>
                <span style={styles.cardSubtitle}>Unidades disponibles hoy para vender</span>
              </div>

              <div style={{ ...styles.card, borderLeft: '5px solid #fdcb6e' }}>
                <span style={styles.cardIcon}>🏷️</span>
                <h4 style={styles.cardTitle}>Dinero en Mercancía Actual</h4>
                <p style={styles.cardValue}>{formatearMoneda(resumen.inversionStock)}</p>
                <span style={styles.cardSubtitle}>Costo de los productos que aún tienes en stock</span>
              </div>
            </div>

            {!esFiltrado && (
              <div style={styles.totalInvestmentNote}>
                <span>
                  ℹ️ <strong>Inversión histórica total en mercancía</strong> (lo que ya vendiste + lo que tienes hoy en stock):{' '}
                  <strong>{formatearMoneda(resumen.inversionTotal)}</strong>
                </span>
              </div>
            )}
          </section>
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
    marginBottom: '22px',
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
    color: '#2d3436',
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
  sectionTitle: {
    fontSize: '1.08rem',
    color: '#4a4a4a',
    marginBottom: '12px',
    textAlign: 'left',
    fontWeight: '700',
  },
  heroGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '18px',
    marginBottom: '16px',
  },
  heroCard: {
    padding: '24px 20px',
    borderRadius: '12px',
    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
    border: '1px solid #f2e6ea',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '8px',
  },
  heroBadge: {
    fontSize: '0.78rem',
    fontWeight: '700',
    letterSpacing: '0.5px',
    padding: '4px 10px',
    borderRadius: '14px',
  },
  heroValue: {
    fontSize: '2.2rem',
    fontWeight: '800',
    margin: '4px 0',
    lineHeight: 1.1,
  },
  heroSubtitle: {
    fontSize: '0.86rem',
    color: '#636e72',
  },
  formulaBox: {
    backgroundColor: '#fafafa',
    border: '1px solid #eee',
    borderRadius: '12px',
    padding: '16px',
  },
  formulaTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: '#636e72',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
    marginBottom: '12px',
    textAlign: 'left',
  },
  formulaRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
  },
  formulaStep: {
    flex: '1 1 140px',
    backgroundColor: '#ffffff',
    border: '1px solid #ececec',
    borderRadius: '10px',
    padding: '12px 14px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    gap: '4px',
  },
  formulaLabel: {
    fontSize: '0.8rem',
    color: '#636e72',
    fontWeight: '600',
  },
  formulaAmount: {
    fontSize: '1.15rem',
    fontWeight: '700',
  },
  formulaOp: {
    fontSize: '1.4rem',
    fontWeight: '800',
    color: '#b2bec3',
    padding: '0 2px',
  },
  inventoryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
  },
  card: {
    background: '#ffffff',
    padding: '20px',
    borderRadius: '10px',
    boxShadow: '0 4px 14px rgba(0,0,0,0.05)',
    border: '1px solid #f3f3f3',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    gap: '4px',
  },
  cardIcon: {
    fontSize: '1.4rem',
    marginBottom: '2px',
  },
  cardTitle: {
    fontSize: '0.9rem',
    color: '#636e72',
    margin: 0,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  cardValue: {
    fontSize: '1.75rem',
    fontWeight: '800',
    color: '#2d3436',
    margin: '4px 0',
  },
  cardSubtitle: {
    fontSize: '0.82rem',
    color: '#8395a7',
  },
  totalInvestmentNote: {
    marginTop: '14px',
    padding: '12px 16px',
    backgroundColor: '#f8f9fa',
    border: '1px solid #e9ecef',
    borderRadius: '8px',
    fontSize: '0.88rem',
    color: '#495057',
    textAlign: 'left',
  },
};
