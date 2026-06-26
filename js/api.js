// ============================================================
// api.js — Cliente HTTP hacia Google Apps Script
// ============================================================

const API = (() => {
  function getToken() {
    return localStorage.getItem('token') || '';
  }

  async function call(action, body = {}) {
    const token = getToken();
    const url   = new URL(CONFIG.GAS_URL);

    // GET para consultas simples, POST para el resto
    const isQuery = ['getServicios','getServiciosPorMes','getMiembros','getRolesServicio',
                     'getMisAsignaciones','me'].includes(action);

    if (isQuery) {
      url.searchParams.set('action', action);
      url.searchParams.set('token', token);
      Object.entries(body).forEach(([k, v]) => url.searchParams.set(k, v));

      const res  = await fetch(url.toString());
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'Error del servidor');
      return json.data;
    } else {
      const res = await fetch(url.toString() + '?action=' + action, {
        method:  'POST',
        headers: { 'Content-Type': 'text/plain' },
        body:    JSON.stringify({ ...body, token }),
      });
      const json = await res.json();
      if (!json.ok) {
        if (json.status === 401) { Auth.logout(); return; }
        throw new Error(json.error || 'Error del servidor');
      }
      return json.data;
    }
  }

  return { call };
})();
