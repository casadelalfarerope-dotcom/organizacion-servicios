// ============================================================
// views/itinerario.js — Detalle completo de un servicio
// ============================================================

const ItinerarioView = (() => {
  let _servicioId = null;
  let _data       = null;

  function setServicioId(id) { _servicioId = id; }

  async function render() {
    if (!_servicioId) return '<p class="text-muted">Selecciona un servicio.</p>';
    const user  = Auth.getUser();
    const isOrg = Auth.hasRole('admin', 'organizador');

    try {
      _data = await API.call('getItinerario', { id: _servicioId });
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const { servicio, asignaciones, especiales } = _data;
    const fecha = new Date(servicio.fecha).toLocaleDateString('es-PE', {
      weekday:'long', day:'numeric', month:'long', year:'numeric'
    });
    const badge = servicio.estado === 'publicado'
      ? '<span class="badge bg-success ms-2">Publicado</span>'
      : '<span class="badge bg-warning text-dark ms-2">Borrador</span>';

    // Agrupar asignaciones por rol
    const grupos = {};
    asignaciones.forEach(a => {
      if (!grupos[a.rol_servicio]) grupos[a.rol_servicio] = [];
      grupos[a.rol_servicio].push(a);
    });

    const rolesHTML = Object.entries(grupos).map(([rol, asigs]) => {
      const personas = asigs.map(a => {
        const confBadge = a.confirmado === 'confirmado' ? '✅'
                        : a.confirmado === 'rechazado'  ? '❌' : '⏳';
        const versiculo = a.versiculo
          ? `<div class="text-muted small mt-1">📖 "${a.versiculo}"</div>` : '';
        const recursos  = a.recursos_nota
          ? `<div class="text-muted small">📎 ${a.recursos_nota}</div>` : '';
        const btnReemp  = isOrg
          ? `<button class="btn btn-xs btn-outline-warning ms-2"
               onclick="ItinerarioView.solicitarReemplazo('${a.id}','${a.nombre_miembro}')">
               Reemplazo</button>` : '';
        return `<div class="asignado-item d-flex align-items-start gap-2 py-1">
          <span class="conf-icon">${confBadge}</span>
          <div class="flex-grow-1">
            <strong>${a.nombre_miembro}</strong>${btnReemp}
            ${versiculo}${recursos}
          </div>
        </div>`;
      }).join('');

      const btnAgregar = isOrg
        ? `<button class="btn btn-sm btn-outline-primary mt-2"
             onclick="ItinerarioView.agregarAsignacion('${rol}')">+ Asignar</button>` : '';

      return `<div class="rol-block card mb-2">
        <div class="card-body py-2 px-3">
          <div class="d-flex align-items-center gap-2 mb-1">
            <span class="rol-icon">🎯</span>
            <strong>${rol}</strong>
          </div>
          ${personas}
          ${btnAgregar}
        </div>
      </div>`;
    }).join('');

    const btnNuevoRol = isOrg ? `
      <button class="btn btn-outline-secondary btn-sm" onclick="ItinerarioView.agregarAsignacion('')">
        + Agregar rol
      </button>` : '';

    // Especiales
    const especialesHTML = especiales.map(e => {
      const matLink = e.url_material
        ? `<a href="${e.url_material}" target="_blank" class="btn btn-xs btn-outline-info ms-2">📥 Material</a>` : '';
      const btnEdit = Auth.hasRole('admin','organizador','multimedia')
        ? `<button class="btn btn-xs btn-outline-secondary ms-1"
             onclick="ItinerarioView.editarEspecial('${e.id}')">✎</button>` : '';
      const btnDel  = isOrg
        ? `<button class="btn btn-xs btn-outline-danger ms-1"
             onclick="ItinerarioView.eliminarEspecial('${e.id}')">✕</button>` : '';
      return `<div class="especial-item d-flex align-items-center gap-2 py-1">
        <span>${e.tipo === 'musica' ? '🎵' : e.tipo === 'video' ? '🎬' : '⭐'}</span>
        <div class="flex-grow-1">
          <strong>${e.nombre}</strong>
          ${e.interprete ? `<span class="text-muted ms-1">— ${e.interprete}</span>` : ''}
          ${e.notas      ? `<div class="text-muted small">${e.notas}</div>` : ''}
        </div>
        ${matLink}${btnEdit}${btnDel}
      </div>`;
    }).join('') || '<p class="text-muted small mb-0">Sin especiales registrados.</p>';

    const btnEspecial = Auth.hasRole('admin','organizador','multimedia') ? `
      <button class="btn btn-sm btn-outline-secondary mt-2"
        data-bs-toggle="modal" data-bs-target="#modalEspecial"
        onclick="ItinerarioView.prepararEspecial()">+ Agregar especial</button>` : '';

    const btnRecordatorio = isOrg ? `
      <button class="btn btn-outline-warning btn-sm"
        onclick="ItinerarioView.enviarRecordatorios()">⏰ Recordatorios</button>` : '';

    return `
      <div class="d-flex align-items-center gap-2 mb-1">
        <button class="btn btn-sm btn-outline-secondary" onclick="App.goto('servicios')">← Volver</button>
        <h4 class="page-title mb-0">${servicio.tipo}${badge}</h4>
      </div>
      <p class="text-muted mb-3">${fecha}</p>
      ${servicio.tema ? `<h5>${servicio.tema}</h5>` : ''}
      ${servicio.descripcion ? `<p>${servicio.descripcion}</p>` : ''}

      <div class="row g-3">
        <!-- Asignaciones -->
        <div class="col-lg-6">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h5 class="section-title mb-0">Participantes</h5>
            <div class="d-flex gap-1">${btnNuevoRol}${btnRecordatorio}</div>
          </div>
          ${rolesHTML || '<p class="text-muted">Sin asignaciones aún.</p>'}
        </div>

        <!-- Especiales -->
        <div class="col-lg-6">
          <h5 class="section-title">Especiales</h5>
          <div class="card"><div class="card-body">
            ${especialesHTML}
            ${btnEspecial}
          </div></div>
        </div>
      </div>

      <!-- Modal asignar miembro -->
      <div class="modal fade" id="modalAsignar" tabindex="-1">
        <div class="modal-dialog"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Asignar servidor</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <label class="form-label">Rol en el servicio</label>
              <input type="text" id="asigRol" class="form-control" list="rolesDatalist"
                placeholder="Selecciona o escribe un rol">
              <datalist id="rolesDatalist"></datalist>
            </div>
            <div class="mb-3">
              <label class="form-label">Servidor</label>
              <select id="asigMiembro" class="form-select">
                <option value="">— Seleccionar —</option>
              </select>
            </div>
            <div id="asigError" class="alert alert-danger d-none py-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="ItinerarioView.guardarAsignacion()">Asignar</button>
          </div>
        </div></div>
      </div>

      <!-- Modal reemplazo -->
      <div class="modal fade" id="modalReemplazo" tabindex="-1">
        <div class="modal-dialog"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Gestionar reemplazo</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p>Reemplazando a: <strong id="rempNombreOriginal"></strong></p>
            <input type="hidden" id="rempAsigId">
            <div class="mb-3">
              <label class="form-label">Nuevo servidor</label>
              <select id="rempMiembro" class="form-select">
                <option value="">— Seleccionar —</option>
              </select>
            </div>
            <div class="mb-3">
              <label class="form-label">Motivo</label>
              <input type="text" id="rempMotivo" class="form-control" placeholder="Enfermedad, viaje…">
            </div>
            <div id="rempError" class="alert alert-danger d-none py-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="ItinerarioView.confirmarReemplazo()">Confirmar</button>
          </div>
        </div></div>
      </div>

      <!-- Modal especial -->
      <div class="modal fade" id="modalEspecial" tabindex="-1">
        <div class="modal-dialog"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="modalEspecialTitulo">Agregar especial</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="hidden" id="espId">
            <div class="mb-2">
              <label class="form-label">Nombre *</label>
              <input type="text" id="espNombre" class="form-control" placeholder="Nombre del especial">
            </div>
            <div class="row g-2 mb-2">
              <div class="col">
                <label class="form-label">Tipo</label>
                <select id="espTipo" class="form-select">
                  <option value="musica">Música 🎵</option>
                  <option value="video">Video 🎬</option>
                  <option value="otro">Otro ⭐</option>
                </select>
              </div>
              <div class="col">
                <label class="form-label">Intérprete</label>
                <input type="text" id="espInterprete" class="form-control">
              </div>
            </div>
            <div class="mb-2">
              <label class="form-label">URL del material (Drive/YouTube)</label>
              <input type="url" id="espUrl" class="form-control" placeholder="https://…">
            </div>
            <div class="mb-2">
              <label class="form-label">Notas</label>
              <textarea id="espNotas" class="form-control" rows="2"></textarea>
            </div>
            <div id="espError" class="alert alert-danger d-none py-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="ItinerarioView.guardarEspecial()">Guardar</button>
          </div>
        </div></div>
      </div>`;
  }

  async function agregarAsignacion(rolPrevio) {
    try {
      const [miembros, roles] = await Promise.all([
        API.call('getMiembros'),
        API.call('getRolesServicio'),
      ]);
      const sel = document.getElementById('asigMiembro');
      sel.innerHTML = '<option value="">— Seleccionar —</option>' +
        miembros.map(m => `<option value="${m.id}">${m.nombre}</option>`).join('');

      const dl = document.getElementById('rolesDatalist');
      dl.innerHTML = roles.map(r => `<option value="${r.nombre}">`).join('');

      document.getElementById('asigRol').value = rolPrevio || '';
      document.getElementById('asigError').classList.add('d-none');
      new bootstrap.Modal(document.getElementById('modalAsignar')).show();
    } catch (e) { Toast.error(e.message); }
  }

  async function guardarAsignacion() {
    const rol       = document.getElementById('asigRol').value.trim();
    const miembro   = document.getElementById('asigMiembro').value;
    const errEl     = document.getElementById('asigError');
    errEl.classList.add('d-none');
    if (!rol || !miembro) {
      errEl.textContent = 'Completa todos los campos';
      errEl.classList.remove('d-none'); return;
    }
    try {
      await API.call('crearAsignacion', { servicio_id: _servicioId, miembro_id: miembro, rol_servicio: rol });
      bootstrap.Modal.getInstance(document.getElementById('modalAsignar')).hide();
      Toast.ok('Asignado correctamente');
      App.render();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('d-none');
    }
  }

  async function solicitarReemplazo(asigId, nombreOriginal) {
    const miembros = await API.call('getMiembros');
    const sel = document.getElementById('rempMiembro');
    sel.innerHTML = '<option value="">— Seleccionar —</option>' +
      miembros.map(m => `<option value="${m.id}">${m.nombre}</option>`).join('');
    document.getElementById('rempAsigId').value           = asigId;
    document.getElementById('rempNombreOriginal').textContent = nombreOriginal;
    document.getElementById('rempMotivo').value           = '';
    document.getElementById('rempError').classList.add('d-none');
    new bootstrap.Modal(document.getElementById('modalReemplazo')).show();
  }

  async function confirmarReemplazo() {
    const asigId  = document.getElementById('rempAsigId').value;
    const nuevo   = document.getElementById('rempMiembro').value;
    const motivo  = document.getElementById('rempMotivo').value;
    const errEl   = document.getElementById('rempError');
    errEl.classList.add('d-none');
    if (!nuevo) { errEl.textContent = 'Selecciona un servidor'; errEl.classList.remove('d-none'); return; }
    try {
      await API.call('crearReemplazo', { asignacion_id: asigId, reemplazado_por: nuevo, motivo });
      bootstrap.Modal.getInstance(document.getElementById('modalReemplazo')).hide();
      Toast.ok('Reemplazo registrado y notificado');
      App.render();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('d-none');
    }
  }

  function prepararEspecial() {
    ['espId','espNombre','espInterprete','espUrl','espNotas'].forEach(id =>
      document.getElementById(id).value = '');
    document.getElementById('espTipo').value = 'musica';
    document.getElementById('modalEspecialTitulo').textContent = 'Agregar especial';
    document.getElementById('espError').classList.add('d-none');
  }

  async function editarEspecial(id) {
    const esp = (_data?.especiales || []).find(e => e.id === id);
    if (!esp) return;
    document.getElementById('espId').value         = esp.id;
    document.getElementById('espNombre').value     = esp.nombre;
    document.getElementById('espTipo').value       = esp.tipo;
    document.getElementById('espInterprete').value = esp.interprete;
    document.getElementById('espUrl').value        = esp.url_material;
    document.getElementById('espNotas').value      = esp.notas;
    document.getElementById('modalEspecialTitulo').textContent = 'Editar especial';
    new bootstrap.Modal(document.getElementById('modalEspecial')).show();
  }

  async function guardarEspecial() {
    const id    = document.getElementById('espId').value;
    const body  = {
      servicio_id:  _servicioId,
      nombre:       document.getElementById('espNombre').value.trim(),
      tipo:         document.getElementById('espTipo').value,
      interprete:   document.getElementById('espInterprete').value,
      url_material: document.getElementById('espUrl').value,
      notas:        document.getElementById('espNotas').value,
    };
    const errEl = document.getElementById('espError');
    errEl.classList.add('d-none');
    if (!body.nombre) { errEl.textContent = 'El nombre es requerido'; errEl.classList.remove('d-none'); return; }
    try {
      if (id) { body.id = id; await API.call('actualizarEspecial', body); }
      else     { await API.call('crearEspecial', body); }
      bootstrap.Modal.getInstance(document.getElementById('modalEspecial')).hide();
      Toast.ok('Especial guardado');
      App.render();
    } catch (e) { errEl.textContent = e.message; errEl.classList.remove('d-none'); }
  }

  async function eliminarEspecial(id) {
    if (!confirm('¿Eliminar este especial?')) return;
    try {
      await API.call('eliminarEspecial', { id });
      Toast.ok('Eliminado');
      App.render();
    } catch (e) { Toast.error(e.message); }
  }

  async function enviarRecordatorios() {
    if (!confirm('¿Enviar recordatorio por correo a los pendientes de confirmación?')) return;
    try {
      await API.call('enviarRecordatorios', { servicio_id: _servicioId });
      Toast.ok('Recordatorios enviados');
    } catch (e) { Toast.error(e.message); }
  }

  return { render, setServicioId, agregarAsignacion, guardarAsignacion,
           solicitarReemplazo, confirmarReemplazo,
           prepararEspecial, editarEspecial, guardarEspecial, eliminarEspecial,
           enviarRecordatorios };
})();
