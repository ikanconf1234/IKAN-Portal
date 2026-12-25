/* IKAN Sales & Employee Management System — 4-Portal Router & Sleek Executive Shell (v4) */
(function (global) {
  'use strict';

  const D = global.IKAN_DATA;
  const S = global.IKAN_SALES;
  const A = global.IKAN_ACCOUNTS;
  const M = global.IKAN_MGMT;

  const CTX = {
    user: D.loadSession(),
    page: '',
    loginError: '',
    mobileMenu: false,
    selectedYear: '2026',
    salesPeriod: 'Full year',
    selectedPerson: 'adil',
    dashRep: 'adil',
    dashGraphMetric: 'sales',
    chatRep: 'adil',
    salesEmp: 'adil',
    profileRange: 'Daily',
    profileDate: D.todayIso(),
    visitSort: 'newest',
    visitChannel: 'all',
    visitEmp: 'all',
    includeArchivedVisits: false,
    showArchivedEmps: false,
    adminTab: 'cloud'
  };

  function defaultPageFor(user) {
    if (!user) return '';
    if (D.PORTAL_MODE === 'tv') return 'tv';
    if (D.PORTAL_MODE === 'accounts' || user.role === 'accounts') return 'accounts';
    if (user.role === 'salesperson') return 'home';
    return 'overview';
  }

  function getNavSections(user) {
    const st = D.getState();
    const pendLeave = st.leaveRequests.filter(r => r.status === 'Pending').length;
    const openTasks = st.tasks.filter(t => !['Completed', 'Cancelled'].includes(t.status) && (user.role !== 'salesperson' || t.salespersonId === user.id)).length;

    if (D.PORTAL_MODE === 'accounts' || user.role === 'accounts') {
      return [
        { section: 'ACCOUNTS', items: [{ id: 'accounts', label: 'Excel Sales Upload' }, { id: 'sales', label: 'Sales Performance' }] }
      ];
    }

    if (user.role === 'salesperson') {
      return [
        { section: 'DAILY WORK', items: [
          { id: 'home', label: 'Home' },
          { id: 'meetings', label: 'My Meetings' },
          { id: 'attendance', label: 'My Attendance' },
          { id: 'leave', label: 'Leave & Vacation' }
        ]},
        { section: 'FIELD & SALES', items: [
          { id: 'products', label: 'Products & TDS' },
          { id: 'chat', label: 'My Chat' },
          { id: 'visits', label: 'My Visit Reports' },
          { id: 'sales', label: 'My Sales Performance' },
          { id: 'tasks', label: 'My Tasks', badge: openTasks || '' }
        ]}
      ];
    }

    // Management Executive Sidebar (Clean grouped sections!)
    const sections = [
      { section: 'CONTROL ROOM', items: [
        { id: 'overview', label: 'Dashboard' },
        { id: 'live', label: 'Live Tracking' },
        { id: 'profiles', label: 'Employee Profiles' },
        { id: 'visits', label: 'Visit Reports' },
        { id: 'sales', label: 'Sales Performance' }
      ]},
      { section: 'OPERATIONS', items: [
        { id: 'attendance', label: 'Attendance' },
        { id: 'trips', label: 'Field Trips' },
        { id: 'customers', label: 'Customer Database' },
        { id: 'leave', label: 'Leave & Vacation', badge: pendLeave || '' },
        { id: 'tasks', label: 'Task Management', badge: openTasks || '' },
        { id: 'reviews', label: 'Sales Meeting Review' }
      ]},
      { section: 'TOOLS & CHAT', items: [
        { id: 'products', label: 'Products & TDS' },
        { id: 'chat', label: 'Individual Chats' },
        { id: 'accounts', label: 'Accounts Upload History' },
        { id: 'tv', label: 'Office TV Display' }
      ]}
    ];
    if (user.role === 'admin') {
      sections.push({ section: 'ADMIN', items: [{ id: 'settings', label: 'Settings' }] });
    }
    return sections;
  }

  function renderPageBody() {
    const u = CTX.user;
    switch (CTX.page) {
      case 'home': return S.renderSalesHome(CTX);
      case 'meetings': return S.renderAddMeeting(CTX);
      case 'attendance': return u.role === 'salesperson' ? S.renderSalesAttendance(CTX) : M.renderAttendanceAnalytics(CTX);
      case 'leave': return S.renderLeaveView(CTX);
      case 'accounts': return A.renderAccountsPortal(CTX);
      case 'overview': return M.renderMgmtOverview(CTX);
      case 'profiles': return M.renderEmployeeProfiles(CTX);
      case 'live': return M.renderLiveTracking(CTX);
      case 'trips': return M.renderFieldTrips(CTX);
      case 'visits': return M.renderVisitReports(CTX);
      case 'customers': return M.renderCustomerDatabase(CTX);
      case 'sales': return M.renderSalesPerformance(CTX);
      case 'tasks': return M.renderTasksView(CTX);
      case 'reviews': return M.renderSalesMeetingReview(CTX);
      case 'products': return M.renderProductsLibrary(CTX);
      case 'chat': return M.renderIndividualChats(CTX);
      case 'settings': return M.renderAdminSettings(CTX);
      default: return u.role === 'salesperson' ? S.renderSalesHome(CTX) : M.renderMgmtOverview(CTX);
    }
  }

  function render() {
    const root = document.getElementById('app-root');
    if (!root) return;

    if (!CTX.user) {
      M.stopTvTimers();
      S.stopAutoGpsWatch();
      root.innerHTML = S.renderLogin(CTX);
      return;
    }

    if (!CTX.page) CTX.page = defaultPageFor(CTX.user);

    if (CTX.page === 'tv') {
      root.innerHTML = M.renderTvDisplay(CTX) + `<dialog id="ikan-modal"></dialog>`;
      return;
    }

    M.stopTvTimers();
    if (CTX.user.role === 'salesperson') S.ensureAutoGps();

    const sections = getNavSections(CTX.user);
    const flatNav = sections.flatMap(s => s.items);
    const activeNav = flatNav.find(n => n.id === CTX.page) || flatNav[0];
    const alerts = D.getSmartAlerts(CTX.user, S.getLiveGps());
    const st = D.getState();
    const portalTitle = {
      sales: 'Sales Team Portal',
      management: 'Management Dashboard',
      accounts: 'Accounts Portal',
      tv: 'Office TV Display'
    }[D.PORTAL_MODE] || 'IKAN Portal';

    root.innerHTML = `
      <div class="app-shell">
        <aside class="sidebar ${CTX.mobileMenu ? 'open' : ''}">
          <div class="sidebar-head">
            <div class="logo-box" style="padding:5px 9px">${S.logoHtml(22)}</div>
            <div style="min-width:0">
              <strong style="display:block;color:#fff;font-size:14px">${D.esc(portalTitle)}</strong>
              <small style="color:#86a6c7;font-size:11px">IKAN Workspace</small>
            </div>
          </div>

          <nav class="sidebar-nav" aria-label="Workspace navigation">
            ${sections.map(sec => `
              <div class="sidebar-section">${D.esc(sec.section)}</div>
              ${sec.items.map(it => `
                <button type="button" class="nav-item ${CTX.page === it.id ? 'active' : ''}" onclick="IKAN_APP.nav('${it.id}')">
                  <span>${D.esc(it.label)}</span>
                  ${it.badge ? `<span class="nav-badge">${it.badge}</span>` : ''}
                </button>
              `).join('')}
            `).join('')}
          </nav>

          <div class="sidebar-profile">
            ${CTX.user.role === 'salesperson' ? S.avatarHtml(CTX.user.id, 'avatar-sm') : `<span class="avatar-initials" style="width:34px;height:34px;font-size:12px">${D.esc((CTX.user.name || 'IK').slice(0, 2).toUpperCase())}</span>`}
            <div style="min-width:0">
              <strong style="display:block;font-size:13px">${D.esc(CTX.user.name)}</strong>
              <small style="display:block;overflow:hidden;text-overflow:ellipsis">${D.esc(CTX.user.title || CTX.user.department || 'Authorized User')}</small>
            </div>
          </div>
        </aside>

        <header class="topbar">
          <div class="topbar-brand">
            <button type="button" class="topbar-btn mobile-menu-btn" onclick="IKAN_APP.toggleMenu()" aria-label="Toggle Menu">☰</button>
            <span class="topbar-title">${D.esc(activeNav ? activeNav.label : portalTitle)}</span>
          </div>
          <div class="topbar-meta">
            <span class="topbar-pill hide-mobile">${st.settings.appsScriptUrl ? (st.syncPending ? 'Offline (Sync Queued)' : 'Cloud Synced' + (st.lastSyncAt ? ' · ' + D.esc(st.lastSyncAt) : '')) : 'Local Mode'}</span>
            <button type="button" class="topbar-btn" onclick="IKAN_APP.openNotifications()">Alerts (${alerts.length})</button>
            <button type="button" class="topbar-btn" onclick="IKAN_APP.logout()">Sign Out</button>
          </div>
        </header>

        <main class="main-area" onclick="if(window.innerWidth<=960 && IKAN_APP.isMenuOpen()) IKAN_APP.toggleMenu(false)">
          <div class="page-header between">
            <div>
              <div class="page-crumb">${D.esc(portalTitle)} · ${D.fmtDate(D.todayIso())}</div>
              <h1>${D.esc(activeNav ? activeNav.label : 'Dashboard')}</h1>
            </div>
          </div>
          ${renderPageBody()}
        </main>
      </div>
      <dialog id="ikan-modal"></dialog>
    `;

    // Initialize interactive Leaflet street maps after DOM mounts
    if (M.mountLeafletMaps) M.mountLeafletMaps();
  }

  function handleLogin(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const res = D.authenticate(fd.get('identifier'), fd.get('password'));
    if (!res.user) {
      CTX.loginError = res.error;
      render();
      return;
    }
    CTX.user = res.user;
    CTX.loginError = '';
    CTX.page = defaultPageFor(res.user);
    D.saveSession(res.user);
    render();
  }

  function logout() {
    S.stopAutoGpsWatch();
    M.stopTvTimers();
    CTX.user = null;
    CTX.page = '';
    CTX.mobileMenu = false;
    D.saveSession(null);
    render();
  }

  function nav(page) {
    CTX.page = page;
    CTX.mobileMenu = false;
    render();
    window.scrollTo && window.scrollTo(0, 0);
  }

  function toggleMenu(force) {
    CTX.mobileMenu = typeof force === 'boolean' ? force : !CTX.mobileMenu;
    render();
  }

  let FILTER_TIMER = null;
  function setFilter(key, value, debounce) {
    CTX[key] = value;
    if (debounce) {
      clearTimeout(FILTER_TIMER);
      FILTER_TIMER = setTimeout(() => render(), 180);
    } else render();
  }

  function openNotifications() {
    const alerts = D.getSmartAlerts(CTX.user, S.getLiveGps());
    S.openModal(`Smart Notifications (${alerts.length})`, alerts.length ? `
      <div class="stack" style="gap:10px">
        ${alerts.map(a => `
          <div class="draft-card" style="border-left:4px solid ${a.level === 'red' ? 'var(--red-600)' : (a.level === 'amber' ? '#d97706' : (a.level === 'green' ? 'var(--green-600)' : 'var(--blue-500)'))}">
            <strong style="display:block">${D.esc(a.title)}</strong>
            <small>${D.esc(a.text)}</small>
          </div>
        `).join('')}
      </div>
    ` : `<p class="muted">No active notifications right now.</p>`);
  }

  global.IKAN_APP = {
    render, handleLogin, logout, nav, toggleMenu, setFilter, openNotifications,
    getUser: () => CTX.user,
    getPage: () => CTX.page,
    getCtx: () => CTX,
    isMenuOpen: () => CTX.mobileMenu
  };

  document.addEventListener('DOMContentLoaded', render);
})(window);
