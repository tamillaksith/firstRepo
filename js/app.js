// ===== Utility helpers =====
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  return `${m}/${d}/${y}`;
}

// ===== Modal =====
const Modal = (() => {
  const overlay = document.getElementById('modalOverlay');
  const titleEl = document.getElementById('modalTitle');
  const bodyEl = document.getElementById('modalBody');
  const saveBtn = document.getElementById('modalSave');
  const cancelBtn = document.getElementById('modalCancel');
  const closeBtn = document.getElementById('modalClose');
  let _onSave = null;

  function open(title, bodyHtml, onSave) {
    titleEl.textContent = title;
    bodyEl.innerHTML = `<form id="modalForm">${bodyHtml}</form>`;
    _onSave = onSave;
    overlay.classList.add('open');
    const firstInput = bodyEl.querySelector('input, select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 50);
  }

  function close() {
    overlay.classList.remove('open');
    _onSave = null;
  }

  saveBtn.addEventListener('click', () => {
    const form = document.getElementById('modalForm');
    if (!form || !_onSave) return;
    const result = _onSave(form);
    if (result === true) {
      close();
      Toast.show('Saved successfully', 'success');
    }
  });

  [cancelBtn, closeBtn].forEach(btn => btn.addEventListener('click', close));
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  return { open, close };
})();

// ===== Toast =====
const Toast = (() => {
  const el = document.getElementById('toast');
  let timer = null;

  function show(message, type = '') {
    el.textContent = message;
    el.className = `toast show ${type}`;
    clearTimeout(timer);
    timer = setTimeout(() => { el.classList.remove('show'); }, 3000);
  }

  return { show };
})();

// ===== Router =====
const App = (() => {
  const views = {
    dashboard: { title: 'Dashboard', module: null },
    properties: { title: 'Properties', module: Properties },
    tenants: { title: 'Tenants', module: Tenants },
    payments: { title: 'Payments', module: Payments },
    maintenance: { title: 'Maintenance', module: Maintenance },
  };

  let currentView = 'dashboard';

  function switchView(name) {
    if (!views[name]) return;
    currentView = name;

    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(`view-${name}`).classList.add('active');

    document.querySelectorAll('.nav-item').forEach(a => {
      a.classList.toggle('active', a.dataset.view === name);
    });

    document.getElementById('pageTitle').textContent = views[name].title;

    if (name === 'dashboard') {
      Dashboard.refresh();
    } else {
      views[name].module.render();
    }

    // Close sidebar on mobile
    document.querySelector('.sidebar').classList.remove('open');
  }

  function handleAddBtn() {
    const m = views[currentView].module;
    if (m && m.openAdd) m.openAdd();
  }

  document.querySelectorAll('.nav-item').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      switchView(a.dataset.view);
    });
  });

  document.getElementById('addBtn').addEventListener('click', handleAddBtn);

  document.getElementById('menuToggle').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.toggle('open');
  });

  // Search + filter wiring
  function wire(inputId, render, ...filterIds) {
    const input = document.getElementById(inputId);
    if (input) input.addEventListener('input', () => {
      render(input.value, ...filterIds.map(id => document.getElementById(id)?.value || ''));
    });
    filterIds.forEach(fid => {
      const el = document.getElementById(fid);
      if (el) el.addEventListener('change', () => {
        render(input?.value || '', ...filterIds.map(id => document.getElementById(id)?.value || ''));
      });
    });
  }

  wire('propSearch', Properties.render, 'propStatusFilter');
  wire('tenantSearch', Tenants.render);
  wire('paymentSearch', Payments.render, 'paymentStatusFilter');
  wire('maintSearch', Maintenance.render, 'maintStatusFilter', 'maintPriorityFilter');

  // Init
  switchView('dashboard');

  return { switchView };
})();
