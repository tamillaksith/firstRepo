const Properties = (() => {
  const TYPES = ['Apartment', 'House', 'Condo', 'Townhouse', 'Studio', 'Commercial'];
  const STATUSES = ['available', 'occupied', 'maintenance'];

  function getForm(data = {}) {
    const typeOptions = TYPES.map(t =>
      `<option value="${t}" ${data.type === t ? 'selected' : ''}>${t}</option>`
    ).join('');
    const statusOptions = STATUSES.map(s =>
      `<option value="${s}" ${data.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
    ).join('');

    return `
      <div class="form-grid">
        <div class="form-field" data-field="address">
          <label>Address *</label>
          <input type="text" name="address" value="${data.address || ''}" placeholder="123 Main St, City, State" />
          <span class="field-error">Address is required</span>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="type">
            <label>Type</label>
            <select name="type">${typeOptions}</select>
          </div>
          <div class="form-field" data-field="status">
            <label>Status</label>
            <select name="status">${statusOptions}</select>
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="bedrooms">
            <label>Bedrooms</label>
            <input type="number" name="bedrooms" value="${data.bedrooms || ''}" min="0" placeholder="2" />
          </div>
          <div class="form-field" data-field="bathrooms">
            <label>Bathrooms</label>
            <input type="number" name="bathrooms" value="${data.bathrooms || ''}" min="0" step="0.5" placeholder="1" />
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="rent">
            <label>Monthly Rent ($) *</label>
            <input type="number" name="rent" value="${data.rent || ''}" min="0" step="0.01" placeholder="1200" />
            <span class="field-error">Monthly rent is required</span>
          </div>
          <div class="form-field" data-field="size">
            <label>Size (sq ft)</label>
            <input type="number" name="size" value="${data.size || ''}" min="0" placeholder="850" />
          </div>
        </div>
        <div class="form-field">
          <label>Notes</label>
          <textarea name="notes" placeholder="Additional details...">${data.notes || ''}</textarea>
        </div>
      </div>`;
  }

  function validate(form) {
    let valid = true;
    ['address', 'rent'].forEach(f => {
      const field = form.querySelector(`[data-field="${f}"]`);
      const input = form.querySelector(`[name="${f}"]`);
      if (!input.value.trim()) {
        field.classList.add('has-error');
        valid = false;
      } else {
        field.classList.remove('has-error');
      }
    });
    return valid;
  }

  function collect(form) {
    const fd = new FormData(form);
    return {
      address: fd.get('address').trim(),
      type: fd.get('type'),
      status: fd.get('status'),
      bedrooms: fd.get('bedrooms') ? Number(fd.get('bedrooms')) : null,
      bathrooms: fd.get('bathrooms') ? Number(fd.get('bathrooms')) : null,
      rent: Number(fd.get('rent')),
      size: fd.get('size') ? Number(fd.get('size')) : null,
      notes: fd.get('notes').trim(),
    };
  }

  function renderRow(p) {
    const beds = p.bedrooms != null ? p.bedrooms : '—';
    const baths = p.bathrooms != null ? p.bathrooms : '—';
    return `
      <tr data-id="${p.id}">
        <td><strong>${escapeHtml(p.address)}</strong></td>
        <td>${p.type}</td>
        <td>${beds} bd / ${baths} ba</td>
        <td>$${Number(p.rent).toLocaleString()}</td>
        <td><span class="badge badge-${p.status}">${p.status}</span></td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" title="Edit" onclick="Properties.openEdit('${p.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon" title="Delete" onclick="Properties.confirmDelete('${p.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function render(filter = '', statusFilter = '') {
    let list = Storage.getAll('properties');
    const q = filter.toLowerCase();
    if (q) list = list.filter(p => p.address.toLowerCase().includes(q) || p.type.toLowerCase().includes(q));
    if (statusFilter) list = list.filter(p => p.status === statusFilter);

    const tbody = document.getElementById('propertiesBody');
    const empty = document.getElementById('propertiesEmpty');
    const table = document.getElementById('propertiesTable');
    tbody.innerHTML = list.map(renderRow).join('');
    const noData = list.length === 0;
    empty.style.display = noData ? 'flex' : 'none';
    table.style.display = noData ? 'none' : '';
  }

  function openAdd() {
    Modal.open('Add Property', getForm(), form => {
      if (!validate(form)) return false;
      Storage.add('properties', collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function openEdit(id) {
    const p = Storage.getById('properties', id);
    if (!p) return;
    Modal.open('Edit Property', getForm(p), form => {
      if (!validate(form)) return false;
      Storage.update('properties', id, collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function confirmDelete(id) {
    const p = Storage.getById('properties', id);
    if (!p) return;
    if (!confirm(`Delete property "${p.address}"? This cannot be undone.`)) return;
    Storage.remove('properties', id);
    render();
    Dashboard.refresh();
    Toast.show('Property deleted', 'success');
  }

  return { render, openAdd, openEdit, confirmDelete };
})();
