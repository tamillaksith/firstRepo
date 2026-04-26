const Dashboard = (() => {
  function refresh() {
    const properties = Storage.getAll('properties');
    const tenants = Storage.getAll('tenants');
    const payments = Storage.getAll('payments');
    const maintenance = Storage.getAll('maintenance');

    const totalRent = properties
      .filter(p => p.status === 'occupied')
      .reduce((sum, p) => sum + (p.rent || 0), 0);

    const openMaint = maintenance.filter(m => m.status !== 'resolved').length;

    const statsEl = document.getElementById('dashboardStats');
    statsEl.innerHTML = `
      <div class="stat-card stat-purple">
        <div class="stat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
        <div class="stat-info">
          <div class="stat-value">${properties.length}</div>
          <div class="stat-label">Total Properties</div>
        </div>
      </div>
      <div class="stat-card stat-green">
        <div class="stat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
        </div>
        <div class="stat-info">
          <div class="stat-value">${tenants.length}</div>
          <div class="stat-label">Active Tenants</div>
        </div>
      </div>
      <div class="stat-card stat-yellow">
        <div class="stat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
        </div>
        <div class="stat-info">
          <div class="stat-value">$${totalRent.toLocaleString()}</div>
          <div class="stat-label">Monthly Income</div>
        </div>
      </div>
      <div class="stat-card stat-red">
        <div class="stat-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></svg>
        </div>
        <div class="stat-info">
          <div class="stat-value">${openMaint}</div>
          <div class="stat-label">Open Requests</div>
        </div>
      </div>`;

    // Recent payments
    const recentPays = [...payments]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 5);
    const payEl = document.getElementById('recentPayments');
    if (recentPays.length === 0) {
      payEl.innerHTML = '<div class="mini-empty">No payments recorded yet.</div>';
    } else {
      payEl.innerHTML = `<ul class="mini-list">${recentPays.map(pay => {
        const t = Storage.getById('tenants', pay.tenantId);
        const name = t ? `${t.firstName} ${t.lastName}` : 'Unknown';
        return `<li>
          <div class="ml-left">
            <span class="ml-name">${escapeHtml(name)}</span>
            <span class="ml-sub">${pay.dueDate ? formatDate(pay.dueDate) : 'No due date'}</span>
          </div>
          <span class="badge badge-${pay.status}">$${Number(pay.amount).toLocaleString()}</span>
        </li>`;
      }).join('')}</ul>`;
    }

    // Open maintenance
    const openReqs = maintenance
      .filter(m => m.status !== 'resolved')
      .sort((a, b) => {
        const o = { urgent: 0, high: 1, medium: 2, low: 3 };
        return (o[a.priority] ?? 99) - (o[b.priority] ?? 99);
      })
      .slice(0, 5);
    const maintEl = document.getElementById('openMaintenance');
    if (openReqs.length === 0) {
      maintEl.innerHTML = '<div class="mini-empty">No open maintenance requests.</div>';
    } else {
      maintEl.innerHTML = `<ul class="mini-list">${openReqs.map(req => {
        const p = Storage.getById('properties', req.propertyId);
        const addr = p ? p.address : 'Unknown';
        return `<li>
          <div class="ml-left">
            <span class="ml-name">${escapeHtml(req.title)}</span>
            <span class="ml-sub">${escapeHtml(addr)}</span>
          </div>
          <span class="badge badge-${req.priority}">${req.priority}</span>
        </li>`;
      }).join('')}</ul>`;
    }
  }

  return { refresh };
})();
