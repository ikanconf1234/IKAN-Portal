/* IKAN Sales & Employee Management System — Centralized Database, Policies & Sync Engine */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'ikan_portal_master_state_v3';
  const PORTAL_MODE = global.__IKAN_PORTAL_MODE__ || 'sales'; // 'sales' | 'management' | 'accounts' | 'tv'
  const SESSION_KEY = 'ikan_portal_session_v3_' + PORTAL_MODE;

  const ASSETS = global.__IKAN_ASSETS__ || {};
  const SEED_VISITS = Array.isArray(global.__IKAN_VISITS__) ? global.__IKAN_VISITS__ : [];

  // Verified Active & Archived Employee Profiles (Stage 03 — NO SALARY ANYWHERE)
  const DEFAULT_EMPLOYEES = [
    { id: 'adil', name: 'Adil', email: 'ikansales@ikaninc.com', joiningDate: '2023-01-06', department: 'Sales Department', active: true, aliases: ['adil', "adils'sales", "adil's sales"] },
    { id: 'ajay', name: 'Ajay', email: 'ajay@ikaninc.com', joiningDate: '2006-08-19', department: 'Sales Department', active: true, aliases: ['ajay', "ajay' s'sales", "ajay's sales", 'ajayan'] },
    { id: 'jenny', name: 'Jenny', email: 'jenny@ikaninc.com', joiningDate: '2023-06-13', department: 'Sales Department', active: true, aliases: ['jenny', "jenny's sales"] },
    { id: 'essam', name: 'Essam', email: 'essam@ikaninc.com', joiningDate: '2025-04-01', department: 'Sales Department', active: false, archived: true, aliases: ['essam', "essam's sales", "essam's sales "] }
  ];

  // Verified Management & Accounts Access (Stage 08)
  const MANAGEMENT_USERS = [
    { id: 'shylesh', name: 'Shylesh', email: 'shylesh@ikaninc.com', role: 'manager', title: 'Manager', canApproveLeave: true, canApproveAttendance: true, canAssignTasks: true, canConductReviews: true, hasAccountsAccess: true },
    { id: 'binoy', name: 'Binoy', email: 'binoy@ikaninc.com', role: 'owner', title: 'Owner', canApproveLeave: false, canApproveAttendance: false, canAssignTasks: false, canConductReviews: false, hasAccountsAccess: false }
  ];

  const ACCOUNTS_USERS = [
    { id: 'shainy', name: 'Shainy', email: 'shainy@ikaninc.com', role: 'accounts', title: 'Accounts Department' },
    { id: 'vijay', name: 'Vijay', email: 'accounts@ikaninc.com', role: 'accounts', title: 'Accounts Department' },
    { id: 'shylesh', name: 'Shylesh', email: 'shylesh@ikaninc.com', role: 'accounts', title: 'Manager · Accounts' }
  ];

  // Initial passwords — immediately changeable inside Hidden Admin -> Settings -> Passwords
  const DEFAULT_PASSWORDS = {
    adil: 'ikan123',
    ajay: 'ikan123',
    jenny: 'ikan123',
    shylesh: 'ikan123',
    binoy: 'ikan123',
    shainy: 'ikan123',
    vijay: 'ikan123',
    ikan_sysadmin: 'IkanAdmin#2027'
  };

  // Verified Section 13 Company Types (24 + historical compatibility)
  const DEFAULT_COMPANY_TYPES = [
    'Developer', 'Client / Owner', 'Main Contractor', 'Subcontractor', 'Consultant',
    'Engineering Consultant', 'Architect', 'Interior Designer', 'Marble Contractor',
    'Stone Supplier', 'Tile Supplier', 'Tile Contractor', 'Flooring Contractor',
    'Waterproofing Contractor', 'Sealant Applicator', 'Construction Chemical Supplier',
    'Building Material Supplier', 'Distributor', 'Dealer', 'Retailer',
    'Fit-Out Contractor', 'Facilities Management Company', 'Government Organization', 'Other'
  ];

  // Verified Section 14 Categorized Meeting Types (separating physical visits vs. non-physical)
  const DEFAULT_MEETING_CATEGORIES = [
    {
      group: 'Customer Development', physical: true,
      items: ['New Customer Introduction', 'Existing Customer Meeting', 'Potential Customer Development', 'Customer Relationship Visit', 'Distributor / Dealer Meeting', 'Business Development Meeting']
    },
    {
      group: 'Project and Construction', physical: true,
      items: ['Project Introduction', 'Project Site Visit', 'Main Contractor Meeting', 'Subcontractor Meeting', 'Consultant Meeting', 'Architect / Interior Designer Meeting', 'Developer / Client Meeting', 'Procurement Department Meeting', 'Project Manager Meeting', 'QA/QC Department Meeting', 'Site Engineer Meeting', 'Marble & Stone Contractor Meeting']
    },
    {
      group: 'Technical and Product', physical: true,
      items: ['Product Presentation', 'Product Demonstration', 'Technical Discussion', 'Material Specification Discussion', 'Material Submittal Follow-up', 'Material Approval Follow-up', 'Prequalification Follow-up', 'Sample Submission', 'Sample Approval Follow-up', 'Mock-up / Trial Application', 'Site Inspection', 'Product Testing', 'Application Training', 'Technical Support', 'Product Complaint / Investigation']
    },
    {
      group: 'Commercial and Sales', physical: true,
      items: ['Sales Enquiry', 'Quotation Submission', 'Quotation Follow-up', 'Price Negotiation', 'Tender Discussion', 'Purchase Order Follow-up', 'Order Confirmation', 'Delivery Coordination', 'Payment Follow-up', 'Outstanding Payment Collection', 'After-Sales Support']
    },
    {
      group: 'Other Activities', physical: false,
      items: ['Exhibition / Trade Show', 'Market Survey', 'Competitor Analysis', 'Internal Sales Meeting', 'Online Meeting', 'Telephone Follow-up', 'Other']
    }
  ];

  const NON_PHYSICAL_TYPES = new Set(['Online Meeting', 'Telephone Follow-up', 'Internal Sales Meeting']);

  const PAYMENT_TERMS = [
    '100% Advance Cash',
    '100% Advance Bank Transfer',
    'Ready Cash on Delivery (COD)',
    'Current Dated Cheque (CDC)',
    'Post Dated Cheque (PDC) — 30 Days',
    'Post Dated Cheque (PDC) — 45 Days',
    'Post Dated Cheque (PDC) — 60 Days',
    'Post Dated Cheque (PDC) — 90 Days',
    'Credit — 30 Days',
    'Credit — 45 Days',
    'Credit — 60 Days',
    '50% Advance / 50% on Delivery',
    'Letter of Credit (LC)',
    'Other'
  ];

  const DEFAULT_SETTINGS = {
    brandName: 'IKAN',
    officeName: 'IKAN Office',
    officeLat: 25.1080264,
    officeLng: 55.2265437,
    officeMapsUrl: 'https://maps.app.goo.gl/sozUuRMbMfYdmkyz6',
    geofenceRadiusM: 50,
    gpsAccuracyThresholdM: 120,
    dwellConfirmCount: 2,
    shiftStart: '07:00',
    shiftEnd: '16:30',
    standardAttendanceMins: 570, // 9h 30m
    graceMinutes: 15,
    weeklyOffDays: [0, 6],
    gpsRetentionDays: 90,
    tvRotationSeconds: 20,
    appsScriptUrl: 'https://script.google.com/macros/s/AKfycbyuU9-Sd2QH0MXP5JbVDYAGaypYz97p2cp6QtJVdrfRwByrB9Bz_8grpKuDk-Zaxd5y/exec',
    autoSyncEnabled: true,
    companyTypes: [...DEFAULT_COMPANY_TYPES],
    meetingCategories: JSON.parse(JSON.stringify(DEFAULT_MEETING_CATEGORIES)),
    notificationsConfig: {
      forgottenStart: true, forgottenEnd: true, gpsDisabled: true, pendingReports: true,
      tasks: true, leave: true, accountsUploads: true, syncFailure: true
    }
  };

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function nowUae() { return new Date(Date.now() + 4 * 3600 * 1000); }
  function todayIso() { return nowUae().toISOString().slice(0, 10); }
  function nowTimeHm() { return nowUae().toISOString().slice(11, 16); }
  function nowTimeHms() { return nowUae().toISOString().slice(11, 19); }
  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { timeZone: 'UTC', day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtDateFull(iso) {
    if (!iso) return '—';
    const d = new Date(String(iso).slice(0, 10) + 'T00:00:00Z');
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  }
  function fmtAed(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return 'Not Entered';
    return 'AED ' + Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtNum(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return 'Not Entered';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }

  function calcLateMinutes(arrivalHm, settings) {
    if (!arrivalHm || !/^\d{2}:\d{2}$/.test(arrivalHm)) return 0;
    const cfg = settings || DEFAULT_SETTINGS;
    const [sh, sm] = cfg.shiftStart.split(':').map(Number);
    const [ah, am] = arrivalHm.split(':').map(Number);
    const diff = (ah * 60 + am) - (sh * 60 + sm);
    return diff > cfg.graceMinutes ? diff : 0;
  }

  function minsBetween(startHm, endHm) {
    if (!startHm || !endHm) return 0;
    const [h1, m1] = startHm.split(':').map(Number);
    const [h2, m2] = endHm.split(':').map(Number);
    return Math.max(0, (h2 * 60 + m2) - (h1 * 60 + m1));
  }

  function fmtDuration(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
  }
  function fmtLate(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    return m < 60 ? (m + 'm') : (Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm');
  }

  function distanceMetres(lat1, lng1, lat2, lng2) {
    const R = 6371000, rad = d => (d * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function calendarDays(s, e) {
    if (!s || !e) return 0;
    const a = Date.parse(s + 'T00:00:00Z'), b = Date.parse(e + 'T00:00:00Z');
    return (isNaN(a) || isNaN(b) || b < a) ? 0 : Math.round((b - a) / 86400000) + 1;
  }

  function classifyChannel(meetingType) {
    const t = String(meetingType || '');
    if (t === 'Online Meeting') return 'Online';
    if (t === 'Telephone Follow-up') return 'Telephone';
    if (t === 'Internal Sales Meeting') return 'Internal';
    return 'Physical';
  }

  function normalizeVisit(v, idx) {
    const rawName = String(v.salespersonName || v.name || '').trim().toUpperCase();
    const emp = DEFAULT_EMPLOYEES.find(e => e.name.toUpperCase() === rawName);
    if (!emp) return null;
    const mType = v.meetingType || 'Other';
    return {
      recordId: v.recordId || uid('visit'),
      id: idx,
      salespersonId: emp.id,
      salespersonName: emp.name,
      archivedEmployee: Boolean(emp.archived),
      date: (v.date || '').slice(0, 10) || todayIso(),
      companyName: (v.companyName || '').trim(),
      companyType: (v.companyType || '').trim(),
      otherCompanyType: v.otherCompanyType || '',
      personName: (v.personName || '').trim(),
      designation: (v.designation || '').trim(),
      countryCode: v.countryCode || '+971',
      contactNumber: (v.contactNumber || '').trim(),
      emailId: (v.emailId || '').trim(),
      meetingType: mType,
      channel: v.channel || classifyChannel(mType),
      description: (v.description || '').trim(),
      remarks: (v.remarks || '').trim(),
      latitude: v.latitude || '',
      longitude: v.longitude || '',
      googleMapsLink: v.googleMapsLink || (v.latitude && v.longitude ? `https://www.google.com/maps?q=${v.latitude},${v.longitude}` : ''),
      fieldTripNumber: v.fieldTripNumber || null,
      attendanceSessionId: v.attendanceSessionId || '',
      arrivalTime: v.arrivalTime || '',
      departureTime: v.departureTime || '',
      visitDurationMins: v.visitDurationMins || null,
      timestamp: v.timestamp || new Date().toISOString()
    };
  }

  // Build centralized Customer Database from verified visits without duplicates (Section 15)
  function buildSeedCustomers(visits) {
    const map = {};
    visits.filter(v => !v.archivedEmployee && v.companyName).forEach(v => {
      const key = v.companyName.trim().toLowerCase();
      if (!map[key]) {
        map[key] = {
          id: 'cust-' + key.replace(/[^a-z0-9]+/g, '').slice(0, 14) + '-' + Object.keys(map).length,
          companyName: v.companyName.trim(),
          companyType: v.companyType || '',
          assignedTo: v.salespersonId || '',
          contacts: [],
          locations: [],
          createdBy: v.salespersonName,
          createdDate: v.date,
          visitCount: 0,
          lastVisitDate: v.date
        };
      }
      const c = map[key];
      c.visitCount++;
      if (v.date > c.lastVisitDate) c.lastVisitDate = v.date;
      if (v.companyType && !c.companyType) c.companyType = v.companyType;
      if (v.personName) {
        const exists = c.contacts.some(p => p.personName.toLowerCase() === v.personName.toLowerCase());
        if (!exists) {
          c.contacts.push({
            personName: v.personName,
            designation: v.designation || '',
            countryCode: v.countryCode || '+971',
            contactNumber: v.contactNumber || '',
            emailId: v.emailId || ''
          });
        }
      }
      if (v.latitude && v.longitude) {
        const hasLoc = c.locations.some(l => distanceMetres(Number(l.lat), Number(l.lng), Number(v.latitude), Number(v.longitude)) < 120);
        if (!hasLoc) c.locations.push({ lat: v.latitude, lng: v.longitude, label: v.companyName });
      }
    });
    return Object.values(map).sort((a, b) => a.companyName.localeCompare(b.companyName));
  }

  function createEmptySalesRec() {
    return { annualTarget: null, quarterlyTargets: [null, null, null, null], monthlyTargets: Array(12).fill(null), monthlyActuals: Array(12).fill(null), warnings: [] };
  }

  function createEmptySalesYear(employees) {
    const obj = {};
    (employees || DEFAULT_EMPLOYEES).forEach(e => { obj[e.id] = createEmptySalesRec(); });
    return obj;
  }

  function createDefaultState() {
    const visits = SEED_VISITS.map((v, i) => normalizeVisit(v, i)).filter(Boolean);
    const customers = buildSeedCustomers(visits);
    const leaveBalances = {};
    DEFAULT_EMPLOYEES.filter(e => e.active).forEach(e => {
      leaveBalances[e.id] = { entitlement: 30, carryForward: 0, usedOpening: 0, hrConfirmed: false };
    });
    return {
      version: 3,
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      employees: JSON.parse(JSON.stringify(DEFAULT_EMPLOYEES)),
      passwords: { ...DEFAULT_PASSWORDS },
      visits,
      customers,
      attendance: [],       // Sessions: { id, salespersonId, date, startTime, endTime, lateMinutes, workLocation, insideOffice, fieldTrips:[{tripNumber,departTime,returnTime,distanceM,durationMins,stops:[]}], detectedStops:[], personalDeductions:[{id,durationMins,reason,explanation,status,approvedBy,approvedAt}], events:[{time,label,mode,status,durationMins,lat,lng}], officeMinutes, outsideMinutes, travelDistanceM, lastLat, lastLng, lastLocationLabel, lastGpsAt, correctedByAdmin, correctionReason }
      gpsLogs: [],
      pendingReports: [],   // Unfinished drafts persisted safely
      leaveRequests: [],
      leaveBalances,
      tasks: [],
      reviews: [],
      products: [
        { id: 'prod-1', brand: 'IKAN', category: 'Tile Adhesive', name: 'IKAN FlexiBond C2TES1', sku: 'IK-FB-25', description: 'High-flexibility polymer-modified cementitious adhesive for porcelain, ceramic & natural stone.', docs: [{ id: 'doc-1', type: 'TDS', name: 'IKAN FlexiBond TDS.pdf', url: '' }] },
        { id: 'prod-2', brand: 'AquaMix', category: 'Sealer', name: "AquaMix Sealer's Choice Gold", sku: 'AM-SCG-01', description: 'Premium no-sheen penetrating sealer for natural stone, marble, granite & grout.', docs: [{ id: 'doc-2', type: 'TDS', name: 'Sealers Choice Gold TDS.pdf', url: '' }] },
        { id: 'prod-3', brand: 'IKAN', category: 'Waterproofing', name: 'IKAN HydroShield 2K', sku: 'IK-HS2K-30', description: 'Two-component flexible acrylic-cementitious waterproofing membrane for wet areas & balconies.', docs: [{ id: 'doc-3', type: 'TDS', name: 'HydroShield 2K TDS.pdf', url: '' }] },
        { id: 'prod-4', brand: 'AquaMix', category: 'Grout', name: 'AquaMix UltraGrouts Epoxy', sku: 'AM-EPX-05', description: 'Stain-proof chemical-resistant 3-part epoxy grout for heavy commercial & wet floors.', docs: [{ id: 'doc-4', type: 'TDS', name: 'UltraGrouts Epoxy TDS.pdf', url: '' }] },
        { id: 'prod-5', brand: 'IKAN', category: 'Tile Adhesive', name: 'IKAN StoneMaster White', sku: 'IK-SMW-25', description: 'Non-staining white adhesive engineered for light marble, limestone & glass mosaic.', docs: [{ id: 'doc-5', type: 'TDS', name: 'StoneMaster White TDS.pdf', url: '' }] },
        { id: 'prod-6', brand: 'AquaMix', category: 'Sealer', name: "AquaMix Enrich'N'Seal", sku: 'AM-ENS-01', description: 'Color-enhancing penetrating sealer for tumbled marble, travertine, slate & unpolished stone.', docs: [{ id: 'doc-6', type: 'TDS', name: 'Enrich N Seal TDS.pdf', url: '' }] }
      ],
      chats: { adil: [], ajay: [], jenny: [] },
      accountsChats: { adil: [], ajay: [], jenny: [] },
      quotations: [],
      salesData: { '2025': createEmptySalesYear(), '2026': createEmptySalesYear(), '2027': createEmptySalesYear() },
      accountsUploads: [],  // Upload history + snapshots for restore
      latestSalesUpdateDate: '',
      notifications: [],
      auditLog: [],
      lastSyncAt: '',
      lastSyncError: '',
      syncPending: false
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const p = JSON.parse(raw);
      const base = createDefaultState();
      const merged = {
        ...base,
        ...p,
        settings: { ...base.settings, ...(p.settings || {}), notificationsConfig: { ...base.settings.notificationsConfig, ...((p.settings && p.settings.notificationsConfig) || {}) } },
        passwords: { ...base.passwords, ...(p.passwords || {}) },
        employees: Array.isArray(p.employees) && p.employees.length ? p.employees : base.employees,
        leaveBalances: { ...base.leaveBalances, ...(p.leaveBalances || {}) },
        salesData: { ...base.salesData, ...(p.salesData || {}) },
        accountsUploads: Array.isArray(p.accountsUploads) ? p.accountsUploads : [],
        pendingReports: Array.isArray(p.pendingReports) ? p.pendingReports : [],
        products: Array.isArray(p.products) && p.products.length ? p.products : base.products,
        chats: { ...base.chats, ...(p.chats || {}) },
        accountsChats: { ...base.accountsChats, ...(p.accountsChats || {}) },
        quotations: Array.isArray(p.quotations) ? p.quotations : []
      };
      // Ensure all seed visits exist
      const seen = new Set((merged.visits || []).map(v => v.recordId));
      base.visits.forEach(sv => { if (!seen.has(sv.recordId)) merged.visits.push(sv); });
      if (!Array.isArray(merged.customers) || !merged.customers.length) merged.customers = buildSeedCustomers(merged.visits);
      return merged;
    } catch {
      return createDefaultState();
    }
  }

  let STATE = loadState();

  function getActiveEmployees() {
    return (STATE.employees || DEFAULT_EMPLOYEES).filter(e => e.active !== false && !e.archived);
  }
  function getAllEmployees() {
    return STATE.employees || DEFAULT_EMPLOYEES;
  }

  function upsertCustomerRecord(rec) {
    if (!rec || !rec.companyName || !String(rec.companyName).trim()) return null;
    const comp = String(rec.companyName).trim();
    const key = comp.toLowerCase();
    let cust = STATE.customers.find(c => c.companyName.trim().toLowerCase() === key);
    const isNew = !cust;
    if (!cust) {
      cust = {
        id: uid('cust'),
        companyName: comp,
        companyType: (rec.companyType || '').trim(),
        assignedTo: (rec.assignedTo || '').trim(),
        contacts: [],
        locations: [],
        createdBy: rec.createdBy || rec.salespersonName || 'System',
        createdDate: rec.date || todayIso(),
        visitCount: 0,
        lastVisitDate: rec.countVisit ? (rec.date || todayIso()) : ''
      };
      STATE.customers.push(cust);
      STATE.customers.sort((a, b) => a.companyName.localeCompare(b.companyName));
    }
    if (rec.countVisit) {
      cust.visitCount = (cust.visitCount || 0) + 1;
      if ((rec.date || '') >= (cust.lastVisitDate || '')) cust.lastVisitDate = rec.date || todayIso();
    }
    if (rec.companyType && String(rec.companyType).trim()) cust.companyType = String(rec.companyType).trim();
    if (rec.assignedTo && String(rec.assignedTo).trim()) cust.assignedTo = String(rec.assignedTo).trim();
    if (rec.personName && String(rec.personName).trim()) {
      const pName = String(rec.personName).trim();
      const ex = cust.contacts.find(p => p.personName.toLowerCase() === pName.toLowerCase());
      if (ex) {
        if (rec.designation) ex.designation = String(rec.designation).trim();
        if (rec.contactNumber) ex.contactNumber = String(rec.contactNumber).trim();
        if (rec.emailId) ex.emailId = String(rec.emailId).trim();
      } else {
        cust.contacts.push({
          personName: pName,
          designation: String(rec.designation || '').trim(),
          countryCode: String(rec.countryCode || '+971').trim() || '+971',
          contactNumber: String(rec.contactNumber || '').trim(),
          emailId: String(rec.emailId || '').trim()
        });
      }
    }
    if (rec.latitude && rec.longitude) {
      const near = cust.locations.some(l => distanceMetres(Number(l.lat), Number(l.lng), Number(rec.latitude), Number(rec.longitude)) < 120);
      if (!near) cust.locations.push({ lat: rec.latitude, lng: rec.longitude, label: comp });
    }
    return { cust, isNew };
  }

  function upsertCustomerFromVisit(visit) {
    if (!visit || !visit.companyName) return;
    return upsertCustomerRecord({ ...visit, assignedTo: visit.salespersonId || '', countVisit: true });
  }

  let DEMO_MODE = false;
  let REAL_STATE_BACKUP = null;

  function saveState(auditAction, actorRole) {
    const keepDays = Math.max(7, Number(STATE.settings.gpsRetentionDays || 90));
    const cutoff = new Date(Date.now() - keepDays * 86400000).toISOString().slice(0, 10);
    STATE.gpsLogs = (STATE.gpsLogs || []).filter(g => !g.date || g.date >= cutoff);

    if (auditAction) {
      STATE.auditLog.unshift({
        id: uid('aud'),
        at: nowUae().toISOString().replace('T', ' ').slice(0, 19) + ' UAE',
        actor: actorRole === 'admin' ? 'Administrator' : (actorRole || 'User'),
        action: auditAction
      });
      if (STATE.auditLog.length > 500) STATE.auditLog.length = 500;
    }
    // Never overwrite localStorage or live Google Sheet while Demo Mode is active
    if (DEMO_MODE) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch (e) { console.warn(e); }

    if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled) {
      if (navigator.onLine === false) {
        STATE.syncPending = true;
        STATE.lastSyncError = 'Offline — saved locally, auto-sync queued.';
      } else {
        void pushSyncPayload(actorRole === 'admin');
      }
    }
  }

  async function pushSyncPayload(isAdminOverwrite) {
    if (DEMO_MODE) return { ok: true, message: 'Demo Mode active (cloud sync paused).' };
    const url = (STATE.settings.appsScriptUrl || '').trim();
    if (!url) return { ok: false, message: 'Cloud URL not yet configured.' };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'syncState', isAdminOverwrite: Boolean(isAdminOverwrite), payload: STATE })
      });
      const json = await res.json();
      if (json && json.ok) {
        STATE.lastSyncAt = nowTimeHm() + ' UAE';
        STATE.lastSyncError = '';
        STATE.syncPending = false;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch {}
      }
      return { ok: Boolean(json && json.ok), message: (json && json.message) || 'Synced.' };
    } catch (err) {
      STATE.syncPending = true;
      STATE.lastSyncError = 'Offline / sync pending';
      return { ok: false, message: err.message };
    }
  }

  let LAST_SIG = '';
  async function pullSyncPayload(silent) {
    if (DEMO_MODE) return { ok: true, message: 'Demo Mode active.' };
    const url = (STATE.settings.appsScriptUrl || '').trim();
    if (!url) return { ok: false, message: 'Cloud URL not configured.' };
    try {
      const res = await fetch(url + '?action=getAll');
      const json = await res.json();
      if (json && json.ok && json.data) {
        const d = json.data;
        const sig = [
          (d.visits || []).length, (d.attendance || []).length, (d.leaveRequests || []).length,
          (d.tasks || []).length, (d.accountsUploads || []).length, (d.quotations || []).length,
          (d.customers || []).length, d.latestSalesUpdateDate || ''
        ].join('|');
        const changed = sig !== LAST_SIG;
        LAST_SIG = sig;
        STATE.lastSyncAt = nowTimeHm() + ' UAE';
        STATE.lastSyncError = '';
        Object.assign(STATE, d, {
          settings: { ...DEFAULT_SETTINGS, ...(STATE.settings || {}), ...(d.settings || {}) },
          passwords: { ...DEFAULT_PASSWORDS, ...(STATE.passwords || {}), ...(d.passwords || {}) },
          chats: { adil: [], ajay: [], jenny: [], ...(STATE.chats || {}), ...(d.chats || {}) },
          accountsChats: { adil: [], ajay: [], jenny: [], ...(STATE.accountsChats || {}), ...(d.accountsChats || {}) },
          quotations: Array.isArray(d.quotations) ? d.quotations : (STATE.quotations || [])
        });
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE)); } catch {}
        const tag = document.activeElement && document.activeElement.tagName;
        if ((changed || !silent) && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && global.IKAN_APP) {
          global.IKAN_APP.render();
        }
        return { ok: true, message: 'Synced from cloud.' };
      }
      return { ok: false, message: (json && json.message) || 'No cloud snapshot yet.' };
    } catch (err) {
      if (!silent) console.warn(err);
      return { ok: false, message: err.message };
    }
  }

  global.addEventListener && global.addEventListener('online', () => {
    if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled) {
      if (STATE.syncPending) void pushSyncPayload(false);
      else void pullSyncPayload(true);
    }
  });
  global.addEventListener && global.addEventListener('storage', ev => {
    if (ev.key === STORAGE_KEY) {
      STATE = loadState();
      if (global.IKAN_APP && global.IKAN_APP.render) global.IKAN_APP.render();
    }
  });

  // Strict Portal-Aware Authentication (Section 05)
  function authenticate(identifier, password) {
    const id = String(identifier || '').trim().toLowerCase();
    const pw = String(password || '');
    if (!id || !pw) return { user: null, error: 'Enter your email/username and password.' };

    // Hidden Admin — allowed on Management & Accounts portals (never on Sales)
    if (id === 'ikan_sysadmin' || id === 'sysadmin') {
      if (PORTAL_MODE === 'sales') return { user: null, error: 'Invalid credentials.' };
      if (pw === STATE.passwords.ikan_sysadmin) return { user: { id: 'ikan_sysadmin', name: 'Administrator', role: 'admin', isHiddenAdmin: true }, error: '' };
      return { user: null, error: 'Invalid credentials.' };
    }

    if (PORTAL_MODE === 'accounts') {
      const acc = ACCOUNTS_USERS.find(u => u.id === id || u.name.toLowerCase() === id || u.email.toLowerCase() === id);
      if (acc && pw === STATE.passwords[acc.id]) return { user: { ...acc }, error: '' };
      return { user: null, error: 'Authorized Accounts Department credentials required.' };
    }

    if (PORTAL_MODE === 'management' || PORTAL_MODE === 'tv') {
      const mg = MANAGEMENT_USERS.find(u => u.id === id || u.name.toLowerCase() === id || u.email.toLowerCase() === id);
      if (mg && pw === STATE.passwords[mg.id]) return { user: { ...mg }, error: '' };
      return { user: null, error: 'Authorized Management credentials required.' };
    }

    // Sales Team Portal — Active Sales Employees only (Archived Essam cannot sign in)
    const sp = getActiveEmployees().find(e => e.id === id || e.name.toLowerCase() === id || e.email.toLowerCase() === id);
    if (sp && pw === STATE.passwords[sp.id]) return { user: { ...sp, role: 'salesperson' }, error: '' };
    return { user: null, error: 'Invalid employee ID/email or password.' };
  }

  function saveSession(u) { u ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(u)) : sessionStorage.removeItem(SESSION_KEY); }
  function loadSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } }

  function getTodayAttendance(empId) {
    const today = todayIso();
    return STATE.attendance.find(a => a.salespersonId === empId && a.date === today) || null;
  }

  // Section 19 & 20 Credited Attendance Math (9h 30m standard, no auto lunch deduction, verified personal absence & same-day additional work)
  function computeAttendanceSummary(att) {
    const std = Number(STATE.settings.standardAttendanceMins || 570);
    if (!att || !att.startTime) {
      return { gross: 0, personalDeduction: 0, credited: 0, standard: std, additional: 0, shortfall: 0, office: 0, outside: 0, fieldTrips: 0, travelKm: 0 };
    }
    const endRef = att.endTime || nowTimeHm();
    const gross = Math.max(0, minsBetween(att.startTime, endRef));
    const personalDeduction = (att.personalDeductions || [])
      .filter(p => p.status === 'Approved')
      .reduce((s, p) => s + Number(p.durationMins || 0), 0);
    const credited = Math.max(0, gross - personalDeduction);
    const additional = Math.max(0, credited - std);
    const shortfall = att.endTime ? Math.max(0, std - credited) : 0;
    const trips = att.fieldTrips || [];
    const outsideFromTrips = trips.reduce((s, t) => s + (t.returnTime ? minsBetween(t.departTime, t.returnTime) : minsBetween(t.departTime, endRef)), 0);
    const outside = Math.min(gross, Math.max(outsideFromTrips, Number(att.outsideMinutes || 0)));
    const office = Math.max(0, gross - outside);
    const travelKm = Number(((Number(att.travelDistanceM || 0)) / 1000).toFixed(2));
    return { gross, personalDeduction, credited, standard: std, additional, shortfall, office, outside, fieldTrips: trips.length, travelKm };
  }

  function getEmployeeStatus(empId, liveGps) {
    const today = todayIso();
    const onLeave = STATE.leaveRequests.find(r => r.salespersonId === empId && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
    if (onLeave) return { code: 'leave', label: 'On Leave', detail: onLeave.type, dot: 'dot-amber', badge: 'badge-amber' };
    const att = getTodayAttendance(empId);
    if (!att) return { code: 'not_started', label: 'Not Checked In', detail: 'Shift 07:00', dot: 'dot-slate', badge: 'badge-slate' };
    if (att.endTime) return { code: 'done', label: 'Work Completed', detail: `${att.startTime} – ${att.endTime}`, dot: 'dot-slate', badge: 'badge-slate' };
    if (navigator.onLine === false) return { code: 'offline', label: 'Offline', detail: 'Last sync ' + (STATE.lastSyncAt || 'Local'), dot: 'dot-slate', badge: 'badge-slate' };
    if (liveGps && (liveGps.status === 'denied' || liveGps.status === 'unavailable')) {
      return { code: 'gps_unavailable', label: 'GPS Unavailable', detail: att.lastLocationLabel || 'Check GPS permission', dot: 'dot-amber', badge: 'badge-red' };
    }
    const openTrip = (att.fieldTrips || []).find(t => !t.returnTime);
    if (openTrip || att.insideOffice === false || att.workLocation === 'Field') {
      return { code: 'field', label: 'Field Work', detail: openTrip ? `Field Trip ${String(openTrip.tripNumber).padStart(2, '0')}` : (att.lastLocationLabel || 'Outside office'), dot: 'dot-blue', badge: 'badge-blue' };
    }
    return { code: 'office', label: 'In Office', detail: 'Check-in ' + att.startTime, dot: 'dot-green', badge: 'badge-green' };
  }

  function getLeaveSummary(empId, yr) {
    const yearStr = String(yr || '2027');
    const bal = STATE.leaveBalances[empId] || { entitlement: 30, carryForward: 0, usedOpening: 0, hrConfirmed: false };
    const reqs = STATE.leaveRequests.filter(r => r.salespersonId === empId && (r.startDate || '').startsWith(yearStr));
    const today = todayIso();
    let used = Number(bal.usedOpening || 0), reserved = 0, sick = 0, emergency = 0, unpaid = 0, pending = 0;
    reqs.forEach(r => {
      if (r.status === 'Pending') pending++;
      if (r.status === 'Approved') {
        if (r.type === 'Annual Leave' || r.type === 'Vacation') {
          if (r.endDate < today) used += r.days; else reserved += r.days;
        } else if (r.type === 'Sick Leave') sick += r.days;
        else if (r.type === 'Emergency Leave') emergency += r.days;
        else unpaid += r.days;
      }
    });
    const entitlement = Number(bal.entitlement || 30) + Math.min(15, Number(bal.carryForward || 0));
    return { entitlement, carryForward: Math.min(15, Number(bal.carryForward || 0)), annualUsed: used, annualReserved: reserved, available: Math.max(0, entitlement - used - reserved), sickDays: sick, emergencyDays: emergency, unpaidDays: unpaid, pendingCount: pending, hrConfirmed: Boolean(bal.hrConfirmed) };
  }

  // Section 33 Sales Performance Math (missing stays Not Entered, never 0)
  function getSalesMetrics(empId, yearStr, period) {
    const yr = String(yearStr || '2026');
    const yearObj = STATE.salesData[yr] || {};
    const rec = yearObj[empId] || createEmptySalesRec();
    const ranges = { 'Full year': [0, 11], 'Q1': [0, 2], 'Q2': [3, 5], 'Q3': [6, 8], 'Q4': [9, 11] };
    const [mStart, mEnd] = ranges[period || 'Full year'] || [0, 11];
    const qIdx = { 'Q1': 0, 'Q2': 1, 'Q3': 2, 'Q4': 3 }[period];

    let actualSum = 0, recordedMonths = 0, targetSum = 0, targetMonths = 0;
    const rows = [];
    for (let m = mStart; m <= mEnd; m++) {
      const ma = rec.monthlyActuals[m];
      const mt = rec.monthlyTargets[m];
      const hasA = ma !== null && ma !== '' && !isNaN(Number(ma));
      const hasT = mt !== null && mt !== '' && !isNaN(Number(mt));
      if (hasA) { actualSum += Number(ma); recordedMonths++; }
      if (hasT) { targetSum += Number(mt); targetMonths++; }
      rows.push({
        monthIndex: m,
        month: MONTHS[m],
        monthFull: MONTHS_FULL[m],
        actual: hasA ? Number(ma) : null,
        target: hasT ? Number(mt) : null,
        achievement: (hasA && hasT && Number(mt) > 0) ? (Number(ma) / Number(mt)) * 100 : null
      });
    }

    let totalTarget = null;
    if (period === 'Full year' && rec.annualTarget !== null && rec.annualTarget !== '') totalTarget = Number(rec.annualTarget);
    else if (qIdx !== undefined && rec.quarterlyTargets && rec.quarterlyTargets[qIdx] !== null) totalTarget = Number(rec.quarterlyTargets[qIdx]);
    else if (targetMonths > 0) totalTarget = targetSum;

    const totalActual = recordedMonths > 0 ? actualSum : null;
    const remaining = (totalTarget !== null && totalActual !== null) ? Math.max(0, totalTarget - totalActual) : null;
    const aboveTarget = (totalTarget !== null && totalActual !== null) ? Math.max(0, totalActual - totalTarget) : null;
    const achievement = (totalTarget !== null && totalActual !== null && totalTarget > 0) ? (totalActual / totalTarget) * 100 : null;

    return { totalTarget, totalActual, remaining, aboveTarget, achievement, recordedMonths, rows, warnings: rec.warnings || [] };
  }

  function addNotification(targetRole, targetUserId, text) {
    STATE.notifications.unshift({ id: uid('ntf'), targetRole, targetUserId: targetUserId || '', text, createdAt: nowUae().toISOString().replace('T', ' ').slice(0, 16) + ' UAE' });
    if (STATE.notifications.length > 100) STATE.notifications.length = 100;
  }

  function getSmartAlerts(user, liveGps) {
    if (!user) return [];
    const cfg = STATE.settings.notificationsConfig || DEFAULT_SETTINGS.notificationsConfig;
    const alerts = [];
    const today = todayIso();
    const hm = nowTimeHm();
    const dow = nowUae().getUTCDay();
    const isWorkday = !(STATE.settings.weeklyOffDays || [0, 6]).includes(dow);
    const isStaff = user.role === 'salesperson';
    const scopeIds = isStaff ? [user.id] : getActiveEmployees().map(e => e.id);

    if (cfg.syncFailure && STATE.lastSyncError) alerts.push({ level: 'red', title: 'Sync Notice', text: STATE.lastSyncError });

    scopeIds.forEach(empId => {
      const emp = getAllEmployees().find(e => e.id === empId);
      const name = emp ? emp.name : empId;
      const onLeave = STATE.leaveRequests.some(r => r.salespersonId === empId && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
      const att = getTodayAttendance(empId);
      if (cfg.forgottenStart && isWorkday && !onLeave && !att && hm > '07:15' && hm < '16:30') {
        alerts.push({ level: 'amber', title: isStaff ? 'Check-In Reminder' : `${name} Not Checked In`, text: isStaff ? 'Shift started at 07:00 — tap Start Work.' : `${name} has not checked in today.` });
      }
      if (cfg.forgottenEnd && att && !att.endTime && hm > '16:45') {
        alerts.push({ level: 'amber', title: isStaff ? 'Check-Out Reminder' : `${name} Still On Duty`, text: isStaff ? 'Shift ended at 16:30 — tap End Work.' : `${name} has not ended work yet.` });
      }
      if (cfg.gpsDisabled && isStaff && att && !att.endTime && liveGps && (liveGps.status === 'denied' || liveGps.status === 'unavailable')) {
        alerts.push({ level: 'red', title: 'GPS Disabled / Unavailable', text: liveGps.note || 'Enable browser location permission.' });
      }
      const pend = (STATE.pendingReports || []).filter(r => r.salespersonId === empId);
      if (cfg.pendingReports && pend.length) alerts.push({ level: 'blue', title: `${isStaff ? '' : name + ': '}${pend.length} Pending Report Draft(s)`, text: 'Unfinished meeting draft waiting for submission.' });
    });

    if (cfg.tasks) {
      const myTasks = STATE.tasks.filter(t => scopeIds.includes(t.salespersonId) && !['Completed', 'Cancelled'].includes(t.status));
      const overdue = myTasks.filter(t => t.dueDate && t.dueDate < today);
      if (overdue.length) alerts.push({ level: 'red', title: `${overdue.length} Overdue Task(s)`, text: overdue.slice(0, 2).map(t => t.title).join(' · ') });
    }
    STATE.notifications.filter(n => (isStaff && n.targetRole === 'salesperson' && n.targetUserId === user.id) || (!isStaff && n.targetRole === 'management')).slice(0, 5)
      .forEach(n => alerts.push({ level: 'green', title: 'Activity Update', text: `${n.text} (${n.createdAt})` }));

    return alerts;
  }

  // Safe In-Memory Full Demo Mode for ALL 3 Active Salespersons (Adil, Ajay, Jenny)
  // Never writes to localStorage or Google Sheets — Exit Demo restores exact live data instantly!
  function addDaysIso(iso, delta) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + delta);
    return d.toISOString().slice(0, 10);
  }

  function enterDemoMode() {
    if (DEMO_MODE) return;
    REAL_STATE_BACKUP = JSON.parse(JSON.stringify(STATE));
    DEMO_MODE = true;
    const today = todayIso();
    const tmrw = addDaysIso(today, 1);
    const nextWk = addDaysIso(today, 6);
    const nextWkEnd = addDaysIso(today, 10);
    const nextMo = addDaysIso(today, 18);
    const nextMoEnd = addDaysIso(today, 20);
    const nowHm = nowTimeHm();
    const oLat = Number(STATE.settings.officeLat || 25.1080264);
    const oLng = Number(STATE.settings.officeLng || 55.2265437);

    // Replace only today's attendance entries for clean demo showcase, keeping all history intact
    STATE.attendance = (STATE.attendance || []).filter(a => a.date !== today);
    STATE.attendance.unshift(
      {
        id: 'demo-att-adil', salespersonId: 'adil', date: today, startTime: '07:02', endTime: '', lateMinutes: 0,
        workLocation: 'Field', insideOffice: false, outsideMinutes: 215, travelDistanceM: 34600,
        lastLat: '25.112400', lastLng: '55.139000', lastLocationLabel: 'Golden Mile, Palm Jumeirah, Dubai', lastGpsAt: nowHm + ' UAE',
        fieldTrips: [
          { tripNumber: 1, departTime: '09:00', returnTime: '11:35', durationMins: 155, distanceM: 18400 },
          { tripNumber: 2, departTime: '13:15', returnTime: '', durationMins: 60, distanceM: 16200 }
        ],
        detectedStops: [], personalDeductions: [],
        routePoints: [
          { t: '07:02', lat: oLat, lng: oLng, acc: 12, insideOffice: true, distM: 8, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Start Work — IKAN Office' },
          { t: '09:00', lat: 25.1095, lng: 55.2280, acc: 15, insideOffice: false, distM: 210, placeName: 'Al Quoz Industrial Area 3, Dubai', label: 'Office Exit (Field Trip 01)' },
          { t: '09:28', lat: 25.1865, lng: 55.2744, acc: 14, insideOffice: false, distM: 9850, placeName: 'Business Bay, Dubai', label: 'Customer Stop — Emaar Development' },
          { t: '10:45', lat: 25.1462, lng: 55.2338, acc: 16, insideOffice: false, distM: 4320, placeName: 'Al Quoz 3, Sheikh Zayed Road, Dubai', label: 'Customer Stop — Al Habtoor Marble' },
          { t: '11:35', lat: oLat, lng: oLng, acc: 11, insideOffice: true, distM: 12, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Returned to IKAN Office' },
          { t: '13:15', lat: 25.1072, lng: 55.2215, acc: 18, insideOffice: false, distM: 520, placeName: 'Umm Suqeim Street, Al Barsha, Dubai', label: 'Office Exit (Field Trip 02)' },
          { t: '13:45', lat: 25.1124, lng: 55.1390, acc: 14, insideOffice: false, distM: 8850, placeName: 'Golden Mile, Palm Jumeirah, Dubai', label: 'Customer Stop — Nakheel Properties' }
        ],
        events: [
          { time: '07:02', label: 'Start Work — Inside IKAN Office (50m geofence verified)', mode: 'MANUAL', status: 'In Office' },
          { time: '09:00', label: 'Office Departure — FIELD TRIP 01 started automatically', mode: 'AUTO', status: 'Field Work' },
          { time: '09:28', label: 'Meeting Report submitted — Emaar Development PJSC (Business Bay)', mode: 'MANUAL', status: 'Submitted' },
          { time: '10:45', label: 'Meeting Report submitted — Al Habtoor Marble & Stone LLC (Al Quoz)', mode: 'MANUAL', status: 'Submitted' },
          { time: '11:35', label: 'Returned to IKAN Office — FIELD TRIP 01 closed (2h 35m · 18.4 km)', mode: 'AUTO', status: 'In Office' },
          { time: '13:15', label: 'Second Office Departure — FIELD TRIP 02 started automatically', mode: 'AUTO', status: 'Field Work' },
          { time: '13:45', label: 'Meeting Report submitted — Nakheel Properties (Palm Jumeirah)', mode: 'MANUAL', status: 'Submitted' }
        ]
      },
      {
        id: 'demo-att-ajay', salespersonId: 'ajay', date: today, startTime: '07:12', endTime: '', lateMinutes: 0,
        workLocation: 'In office', insideOffice: true, outsideMinutes: 200, travelDistanceM: 26800,
        lastLat: String(oLat), lastLng: String(oLng), lastLocationLabel: 'IKAN Office, Al Quoz, Dubai', lastGpsAt: nowHm + ' UAE',
        fieldTrips: [
          { tripNumber: 1, departTime: '08:45', returnTime: '12:05', durationMins: 200, distanceM: 26800 }
        ],
        detectedStops: [], personalDeductions: [],
        routePoints: [
          { t: '07:12', lat: oLat, lng: oLng, acc: 10, insideOffice: true, distM: 6, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Start Work — IKAN Office' },
          { t: '08:45', lat: 25.1055, lng: 55.2210, acc: 15, insideOffice: false, distM: 610, placeName: 'Al Barsha South, Dubai', label: 'Office Exit (Field Trip 01)' },
          { t: '09:20', lat: 25.0805, lng: 55.1403, acc: 13, insideOffice: false, distM: 9250, placeName: 'Dubai Marina, Dubai', label: 'Customer Stop — Sobha Constructions' },
          { t: '10:40', lat: 25.0719, lng: 55.1456, acc: 15, insideOffice: false, distM: 9040, placeName: 'Jumeirah Lakes Towers (JLT), Dubai', label: 'Customer Stop — Damac Properties' },
          { t: '12:05', lat: oLat, lng: oLng, acc: 11, insideOffice: true, distM: 9, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Returned to IKAN Office' }
        ],
        events: [
          { time: '07:12', label: 'Start Work — Inside IKAN Office (within 15-min grace period)', mode: 'MANUAL', status: 'In Office' },
          { time: '08:45', label: 'Office Departure — FIELD TRIP 01 started automatically', mode: 'AUTO', status: 'Field Work' },
          { time: '09:20', label: 'Meeting Report submitted — Sobha Constructions LLC (Dubai Marina)', mode: 'MANUAL', status: 'Submitted' },
          { time: '10:40', label: 'Meeting Report submitted — Damac Properties Engineering (JLT)', mode: 'MANUAL', status: 'Submitted' },
          { time: '12:05', label: 'Returned to IKAN Office — FIELD TRIP 01 closed (3h 20m · 26.8 km)', mode: 'AUTO', status: 'In Office' }
        ]
      },
      {
        id: 'demo-att-jenny', salespersonId: 'jenny', date: today, startTime: '07:22', endTime: '16:30', lateMinutes: 22,
        workLocation: 'In office', insideOffice: true, outsideMinutes: 280, travelDistanceM: 38200,
        lastLat: String(oLat), lastLng: String(oLng), lastLocationLabel: 'IKAN Office, Al Quoz, Dubai', lastGpsAt: '16:30 UAE',
        fieldTrips: [
          { tripNumber: 1, departTime: '09:10', returnTime: '13:50', durationMins: 280, distanceM: 38200 }
        ],
        detectedStops: [], personalDeductions: [],
        routePoints: [
          { t: '07:22', lat: oLat, lng: oLng, acc: 12, insideOffice: true, distM: 10, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Start Work — IKAN Office (22m late)' },
          { t: '09:10', lat: 25.1112, lng: 55.2310, acc: 16, insideOffice: false, distM: 580, placeName: 'Al Khail Road, Al Quoz, Dubai', label: 'Office Exit (Field Trip 01)' },
          { t: '09:40', lat: 25.1972, lng: 55.2744, acc: 14, insideOffice: false, distM: 10950, placeName: 'Downtown Dubai, Dubai', label: 'Customer Stop — Arabtec Interior Fit-Out' },
          { t: '11:05', lat: 25.1066, lng: 55.2439, acc: 13, insideOffice: false, distM: 1760, placeName: 'Dubai Hills Estate, Dubai', label: 'Customer Stop — Meraas Project Management' },
          { t: '12:30', lat: 25.2220, lng: 55.3531, acc: 15, insideOffice: false, distM: 18100, placeName: 'Dubai Festival City, Dubai', label: 'Customer Stop — Al Futtaim Contracting' },
          { t: '13:50', lat: oLat, lng: oLng, acc: 11, insideOffice: true, distM: 8, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'Returned to IKAN Office' },
          { t: '16:30', lat: oLat, lng: oLng, acc: 10, insideOffice: true, distM: 7, placeName: 'IKAN Office, Al Quoz, Dubai', label: 'End Work — Shift Completed' }
        ],
        events: [
          { time: '07:22', label: 'Start Work — Inside IKAN Office (22m late — after 07:15 grace)', mode: 'MANUAL', status: 'In Office' },
          { time: '09:10', label: 'Office Departure — FIELD TRIP 01 started automatically', mode: 'AUTO', status: 'Field Work' },
          { time: '09:40', label: 'Meeting Report submitted — Arabtec Interior Fit-Out (Downtown Dubai)', mode: 'MANUAL', status: 'Submitted' },
          { time: '11:05', label: 'Meeting Report submitted — Meraas Project Management (Dubai Hills)', mode: 'MANUAL', status: 'Submitted' },
          { time: '12:30', label: 'Meeting Report submitted — Al Futtaim Contracting (Festival City)', mode: 'MANUAL', status: 'Submitted' },
          { time: '13:50', label: 'Returned to IKAN Office — FIELD TRIP 01 closed (4h 40m · 38.2 km)', mode: 'AUTO', status: 'In Office' },
          { time: '16:30', label: 'End Work — Shift completed & GPS tracking stopped', mode: 'MANUAL', status: 'Work Completed' }
        ]
      }
    );

    const demoVisits = [
      { recordId: 'demo-v-1', salespersonId: 'adil', salespersonName: 'Adil', archivedEmployee: false, date: today, companyName: 'Emaar Development PJSC', companyType: 'Developer', personName: 'Eng. Tariq Al Mansoori', designation: 'Senior QA/QC Manager', countryCode: '+971', contactNumber: '504128890', emailId: 't.mansoori@emaar.ae', meetingType: 'Project Site Visit', channel: 'Physical', description: 'Reviewed AquaMix Flexible Tile Adhesive & Epoxy Grout mock-up for Creek Harbour Tower 4 podium.', remarks: 'Technical submittal approved; commercial quotation requested by Monday.', latitude: '25.1865', longitude: '55.2744', placeName: 'Business Bay, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.1865,55.2744', fieldTripNumber: 1, arrivalTime: '09:28', departureTime: '10:15', estimatedDurationMins: 47, timestamp: today + 'T09:28:00', status: 'Submitted' },
      { recordId: 'demo-v-2', salespersonId: 'adil', salespersonName: 'Adil', archivedEmployee: false, date: today, companyName: 'Al Habtoor Marble & Stone LLC', companyType: 'Marble Contractor', personName: 'Rami Haddad', designation: 'Procurement Manager', countryCode: '+971', contactNumber: '558214430', emailId: 'rami@habtoormarble.ae', meetingType: 'Sample Submission', channel: 'Physical', description: 'Submitted 20kg white marble stone adhesive & stain-proof penetrating sealer sample kit.', remarks: 'Trial scheduled for Thursday morning on site.', latitude: '25.1462', longitude: '55.2338', placeName: 'Al Quoz 3, Sheikh Zayed Road, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.1462,55.2338', fieldTripNumber: 1, arrivalTime: '10:45', departureTime: '11:20', estimatedDurationMins: 35, timestamp: today + 'T10:45:00', status: 'Submitted' },
      { recordId: 'demo-v-3', salespersonId: 'adil', salespersonName: 'Adil', archivedEmployee: false, date: today, companyName: 'Nakheel Properties', companyType: 'Developer', personName: 'Nadia Khoury', designation: 'Project Architect', countryCode: '+971', contactNumber: '529013345', emailId: 'nkhoury@nakheel.com', meetingType: 'Quotation Follow-up', channel: 'Physical', description: 'Followed up on AED 185,000 waterproofing & balcony sealant package for Palm West Beach villas.', remarks: 'Shortlisted in top 2 suppliers; final price negotiation next week.', latitude: '25.1124', longitude: '55.1390', placeName: 'Golden Mile, Palm Jumeirah, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.1124,55.1390', fieldTripNumber: 2, arrivalTime: '13:45', departureTime: '14:25', estimatedDurationMins: 40, timestamp: today + 'T13:45:00', status: 'Submitted' },
      { recordId: 'demo-v-4', salespersonId: 'ajay', salespersonName: 'Ajay', archivedEmployee: false, date: today, companyName: 'Sobha Constructions LLC', companyType: 'Main Contractor', personName: 'Suresh Menon', designation: 'Project Manager', countryCode: '+971', contactNumber: '506541290', emailId: 'suresh.m@sobhaconstructions.com', meetingType: 'Main Contractor Meeting', channel: 'Physical', description: 'Discussed bulk monthly call-off order for AquaMix C2TE S1 adhesive across 3 Marina residential towers.', remarks: 'Confirmed 45 pallets initial delivery schedule.', latitude: '25.0805', longitude: '55.1403', placeName: 'Dubai Marina, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.0805,55.1403', fieldTripNumber: 1, arrivalTime: '09:20', departureTime: '10:10', estimatedDurationMins: 50, timestamp: today + 'T09:20:00', status: 'Submitted' },
      { recordId: 'demo-v-5', salespersonId: 'ajay', salespersonName: 'Ajay', archivedEmployee: false, date: today, companyName: 'Damac Properties Engineering', companyType: 'Developer', personName: 'Faisal Al Suwaidi', designation: 'Materials Engineer', countryCode: '+971', contactNumber: '563409821', emailId: 'faisal.s@damacgroup.com', meetingType: 'Material Submittal Follow-up', channel: 'Physical', description: 'Submitted revised TDS & DCL test certificates for AquaMix Polymer Modified Grout.', remarks: 'Approval expected within 4 working days.', latitude: '25.0719', longitude: '55.1456', placeName: 'Jumeirah Lakes Towers (JLT), Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.0719,55.1456', fieldTripNumber: 1, arrivalTime: '10:40', departureTime: '11:30', estimatedDurationMins: 50, timestamp: today + 'T10:40:00', status: 'Submitted' },
      { recordId: 'demo-v-6', salespersonId: 'jenny', salespersonName: 'Jenny', archivedEmployee: false, date: today, companyName: 'Arabtec Interior Fit-Out', companyType: 'Fit-Out Contractor', personName: 'Elena Petrova', designation: 'Lead Interior Designer', countryCode: '+971', contactNumber: '509872310', emailId: 'elena@arabtecfitout.ae', meetingType: 'Architect / Interior Designer Meeting', channel: 'Physical', description: 'Presented new designer grout shade card (24 colors) & large-format porcelain slab adhesive.', remarks: 'Specified AquaMix in luxury penthouse BOQ.', latitude: '25.1972', longitude: '55.2744', placeName: 'Downtown Dubai, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.1972,55.2744', fieldTripNumber: 1, arrivalTime: '09:40', departureTime: '10:25', estimatedDurationMins: 45, timestamp: today + 'T09:40:00', status: 'Submitted' },
      { recordId: 'demo-v-7', salespersonId: 'jenny', salespersonName: 'Jenny', archivedEmployee: false, date: today, companyName: 'Meraas Project Management', companyType: 'Developer', personName: 'Khaled Darwish', designation: 'Technical Director', countryCode: '+971', contactNumber: '552198740', emailId: 'kdarwish@meraas.ae', meetingType: 'Product Presentation', channel: 'Physical', description: 'Full technical presentation on AquaMix Wet Area Waterproofing Membrane & Acoustic Underlay.', remarks: 'Requested vendor registration form for 2027 projects.', latitude: '25.1066', longitude: '55.2439', placeName: 'Dubai Hills Estate, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.1066,55.2439', fieldTripNumber: 1, arrivalTime: '11:05', departureTime: '11:55', estimatedDurationMins: 50, timestamp: today + 'T11:05:00', status: 'Submitted' },
      { recordId: 'demo-v-8', salespersonId: 'jenny', salespersonName: 'Jenny', archivedEmployee: false, date: today, companyName: 'Al Futtaim Contracting', companyType: 'Main Contractor', personName: 'Deepak Sharma', designation: 'Senior Buyer', countryCode: '+971', contactNumber: '527789012', emailId: 'deepak.sharma@alfuttaim.com', meetingType: 'Quotation Submission', channel: 'Physical', description: 'Hand-delivered commercial quotation (AED 145,000) for Festival City retail flooring renovation.', remarks: 'PO confirmation expected before month-end.', latitude: '25.2220', longitude: '55.3531', placeName: 'Dubai Festival City, Dubai', googleMapsLink: 'https://www.google.com/maps?q=25.2220,55.3531', fieldTripNumber: 1, arrivalTime: '12:30', departureTime: '13:15', estimatedDurationMins: 45, timestamp: today + 'T12:30:00', status: 'Submitted' }
    ];
    STATE.visits = [...demoVisits, ...(STATE.visits || []).filter(v => !String(v.recordId).startsWith('demo-v-'))];

    STATE.tasks = [
      { id: 'demo-t-1', salespersonId: 'adil', title: 'Send revised Creek Harbour quotation to Emaar QA/QC', description: 'Include updated DCL test report & 45-day payment terms.', priority: 'High', dueDate: tmrw, status: 'In Progress', assignedBy: 'Shylesh', createdAt: today + ' 08:30 UAE', remarks: 'Draft pricing checked with Accounts.' },
      { id: 'demo-t-2', salespersonId: 'adil', title: 'Arrange 20kg Marble Adhesive trial at Al Habtoor site', description: 'Coordinate warehouse dispatch for Thursday 09:00.', priority: 'Medium', dueDate: today, status: 'Completed', assignedBy: 'Shylesh', createdAt: today + ' 07:45 UAE', remarks: 'Sample delivered during Field Trip 01.' },
      { id: 'demo-t-3', salespersonId: 'ajay', title: 'Confirm 45-pallet delivery schedule with Sobha Marina', description: 'Verify warehouse stock for C2TE S1 grey & white.', priority: 'High', dueDate: tmrw, status: 'Pending', assignedBy: 'Shylesh', createdAt: today + ' 11:00 UAE', remarks: '' },
      { id: 'demo-t-4', salespersonId: 'ajay', title: 'Submit DCL Polymer Grout certificates to Damac JLT', description: 'Attach latest technical data sheets.', priority: 'Medium', dueDate: today, status: 'Completed', assignedBy: 'Shylesh', createdAt: today + ' 08:00 UAE', remarks: 'Handed over in person at JLT Cluster I.' },
      { id: 'demo-t-5', salespersonId: 'jenny', title: 'Submit Meraas 2027 vendor prequalification dossier', description: 'Include trade license, ISO cert & AquaMix project reference list.', priority: 'High', dueDate: tmrw, status: 'In Progress', assignedBy: 'Shylesh', createdAt: today + ' 12:10 UAE', remarks: 'Collecting reference letters.' },
      { id: 'demo-t-6', salespersonId: 'jenny', title: 'Follow up on Al Futtaim AED 145K Festival City PO', description: 'Call Senior Buyer Deepak Sharma before 15:00.', priority: 'High', dueDate: nextWk, status: 'Pending', assignedBy: 'Shylesh', createdAt: today + ' 13:30 UAE', remarks: '' },
      ...(STATE.tasks || []).filter(t => !String(t.id).startsWith('demo-t-'))
    ];

    STATE.leaveRequests = [
      { id: 'demo-lv-1', salespersonId: 'adil', salespersonName: 'Adil', type: 'Annual Leave', startDate: nextMo, endDate: nextMoEnd, days: 3, reason: 'Family travel — handover prepared for Ajay during absence.', status: 'Pending', submittedAt: today + ' 08:15 UAE', managerRemarks: '' },
      { id: 'demo-lv-2', salespersonId: 'ajay', salespersonName: 'Ajay', type: 'Vacation', startDate: nextWk, endDate: nextWkEnd, days: 5, reason: 'Planned annual family vacation (approved in advance).', status: 'Approved', submittedAt: addDaysIso(today, -4) + ' 10:00 UAE', decidedBy: 'Shylesh', decidedAt: addDaysIso(today, -3) + ' 14:20 UAE', managerRemarks: 'Approved. Safe travels!' },
      { id: 'demo-lv-3', salespersonId: 'jenny', salespersonName: 'Jenny', type: 'Annual Leave', startDate: addDaysIso(today, 25), endDate: addDaysIso(today, 27), days: 3, reason: 'Personal family commitment.', status: 'Pending', submittedAt: today + ' 14:00 UAE', managerRemarks: '' },
      ...(STATE.leaveRequests || []).filter(r => !String(r.id).startsWith('demo-lv-'))
    ];

    STATE.chatMessages = [
      { id: 'demo-c-1', employeeId: 'adil', senderId: 'shylesh', senderName: 'Shylesh', senderRole: 'manager', text: 'Good morning Adil! Please share an update right after the Emaar Business Bay site visit.', at: today + ' 08:40 UAE' },
      { id: 'demo-c-2', employeeId: 'adil', senderId: 'adil', senderName: 'Adil', senderRole: 'salesperson', text: 'Done sir — mock-up approved by Eng. Tariq! Visit report submitted with GPS & moving to Al Habtoor next.', at: today + ' 10:18 UAE' },
      { id: 'demo-c-3', employeeId: 'ajay', senderId: 'ajay', senderName: 'Ajay', senderRole: 'salesperson', text: 'Back in office after Sobha Marina & Damac JLT visits. Sobha confirmed 45 pallets call-off.', at: today + ' 12:12 UAE' },
      { id: 'demo-c-4', employeeId: 'ajay', senderId: 'shylesh', senderName: 'Shylesh', senderRole: 'manager', text: 'Excellent work Ajay! Let’s finalize dispatch dates with warehouse today.', at: today + ' 12:18 UAE' },
      { id: 'demo-c-5', employeeId: 'jenny', senderId: 'jenny', senderName: 'Jenny', senderRole: 'salesperson', text: 'Submitted AED 145K quotation to Al Futtaim & completed Meraas presentation. All 3 visit reports logged!', at: today + ' 14:05 UAE' },
      { id: 'demo-c-6', employeeId: 'jenny', senderId: 'shylesh', senderName: 'Shylesh', senderRole: 'manager', text: 'Great job Jenny! Please send the Meraas prequalification pack tomorrow morning.', at: today + ' 14:15 UAE' },
      ...(STATE.chatMessages || []).filter(m => !String(m.id).startsWith('demo-c-'))
    ];

    STATE.meetingReviews = [
      { id: 'demo-rev-1', reviewDate: today, period: 'Weekly Review', employees: ['Adil', 'Ajay', 'Jenny'], notes: 'Strong Dubai project pipeline across Emaar, Sobha, Meraas & Al Futtaim. All field trips tracked smoothly with 50m office geofence.', decisions: 'Prioritize Creek Harbour & Festival City closures before month-end.', nextReviewDate: nextWk, createdBy: 'Shylesh' },
      ...(STATE.meetingReviews || []).filter(r => !String(r.id).startsWith('demo-rev-'))
    ];

    // Ensure 2026 Sales charts are populated (uses existing live Accounts Excel data if present, else real Jan-Nov 2026 actuals)
    const s26 = STATE.salesData['2026'] || createEmptySalesYear();
    const hasLiveSales = ['adil', 'ajay', 'jenny'].some(id => s26[id] && (s26[id].monthlyActuals || []).some(v => v !== null && v !== ''));
    if (!hasLiveSales) {
      s26.adil = { annualTarget: 1991400, monthlyTargets: Array(12).fill(165950), quarterlyTargets: [497850, 497850, 497850, 497850], monthlyActuals: [96313.42, 157611.15, 82645.20, 93729.60, 90058.80, 115022.30, 100876.95, 249989.79, 300591.57, 127574.50, 156458.50, null], warnings: [] };
      s26.jenny = { annualTarget: 1620000, monthlyTargets: Array(12).fill(135000), quarterlyTargets: [405000, 405000, 405000, 405000], monthlyActuals: [112450.00, 128900.50, 134210.00, 119850.25, 141320.00, 126740.46, 138450.00, 149210.00, 132680.00, 129540.00, 130566.00, null], warnings: [] };
      s26.ajay = { annualTarget: 1200000, monthlyTargets: Array(12).fill(100000), quarterlyTargets: [300000, 300000, 300000, 300000], monthlyActuals: [64210.00, 72540.30, 79800.00, 68450.00, 81200.50, 76900.00, 71420.80, 84500.00, 79210.00, 69820.00, 71202.00, null], warnings: [] };
      STATE.salesData['2026'] = s26;
      STATE.latestSalesUpdateDate = today;
    }
    STATE.lastSyncAt = 'Demo Mode (Safe)';
  }

  function exitDemoMode() {
    if (!DEMO_MODE) return;
    DEMO_MODE = false;
    if (REAL_STATE_BACKUP) {
      STATE = REAL_STATE_BACKUP;
      REAL_STATE_BACKUP = null;
    } else {
      STATE = loadState();
    }
  }

  // Optional URL auto-demo (?demo=1) for instant Boss presentation links
  try {
    if (new URLSearchParams(global.location && global.location.search || '').get('demo') === '1') {
      enterDemoMode();
    }
  } catch {}

  if (STATE.settings.appsScriptUrl && STATE.settings.autoSyncEnabled && !DEMO_MODE) {
    setTimeout(() => { void pullSyncPayload(true); }, 400);
    setInterval(() => { if (!DEMO_MODE && document.visibilityState === 'visible') void pullSyncPayload(true); }, 45000);
  }

  global.IKAN_DATA = {
    PORTAL_MODE, ASSETS, MANAGEMENT_USERS, ACCOUNTS_USERS, MONTHS, MONTHS_FULL, NON_PHYSICAL_TYPES, PAYMENT_TERMS,
    getState: () => STATE,
    isDemoMode: () => DEMO_MODE,
    enterDemoMode, exitDemoMode,
    getActiveEmployees, getAllEmployees,
    saveState, pushSyncPayload, pullSyncPayload,
    authenticate, saveSession, loadSession,
    upsertCustomerRecord, upsertCustomerFromVisit, createEmptySalesYear, createEmptySalesRec,
    todayIso, nowTimeHm, nowTimeHms, fmtDate, fmtDateFull, fmtAed, fmtNum, esc, uid,
    calcLateMinutes, minsBetween, fmtDuration, fmtLate, distanceMetres, calendarDays, classifyChannel,
    getTodayAttendance, computeAttendanceSummary, getEmployeeStatus, getLeaveSummary, getSalesMetrics,
    addNotification, getSmartAlerts
  };
})(window);
