/* Medicines: list, search, add, edit, delete (salesman = read-only) */
(function () {
  const session = App.init();
  if (!session) return;
  const canEdit = Auth.canEdit(session, 'medicines.html');

  document.getElementById('pageRoot').innerHTML = `
    <div class="container">
      <div class="page-head">
        <h1>Medicines</h1>
        ${canEdit ? '<button class="btn btn-primary" id="addBtn">+ Add medicine</button>' : ''}
      </div>
      <div class="card">
        <div class="toolbar no-print">
          <input id="search" type="search" placeholder="Search by name or category...">
          <button class="btn btn-light" onclick="window.print()">🖨️ Print</button>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Name</th><th>Category</th><th>Unit</th><th>Price</th><th>Stock</th><th>Min</th><th>Status</th>${canEdit ? '<th class="no-print">Actions</th>' : ''}</tr></thead>
          <tbody id="rows"></tbody>
        </table></div>
      </div>
    </div>`;

  function rowsHtml(filter = '') {
    const q = filter.toLowerCase();
    const list = DB.getAll('medicines').filter(m =>
      m.name.toLowerCase().includes(q) || (m.category || '').toLowerCase().includes(q));
    if (!list.length) return `<tr><td colspan="8" class="muted">No medicines found.</td></tr>`;
    return list.map(m => {
      const qty = App.stockOf(m.id);
      return `<tr>
        <td><strong>${App.escapeHtml(m.name)}</strong><div class="muted">${App.escapeHtml(m.description || '')}</div></td>
        <td>${App.escapeHtml(m.category)}</td>
        <td>${App.escapeHtml(m.unit)}</td>
        <td>${App.money(m.price)}</td>
        <td>${qty}</td>
        <td>${m.minStock}</td>
        <td>${App.stockBadge(qty, m.minStock)}</td>
        ${canEdit ? `<td class="no-print">
          <button class="btn btn-sm btn-accent" data-edit="${m.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-del="${m.id}">Delete</button>
        </td>` : ''}
      </tr>`;
    }).join('');
  }

  function refresh() {
    document.getElementById('rows').innerHTML = rowsHtml(document.getElementById('search').value);
  }

  function formHtml(m = {}) {
    return `
      <form id="medForm" class="form-grid">
        <div><label>Name</label><input name="name" required value="${App.escapeHtml(m.name || '')}"></div>
        <div><label>Category</label><input name="category" value="${App.escapeHtml(m.category || '')}"></div>
        <div><label>Unit</label><input name="unit" placeholder="Tablet, Bottle..." value="${App.escapeHtml(m.unit || '')}"></div>
        <div><label>Selling price</label><input name="price" type="number" step="0.01" min="0" required value="${m.price ?? ''}"></div>
        <div><label>Minimum stock (alert level)</label><input name="minStock" type="number" min="0" required value="${m.minStock ?? 10}"></div>
        <div style="grid-column:1/-1"><label>Description</label><textarea name="description" rows="2">${App.escapeHtml(m.description || '')}</textarea></div>
        <div class="form-actions" style="grid-column:1/-1">
          <button class="btn btn-primary" type="submit">Save</button>
          <button class="btn btn-light" type="button" data-cancel>Cancel</button>
        </div>
      </form>`;
  }

  function openForm(id = null) {
    const existing = id ? DB.findById('medicines', id) : {};
    App.openModal(id ? 'Edit medicine' : 'Add medicine', formHtml(existing), (modal, close) => {
      modal.querySelector('[data-cancel]').onclick = close;
      modal.querySelector('#medForm').onsubmit = (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const data = {
          name: f.get('name').trim(),
          category: f.get('category').trim(),
          unit: f.get('unit').trim(),
          price: parseFloat(f.get('price')),
          minStock: parseInt(f.get('minStock'), 10),
          description: f.get('description').trim()
        };
        if (id) DB.update('medicines', id, data);
        else DB.insert('medicines', data);
        close();
        refresh();
      };
    });
  }

  document.getElementById('search').addEventListener('input', refresh);
  if (canEdit) {
    document.getElementById('addBtn').onclick = () => openForm();
    document.getElementById('rows').addEventListener('click', (e) => {
      const edit = e.target.dataset.edit;
      const del = e.target.dataset.del;
      if (edit) openForm(Number(edit));
      if (del) {
        const id = Number(del);
        const usedInBatches = DB.getAll('batches').some(b => b.medicineId === id);
        if (usedInBatches) {
          alert('This medicine has batches. Delete its batches first.');
          return;
        }
        if (App.confirmDialog('Delete this medicine?')) {
          DB.remove('medicines', id);
          refresh();
        }
      }
    });
  }

  refresh();
})();