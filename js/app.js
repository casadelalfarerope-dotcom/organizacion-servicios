// ============================================================
// app.js — Router principal y scaffold de la SPA
// ============================================================

const Toast = (() => {
  function show(msg, type = 'success') {
    const el = document.getElementById('toastMsg');
    if (!el) return;
    el.textContent = msg;
    el.className   = `toast-msg toast-${type} show`;
    setTimeout(() => el.classList.remove('show'), 3500);
  }
  return { ok: m => show(m, 'success'), error: m => show(m, 'error'), info: m => show(m, 'info') };
})();

const App = (() => {
  let _currentPage = '';
  let _param       = null;

  const NAV = {
    admin:       ['dashboard','servicios','miembros','usuarios','reportes'],
    organizador: ['dashboard','servicios','miembros','reportes'],
    multimedia:  ['dashboard','servicios'],
    servidor:    ['dashboard','mis-asignaciones'],
    miembro:     ['dashboard','mis-asignaciones'],
  };

  const NAV_LABELS = {
    dashboard:          { icon: '🏠', label: 'Inicio' },
    servicios:          { icon: '📅', label: 'Servicios' },
    miembros:           { icon: '👥', label: 'Miembros' },
    usuarios:           { icon: '🔑', label: 'Usuarios' },
    reportes:           { icon: '📊', label: 'Reportes' },
    'mis-asignaciones': { icon: '🎯', label: 'Mis asignaciones' },
  };

  function getPage() {
    const hash = window.location.hash.replace('#', '');
    const [page, param] = hash.split('/');
    return { page: page || 'dashboard', param: param || null };
  }

  function goto(page, param) {
    window.location.hash = param ? `#${page}/${param}` : `#${page}`;
    render();
  }

  async function render() {
    const { page, param } = getPage();
    _param = param;

    if (!Auth.isLoggedIn()) {
      renderShell(await LoginView.render(), false);
      LoginView.bind();
      return;
    }

    const user = Auth.getUser();
    const allowed = NAV[user.rol] || ['dashboard'];
    const activePage = allowed.includes(page) ? page : allowed[0];
    _currentPage = activePage;

    renderShell('', true, user, activePage);

    const content = document.getElementById('main-content');
    content.innerHTML = '<div class="loading-spinner"><div class="spinner-border text-primary"></div></div>';

    let html = '';
    try {
      switch (activePage) {
        case 'dashboard':
          html = await DashboardView.render(); break;
        case 'servicios':
          html = await ServiciosView.render(); break;
        case 'itinerario':
          ItinerarioView.setServicioId(param || _param);
          html = await ItinerarioView.render(); break;
        case 'miembros':
          html = await MiembrosView.render(); break;
        case 'usuarios':
          html = await UsuariosView.render(); break;
        case 'mis-asignaciones':
          html = await MisAsignacionesView.render(); break;
        case 'reportes':
          html = await ReportesView.render(); break;
        default:
          html = '<p class="text-muted">Página no encontrada.</p>';
      }
    } catch (e) {
      html = `<div class="alert alert-danger">${e.message}</div>`;
    }
    content.innerHTML = html;
  }

  function renderShell(bodyHTML, withNav, user, activePage) {
    const app = document.getElementById('app');

    if (!withNav) {
      app.innerHTML = bodyHTML;
      return;
    }

    const allowed = NAV[user.rol] || ['dashboard'];
    const navLinks = allowed.map(p => {
      const info = NAV_LABELS[p] || { icon: '•', label: p };
      const active = p === activePage ? 'active' : '';
      return `<a href="#${p}" class="nav-link ${active}" onclick="App.goto('${p}')">
        <span class="nav-icon">${info.icon}</span>
        <span class="nav-label">${info.label}</span>
      </a>`;
    }).join('');

    app.innerHTML = `
      <div class="app-layout">
        <!-- Sidebar -->
        <nav class="sidebar" id="sidebar">
          <div class="sidebar-header">
            <span class="sidebar-logo">✝</span>
            <span class="sidebar-title">${CONFIG.APP_NAME}</span>
          </div>
          <div class="sidebar-nav">${navLinks}</div>
          <div class="sidebar-footer">
            <div class="user-chip">
              <div class="user-avatar">${user.nombre[0].toUpperCase()}</div>
              <div class="user-info">
                <div class="user-name">${user.nombre}</div>
                <div class="user-role">${user.rol}</div>
              </div>
            </div>
            <button class="btn btn-sm btn-outline-danger w-100 mt-2" onclick="Auth.logout()">
              Cerrar sesión
            </button>
          </div>
        </nav>

        <!-- Main -->
        <div class="main-area">
          <header class="topbar d-md-none">
            <button class="btn btn-sm btn-outline-secondary" onclick="toggleSidebar()">☰</button>
            <span class="fw-bold">${CONFIG.APP_NAME}</span>
          </header>
          <main class="content-area" id="main-content">
            <!-- cargando -->
          </main>
        </div>
      </div>

      <!-- Toast -->
      <div id="toastMsg" class="toast-msg"></div>`;
  }

  function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
  }

  window.addEventListener('hashchange', render);
  window.addEventListener('load', render);

  return { render, goto };
})();
