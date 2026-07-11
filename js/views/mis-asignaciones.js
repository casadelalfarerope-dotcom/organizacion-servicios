// ============================================================
// views/mis-asignaciones.js — Vista del Servidor: su calendario
// ============================================================

const MisAsignacionesView = (() => {
  async function render() {
    const user = Auth.getUser();
    let asignaciones = [];
    try {
      asignaciones = await API.call('getMisAsignaciones');
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const hoy     = new Date();
    const proximas = asignaciones.filter(a => a.servicio && parseDate(a.servicio.fecha) >= hoy);
    const pasadas  = asignaciones.filter(a => a.servicio && parseDate(a.servicio.fecha) <  hoy);

    function tarjeta(a) {
      const srv   = a.servicio;
      const fecha = parseDate(srv.fecha).toLocaleDateString('es-PE', {
        weekday:'long', day:'numeric', month:'long', year:'numeric'
      });
      const conf  = a.confirmado;
      const confBadge = conf === 'confirmado' ? '<span class="badge bg-success">Confirmado ✅</span>'
                       : conf === 'rechazado' ? '<span class="badge bg-danger">No asistiré ❌</span>'
                       : '<span class="badge bg-warning text-dark">Pendiente ⏳</span>';

      const diasRestantes = Math.ceil((parseDate(srv.fecha) - hoy) / (1000 * 3600 * 24));
      const puedoConfirmar = diasRestantes >= 1;

      const formConfirmar = conf === 'pendiente' && puedoConfirmar ? `
        <div class="confirmacion-form mt-3 p-3 bg-light rounded">
          <p class="fw-semibold mb-2">Confirmar participación</p>
          ${a.rol_servicio.toLowerCase().includes('alabanza') || a.rol_servicio.toLowerCase().includes('director') ? `
            <div class="mb-2">
              <label class="form-label small">Versículo para apertura de alabanza</label>
              <input type="text" id="vers_${a.id}" class="form-control form-control-sm"
                placeholder="Ej: Salmos 150:1-3">
            </div>` : ''}
          <div class="mb-2">
            <label class="form-label small">Recursos / materiales (opcional)</label>
            <input type="text" id="recursos_${a.id}" class="form-control form-control-sm"
              placeholder="Sin recursos / canción: Eres Fiel…">
          </div>
          <div class="d-flex gap-2">
            <button class="btn btn-sm btn-success"
              onclick="MisAsignacionesView.confirmar('${a.id}','confirmado')">
              ✅ Confirmo asistencia
            </button>
            <button class="btn btn-sm btn-outline-danger"
              onclick="MisAsignacionesView.confirmar('${a.id}','rechazado')">
              ❌ No asistiré
            </button>
          </div>
        </div>` : '';

      const aviso = conf === 'pendiente' && !puedoConfirmar
        ? `<p class="text-danger small mt-2">⚠ El plazo para confirmar ha vencido.</p>` : '';

      const detalle = conf !== 'pendiente' ? `
        <div class="text-muted small mt-2">
          ${a.versiculo    ? `📖 Versículo: <em>${a.versiculo}</em><br>` : ''}
          ${a.recursos_nota ? `📎 Recursos: ${a.recursos_nota}` : ''}
        </div>` : '';

      return `
        <div class="card mb-3 asig-card ${conf === 'confirmado' ? 'border-success' : conf === 'rechazado' ? 'border-danger' : ''}">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start">
              <div>
                <span class="badge bg-primary me-1">${srv.tipo}</span>
                <strong>${srv.tema || '(sin tema)'}</strong>
              </div>
              ${confBadge}
            </div>
            <p class="text-muted small mt-1 mb-1">📅 ${fecha}</p>
            <p class="mb-0">🎯 Rol: <strong>${a.rol_servicio}</strong></p>
            ${detalle}
            ${formConfirmar}
            ${aviso}
          </div>
        </div>`;
    }

    return `
      <h4 class="page-title">Mi calendario de servicio</h4>
      <p class="text-muted">Hola <strong>${user.nombre}</strong>, aquí están tus asignaciones.</p>

      <h5 class="section-title mt-3">Próximas (${proximas.length})</h5>
      ${proximas.length ? proximas.map(tarjeta).join('') : '<p class="text-muted">Sin asignaciones próximas.</p>'}

      ${pasadas.length ? `
        <details class="mt-3">
          <summary class="section-title" style="cursor:pointer">
            Historial pasado (${pasadas.length})
          </summary>
          <div class="mt-2">${pasadas.reverse().map(tarjeta).join('')}</div>
        </details>` : ''}`;
  }

  async function confirmar(asigId, estado) {
    const versiculo    = document.getElementById('vers_'    + asigId)?.value || '';
    const recursos_nota= document.getElementById('recursos_'+ asigId)?.value || '';
    try {
      await API.call('confirmarAsignacion', { id: asigId, estado, versiculo, recursos_nota });
      Toast.ok(estado === 'confirmado' ? '¡Asistencia confirmada!' : 'Marcado como no asistiré');
      App.render();
    } catch (e) { Toast.error(e.message); }
  }

  return { render, confirmar };
})();
