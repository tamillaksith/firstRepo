const Maintenance = (() => {
  const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
  const STATUSES = ['open', 'in-progress', 'resolved'];

  function propertyOptions(selectedId) {
    return Storage.getAll('properties').map(p =>
      `<option value="${p.id}" ${p.id === selectedId ? 'selected' : ''}>${escapeHtml(p.address)}</option>`
    ).join('');
  }

  function getForm(data = {}) {
    const priorityOptions = PRIORITIES.map(p =>
      `<option value="${p}" ${(data.priority || 'medium') === p ? 'selected' : ''}>${p.charAt(0).toUpperCase() + p.slice(1)}</option>`
    ).join('');
    const statusOptions = STATUSES.map(s =>
      `<option value="${s}" ${(data.status || 'open') === s ? 'selected' : ''}>${s === 'in-progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}</option>`
    ).join('');
    return `
      <div class="form-grid">
        <div class="form-field" data-field="title">
          <label>Title *</label>
          <input type="text" name="title" value="${data.title ? escapeHtml(data.title) : ''}" placeholder="e.g. Leaky faucet in bathroom" />
          <span class="field-error">Title is required</span>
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
          <div class="form-field">
            <label>Priority</label>
            <select name="priority">${priorityOptions}</select>
          </div>
          <div class="form-field">
            <label>Status</label>
            <select name="status">${statusOptions}</select>
          </div>
        </div>
        <div class="form-field">
          <label>Description</label>
          <textarea name="description" placeholder="Detailed description of the issue...">${data.description ? escapeHtml(data.description) : ''}</textarea>
        </div>
        <div class="form-grid form-grid-2">
          <div class="form-field">
            <label>Reported Date</label>
            <input type="date" name="reportedDate" value="${data.reportedDate || new Date().toISOString().split('T')[0]}" />
          </div>
          <div class="form-field">
            <label>Resolved Date</label>
            <input type="date" name="resolvedDate" value="${data.resolvedDate || ''}" />
          </div>
        </div>
        <div class="form-field">
          <label>Assigned To</label>
          <input type="text" name="assignedTo" value="${data.assignedTo ? escapeHtml(data.assignedTo) : ''}" placeholder="Contractor or staff name" />
        </div>
      </div>`;
  }

  function validate(form) {
    let valid = true;
    ['title', 'propertyId'].forEach(f => {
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
      title: fd.get('title').trim(),
      propertyId: fd.get('propertyId'),
      priority: fd.get('priority'),
      status: fd.get('status'),
      description: fd.get('description').trim(),
      reportedDate: fd.get('reportedDate') || null,
      resolvedDate: fd.get('resolvedDate') || null,
      assignedTo: fd.get('assignedTo').trim(),
    };
  }

  function propertyAddress(id) {
    const p = Storage.getById('properties', id);
    return p ? escapeHtml(p.address) : '—';
  }

  function renderRow(req) {
    return `
      <tr data-id="${req.id}">
        <td><strong>${escapeHtml(req.title)}</strong>${req.description ? `<br><small style="color:var(--gray-400)">${escapeHtml(req.description.slice(0, 60))}${req.description.length > 60 ? '…' : ''}</small>` : ''}</td>
        <td>${propertyAddress(req.propertyId)}</td>
        <td><span class="badge badge-${req.priority}">${req.priority}</span></td>
        <td><span class="badge badge-${req.status}">${req.status === 'in-progress' ? 'In Progress' : req.status.charAt(0).toUpperCase() + req.status.slice(1)}</span></td>
        <td>${req.reportedDate ? formatDate(req.reportedDate) : '—'}</td>
        <td>
          <div class="table-actions">
            ${req.status !== 'resolved' ? `<button class="btn btn-sm btn-primary" onclick="Maintenance.markResolved('${req.id}')">Resolve</button>` : ''}
            <button class="btn-icon" title="Edit" onclick="Maintenance.openEdit('${req.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </button>
            <button class="btn-icon" title="Delete" onclick="Maintenance.confirmDelete('${req.id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }

  function render(filter = '', statusFilter = '', priorityFilter = '') {
    let list = Storage.getAll('maintenance');
    const q = filter.toLowerCase();
    if (q) list = list.filter(r => r.title.toLowerCase().includes(q) || (r.description && r.description.toLowerCase().includes(q)));
    if (statusFilter) list = list.filter(r => r.status === statusFilter);
    if (priorityFilter) list = list.filter(r => r.priority === priorityFilter);
    const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
    list.sort((a, b) => (priorityOrder[a.priority] ?? 99) - (priorityOrder[b.priority] ?? 99));

    const tbody = document.getElementById('maintenanceBody');
    const empty = document.getElementById('maintenanceEmpty');
    const table = document.getElementById('maintenanceTable');
    tbody.innerHTML = list.map(renderRow).join('');
    const noData = list.length === 0;
    empty.style.display = noData ? 'flex' : 'none';
    table.style.display = noData ? 'none' : '';
  }

  function markResolved(id) {
    Storage.update('maintenance', id, {
      status: 'resolved',
      resolvedDate: new Date().toISOString().split('T')[0],
    });
    render();
    Dashboard.refresh();
    Toast.show('Request marked as resolved', 'success');
  }

  function openAdd() {
    Modal.open('Log Maintenance Request', getForm(), form => {
      if (!validate(form)) return false;
      Storage.add('maintenance', collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function openEdit(id) {
    const req = Storage.getById('maintenance', id);
    if (!req) return;
    Modal.open('Edit Maintenance Request', getForm(req), form => {
      if (!validate(form)) return false;
      Storage.update('maintenance', id, collect(form));
      render();
      Dashboard.refresh();
      return true;
    });
  }

  function confirmDelete(id) {
    if (!confirm('Delete this maintenance request? This cannot be undone.')) return;
    Storage.remove('maintenance', id);
    render();
    Dashboard.refresh();
    Toast.show('Request deleted', 'success');
  }

  return { render, openAdd, openEdit, confirmDelete, markResolved };
})();
