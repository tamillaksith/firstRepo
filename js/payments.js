const Payments = (() => {
  const STATUSES = ['pending', 'paid', 'late'];

  function tenantOptions(selectedId) {
    return Storage.getAll('tenants').map(t =>
      `<option value="${t.id}" ${t.id === selectedId ? 'selected' : ''}>${escapeHtml(t.firstName + ' ' + t.lastName)}</option>`
    ).join('');
  }

  function propertyOptions(selectedId) {
    return Storage.getAll('properties').map(p =>
      `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${escapeHtml(p.address)}</option>`
    ).join('');
  }

  function getForm(data = {}) {
    const statusOptions = STATUSES.map(s =>
      `<option value="${s}" ${(data.status || 'pending') === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`
    ).join('');
    return `
      <div class="form-grid">
        <div class="form-field" data-field="tenantId">
          <label>Tenant *</label>
          <select name="tenantId">
            <option value="">— Select Tenant —</option>
            ${tenantOptions(data.tenantId)}
          </select>
          <span class="field-error">Tenant is required</span>
        </div>
        <div class="form-field" data-field="propertyId">
          <label>Property *</label>
          <select name="propertyId">
            <option value="">— Select Property —</option>
            ${propertyOptions(data.propertyId)}
          </select>
          <span class="field-error">Property is required</span>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field" data-field="amount">
            <label>Amount ($) *</label>
            <input type="number" name="amount" value="${data.amount || ''}" min="0" step="0.01" placeholder="1200" />
            <span class="field-error">Amount is required</span>
          </div>
          <div class="form-field" data-field="status">
            <label>Status</label>
            <select name="status">${statusOptions}</select>
          </div>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field">
            <label>Due Date</label>
            <input type="date" name="dueDate" value="${data.dueDate || ''}" />
          </div>
          <div class="form-field">
            <label>Paid Date</label>
            <input type="date" name="paidDate" value="${data.paidDate || ''}" />
          </div>
        </div>
        <div class="form-field">
          <label>Notes</label>
          <textarea name="notes" placeholder="Payment notes...">${data.notes || ''}</textarea>
        </div>
      </div>`;
  }

  function validate(form) {
    let valid = true;
    ['tenantId', 'propertyId', 'amount'].forEach(f => {
      const el = form.querySelector(`[data-field="${f}"]`);
      const input = form.querySelector(`[name="${f}"]`);
      if (!input.value.trim()) {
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
      tenantId: fd.get('tenantId'),
      propertyId: fd.get('propertyId'),
      amount: Number(fd.get('amount')),
      status: fd.get('status'),
      dueDate: fd.get('dueDate') || null,
      paidDate: fd.get('paidDate') || null,
      notes: fd.get('notes').trim(),
    };
  }

  function tenantName(id) {
    const t = Storage.getById('tenants', id);
    return t ? escapeHtml(`${t.firstName} ${t.lastName}`) : '—';
  }

  function propertyAddress(id) {
    const p = Storage.getById('properties', id);
    return p ? escapeHtml(p.address) : '—';
  }

  function renderRow(pay) {
    return `
      <tr data-id="${pay.id}">
        <td><strong>${tenantName(pay.tenantId)}</strong></td>
        <td>${propertyAddress(pay.propertyId)}</td>
        <td>$${Number(pay.amount).toLocaleString()}</td>
        <td>${pay.dueDate ? formatDate(pay.dueDate) : '—'}</td>
        <td>${pay.paidDate ? formatDate(pay.paidDate) : '—'}</td>
        <td><span class="badge badge-${pay.status}">${pay.status}</span></td>
        <td>
          <div class="table-actions">
            ${pay.status !== 'paid' ? `<button class="btn btn-sm btn-primary" title="Mark Paid" onclick="Payments.markPaid('${pay.id}')">Mark Paid</button>` : ''}
            <button class="btn-icon" title="Edit" onclick="Payments.openEdit('${pay.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon" title="Delete" onclick="Payments.confirmDelete('${pay.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function render(filter = '', statusFilter = '') {
    let list = Storage.getAll('payments');
    const q = filter.toLowerCase();
    if (q) list = list.filter(pay => {
      const t = Storage.getById('tenants', pay.tenantId);
      const p = Storage.getById('properties', pay.propertyId);
      return (t && `${t.firstName} ${t.lastName}`.toLowerCase().includes(q)) ||
             (p && p.address.toLowerCase().includes(q));
    });
    if (statusFilter) list = list.filter(pay => pay.status === statusFilter);
    list.sort((a, b) => (b.dueDate || '').localeCompare(a.dueDate || ''));

    const tbody = document.getElementById('paymentsBody');
    const empty = document.getElementById('paymentsEmpty');
    const table = document.getElementById('paymentsTable');
    tbody.innerHTML = list.map(renderRow).join('');
    const noData = list.length === 0;
    empty.style.display = noData ? 'flex' : 'none';
    table.style.display = noData ? 'none' : '';
  }

  function markPaid(id) {
    Storage.update('payments', id, { status: 'paid', paidDate: new Date().toISOString().split('T')[0] });
    render();
    Dashboard.refresh();
    Toast.show('Payment marked as paid', 'success');
  }

  function openAdd() {
    Modal.open('Record Payment', getForm(), form => {
      if (!validate(form)) return false;
      Storage.add('payments', collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function openEdit(id) {
    const pay = Storage.getById('payments', id);
    if (!pay) return;
    Modal.open('Edit Payment', getForm(pay), form => {
      if (!validate(form)) return false;
      Storage.update('payments', id, collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function confirmDelete(id) {
    if (!confirm('Delete this payment record? This cannot be undone.')) return;
    Storage.remove('payments', id);
    render();
    Dashboard.refresh();
    Toast.show('Payment deleted', 'success');
  }

  return { render, openAdd, openEdit, confirmDelete, markPaid };
})();
