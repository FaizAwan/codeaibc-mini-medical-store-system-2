/* Dashboard: totals, alerts summary */
(function () {
  const session = App.init();
  if (!session) return;

  function render() {
    const medicines = DB.getAll('medicines');
    const batches = DB.getAll('batches');
    const sales = DB.getAll('sales');
    const purchases = DB.getAll('purchases');
    const todayStr = App.today();

    const todaySales = sales.filter(s => s.date === todayStr);
    const todayRevenue = todaySales.reduce((sum, s) => sum + s.total, 0);
    const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
    const totalStockUnits = batches.reduce((sum, b) => sum + Number(b.quantity), 0);
    const expiredBatches = batches.filter(b => App.batchStatus(b).key === 'expired');
    const soonBatches = batches.filter(b => App.batchStatus(b).key === 'soon');
    const lowStock = medicines.filter(m => {
      const q = App.stockOf(m.id);
      return q <= m.minStock;
    });

    document.getElementById('stats').innerHTML = `
      <div class="stat"><div class="label">Medicines</div><div class="value">${medicines.length}</div></div>
      <div class="stat info"><div class="label">Units in stock</div><div class="value">${totalStockUnits}</div></div>
      <div class="stat"><div class="label">Today's sales</div><div class="value">${App.money(todayRevenue)}</div></div>
      <div class="stat"><div class="label">Total revenue</div><div class="value">${App.money(totalRevenue)}</div></div>
      <div class="stat"><div class="label">Purchases</div><div class="value">${purchases.length}</div></div>
      <div class="stat warn"><div class="label">Low stock items</div><div class="value">${lowStock.length}</div></div>
      <div class="stat danger"><div class="label">Expired batches</div><div class="value">${expiredBatches.length}</div></div>
      <div class="stat warn"><div class="label">Expiring within 30 days</div><div class="value">${soonBatches.length}</div></div>
    `;

    const recent = sales.slice().reverse().slice(0, 8);
    document.getElementById('recentSales').innerHTML = recent.length
      ? recent.map(s => `<tr>
          <td>${s.date}</td><td>${App.escapeHtml(s.invoiceNo)}</td>
          <td>${App.escapeHtml(s.salesman)}</td><td>${App.money(s.total)}</td></tr>`).join('')
      : '<tr><td colspan="4" class="muted">No sales yet.</td></tr>';

    const alertsHtml = [];
    lowStock.forEach(m => alertsHtml.push(
      `<div class="alert alert-warning">Low stock: <strong>${App.escapeHtml(m.name)}</strong> (${App.stockOf(m.id)} left)</div>`));
    expiredBatches.forEach(b => {
      const med = DB.findById('medicines', b.medicineId);
      alertsHtml.push(`<div class="alert alert-danger">Expired batch ${App.escapeHtml(b.batchNo)} of ${App.escapeHtml(med ? med.name : '?')}</div>`);
    });
    document.getElementById('alertList').innerHTML = alertsHtml.join('') || '<p class="muted">No alerts. Everything looks good ✅</p>';
  }

  document.getElementById('pageRoot').innerHTML = `
    <div class="container">
      <div class="page-head"><h1>Dashboard</h1><span class="muted">${App.today()}</span></div>
      <div id="stats" class="stats-grid"></div>
      <div class="card">
        <h3>Recent sales</h3>
        <div class="table-wrap"><table>
          <thead><tr><th>Date</th><th>Invoice</th><th>Salesman</th><th>Total</th></tr></thead>
          <tbody id="recentSales"></tbody>
        </table></div>
      </div>
      <div class="card"><h3>Alerts</h3><div id="alertList"></div></div>
    </div>`;

  render();
})();