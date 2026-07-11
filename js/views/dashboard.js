// ============================================================
// views/dashboard.js
// ============================================================

const DashboardView = (() => {
  async function render() {
    const user = Auth.getUser();
    const hoy  = new Date();
    const mes  = hoy.getMonth() + 1;
    const anio = hoy.getFullYear();

    let statsHTML = '';
    let proximosHTML = '';

    try {
      const servicios = await API.call('getServiciosPorMes', { anio, mes });
      const proximos  = servicios
        .filter(s => parseDate(s.fecha) >= hoy)
        .slice(0, 3);

      if (Auth.hasRole('admin', 'organizador')) {
        const frecuencia = await API.call('getFrecuenciaResumen', { anio, mes });
        const top3 = frecuencia.slice(0, 3);
        statsHTML = `
          <div class="col-md-4">
            <div class="stat-card card text-center p-3">
              <div class="stat-num">${servicios.length}</div>
              <div class="stat-label">Servicios este mes</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="stat-card card text-center p-3">
              <div class="stat-num">${servicios.filter(s=>s.estado==='publicado').length}</div>
              <div class="stat-label">Publicados</div>
            </div>
          </div>
          <div class="col-md-4">
            <div class="stat-card card text-center p-3">
              <div class="stat-num">${servicios.filter(s=>s.estado==='borrador').length}</div>
              <div class="stat-label">Borradores</div>
            </div>
          </div>`;
      }

      const tarjetas = proximos.map(s => {
        const fecha = parseDate(s.fecha).toLocaleDateString('es-PE', { weekday:'long', day:'numeric', month:'long' });
        const badge = s.estado === 'publicado'
          ? '<span class="badge bg-success">Publicado</span>'
          : '<span class="badge bg-warning text-dark">Borrador</span>';
        return `
          <div class="col-md-4">
            <div class="card h-100 shadow-sm hoverable" onclick="App.goto('itinerario','${s.id}')">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <span class="badge bg-primary">${s.tipo}</span>${badge}
                </div>
                <p class="fw-semibold mb-1">${s.tema || '(sin tema)'}</p>
                <small class="text-muted">${fecha}</small>
              </div>
            </div>
          </div>`;
      }).join('');

      proximosHTML = tarjetas || '<p class="text-muted">No hay servicios próximos.</p>';
    } catch (e) {
      proximosHTML = `<p class="text-danger">${e.message}</p>`;
    }

    // Mis asignaciones para el servidor
    let misAsigHTML = '';
    if (Auth.hasRole('servidor', 'multimedia')) {
      try {
        const mis = await API.call('getMisAsignaciones');
        const hoyTs = hoy.getTime();
        const proximas = mis
          .filter(a => a.servicio && parseDate(a.servicio.fecha).getTime() >= hoyTs)
          .slice(0, 5);

        const filas = proximas.map(a => {
          const fecha = parseDate(a.servicio.fecha).toLocaleDateString('es-PE', {day:'numeric',month:'short'});
          const badge = a.confirmado === 'confirmado' ? 'bg-success'
                       : a.confirmado === 'rechazado' ? 'bg-danger' : 'bg-warning text-dark';
          return `<tr>
            <td>${fecha}</td>
            <td>${a.servicio.tema || a.servicio.tipo}</td>
            <td>${a.rol_servicio}</td>
            <td><span class="badge ${badge}">${a.confirmado}</span></td>
            <td>
              ${a.confirmado === 'pendiente'
                ? `<button class="btn btn-sm btn-outline-primary" onclick="App.goto('mis-asignaciones')">Confirmar</button>`
                : '—'}
            </td>
          </tr>`;
        }).join('') || '<tr><td colspan="5" class="text-muted text-center">Sin asignaciones próximas</td></tr>';

        misAsigHTML = `
          <section class="mt-4">
            <h5 class="section-title">Mis próximas asignaciones</h5>
            <div class="table-responsive">
              <table class="table table-hover table-sm">
                <thead><tr><th>Fecha</th><th>Servicio</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
                <tbody>${filas}</tbody>
              </table>
            </div>
          </section>`;
      } catch (_) {}
    }

    return `
      <h4 class="page-title">Bienvenido, ${user.nombre} 👋</h4>
      ${statsHTML ? `<div class="row g-3 mb-4">${statsHTML}</div>` : ''}
      <section>
        <h5 class="section-title">Próximos servicios</h5>
        <div class="row g-3">${proximosHTML}</div>
      </section>
      ${misAsigHTML}`;
  }

  return { render };
})();
