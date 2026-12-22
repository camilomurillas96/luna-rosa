import { useState, useEffect } from 'react';
import {
  obtenerInsumos,
  obtenerInsumosInactivos,
  crearInsumo,
  actualizarInsumo,
  reponerInsumo,
  eliminarInsumo,
  recuperarInsumo,
} from '../services/insumoService';
import Pagination from '../components/Pagination';

export default function Insumos() {
  const [insumos, setInsumos] = useState([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoIngreso, setModoIngreso] = useState('paquete'); // 'paquete' | 'unidad'
  const [formData, setFormData] = useState({
    id: null,
    nombre: '',
    descripcion: '',
    stock: '',
    costoUnitario: '',
    costoTotalPaquete: '',
  });

  const [modalReponer, setModalReponer] = useState(null);
  const [reponerData, setReponerData] = useState({ cantidad: '', costoTotal: '' });

  const [verInactivos, setVerInactivos] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const roles = JSON.parse(localStorage.getItem('roles') || '[]');
  const isAdmin = roles.includes('ROLE_ADMIN') || roles.includes('ADMIN') || roles.includes('Administrador');

  useEffect(() => {
    cargarInsumos();
    setCurrentPage(1);
  }, [verInactivos]);

  const cargarInsumos = async () => {
    try {
      const data = verInactivos ? await obtenerInsumosInactivos() : await obtenerInsumos();
      setInsumos(data || []);
    } catch (error) {
      console.error('Error al cargar insumos', error);
    }
  };

  const abrirModal = (insumo = null) => {
    if (insumo) {
      setModoIngreso('unidad');
      setFormData({
        id: insumo.id,
        nombre: insumo.nombre || '',
        descripcion: insumo.descripcion || '',
        stock: insumo.stock ?? 0,
        costoUnitario: insumo.costoUnitario ?? 0,
        costoTotalPaquete: '',
      });
    } else {
      setModoIngreso('paquete');
      setFormData({
        id: null,
        nombre: '',
        descripcion: '',
        stock: '',
        costoUnitario: '',
        costoTotalPaquete: '',
      });
    }
    setModalAbierto(true);
  };

  const cerrarModal = () => setModalAbierto(false);

  const calcularCostoUnitarioPreview = () => {
    if (modoIngreso === 'paquete') {
      const cant = Number(formData.stock);
      const total = Number(formData.costoTotalPaquete);
      if (cant > 0 && total >= 0) {
        return Number((total / cant).toFixed(2));
      }
      return 0;
    }
    return Number(formData.costoUnitario) || 0;
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    const stockNum = parseInt(formData.stock, 10) || 0;
    let costoUnit = Number(formData.costoUnitario) || 0;

    if (modoIngreso === 'paquete') {
      const costoTotal = Number(formData.costoTotalPaquete) || 0;
      if (stockNum <= 0) {
        alert('Ingresa una cantidad comprada mayor a 0 para calcular el costo por unidad.');
        return;
      }
      costoUnit = Number((costoTotal / stockNum).toFixed(2));
    }

    const payload = {
      nombre: formData.nombre.trim(),
      descripcion: formData.descripcion.trim(),
      stock: stockNum,
      costoUnitario: costoUnit,
    };

    try {
      if (formData.id) {
        await actualizarInsumo(formData.id, payload);
      } else {
        await crearInsumo(payload);
      }
      cargarInsumos();
      cerrarModal();
    } catch (error) {
      alert('Error al guardar el insumo');
    }
  };

  const abrirModalReponer = (insumo) => {
    setModalReponer(insumo);
    setReponerData({ cantidad: '', costoTotal: '' });
  };

  const handleReponer = async (e) => {
    e.preventDefault();
    const cant = parseInt(reponerData.cantidad, 10);
    const total = Number(reponerData.costoTotal);
    if (!cant || cant <= 0) {
      alert('La cantidad debe ser mayor a 0.');
      return;
    }
    if (isNaN(total) || total < 0) {
      alert('Ingresa un costo total válido.');
      return;
    }

    try {
      await reponerInsumo(modalReponer.id, cant, total);
      setModalReponer(null);
      cargarInsumos();
      alert('Compra de insumo registrada con éxito');
    } catch (error) {
      alert('Error al registrar la compra del insumo');
    }
  };

  const handleEliminar = async (id) => {
    if (window.confirm('¿Estás seguro de enviar este insumo a la papelera?')) {
      try {
        await eliminarInsumo(id);
        setInsumos((prev) => prev.filter((i) => i.id !== id));
      } catch (error) {
        alert('Error al eliminar el insumo');
      }
    }
  };

  const handleRecuperar = async (id) => {
    try {
      await recuperarInsumo(id);
      setInsumos((prev) => prev.filter((i) => i.id !== id));
      alert('Insumo recuperado con éxito');
    } catch (error) {
      alert('Error al recuperar el insumo');
    }
  };

  const insumosFiltrados = insumos.filter(
    (i) =>
      i.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (i.descripcion && i.descripcion.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentInsumos = insumosFiltrados.slice(indexOfFirstItem, indexOfLastItem);

  const inversionTotalInsumos = insumos.reduce(
    (sum, i) => sum + (Number(i.stock) || 0) * (Number(i.costoUnitario) || 0),
    0
  );

  const formatearMoneda = (valor) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 }).format(
      Number(valor) || 0
    );

  return (
    <div className="page-container">
      <div className="page-header" style={{ flexWrap: 'wrap', gap: '15px' }}>
        <div>
          <h2>🎁 Insumos y Empaques (Uso Interno)</h2>
          <p style={{ margin: '4px 0 0 0', color: '#636e72', fontSize: '0.9rem' }}>
            Bolsas, tarjetas, cintas y detalles. Sus costos se descuentan solo en tu resumen interno (no aparecen en facturas ni cotizaciones).
          </p>
        </div>
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Buscar insumo..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            style={{ padding: '8px', borderRadius: '5px', border: '1px solid #ccc', minWidth: '200px' }}
          />
          {isAdmin && (
            <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input
                type="checkbox"
                checked={verInactivos}
                onChange={(e) => setVerInactivos(e.target.checked)}
              />
              Ver Papelera
            </label>
          )}
          <button className="btn-primary" onClick={() => abrirModal()}>
            + Nuevo Insumo
          </button>
        </div>
      </div>

      {!verInactivos && (
        <div
          style={{
            display: 'flex',
            gap: '15px',
            marginBottom: '20px',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '15px 20px',
              borderRadius: '10px',
              borderLeft: '5px solid #ff9eb5',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
              flex: '1 1 200px',
            }}
          >
            <span style={{ fontSize: '0.85rem', color: '#636e72', fontWeight: '600' }}>INSUMOS ACTIVOS</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 'bold', color: '#2d3436' }}>{insumos.length}</div>
          </div>
          <div
            style={{
              background: '#fff',
              padding: '15px 20px',
              borderRadius: '10px',
              borderLeft: '5px solid #fdcb6e',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
              flex: '1 1 200px',
            }}
          >
            <span style={{ fontSize: '0.85rem', color: '#636e72', fontWeight: '600' }}>VALOR ACTUAL EN STOCK</span>
            <div style={{ fontSize: '1.6rem', fontWeight: 'bold', color: '#2d3436' }}>
              {formatearMoneda(inversionTotalInsumos)}
            </div>
          </div>
        </div>
      )}

      <div className="table-responsive" style={{ overflowX: 'auto', width: '100%', marginBottom: '1rem' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Nombre</th>
              <th>Descripción</th>
              <th>Stock</th>
              <th>Costo Unitario</th>
              <th>Valor en Stock</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {currentInsumos.map((insumo, index) => (
              <tr key={insumo.id}>
                <td>{indexOfFirstItem + index + 1}</td>
                <td>
                  <strong>{insumo.nombre}</strong>
                </td>
                <td>{insumo.descripcion || '-'}</td>
                <td>
                  <span
                    className={`badge ${insumo.stock > 5 ? 'badge-info' : ''}`}
                    style={
                      insumo.stock <= 5
                        ? { backgroundColor: '#ffeaa7', color: '#d63031', padding: '4px 8px', borderRadius: '12px', fontWeight: 'bold' }
                        : {}
                    }
                  >
                    {insumo.stock} unid.
                  </span>
                </td>
                <td>{formatearMoneda(insumo.costoUnitario)}</td>
                <td>{formatearMoneda((insumo.stock || 0) * (insumo.costoUnitario || 0))}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {!verInactivos ? (
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        className="btn-primary"
                        style={{ backgroundColor: '#00b894', padding: '5px 10px', fontSize: '0.85em' }}
                        onClick={() => abrirModalReponer(insumo)}
                      >
                        + Comprar
                      </button>
                      <button className="btn-action" onClick={() => abrirModal(insumo)}>
                        Editar
                      </button>
                      <button className="btn-danger" onClick={() => handleEliminar(insumo.id)}>
                        Eliminar
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn-primary"
                      style={{ backgroundColor: '#55efc4' }}
                      onClick={() => handleRecuperar(insumo.id)}
                    >
                      Recuperar
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {insumosFiltrados.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: 'center' }}>
                  No se encontraron insumos.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        itemsPerPage={itemsPerPage}
        totalItems={insumosFiltrados.length}
        paginate={setCurrentPage}
        currentPage={currentPage}
      />

      {/* Modal Crear / Editar Insumo */}
      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>{formData.id ? 'Editar Insumo' : 'Nuevo Insumo'}</h3>
            <form onSubmit={handleGuardar}>
              <div className="form-group">
                <label>Nombre (ej: Bolsa rosada, Tarjeta navideña)</label>
                <input
                  type="text"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Descripción (opcional)</label>
                <input
                  type="text"
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  placeholder="Ej: Paquete x100 unidades medianas"
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '15px' }}>
                <button
                  type="button"
                  onClick={() => setModoIngreso('paquete')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #ff9eb5',
                    backgroundColor: modoIngreso === 'paquete' ? '#ff9eb5' : '#fff',
                    color: modoIngreso === 'paquete' ? '#fff' : '#555',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  📦 Por Paquete (ej: 100 por $5.000)
                </button>
                <button
                  type="button"
                  onClick={() => setModoIngreso('unidad')}
                  style={{
                    flex: 1,
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #ff9eb5',
                    backgroundColor: modoIngreso === 'unidad' ? '#ff9eb5' : '#fff',
                    color: modoIngreso === 'unidad' ? '#fff' : '#555',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  1️⃣ Por Unidad
                </button>
              </div>

              {modoIngreso === 'paquete' ? (
                <>
                  <div className="form-group">
                    <label>Cantidad comprada (unidades)</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                      placeholder="Ej: 100"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Valor total del paquete ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.costoTotalPaquete}
                      onChange={(e) => setFormData({ ...formData, costoTotalPaquete: e.target.value })}
                      placeholder="Ej: 5000"
                      required
                    />
                  </div>
                  <div
                    style={{
                      backgroundColor: '#fff0f5',
                      border: '1px solid #ffd6e0',
                      padding: '10px',
                      borderRadius: '8px',
                      marginBottom: '15px',
                      fontSize: '0.92rem',
                      color: '#d63074',
                    }}
                  >
                    Costo unitario calculado: <strong>{formatearMoneda(calcularCostoUnitarioPreview())}</strong> por unidad
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label>Stock actual (unidades)</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Costo por unidad ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.costoUnitario}
                      onChange={(e) => setFormData({ ...formData, costoUnitario: e.target.value })}
                      placeholder="Ej: 50"
                      required
                    />
                  </div>
                </>
              )}

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={cerrarModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Reponer / Registrar Compra */}
      {modalReponer && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>➕ Registrar Compra: {modalReponer.nombre}</h3>
            <p style={{ fontSize: '0.9rem', color: '#636e72', marginBottom: '15px' }}>
              Stock actual: <strong>{modalReponer.stock} unid.</strong> · Costo actual:{' '}
              <strong>{formatearMoneda(modalReponer.costoUnitario)}</strong>
            </p>
            <form onSubmit={handleReponer}>
              <div className="form-group">
                <label>Cantidad nueva comprada</label>
                <input
                  type="number"
                  min="1"
                  value={reponerData.cantidad}
                  onChange={(e) => setReponerData({ ...reponerData, cantidad: e.target.value })}
                  placeholder="Ej: 100"
                  required
                />
              </div>
              <div className="form-group">
                <label>Valor total pagado ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={reponerData.costoTotal}
                  onChange={(e) => setReponerData({ ...reponerData, costoTotal: e.target.value })}
                  placeholder="Ej: 5000"
                  required
                />
              </div>
              {Number(reponerData.cantidad) > 0 && (
                <div
                  style={{
                    backgroundColor: '#e8f8f5',
                    border: '1px solid #a3e4d7',
                    padding: '10px',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    fontSize: '0.9rem',
                    color: '#117864',
                  }}
                >
                  Nuevo costo unitario:{' '}
                  <strong>
                    {formatearMoneda((Number(reponerData.costoTotal) || 0) / Number(reponerData.cantidad))}
                  </strong>
                  <br />
                  Nuevo stock total:{' '}
                  <strong>{(modalReponer.stock || 0) + (parseInt(reponerData.cantidad, 10) || 0)} unid.</strong>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setModalReponer(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary">
                  Registrar Compra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
