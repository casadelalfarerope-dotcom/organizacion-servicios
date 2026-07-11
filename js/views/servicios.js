// ============================================================
// views/servicios.js — Lista mensual de servicios
// ============================================================

const ServiciosView = (() => {
  const hoy  = new Date();
  let _anio  = hoy.getFullYear();
  let _mes   = hoy.getMonth() + 1;

  async function render() {
    const isOrg = Auth.hasRole('admin', 'organizador');
    let servicios = [];
    try {
      servicios = await API.call('getServiciosPorMes', { anio: _anio, mes: _mes });
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio',
                   'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

    const filas = servicios.map(s => {
      const fecha = parseDate(s.fecha).toLocaleDateString('es-PE', {weekday:'long',day:'numeric',month:'long'});
      const badge = s.estado === 'publicado'
        ? '<span class="badge bg-success">Publicado</span>'
        : '<span class="badge bg-warning text-dark">Borrador</span>';
      const acciones = isOrg ? `
        <button class="btn btn-sm btn-outline-primary me-1" onclick="App.goto('itinerario','${s.id}')">Ver</button>
        <button class="btn btn-sm btn-outline-secondary me-1" onclick="ServiciosView.editar('${s.id}')">Editar</button>
        <button class="btn btn-sm btn-outline-danger" onclick="ServiciosView.eliminar('${s.id}')">✕</button>`
        : `<button class="btn btn-sm btn-outline-primary" onclick="App.goto('itinerario','${s.id}')">Ver itinerario</button>`;
      return `<tr>
        <td>${fecha}</td>
        <td><span class="badge bg-secondary">${s.tipo}</span></td>
        <td>${s.tema || '—'}</td>
        <td>${badge}</td>
        <td>${acciones}</td>
      </tr>`;
    }).join('') || '<tr><td colspan="5" class="text-center text-muted">Sin servicios este mes</td></tr>';

    const btnPublicar = isOrg ? `
      <button class="btn btn-success" onclick="ServiciosView.publicarMes()">
        📢 Publicar mes
      </button>` : '';

    const btnNuevo = isOrg ? `
      <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#modalServicio" onclick="ServiciosView.prepararNuevo()">
        + Nuevo servicio
      </button>` : '';

    return `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="page-title mb-0">Servicios</h4>
        <div class="d-flex gap-2">${btnPublicar}${btnNuevo}</div>
      </div>

      <!-- Navegador de mes -->
      <div class="d-flex align-items-center gap-3 mb-3">
        <button class="btn btn-sm btn-outline-secondary" onclick="ServiciosView.cambiarMes(-1)">◀</button>
        <strong>${meses[_mes-1]} ${_anio}</strong>
        <button class="btn btn-sm btn-outline-secondary" onclick="ServiciosView.cambiarMes(1)">▶</button>
      </div>

      <div class="table-responsive">
        <table class="table table-hover">
          <thead><tr><th>Fecha</th><th>Tipo</th><th>Tema</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>

      <!-- Modal nuevo/editar servicio -->
      <div class="modal fade" id="modalServicio" tabindex="-1">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="modalServicioTitulo">Nuevo servicio</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
              <input type="hidden" id="srvId">
              <div class="mb-3">
                <label class="form-label">Fecha *</label>
                <input type="date" id="srvFecha" class="form-control" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Tipo</label>
                <select id="srvTipo" class="form-select">
                  <option>Dominical</option><option>Miércoles</option>
                  <option>Viernes</option><option>Especial</option><option>Otro</option>
                </select>
              </div>
              <div class="mb-3">
                <label class="form-label">Tema / Título</label>
                <input type="text" id="srvTema" class="form-control" placeholder="Tema del mensaje">
              </div>
              <div class="mb-3">
                <label class="form-label">Descripción</label>
                <textarea id="srvDesc" class="form-control" rows="2"></textarea>
              </div>
              <div id="srvError" class="alert alert-danger d-none py-2"></div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
              <button class="btn btn-primary" onclick="ServiciosView.guardar()">Guardar</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function cambiarMes(delta) {
    _mes += delta;
    if (_mes > 12) { _mes = 1;  _anio++; }
    if (_mes < 1)  { _mes = 12; _anio--; }
    App.render();
  }

  function prepararNuevo() {
    document.getElementById('srvId').value    = '';
    document.getElementById('srvFecha').value = '';
    document.getElementById('srvTema').value  = '';
    document.getElementById('srvDesc').value  = '';
    document.getElementById('modalServicioTitulo').textContent = 'Nuevo servicio';
    document.getElementById('srvError').classList.add('d-none');
  }

  async function editar(id) {
    try {
      const s = await API.call('getItinerario', { id });
      const srv = s.servicio;
      document.getElementById('srvId').value    = srv.id;
      document.getElementById('srvFecha').value = srv.fecha.split('T')[0];
      document.getElementById('srvTema').value  = srv.tema;
      document.getElementById('srvDesc').value  = srv.descripcion;
      document.getElementById('srvTipo').value  = srv.tipo;
      document.getElementById('modalServicioTitulo').textContent = 'Editar servicio';
      new bootstrap.Modal(document.getElementById('modalServicio')).show();
    } catch (e) { Toast.error(e.message); }
  }

  async function guardar() {
    const id    = document.getElementById('srvId').value;
    const body  = {
      fecha:       document.getElementById('srvFecha').value,
      tipo:        document.getElementById('srvTipo').value,
      tema:        document.getElementById('srvTema').value,
      descripcion: document.getElementById('srvDesc').value,
    };
    const errEl = document.getElementById('srvError');
    errEl.classList.add('d-none');
    try {
      if (id) { body.id = id; await API.call('actualizarServicio', body); }
      else     { await API.call('crearServicio', body); }
      bootstrap.Modal.getInstance(document.getElementById('modalServicio')).hide();
      Toast.ok('Servicio guardado');
      App.render();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('d-none');
    }
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este servicio?')) return;
    try {
      await API.call('eliminarServicio', { id });
      Toast.ok('Servicio eliminado');
      App.render();
    } catch (e) { Toast.error(e.message); }
  }

  async function publicarMes() {
    if (!confirm(`¿Publicar todos los borradores de ${_mes}/${_anio}? Se notificará a los asignados.`)) return;
    try {
      const r = await API.call('publicarMes', { anio: _anio, mes: _mes });
      Toast.ok(`${r.publicados} servicio(s) publicados y notificados`);
      App.render();
    } catch (e) { Toast.error(e.message); }
  }

  return { render, cambiarMes, prepararNuevo, editar, guardar, eliminar, publicarMes };
})();
