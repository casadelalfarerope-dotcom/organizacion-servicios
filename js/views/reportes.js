// ============================================================
// views/reportes.js — Frecuencia de servicio y estadísticas
// ============================================================

const ReportesView = (() => {
  const hoy  = new Date();
  let _anio  = hoy.getFullYear();
  let _mes   = hoy.getMonth() + 1;

  async function render() {
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                   'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    let resumen = [];
    try {
      resumen = await API.call('getFrecuenciaResumen', { anio: _anio, mes: _mes });
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const maxServicios = resumen.length ? Math.max(...resumen.map(r => r.total)) : 1;

    const filas = resumen.map((r, i) => {
      const pct  = maxServicios ? Math.round((r.total / maxServicios) * 100) : 0;
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}.`;
      return `<tr>
        <td class="text-center fw-bold">${medal}</td>
        <td>${r.nombre}</td>
        <td>
          <div class="d-flex align-items-center gap-2">
            <div class="progress flex-grow-1" style="height:8px">
              <div class="progress-bar bg-primary" style="width:${pct}%"></div>
            </div>
            <span class="fw-semibold">${r.total}</span>
          </div>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="3" class="text-center text-muted">Sin datos</td></tr>';

    const opsMeses = meses.map((m, i) =>
      `<option value="${i+1}" ${i+1===_mes?'selected':''}>${m}</option>`).join('');
    const opsAnios = [_anio-1, _anio, _anio+1].map(a =>
      `<option value="${a}" ${a===_anio?'selected':''}>${a}</option>`).join('');

    return `
      <h4 class="page-title">Frecuencia de servicio</h4>
      <div class="d-flex gap-2 mb-3">
        <select id="repMes" class="form-select form-select-sm" style="width:auto"
          onchange="ReportesView.cambiarPeriodo()">${opsMeses}</select>
        <select id="repAnio" class="form-select form-select-sm" style="width:auto"
          onchange="ReportesView.cambiarPeriodo()">${opsAnios}</select>
      </div>
      <div class="card">
        <div class="card-header fw-semibold">
          Participaciones — ${meses[_mes-1]} ${_anio}
        </div>
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead><tr><th>#</th><th>Servidor</th><th>Servicios</th></tr></thead>
            <tbody>${filas}</tbody>
          </table>
        </div>
      </div>`;
  }

  function cambiarPeriodo() {
    _mes  = parseInt(document.getElementById('repMes').value);
    _anio = parseInt(document.getElementById('repAnio').value);
    App.render();
  }

  return { render, cambiarPeriodo };
})();
