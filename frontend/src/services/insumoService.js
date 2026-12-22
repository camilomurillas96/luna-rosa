import { apiFetch } from './api';

export const obtenerInsumos = () => apiFetch('/insumos');

export const obtenerInsumosInactivos = () => apiFetch('/insumos/inactivos');

export const crearInsumo = (insumo) =>
  apiFetch('/insumos', {
    method: 'POST',
    body: JSON.stringify(insumo),
  });

export const actualizarInsumo = (id, insumo) =>
  apiFetch(`/insumos/${id}`, {
    method: 'PUT',
    body: JSON.stringify(insumo),
  });

export const reponerInsumo = (id, cantidad, costoTotal) =>
  apiFetch(`/insumos/${id}/reponer`, {
    method: 'POST',
    body: JSON.stringify({ cantidad, costoTotal }),
  });

export const eliminarInsumo = (id) =>
  apiFetch(`/insumos/${id}`, {
    method: 'DELETE',
  });

export const recuperarInsumo = (id) =>
  apiFetch(`/insumos/${id}/recuperar`, {
    method: 'PUT',
  });
