/* =========================================================
   auth.js - Login, logout and role-based access control.
   Session is kept in sessionStorage (cleared when the tab closes).
   ========================================================= */

const Auth = (() => {
  const SESSION_KEY = 'medicare_session';

  // Which pages each role may open
  const PAGE_ACCESS = {
    owner: [
      'dashboard.html', 'medicines.html', 'batches.html', 'suppliers.html',
      'purchases.html', 'sales.html', 'alerts.html', 'reports.html', 'users.html'
    ],
    salesman: [
      'dashboard.html', 'sales.html', 'medicines.html', 'alerts.html'
    ]
  };

  // Salesman can view medicines and sell, but not edit/delete master data
  const READ_ONLY_FOR_SALESMAN = ['medicines.html'];

  async function login(username, password) {
    await DB.seed();
    const user = DB.getAll('users').find(u => u.username === username.trim());
    if (!user) return { ok: false, message: 'Invalid username or password.' };

    const hash = await DB.hashPassword(password, user.salt);
    if (hash !== user.passwordHash) return { ok: false, message: 'Invalid username or password.' };

    const session = { id: user.id, username: user.username, name: user.name, role: user.role };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  }

  function getSession() {
    try {
      return JSON.parse(sessionStorage.getItem(SESSION_KEY));
    } catch (e) {
      return null;
    }
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  }

  // Call at the top of every protected page
  function requireAuth() {
    const session = getSession();
    if (!session) {
      window.location.href = 'index.html';
      return null;
    }
    const page = currentPage();
    const allowed = PAGE_ACCESS[session.role] || [];
    if (!allowed.includes(page)) {
      // Send user to their own home page
      window.location.href = 'dashboard.html';
      return null;
    }
    return session;
  }

  function canEdit(session, page) {
    if (session.role === 'owner') return true;
    return !READ_ONLY_FOR_SALESMAN.includes(page);
  }

  function currentPage() {
    const path = window.location.pathname.split('/').pop();
    return path || 'index.html';
  }

  function allowedPagesFor(role) {
    return PAGE_ACCESS[role] || [];
  }

  return { login, logout, getSession, requireAuth, canEdit, currentPage, allowedPagesFor };
})();