// ============================================================
// views/miembros.js — Gestión de miembros (admin / organizador)
// ============================================================

const MiembrosView = (() => {
  async function render() {
    let miembros = [];
    try {
      miembros = await API.call('getMiembros');
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const filas = miembros.map(m => `<tr>
      <td>${m.nombre}</td>
      <td>${m.email || '—'}</td>
      <td>${m.telefono || '—'}</td>
      <td>${m.grupos || '—'}</td>
      <td>
        <button class="btn btn-sm btn-outline-secondary me-1" onclick="MiembrosView.editar('${m.id}')">✎</button>
        <button class="btn btn-sm btn-outline-danger" onclick="MiembrosView.eliminar('${m.id}')">✕</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted">Sin miembros registrados</td></tr>';

    return `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="page-title mb-0">Miembros / Servidores</h4>
        <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#modalMiembro"
          onclick="MiembrosView.prepararNuevo()">+ Nuevo miembro</button>
      </div>

      <div class="table-responsive">
        <table class="table table-hover">
          <thead><tr><th>Nombre</th><th>Correo</th><th>Teléfono</th><th>Grupos</th><th>Acciones</th></tr></thead>
          <tbody>${filas}</tbody>
        </table>
      </div>

      <!-- Modal -->
      <div class="modal fade" id="modalMiembro" tabindex="-1">
        <div class="modal-dialog"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="modalMiembroTitulo">Nuevo miembro</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <input type="hidden" id="mId">
            <div class="row g-2 mb-2">
              <div class="col">
                <label class="form-label">Nombre *</label>
                <input type="text" id="mNombre" class="form-control">
              </div>
              <div class="col">
                <label class="form-label">Teléfono</label>
                <input type="tel" id="mTelefono" class="form-control">
              </div>
            </div>
            <div class="mb-2">
              <label class="form-label">Correo electrónico</label>
              <input type="email" id="mEmail" class="form-control">
            </div>
            <div class="mb-2">
              <label class="form-label">Grupos (separados por coma)</label>
              <input type="text" id="mGrupos" class="form-control" placeholder="alabanza, multimedia, ujieres">
            </div>
            <div class="mb-2">
              <label class="form-label">Notas</label>
              <textarea id="mNotas" class="form-control" rows="2"></textarea>
            </div>
            <hr>
            <p class="small text-muted mb-1">Crear cuenta de acceso (opcional)</p>
            <div class="row g-2">
              <div class="col">
                <label class="form-label">Contraseña</label>
                <input type="password" id="mPassword" class="form-control" placeholder="Dejar vacío si ya existe">
              </div>
              <div class="col">
                <label class="form-label">Rol en la app</label>
                <select id="mRol" class="form-select">
                  <option value="miembro">Miembro (base)</option>
                  <option value="servidor">Servidor</option>
                  <option value="multimedia">Multimedia</option>
                  <option value="organizador">Organizador</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
            </div>
            <div id="mError" class="alert alert-danger d-none py-2 mt-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="MiembrosView.guardar()">Guardar</button>
          </div>
        </div></div>
      </div>`;
  }

  function prepararNuevo() {
    ['mId','mNombre','mEmail','mTelefono','mGrupos','mNotas','mPassword'].forEach(id =>
      document.getElementById(id).value = '');
    document.getElementById('mRol').value = 'miembro';
    document.getElementById('modalMiembroTitulo').textContent = 'Nuevo miembro';
    document.getElementById('mError').classList.add('d-none');
  }

  async function editar(id) {
    try {
      const m = await API.call('getMiembro', { id });
      document.getElementById('mId').value       = m.id;
      document.getElementById('mNombre').value   = m.nombre;
      document.getElementById('mEmail').value    = m.email;
      document.getElementById('mTelefono').value = m.telefono;
      document.getElementById('mGrupos').value   = m.grupos;
      document.getElementById('mNotas').value    = m.notas;
      document.getElementById('mPassword').value = '';
      document.getElementById('modalMiembroTitulo').textContent = 'Editar miembro';
      document.getElementById('mError').classList.add('d-none');
      new bootstrap.Modal(document.getElementById('modalMiembro')).show();
    } catch (e) { Toast.error(e.message); }
  }

  async function guardar() {
    const id  = document.getElementById('mId').value;
    const errEl = document.getElementById('mError');
    errEl.classList.add('d-none');
    const body = {
      nombre:   document.getElementById('mNombre').value.trim(),
      email:    document.getElementById('mEmail').value.trim(),
      telefono: document.getElementById('mTelefono').value.trim(),
      grupos:   document.getElementById('mGrupos').value.trim(),
      notas:    document.getElementById('mNotas').value.trim(),
      password: document.getElementById('mPassword').value,
      rol_app:  document.getElementById('mRol').value,
    };
    if (!body.nombre) { errEl.textContent = 'El nombre es requerido'; errEl.classList.remove('d-none'); return; }
    try {
      if (id) { body.id = id; await API.call('actualizarMiembro', body); }
      else     { await API.call('crearMiembro', body); }
      bootstrap.Modal.getInstance(document.getElementById('modalMiembro')).hide();
      Toast.ok('Miembro guardado');
      App.render();
    } catch (e) { errEl.textContent = e.message; errEl.classList.remove('d-none'); }
  }

  async function eliminar(id) {
    if (!confirm('¿Eliminar este miembro?')) return;
    try {
      await API.call('eliminarMiembro', { id });
      Toast.ok('Miembro eliminado');
      App.render();
    } catch (e) { Toast.error(e.message); }
  }

  return { render, prepararNuevo, editar, guardar, eliminar };
})();
