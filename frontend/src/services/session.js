/**
 * Identificador de sesión anónimo (sin datos personales).
 * Se guarda en localStorage para recuperar casos y conversaciones
 * al volver a abrir la aplicación. El backend lo usa para verificar
 * que cada caso pertenezca a quien lo consulta.
 */
const KEY = 'goexploreria.sessionId';

export function getSessionId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
