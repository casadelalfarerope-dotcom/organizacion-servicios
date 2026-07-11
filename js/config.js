// ============================================================
// config.js — Configuración global del frontend
// Reemplaza GAS_URL con la URL de tu Web App desplegada.
// ============================================================

const CONFIG = {
  GAS_URL: 'https://script.google.com/macros/s/AKfycbyPy81VildGqszYsbuSwmD8u2AOLj_BiYVMOEse58Tyg_0mKqMYliTWraYhwWmrb-qp/exec',
  APP_NAME: 'Organización de Servicios',
};

// Parsea "YYYY-MM-DD" como mediodía UTC para evitar desfase por zona horaria.
function parseDate(fecha) {
  if (!fecha) return new Date();
  return new Date(String(fecha).slice(0, 10) + 'T12:00:00Z');
}
