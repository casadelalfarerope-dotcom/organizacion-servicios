// ============================================================
// auth.js — Gestión de sesión en el frontend
// ============================================================

const Auth = (() => {
  let _user = null;

  function getUser() {
    if (_user) return _user;
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  }

  function isLoggedIn() {
    return !!localStorage.getItem('token');
  }

  async function login(email, password) {
    const data = await API.call('login', { email, password });
    if (!data.token) throw new Error('Credenciales inválidas');
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.usuario));
    _user = data.usuario;
    return data.usuario;
  }

  function logout() {
    const token = localStorage.getItem('token');
    if (token) API.call('logout', { token }).catch(() => {});
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    _user = null;
    window.location.hash = '#login';
    App.render();
  }

  function hasRole(...roles) {
    const u = getUser();
    return u && roles.includes(u.rol);
  }

  return { login, logout, getUser, isLoggedIn, hasRole };
})();
