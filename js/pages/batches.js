/* Batches: each purchase lot of a medicine, with quantity and expiry */
(function () {
  const session = App.init();
  if (!session) return;
  const canEdit = Auth.canEdit(session, 'batches.html');

  document.getElementById('pageRoot').innerHTML = `
    <div class="container">
      <div class="page-head">
        <h1>Batches & Expiry</h1>
        ${canEdit ? '<button class="btn btn-primary" id="addBtn">+ Add batch</button>' : ''}
      </div>
      <div class="card">
        <div class="toolbar no-print">
          <input id="search" type="search" placeholder="Search by medicine or batch number...">
          <select id="statusFilter" style="max-width:200px">
            <option value="">All statuses</option>
            <option value="ok">Valid</option>
            <option value="soon">Expiring soon</option>
            <option value="expired">Expired</option>
          </select>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Medicine</th><th>Batch no.</th><th>Quantity</th><th>Expiry</th><th>Status</th><th>Supplier</th>${canEdit ? '<th class="no-print">Actions</th>' : ''}</tr></thead>
          <tbody id="rows"></tbody>
        </table></div>
      </div>
    </div>`;

  function medName(id) {
    const m = DB.findById('medicines', id);
    return m ? m.name : '(deleted)';
  }

  function supplierName(id) {
    const s = DB.findById('suppliers', id);
    return s ? s.name : '-';
  }

  function refresh() {
    const q = document.getElementById('search').value.toLowerCase();
    const st = document.getElementById('statusFilter').value;
    const list = DB.getAll('batches')
      .filter(b => medName(b.medicineId).toLowerCase().includes(q) || b.batchNo.toLowerCase().includes(q))
      .filter(b => !st || App.batchStatus(b).key === st)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    document.getElementById('rows').innerHTML = list.length ? list.map(b => {
      const s = App.batchStatus(b);
      return `<tr class="${s.key === 'expired' ? 'expired-row' : ''}">
        <td>${App.escapeHtml(medName(b.medicineId))}</td>
        <td>${App.escapeHtml(b.batchNo)}</td>
        <td>${b.quantity}</td>
        <td>${b.expiryDate}</td>
        <td><span class="badge ${s.cls}">${s.label}</span></td>
        <td>${App.escapeHtml(supplierName(b.supplierId))}</td>
        ${canEdit ? `<td class="no-print">
          <button class="btn btn-sm btn-accent" data-edit="${b.id}">Edit</button>
          <button class="btn btn-sm btn-danger" data-del="${b.id}">Delete</button>
        </td>` : ''}
      </tr>`;
    }).join('') : `<tr><td colspan="7" class="muted">No batches found.</td></tr>`;
  }

  function formHtml(b = {}) {
    const meds = DB.getAll('medicines');
    const sups = DB.getAll('suppliers');
    return `
      <form id="batchForm" class="form-grid">
        <div><label>Medicine</label>
          <select name="medicineId" required>
            ${meds.map(m => `<option value="${m.id}" ${m.id === b.medicineId ? 'selected' : ''}>${App.escapeHtml(m.name)}</option>`).join('')}
          </select></div>
        <div><label>Batch number</label><input name="batchNo" required value="${App.escapeHtml(b.batchNo || '')}"></div>
        <div><label>Quantity</label><input name="quantity" type="number" min="0" required value="${b.quantity ?? ''}"></div>
        <div><label>Expiry date</label><input name="expiryDate" type="date" required value="${b.expiryDate || ''}"></div>
        <div><label>Purchase price (per unit)</label><input name="purchasePrice" type="number" step="0.01" min="0" value="${b.purchasePrice ?? ''}"></div>
        <div><label>Supplier</label>
          <select name="supplierId">
            ${sups.map(s => `<option value="${s.id}" ${s.id === b.supplierId ? 'selected' : ''}>${App.escapeHtml(s.name)}</option>`).join('')}
          </select></div>
        <div class="form-actions" style="grid-column:1/-1">
          <button class="btn btn-primary" type="submit">Save</button>
          <button class="btn btn-light" type="button" data-cancel>Cancel</button>
        </div>
      </form>`;
  }

  function openForm(id = null) {
    const existing = id ? DB.findById('batches', id) : {};
    App.openModal(id ? 'Edit batch' : 'Add batch', formHtml(existing), (modal, close) => {
      modal.querySelector('[data-cancel]').onclick = close;
      modal.querySelector('#batchForm').onsubmit = (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const data = {
          medicineId: Number(f.get('medicineId')),
          batchNo: f.get('batchNo').trim(),
          quantity: parseInt(f.get('quantity'), 10),
          expiryDate: f.get('expiryDate'),
          purchasePrice: parseFloat(f.get('purchasePrice') || 0),
          supplierId: Number(f.get('supplierId'))
        };
        if (id) DB.update('batches', id, data);
        else DB.insert('batches', data);
        close();
        refresh();
      };
    });
  }

  document.getElementById('search').addEventListener('input', refresh);
  document.getElementById('statusFilter').addEventListener('change', refresh);
  if (canEdit) {
    document.getElementById('addBtn').onclick = () => openForm();
    document.getElementById('rows').addEventListener('click', (e) => {
      if (e.target.dataset.edit) openForm(Number(e.target.dataset.edit));
      if (e.target.dataset.del && App.confirmDialog('Delete this batch?')) {
        DB.remove('batches', Number(e.target.dataset.del));
        refresh();
      }
    });
  }

  refresh();
})();