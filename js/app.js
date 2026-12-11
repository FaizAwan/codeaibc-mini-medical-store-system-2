/* =========================================================
   app.js - Shared layout: header, navigation, helpers.
   Every protected page calls App.init(...) at the bottom.
   ========================================================= */

const App = (() => {
  const NAV_ITEMS = [
    { href: 'dashboard.html', label: '🏠 Dashboard' },
    { href: 'medicines.html', label: '💊 Medicines' },
    { href: 'batches.html', label: '📦 Batches' },
    { href: 'suppliers.html', label: '🚚 Suppliers' },
    { href: 'purchases.html', label: '🧾 Purchases' },
    { href: 'sales.html', label: '🛒 Sales' },
    { href: 'alerts.html', label: '⚠️ Alerts' },
    { href: 'reports.html', label: '🖨️ Reports' },
    { href: 'users.html', label: '👥 Users' }
  ];

  // Build header + nav for the logged-in user
  function renderLayout(session) {
    const allowed = Auth.allowedPagesFor(session.role);
    const current = Auth.currentPage();

    const links = NAV_ITEMS
      .filter(item => allowed.includes(item.href))
      .map(item => `<a href="${item.href}" class="${item.href === current ? 'active' : ''}">${item.label}</a>`)
      .join('');

    const header = document.createElement('header');
    header.className = 'app-header no-print';
    header.innerHTML = `
      <div class="brand">💊 MediCare Pharmacy</div>
      <div class="user-info">
        ${escapeHtml(session.name)} (${session.role})
        <button class="btn btn-sm btn-light" id="logoutBtn">Logout</button>
      </div>`;

    const nav = document.createElement('nav');
    nav.className = 'nav no-print';
    nav.innerHTML = links;

    document.body.prepend(nav);
    document.body.prepend(header);

    document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
  }

  // Simple modal helper: returns a promise resolved with the form values or null
  function openModal(title, contentHtml, onMount) {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h2>${title}</h2>
        ${contentHtml}
      </div>`;
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
    if (onMount) onMount(backdrop.querySelector('.modal'), close);
    return close;
  }

  function confirmDialog(message) {
    return window.confirm(message);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(n) {
    return '$' + Number(n || 0).toFixed(2);
  }

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function daysBetween(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return Math.round((d - now) / 86400000);
  }

  function showMessage(el, text, type = 'success') {
    el.className = 'alert alert-' + type;
    el.textContent = text;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 3500);
  }

  // Stock helpers (shared by many pages)
  function stockOf(medicineId) {
    return DB.getAll('batches')
      .filter(b => b.medicineId === medicineId)
      .reduce((sum, b) => sum + Number(b.quantity || 0), 0);
  }

  function batchStatus(batch) {
    const days = daysBetween(batch.expiryDate);
    if (days < 0) return { key: 'expired', label: 'Expired', cls: 'badge-expired' };
    if (days <= 30) return { key: 'soon', label: `Expires in ${days}d`, cls: 'badge-soon' };
    return { key: 'ok', label: 'Valid', cls: 'badge-ok' };
  }

  function stockBadge(qty, minStock) {
    if (qty === 0) return '<span class="badge badge-out">Out of stock</span>';
    if (qty <= minStock) return '<span class="badge badge-low">Low stock</span>';
    return '<span class="badge badge-ok">In stock</span>';
  }

  // Protect a page and render the layout. Returns the session.
  function init() {
    const session = Auth.requireAuth();
    if (!session) return null;
    DB.seed().then(() => renderLayout(session));
    return session;
  }

  return {
    init, openModal, confirmDialog, escapeHtml, money, today,
    daysBetween, showMessage, stockOf, batchStatus, stockBadge
  };
})();