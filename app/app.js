/* IKAN Sales & Employee Management System — Ultra-Simple Top-Bar Full-Width Shell (Layout B) */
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
    liveEmpFilter: 'adil',
    liveDate: D.todayIso(),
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

  // Ultra-Simple Top-Bar Groups (ONLY 5-6 clean buttons — ZERO sidebar clutter — EVERYTHING included!)
  function getTopGroups(user) {
    const st = D.getState();
    const pendLeave = st.leaveRequests.filter(r => r.status === 'Pending').length;
    const openTasks = st.tasks.filter(t => !['Completed', 'Cancelled'].includes(t.status) && (user.role !== 'salesperson' || t.salespersonId === user.id)).length;
    const quotes = st.quotations || [];
    const accQuoteBadge = quotes.filter(q => q.status === 'Requested' || q.status === 'LPO Submitted').length;
    const spQuoteBadge = quotes.filter(q => q.salespersonId === user.id && (q.status === 'Quotation Ready' || q.status === 'Clarification Needed')).length;

    if (D.PORTAL_MODE === 'accounts' || user.role === 'accounts') {
      return [
        { id: 'accounts', label: 'Excel Sales Upload', pages: ['accounts'] },
        { id: 'quotations', label: 'Quotations & LPO', badge: accQuoteBadge || '', pages: ['quotations'] },
        { id: 'chat', label: 'Sales Chat', pages: ['chat'] },
        { id: 'sales', label: 'Sales Performance', pages: ['sales'] }
      ];
    }

    if (user.role === 'salesperson') {
      return [
        { id: 'home', label: 'Home & Meeting Form', pages: ['home', 'meetings'] },
        { id: 'attendance', label: 'Attendance & Leave', pages: ['attendance', 'leave'], subs: [['attendance', 'My Attendance'], ['leave', 'Leave & Vacation']] },
        { id: 'quotations', label: 'Quotations & LPO', badge: spQuoteBadge || '', pages: ['quotations'] },
        { id: 'visits', label: 'My Visits & Clients', pages: ['visits', 'clients'], subs: [['visits', 'My Visit Reports'], ['clients', 'Clients Directory']] },
        { id: 'tasks', label: 'Tasks & Chat', badge: openTasks || '', pages: ['tasks', 'chat'], subs: [['tasks', 'My Tasks'], ['chat', 'My Chat']] }
      ];
    }

    const groups = [
      { id: 'overview', label: 'Dashboard', pages: ['overview'] },
      { id: 'live', label: 'Live Map & Routes', pages: ['live', 'trips'], subs: [['live', 'Full-Day Route Map'], ['trips', 'Field Trips Log']] },
      { id: 'profiles', label: 'Team & Attendance', badge: pendLeave || '', pages: ['profiles', 'attendance', 'leave'], subs: [['profiles', 'Employee Profiles'], ['attendance', 'Attendance Analytics'], ['leave', 'Leave & Vacation']] },
      { id: 'visits', label: 'Visits & Sales', badge: accQuoteBadge || '', pages: ['visits', 'quotations', 'sales', 'customers', 'accounts'], subs: [['visits', 'Visit Reports'], ['quotations', 'Quotations & LPO'], ['sales', 'Sales Performance'], ['customers', 'Clients Database'], ['accounts', 'Accounts Uploads']] },
      { id: 'tasks', label: 'Tasks & Chat', badge: openTasks || '', pages: ['tasks', 'chat'], subs: [['tasks', 'Task Management'], ['chat', 'Individual Chats']] }
    ];
    if (user.role === 'admin') groups.push({ id: 'settings', label: 'Settings', pages: ['settings'] });
    return groups;
  }

  function renderPageBody() {
    const u = CTX.user;
    switch (CTX.page) {
      case 'home': return S.renderSalesHome(CTX);
      case 'meetings': return S.renderSalesHome(CTX);
      case 'attendance': return u.role === 'salesperson' ? S.renderSalesAttendance(CTX) : M.renderAttendanceAnalytics(CTX);
      case 'leave': return S.renderLeaveView(CTX);
      case 'accounts': return A.renderAccountsPortal(CTX);
      case 'overview': return M.renderMgmtOverview(CTX);
      case 'profiles': return M.renderEmployeeProfiles(CTX);
      case 'live': return M.renderLiveTracking(CTX);
      case 'trips': return M.renderFieldTrips(CTX);
      case 'visits': return M.renderVisitReports(CTX);
      case 'quotations': return M.renderQuotationsView(CTX);
      case 'clients': return M.renderCustomerDatabase(CTX);
      case 'customers': return M.renderCustomerDatabase(CTX);
      case 'sales': return u.role === 'salesperson' ? S.renderSalesHome(CTX) : M.renderSalesPerformance(CTX);
      case 'tasks': return M.renderTasksView(CTX);
      case 'reviews': return M.renderTasksView(CTX);
      case 'products': return M.renderTasksView(CTX);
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

    const groups = getTopGroups(CTX.user);
    const activeGroup = groups.find(g => g.pages.includes(CTX.page)) || groups[0];
    const activeSub = activeGroup.subs && activeGroup.subs.find(([id]) => id === CTX.page);
    const pageTitle = activeSub ? activeSub[1] : activeGroup.label;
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
        <!-- Clean 6-Item Dark Navy Sidebar (Matching User's Preferred Compact Layout) -->
        <aside class="sidebar ${CTX.mobileMenu ? 'open' : ''}">
          <div class="sidebar-head">
            <div class="logo-box" style="padding:5px 9px">${S.logoHtml(22)}</div>
            <div style="min-width:0">
              <strong style="display:block;color:#fff;font-size:14px">${D.esc(portalTitle)}</strong>
              <small style="color:#86a6c7;font-size:11px">IKAN Workspace</small>
            </div>
          </div>

          <nav class="sidebar-nav" aria-label="Workspace navigation">
            ${groups.map(g => `
              <button type="button" class="nav-item ${activeGroup.id === g.id ? 'active' : ''}" onclick="IKAN_APP.nav('${g.id}')">
                <span>${D.esc(g.label)}</span>
                ${g.badge ? `<span class="nav-badge">${g.badge}</span>` : ''}
              </button>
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
            <span class="topbar-title">${D.esc(pageTitle)}</span>
          </div>

          <div class="topbar-meta">
            <span class="topbar-pill hide-mobile">${st.settings.appsScriptUrl ? (st.syncPending ? 'Offline' : 'Cloud Synced') : 'Local'}</span>
            <button type="button" class="topbar-btn" onclick="IKAN_APP.openNotifications()">Alerts (${alerts.length})</button>
            <button type="button" class="topbar-btn" onclick="IKAN_APP.logout()">Sign Out</button>
          </div>
        </header>

        <main class="main-area" onclick="if(window.innerWidth<=960 && IKAN_APP.isMenuOpen()) IKAN_APP.toggleMenu(false)">
          <div class="page-header between">
            <div>
              <div class="page-crumb">${D.esc(portalTitle)} · ${D.esc(CTX.user.name)} · ${D.fmtDate(D.todayIso())}</div>
              <h1>${D.esc(pageTitle)}</h1>
            </div>
          </div>

          ${activeGroup.subs ? `
            <div class="subtab-bar">
              ${activeGroup.subs.map(([id, lbl]) => `
                <button type="button" class="${CTX.page === id ? 'active' : ''}" onclick="IKAN_APP.nav('${id}')">${D.esc(lbl)}</button>
              `).join('')}
            </div>
          ` : ''}

          ${renderPageBody()}
        </main>
      </div>
      <dialog id="ikan-modal"></dialog>
    `;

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
