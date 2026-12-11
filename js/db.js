/* =========================================================
   db.js - Simple data layer using localStorage.
   Every "table" is a JSON array stored under a key.
   Passwords are NEVER stored in plain text: we hash them
   with SHA-256 (Web Crypto API) before saving.
   ========================================================= */

const DB = (() => {
  const PREFIX = 'medicare_';

  // ----- Basic table helpers -----
  function getAll(table) {
    try {
      return JSON.parse(localStorage.getItem(PREFIX + table)) || [];
    } catch (e) {
      return [];
    }
  }

  function saveAll(table, rows) {
    localStorage.setItem(PREFIX + table, JSON.stringify(rows));
  }

  function nextId(table) {
    const rows = getAll(table);
    return rows.length ? Math.max(...rows.map(r => r.id)) + 1 : 1;
  }

  function insert(table, data) {
    const rows = getAll(table);
    const row = { id: nextId(table), ...data, createdAt: new Date().toISOString() };
    rows.push(row);
    saveAll(table, rows);
    return row;
  }

  function update(table, id, data) {
    const rows = getAll(table).map(r => (r.id === id ? { ...r, ...data, id } : r));
    saveAll(table, rows);
  }

  function remove(table, id) {
    saveAll(table, getAll(table).filter(r => r.id !== id));
  }

  function findById(table, id) {
    return getAll(table).find(r => r.id === id) || null;
  }

  // ----- Password hashing (SHA-256 + salt) -----
  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  async function hashPassword(password, salt) {
    return sha256(salt + ':' + password);
  }

  function randomSalt() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // ----- Seed demo data on first run -----
  async function seed() {
    if (localStorage.getItem(PREFIX + 'seeded')) return;

    // Users (passwords are hashed)
    const ownerSalt = randomSalt();
    const salesSalt = randomSalt();
    saveAll('users', [
      {
        id: 1, username: 'owner', name: 'Store Owner', role: 'owner',
        salt: ownerSalt, passwordHash: await hashPassword('Owner@123', ownerSalt)
      },
      {
        id: 2, username: 'salesman', name: 'Sam Salesman', role: 'salesman',
        salt: salesSalt, passwordHash: await hashPassword('Sales@123', salesSalt)
      }
    ]);

    saveAll('suppliers', [
      { id: 1, name: 'HealthPlus Distributors', phone: '555-0101', email: 'sales@healthplus.example', address: '12 Market Road' },
      { id: 2, name: 'PharmaCore Ltd', phone: '555-0144', email: 'orders@pharmacore.example', address: '88 Industrial Park' }
    ]);

    saveAll('medicines', [
      { id: 1, name: 'Paracetamol 500mg', category: 'Painkiller', unit: 'Tablet', price: 0.50, minStock: 50, description: 'Pain and fever relief' },
      { id: 2, name: 'Amoxicillin 250mg', category: 'Antibiotic', unit: 'Capsule', price: 1.20, minStock: 30, description: 'Bacterial infections' },
      { id: 3, name: 'Cough Syrup 100ml', category: 'Syrup', unit: 'Bottle', price: 3.75, minStock: 10, description: 'Dry and wet cough' },
      { id: 4, name: 'Vitamin C 1000mg', category: 'Supplement', unit: 'Tablet', price: 0.80, minStock: 40, description: 'Immunity support' }
    ]);

    const today = new Date();
    const addDays = d => new Date(today.getTime() + d * 86400000).toISOString().slice(0, 10);
    saveAll('batches', [
      { id: 1, medicineId: 1, batchNo: 'PCM-2401', quantity: 120, expiryDate: addDays(400), purchasePrice: 0.30, supplierId: 1 },
      { id: 2, medicineId: 1, batchNo: 'PCM-2306', quantity: 15, expiryDate: addDays(-10), purchasePrice: 0.28, supplierId: 1 },
      { id: 3, medicineId: 2, batchNo: 'AMX-2412', quantity: 25, expiryDate: addDays(20), purchasePrice: 0.80, supplierId: 2 },
      { id: 4, medicineId: 3, batchNo: 'CS-2501', quantity: 6, expiryDate: addDays(300), purchasePrice: 2.20, supplierId: 2 },
      { id: 5, medicineId: 4, batchNo: 'VC-2309', quantity: 90, expiryDate: addDays(500), purchasePrice: 0.50, supplierId: 1 }
    ]);

    saveAll('purchases', []);
    saveAll('sales', []);
    localStorage.setItem(PREFIX + 'seeded', '1');
  }

  return {
    getAll, saveAll, insert, update, remove, findById,
    hashPassword, randomSalt, seed
  };
})();