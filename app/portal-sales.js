/* IKAN Sales & Employee Management System — Shared UI, Login, Sales Portal & Automatic GPS/Field-Trip Engine */
(function (global) {
  'use strict';

  const D = global.IKAN_DATA;

  function toast(msg, isErr) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
    const el = document.createElement('div');
    el.className = 'toast' + (isErr ? ' err' : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 220); }, 3400);
  }

  function openModal(title, bodyHtml) {
    const dlg = document.getElementById('ikan-modal');
    if (!dlg) return;
    dlg.innerHTML = `<div class="between mb-12"><h2>${D.esc(title)}</h2><button type="button" class="btn-sm" onclick="document.getElementById('ikan-modal').close()">Close</button></div><div style="border-top:1px solid var(--border);padding-top:14px">${bodyHtml}</div>`;
    dlg.showModal();
  }

  function avatarHtml(empId, sizeCls) {
    const emp = D.getAllEmployees().find(e => e.id === empId);
    const src = (emp && emp.customPhoto) || (D.ASSETS && D.ASSETS['photo_' + empId]);
    if (src) return `<img class="avatar ${sizeCls || ''}" src="${src}" alt="${D.esc(emp ? emp.name : empId)}">`;
    const init = emp ? emp.name.slice(0, 2).toUpperCase() : 'IK';
    return `<span class="avatar-initials ${sizeCls || ''}">${init}</span>`;
  }

  function logoHtml(h) {
    const src = D.ASSETS && D.ASSETS.logo;
    return src ? `<img class="logo-img" style="height:${h || 28}px" src="${src}" alt="IKAN">` : `<strong style="font-size:20px;color:#ca1933">IKAN</strong>`;
  }

  // Interactive Geo Map (plots IKAN Office geofence + live pins/routes)
  function renderGeoMap(points, opts) {
    const st = D.getState();
    const o = opts || {};
    const oLat = Number(st.settings.officeLat || 25.1080264);
    const oLng = Number(st.settings.officeLng || 55.2265437);
    const radM = Number(st.settings.geofenceRadiusM || 50);
    const valid = (points || []).filter(p => p.lat && p.lng && !isNaN(Number(p.lat)) && !isNaN(Number(p.lng))).slice(0, 14);
    const all = [{ lat: oLat, lng: oLng }, ...valid];
    let minLat = Math.min(...all.map(p => Number(p.lat))), maxLat = Math.max(...all.map(p => Number(p.lat)));
    let minLng = Math.min(...all.map(p => Number(p.lng))), maxLng = Math.max(...all.map(p => Number(p.lng)));
    const pLat = Math.max(0.012, (maxLat - minLat) * 0.25), pLng = Math.max(0.018, (maxLng - minLng) * 0.25);
    minLat -= pLat; maxLat += pLat; minLng -= pLng; maxLng += pLng;
    const W = 640, H = 280;
    const proj = (lat, lng) => ({
      x: 42 + ((Number(lng) - minLng) / Math.max(0.0001, maxLng - minLng)) * (W - 84),
      y: H - 40 - ((Number(lat) - minLat) / Math.max(0.0001, maxLat - minLat)) * (H - 80)
    });
    const off = proj(oLat, oLng);
    const pins = valid.map(p => ({ ...p, ...proj(p.lat, p.lng) }));
    const blockC = o.dark ? 'rgba(255,255,255,0.045)' : 'rgba(148,176,204,0.22)';
    const roadC = o.dark ? 'rgba(148,184,218,0.16)' : 'rgba(255,255,255,0.72)';
    const lblBg = o.dark ? '#0b1f34' : '#ffffff', lblTx = o.dark ? '#e6f1fc' : '#0f253a', lblSt = o.dark ? 'rgba(148,184,218,0.35)' : '#cfdbe8';
    const routeD = pins.length ? [off, ...pins.slice(0, 6)].map((pt, i) => (i ? 'L' : 'M') + pt.x.toFixed(1) + ',' + pt.y.toFixed(1)).join(' ') : '';

    return `
      <div class="map-canvas ${o.dark ? 'dark-map' : ''}" style="${o.height ? 'height:' + o.height + 'px' : ''}">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
          <g fill="${blockC}">
            <rect x="24" y="20" width="135" height="66" rx="8"/><rect x="180" y="20" width="150" height="66" rx="8"/><rect x="352" y="20" width="140" height="66" rx="8"/><rect x="512" y="20" width="104" height="66" rx="8"/>
            <rect x="24" y="106" width="135" height="70" rx="8"/><rect x="180" y="106" width="150" height="70" rx="8"/><rect x="352" y="106" width="140" height="70" rx="8"/><rect x="512" y="106" width="104" height="70" rx="8"/>
            <rect x="24" y="196" width="135" height="64" rx="8"/><rect x="180" y="196" width="150" height="64" rx="8"/><rect x="352" y="196" width="140" height="64" rx="8"/><rect x="512" y="196" width="104" height="64" rx="8"/>
          </g>
          <g stroke="${roadC}" stroke-width="5">
            <line x1="0" y1="96" x2="${W}" y2="96"/><line x1="0" y1="186" x2="${W}" y2="186"/><line x1="170" y1="0" x2="170" y2="${H}"/><line x1="342" y1="0" x2="342" y2="${H}"/><line x1="502" y1="0" x2="502" y2="${H}"/>
          </g>
          ${routeD ? `<path d="${routeD}" fill="none" stroke="${o.dark ? '#60a5fa' : '#2563eb'}" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>` : ''}
          <circle cx="${off.x.toFixed(1)}" cy="${off.y.toFixed(1)}" r="34" fill="rgba(22,163,74,0.13)" stroke="#16a34a" stroke-width="2" stroke-dasharray="5 4"/>
          <circle cx="${off.x.toFixed(1)}" cy="${off.y.toFixed(1)}" r="7" fill="#16a34a" stroke="#fff" stroke-width="2.5"/>
          <g transform="translate(${Math.min(W - 110, Math.max(10, off.x - 46)).toFixed(1)}, ${Math.min(H - 36, off.y + 13).toFixed(1)})">
            <rect width="98" height="21" rx="5" fill="${lblBg}" stroke="${lblSt}"/>
            <text x="49" y="14" text-anchor="middle" font-size="10" font-weight="700" fill="${lblTx}">IKAN OFFICE</text>
          </g>
          ${pins.map((p, idx) => {
            const safe = D.esc((p.label || 'Visit').slice(0, 18));
            const bx = Math.min(W - 122, Math.max(8, p.x - 54)), by = Math.max(8, p.y - 31);
            return `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${idx < 3 ? 6.5 : 4.8}" fill="${p.color || '#2563eb'}" stroke="#fff" stroke-width="2"/>${idx < 4 ? `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="112" height="20" rx="5" fill="${lblBg}" stroke="${lblSt}"/><text x="${(bx + 56).toFixed(1)}" y="${(by + 13.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${lblTx}">${safe}</text>` : ''}</g>`;
          }).join('')}
        </svg>
        <div class="map-legend">
          <span class="map-chip">IKAN Geofence: ${radM}m</span>
          <a class="map-chip" target="_blank" rel="noreferrer" href="${D.esc(st.settings.officeMapsUrl)}">Open Google Maps ↗</a>
        </div>
      </div>
    `;
  }

  // =========================================================
  // SECTION 05 — ANIMATED ROLE-BASED LOGIN
  // =========================================================
  function renderLogin(ctx) {
    const mode = D.PORTAL_MODE;
    const uParam = (new URLSearchParams(location.search).get('u') || '').trim().toLowerCase();
    const prefillMap = {
      adil: 'ikansales@ikaninc.com', ajay: 'ajay@ikaninc.com', jenny: 'jenny@ikaninc.com',
      shylesh: 'shylesh@ikaninc.com', binoy: 'binoy@ikaninc.com',
      shainy: 'shainy@ikaninc.com', vijay: 'accounts@ikaninc.com'
    };
    const prefillVal = prefillMap[uParam] || '';
    const cfg = {
      sales: { h1: 'Sales Team<br>Portal', tag: 'Less Manual Work. More Productivity.', sub: 'Sign in with your IKAN sales employee credentials', label: 'Employee ID / Email' },
      management: { h1: 'Management<br>Dashboard', tag: 'One Platform. Complete Tracking.', sub: 'Sign in with your IKAN management credentials', label: 'Management ID / Email' },
      accounts: { h1: 'Accounts<br>Portal', tag: 'Accurate Data. Connected Performance.', sub: 'Sign in with your IKAN accounts credentials', label: 'Accounts ID / Email' },
      tv: { h1: 'Management<br>Dashboard', tag: 'One Platform. Complete Tracking.', sub: 'Authorized sign-in to launch Office TV Display', label: 'Management ID / Email' }
    }[mode] || { h1: 'Sales Team<br>Portal', tag: 'Less Manual Work. More Productivity.', sub: 'Sign in to your IKAN workspace', label: 'Email / Username' };

    return `
      <div class="login-shell">
        <div class="login-bg-orb a"></div>
        <div class="login-bg-orb b"></div>
        <div class="login-card">
          <div class="login-brand-pane">
            <div>
              <div class="logo-box">${logoHtml(32)}</div>
              <div class="login-accent-line"></div>
              <h1>${cfg.h1}</h1>
              <p>${cfg.tag}</p>
            </div>
            <div class="login-bars" aria-hidden="true">
              ${[28, 44, 34, 60, 52, 78, 96].map((h, i) => `<span style="height:${h}%;animation-delay:${i * 70}ms"></span>`).join('')}
            </div>
          </div>
          <div class="login-form-pane">
            <h2>Welcome back${uParam && prefillMap[uParam] ? ', ' + D.esc(uParam.charAt(0).toUpperCase() + uParam.slice(1)) : ''}</h2>
            <p class="sub">${cfg.sub}</p>
            ${ctx.loginError ? `<div class="login-error" role="alert">${D.esc(ctx.loginError)}</div>` : ''}
            <form onsubmit="IKAN_APP.handleLogin(event)">
              <div class="field">
                <label for="login-id">${cfg.label}</label>
                <input id="login-id" name="identifier" type="text" autocomplete="username" value="${D.esc(prefillVal)}" placeholder="Enter email or username" required>
              </div>
              <div class="field">
                <label for="login-pw">Password</label>
                <input id="login-pw" name="password" type="password" autocomplete="current-password" placeholder="Enter password" required>
              </div>
              <div class="between mb-16" style="font-size:12.5px;color:#9eb8d2">
                <label class="row" style="gap:6px;cursor:pointer;color:#b8cfe5"><input type="checkbox" checked style="width:auto;margin:0"> Remember me</label>
                <span>Secure role-based access</span>
              </div>
              <button type="submit" class="btn-red btn-lg" style="width:100%">Sign In</button>
            </form>
          </div>
        </div>
        <p class="login-footer-note">IKAN Internal Workspace</p>
      </div>
    `;
  }

  // =========================================================
  // HARDENED GPS + MULTIPLE FIELD TRIPS + POSSIBLE STOP ENGINE (Sections 8–18)
  // =========================================================
  let GPS_WATCH_ID = null;
  let NATIVE_BG_WATCH_ID = null;
  let LAST_GPS_LOG_AT = 0;
  let LAST_GPS_STATE = { status: 'idle', note: '' };
  let DWELL = { inside: null, count: 0 };

  function getNativeBgPlugin() {
    try {
      const cap = global.Capacitor;
      if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.Plugins && cap.Plugins.BackgroundGeolocation) {
        return cap.Plugins.BackgroundGeolocation;
      }
    } catch {}
    return null;
  }

  function stopAutoGpsWatch() {
    if (GPS_WATCH_ID != null && navigator.geolocation) { navigator.geolocation.clearWatch(GPS_WATCH_ID); GPS_WATCH_ID = null; }
    const bg = getNativeBgPlugin();
    if (NATIVE_BG_WATCH_ID != null && bg) {
      try { bg.removeWatcher({ id: NATIVE_BG_WATCH_ID }); } catch {}
      NATIVE_BG_WATCH_ID = null;
    }
    DWELL = { inside: null, count: 0 };
    LAST_GPS_STATE = { status: 'idle', note: 'Stopped' };
  }

  function processGpsFix(coords, isFirst) {
    const user = global.IKAN_APP && global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') { stopAutoGpsWatch(); return; }
    const st = D.getState();
    const today = D.todayIso();
    const onLeave = st.leaveRequests.some(r => r.salespersonId === user.id && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
    const att = D.getTodayAttendance(user.id);
    if (onLeave || !att || att.endTime) { stopAutoGpsWatch(); return; }

    const acc = Number(coords.accuracy || 0);
    const maxAcc = Number(st.settings.gpsAccuracyThresholdM || 120);
    if (!isFirst && acc > maxAcc) return;

    const lat = Number(coords.latitude).toFixed(6), lng = Number(coords.longitude).toFixed(6);
    const radius = Number(st.settings.geofenceRadiusM || 50);
    const dist = D.distanceMetres(Number(lat), Number(lng), Number(st.settings.officeLat), Number(st.settings.officeLng));
    const prevInside = att.insideOffice;
    const inside = prevInside === true ? dist <= (radius + 15) : dist <= radius;
    const nowMs = Date.now();

    if (!inside && att.lastLat && att.lastLng && acc <= 85) {
      const step = D.distanceMetres(Number(att.lastLat), Number(att.lastLng), Number(lat), Number(lng));
      if (step >= 20 && step < 15000) {
        att.travelDistanceM = (att.travelDistanceM || 0) + step;
        const openTrip = (att.fieldTrips || []).find(t => !t.returnTime);
        if (openTrip) openTrip.distanceM = (openTrip.distanceM || 0) + step;
      }
    }

    // Save high-precision full-day chronological travel route breadcrumb (every >= 15m move or >= 20s)
    att.routePoints = att.routePoints || [];
    const lastPt = att.routePoints[att.routePoints.length - 1];
    const movedM = lastPt ? D.distanceMetres(Number(lastPt.lat), Number(lastPt.lng), Number(lat), Number(lng)) : 999;
    if (isFirst || movedM >= 15 || (nowMs - LAST_GPS_LOG_AT >= 20000)) {
      if (att.routePoints.length < 900) {
        const ptObj = {
          t: D.nowTimeHm(),
          lat: Number(lat),
          lng: Number(lng),
          acc: Math.round(acc),
          insideOffice: inside,
          distM: dist,
          placeName: inside ? 'IKAN Office, Dubai' : (lastPt && movedM < 120 && lastPt.placeName ? lastPt.placeName : ''),
          label: inside ? 'IKAN Office' : `Field (${dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + 'm'})`
        };
        att.routePoints.push(ptObj);
        if (!inside && !ptObj.placeName && (isFirst || movedM >= 120)) {
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1&accept-language=en`)
            .then(r => r.ok ? r.json() : null)
            .then(j => {
              if (!j) return;
              const a = j.address || {};
              const parts = [a.building || a.amenity || a.road || a.residential, a.neighbourhood || a.suburb || a.quarter, a.city || a.state].filter(Boolean);
              const name = parts.length ? [...new Set(parts)].slice(0, 3).join(', ') : (j.display_name ? j.display_name.split(',').slice(0, 3).map(s => s.trim()).join(', ') : '');
              if (name) {
                ptObj.placeName = name;
                ptObj.label = name;
                att.lastLocationLabel = name;
                D.saveState();
              }
            }).catch(() => {});
        }
      }
    }

    const locText = inside ? `Inside IKAN Office (${dist}m)` : `Field (${dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + 'm'} from office)`;
    LAST_GPS_STATE = { status: 'active', note: locText + (acc ? ` · ±${Math.round(acc)}m` : '') };
    att.lastLat = lat; att.lastLng = lng; att.lastLocationLabel = locText; att.lastGpsAt = D.nowTimeHm() + ' UAE';

    // Possible Customer Stop Detection near registered customer locations (Section 11)
    if (!inside) {
      const matchedCust = st.customers.find(c => (c.locations || []).some(l => D.distanceMetres(Number(l.lat), Number(l.lng), Number(lat), Number(lng)) <= 120));
      if (matchedCust) {
        att.detectedStops = att.detectedStops || [];
        const existingStop = att.detectedStops.find(s => s.companyName === matchedCust.companyName && !s.confirmed);
        const t = D.nowTimeHm();
        if (!existingStop) {
          const openTrip = (att.fieldTrips || []).find(tr => !tr.returnTime);
          att.detectedStops.push({ id: D.uid('stp'), companyName: matchedCust.companyName, arrivalTime: t, departureTime: '', lat, lng, fieldTripNumber: openTrip ? openTrip.tripNumber : null, confirmed: false });
          att.events.push({ time: t, label: `Possible arrival near ${matchedCust.companyName} (Requires confirmation)`, mode: 'AUTO', status: 'Pending confirmation', lat, lng });
        } else {
          existingStop.departureTime = t;
        }
      }
    }

    // Dwell-confirmed Office Departure / Office Return (Sections 10, 17, 18)
    const needDwell = Number(st.settings.dwellConfirmCount || 2);
    if (prevInside !== undefined && prevInside !== inside) {
      if (DWELL.inside === inside) DWELL.count++; else DWELL = { inside, count: 1 };
      if (DWELL.count >= needDwell) {
        att.insideOffice = inside;
        DWELL = { inside: null, count: 0 };
        const t = D.nowTimeHm();
        att.fieldTrips = att.fieldTrips || [];
        if (!inside) {
          const tripNum = att.fieldTrips.length + 1;
          att.fieldTrips.push({ tripNumber: tripNum, departTime: t, returnTime: '', distanceM: 0, durationMins: 0 });
          att.workLocation = 'Field';
          att.events.push({ time: t, label: `Office departure · FIELD TRIP ${String(tripNum).padStart(2, '0')}`, mode: 'AUTO', status: 'Field Work', lat, lng });
          st.gpsLogs.unshift({ id: D.uid('gps'), salespersonId: user.id, date: today, time: t, lat, lng, accuracyM: Math.round(acc), insideOffice: false, distanceM: dist, label: `Office departure (Trip ${tripNum})` });
        } else {
          const openTrip = att.fieldTrips.find(tr => !tr.returnTime);
          let dur = 0;
          if (openTrip) { openTrip.returnTime = t; dur = D.minsBetween(openTrip.departTime, t); openTrip.durationMins = dur; }
          att.workLocation = 'In office';
          att.events.push({ time: t, label: `Office return · Closed Field Trip${openTrip ? ' ' + String(openTrip.tripNumber).padStart(2, '0') : ''}`, mode: 'AUTO', durationMins: dur, status: 'In Office', lat, lng });
          st.gpsLogs.unshift({ id: D.uid('gps'), salespersonId: user.id, date: today, time: t, lat, lng, accuracyM: Math.round(acc), insideOffice: true, distanceM: dist, label: 'Office return' });
        }
        LAST_GPS_LOG_AT = nowMs;
        D.saveState();
        if (global.IKAN_APP) global.IKAN_APP.render();
        return;
      }
    } else {
      att.insideOffice = inside;
      DWELL = { inside: null, count: 0 };
      // If starting work directly at a customer site outside office -> create Field Trip 01 automatically (Section 8)
      if (isFirst && !inside && !(att.fieldTrips || []).length) {
        att.fieldTrips = [{ tripNumber: 1, departTime: att.startTime, returnTime: '', distanceM: 0, durationMins: 0 }];
        att.workLocation = 'Field';
        att.events.push({ time: att.startTime, label: 'Started directly at field site · FIELD TRIP 01', mode: 'AUTO', status: 'Field Work', lat, lng });
      }
    }

    if (isFirst || nowMs - LAST_GPS_LOG_AT >= 45000 || movedM >= 50) {
      const t = D.nowTimeHm();
      if (isFirst) att.events.push({ time: t, label: inside ? 'In office (Geofence verified)' : `Field location (${dist}m from office)`, mode: 'AUTO', status: inside ? 'In Office' : 'Field Work', lat, lng });
      st.gpsLogs.unshift({ id: D.uid('gps'), salespersonId: user.id, date: today, time: t, lat, lng, accuracyM: Math.round(acc), insideOffice: inside, distanceM: dist, label: isFirst ? 'Start Work GPS' : (inside ? 'In office (auto)' : 'Travel route point') });
      if (st.gpsLogs.length > 600) st.gpsLogs.length = 600;
      LAST_GPS_LOG_AT = nowMs;
      D.saveState();
      if (global.IKAN_APP) global.IKAN_APP.render();
    }
  }

  function startAutoGpsWatch() {
    const bg = getNativeBgPlugin();
    if (bg) {
      if (NATIVE_BG_WATCH_ID != null) return;
      let firstNative = true;
      LAST_GPS_STATE = { status: 'active', note: 'Native Background GPS Active...' };
      bg.addWatcher(
        {
          backgroundMessage: 'Work-hours GPS tracking active (stops automatically on End Work).',
          backgroundTitle: 'IKAN Portal — On Duty',
          requestPermissions: true,
          stale: false,
          distanceFilter: 15
        },
        (loc, err) => {
          if (err) {
            LAST_GPS_STATE = {
              status: err.code === 'NOT_AUTHORIZED' ? 'denied' : 'unavailable',
              note: err.code === 'NOT_AUTHORIZED' ? 'Enable "Allow all the time" Location for IKAN Portal' : 'Background GPS signal unavailable'
            };
            if (global.IKAN_APP) global.IKAN_APP.render();
            return;
          }
          if (loc && loc.latitude != null && loc.longitude != null) {
            const f = firstNative; firstNative = false;
            processGpsFix({ latitude: loc.latitude, longitude: loc.longitude, accuracy: loc.accuracy || 15 }, f);
          }
        }
      ).then(id => { NATIVE_BG_WATCH_ID = id; }).catch(() => {
        NATIVE_BG_WATCH_ID = null;
      });
      return;
    }
    if (!navigator.geolocation) { LAST_GPS_STATE = { status: 'unavailable', note: 'Device GPS unavailable' }; return; }
    if (GPS_WATCH_ID != null) return;
    let first = true;
    LAST_GPS_STATE = { status: 'active', note: 'Connecting GPS...' };
    GPS_WATCH_ID = navigator.geolocation.watchPosition(
      pos => { const f = first; first = false; processGpsFix(pos.coords, f); },
      err => {
        LAST_GPS_STATE = {
          status: err && err.code === 1 ? 'denied' : 'unavailable',
          note: err && err.code === 1 ? 'GPS permission blocked — enable Location in browser settings' : 'GPS signal unavailable'
        };
        if (global.IKAN_APP) global.IKAN_APP.render();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  }

  function ensureAutoGps() {
    const user = global.IKAN_APP && global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') { stopAutoGpsWatch(); return; }
    const today = D.todayIso();
    const onLeave = D.getState().leaveRequests.some(r => r.salespersonId === user.id && r.status === 'Approved' && r.startDate <= today && r.endDate >= today);
    const att = D.getTodayAttendance(user.id);
    if (!onLeave && att && !att.endTime) startAutoGpsWatch(); else stopAutoGpsWatch();
  }

  // Live timer updater (updates text only — zero DOM rebuild!)
  let TIMER_HANDLE = null;
  function fmtLiveClock(startHm, endHm) {
    if (!startHm) return '00:00:00';
    const [h1, m1] = startHm.split(':').map(Number);
    let sec;
    if (endHm) { const [h2, m2] = endHm.split(':').map(Number); sec = Math.max(0, ((h2 * 60 + m2) - (h1 * 60 + m1)) * 60); }
    else { const u = new Date(Date.now() + 4 * 3600 * 1000); sec = Math.max(0, (u.getUTCHours() * 3600 + u.getUTCMinutes() * 60 + u.getUTCSeconds()) - (h1 * 3600 + m1 * 60)); }
    return [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60].map(n => String(n).padStart(2, '0')).join(':');
  }
  function ensureTimer() {
    if (TIMER_HANDLE) return;
    TIMER_HANDLE = setInterval(() => {
      const u = global.IKAN_APP && global.IKAN_APP.getUser();
      if (!u || u.role !== 'salesperson') return;
      const att = D.getTodayAttendance(u.id);
      const el = document.getElementById('sales-live-timer');
      if (el && att && !att.endTime) el.textContent = fmtLiveClock(att.startTime, '');
    }, 1000);
  }

  // =========================================================
  // SECTION 07 — SALES EMPLOYEE DASHBOARD (ONLY 3 CONTROLS: START WORK, ADD MEETING, END WORK)
  // =========================================================
  function renderSalesHome(ctx) {
    ensureTimer();
    const st = D.getState();
    const empId = ctx.user.id;
    const today = D.todayIso();
    const att = D.getTodayAttendance(empId);
    const status = D.getEmployeeStatus(empId, LAST_GPS_STATE);
    const sum = D.computeAttendanceSummary(att);
    const todayVisits = st.visits.filter(v => v.salespersonId === empId && v.date === today);
    const pendingDrafts = (st.pendingReports || []).filter(r => r.salespersonId === empId);
    const stops = (att && att.detectedStops || []).filter(s => !s.confirmed);
    const hr = Number(D.nowTimeHm().slice(0, 2));
    const greet = hr < 12 ? 'Good morning' : (hr < 17 ? 'Good afternoon' : 'Good evening');

    return `
      <!-- Primary 3-Control Header Card (Section 07: ONLY START WORK, ADD MEETING, END WORK) -->
      <div class="card card-dark between mb-16">
        <div class="row">
          ${avatarHtml(empId, 'avatar-lg')}
          <div>
            <div class="row" style="gap:8px">
              <h2 style="font-size:21px">${greet}, ${D.esc(ctx.user.name)}</h2>
              <span class="badge ${status.badge}"><span class="dot ${status.dot}"></span>${D.esc(status.label)}</span>
            </div>
            <small>${D.fmtDateFull(today)} · ${att && !att.endTime ? D.esc(LAST_GPS_STATE.note || status.detail) : D.esc(status.detail)}${st.lastSyncAt ? ' · Synced ' + D.esc(st.lastSyncAt) : ''}</small>
          </div>
        </div>
        <div class="row">
          ${status.code === 'leave' ? `<span class="badge badge-amber">Approved Leave Today</span>` : `
            ${!att ? `<button type="button" class="btn-green btn-lg" onclick="IKAN_SALES.startWork()">START WORK</button>` : ''}
            <button type="button" class="btn-primary btn-lg" style="border-color:rgba(255,255,255,0.28)" onclick="document.getElementById('front-meeting-form')&&document.getElementById('front-meeting-form').scrollIntoView({behavior:'smooth'})">ADD MEETING</button>
            ${att && !att.endTime ? `<button type="button" class="btn-red btn-lg" onclick="IKAN_SALES.endWork()">END WORK</button>` : ''}
          `}
        </div>
      </div>

      ${stops.length ? `
        <div class="card mb-16" style="border-left:4px solid var(--blue-500);background:#f0f7ff">
          <div class="between">
            <div><strong>Possible customer stop detected:</strong> ${D.esc(stops[0].companyName)} (${D.esc(stops[0].arrivalTime)})</div>
            <button type="button" class="btn-primary btn-sm" onclick="IKAN_SALES.confirmStopIntoMeeting('${D.esc(stops[0].id)}')">Confirm &amp; Log Meeting →</button>
          </div>
        </div>
      ` : ''}

      <!-- Section 07 Summary Cards (Clean, zero duplicate widgets) -->
      <div class="grid-4 mb-16">
        <div class="kpi-card">
          <span class="kpi-label">Check-In Time</span>
          <span class="kpi-val">${att ? att.startTime : '—'}</span>
          <span class="kpi-sub">${att ? (att.lateMinutes > 0 ? `<span style="color:var(--red-600);font-weight:700">${D.fmtLate(att.lateMinutes)} late</span>` : 'On time (≤ 07:15)') : 'Shift 07:00 – 16:30'}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Attendance Duration</span>
          <span class="kpi-val" id="sales-live-timer" style="font-variant-numeric:tabular-nums">${att ? fmtLiveClock(att.startTime, att.endTime) : '00:00:00'}</span>
          <span class="kpi-sub">Credited: ${D.fmtDuration(sum.credited)} / 9h 30m</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Office / Outside</span>
          <span class="kpi-val" style="font-size:21px">${D.fmtDuration(sum.office)} / ${D.fmtDuration(sum.outside)}</span>
          <span class="kpi-sub">Field trips: ${sum.fieldTrips}${sum.travelKm > 0 ? ` · ${sum.travelKm} km` : ''}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Meetings Today</span>
          <span class="kpi-val">${String(todayVisits.length).padStart(2, '0')}</span>
          <span class="kpi-sub">${pendingDrafts.length ? `${pendingDrafts.length} pending draft(s)` : 'All reports submitted'}</span>
        </div>
      </div>

      <!-- Front-Side All-In-One Meeting Form + Today's Timeline (Zero extra clicks, zero duplicate buttons!) -->
      <div id="front-meeting-form" class="mb-16">
        ${renderAddMeeting(ctx)}
      </div>

      <!-- Today's Automatic Activity Timeline -->
      <div class="card">
        <div class="between mb-12">
          <div><h2>Today’s Automatic Activity Timeline</h2><small>Start Work, automatic office departures/returns, travel checkpoints &amp; submitted meetings</small></div>
          <button type="button" class="btn-sm" onclick="IKAN_APP.nav('attendance')">Full Attendance History →</button>
        </div>
        ${att && (att.events || []).length ? `
          <div class="timeline">
            ${att.events.map(ev => `
              <div class="timeline-row">
                <span class="timeline-time">${D.esc(ev.time)}</span>
                <span class="dot ${ev.mode === 'AUTO' ? 'dot-green' : 'dot-blue'}"></span>
                <div><strong>${D.esc(ev.label)}</strong>${ev.durationMins ? ` <span class="badge badge-slate">${ev.durationMins}m</span>` : ''}</div>
                <span class="badge ${ev.mode === 'AUTO' ? 'badge-green' : 'badge-blue'}">${D.esc(ev.mode)}</span>
              </div>
            `).join('')}
          </div>
        ` : `<p class="muted" style="padding:10px 0">Tap <strong>START WORK</strong> when beginning your shift. Office exits, travel routes, field trips, and returns save automatically.</p>`}
      </div>
    `;
  }

  // =========================================================
  // SECTION 12–16 — ADD MEETING FORM (24 Company Types + 5-Category Meeting Types + Customer Autofill)
  // =========================================================
  let DRAFTS = [];
  let DRAFT_IDX = 0;

  function blankDraft(empId) {
    return {
      draftId: D.uid('drf'), pendingId: '', salespersonId: empId, date: D.todayIso(),
      companyName: '', companyType: '', otherCompanyType: '', personName: '', designation: '',
      countryCode: '+971', contactNumber: '', emailId: '', meetingType: 'Existing Customer Meeting',
      otherMeetingDesc: '', description: '', remarks: '', arrivalTime: '', departureTime: '', fieldTripNumber: null
    };
  }
  function ensureDrafts(empId) { if (!DRAFTS.length) { DRAFTS = [blankDraft(empId)]; DRAFT_IDX = 0; } }

  function renderAddMeeting(ctx) {
    const st = D.getState();
    const empId = ctx.user.id;
    ensureDrafts(empId);
    const d = DRAFTS[DRAFT_IDX] || DRAFTS[0];
    const today = D.todayIso();
    const submittedToday = st.visits.filter(v => v.salespersonId === empId && v.date === today).length;
    const mtgNum = submittedToday + DRAFT_IDX + 1;
    const companyTypes = st.settings.companyTypes || [];
    const mtgGroups = st.settings.meetingCategories || [];
    const customers = st.customers || [];

    return `
      <div class="grid-asymmetric">
        <form class="card" onsubmit="IKAN_SALES.submitCurrentMeeting(event)">
          <div class="between mb-16">
            <div>
              <h2>${D.esc(ctx.user.name.toUpperCase())} · Meeting ${String(mtgNum).padStart(2, '0')}</h2>
              <small>Searchable customer autofill from ${customers.length} saved companies · GPS &amp; timestamps attached automatically</small>
            </div>
            <span class="badge badge-green">AUTO GPS &amp; TIMESTAMP</span>
          </div>

          <div class="grid-form">
            <div class="field">
              <label>Date *</label>
              <input type="date" name="date" required value="${D.esc(d.date)}" oninput="IKAN_SALES.setDraft('date', this.value)">
            </div>
            <div class="field">
              <label>Company Name *</label>
              <input type="text" name="companyName" list="ikan-cust-list" required placeholder="Search or enter new company..." value="${D.esc(d.companyName)}" onchange="IKAN_SALES.autofillFromCustomer(this.value)" oninput="IKAN_SALES.setDraft('companyName', this.value)">
              <datalist id="ikan-cust-list">${customers.map(c => `<option value="${D.esc(c.companyName)}"></option>`).join('')}</datalist>
            </div>
            <div class="field">
              <label>Company Type *</label>
              <select name="companyType" required onchange="IKAN_SALES.setDraft('companyType', this.value);IKAN_APP.render()">
                <option value="">Select type</option>
                ${companyTypes.map(t => `<option ${d.companyType === t ? 'selected' : ''}>${D.esc(t)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Other Company Type${d.companyType === 'Other' ? ' *' : ''}</label>
              <input type="text" name="otherCompanyType" ${d.companyType === 'Other' ? 'required' : ''} placeholder="If Other selected" value="${D.esc(d.otherCompanyType)}" oninput="IKAN_SALES.setDraft('otherCompanyType', this.value)">
            </div>

            <div class="field">
              <label>Person Name *</label>
              <input type="text" name="personName" required placeholder="Contact person" value="${D.esc(d.personName)}" oninput="IKAN_SALES.setDraft('personName', this.value)">
            </div>
            <div class="field">
              <label>Designation</label>
              <input type="text" name="designation" placeholder="Designation" value="${D.esc(d.designation)}" oninput="IKAN_SALES.setDraft('designation', this.value)">
            </div>
            <div class="field">
              <label>Country Code</label>
              <input type="text" name="countryCode" value="${D.esc(d.countryCode || '+971')}" oninput="IKAN_SALES.setDraft('countryCode', this.value)">
            </div>
            <div class="field">
              <label>Contact Number</label>
              <input type="tel" name="contactNumber" placeholder="Phone number" value="${D.esc(d.contactNumber)}" oninput="IKAN_SALES.setDraft('contactNumber', this.value)">
            </div>

            <div class="field span-2">
              <label>Email Address</label>
              <input type="email" name="emailId" placeholder="name@company.com" value="${D.esc(d.emailId)}" oninput="IKAN_SALES.setDraft('emailId', this.value)">
            </div>
            <div class="field span-2">
              <label>Meeting Type (Categorized) *</label>
              <select name="meetingType" required onchange="IKAN_SALES.setDraft('meetingType', this.value);IKAN_APP.render()">
                ${mtgGroups.map(g => `<optgroup label="${D.esc(g.group)}">${g.items.map(it => `<option value="${D.esc(it)}" ${d.meetingType === it ? 'selected' : ''}>${D.esc(it)}</option>`).join('')}</optgroup>`).join('')}
              </select>
            </div>

            ${d.meetingType === 'Other' ? `
              <div class="field span-4">
                <label>Other Meeting Activity Description *</label>
                <input type="text" name="otherMeetingDesc" required value="${D.esc(d.otherMeetingDesc)}" placeholder="Specify activity type..." oninput="IKAN_SALES.setDraft('otherMeetingDesc', this.value)">
              </div>
            ` : ''}

            <div class="field span-4">
              <label>Description / Details *</label>
              <textarea name="description" required placeholder="Key technical, project, or commercial discussion details..." oninput="IKAN_SALES.setDraft('description', this.value)">${D.esc(d.description)}</textarea>
            </div>
            <div class="field span-4">
              <label>Remarks</label>
              <textarea name="remarks" style="min-height:60px" placeholder="Follow-up notes or next steps" oninput="IKAN_SALES.setDraft('remarks', this.value)">${D.esc(d.remarks)}</textarea>
            </div>
          </div>

          <div class="row mt-12">
            <button type="button" onclick="IKAN_SALES.saveDraft()">Save Draft</button>
            <button type="button" class="btn-primary" onclick="IKAN_SALES.addAnotherDraft()">+ Add Another Meeting</button>
            <button type="submit" class="btn-green btn-lg" style="margin-left:auto">Submit Meeting</button>
          </div>
        </form>

        <div class="card stack" style="align-content:start">
          <div class="between"><h3>Active Drafts (${DRAFTS.length})</h3><small>Unlimited daily entries</small></div>
          <div class="stack" style="gap:8px">
            ${DRAFTS.map((dr, idx) => `
              <div class="draft-card ${idx === DRAFT_IDX ? 'active' : ''}" onclick="IKAN_SALES.selectDraft(${idx})">
                <div class="between">
                  <strong>Meeting ${String(submittedToday + idx + 1).padStart(2, '0')}</strong>
                  ${DRAFTS.length > 1 ? `<button type="button" class="btn-sm btn-ghost" onclick="event.stopPropagation();IKAN_SALES.removeDraft(${idx})">Remove</button>` : ''}
                </div>
                <small>${dr.companyName ? D.esc(dr.companyName) : 'Draft form'}</small>
              </div>
            `).join('')}
          </div>
          ${DRAFTS.length > 1 ? `<button type="button" class="btn-green" style="width:100%" onclick="IKAN_SALES.submitAllDrafts()">Submit All Completed Meetings</button>` : ''}

          <div style="border-top:1px solid var(--border);padding-top:12px">
            <h3 class="mb-12">Submitted Today (${submittedToday})</h3>
            ${st.visits.filter(v => v.salespersonId === empId && v.date === today).map((v, i) => `
              <div class="draft-card mb-12" style="margin-bottom:8px" onclick="IKAN_MGMT.viewVisitDetail('${D.esc(v.recordId)}')">
                <div class="between"><strong>${D.esc(v.companyName)}</strong><span class="badge badge-green">Saved</span></div>
                <small>${D.esc(v.meetingType)} · ${D.esc(v.channel)}</small>
              </div>
            `).join('') || `<small class="muted">No meetings submitted yet today.</small>`}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================
  // MY ATTENDANCE & LEAVE (Salesperson Views)
  // =========================================================
  function renderSalesAttendance(ctx) {
    const st = D.getState();
    const empId = ctx.user.id;
    const att = D.getTodayAttendance(empId);
    const sum = D.computeAttendanceSummary(att);
    const rows = st.attendance.filter(a => a.salespersonId === empId).sort((a, b) => b.date.localeCompare(a.date));

    return `
      <div class="grid-4 mb-16">
        <div class="kpi-card"><span class="kpi-label">Gross Attendance</span><span class="kpi-val">${D.fmtDuration(sum.gross)}</span><span class="kpi-sub">Standard: 9h 30m</span></div>
        <div class="kpi-card"><span class="kpi-label">Credited Attendance</span><span class="kpi-val" style="color:var(--green-700)">${D.fmtDuration(sum.credited)}</span><span class="kpi-sub">${sum.additional > 0 ? `+${D.fmtDuration(sum.additional)} additional` : 'Flexible lunch included'}</span></div>
        <div class="kpi-card"><span class="kpi-label">Office / Field</span><span class="kpi-val" style="font-size:21px">${D.fmtDuration(sum.office)} / ${D.fmtDuration(sum.outside)}</span><span class="kpi-sub">${sum.fieldTrips} field trip(s)</span></div>
        <div class="kpi-card"><span class="kpi-label">Est. Travel Distance</span><span class="kpi-val">${sum.travelKm} km</span><span class="kpi-sub">${LAST_GPS_STATE.note || 'Auto GPS'}</span></div>
      </div>

      ${att && (att.fieldTrips || []).length ? `
        <div class="card mb-16">
          <h2 class="mb-12">Today’s Field Trips</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Trip</th><th>Office Departure</th><th>Office Return</th><th>Duration</th><th>Est. Distance</th></tr></thead>
              <tbody>
                ${att.fieldTrips.map(tr => `
                  <tr>
                    <td><strong>FIELD TRIP ${String(tr.tripNumber).padStart(2, '0')}</strong></td>
                    <td>${D.esc(tr.departTime)}</td>
                    <td>${tr.returnTime ? D.esc(tr.returnTime) : '<span class="badge badge-blue">Active</span>'}</td>
                    <td>${D.fmtDuration(tr.returnTime ? tr.durationMins : D.minsBetween(tr.departTime, D.nowTimeHm()))}</td>
                    <td>${((tr.distanceM || 0) / 1000).toFixed(2)} km</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}

      <div class="card">
        <h2 class="mb-12">Attendance History</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Start</th><th>End</th><th>Late</th><th>Office</th><th>Outside</th><th>Trips</th><th>Credited</th></tr></thead>
            <tbody>
              ${rows.map(a => {
                const s = D.computeAttendanceSummary(a);
                return `<tr><td>${D.fmtDate(a.date)}</td><td>${D.esc(a.startTime)}</td><td>${D.esc(a.endTime || '—')}</td><td>${a.lateMinutes > 0 ? `<span class="badge badge-red">${D.fmtLate(a.lateMinutes)}</span>` : '<span class="badge badge-green">0</span>'}</td><td>${D.fmtDuration(s.office)}</td><td>${D.fmtDuration(s.outside)}</td><td>${s.fieldTrips}</td><td><strong>${D.fmtDuration(s.credited)}</strong></td></tr>`;
              }).join('') || `<tr><td colspan="8" class="muted">No recorded shifts yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDateDropdowns(prefix, defaultIso, onChangeJs) {
    const iso = (defaultIso || D.todayIso()).slice(0, 10);
    const [yy, mm, dd] = iso.split('-').map(Number);
    const years = [2025, 2026, 2027, 2028];
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    return `
      <div style="display:grid;grid-template-columns:68px 1fr 82px;gap:6px">
        <select name="${prefix}_d" aria-label="${prefix} day" onchange="${onChangeJs}" style="padding:8px 6px">
          ${days.map(d => `<option value="${String(d).padStart(2, '0')}" ${d === dd ? 'selected' : ''}>${String(d).padStart(2, '0')}</option>`).join('')}
        </select>
        <select name="${prefix}_m" aria-label="${prefix} month" onchange="${onChangeJs}" style="padding:8px 6px">
          ${D.MONTHS.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}" ${(i + 1) === mm ? 'selected' : ''}>${m}</option>`).join('')}
        </select>
        <select name="${prefix}_y" aria-label="${prefix} year" onchange="${onChangeJs}" style="padding:8px 6px">
          ${years.map(y => `<option value="${y}" ${y === yy ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
      </div>
      <input type="hidden" name="${prefix}Date" value="${D.esc(iso)}">
    `;
  }

  function syncLeaveDateDropdowns(form, changedPrefix) {
    if (!form) return;
    const read = p => {
      const y = Number(form.elements[p + '_y'].value);
      const m = Number(form.elements[p + '_m'].value);
      const maxD = new Date(Date.UTC(y, m, 0)).getUTCDate();
      let d = Number(form.elements[p + '_d'].value);
      if (d > maxD) { d = maxD; form.elements[p + '_d'].value = String(d).padStart(2, '0'); }
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    };
    const sIso = read('start');
    let eIso = read('end');
    if (changedPrefix === 'start' && eIso < sIso) {
      eIso = sIso;
      const [ey, em, ed] = eIso.split('-');
      form.elements.end_y.value = ey;
      form.elements.end_m.value = em;
      form.elements.end_d.value = ed;
    }
    form.elements.startDate.value = sIso;
    form.elements.endDate.value = eIso;
    previewLeaveDays(form);
  }

  function renderLeaveView(ctx) {
    const st = D.getState();
    const isStaff = ctx.user.role === 'salesperson';
    const canApprove = ctx.user.role === 'admin' || Boolean(ctx.user.canApproveLeave);
    const focusId = isStaff ? ctx.user.id : (ctx.selectedPerson || D.getActiveEmployees()[0].id);
    const emp = D.getAllEmployees().find(e => e.id === focusId) || D.getActiveEmployees()[0];
    const sum = D.getLeaveSummary(focusId, '2027');
    const reqs = st.leaveRequests.filter(r => isStaff ? r.salespersonId === ctx.user.id : (!ctx.selectedPerson || r.salespersonId === ctx.selectedPerson));
    const plannerMonth = ctx.plannerMonth || '2027-01';
    const [pY, pM] = plannerMonth.split('-').map(Number);
    const dim = new Date(Date.UTC(pY, pM, 0)).getUTCDate();

    return `
      <div class="grid-4 mb-16">
        <div class="kpi-card"><span class="kpi-label">Entitlement (${D.esc(emp.name)})</span><span class="kpi-val">${sum.entitlement}d</span><span class="kpi-sub">30d annual + ${sum.carryForward}d carry-forward</span></div>
        <div class="kpi-card"><span class="kpi-label">Used</span><span class="kpi-val">${sum.annualUsed}d</span><span class="kpi-sub">Completed annual</span></div>
        <div class="kpi-card"><span class="kpi-label">Reserved</span><span class="kpi-val">${sum.annualReserved}d</span><span class="kpi-sub">Approved future</span></div>
        <div class="kpi-card"><span class="kpi-label">Available</span><span class="kpi-val" style="color:var(--green-700)">${sum.available}d</span><span class="kpi-sub">${sum.hrConfirmed ? 'HR verified' : 'Pending HR opening balance'}</span></div>
      </div>

      <div class="grid-asymmetric mb-16">
        ${isStaff ? `
          <form class="card" onsubmit="IKAN_SALES.submitLeave(event)">
            <h2 class="mb-12">Apply for Leave / Vacation</h2>
            <div class="field"><label>Leave Type *</label><select name="type" required><option>Annual Leave</option><option>Vacation</option><option>Sick Leave</option><option>Emergency Leave</option><option>Unpaid Leave</option></select></div>
            <div class="grid-2">
              <div class="field">
                <label>Start Date (Scroll &amp; Select) *</label>
                ${renderDateDropdowns('start', D.todayIso(), "IKAN_SALES.syncLeaveDateDropdowns(this.form,'start')")}
              </div>
              <div class="field">
                <label>End Date (Scroll &amp; Select) *</label>
                ${renderDateDropdowns('end', D.todayIso(), "IKAN_SALES.syncLeaveDateDropdowns(this.form,'end')")}
              </div>
            </div>
            <div id="lv-days-box" class="mb-12" style="background:var(--green-100);color:var(--green-700);padding:8px 12px;border-radius:8px;font-size:13px;font-weight:600">Calculated duration: 1 calendar day(s) (includes weekends &amp; public holidays).</div>
            <div class="field"><label>Reason (omit medical details) *</label><input type="text" name="reason" required placeholder="Leave reason"></div>
            <div class="field"><label>Handover Notes</label><input type="text" name="handover" placeholder="Pending follow-ups &amp; backup salesperson"></div>
            <div class="between mt-12">
              <small class="muted">No medical certificate upload in app — share privately with HR if required.</small>
              <button type="submit" class="btn-primary">Submit Request</button>
            </div>
          </form>
        ` : `
          <div class="card">
            <h2 class="mb-12">Upcoming Vacation Planner (${D.MONTHS[pM - 1]} ${pY})</h2>
            <div class="between mb-12"><small>Approved annual leave &amp; planned vacations</small><input type="month" value="${plannerMonth}" onchange="IKAN_APP.setFilter('plannerMonth', this.value)"></div>
            <div class="gantt-grid">
              ${D.getActiveEmployees().map(sp => {
                const mS = `${plannerMonth}-01`, mE = `${plannerMonth}-${String(dim).padStart(2, '0')}`;
                const bars = st.leaveRequests.filter(r => r.salespersonId === sp.id && r.status !== 'Rejected' && r.startDate <= mE && r.endDate >= mS);
                return `<div class="gantt-row"><strong>${D.esc(sp.name)}</strong><div class="gantt-track">${bars.map(b => {
                  const sD = b.startDate < mS ? 1 : Number(b.startDate.slice(8, 10)), eD = b.endDate > mE ? dim : Number(b.endDate.slice(8, 10));
                  return `<div class="gantt-bar ${b.status === 'Approved' ? 'approved' : 'pending'}" style="left:${(((sD - 1) / dim) * 100).toFixed(1)}%;width:${Math.max(8, (((eD - sD + 1) / dim) * 100)).toFixed(1)}%">${D.esc(b.status)} (${b.days}d)</div>`;
                }).join('') || '<small style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#94a3b8">No leave planned</small>'}</div></div>`;
              }).join('')}
            </div>
          </div>
        `}

        <div class="card stack">
          <h2>UAE Leave Categories</h2>
          <div class="between" style="padding:6px 0;border-bottom:1px solid #edf2f7"><span>Sick Leave (15 full / 30 half / 45 unpaid)</span><strong>${sum.sickDays} / 90d</strong></div>
          <div class="between" style="padding:6px 0;border-bottom:1px solid #edf2f7"><span>Emergency Leave</span><strong>${sum.emergencyDays}d</strong></div>
          <div class="between" style="padding:6px 0;border-bottom:1px solid #edf2f7"><span>Unpaid Leave</span><strong>${sum.unpaidDays}d</strong></div>
          <div class="between" style="padding:6px 0"><span>Pending Requests</span><strong>${sum.pendingCount}</strong></div>
        </div>
      </div>

      <div class="card">
        <div class="between mb-12">
          <h2>Leave Requests</h2>
          ${ctx.user.role === 'admin' ? `<div class="row" style="gap:6px"><button type="button" class="btn-sm btn-green" onclick="IKAN_MGMT.openEditLeaveModal('')">+ Add Leave</button><button type="button" class="btn-sm" onclick="IKAN_APP.setFilter('adminTab','leave');IKAN_APP.nav('settings')">Edit HR Balances</button></div>` : ''}
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Employee</th><th>Type</th><th>Dates</th><th>Days</th><th>Reason</th><th>Status</th>${canApprove ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>
              ${reqs.map(r => {
                const sp = D.getAllEmployees().find(e => e.id === r.salespersonId);
                return `<tr><td><strong>${D.esc(sp ? sp.name : r.salespersonId)}</strong></td><td>${D.esc(r.type)}</td><td>${D.fmtDate(r.startDate)} – ${D.fmtDate(r.endDate)}</td><td><strong>${r.days}</strong></td><td>${D.esc(r.reason)}</td><td><span class="badge ${r.status === 'Approved' ? 'badge-green' : (r.status === 'Rejected' ? 'badge-red' : 'badge-amber')}">${D.esc(r.status)}</span></td>${canApprove ? `<td><div class="row" style="gap:5px">${r.status === 'Pending' ? `<button type="button" class="btn-sm btn-green" onclick="IKAN_SALES.decideLeave('${r.id}','Approved')">Approve</button><button type="button" class="btn-sm btn-red" onclick="IKAN_SALES.decideLeave('${r.id}','Rejected')">Reject</button>` : ''}${ctx.user.role === 'admin' ? `<button type="button" class="btn-sm" onclick="IKAN_MGMT.openEditLeaveModal('${r.id}')">Edit</button>` : (r.status !== 'Pending' ? '<small class="muted">Done</small>' : '')}</div></td>` : ''}</tr>`;
              }).join('') || `<tr><td colspan="${canApprove ? 7 : 6}" class="muted">No leave requests yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================
  // ACTIONS
  // =========================================================
  function startWork() {
    const user = global.IKAN_APP.getUser();
    if (!user || user.role !== 'salesperson') return;
    if (D.getTodayAttendance(user.id)) return toast('Attendance session already started today.');
    const st = D.getState();
    const t = D.nowTimeHm();
    const lateMins = D.calcLateMinutes(t, st.settings);
    st.attendance.unshift({
      id: D.uid('att'), salespersonId: user.id, date: D.todayIso(),
      startTime: t, endTime: '', lateMinutes: lateMins, workLocation: 'In office',
      fieldTrips: [], detectedStops: [], personalDeductions: [], routePoints: [],
      events: [{ time: t, label: 'Start Work' + (lateMins > 0 ? ` (${D.fmtLate(lateMins)} late)` : ' (On time)'), mode: 'MANUAL', status: 'In Office' }],
      outsideMinutes: 0, travelDistanceM: 0
    });
    D.saveState(`${user.name} started work at ${t}`, user.name);
    toast(lateMins > 0 ? `Work started at ${t} (${D.fmtLate(lateMins)} late) · Auto GPS active` : `Work started at ${t} — On time · Auto GPS active`);
    startAutoGpsWatch();
    global.IKAN_APP.render();
  }

  function endWork() {
    const user = global.IKAN_APP.getUser();
    const att = user && D.getTodayAttendance(user.id);
    if (!att || att.endTime) return;
    const t = D.nowTimeHm();
    att.endTime = t;
    (att.fieldTrips || []).forEach(tr => { if (!tr.returnTime) { tr.returnTime = t; tr.durationMins = D.minsBetween(tr.departTime, t); } });
    att.events.push({ time: t, label: 'End Work · GPS stopped', mode: 'MANUAL', status: 'Work Completed' });
    stopAutoGpsWatch();
    const pendCount = (D.getState().pendingReports || []).filter(r => r.salespersonId === user.id).length;
    D.saveState(`${user.name} ended work at ${t}`, user.name);
    toast(pendCount ? `Work ended at ${t}. Reminder: ${pendCount} pending meeting draft(s) can be submitted later.` : `Work ended at ${t}. Daily summary saved.`);
    global.IKAN_APP.render();
  }

  function setDraft(k, v) { if (DRAFTS[DRAFT_IDX]) DRAFTS[DRAFT_IDX][k] = v; }
  function autofillFromCustomer(compName) {
    const d = DRAFTS[DRAFT_IDX];
    if (!d) return;
    d.companyName = compName;
    const cust = D.getState().customers.find(c => c.companyName.toLowerCase() === String(compName || '').trim().toLowerCase());
    if (cust) {
      d.companyType = cust.companyType || d.companyType;
      const p = (cust.contacts || [])[0];
      if (p) { d.personName = p.personName || d.personName; d.designation = p.designation || d.designation; d.countryCode = p.countryCode || '+971'; d.contactNumber = p.contactNumber || d.contactNumber; d.emailId = p.emailId || d.emailId; }
      toast(`Auto-filled saved details for ${cust.companyName}`);
      global.IKAN_APP.render();
    }
  }
  function confirmStopIntoMeeting(stopId) {
    const user = global.IKAN_APP.getUser();
    const att = user && D.getTodayAttendance(user.id);
    const stop = att && (att.detectedStops || []).find(s => s.id === stopId);
    if (!stop) return;
    stop.confirmed = true;
    const d = blankDraft(user.id);
    d.companyName = stop.companyName; d.arrivalTime = stop.arrivalTime; d.departureTime = stop.departureTime || D.nowTimeHm(); d.fieldTripNumber = stop.fieldTripNumber;
    DRAFTS = [d]; DRAFT_IDX = 0;
    autofillFromCustomer(stop.companyName);
    global.IKAN_APP.nav('meetings');
  }
  function addAnotherDraft() { DRAFTS.push(blankDraft(global.IKAN_APP.getUser().id)); DRAFT_IDX = DRAFTS.length - 1; global.IKAN_APP.render(); }
  function selectDraft(i) { DRAFT_IDX = i; global.IKAN_APP.render(); }
  function removeDraft(i) { if (DRAFTS.length > 1) { DRAFTS.splice(i, 1); DRAFT_IDX = Math.min(DRAFT_IDX, DRAFTS.length - 1); global.IKAN_APP.render(); } }
  function saveDraft() {
    const u = global.IKAN_APP.getUser(), d = DRAFTS[DRAFT_IDX];
    if (!u || !d) return;
    const st = D.getState();
    const rec = { ...d, id: d.pendingId || D.uid('pend'), salespersonId: u.id, savedAt: new Date().toISOString() };
    d.pendingId = rec.id;
    const idx = st.pendingReports.findIndex(r => r.id === rec.id);
    if (idx >= 0) st.pendingReports[idx] = rec; else st.pendingReports.unshift(rec);
    D.saveState(`${u.name} saved meeting draft`, u.name);
    toast('Draft saved.');
    global.IKAN_APP.render();
  }
  function loadPendingDraft(pendId) {
    const rec = D.getState().pendingReports.find(r => r.id === pendId);
    if (!rec) return;
    DRAFTS = [{ ...rec, draftId: rec.id, pendingId: rec.id }]; DRAFT_IDX = 0;
    global.IKAN_APP.nav('meetings');
  }

  function isDuplicate(d, u) {
    return D.getState().visits.some(v => v.salespersonId === u.id && v.date === (d.date || D.todayIso()) && v.companyName.toLowerCase() === d.companyName.trim().toLowerCase() && v.description.toLowerCase() === d.description.trim().toLowerCase());
  }

  function commitSingleDraft(d, u) {
    const st = D.getState();
    const att = D.getTodayAttendance(u.id);
    const openTrip = att && (att.fieldTrips || []).find(tr => !tr.returnTime);
    const mType = d.meetingType === 'Other' && d.otherMeetingDesc ? `Other: ${d.otherMeetingDesc.trim()}` : d.meetingType;
    const lat = (att && att.lastLat) || '', lng = (att && att.lastLng) || '';
    const visit = {
      recordId: D.uid('visit'), id: st.visits.length, salespersonId: u.id, salespersonName: u.name, archivedEmployee: false,
      date: d.date || D.todayIso(), companyName: d.companyName.trim(),
      companyType: d.companyType === 'Other' && d.otherCompanyType ? d.otherCompanyType.trim() : d.companyType,
      personName: d.personName.trim(), designation: (d.designation || '').trim(), countryCode: d.countryCode || '+971',
      contactNumber: (d.contactNumber || '').trim(), emailId: (d.emailId || '').trim(),
      meetingType: mType, channel: D.classifyChannel(d.meetingType),
      description: d.description.trim(), remarks: (d.remarks || '').trim(),
      latitude: lat, longitude: lng, googleMapsLink: lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : '',
      fieldTripNumber: d.fieldTripNumber || (openTrip ? openTrip.tripNumber : null),
      attendanceSessionId: att ? att.id : '', arrivalTime: d.arrivalTime || '', departureTime: d.departureTime || '',
      timestamp: new Date().toISOString()
    };
    st.visits.unshift(visit);
    D.upsertCustomerFromVisit(visit);
    if (att) att.events.push({ time: D.nowTimeHm(), label: `Meeting report submitted (${visit.companyName})`, mode: 'MANUAL', status: visit.channel, lat, lng });
    if (d.pendingId) st.pendingReports = st.pendingReports.filter(r => r.id !== d.pendingId);
    return visit;
  }

  function submitCurrentMeeting(e) {
    e.preventDefault();
    const u = global.IKAN_APP.getUser(), d = DRAFTS[DRAFT_IDX];
    if (!u || !d || !d.companyName || !d.personName || !d.description) return toast('Please fill required meeting fields.', true);
    if (isDuplicate(d, u)) return toast('Duplicate meeting report prevented — already submitted today.', true);
    const saved = commitSingleDraft(d, u);
    DRAFTS.splice(DRAFT_IDX, 1);
    if (!DRAFTS.length) DRAFTS = [blankDraft(u.id)];
    DRAFT_IDX = 0;
    D.addNotification('management', '', `${u.name} submitted meeting report (${saved.companyName})`);
    D.saveState(`${u.name} submitted meeting report (${saved.companyName})`, u.name);
    toast(`Meeting report for ${saved.companyName} saved!`);
    global.IKAN_APP.render();
  }

  function submitAllDrafts() {
    const u = global.IKAN_APP.getUser();
    const ready = DRAFTS.filter(d => d.companyName && d.personName && d.description && !isDuplicate(d, u));
    if (!ready.length) return toast('Complete at least one valid meeting draft first.', true);
    ready.forEach(d => commitSingleDraft(d, u));
    DRAFTS = [blankDraft(u.id)]; DRAFT_IDX = 0;
    D.saveState(`${u.name} submitted ${ready.length} meeting reports`, u.name);
    toast(`${ready.length} meeting report(s) submitted!`);
    global.IKAN_APP.render();
  }

  function previewLeaveDays(form) {
    const el = document.getElementById('lv-days-box');
    if (!el) return;
    const days = D.calendarDays(form.elements.startDate.value, form.elements.endDate.value);
    el.textContent = days > 0 ? `Calculated duration: ${days} calendar day(s) (includes weekends & public holidays).` : 'End date must be on or after start date.';
  }

  function submitLeave(e) {
    e.preventDefault();
    const u = global.IKAN_APP.getUser();
    const fd = Object.fromEntries(new FormData(e.target).entries());
    const days = D.calendarDays(fd.startDate, fd.endDate);
    if (days <= 0) return toast('Invalid date range.', true);
    const st = D.getState();
    if (st.leaveRequests.some(r => r.salespersonId === u.id && r.status !== 'Rejected' && r.startDate <= fd.endDate && r.endDate >= fd.startDate)) {
      return toast('Dates overlap an existing leave request.', true);
    }
    st.leaveRequests.unshift({ id: D.uid('lv'), salespersonId: u.id, type: fd.type, startDate: fd.startDate, endDate: fd.endDate, days, reason: fd.reason.trim(), handover: (fd.handover || '').trim(), status: 'Pending', createdAt: new Date().toISOString() });
    D.addNotification('management', '', `${u.name} applied for ${days}d ${fd.type}`);
    D.saveState(`${u.name} submitted ${fd.type} (${days}d)`, u.name);
    toast('Leave request submitted.');
    global.IKAN_APP.render();
  }

  function decideLeave(id, decision) {
    const u = global.IKAN_APP.getUser();
    if (!u || (u.role !== 'admin' && !u.canApproveLeave)) return toast('Not permitted.', true);
    const req = D.getState().leaveRequests.find(r => r.id === id);
    if (!req) return;
    req.status = decision;
    D.addNotification('salesperson', req.salespersonId, `Your ${req.type} (${D.fmtDate(req.startDate)} – ${D.fmtDate(req.endDate)}) was ${decision}.`);
    D.saveState(`Leave ${id} marked ${decision}`, u.role === 'admin' ? 'admin' : u.name);
    toast(`Leave request ${decision.toLowerCase()}.`);
    global.IKAN_APP.render();
  }

  global.IKAN_SALES = {
    toast, openModal, avatarHtml, logoHtml, renderGeoMap, renderLogin,
    renderSalesHome, renderAddMeeting, renderSalesAttendance, renderLeaveView,
    startWork, endWork, ensureAutoGps, stopAutoGpsWatch, getLiveGps: () => LAST_GPS_STATE,
    setDraft, autofillFromCustomer, confirmStopIntoMeeting, addAnotherDraft, selectDraft, removeDraft, saveDraft, loadPendingDraft, submitCurrentMeeting, submitAllDrafts,
    previewLeaveDays, syncLeaveDateDropdowns, submitLeave, decideLeave
  };
})(window);
