// ============================================================
// views/login.js
// ============================================================

const LoginView = (() => {
  function render() {
    return `
      <div class="auth-wrapper">
        <div class="auth-card card shadow-sm">
          <div class="card-body p-4">
            <div class="text-center mb-4">
              <div class="app-icon mb-2">✝</div>
              <h4 class="fw-bold mb-0">${CONFIG.APP_NAME}</h4>
              <small class="text-muted">Inicia sesión para continuar</small>
            </div>
            <form id="loginForm" novalidate>
              <div class="mb-3">
                <label class="form-label">Correo electrónico</label>
                <input type="email" id="loginEmail" class="form-control" placeholder="tu@correo.com" required>
              </div>
              <div class="mb-3">
                <label class="form-label">Contraseña</label>
                <div class="input-group">
                  <input type="password" id="loginPassword" class="form-control" placeholder="••••••••" required>
                  <button class="btn btn-outline-secondary" type="button" id="togglePwd">👁</button>
                </div>
              </div>
              <div id="loginError" class="alert alert-danger d-none py-2"></div>
              <button type="submit" class="btn btn-primary w-100" id="loginBtn">
                Ingresar
              </button>
            </form>
          </div>
        </div>
      </div>`;
  }

  function bind() {
    document.getElementById('togglePwd').addEventListener('click', () => {
      const pwd = document.getElementById('loginPassword');
      pwd.type  = pwd.type === 'password' ? 'text' : 'password';
    });

    document.getElementById('loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn   = document.getElementById('loginBtn');
      const errEl = document.getElementById('loginError');
      const email = document.getElementById('loginEmail').value.trim();
      const pwd   = document.getElementById('loginPassword').value;

      btn.disabled    = true;
      btn.textContent = 'Verificando…';
      errEl.classList.add('d-none');

      try {
        await Auth.login(email, pwd);
        window.location.hash = '#dashboard';
        App.render();
      } catch (err) {
        errEl.textContent = err.message;
        errEl.classList.remove('d-none');
        btn.disabled    = false;
        btn.textContent = 'Ingresar';
      }
    });
  }

  return { render, bind };
})();
