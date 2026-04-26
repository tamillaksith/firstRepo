const Tenants = (() => {
  function propertyOptions(selectedId) {
    const props = Storage.getAll('properties');
    return props.map(p =>
      `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${escapeHtml(p.address)}</option>`
    ).join('');
  }

  function getForm(data = {}) {
    return `
      <div class="form-grid">
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="firstName">
            <label>First Name *</label>
            <input type="text" name="firstName" value="${data.firstName || ''}" placeholder="Jane" />
            <span class="field-error">First name is required</span>
          </div>
          <div class="form-field" data-field="lastName">
            <label>Last Name *</label>
            <input type="text" name="lastName" value="${data.lastName || ''}" placeholder="Doe" />
            <span class="field-error">Last name is required</span>
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="email">
            <label>Email *</label>
            <input type="email" name="email" value="${data.email || ''}" placeholder="jane@example.com" />
            <span class="field-error">Valid email is required</span>
          </div>
          <div class="form-field">
            <label>Phone</label>
            <input type="tel" name="phone" value="${data.phone || ''}" placeholder="(555) 000-0000" />
          </div>
        </div>
        <div class="form-field" data-field="propertyId">
          <label>Assigned Property</label>
          <select name="propertyId">
            <option value="">— None —</option>
            ${propertyOptions(data.propertyId)}
          </select>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field">
            <label>Lease Start</label>
            <input type="date" name="leaseStart" value="${data.leaseStart || ''}" />
          </div>
          <div class="form-field">
            <label>Lease End</label>
            <input type="date" name="leaseEnd" value="${data.leaseEnd || ''}" />
          </div>
        </div>
        <div class="form-field">
          <label>Emergency Contact</label>
          <input type="text" name="emergencyContact" value="${data.emergencyContact || ''}" placeholder="Name — Phone" />
        </div>
        <div class="form-field">
          <label>Notes</label>
          <textarea name="notes" placeholder="Additional details...">${data.notes || ''}</textarea>
        </div>
      </div>`;
  }

  function validate(form) {
    let valid = true;
    const checks = [
      { field: 'firstName', test: v => v.trim() !== '' },
      { field: 'lastName', test: v => v.trim() !== '' },
      { field: 'email', test: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
    ];
    checks.forEach(({ field, test }) => {
      const el = form.querySelector(`[data-field="${field}"]`);
      const input = form.querySelector(`[name="${field}"]`);
      if (!test(input.value)) {
        el.classList.add('has-error');
        valid = false;
      } else {
        el.classList.remove('has-error');
      }
    });
    return valid;
  }

  function collect(form) {
    const fd = new FormData(form);
    return {
      firstName: fd.get('firstName').trim(),
      lastName: fd.get('lastName').trim(),
      email: fd.get('email').trim(),
      phone: fd.get('phone').trim(),
      propertyId: fd.get('propertyId') || null,
      leaseStart: fd.get('leaseStart') || null,
      leaseEnd: fd.get('leaseEnd') || null,
      emergencyContact: fd.get('emergencyContact').trim(),
      notes: fd.get('notes').trim(),
    };
  }

  function propertyAddress(propertyId) {
    if (!propertyId) return '—';
    const p = Storage.getById('properties', propertyId);
    return p ? escapeHtml(p.address) : '—';
  }

  function renderRow(t) {
    const name = `${t.firstName} ${t.lastName}`;
    const leaseEnd = t.leaseEnd ? formatDate(t.leaseEnd) : '—';
    return `
      <tr data-id="${t.id}">
        <td><strong>${escapeHtml(name)}</strong></td>
        <td>${escapeHtml(t.email)}</td>
        <td>${t.phone ? escapeHtml(t.phone) : '—'}</td>
        <td>${propertyAddress(t.propertyId)}</td>
        <td>${leaseEnd}</td>
        <td>
          <div class="table-actions">
            <button class="btn-icon" title="Edit" onclick="Tenants.openEdit('${t.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon" title="Delete" onclick="Tenants.confirmDelete('${t.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function render(filter = '') {
    let list = Storage.getAll('tenants');
    const q = filter.toLowerCase();
    if (q) list = list.filter(t =>
      `${t.firstName} ${t.lastName}`.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q)
    );

    const tbody = document.getElementById('tenantsBody');
    const empty = document.getElementById('tenantsEmpty');
    const table = document.getElementById('tenantsTable');
    tbody.innerHTML = list.map(renderRow).join('');
    const noData = list.length === 0;
    empty.style.display = noData ? 'flex' : 'none';
    table.style.display = noData ? 'none' : '';
  }

  function openAdd() {
    Modal.open('Add Tenant', getForm(), form => {
      if (!validate(form)) return false;
      Storage.add('tenants', collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function openEdit(id) {
    const t = Storage.getById('tenants', id);
    if (!t) return;
    Modal.open('Edit Tenant', getForm(t), form => {
      if (!validate(form)) return false;
      Storage.update('tenants', id, collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function confirmDelete(id) {
    const t = Storage.getById('tenants', id);
    if (!t) return;
    const name = `${t.firstName} ${t.lastName}`;
    if (!confirm(`Delete tenant "${name}"? This cannot be undone.`)) return;
    Storage.remove('tenants', id);
    render();
    Dashboard.refresh();
    Toast.show('Tenant deleted', 'success');
  }

  return { render, openAdd, openEdit, confirmDelete };
})();
