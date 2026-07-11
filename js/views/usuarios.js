// ============================================================
// views/usuarios.js — Gestión de usuarios (solo admin)
// ============================================================

const UsuariosView = (() => {
  const ROLES = ['miembro', 'servidor', 'multimedia', 'organizador', 'admin'];
  const ROLE_LABELS = {
    miembro:     { badge: 'bg-secondary', label: 'Miembro' },
    servidor:    { badge: 'bg-info text-dark', label: 'Servidor' },
    multimedia:  { badge: 'bg-warning text-dark', label: 'Multimedia' },
    organizador: { badge: 'bg-primary', label: 'Organizador' },
    admin:       { badge: 'bg-danger', label: 'Administrador' },
  };

  async function render() {
    let usuarios = [];
    try {
      usuarios = await API.call('getUsuarios');
    } catch (e) {
      return `<p class="text-danger">${e.message}</p>`;
    }

    const filas = usuarios.map(u => {
      const r = ROLE_LABELS[u.rol] || { badge: 'bg-secondary', label: u.rol };
      const estadoBadge = u.activo
        ? '<span class="badge bg-success">Activo</span>'
        : '<span class="badge bg-secondary">Inactivo</span>';
      return `<tr>
        <td>
          <div class="fw-semibold">${u.nombre}</div>
          <small class="text-muted">${u.email}</small>
        </td>
        <td><span class="badge ${r.badge}">${r.label}</span></td>
        <td>${estadoBadge}</td>
        <td>
          <button class="btn btn-sm btn-outline-secondary me-1"
            onclick="UsuariosView.abrirEditar('${u.email}','${u.nombre}','${u.rol}')">
            Editar rol
          </button>
          <button class="btn btn-sm btn-outline-secondary"
            onclick="UsuariosView.abrirPassword('${u.email}','${u.nombre}')">
            Contraseña
          </button>
        </td>
      </tr>`;
    }).join('') || '<tr><td colspan="4" class="text-center text-muted">Sin usuarios registrados</td></tr>';

    return `
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h4 class="page-title mb-0">Usuarios del sistema</h4>
      </div>

      <div class="alert alert-info py-2 small mb-3">
        Los usuarios se crean desde <strong>Miembros</strong> al asignar correo y contraseña.
        Aquí puedes cambiar roles y contraseñas.
      </div>

      <div class="table-responsive">
        <table class="table table-hover">
          <thead>
            <tr>
              <th>Nombre / Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>

      <!-- Modal editar rol -->
      <div class="modal fade" id="modalRol" tabindex="-1">
        <div class="modal-dialog modal-sm"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Cambiar rol</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p class="mb-2 text-muted" id="rolNombre"></p>
            <input type="hidden" id="rolEmail">
            <label class="form-label fw-semibold">Nuevo rol</label>
            <select id="rolSelect" class="form-select">
              ${ROLES.map(r => `<option value="${r}">${ROLE_LABELS[r]?.label || r}</option>`).join('')}
            </select>
            <div id="rolError" class="alert alert-danger d-none py-2 mt-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="UsuariosView.guardarRol()">Guardar</button>
          </div>
        </div></div>
      </div>

      <!-- Modal contraseña -->
      <div class="modal fade" id="modalPass" tabindex="-1">
        <div class="modal-dialog modal-sm"><div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Resetear contraseña</h5>
            <button class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <p class="mb-2 text-muted" id="passNombre"></p>
            <input type="hidden" id="passEmail">
            <label class="form-label fw-semibold">Nueva contraseña</label>
            <input type="password" id="passNueva" class="form-control" placeholder="Mínimo 6 caracteres">
            <div id="passError" class="alert alert-danger d-none py-2 mt-2"></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-primary" onclick="UsuariosView.guardarPassword()">Guardar</button>
          </div>
        </div></div>
      </div>`;
  }

  function abrirEditar(email, nombre, rolActual) {
    document.getElementById('rolEmail').value = email;
    document.getElementById('rolNombre').textContent = nombre + ' — ' + email;
    document.getElementById('rolSelect').value = rolActual;
    document.getElementById('rolError').classList.add('d-none');
    new bootstrap.Modal(document.getElementById('modalRol')).show();
  }

  async function guardarRol() {
    const email = document.getElementById('rolEmail').value;
    const rol   = document.getElementById('rolSelect').value;
    const errEl = document.getElementById('rolError');
    errEl.classList.add('d-none');
    try {
      await API.call('actualizarRolUsuario', { email, rol });
      bootstrap.Modal.getInstance(document.getElementById('modalRol')).hide();
      Toast.ok('Rol actualizado');
      App.render();
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('d-none');
    }
  }

  function abrirPassword(email, nombre) {
    document.getElementById('passEmail').value = email;
    document.getElementById('passNombre').textContent = nombre + ' — ' + email;
    document.getElementById('passNueva').value = '';
    document.getElementById('passError').classList.add('d-none');
    new bootstrap.Modal(document.getElementById('modalPass')).show();
  }

  async function guardarPassword() {
    const email = document.getElementById('passEmail').value;
    const pass  = document.getElementById('passNueva').value;
    const errEl = document.getElementById('passError');
    errEl.classList.add('d-none');
    if (pass.length < 6) {
      errEl.textContent = 'La contraseña debe tener al menos 6 caracteres';
      errEl.classList.remove('d-none');
      return;
    }
    try {
      await API.call('resetPassword', { email, newPassword: pass });
      bootstrap.Modal.getInstance(document.getElementById('modalPass')).hide();
      Toast.ok('Contraseña actualizada');
    } catch (e) {
      errEl.textContent = e.message;
      errEl.classList.remove('d-none');
    }
  }

  return { render, abrirEditar, guardarRol, abrirPassword, guardarPassword };
})();
