import axios from 'axios';
import { getSessionId } from './session.js';

/**
 * Cliente HTTP único del frontend.
 * - En local, '/api' pasa por el proxy de Vite hacia server/dev.js.
 * - En Vercel, '/api' es el mismo dominio.
 * El frontend NUNCA maneja claves de API: solo habla con nuestro backend.
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 120_000,
});

http.interceptors.request.use((cfg) => {
  cfg.headers['X-Session-Id'] = getSessionId();
  return cfg;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const apiError = err.response?.data?.error;
    const message = apiError?.message
      || (err.code === 'ECONNABORTED' ? 'La solicitud tardó demasiado' : null)
      || (err.response ? `Error ${err.response.status}` : 'No hay conexión con el servidor');
    const e = new Error(message);
    e.code = apiError?.code || err.code;
    e.status = err.response?.status;
    e.details = apiError?.details;
    return Promise.reject(e);
  },
);

export const api = {
  health: () => http.get('/health').then((r) => r.data),

  createCase: (formData) =>
    http.post('/cases', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.case),

  listCases: () => http.get('/cases').then((r) => r.data.cases),

  getCase: (id) => http.get(`/cases/${id}`).then((r) => r.data.case),

  analyzeCase: (id, payload) =>
    http.post(`/cases/${id}/analyze`, payload).then((r) => r.data.case),

  deleteCase: (id) => http.delete(`/cases/${id}`).then((r) => r.data),

  listDocuments: () => http.get('/documents').then((r) => r.data.documents),

  uploadDocument: (formData) =>
    http.post('/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  searchDocuments: (payload) =>
    http.post('/documents/search', payload).then((r) => r.data),

  deleteDocument: (id) => http.delete(`/documents/${id}`).then((r) => r.data),

  confirmItinerary: (itineraryId, confirmationToken) =>
    http.post(`/itineraries/${itineraryId}/confirm`, { confirmationToken }).then((r) => r.data),

  sendChatMessage: (caseId, message) =>
    http.post(`/chat/${caseId}`, { message }).then((r) => r.data),
};
