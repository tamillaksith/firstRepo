const Storage = (() => {
  const KEYS = {
    properties: 'pm_properties',
    tenants: 'pm_tenants',
    payments: 'pm_payments',
    maintenance: 'pm_maintenance',
  };

  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  }

  function save(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function getAll(entity) { return load(KEYS[entity]); }

  function getById(entity, id) {
    return load(KEYS[entity]).find(r => r.id === id) || null;
  }

  function add(entity, record) {
    const list = load(KEYS[entity]);
    const newRecord = { ...record, id: generateId(), createdAt: new Date().toISOString() };
    list.push(newRecord);
    save(KEYS[entity], list);
    return newRecord;
  }

  function update(entity, id, changes) {
    const list = load(KEYS[entity]);
    const idx = list.findIndex(r => r.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...changes, updatedAt: new Date().toISOString() };
    save(KEYS[entity], list);
    return list[idx];
  }

  function remove(entity, id) {
    const list = load(KEYS[entity]);
    const filtered = list.filter(r => r.id !== id);
    save(KEYS[entity], filtered);
  }

  return { getAll, getById, add, update, remove };
})();
