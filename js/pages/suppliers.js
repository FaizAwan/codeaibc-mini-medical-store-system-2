/* Suppliers: add, edit, delete, search */
(function () {
  const session = App.init();
  if (!session) return;
  const canEdit = Auth.canEdit(session, 'suppliers.html');

  document.getElementById('pageRoot').innerHTML = `
    <div class="container">
      <div class="page-head">
        <h1>Suppliers</h1>
        ${canEdit ? '<button class="btn btn-primary" id="addBtn">+ Add supplier</button>' : ''}
      </div>
      <div class="card">
        <div class="toolbar no-print">
          <input id="search" type="search" placeholder="Search by name, phone or email...">
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th>${canEdit ? '<th class="no-print">Actions</th>' : ''}</tr></thead>
          <tbody id="rows"></tbody>
        </table></div>
      </div>
    </div>`;

  function refresh() {
    const q = document.getElementById('search').value.toLowerCase();
    const list = DB.getAll('suppliers').filter(s =>
      [s.name, s.phone, s.email].some(v => (v || '').toLowerCase().includes(q)));
    document.getElementById('rows').innerHTML = list.length ? list.map(s => `
      <tr>
        <td><strong>${App.escapeHtml(s.name)}</strong></td>
        <td>${App.escapeHtml(s.phone)}</td>
        <td>${App.escapeHtml(s.email)}</td>
        <td>${App.escapeHtml(s.address)}</td>
        ${canEdit ? `<td class="no-print">
          <button class="btn btn-sm btn-accent" data-edit="${s.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-del="${s.id}">Delete</button>
        </td>` : ''}
      </tr>`).join('') : `<tr><td colspan="5" class="muted">No suppliers found.</td></tr>`;
  }

  function openForm(id = null) {
    const s = id ? DB.findById('suppliers', id) : {};
    App.openModal(id ? 'Edit supplier' : 'Add supplier', `
      <form id="supForm" class="form-grid">
        <div><label>Name</label><input name="name" required value="${App.escapeHtml(s.name || '')}"></div>
        <div><label>Phone</label><input name="phone" value="${App.escapeHtml(s.phone || '')}"></div>
        <div><label>Email</label><input name="email" type="email" value="${App.escapeHtml(s.email || '')}"></div>
        <div><label>Address</label><input name="address" value="${App.escapeHtml(s.address || '')}"></div>
        <div class="form-actions" style="grid-column:1/-1">
          <button class="btn btn-primary" type="submit">Save</button>
          <button class="btn btn-light" type="button" data-cancel>Cancel</button>
        </div>
      </form>`, (modal, close) => {
      modal.querySelector('[data-cancel]').onclick = close;
      modal.querySelector('#supForm').onsubmit = (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const data = {
          name: f.get('name').trim(),
          phone: f.get('phone').trim(),
          email: f.get('email').trim(),
          address: f.get('address').trim()
        };
        if (id) DB.update('suppliers', id, data);
        else DB.insert('suppliers', data);
        close();
        refresh();
      };
    });
  }

  document.getElementById('search').addEventListener('input', refresh);
  if (canEdit) {
    document.getElementById('addBtn').onclick = () => openForm();
    document.getElementById('rows').addEventListener('click', (e) => {
      if (e.target.dataset.edit) openForm(Number(e.target.dataset.edit));
      if (e.target.dataset.del) {
        const id = Number(e.target.dataset.del);
        const inUse = DB.getAll('batches').some(b => b.supplierId === id) ||
                      DB.getAll('purchases').some(p => p.supplierId === id);
        if (inUse) { alert('This supplier is used by batches or purchases and cannot be deleted.'); return; }
        if (App.confirmDialog('Delete this supplier?')) {
          DB.remove('suppliers', id);
          refresh();
        }
      }
    });
  }

  refresh();
})();