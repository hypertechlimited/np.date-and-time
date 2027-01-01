import { buildBhittepatroMonthData, renderBhittepatroPrintSheets } from './modules/bhittepatro-print.js';
import { loadCustomEventsStorage, mountCustomDaysWorkbench, saveCustomEventsStorage } from './modules/custom-days.js';
import { mountGlobalEclipseMap } from './modules/eclipse-map.js';
import { mountProfileDiffPanel } from './modules/profile-diff.js';
import { attachSaaitShareCopyButton } from './modules/saait-card.js';
import { mountTithiPlanner } from './modules/tithi-planner.js';
import { mountVerificationLab } from './modules/verification-lab.js';
import {
  AD_MONTH_LABELS,
  adToBs,
  adToBsSourced,
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  bsToAd,
  bsToAdSourced,
  CHIME_BELL_PRESETS,
  compareCinaProfiles,
  compareDayAcrossProfiles,
  compareProfiles,
  compareSunrises,
  computeAshtakavarga,
  computeChoghadiya,
  computeDailyHoroscopeForecast,
  computeGunMilan,
  computeHijriDate,
  computeHora,
  computeNavagrahaChart,
  computePeriodHoroscopeForecast,
  computePersonalDayBriefing,
  computeShadbala,
  computeShodashvarga,
  computeSunriseSunsetUtc,
  computeVimshottariDasha,
  createCustomGlobalCity,
  decryptBackupPayload,
  encryptBackupPayload,
  evaluateEclipseCountdown,
  evaluateSaaitChimeAlert,
  evaluateSpecialYogas,
  findBoundaryDays,
  findEclipsesInYear,
  findMuhurats,
  findNearestGlobalCity,
  findUpcomingEclipse,
  formatObserverTime,
  FROZEN_FORECAST_2084,
  generateCinaDossier,
  generateEclipseIcs,
  generateEclipsesCsv,
  generateEkadashiIcs,
  generateFestivalsIcs,
  generateGlobalSaaitIcs,
  generateMonthPanchangCsv,
  generateRajpatraIcs,
  getBsYearEntry,
  getCombustionStatuses,
  getDayPanchang,
  getGlobalCityById,
  getRajpatraHolidays,
  getTodayNpt,
  GLOBAL_CITIES,
  GOLDEN_ANCHORS,
  OBSERVER_PRESETS,
  RASHI_NAMES,
  resolveAllMajorSaaitsForCity,
  resolveCityUtcOffsetHours,
  resolveCustomEventsForAdDate,
  resolveCustomEventsForBsYear,
  resolveEkadashisForYear,
  resolveFestivalsForYear,
  resolveGlobalSaaitForCity,
  resolveGlobalSaaitMatrix,
  resolveLhosarDates,
  resolveNewariFestivals,
  resolvePitruPakshaForYear,
  runAblationStudy,
  runHistoricalBenchmark,
  SAAIT_FESTIVAL_META,
  sanitizeCustomEvents,
  scoreReferenceDatasets,
  searchGlobalCities,
  signedDiffDeg,
  toDevanagariDigits,
  UI_STRINGS,
  weekdayIndex,
  WORLD_LANDMASSES,
  VARA_NAMES,
  VERSION,
  WEEKDAY_SHORT,
} from './index.js';

const state = {
  view: 'today',
  profile: 'Surya-Nepal',
  lang: 'en',
  todayNpt: getTodayNpt(),
  monthYear: 2083,
  monthIndex: 1, // 1..12
  convDir: 'bs-to-ad',
  festYear: 2083,
  festMode: 'major',
  selectedCityId: 'kathmandu',
  skyObserverId: 'kathmandu',
  skyAd: null,
  eclipseYear: 2026,
  slotMode: 'day',
  dashaMode: 'solar',
  saaitFestivalId: 'vijaya-dashami',
  saaitRegion: 'All',
  skyFocus: 'all',
  cityFilterQuery: '',
  lastSaaitSpotlight: null,
  kundaliVarga: 'd1',
  kundaliStyle: 'north',
  cinaMode: 'bs-ghadi',
  lastCinaDossier: null,
  deferredInstallPrompt: null,
  theme: 'dark',
  selectedEclipseIndex: 0,
  lastEclipses: [],
  orbitAngles: { sun: null, moon: null, rahu: null, ketu: null },
  orbitDateOffsetDays: 0,
  orbitSpeed: 1,
  orbitPlaying: false,
  orbitTimer: null,
  lastTodayPanchang: null,
  pinnedOrbitKey: null,
  orbitCam: { zoom: 1, tx: 0, ty: 0 },
  chimeEnabled: false,
  chimeLeadMin: 15,
  chimePreset: 'singing-bowl',
  chimeBrowserNotif: false,
  firedChimeKeys: new Set(),
  eclipseAlertLeadMin: 60,
  eclipseBrowserNotif: false,
  firedEclipseKeys: new Set(),
  lastCountdownEclipse: null,
  orbitLastLongitudes: null,
  horoscopeChoice: 'rashi-0',
  horoscopeHorizon: 'daily',
  selectedTimelineIdx: 0,
  lastPeriodForecast: null,
  inspectedAd: null,
  lastProofJson: '',
};

state.monthYear = state.todayNpt.bs.year;
state.monthIndex = state.todayNpt.bs.month;
state.skyAd = state.todayNpt.ad;
state.eclipseYear = state.todayNpt.ad.year;
state.inspectedAd = state.todayNpt.ad;

const THEME_STORAGE_KEY = 'nmiti-theme';
const CHARTS_STORAGE_KEY = 'nmiti-saved-charts';
const CITY_STORAGE_KEY = 'nmiti-city-id';
const CUSTOM_CITIES_STORAGE_KEY = 'nmiti-custom-cities';
const CHIME_STORAGE_KEY = 'nmiti-saait-chime';
const ECLIPSE_ALERT_STORAGE_KEY = 'nmiti-eclipse-alert';
const HOROSCOPE_CHOICE_KEY = 'nmiti-horoscope-choice';
const HOROSCOPE_HORIZON_KEY = 'nmiti-horoscope-horizon';
const LANG_STORAGE_KEY = 'nmiti-lang';

function safeStorageGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function applyTheme(theme) {
  const next = theme === 'paper' ? 'paper' : 'dark';
  state.theme = next;
  document.documentElement.dataset.theme = next;
  document.querySelectorAll('[data-theme-opt]').forEach((b) => {
    b.classList.toggle('active', b.dataset.themeOpt === next);
  });
  safeStorageSet(THEME_STORAGE_KEY, next);
}

function downloadIcs(content, filename, toastMsg) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(toastMsg);
}

const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.year}-${pad(d.month)}-${pad(d.day)}`;
const fmtBsLong = (d) => `${BS_MONTH_NAMES[d.month - 1]} ${d.day}, ${d.year} BS`;
const fmtBsNe = (d) => `${d.year} ${BS_MONTH_NAMES_NE[d.month - 1]} ${d.day}`;
const fmtGp = (gp) => `${gp.ghadi}g ${pad(gp.pala)}p`;

const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

const RASHI_TOOLTIP_META = [
  ['Mesha (Aries)', 'मेष'],
  ['Vrishabha (Taurus)', 'वृषभ'],
  ['Mithuna (Gemini)', 'मिथुन'],
  ['Karka (Cancer)', 'कर्कट'],
  ['Simha (Leo)', 'सिंह'],
  ['Kanya (Virgo)', 'कन्या'],
  ['Tula (Libra)', 'तुला'],
  ['Vrishchika (Scorpio)', 'वृश्चिक'],
  ['Dhanu (Sagittarius)', 'धनु'],
  ['Makara (Capricorn)', 'मकर'],
  ['Kumbha (Aquarius)', 'कुम्भ'],
  ['Meena (Pisces)', 'मीन'],
];

function nextOrbitAngle(key, targetDeg) {
  const prev = state.orbitAngles[key];
  if (prev === null) {
    state.orbitAngles[key] = targetDeg;
    return targetDeg;
  }
  const delta = ((((targetDeg - prev) % 360) + 540) % 360) - 180;
  const next = prev + delta;
  state.orbitAngles[key] = next;
  return next;
}

function buildElongationArc(sunLon, moonLon, radius = 44) {
  const diff = (((moonLon - sunLon) % 360) + 360) % 360;
  if (diff < 0.5 || diff > 359.5) return '';
  const startRad = ((sunLon - 90) * Math.PI) / 180;
  const endRad = ((moonLon - 90) * Math.PI) / 180;
  const x1 = 130 + Math.cos(startRad) * radius;
  const y1 = 110 + Math.sin(startRad) * radius;
  const x2 = 130 + Math.cos(endRad) * radius;
  const y2 = 110 + Math.sin(endRad) * radius;
  const largeArc = diff > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function hideOrbitTooltip(force = false) {
  if (!force && state.pinnedOrbitKey) return;
  const tip = $('orbit-tooltip');
  if (tip) {
    tip.classList.remove('is-visible');
    tip.setAttribute('aria-hidden', 'true');
  }
  document.querySelectorAll('.orbit-body-hit.is-active').forEach((el) => el.classList.remove('is-active'));
  if (force) state.pinnedOrbitKey = null;
}

function getOrbitTooltipPayload(key) {
  const p = state.lastTodayPanchang;
  if (!p) return null;
  const elong = (((p.moonLongitude - p.sunLongitude) % 360) + 360) % 360;

  if (key.startsWith('rashi-')) {
    const idx = parseInt(key.slice(6), 10);
    const [name, ne] = RASHI_TOOLTIP_META[idx] || ['Rashi', ''];
    const sunHere = p.sunRashi.index === idx;
    const moonHere = p.moonRashi.index === idx;
    const occupants = [sunHere ? 'Sun' : '', moonHere ? 'Moon' : ''].filter(Boolean).join(', ') || 'Empty';
    return {
      title: name,
      ne,
      rows: [
        ['Sidereal span', `${idx * 30}° – ${(idx + 1) * 30}°`],
        ['At sunrise', occupants],
        ['Profile', p.profile],
      ],
    };
  }

  if (key === 'sun') {
    const sunDegInSign = ((p.sunLongitude % 30) + 30) % 30;
    return {
      title: 'Sun (Surya)',
      ne: 'सूर्य',
      rows: [
        ['Longitude', `${p.sunLongitude.toFixed(3)}°`],
        ['Rashi', `${p.sunRashi.name} ${sunDegInSign.toFixed(2)}°`],
        ['Ayana / Ritu', `${p.ayana} · ${p.ritu.name}`],
        ['Rise / Set', `${p.sunriseNpt} / ${p.sunsetNpt}`],
      ],
    };
  }

  if (key === 'moon') {
    const moonDegInSign = ((p.moonLongitude % 30) + 30) % 30;
    return {
      title: 'Moon (Chandra)',
      ne: 'चन्द्र',
      rows: [
        ['Longitude', `${p.moonLongitude.toFixed(3)}°`],
        ['Rashi', `${p.moonRashi.name} ${moonDegInSign.toFixed(2)}°`],
        ['Nakshatra', `${p.nakshatra.value.name} · P${p.nakshatra.value.pada}`],
        ['Tithi', `${p.tithi.value.paksha} ${p.tithi.value.name}`],
        ['Ends (NPT)', `${p.tithi.value.endsAt} (${fmtGp(p.tithi.value.endsAtGhadiPala)})`],
      ],
    };
  }

  if (key === 'elong') {
    return {
      title: 'Elongation (Δθ)',
      ne: 'सूर्य–चन्द्र कोण',
      rows: [
        ['Separation', `${elong.toFixed(2)}°`],
        ['Tithi', `${p.tithi.value.paksha} ${p.tithi.value.name}`],
        ['Tithi step', `${Math.floor(elong / 12) + 1} / 30 (12° each)`],
        ['Profile', p.profile],
      ],
    };
  }

  if (key === 'rahu') {
    return {
      title: 'Rahu (North Node)',
      ne: 'राहु ☊',
      rows: [
        ['Longitude', `${p.rahuLongitude.toFixed(2)}°`],
        ['Motion', 'Retrograde mean node'],
        ['Profile', p.profile],
      ],
    };
  }

  if (key === 'ketu') {
    return {
      title: 'Ketu (South Node)',
      ne: 'केतु ☋',
      rows: [
        ['Longitude', `${p.ketuLongitude.toFixed(2)}°`],
        ['Opposite Rahu', '+180.00°'],
        ['Profile', p.profile],
      ],
    };
  }

  if (key === 'earth') {
    const ns = p.nepalSambat.value;
    return {
      title: 'Kathmandu (KTM)',
      ne: 'काठमाडौं',
      rows: [
        ['Coords', '27.72°N, 85.32°E'],
        ['Nepal Sambat', `NS ${ns.year} ${ns.monthName}`],
        ['Day length', `${Math.round(p.dayLengthMinutes)} min`],
        ['Profile', p.profile],
      ],
    };
  }

  return null;
}

function positionOrbitTooltip(tip, anchorEl) {
  const stage = $('orbit-stage');
  if (!stage || !tip) return;
  const sRect = stage.getBoundingClientRect();
  const aRect = anchorEl ? anchorEl.getBoundingClientRect() : sRect;
  const tipW = tip.offsetWidth || 196;
  const tipH = tip.offsetHeight || 110;

  let left = aRect.left - sRect.left + aRect.width / 2 - tipW / 2;
  let top = aRect.top - sRect.top - tipH - 10;

  if (top < -6) top = aRect.bottom - sRect.top + 10;
  if (top + tipH > sRect.height + 16) top = Math.max(4, sRect.height - tipH - 4);
  left = Math.max(4, Math.min(sRect.width - tipW - 4, left));

  tip.style.left = `${left.toFixed(0)}px`;
  tip.style.top = `${top.toFixed(0)}px`;
}

function showOrbitTooltip(key, anchorEl, pin = false) {
  const tip = $('orbit-tooltip');
  const data = getOrbitTooltipPayload(key);
  if (!tip || !data) return;

  if (pin) {
    if (state.pinnedOrbitKey === key) {
      hideOrbitTooltip(true);
      return;
    }
    state.pinnedOrbitKey = key;
  }

  tip.innerHTML = '';
  const head = document.createElement('div');
  head.className = 'orbit-tt-title';
  const tSpan = document.createElement('span');
  tSpan.textContent = data.title;
  const neSpan = document.createElement('span');
  neSpan.className = 'orbit-tt-ne';
  neSpan.textContent = data.ne;
  head.append(tSpan, neSpan);
  tip.appendChild(head);

  for (const [k, v] of data.rows) {
    const row = document.createElement('div');
    row.className = 'orbit-tt-line';
    const ke = document.createElement('span');
    ke.textContent = k;
    const ve = document.createElement('strong');
    ve.textContent = v;
    row.append(ke, ve);
    tip.appendChild(row);
  }

  document.querySelectorAll('.orbit-body-hit.is-active').forEach((el) => el.classList.remove('is-active'));
  if (anchorEl && anchorEl.classList.contains('orbit-body-hit')) {
    anchorEl.classList.add('is-active');
  }

  tip.classList.add('is-visible');
  tip.setAttribute('aria-hidden', 'false');
  positionOrbitTooltip(tip, anchorEl);
}

function bindOrbitTrigger(el, key) {
  if (!el) return;
  el.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'touch') return;
    if (!state.pinnedOrbitKey) showOrbitTooltip(key, el, false);
  });
  el.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    hideOrbitTooltip(false);
  });
  el.addEventListener('focus', () => showOrbitTooltip(key, el, false));
  el.addEventListener('blur', () => hideOrbitTooltip(false));
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    showOrbitTooltip(key, el, true);
  });
}

const ORBIT_MIN_ZOOM = 0.8;
const ORBIT_MAX_ZOOM = 3.2;

function clampOrbitCam(zoom, tx, ty) {
  const z = Math.max(ORBIT_MIN_ZOOM, Math.min(ORBIT_MAX_ZOOM, Number(zoom.toFixed(2))));
  const maxPan = Math.max(18, Math.round(92 * (z - 0.55)));
  const cx = Math.max(-maxPan, Math.min(maxPan, tx));
  const cy = Math.max(-maxPan, Math.min(maxPan, ty));
  return { zoom: z, tx: cx, ty: cy };
}

function applyOrbitCamera() {
  const cam = $('orbit-camera');
  if (cam) {
    cam.setAttribute(
      'transform',
      `translate(${state.orbitCam.tx.toFixed(1)} ${state.orbitCam.ty.toFixed(1)}) translate(130 110) scale(${state.orbitCam.zoom.toFixed(2)}) translate(-130 -110)`
    );
    cam.style.transform = '';
  }
  const readout = $('orbit-zoom-readout');
  if (readout) readout.textContent = `${state.orbitCam.zoom.toFixed(1)}×`;
  if (state.pinnedOrbitKey) {
    const anchor = $(`${state.pinnedOrbitKey}-hit`) || $(`orbit-${state.pinnedOrbitKey}`);
    const tip = $('orbit-tooltip');
    if (tip && anchor) positionOrbitTooltip(tip, anchor);
  }
}

function setOrbitCamera(zoom, tx = state.orbitCam.tx, ty = state.orbitCam.ty) {
  state.orbitCam = clampOrbitCam(zoom, tx, ty);
  applyOrbitCamera();
}

function resetOrbitCamera() {
  state.orbitCam = { zoom: 1, tx: 0, ty: 0 };
  applyOrbitCamera();
}

function initOrbitInteractions() {
  bindOrbitTrigger($('sun-hit'), 'sun');
  bindOrbitTrigger($('moon-hit'), 'moon');
  bindOrbitTrigger($('rahu-hit'), 'rahu');
  bindOrbitTrigger($('ketu-hit'), 'ketu');
  bindOrbitTrigger($('earth-hit'), 'earth');
  bindOrbitTrigger($('orbit-sun'), 'sun');
  bindOrbitTrigger($('orbit-moon'), 'moon');
  bindOrbitTrigger($('orbit-elong'), 'elong');

  const stage = $('orbit-stage');
  const zoomInBtn = $('orbit-zoom-in');
  const zoomOutBtn = $('orbit-zoom-out');
  const resetBtn = $('orbit-zoom-reset');

  if (zoomInBtn) {
    zoomInBtn.addEventListener('click', () => setOrbitCamera(state.orbitCam.zoom * 1.25));
  }
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener('click', () => setOrbitCamera(state.orbitCam.zoom / 1.25));
  }
  if (resetBtn) {
    resetBtn.addEventListener('click', () => resetOrbitCamera());
  }

  if (stage) {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origTx = 0;
    let origTy = 0;
    const activePointers = new Map();
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    stage.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        setOrbitCamera(state.orbitCam.zoom * factor);
      },
      { passive: false }
    );

    stage.addEventListener('dblclick', (e) => {
      if (e.target.closest('.orbit-body-hit')) return;
      resetOrbitCamera();
    });

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartZoom = state.orbitCam.zoom;
        dragging = false;
        return;
      }
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origTx = state.orbitCam.tx;
      origTy = state.orbitCam.ty;
      stage.classList.add('is-dragging');
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    });

    stage.addEventListener('pointermove', (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2 && pinchStartDist > 0) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        setOrbitCamera(pinchStartZoom * (dist / pinchStartDist));
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 3) moved = true;
      if (!moved) return;
      const rect = stage.getBoundingClientRect();
      const scaleX = rect.width > 0 ? 260 / rect.width : 1;
      const scaleY = rect.height > 0 ? 220 / rect.height : 1;
      setOrbitCamera(state.orbitCam.zoom, origTx + dx * scaleX, origTy + dy * scaleY);
    });

    const endDrag = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStartDist = 0;
      if (dragging) {
        dragging = false;
        stage.classList.remove('is-dragging');
      }
      try {
        stage.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    stage.addEventListener('keydown', (e) => {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom * 1.2);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom / 1.2);
      } else if (e.key === '0') {
        e.preventDefault();
        resetOrbitCamera();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom, state.orbitCam.tx + 14, state.orbitCam.ty);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom, state.orbitCam.tx - 14, state.orbitCam.ty);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom, state.orbitCam.tx, state.orbitCam.ty + 14);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setOrbitCamera(state.orbitCam.zoom, state.orbitCam.tx, state.orbitCam.ty - 14);
      }
    });
  }

  applyOrbitCamera();

  document.addEventListener('click', (e) => {
    const orbitStage = $('orbit-stage');
    if (orbitStage && !orbitStage.contains(e.target) && !e.target.closest('.orbit-cap-btn')) {
      hideOrbitTooltip(true);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideOrbitTooltip(true);
  });
}

function drawZodiacTicks() {
  const g = $('zodiac-ticks');
  if (!g || g.childNodes.length > 0) return;
  const ns = 'http://www.w3.org/2000/svg';
  const labels = ['Me', 'Vr', 'Mi', 'Ka', 'Si', 'Kn', 'Tu', 'Vr', 'Dh', 'Mk', 'Ku', 'Mn'];
  for (let i = 0; i < 12; i++) {
    const rad = ((i * 30 - 90) * Math.PI) / 180;
    const x1 = 130 + Math.cos(rad) * 76;
    const y1 = 110 + Math.sin(rad) * 76;
    const x2 = 130 + Math.cos(rad) * 86;
    const y2 = 110 + Math.sin(rad) * 86;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', x1.toFixed(1));
    line.setAttribute('y1', y1.toFixed(1));
    line.setAttribute('x2', x2.toFixed(1));
    line.setAttribute('y2', y2.toFixed(1));
    line.setAttribute('stroke', 'var(--border-strong)');
    line.setAttribute('stroke-width', '1');
    g.appendChild(line);

    const lr = ((i * 30 + 15 - 90) * Math.PI) / 180;
    const tx = 130 + Math.cos(lr) * 96;
    const ty = 110 + Math.sin(lr) * 96 + 3;
    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', tx.toFixed(1));
    txt.setAttribute('y', ty.toFixed(1));
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', 'var(--text-dim)');
    txt.setAttribute('font-size', '9');
    txt.setAttribute('font-family', 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace');
    txt.setAttribute('class', 'orbit-tick-label');
    txt.setAttribute('tabindex', '0');
    txt.setAttribute('role', 'button');
    txt.setAttribute('aria-label', `${RASHI_TOOLTIP_META[i][0]} sector`);
    txt.textContent = labels[i];
    bindOrbitTrigger(txt, `rashi-${i}`);
    g.appendChild(txt);
  }
}

function buildSweptArc(fromLon, toLon, radius) {
  const diff = ((((toLon - fromLon) % 360) + 540) % 360) - 180;
  if (Math.abs(diff) < 0.4) return '';
  const startRad = ((fromLon - 90) * Math.PI) / 180;
  const endRad = ((fromLon + diff - 90) * Math.PI) / 180;
  const x1 = 130 + Math.cos(startRad) * radius;
  const y1 = 110 + Math.sin(startRad) * radius;
  const x2 = 130 + Math.cos(endRad) * radius;
  const y2 = 110 + Math.sin(endRad) * radius;
  const sweep = diff >= 0 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

let orbitArcAnimId = null;
let orbitTrailFadeId = null;

function triggerMotionTrail(el, fromLon, toLon, radius) {
  if (!el) return;
  const d = buildSweptArc(fromLon, toLon, radius);
  if (!d) {
    el.classList.remove('is-sweeping');
    el.setAttribute('opacity', '0');
    return;
  }
  el.setAttribute('d', d);
  el.classList.add('is-sweeping');
  el.setAttribute('opacity', '0.88');
}

function animateElongationArc(fromSun, fromMoon, toSun, toMoon, durationMs) {
  const arc = $('elongation-arc');
  if (!arc) return;
  if (orbitArcAnimId) {
    cancelAnimationFrame(orbitArcAnimId);
    orbitArcAnimId = null;
  }
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || fromSun === null || fromMoon === null || durationMs < 60) {
    arc.setAttribute('d', buildElongationArc(toSun, toMoon, 44));
    return;
  }
  const dSun = ((((toSun - fromSun) % 360) + 540) % 360) - 180;
  const dMoon = ((((toMoon - fromMoon) % 360) + 540) % 360) - 180;
  if (Math.abs(dSun) < 0.05 && Math.abs(dMoon) < 0.05) {
    arc.setAttribute('d', buildElongationArc(toSun, toMoon, 44));
    return;
  }
  const t0 = performance.now();
  const frame = (now) => {
    const rawT = Math.min(1, (now - t0) / durationMs);
    const eased = 1 - Math.pow(1 - rawT, 3);
    const curSun = (((fromSun + dSun * eased) % 360) + 360) % 360;
    const curMoon = (((fromMoon + dMoon * eased) % 360) + 360) % 360;
    arc.setAttribute('d', buildElongationArc(curSun, curMoon, 44));
    if (rawT < 1) {
      orbitArcAnimId = requestAnimationFrame(frame);
    } else {
      orbitArcAnimId = null;
    }
  };
  orbitArcAnimId = requestAnimationFrame(frame);
}

function syncOrbitEpochClassification(bsYear) {
  const svg = $('orbit-svg');
  const tag = $('orbit-epoch-tag');
  if (!svg || !tag) return;
  const isNe = state.lang === 'ne';
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const curYear = state.todayNpt.bs.year;
  const mode = bsYear < curYear ? 'is-historical' : bsYear >= 2084 ? 'is-forecast' : 'is-present';
  for (const cls of ['is-historical', 'is-present', 'is-forecast']) {
    svg.classList.toggle(cls, cls === mode);
    tag.classList.toggle(cls, cls === mode);
  }
  if (mode === 'is-historical') {
    tag.textContent = isNe ? `ऐतिहासिक · वि.सं. ${locDigits(bsYear)}` : `HISTORICAL · BS ${bsYear}`;
  } else if (mode === 'is-forecast') {
    tag.textContent = isNe ? `प्रक्षेपित २०८४+ · वि.सं. ${locDigits(bsYear)}` : `FORECAST 2084+ · BS ${bsYear}`;
  } else {
    tag.textContent = isNe ? `वर्तमान · गणना (${state.profile})` : `LIVE EPOCH · COMPUTED`;
  }
}

function updateOrbit(sunLon, moonLon, rahuLon = 0, ketuLon = 180) {
  drawZodiacTicks();
  const prevLon = state.orbitLastLongitudes;
  const sDeg = nextOrbitAngle('sun', sunLon);
  const mDeg = nextOrbitAngle('moon', moonLon);
  const rDeg = nextOrbitAngle('rahu', rahuLon);
  const kDeg = nextOrbitAngle('ketu', ketuLon);

  const sunArm = $('sun-arm');
  const moonArm = $('moon-arm');
  const rahuArm = $('rahu-arm');
  const ketuArm = $('ketu-arm');
  if (sunArm) sunArm.style.transform = `rotate(${sDeg.toFixed(2)}deg)`;
  if (moonArm) moonArm.style.transform = `rotate(${mDeg.toFixed(2)}deg)`;
  if (rahuArm) rahuArm.style.transform = `rotate(${rDeg.toFixed(2)}deg)`;
  if (ketuArm) ketuArm.style.transform = `rotate(${kDeg.toFixed(2)}deg)`;

  const dur = state.orbitSpeed >= 4 ? 140 : state.orbitSpeed >= 2 ? 320 : 620;
  animateElongationArc(
    prevLon ? prevLon.sun : null,
    prevLon ? prevLon.moon : null,
    sunLon,
    moonLon,
    dur
  );

  if (prevLon) {
    triggerMotionTrail($('sun-motion-trail'), prevLon.sun, sunLon, 82);
    triggerMotionTrail($('moon-motion-trail'), prevLon.moon, moonLon, 56);
    if (orbitTrailFadeId) clearTimeout(orbitTrailFadeId);
    orbitTrailFadeId = setTimeout(() => {
      ['sun-motion-trail', 'moon-motion-trail'].forEach((id) => {
        const el = $(id);
        if (el) {
          el.classList.remove('is-sweeping');
          el.setAttribute('opacity', '0');
        }
      });
    }, Math.max(450, dur + 120));
  }
  state.orbitLastLongitudes = { sun: sunLon, moon: moonLon };

  const elong = (((moonLon - sunLon) % 360) + 360) % 360;
  $('orbit-sun').textContent = `Sun ${sunLon.toFixed(2)}°`;
  $('orbit-moon').textContent = `Moon ${moonLon.toFixed(2)}°`;
  const elongEl = $('orbit-elong');
  if (elongEl) elongEl.textContent = `Δ ${elong.toFixed(1)}°`;
}

function formatUtcOffsetLabel(hours) {
  const sign = hours >= 0 ? '+' : '-';
  const abs = Math.abs(hours);
  const hh = Math.floor(abs);
  const mm = Math.round((abs - hh) * 60);
  return `UTC${sign}${pad(hh)}:${pad(mm)}`;
}

function sanitizeCustomCities(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const item of list.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : '';
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 80) : '';
    const lat = Number(item.latDeg);
    const lon = Number(item.lonDeg);
    const tz = Number(item.tzOffsetHours);
    if (!id || !name || seen.has(id)) continue;
    if (!Number.isFinite(lat) || lat < -85 || lat > 85) continue;
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) continue;
    if (!Number.isFinite(tz) || tz < -12 || tz > 14) continue;
    seen.add(id);
    out.push({
      ...item,
      id,
      name,
      country: typeof item.country === 'string' ? item.country.trim().slice(0, 60) : 'Custom',
      latDeg: lat,
      lonDeg: lon,
      tzOffsetHours: tz,
      elevationM: Number.isFinite(Number(item.elevationM))
        ? Math.min(8850, Math.max(0, Number(item.elevationM)))
        : 100,
    });
  }
  return out;
}

function loadCustomCities() {
  const raw = safeStorageGet(CUSTOM_CITIES_STORAGE_KEY);
  if (!raw) return [];
  try {
    return sanitizeCustomCities(JSON.parse(raw));
  } catch {
    return [];
  }
}

function saveCustomCities(list) {
  return safeStorageSet(CUSTOM_CITIES_STORAGE_KEY, JSON.stringify(list));
}

function getActiveCity() {
  return getGlobalCityById(state.selectedCityId, loadCustomCities());
}

function populateCitySelectors(filterQuery = state.cityFilterQuery) {
  const custom = loadCustomCities();
  const regions = ['Nepal', 'South Asia', 'Middle East', 'East & SE Asia', 'Europe', 'Africa', 'Oceania', 'Americas'];
  const allTargets = [
    { el: $('global-city-select'), filtered: Boolean(filterQuery.trim()) },
    { el: $('sky-observer-select'), filtered: false },
    { el: $('cina-city-select'), filtered: false },
  ].filter((t) => Boolean(t.el));

  for (const { el: sel, filtered } of allTargets) {
    sel.innerHTML = '';
    const pool = filtered ? searchGlobalCities(filterQuery, custom) : [...custom, ...GLOBAL_CITIES];

    if (custom.length > 0 && !filtered) {
      const cGrp = document.createElement('optgroup');
      cGrp.label = 'Custom Pins (Device)';
      for (const c of custom) {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = `${c.name} (${c.country}) ★`;
        cGrp.appendChild(opt);
      }
      sel.appendChild(cGrp);
    }

    if (filtered) {
      if (pool.length === 0) {
        const opt = document.createElement('option');
        opt.value = state.selectedCityId;
        opt.textContent = `No match for "${filterQuery}"`;
        sel.appendChild(opt);
      } else {
        for (const c of pool.slice(0, 80)) {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = c.region === 'Nepal' ? `${c.name}${c.isCustom ? ' ★' : ''}` : `${c.name} (${c.country})${c.isCustom ? ' ★' : ''}`;
          sel.appendChild(opt);
        }
      }
    } else {
      for (const reg of regions) {
        const cities = GLOBAL_CITIES.filter((c) => c.region === reg);
        if (cities.length === 0) continue;
        const grp = document.createElement('optgroup');
        grp.label = reg === 'Nepal' ? 'Nepal (All 77 Districts + Mountain)' : reg;
        for (const c of cities) {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.textContent = c.region === 'Nepal' ? c.name : `${c.name} (${c.country})`;
          grp.appendChild(opt);
        }
        sel.appendChild(grp);
      }
    }
    if (Array.from(sel.options).some((o) => o.value === state.selectedCityId)) {
      sel.value = state.selectedCityId;
    }
  }
}

function syncSelectedCity(cityId, rerender = true) {
  const custom = loadCustomCities();
  const city = getGlobalCityById(cityId, custom);
  state.selectedCityId = city.id;
  state.skyObserverId = city.id;
  safeStorageSet(CITY_STORAGE_KEY, city.id);

  [$('global-city-select'), $('sky-observer-select'), $('cina-city-select')].forEach((sel) => {
    if (sel && Array.from(sel.options).some((o) => o.value === city.id)) {
      sel.value = city.id;
    }
  });

  const latLabel = `${Math.abs(city.latDeg).toFixed(2)}°${city.latDeg >= 0 ? 'N' : 'S'}`;
  const lonLabel = `${Math.abs(city.lonDeg).toFixed(2)}°${city.lonDeg >= 0 ? 'E' : 'W'}`;
  if ($('ribbon-coords')) $('ribbon-coords').textContent = `${latLabel}, ${lonLabel}`;
  const off = resolveCityUtcOffsetHours(city, state.todayNpt.ad);
  const utcLabel = formatUtcOffsetLabel(off);
  if ($('ribbon-tz')) {
    $('ribbon-tz').textContent = city.tzLabel === utcLabel ? utcLabel : `${city.tzLabel} ${utcLabel}`;
  }

  if (rerender) renderCurrentView();
  if (typeof updateEclipseCountdownWidget === 'function') updateEclipseCountdownWidget();
}

function addDaysToAd(ad, deltaDays) {
  if (!deltaDays) return ad;
  const d = new Date(Date.UTC(ad.year, ad.month - 1, ad.day + deltaDays));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function syncOrbitTimelapseUi() {
  const s = UI_STRINGS[state.lang];
  const isNe = state.lang === 'ne';
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const stage = $('orbit-stage');
  if (stage) stage.setAttribute('data-orbit-speed', String(state.orbitSpeed));

  document.querySelectorAll('[data-orbit-speed]').forEach((btn) => {
    const active = Number(btn.dataset.orbitSpeed) === state.orbitSpeed;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const playBtn = $('orbit-play-btn');
  const playLabel = $('orbit-play-label');
  if (playBtn) {
    playBtn.classList.toggle('is-active', state.orbitPlaying);
    playBtn.setAttribute('aria-pressed', state.orbitPlaying ? 'true' : 'false');
  }
  if (playLabel) playLabel.textContent = state.orbitPlaying ? s.orbitPause : s.orbitPlay;
  if (playBtn && playBtn.firstChild && playBtn.firstChild.nodeType === 3) {
    playBtn.firstChild.textContent = state.orbitPlaying ? '❚❚ ' : '▶ ';
  }

  const badge = $('orbit-date-badge');
  if (badge) {
    if (state.orbitDateOffsetDays === 0) {
      badge.classList.remove('is-visible');
      badge.textContent = '';
    } else {
      const sign = state.orbitDateOffsetDays > 0 ? '+' : '';
      const p = state.lastTodayPanchang;
      const tithiTxt = p ? (isNe ? p.tithi.value.nameNe : p.tithi.value.name) : '';
      badge.classList.add('is-visible');
      badge.textContent = `${s.orbitPreviewTag} · ${sign}${locDigits(state.orbitDateOffsetDays)}d${tithiTxt ? ` · ${tithiTxt}` : ''}`;
    }
  }
}

function stepOrbitDate(deltaDays) {
  state.orbitDateOffsetDays = Math.max(-22000, Math.min(22000, state.orbitDateOffsetDays + deltaDays));
  renderToday();
}

function jumpOrbitToBs(targetBsYear, targetBsMonth = 1, targetBsDay = 1) {
  stopOrbitPlayback();
  const targetAd = bsToAd({ year: targetBsYear, month: targetBsMonth, day: targetBsDay }, state.profile);
  const tUtc = Date.UTC(targetAd.year, targetAd.month - 1, targetAd.day);
  const bUtc = Date.UTC(state.todayNpt.ad.year, state.todayNpt.ad.month - 1, state.todayNpt.ad.day);
  const diffDays = Math.round((tUtc - bUtc) / 86_400_000);
  state.orbitDateOffsetDays = Math.max(-22000, Math.min(22000, diffDays));
  renderToday();
}

function stopOrbitPlayback() {
  if (state.orbitTimer) {
    clearInterval(state.orbitTimer);
    state.orbitTimer = null;
  }
  state.orbitPlaying = false;
  syncOrbitTimelapseUi();
}

function getOrbitIntervalMs(speed) {
  if (speed <= 0.5) return 1650;
  if (speed <= 1) return 900;
  if (speed <= 2) return 420;
  return 190;
}

function startOrbitPlayback() {
  if (state.orbitTimer) clearInterval(state.orbitTimer);
  state.orbitPlaying = true;
  syncOrbitTimelapseUi();
  state.orbitTimer = setInterval(() => {
    if (state.view !== 'today') {
      stopOrbitPlayback();
      return;
    }
    stepOrbitDate(1);
  }, getOrbitIntervalMs(state.orbitSpeed));
}

function toggleOrbitPlayback() {
  if (state.orbitPlaying) stopOrbitPlayback();
  else startOrbitPlayback();
}

function renderToday() {
  const city = getActiveCity();
  const activeAd = addDaysToAd(state.todayNpt.ad, state.orbitDateOffsetDays);
  const p = getDayPanchang(activeAd, state.profile, city);
  state.inspectedAd = activeAd;
  state.lastTodayPanchang = p;

  const offHours = resolveCityUtcOffsetHours(city, p.ad);
  const localSun = computeSunriseSunsetUtc(p.ad, city.latDeg, city.lonDeg, { elevationM: city.elevationM || 0 });
  const localRise = formatObserverTime(localSun.sunriseJdUtc, offHours);
  const localSet = formatObserverTime(localSun.sunsetJdUtc, offHours);

  const isNe = state.lang === 'ne';
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));

  const isLiveToday = state.orbitDateOffsetDays === 0;
  const baseKicker = city.id === 'kathmandu' ? UI_STRINGS[state.lang].todayKicker : `${isNe ? 'आज' : 'Today'} · ${city.name} (${city.country})`;
  $('today-kicker').textContent = isLiveToday ? baseKicker : `${UI_STRINGS[state.lang].orbitPreviewTag} · ${city.name} (${city.country})`;
  $('today-bs').textContent = isNe ? `${toDevanagariDigits(p.bs.year)} ${BS_MONTH_NAMES_NE[p.bs.month - 1]} ${toDevanagariDigits(p.bs.day)}` : fmtBsLong(p.bs);
  $('today-bs-ne').textContent = isNe ? fmtBsLong(p.bs) : fmtBsNe(p.bs);
  $('today-weekday').textContent = isNe ? `${p.vara.nameNe} · ${p.vara.name}` : `${p.vara.name} · ${p.vara.nameNe}`;
  $('today-ad').textContent = `${locDigits(fmtDate(p.ad))} AD`;
  $('today-status').textContent = isNe
    ? `${p.tithi.status === 'projected' ? 'प्रक्षेपित' : 'गणना'} · ${p.profile}`
    : `${p.tithi.status === 'projected' ? 'Projected' : 'Computed'} · ${p.profile}`;
  $('today-sunrise').textContent = locDigits(localRise);
  $('today-sunset').textContent = locDigits(localSet);
  if ($('today-rise-unit')) $('today-rise-unit').textContent = city.tzLabel;
  if ($('today-set-unit')) $('today-set-unit').textContent = city.tzLabel;
  $('today-lunar-month').textContent = isNe ? (p.lunarMonth.value.nameNe || p.lunarMonth.value.name) : p.lunarMonth.value.name;

  updateOrbit(p.sunLongitude, p.moonLongitude, p.rahuLongitude, p.ketuLongitude);
  syncOrbitEpochClassification(p.bs.year);
  syncOrbitTimelapseUi();
  if (state.pinnedOrbitKey) {
    const anchor = $(`${state.pinnedOrbitKey}-hit`) || $(`orbit-${state.pinnedOrbitKey}`);
    showOrbitTooltip(state.pinnedOrbitKey, anchor, false);
  }

  const tFlags = [];
  if (p.tithi.value.isVriddhi) tFlags.push(isNe ? 'वृद्धि' : 'Vriddhi');
  if (p.tithi.value.kshayaTithiIndices.length > 0) tFlags.push(isNe ? 'क्षय' : 'Kshaya');
  const tFlagStr = tFlags.length > 0 ? ` · ${tFlags.join(', ')}` : '';
  const uiS = UI_STRINGS[state.lang];

  const limbs = [
    {
      label: uiS.limbTithi,
      name: isNe ? `${p.tithi.value.pakshaNe} ${p.tithi.value.nameNe}` : `${p.tithi.value.paksha} ${p.tithi.value.name}`,
      ne: isNe ? `${p.tithi.value.paksha} ${p.tithi.value.name}${tFlagStr}` : `${p.tithi.value.pakshaNe} ${p.tithi.value.nameNe}${tFlagStr}`,
      end: isNe ? `समाप्ति ${locDigits(p.tithi.value.endsAt)} NPT (${locDigits(fmtGp(p.tithi.value.endsAtGhadiPala))})` : `Ends ${p.tithi.value.endsAt} NPT (${fmtGp(p.tithi.value.endsAtGhadiPala)})`,
    },
    {
      label: uiS.limbNakshatra,
      name: isNe ? `${p.nakshatra.value.nameNe} · पाद ${locDigits(p.nakshatra.value.pada)}` : `${p.nakshatra.value.name} · P${p.nakshatra.value.pada}`,
      ne: isNe ? p.nakshatra.value.name : p.nakshatra.value.nameNe,
      end: isNe ? `समाप्ति ${locDigits(p.nakshatra.value.endsAt)} NPT (${locDigits(fmtGp(p.nakshatra.value.endsAtGhadiPala))})` : `Ends ${p.nakshatra.value.endsAt} NPT (${fmtGp(p.nakshatra.value.endsAtGhadiPala)})`,
    },
    {
      label: uiS.limbYoga,
      name: isNe ? p.yoga.value.nameNe : p.yoga.value.name,
      ne: isNe ? p.yoga.value.name : p.yoga.value.nameNe,
      end: isNe ? `समाप्ति ${locDigits(p.yoga.value.endsAt)} NPT (${locDigits(fmtGp(p.yoga.value.endsAtGhadiPala))})` : `Ends ${p.yoga.value.endsAt} NPT (${fmtGp(p.yoga.value.endsAtGhadiPala)})`,
    },
    {
      label: uiS.limbKarana,
      name: isNe ? p.karana.value.nameNe : p.karana.value.name,
      ne: isNe ? p.karana.value.name : p.karana.value.nameNe,
      end: isNe ? `समाप्ति ${locDigits(p.karana.value.endsAt)} NPT (${locDigits(fmtGp(p.karana.value.endsAtGhadiPala))})` : `Ends ${p.karana.value.endsAt} NPT (${fmtGp(p.karana.value.endsAtGhadiPala)})`,
    },
    {
      label: uiS.limbVara,
      name: isNe ? p.vara.nameNe : p.vara.name,
      ne: isNe ? p.vara.name : p.vara.nameNe,
      end: `${p.ayana} · ${p.ritu.name}`,
    },
  ];

  const container = $('today-limbs');
  container.innerHTML = '';
  for (const limb of limbs) {
    const cell = document.createElement('div');
    cell.className = 'limb-cell';
    const labelEl = document.createElement('div');
    labelEl.className = 'metric-label';
    labelEl.textContent = limb.label;
    const nameEl = document.createElement('div');
    nameEl.className = 'limb-name';
    nameEl.textContent = limb.name;
    const neEl = document.createElement('div');
    neEl.className = 'limb-ne';
    neEl.textContent = limb.ne;
    const endEl = document.createElement('div');
    endEl.className = 'limb-end';
    endEl.textContent = limb.end;
    cell.append(labelEl, nameEl, neEl, endEl);
    container.appendChild(cell);
  }

  const ns = p.nepalSambat.value;
  const nsText = isNe
    ? `ने.सं. ${locDigits(ns.year)} ${ns.monthNameNe || ns.monthName}${ns.isAdhik ? ' (अधिक)' : ''} ${ns.pakshaNe || ns.paksha} ${locDigits(ns.tithiDay)}`
    : `NS ${ns.year} ${ns.monthName}${ns.isAdhik ? ' (Adhik)' : ''} ${ns.paksha} ${ns.tithiDay}`;
  const muhurtaSummary = isNe
    ? `अभिजित ${locDigits(p.muhurta.abhijitMuhurta.startNpt)}–${locDigits(p.muhurta.abhijitMuhurta.endNpt)} · राहुकाल ${locDigits(p.muhurta.rahuKaal.startNpt)}–${locDigits(p.muhurta.rahuKaal.endNpt)}`
    : `Abhijit ${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt} · Rahu Kaal ${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}`;
  $('today-profile-note').textContent = `${nsText} · ${isNe ? `${p.sunRashi.nameNe} / ${p.moonRashi.nameNe}` : `${p.sunRashi.name} / ${p.moonRashi.name}`} · ${muhurtaSummary}${p.profileNote ? ` · ${p.profileNote}` : ''}`;

  const saaitStripText = $('today-saait-text');
  if (saaitStripText) {
    const centerLabel = $('orbit-center-label');
    if (centerLabel) {
      const code = city.id === 'kathmandu' ? 'KTM' : city.name.slice(0, 3).toUpperCase();
      centerLabel.textContent = code;
    }
    try {
      const todayKey = fmtDate(p.ad);
      const allSaaits = resolveAllMajorSaaitsForCity(p.bs.year, city, state.profile);
      const upcoming = allSaaits.find((s) => fmtDate(s.localAd) >= todayKey) ||
        resolveAllMajorSaaitsForCity(p.bs.year + 1, city, state.profile)[0];
      if (upcoming) {
        const shiftText =
          upcoming.dateShiftVsNepalDays === 0
            ? (isNe ? 'नेपालकै दिन' : 'Same day as Nepal')
            : isNe
              ? `नेपालभन्दा ${locDigits(upcoming.dateShiftVsNepalDays > 0 ? `+${upcoming.dateShiftVsNepalDays}` : upcoming.dateShiftVsNepalDays)} दिन`
              : `${upcoming.dateShiftVsNepalDays > 0 ? '+' : ''}${upcoming.dateShiftVsNepalDays}d vs Nepal`;
        saaitStripText.textContent = isNe
          ? `आगामी साइत (${city.name}): ${upcoming.festivalNameNe} · ${locDigits(fmtDate(upcoming.localAd))} (${shiftText}) · मुख्य ${locDigits(upcoming.peakTimeLocal)} ${upcoming.tzLabel}`
          : `Next Saait (${city.name}): ${upcoming.festivalName} · ${fmtDate(upcoming.localAd)} (${shiftText}) · Peak ${upcoming.peakTimeLocal} ${upcoming.tzLabel}`;
      }
      updateSaaitChimeStatus(allSaaits);
    } catch {
      saaitStripText.textContent = `Global Saait engine ready for ${city.name}.`;
    }
  }

  renderDailyHoroscope(p, city);

  const progressBox = $('today-progress-gauge');
  if (progressBox) {
    const nowJd = state.orbitDateOffsetDays === 0 ? Date.now() / 86400000 + 2440587.5 : p.sunriseJdUtc;
    const prevAd = addDaysToAd(p.ad, -1);
    const prevP = getDayPanchang(prevAd, state.profile, city);
    const buildProgressCard = (title, endJd, prevEndJd, typicalSpanDays, isNeLabel) => {
      const startJd = prevEndJd < p.sunriseJdUtc ? prevEndJd : endJd - typicalSpanDays;
      const totalSpan = Math.max(0.25, endJd - startJd);
      const frac = Math.max(0.02, Math.min(1, (nowJd - startJd) / totalSpan));
      const pct = Math.round(frac * 100);
      const remMin = Math.max(0, Math.round((endJd - nowJd) * 1440));
      const remTxt = remMin > 0
        ? `${Math.floor(remMin / 60)}h ${String(remMin % 60).padStart(2, '0')}m left`
        : (isNeLabel ? 'संक्रमण नजिक' : 'Transitioned');
      const card = document.createElement('div');
      card.className = 'progress-card';
      const head = document.createElement('div');
      head.className = 'progress-head';
      const lbl = document.createElement('span');
      lbl.textContent = title;
      const right = document.createElement('span');
      right.className = 'mono';
      right.style.color = 'var(--accent)';
      right.textContent = `${locDigits(pct)}% · ${remTxt}`;
      head.append(lbl, right);
      const track = document.createElement('div');
      track.className = 'progress-track';
      const fill = document.createElement('div');
      fill.className = 'progress-fill';
      fill.style.width = `${pct}%`;
      track.appendChild(fill);
      card.append(head, track);
      return card;
    };
    const prevTithiEnd = prevP.tithi.value.index === p.tithi.value.index ? p.tithi.value.endJdUtc - 0.984 : prevP.tithi.value.endJdUtc;
    const prevNakEnd = prevP.nakshatra.value.index === p.nakshatra.value.index ? p.nakshatra.value.endJdUtc - 1.01 : prevP.nakshatra.value.endJdUtc;
    progressBox.replaceChildren(
      buildProgressCard(`${uiS.limbTithi}: ${p.tithi.value.name}`, p.tithi.value.endJdUtc, prevTithiEnd, 0.984, isNe),
      buildProgressCard(`${uiS.limbNakshatra}: ${p.nakshatra.value.name}`, p.nakshatra.value.endJdUtc, prevNakEnd, 1.01, isNe)
    );
  }

  const civicStrip = $('today-civic-strip');
  const civicText = $('today-civic-text');
  if (civicStrip && civicText) {
    const todayAdStr = fmtDate(p.ad);
    const raj = getRajpatraHolidays(p.bs.year).filter((h) => h.ad && fmtDate(h.ad) === todayAdStr);
    const customToday = resolveCustomEventsForAdDate(loadCustomEventsStorage(), p.ad, state.profile, city);
    const customSuffix = customToday.length > 0 ? ` · Custom: ${customToday.map((c) => c.title).join(', ')}` : '';
    if (raj.length > 0) {
      civicStrip.style.borderLeft = '3px solid var(--err)';
      civicText.textContent = `Rajpatra public holiday (${raj[0].category} · ${raj[0].tier}): ${raj[0].name} (${raj[0].nameNe})${customSuffix}`;
    } else if (customToday.length > 0) {
      civicStrip.style.borderLeft = '3px solid var(--ok)';
      civicText.textContent = `Today's custom days (${customToday.length}): ${customToday.map((c) => `${c.title} (${c.ruleSummary})`).join(' · ')}`;
    } else {
      civicStrip.style.borderLeft = '1px solid var(--border)';
      civicText.textContent = `No fixed-date Rajpatra holiday archived for ${todayAdStr} (BS ${p.bs.year}; lunar festival blocks tracked separately).`;
    }
  }
}

// ---------- Offline Web Audio Bell Presets & Browser Notification Engine ----------
let sharedAudioCtx = null;

function getAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playSaaitChime(presetId = state.chimePreset) {
  const ctx = getAudioContext();
  if (!ctx) return false;
  const now = ctx.currentTime;

  if (presetId === 'temple-bell') {
    // Crisp bronze Nepali ghanta harmonics
    const bellPartials = [
      { freq: 587.33, gain: 0.055, decay: 2.8, delay: 0 },
      { freq: 1174.66, gain: 0.032, decay: 2.1, delay: 0 },
      { freq: 1760.0, gain: 0.018, decay: 1.5, delay: 0 },
      { freq: 2489.0, gain: 0.01, decay: 1.0, delay: 0 },
    ];
    for (const pt of bellPartials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pt.freq, now + pt.delay);
      g.gain.setValueAtTime(0.0001, now + pt.delay);
      g.gain.linearRampToValueAtTime(pt.gain, now + pt.delay + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + pt.delay + pt.decay);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + pt.delay);
      osc.stop(now + pt.delay + pt.decay + 0.05);
    }
    return true;
  }

  if (presetId === 'shankha-pad') {
    // Warm soft conch-inspired harmonic fifth pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, now);
    filter.connect(ctx.destination);
    const notes = [
      { freq: 261.63, gain: 0.042 },
      { freq: 392.0, gain: 0.028 },
      { freq: 523.25, gain: 0.014 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(n.gain, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 3.3);
    }
    return true;
  }

  if (presetId === 'gentle-chime') {
    // Two-note tranquil wind chime cue
    const cues = [
      { freq: 659.25, delay: 0, gain: 0.048, decay: 1.5 },
      { freq: 880.0, delay: 0.24, gain: 0.042, decay: 1.9 },
    ];
    for (const c of cues) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.freq, now + c.delay);
      g.gain.setValueAtTime(0.0001, now + c.delay);
      g.gain.exponentialRampToValueAtTime(c.gain, now + c.delay + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + c.delay + c.decay);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + c.delay);
      osc.stop(now + c.delay + c.decay + 0.05);
    }
    return true;
  }

  // Default: Himalayan singing bowl chord
  const partials = [
    { freq: 396, gain: 0.045, decay: 2.6 },
    { freq: 528, gain: 0.06, decay: 3.1 },
    { freq: 792, gain: 0.022, decay: 2.1 },
  ];
  for (const pt of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pt.freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(pt.gain, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + pt.decay);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + pt.decay + 0.05);
  }
  return true;
}

function getBrowserNotifPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

async function sendBrowserNotification(title, body, tag = 'nmiti-saait', allowDirect = false) {
  const allowed = allowDirect || state.chimeBrowserNotif;
  if (!allowed || getBrowserNotifPermission() !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.ready) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => window.setTimeout(() => resolve(null), 400)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag,
        });
        return true;
      }
    }
    const n = new window.Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag,
    });
    window.setTimeout(() => n.close(), 9000);
    return true;
  } catch {
    return false;
  }
}

function loadChimePrefs() {
  const raw = safeStorageGet(CHIME_STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed.enabled === 'boolean') state.chimeEnabled = parsed.enabled;
    if (Number.isFinite(parsed.leadMin)) state.chimeLeadMin = parsed.leadMin;
    if (typeof parsed.preset === 'string' && CHIME_BELL_PRESETS.some((p) => p.id === parsed.preset)) {
      state.chimePreset = parsed.preset;
    }
    if (typeof parsed.browserNotif === 'boolean') state.chimeBrowserNotif = parsed.browserNotif;
  } catch {
    // Ignore malformed prefs
  }
}

function saveChimePrefs() {
  safeStorageSet(
    CHIME_STORAGE_KEY,
    JSON.stringify({
      enabled: state.chimeEnabled,
      leadMin: state.chimeLeadMin,
      preset: state.chimePreset,
      browserNotif: state.chimeBrowserNotif,
    })
  );
}

function populateBellPresetSelect() {
  const sel = $('saait-chime-preset');
  if (!sel) return;
  const isNe = state.lang === 'ne';
  sel.innerHTML = '';
  for (const preset of CHIME_BELL_PRESETS) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = isNe ? preset.labelNe : preset.label;
    opt.title = isNe ? preset.descriptionNe : preset.description;
    sel.appendChild(opt);
  }
  sel.value = state.chimePreset;
}

function syncChimeControlsUi() {
  const s = UI_STRINGS[state.lang];
  populateBellPresetSelect();
  const toggleBtn = $('saait-chime-toggle-btn');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', String(state.chimeEnabled));
    toggleBtn.textContent = state.chimeEnabled ? s.chimeOn : s.chimeOff;
  }
  const notifBtn = $('saait-notif-toggle-btn');
  if (notifBtn) {
    const perm = getBrowserNotifPermission();
    notifBtn.disabled = perm === 'denied';
    const active = state.chimeBrowserNotif && (perm === 'granted' || perm === 'unsupported');
    notifBtn.setAttribute('aria-pressed', String(state.chimeBrowserNotif && perm === 'granted'));
    if (perm === 'denied') {
      notifBtn.textContent = s.notifBlocked;
    } else if (active && perm === 'granted') {
      notifBtn.textContent = s.notifOn;
    } else {
      notifBtn.textContent = s.notifOff;
    }
  }
  const leadSel = $('saait-chime-lead');
  if (leadSel) {
    leadSel.value = String(state.chimeLeadMin);
    const isNe = state.lang === 'ne';
    const leadLabels = isNe
      ? ['मुख्य समय (० मि.)', '१५ मि. अघि', '३० मि. अघि', '६० मि. अघि']
      : ['At peak (0m)', '15m before', '30m before', '60m before'];
    Array.from(leadSel.options).forEach((opt, idx) => {
      if (leadLabels[idx]) opt.textContent = leadLabels[idx];
    });
  }
}

function updateSaaitChimeStatus(cachedSaaits = null) {
  const statusEl = $('saait-chime-status');
  const stripEl = $('today-saait-strip');
  if (!statusEl) return;
  const isNe = state.lang === 'ne';
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const city = getActiveCity();
  const bsYear = state.todayNpt.bs.year;
  const list =
    cachedSaaits ||
    [
      ...resolveAllMajorSaaitsForCity(bsYear, city, state.profile),
      ...resolveAllMajorSaaitsForCity(bsYear + 1, city, state.profile),
    ];
  const ev = evaluateSaaitChimeAlert(list, Date.now(), state.chimeLeadMin, state.firedChimeKeys);
  if (!ev) {
    statusEl.textContent = isNe ? 'आगामी साइत उपलब्ध छैन।' : 'No upcoming Saait windows found.';
    return;
  }
  const presetMeta = CHIME_BELL_PRESETS.find((p) => p.id === state.chimePreset) || CHIME_BELL_PRESETS[0];
  const activeWindow = ev.status === 'peak-now' || ev.status === 'window-open';
  const displayLabel = isNe ? locDigits(ev.labelNe) : ev.label;
  if (stripEl) stripEl.classList.toggle('is-chime-active', activeWindow && state.chimeEnabled);
  statusEl.textContent = state.chimeEnabled
    ? isNe
      ? `घण्टी चालु (${presetMeta.labelNe}, ${locDigits(state.chimeLeadMin)} मि.) · ${displayLabel}`
      : `Chime active (${presetMeta.label}, ${state.chimeLeadMin}m lead) · ${displayLabel}`
    : isNe
      ? `घण्टी बन्द · ${displayLabel}`
      : `Chime alerts off · ${displayLabel}`;

  if (state.chimeEnabled && ev.shouldChime) {
    state.firedChimeKeys.add(ev.alertKey);
    playSaaitChime(state.chimePreset);
    showToast(isNe ? `साइत सूचना: ${displayLabel}` : `Saait alert: ${displayLabel}`);
    sendBrowserNotification(
      isNe ? `एनमिति साइत · ${ev.saait.festivalNameNe}` : `nMiti Saait · ${ev.saait.festivalName}`,
      displayLabel,
      ev.alertKey
    );
  }
}

let chimeIntervalId = null;
function initSaaitChimeAlerts() {
  loadChimePrefs();
  syncChimeControlsUi();
  const toggleBtn = $('saait-chime-toggle-btn');
  const leadSel = $('saait-chime-lead');
  const presetSel = $('saait-chime-preset');
  const notifBtn = $('saait-notif-toggle-btn');
  const testBtn = $('saait-chime-test-btn');

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      state.chimeEnabled = !state.chimeEnabled;
      saveChimePrefs();
      syncChimeControlsUi();
      const isNe = state.lang === 'ne';
      if (state.chimeEnabled) {
        getAudioContext();
        playSaaitChime(state.chimePreset);
        showToast(
          isNe
            ? `साइत घण्टी चालु गरियो (${toDevanagariDigits(state.chimeLeadMin)} मिनेट अघि)`
            : `Saait chime alerts enabled (${state.chimeLeadMin}m before peak)`
        );
      } else {
        showToast(isNe ? 'साइत घण्टी बन्द गरियो' : 'Saait chime alerts turned off');
      }
      updateSaaitChimeStatus();
    });
  }

  if (presetSel) {
    presetSel.addEventListener('change', (e) => {
      state.chimePreset = e.target.value;
      saveChimePrefs();
      const meta = CHIME_BELL_PRESETS.find((p) => p.id === state.chimePreset) || CHIME_BELL_PRESETS[0];
      playSaaitChime(state.chimePreset);
      showToast(state.lang === 'ne' ? `ध्वनि छानियो: ${meta.labelNe}` : `Bell preset: ${meta.label}`);
      updateSaaitChimeStatus();
    });
  }

  if (notifBtn) {
    notifBtn.addEventListener('click', async () => {
      const isNe = state.lang === 'ne';
      const perm = getBrowserNotifPermission();
      if (perm === 'unsupported') {
        state.chimeBrowserNotif = !state.chimeBrowserNotif;
        saveChimePrefs();
        syncChimeControlsUi();
        showToast(isNe ? 'यो ब्राउजरमा डेस्कटप सूचना समर्थित छैन' : 'Browser notifications unavailable; in-app chimes remain active');
        return;
      }
      if (perm === 'denied') {
        showToast(isNe ? 'ब्राउजर सेटिङमा सूचना अनुमति बन्द छ' : 'Notifications blocked in browser settings');
        return;
      }
      if (state.chimeBrowserNotif && perm === 'granted') {
        state.chimeBrowserNotif = false;
        saveChimePrefs();
        syncChimeControlsUi();
        showToast(isNe ? 'ब्राउजर सूचना बन्द गरियो' : 'Browser Saait alerts turned off');
        return;
      }
      try {
        const result = perm === 'granted' ? 'granted' : await window.Notification.requestPermission();
        if (result === 'granted') {
          state.chimeBrowserNotif = true;
          saveChimePrefs();
          syncChimeControlsUi();
          showToast(isNe ? 'ब्राउजर साइत सूचना चालु भयो' : 'Browser Saait alerts enabled');
          sendBrowserNotification(
            isNe ? 'एनमिति साइत सूचना चालु' : 'nMiti Saait Alerts Active',
            isNe
              ? 'शुभ साइत समयमा तपाईंले यहाँ सूचना पाउनुहुनेछ।'
              : 'You will receive desktop/mobile alerts when peak Saait windows arrive.',
            'nmiti-saait-welcome'
          );
        } else {
          state.chimeBrowserNotif = false;
          saveChimePrefs();
          syncChimeControlsUi();
          showToast(isNe ? 'ब्राउजर सूचना अनुमति दिइएन' : 'Notification permission not granted');
        }
      } catch {
        showToast(isNe ? 'सूचना अनुरोध असफल भयो' : 'Could not request notification permission');
      }
    });
  }

  if (leadSel) {
    leadSel.addEventListener('change', (e) => {
      state.chimeLeadMin = Number.parseInt(e.target.value, 10) || 0;
      saveChimePrefs();
      updateSaaitChimeStatus();
    });
  }

  if (testBtn) {
    testBtn.addEventListener('click', () => {
      const meta = CHIME_BELL_PRESETS.find((p) => p.id === state.chimePreset) || CHIME_BELL_PRESETS[0];
      const ok = playSaaitChime(state.chimePreset);
      const isNe = state.lang === 'ne';
      if (state.chimeBrowserNotif && getBrowserNotifPermission() === 'granted') {
        sendBrowserNotification(
          isNe ? `परीक्षण सूचना · ${meta.labelNe}` : `Test Alert · ${meta.label}`,
          isNe ? 'शुभ साइत घण्टी र सूचना सही काम गरिरहेका छन्।' : 'Saait bell audio and browser alert are working offline.',
          'nmiti-saait-test'
        );
      }
      showToast(
        ok
          ? (isNe ? `${meta.labelNe} ध्वनि परीक्षण गरियो` : `Played ${meta.label} test chime`)
          : (isNe ? 'यस ब्राउजरमा अडियो उपलब्ध छैन' : 'Audio unavailable in this browser')
      );
    });
  }

  if (chimeIntervalId) window.clearInterval(chimeIntervalId);
  chimeIntervalId = window.setInterval(() => updateSaaitChimeStatus(), 30_000);
}

// ---------- Daily / Weekly / Monthly Personalized Horoscope & Interactive Timeline ----------
function populateHoroscopeProfileSelect(savedList = loadSavedCharts()) {
  const sel = $('horoscope-profile-select');
  if (!sel) return;
  const savedChoice = safeStorageGet(HOROSCOPE_CHOICE_KEY);
  if (savedChoice) state.horoscopeChoice = savedChoice;

  sel.innerHTML = '';
  if (savedList.length > 0) {
    const grpSaved = document.createElement('optgroup');
    grpSaved.label = state.lang === 'ne' ? 'सुरक्षित चिनाहरू' : 'Saved Cina Profiles';
    for (const c of savedList) {
      const rIdx = Math.floor((((Number(c.moonLonDeg) || 0) % 360) + 360) % 360 / 30) % 12;
      const opt = document.createElement('option');
      opt.value = `chart:${c.id}`;
      opt.textContent = state.lang === 'ne' ? `${c.label} (${RASHI_NAMES[rIdx].nameNe})` : `${c.label} (${RASHI_NAMES[rIdx].name})`;
      grpSaved.appendChild(opt);
    }
    sel.appendChild(grpSaved);
  }

  const grpRashi = document.createElement('optgroup');
  grpRashi.label = state.lang === 'ne' ? 'जन्म राशि छान्नुहोस्' : 'Quick Janma Rashi (Moon Sign)';
  RASHI_NAMES.forEach((r, idx) => {
    const opt = document.createElement('option');
    opt.value = `rashi-${idx}`;
    opt.textContent = state.lang === 'ne' ? `${r.nameNe} (${r.name})` : `${r.name} (${r.nameNe})`;
    grpRashi.appendChild(opt);
  });
  sel.appendChild(grpRashi);

  const allOpts = Array.from(sel.options).map((o) => o.value);
  if (savedList.length > 0 && !state.horoscopeChoice.startsWith('chart:') && !savedChoice) {
    state.horoscopeChoice = `chart:${savedList[0].id}`;
  }
  if (!allOpts.includes(state.horoscopeChoice)) {
    state.horoscopeChoice = allOpts[0] || 'rashi-0';
  }
  sel.value = state.horoscopeChoice;
}

function updateTimelineReadout(point, isNe) {
  const readout = $('horoscope-timeline-readout');
  if (!readout || !point) return;
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const toneTxt =
    point.isPeak
      ? (isNe ? 'उत्तम दिन' : 'Peak Day')
      : point.isCaution
        ? (isNe ? 'सावधानी' : 'Caution')
        : point.tone === 'auspicious'
          ? (isNe ? 'शुभ' : 'Auspicious')
          : point.tone === 'caution'
            ? (isNe ? 'सावधानी' : 'Caution')
            : (isNe ? 'सन्तुलित' : 'Balanced');
  const toneColor = point.isPeak || point.tone === 'auspicious' ? 'var(--ok)' : (point.isCaution || point.tone === 'caution') ? 'var(--warn)' : 'var(--accent)';
  readout.innerHTML = '';
  const items = isNe
    ? [
        ['मिति:', `${locDigits(point.bsDayLabel.replace(' BS', ''))} वि.सं. (${locDigits(point.adKey)})`],
        ['गोचर बल:', `${locDigits(point.score)}/१०० · ${toneTxt}`],
        ['चन्द्रमा:', `${point.moonRashiNe} (${locDigits(point.houseFromMoon)}औं भाव)`],
        ['तिथि:', point.tithiNameNe],
      ]
    : [
        ['Date:', `${point.bsDayLabel} (${point.adKey})`],
        ['Strength:', `${point.score}/100 · ${toneTxt}`],
        ['Moon:', `${point.moonRashi} (H${point.houseFromMoon})`],
        ['Tithi:', point.tithiName],
      ];
  items.forEach(([k, v], i) => {
    const span = document.createElement('span');
    span.textContent = k + ' ';
    const st = document.createElement('strong');
    st.textContent = v;
    if (i === 1) st.style.color = toneColor;
    span.appendChild(st);
    readout.appendChild(span);
  });
}

function renderTransitTimeline(periodFc, isNe) {
  const svg = $('horoscope-timeline-svg');
  if (!svg || !periodFc || !periodFc.series || periodFc.series.length === 0) return;
  const ns = 'http://www.w3.org/2000/svg';
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const series = periodFc.series;
  const W = 680;
  const H = 182;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const minScore = 20;
  const maxScore = 100;

  const xOf = (idx) => (series.length === 1 ? padL + innerW / 2 : padL + (idx / (series.length - 1)) * innerW);
  const yOf = (score) => padT + innerH - ((score - minScore) / (maxScore - minScore)) * innerH;

  svg.innerHTML = '';

  const defs = document.createElementNS(ns, 'defs');
  const grad = document.createElementNS(ns, 'linearGradient');
  grad.setAttribute('id', 'tl-area-grad');
  grad.setAttribute('x1', '0');
  grad.setAttribute('y1', '0');
  grad.setAttribute('x2', '0');
  grad.setAttribute('y2', '1');
  const s1 = document.createElementNS(ns, 'stop');
  s1.setAttribute('offset', '0%');
  s1.setAttribute('stop-color', 'var(--accent)');
  s1.setAttribute('stop-opacity', '0.32');
  const s2 = document.createElementNS(ns, 'stop');
  s2.setAttribute('offset', '100%');
  s2.setAttribute('stop-color', 'var(--accent)');
  s2.setAttribute('stop-opacity', '0.02');
  grad.append(s1, s2);
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Guide lines at 30, 50, 68, 90
  for (const val of [30, 50, 68, 90]) {
    const y = yOf(val);
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', String(padL));
    line.setAttribute('x2', String(W - padR));
    line.setAttribute('y1', y.toFixed(1));
    line.setAttribute('y2', y.toFixed(1));
    line.setAttribute('stroke', val === 68 ? 'var(--ok)' : val === 50 ? 'var(--border-strong)' : 'var(--border)');
    line.setAttribute('stroke-opacity', val === 68 ? '0.35' : '0.6');
    line.setAttribute('stroke-dasharray', val === 68 || val === 50 ? '4 4' : '2 4');
    line.setAttribute('stroke-width', '1');
    svg.appendChild(line);

    const lbl = document.createElementNS(ns, 'text');
    lbl.setAttribute('x', String(padL - 6));
    lbl.setAttribute('y', (y + 4).toFixed(1));
    lbl.setAttribute('text-anchor', 'end');
    lbl.setAttribute('fill', 'var(--text-dim)');
    lbl.setAttribute('font-size', '11.5');
    lbl.setAttribute('font-family', 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace');
    lbl.textContent = locDigits(val);
    svg.appendChild(lbl);
  }

  // Area + polyline
  const pts = series.map((pt, i) => ({ x: xOf(i), y: yOf(pt.score), pt, i }));
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const area = document.createElementNS(ns, 'path');
  area.setAttribute('d', areaD);
  area.setAttribute('fill', 'url(#tl-area-grad)');
  svg.appendChild(area);

  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', lineD);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'var(--accent)');
  path.setAttribute('stroke-width', '2.2');
  path.setAttribute('stroke-linejoin', 'round');
  path.setAttribute('stroke-linecap', 'round');
  svg.appendChild(path);

  const activeIdx = Math.max(0, Math.min(series.length - 1, state.selectedTimelineIdx || 0));
  const stepLabel = series.length <= 10 ? 1 : series.length <= 16 ? 2 : 5;

  const nodeEls = [];
  const selectNode = (idx) => {
    state.selectedTimelineIdx = idx;
    nodeEls.forEach((n, i) => n.classList.toggle('is-selected', i === idx));
    updateTimelineReadout(series[idx], isNe);
  };

  for (const { x, y, pt, i } of pts) {
    if (i % stepLabel === 0 || i === series.length - 1) {
      const tx = document.createElementNS(ns, 'text');
      tx.setAttribute('x', x.toFixed(1));
      tx.setAttribute('y', String(H - 12));
      tx.setAttribute('text-anchor', i === 0 ? 'start' : i === series.length - 1 ? 'end' : 'middle');
      tx.setAttribute('fill', 'var(--text-dim)');
      tx.setAttribute('font-size', '11.5');
      tx.setAttribute('font-family', 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace');
      tx.textContent = isNe ? locDigits(pt.shortLabelNe) : pt.shortLabel;
      svg.appendChild(tx);
    }

    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', `tl-node${i === activeIdx ? ' is-selected' : ''}`);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('data-tl-idx', String(i));
    g.setAttribute('aria-label', `${pt.shortLabel} ${pt.score}/100 ${pt.moonRashi}`);

    const hit = document.createElementNS(ns, 'circle');
    hit.setAttribute('cx', x.toFixed(1));
    hit.setAttribute('cy', y.toFixed(1));
    hit.setAttribute('r', series.length > 14 ? '9' : '14');
    hit.setAttribute('fill', 'transparent');

    const fillColor = pt.isPeak ? 'var(--ok)' : pt.isCaution ? 'var(--warn)' : 'var(--accent)';
    const dot = document.createElementNS(ns, 'circle');
    dot.setAttribute('class', 'tl-dot');
    dot.setAttribute('cx', x.toFixed(1));
    dot.setAttribute('cy', y.toFixed(1));
    dot.setAttribute('r', pt.isPeak || pt.isCaution || i === activeIdx ? '4.8' : series.length > 14 ? '2.8' : '3.8');
    dot.setAttribute('fill', fillColor);
    dot.setAttribute('stroke', 'var(--bg)');
    dot.setAttribute('stroke-width', '1.4');

    g.append(hit, dot);
    g.addEventListener('pointerenter', () => selectNode(i));
    g.addEventListener('focus', () => selectNode(i));
    g.addEventListener('click', () => selectNode(i));
    nodeEls.push(g);
    svg.appendChild(g);
  }

  updateTimelineReadout(series[activeIdx], isNe);
}

function renderDailyHoroscope(panchang = state.lastTodayPanchang, city = getActiveCity()) {
  const panel = $('today-horoscope-panel');
  if (!panel) return;
  const isNe = state.lang === 'ne';
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const uiS = UI_STRINGS[state.lang];
  const savedList = loadSavedCharts();
  populateHoroscopeProfileSelect(savedList);

  const savedHorizon = safeStorageGet(HOROSCOPE_HORIZON_KEY);
  if (savedHorizon && ['daily', 'weekly', 'monthly'].includes(savedHorizon)) {
    state.horoscopeHorizon = savedHorizon;
  }
  document.querySelectorAll('[data-horoscope-horizon]').forEach((btn) => {
    const active = btn.dataset.horoscopeHorizon === state.horoscopeHorizon;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
    if (btn.dataset.horoscopeHorizon === 'daily') btn.textContent = uiS.horizonDaily;
    else if (btn.dataset.horoscopeHorizon === 'weekly') btn.textContent = uiS.horizonWeekly;
    else if (btn.dataset.horoscopeHorizon === 'monthly') btn.textContent = uiS.horizonMonthly;
  });

  const targetAd = panchang ? panchang.ad : state.todayNpt.ad;
  let profileLabel = RASHI_NAMES[0].name;
  let natalMoonRashiIndex = 0;
  let natalNakIndex = null;

  if (state.horoscopeChoice.startsWith('chart:')) {
    const chartId = state.horoscopeChoice.slice('chart:'.length);
    const match = savedList.find((c) => c.id === chartId);
    if (match) {
      const mDeg = (((Number(match.moonLonDeg) || 0) % 360) + 360) % 360;
      natalMoonRashiIndex = Math.floor(mDeg / 30) % 12;
      natalNakIndex = Math.floor(mDeg / (360 / 27)) % 27;
      profileLabel = match.label;
    }
  } else if (state.horoscopeChoice.startsWith('rashi-')) {
    natalMoonRashiIndex = Math.max(0, Math.min(11, Number.parseInt(state.horoscopeChoice.slice(6), 10) || 0));
    profileLabel = RASHI_NAMES[natalMoonRashiIndex].name;
  }

  const horizon = state.horoscopeHorizon;
  const headingEl = $('horoscope-heading');
  if (headingEl) {
    headingEl.textContent =
      horizon === 'weekly'
        ? uiS.horoscopeHeadingWeekly
        : horizon === 'monthly'
          ? uiS.horoscopeHeadingMonthly
          : uiS.horoscopeHeading;
  }

  const badge = $('horoscope-score-badge');
  const head = $('horoscope-headline');
  const sum = $('horoscope-summary');
  const sat = $('horoscope-saturn-note');
  const domainsEl = $('horoscope-domains');
  const luckyEl = $('horoscope-lucky-row');
  const transitsEl = $('horoscope-transits');
  const highlightsEl = $('horoscope-period-highlights');

  // Always compute timeline series (7d for daily/weekly, 30d for monthly)
  const timelinePeriod = horizon === 'monthly' ? 'monthly' : 'weekly';
  const periodFc = computePeriodHoroscopeForecast({
    period: timelinePeriod,
    profileLabel,
    natalMoonRashiIndex,
    natalNakIndex,
    startAd: targetAd,
    profile: state.profile,
    observer: city,
  });
  state.lastPeriodForecast = periodFc;

  const renderDomains = (domains) => {
    if (!domainsEl) return;
    domainsEl.innerHTML = '';
    for (const d of domains) {
      const card = document.createElement('div');
      card.className = 'hdomain-card';
      const top = document.createElement('div');
      top.className = 'hdomain-top';
      const lbl = document.createElement('div');
      lbl.className = 'hdomain-label';
      lbl.textContent = isNe ? d.labelNe : d.label;
      const meter = document.createElement('div');
      meter.className = 'hdomain-meter';
      meter.setAttribute('aria-label', `${d.score} out of 5`);
      for (let i = 1; i <= 5; i++) {
        const pip = document.createElement('span');
        pip.className = 'hdomain-pip';
        if (i <= d.score) {
          pip.classList.add('filled');
          if (d.score >= 4) pip.classList.add('high');
          else if (d.score <= 2) pip.classList.add('low');
        }
        meter.appendChild(pip);
      }
      top.append(lbl, meter);
      const note = document.createElement('div');
      note.className = 'hdomain-note';
      note.textContent = isNe ? d.noteNe : d.note;
      card.append(top, note);
      domainsEl.appendChild(card);
    }
  };

  if (horizon === 'daily') {
    const fc = computeDailyHoroscopeForecast({
      profileLabel,
      natalMoonRashiIndex,
      natalNakIndex,
      ad: targetAd,
      profile: state.profile,
      observer: city,
    });

    panel.classList.remove('tone-auspicious', 'tone-balanced', 'tone-caution');
    panel.classList.add(`tone-${fc.overallTone}`);
    if (badge) {
      badge.className = `horoscope-score-badge ${fc.overallTone}`;
      const toneTxt =
        fc.overallTone === 'auspicious'
          ? (isNe ? 'शुभ' : 'Auspicious')
          : fc.overallTone === 'caution'
            ? (isNe ? 'सावधानी' : 'Caution')
            : (isNe ? 'सन्तुलित' : 'Balanced');
      badge.textContent = `${locDigits(fc.overallScore)}/${locDigits(100)} · ${toneTxt}`;
    }
    if (head) head.textContent = isNe ? fc.headlineNe : fc.headline;
    if (sum) sum.textContent = isNe ? locDigits(fc.summaryNe) : fc.summary;
    if (sat) {
      const noteTxt = isNe ? fc.sadeSatiNoteNe : fc.sadeSatiNote;
      if (noteTxt) {
        sat.style.display = 'inline-block';
        sat.textContent = locDigits(noteTxt);
      } else {
        sat.style.display = 'none';
      }
    }
    renderDomains(fc.domains);

    if (luckyEl) {
      luckyEl.style.display = 'flex';
      luckyEl.innerHTML = '';
      const items = isNe
        ? [
            ['शुभ रङ:', fc.luckyColorNe],
            ['दिशा:', fc.luckyDirectionNe],
            ['अङ्क:', locDigits(fc.luckyNumber)],
            ['अभिजित:', locDigits(fc.abhijitWindow)],
            ['राहुकाल:', locDigits(fc.rahuKaalWindow)],
          ]
        : [
            ['Lucky color:', fc.luckyColor],
            ['Direction:', fc.luckyDirection],
            ['Number:', String(fc.luckyNumber)],
            ['Abhijit:', fc.abhijitWindow],
            ['Rahu Kaal:', fc.rahuKaalWindow],
          ];
      for (const [k, v] of items) {
        const span = document.createElement('span');
        span.textContent = k;
        const strong = document.createElement('strong');
        strong.textContent = v;
        span.appendChild(strong);
        luckyEl.appendChild(span);
      }
    }

    if (transitsEl) {
      transitsEl.style.display = 'grid';
      transitsEl.innerHTML = '';
      for (const tr of fc.keyTransits) {
        const cell = document.createElement('div');
        cell.className = `htransit-item ${tr.tone}`;
        cell.title = isNe ? tr.summaryNe : tr.summary;
        const pName = document.createElement('div');
        pName.className = 'htransit-planet';
        pName.textContent = isNe ? `${tr.planet} · भाव ${locDigits(tr.houseFromMoon)}` : `${tr.planet} · H${tr.houseFromMoon}`;
        const meta = document.createElement('div');
        meta.className = 'htransit-meta';
        meta.textContent = isNe ? tr.transitRashiNe : tr.transitRashi;
        cell.append(pName, meta);
        transitsEl.appendChild(cell);
      }
    }
    if (highlightsEl) highlightsEl.style.display = 'none';
    state.selectedTimelineIdx = 0;
  } else {
    // Weekly or Monthly forecast
    panel.classList.remove('tone-auspicious', 'tone-balanced', 'tone-caution');
    panel.classList.add(`tone-${periodFc.overallTone}`);
    if (badge) {
      badge.className = `horoscope-score-badge ${periodFc.overallTone}`;
      const toneTxt =
        periodFc.overallTone === 'auspicious'
          ? (isNe ? 'शुभ' : 'Auspicious')
          : periodFc.overallTone === 'caution'
            ? (isNe ? 'सावधानी' : 'Caution')
            : (isNe ? 'सन्तुलित' : 'Balanced');
      badge.textContent = `${isNe ? 'औसत' : 'Avg'} ${locDigits(periodFc.averageScore)}/${locDigits(100)} · ${toneTxt}`;
    }
    if (head) head.textContent = isNe ? locDigits(periodFc.headlineNe) : periodFc.headline;
    if (sum) sum.textContent = isNe ? locDigits(periodFc.summaryNe) : periodFc.summary;
    if (sat) {
      const noteTxt = isNe ? periodFc.sadeSatiNoteNe : periodFc.sadeSatiNote;
      if (noteTxt) {
        sat.style.display = 'inline-block';
        sat.textContent = locDigits(noteTxt);
      } else {
        sat.style.display = 'none';
      }
    }
    renderDomains(periodFc.domains);
    if (luckyEl) luckyEl.style.display = 'none';
    if (transitsEl) transitsEl.style.display = 'none';

    if (highlightsEl) {
      highlightsEl.style.display = 'grid';
      highlightsEl.innerHTML = '';

      const daysBlock = document.createElement('div');
      daysBlock.className = 'period-block';
      const dTitle = document.createElement('div');
      dTitle.className = 'period-block-title';
      dTitle.textContent = isNe ? 'उत्तम र सावधानी दिनहरू' : 'Peak & Caution Days';
      const chipWrap = document.createElement('div');
      chipWrap.className = 'period-chips';
      for (const pk of periodFc.peakDays) {
        const ch = document.createElement('span');
        ch.className = 'period-chip peak';
        ch.textContent = isNe
          ? `▲ ${locDigits(pk.bsDayLabel.replace(' BS', ''))} वि.सं. · ${locDigits(pk.score)}`
          : `▲ ${pk.shortLabel} · ${pk.score}`;
        chipWrap.appendChild(ch);
      }
      for (const cu of periodFc.cautionDays) {
        const ch = document.createElement('span');
        ch.className = 'period-chip caution';
        ch.textContent = isNe
          ? `▼ ${locDigits(cu.bsDayLabel.replace(' BS', ''))} वि.सं. · ${locDigits(cu.score)}`
          : `▼ ${cu.shortLabel} · ${cu.score}`;
        chipWrap.appendChild(ch);
      }
      daysBlock.append(dTitle, chipWrap);

      const evBlock = document.createElement('div');
      evBlock.className = 'period-block';
      const eTitle = document.createElement('div');
      eTitle.className = 'period-block-title';
      eTitle.textContent = uiS.timelineShiftsTitle;
      const eventsList = isNe ? periodFc.majorEventsNe : periodFc.majorEvents;
      if (eventsList.length > 0) {
        const ul = document.createElement('ul');
        ul.className = 'period-events';
        for (const evTxt of eventsList) {
          const li = document.createElement('li');
          li.textContent = isNe ? locDigits(evTxt) : evTxt;
          ul.appendChild(li);
        }
        evBlock.append(eTitle, ul);
      } else {
        const empty = document.createElement('div');
        empty.style.fontSize = '11.5px';
        empty.style.color = 'var(--text-dim)';
        empty.textContent = isNe ? 'यस अवधिमा ठूला ग्रह राशि परिवर्तन छैनन्।' : 'No major outer/inner planet sign ingresses in this span.';
        evBlock.append(eTitle, empty);
      }

      highlightsEl.append(daysBlock, evBlock);
    }
    if (state.selectedTimelineIdx >= periodFc.series.length) state.selectedTimelineIdx = 0;
  }

  renderTransitTimeline(periodFc, isNe);
}

function renderMonthSelectors() {
  const isNe = state.lang === 'ne';
  const sel = $('month-select');
  if (sel.options.length === 0) {
    BS_MONTH_NAMES.forEach((m, i) => {
      const opt = document.createElement('option');
      opt.value = String(i + 1);
      opt.textContent = isNe ? `${BS_MONTH_NAMES_NE[i]} (${m})` : `${m} (${BS_MONTH_NAMES_NE[i]})`;
      sel.appendChild(opt);
    });
  } else {
    BS_MONTH_NAMES.forEach((m, i) => {
      const opt = sel.options[i];
      if (opt) opt.textContent = isNe ? `${BS_MONTH_NAMES_NE[i]} (${m})` : `${m} (${BS_MONTH_NAMES_NE[i]})`;
    });
  }
  sel.value = String(state.monthIndex);
  $('year-input').value = String(state.monthYear);
}

function renderMonth() {
  const isNe = state.lang === 'ne';
  const s = UI_STRINGS[state.lang];
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  renderMonthSelectors();
  const y = Math.min(2199, Math.max(1901, state.monthYear));
  const m = state.monthIndex;
  const entry = getBsYearEntry(y, state.profile);
  const len = entry.monthLengths[m - 1];
  const firstAd = bsToAd({ year: y, month: m, day: 1 }, state.profile);
  const firstDow = weekdayIndex(firstAd);

  $('month-summary').textContent = isNe
    ? `${BS_MONTH_NAMES_NE[m - 1]} ${locDigits(y)} वि.सं. · ${locDigits(len)} ${s.daysUnit} · ${locDigits(entry.totalDays)} ${s.daysInYear} · ${state.profile}`
    : `${BS_MONTH_NAMES[m - 1]} ${y} BS · ${len} ${s.daysUnit} · ${entry.totalDays} ${s.daysInYear} · ${state.profile}`;

  const grid = $('cal-grid');
  grid.innerHTML = '';

  const dows = WEEKDAY_SHORT[state.lang];
  for (const d of dows) {
    const h = document.createElement('div');
    h.className = 'cal-dow';
    h.textContent = d;
    grid.appendChild(h);
  }

  for (let i = 0; i < firstDow; i++) {
    const e = document.createElement('div');
    e.className = 'cal-cell empty';
    grid.appendChild(e);
  }

  const holsByAd = new Map();
  for (const h of getRajpatraHolidays(y)) {
    if (h.ad) holsByAd.set(fmtDate(h.ad), h);
  }
  const festsByAd = new Map();
  try {
    for (const f of resolveFestivalsForYear(y, state.profile)) {
      const k = fmtDate(f.ad);
      if (!festsByAd.has(k)) festsByAd.set(k, f);
    }
  } catch {
    // Festival resolver optional for out-of-window historical years
  }

  const customByAd = new Map();
  try {
    for (const c of resolveCustomEventsForBsYear(loadCustomEventsStorage(), y, state.profile, getActiveCity())) {
      const list = customByAd.get(c.adIso) || [];
      list.push(c);
      customByAd.set(c.adIso, list);
    }
  } catch {
    // Out-of-window fallback
  }

  const isProjectedYear = y >= 2084;
  const todayStr = fmtDate(state.todayNpt.ad);
  for (let day = 1; day <= len; day++) {
    const ad = bsToAd({ year: y, month: m, day }, state.profile);
    const adStr = fmtDate(ad);
    const dow = (firstDow + day - 1) % 7;
    const p = getDayPanchang(ad, state.profile);
    const civic = holsByAd.get(adStr);
    const fest = festsByAd.get(adStr);
    const customList = customByAd.get(adStr) || [];

    const btn = document.createElement('button');
    btn.className = 'cal-cell';
    if (dow === 6) btn.classList.add('cal-sat');
    if (adStr === todayStr) btn.classList.add('is-today');
    if (civic) btn.classList.add('is-rajpatra');
    if (fest) btn.classList.add('is-computed-fest');
    if (customList.length > 0) btn.classList.add('is-custom-day');
    if (isProjectedYear) btn.classList.add('is-projected');

    const ariaExtra = [
      civic ? `Rajpatra: ${civic.name}` : '',
      fest ? `Festival: ${fest.name}` : '',
      customList.length > 0 ? `Custom: ${customList.map((c) => c.title).join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    btn.setAttribute(
      'aria-label',
      isNe
        ? `${BS_MONTH_NAMES_NE[m - 1]} ${locDigits(day)}, ${locDigits(y)} वि.सं. (${locDigits(adStr)} ई.सं.), ${p.tithi.value.nameNe}${ariaExtra ? `, ${ariaExtra}` : ''}`
        : `${BS_MONTH_NAMES[m - 1]} ${day}, ${y} BS (${adStr} AD), ${p.tithi.value.name}${ariaExtra ? `, ${ariaExtra}` : ''}`
    );

    const top = document.createElement('div');
    top.className = 'cal-top';
    const bsSpan = document.createElement('span');
    bsSpan.className = 'cal-bs';
    bsSpan.textContent = locDigits(day);
    const adSpan = document.createElement('span');
    adSpan.className = 'cal-ad';
    adSpan.textContent = locDigits(ad.day);
    top.append(bsSpan, adSpan);
    btn.appendChild(top);

    const tithiEl = document.createElement('div');
    tithiEl.className = 'cal-tithi';
    tithiEl.textContent = isNe
      ? `${p.tithi.value.pakshaNe}·${p.tithi.value.nameNe}`
      : `${p.tithi.value.paksha[0]}·${p.tithi.value.name}`;
    btn.appendChild(tithiEl);

    if (civic) {
      const cTag = document.createElement('div');
      cTag.className = 'cal-tag civic';
      cTag.textContent = isNe && civic.nameNe ? civic.nameNe : civic.name;
      btn.appendChild(cTag);
    }
    if (fest && (!civic || fest.name !== civic.name)) {
      const fTag = document.createElement('div');
      fTag.className = 'cal-tag fest';
      fTag.textContent = isNe && fest.nameNe ? fest.nameNe : fest.name;
      btn.appendChild(fTag);
    }
    for (const ce of customList.slice(0, 2)) {
      const cuTag = document.createElement('div');
      cuTag.className = 'cal-tag custom';
      cuTag.textContent = isNe && ce.titleNe ? ce.titleNe : ce.title;
      btn.appendChild(cuTag);
    }

    btn.addEventListener('click', () => openDrawer(ad));
    grid.appendChild(btn);
  }

  const trailing = (7 - ((firstDow + len) % 7)) % 7;
  for (let i = 0; i < trailing; i++) {
    const e = document.createElement('div');
    e.className = 'cal-cell empty';
    grid.appendChild(e);
  }

  $('sankranti-year').textContent = locDigits(y);
  const tbody = $('sankranti-tbody');
  tbody.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const sk = entry.sankrantis[i];
    const tr = document.createElement('tr');
    const tdMonth = document.createElement('td');
    tdMonth.textContent = isNe ? BS_MONTH_NAMES_NE[i] : BS_MONTH_NAMES[i];
    const tdLon = document.createElement('td');
    tdLon.className = 'mono';
    tdLon.textContent = `${locDigits(sk.longitudeDeg)}°`;
    const tdCross = document.createElement('td');
    tdCross.className = 'mono';
    tdCross.textContent = locDigits(`${fmtDate(sk.nptDate)} ${sk.nptTime}`);
    const tdAdj = document.createElement('td');
    tdAdj.className = 'mono';
    tdAdj.textContent = locDigits(fmtDate(sk.adjustedDay));
    const tdLen = document.createElement('td');
    tdLen.className = 'mono';
    tdLen.textContent = `${locDigits(entry.monthLengths[i])} ${isNe ? s.daysUnit : 'd'}`;
    const tdRule = document.createElement('td');
    tdRule.style.color = 'var(--text-muted)';
    tdRule.textContent = sk.ruleApplied;
    tr.append(tdMonth, tdLon, tdCross, tdAdj, tdLen, tdRule);
    tbody.appendChild(tr);
  }
  renderMonthHighlightsPanel(y, m);
}

function renderMonthHighlightsPanel(bsYear, bsMonth) {
  const panel = $('month-highlights-panel');
  if (!panel) return;
  const isNe = state.lang === 'ne';
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const data = buildBhittepatroMonthData(bsYear, bsMonth, state.profile, getActiveCity(), loadCustomEventsStorage());

  const makeCol = (heading, items, emptyText) => {
    const col = document.createElement('div');
    const head = document.createElement('div');
    head.className = 'mh-col-head';
    head.textContent = heading;
    col.appendChild(head);

    const list = document.createElement('div');
    list.className = 'mh-list';
    if (items.length === 0) {
      const note = document.createElement('div');
      note.style.fontSize = '12px';
      note.style.color = 'var(--text-muted)';
      note.textContent = emptyText;
      list.appendChild(note);
    } else {
      for (const item of items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mh-item';
        const lbl = document.createElement('span');
        lbl.textContent = item.label;
        const dt = document.createElement('span');
        dt.className = 'mh-item-date';
        dt.textContent = item.dateText;
        btn.append(lbl, dt);
        btn.addEventListener('click', () => openDrawer(item.ad));
        list.appendChild(btn);
      }
    }
    col.appendChild(list);
    return col;
  };

  const festItems = data.highlights.festivals.slice(0, 7).map((f) => ({
    ad: f.ad,
    label: isNe && f.nameNe ? f.nameNe : f.name,
    dateText: `${locDigits(f.day)} · ${fmtDate(f.ad).slice(5)}`,
  }));

  const lunarItems = [
    ...data.highlights.ekadashis.map((e) => ({
      ad: e.ad,
      label: e.name,
      dateText: `${locDigits(e.day)} · ${fmtDate(e.ad).slice(5)}`,
    })),
    ...data.highlights.lunarMilestones.map((l) => ({
      ad: l.ad,
      label: isNe ? `${l.nameNe} (${locDigits(l.tithiEnd)})` : `${l.kind} (ends ${l.tithiEnd})`,
      dateText: `${locDigits(l.day)} · ${fmtDate(l.ad).slice(5)}`,
    })),
  ].slice(0, 7);

  const yogaAndCustom = [
    ...data.highlights.customDays.map((cu) => ({
      ad: cu.ad,
      label: `★ ${cu.title}`,
      dateText: `${locDigits(cu.day)} · Custom`,
    })),
    ...data.highlights.auspiciousYogas.slice(0, 6).map((yg) => ({
      ad: yg.ad,
      label: yg.yogas.join(' + '),
      dateText: `${locDigits(yg.day)} · ${fmtDate(yg.ad).slice(5)}`,
    })),
  ].slice(0, 7);

  panel.replaceChildren(
    makeCol(
      isNe ? 'प्रमुख पर्व तथा बिदा' : 'Festivals & Public Holidays',
      festItems,
      isNe ? 'यस महिनामा सूचीकृत पर्व छैन।' : 'No major listed festivals this month.'
    ),
    makeCol(
      isNe ? `एकादशी र पूर्णिमा · संक्रान्ति ${data.sankrantiNpt}` : `Ekadashi & Lunar · Sankranti ${data.sankrantiNpt}`,
      lunarItems,
      isNe ? 'प्रमुख तिथि विवरण उपलब्ध छैन।' : 'No Ekadashi or Purnima entries.'
    ),
    makeCol(
      isNe ? 'शुभ योग र व्यक्तिगत दिन' : 'Auspicious Yogas & Custom Days',
      yogaAndCustom,
      isNe ? 'विशेष योग/व्यक्तिगत दिन छैन।' : 'No Sarvartha/Amrit Siddhi hits.'
    )
  );
}

function populateConvMonths() {
  const isNe = state.lang === 'ne';
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const sel = $('conv-month');
  const prevVal = sel.value;
  sel.innerHTML = '';
  const names =
    state.convDir === 'bs-to-ad'
      ? isNe
        ? BS_MONTH_NAMES_NE
        : BS_MONTH_NAMES
      : AD_MONTH_LABELS[state.lang];
  names.forEach((n, i) => {
    const opt = document.createElement('option');
    opt.value = String(i + 1);
    opt.textContent = `${locDigits(i + 1)} · ${n}`;
    sel.appendChild(opt);
  });
  if (prevVal && Number(prevVal) >= 1 && Number(prevVal) <= 12) {
    sel.value = prevVal;
  }
}

function runConvert() {
  const isNe = state.lang === 'ne';
  const s = UI_STRINGS[state.lang];
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const y = parseInt($('conv-year').value, 10);
  const m = parseInt($('conv-month').value, 10);
  const d = parseInt($('conv-day').value, 10);
  const errEl = $('conv-error');
  errEl.textContent = '';

  try {
    const input = { year: y, month: m, day: d };
    const sourced =
      state.convDir === 'bs-to-ad'
        ? bsToAdSourced(input, state.profile)
        : adToBsSourced(input, state.profile);

    const out = sourced.value;
    const adForWeekday = state.convDir === 'bs-to-ad' ? out : input;
    const w = VARA_NAMES[weekdayIndex(adForWeekday)];

    const altProfile = state.profile === 'Surya-Nepal' ? 'Modern-Drik' : 'Surya-Nepal';
    const altOut =
      state.convDir === 'bs-to-ad'
        ? bsToAd(input, altProfile)
        : adToBs(input, altProfile);
    const same = fmtDate(out) === fmtDate(altOut);

    $('conv-result-kicker').textContent =
      state.convDir === 'bs-to-ad' ? s.convResultAd : s.convResultBs;
    $('conv-result-date').textContent =
      state.convDir === 'bs-to-ad'
        ? `${locDigits(fmtDate(out))} ${isNe ? 'ई.सं.' : 'AD'}`
        : isNe
          ? `${BS_MONTH_NAMES_NE[out.month - 1]} ${locDigits(out.day)}, ${locDigits(out.year)} वि.सं.`
          : `${BS_MONTH_NAMES[out.month - 1]} ${out.day}, ${out.year} BS`;
    $('conv-result-weekday').textContent = isNe
      ? `${w.nameNe} · ${w.name}`
      : `${w.name} · ${w.nameNe}`;
    $('conv-result-status').textContent = `${sourced.status} · ${sourced.profile}`;

    const rows = [
      [s.convConfidence, `${locDigits(Math.round(sourced.confidence * 100))}%`],
      [s.convRule, sourced.rule],
      [s.convSource, sourced.source],
      [
        `${s.convCompare} (${altProfile})`,
        same
          ? `${s.convMatches} (${locDigits(fmtDate(altOut))})`
          : `${s.convDiffers}: ${locDigits(fmtDate(altOut))}`,
      ],
    ];
    const provEl = $('conv-provenance');
    provEl.innerHTML = '';
    for (const [k, v] of rows) {
      const row = document.createElement('div');
      row.className = 'kv-row';
      const keySpan = document.createElement('span');
      keySpan.className = 'kv-key';
      keySpan.textContent = k;
      const valSpan = document.createElement('span');
      valSpan.className = 'kv-val';
      valSpan.textContent = String(v);
      row.append(keySpan, valSpan);
      provEl.appendChild(row);
    }
    state.inspectedAd = adForWeekday;
  } catch (err) {
    errEl.textContent = err instanceof Error ? err.message : s.convInvalid;
  }
}

function populateSaaitFestivalSelect() {
  const sel = $('saait-festival-select');
  if (!sel || sel.options.length > 0) return;
  for (const m of SAAIT_FESTIVAL_META) {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = `${m.name} (${m.nameNe})`;
    sel.appendChild(opt);
  }
  sel.value = state.saaitFestivalId;
}

function renderSaaitWorldMap(matrix, filteredIds, selectedCityId) {
  const svg = $('world-saait-map-svg');
  if (!svg) return;
  const ns = 'http://www.w3.org/2000/svg';
  svg.innerHTML = '';

  const mk = (tag, attrs, text, parent = svg) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  };

  const proj = (lon, lat) => [((lon + 180) / 360) * 720, ((90 - lat) / 180) * 360];

  // Graticule lines
  for (const lat of [-60, -30, 0, 30, 60]) {
    const [, y] = proj(0, lat);
    mk('line', { x1: 0, y1: y.toFixed(1), x2: 720, y2: y.toFixed(1), stroke: 'var(--border)', 'stroke-width': lat === 0 ? 1 : 0.7, 'stroke-dasharray': lat === 0 ? '4 4' : '2 5' });
  }
  for (const lon of [-120, -60, 0, 60, 120]) {
    const [x] = proj(lon, 0);
    mk('line', { x1: x.toFixed(1), y1: 0, x2: x.toFixed(1), y2: 360, stroke: 'var(--border)', 'stroke-width': 0.7, 'stroke-dasharray': '2 5' });
  }

  // Owned landmass vector polygons
  for (const land of WORLD_LANDMASSES) {
    const pts = land.coords
      .map(([lo, la]) => {
        const [x, y] = proj(lo, la);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    mk('polygon', {
      points: pts,
      fill: 'var(--surface-elev)',
      stroke: 'var(--border-strong)',
      'stroke-width': 0.9,
      'stroke-linejoin': 'round',
    });
  }

  // Nepal highlight marker ring
  const [ktmX, ktmY] = proj(85.324, 27.7172);
  mk('circle', { cx: ktmX.toFixed(1), cy: ktmY.toFixed(1), r: 11, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1, 'stroke-dasharray': '2 2', 'stroke-opacity': 0.65 });

  // Render non-selected pins first, then selected pin on top so active city is always clickable
  const ordered = [
    ...matrix.filter((item) => item.city.id !== selectedCityId),
    ...matrix.filter((item) => item.city.id === selectedCityId),
  ];

  for (const item of ordered) {
    const [cx, cy] = proj(item.city.lonDeg, item.city.latDeg);
    const inFilter = filteredIds.has(item.city.id);
    const isSel = item.city.id === selectedCityId;
    const shiftColor =
      item.dateShiftVsNepalDays < 0
        ? 'var(--ok)'
        : item.dateShiftVsNepalDays > 0
          ? 'var(--warn)'
          : 'var(--accent)';

    const g = mk('g', {
      class: 'world-city-pin',
      tabindex: '0',
      role: 'button',
      'aria-label': `${item.city.name} (${item.city.country}): ${fmtDate(item.localAd)}, Peak ${item.peakTimeLocal} ${item.tzLabel}`,
      opacity: inFilter || isSel ? '1' : '0.28',
    });
    const title = document.createElementNS(ns, 'title');
    title.textContent = `${item.city.name} · ${fmtDate(item.localAd)} · Peak ${item.peakTimeLocal} ${item.tzLabel} (${item.dateShiftVsNepalDays === 0 ? 'Same day' : `${item.dateShiftVsNepalDays}d`})`;
    g.appendChild(title);

    if (isSel) {
      mk('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 8.5, fill: 'none', stroke: shiftColor, 'stroke-width': 1.8 }, undefined, g);
    }
    mk('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 5.2, fill: 'transparent' }, undefined, g);
    mk('circle', {
      class: 'pin-core',
      cx: cx.toFixed(1),
      cy: cy.toFixed(1),
      r: isSel ? 4.8 : matrix.length > 90 ? 2.4 : 3.4,
      fill: shiftColor,
      stroke: 'var(--bg)',
      'stroke-width': isSel ? 1.3 : 0.9,
    }, undefined, g);

    if (isSel || item.city.isCustom || ['kathmandu', 'new-york', 'london', 'sydney', 'tokyo', 'doha'].includes(item.city.id)) {
      const label = item.city.name.split(' (')[0].split(' /')[0];
      mk('text', {
        x: cx.toFixed(1),
        y: (cy - (isSel ? 12 : 8)).toFixed(1),
        'text-anchor': 'middle',
        fill: isSel ? 'var(--text)' : 'var(--text-muted)',
        'font-size': isSel ? 9.5 : 8,
        'font-weight': isSel ? '700' : '500',
        'font-family': 'system-ui, -apple-system, Segoe UI, Noto Sans Devanagari, sans-serif',
      }, label, g);
    }

    const selectPin = () => {
      syncSelectedCity(item.city.id, false);
      renderSaaitWorkspace();
      showToast(`${item.city.name}: ${fmtDate(item.localAd)} · ${item.peakTimeLocal}`);
    };
    g.addEventListener('click', selectPin);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectPin();
      }
    });
  }
}

function renderSaaitWorkspace() {
  populateSaaitFestivalSelect();
  const custom = loadCustomCities();
  const city = getActiveCity();
  const meta = SAAIT_FESTIVAL_META.find((m) => m.id === state.saaitFestivalId) || SAAIT_FESTIVAL_META[0];
  if ($('saait-rule-line')) $('saait-rule-line').textContent = meta.ruleSummary;

  const matrix = resolveGlobalSaaitMatrix(state.festYear, meta.id, state.profile, 'All', custom);
  const filtered = state.saaitRegion === 'All' ? matrix : matrix.filter((r) => r.city.region === state.saaitRegion);
  const filteredIds = new Set(filtered.map((r) => r.city.id));

  renderSaaitWorldMap(matrix, filteredIds, city.id);

  const spotlight = resolveGlobalSaaitForCity(state.festYear, meta.id, city, state.profile);
  state.lastSaaitSpotlight = spotlight;
  if ($('saait-card-title')) $('saait-card-title').textContent = `${spotlight.city.name} (${spotlight.city.country}) · ${spotlight.festivalName}`;
  const shiftLabel =
    spotlight.dateShiftVsNepalDays === 0
      ? 'Same day as Nepal'
      : spotlight.dateShiftVsNepalDays < 0
        ? `${Math.abs(spotlight.dateShiftVsNepalDays)} day earlier than Nepal`
        : `${spotlight.dateShiftVsNepalDays} day later than Nepal`;

  if ($('saait-card-date')) {
    $('saait-card-date').textContent = `${fmtDate(spotlight.localAd)} AD · BS ${fmtDate(spotlight.localBs)} · ${shiftLabel}`;
  }
  if ($('saait-card-peak')) $('saait-card-peak').textContent = `Peak Shubha Saait · ${spotlight.peakTimeLocal} ${spotlight.tzLabel}`;
  if ($('saait-card-window')) $('saait-card-window').textContent = `Household window: ${spotlight.auspiciousWindowLocal} ${spotlight.tzLabel} · Score ${spotlight.score}`;

  const kvRows = [
    ['Receiver faces', spotlight.facingDirection, 'status-ok'],
    ['Giver faces', spotlight.giverDirection, ''],
    ['Active Lagna', spotlight.activeLagnaAtPeak, ''],
    ['Sunrise / Sunset', `${spotlight.localSunrise} / ${spotlight.localSunset} ${spotlight.tzLabel}`, ''],
    ['Abhijit Muhurta', `${spotlight.abhijitWindow} ${spotlight.tzLabel}`, ''],
    ['Rahu Kaal (avoid)', `${spotlight.rahuKaalWindow} ${spotlight.tzLabel}`, 'status-warn'],
  ];
  if (spotlight.officialRef) {
    kvRows.push([
      'Committee ref (secondary)',
      `${spotlight.officialRef.peakTimeLocal} on ${spotlight.officialRef.localDateStr} (Δ ${spotlight.refDeltaMinutes ?? 0}m · ${spotlight.officialRef.tier})`,
      'status-ok',
    ]);
  }
  appendKv($('saait-card-kv'), kvRows);

  const reasonsEl = $('saait-card-reasons');
  if (reasonsEl) {
    reasonsEl.innerHTML = '';
    for (const r of spotlight.scoreReasons) {
      const li = document.createElement('li');
      li.textContent = r;
      reasonsEl.appendChild(li);
    }
  }

  // All 12 major Saaits for selected city
  if ($('saait-city12-name')) $('saait-city12-name').textContent = city.name;
  if ($('saait-city12-yr')) $('saait-city12-yr').textContent = String(state.festYear);
  const c12Body = $('saait-city12-tbody');
  if (c12Body) {
    c12Body.innerHTML = '';
    for (const s of resolveAllMajorSaaitsForCity(state.festYear, city, state.profile)) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      if (s.festivalId === state.saaitFestivalId) tr.style.background = 'var(--accent-soft)';
      const cells = [
        [s.festivalName, ''],
        [`${fmtDate(s.localAd)}${s.dateShiftVsNepalDays !== 0 ? ` (${s.dateShiftVsNepalDays}d)` : ''}`, 'mono'],
        [`${s.peakTimeLocal} ${s.tzLabel}`, 'mono status-ok'],
        [s.auspiciousWindowLocal, 'mono'],
        [s.facingDirection.split(' (')[0], ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => {
        state.saaitFestivalId = s.festivalId;
        if ($('saait-festival-select')) $('saait-festival-select').value = s.festivalId;
        renderSaaitWorkspace();
      });
      c12Body.appendChild(tr);
    }
  }

  // Global comparison matrix
  if ($('saait-matrix-title')) $('saait-matrix-title').textContent = meta.name;
  const mBody = $('saait-matrix-tbody');
  if (mBody) {
    mBody.innerHTML = '';
    for (const r of filtered) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      if (r.city.id === city.id) tr.style.background = 'var(--accent-soft)';
      const refText = r.officialRef ? `${r.refDeltaMinutes ?? 0}m (${r.officialRef.peakTimeLocal})` : '—';
      const shiftTxt = r.dateShiftVsNepalDays === 0 ? '0d' : `${r.dateShiftVsNepalDays > 0 ? '+' : ''}${r.dateShiftVsNepalDays}d`;
      const cells = [
        [`${r.city.name} (${r.city.country})`, ''],
        [fmtDate(r.localAd), 'mono'],
        [shiftTxt, `mono ${r.dateShiftVsNepalDays !== 0 ? 'status-warn' : ''}`],
        [`${r.peakTimeLocal} ${r.tzLabel}`, 'mono status-ok'],
        [r.auspiciousWindowLocal, 'mono'],
        [refText, 'mono'],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => {
        syncSelectedCity(r.city.id, false);
        renderSaaitWorkspace();
      });
      mBody.appendChild(tr);
    }
  }
}

function renderFestivals() {
  const saaitWrap = $('saait-workspace');
  const tableWrap = $('fest-table-wrap');
  if (state.festMode === 'saait') {
    if (saaitWrap) saaitWrap.style.display = 'block';
    if (tableWrap) tableWrap.style.display = 'none';
    renderSaaitWorkspace();
    return;
  }
  if (saaitWrap) saaitWrap.style.display = 'none';
  if (tableWrap) tableWrap.style.display = 'block';

  const obs = OBSERVER_PRESETS.find((o) => o.id === state.skyObserverId) || OBSERVER_PRESETS[0];
  const thead = $('fest-thead');
  const tbody = $('fest-tbody');
  thead.innerHTML = '';
  tbody.innerHTML = '';

  const headRow = document.createElement('tr');
  const addHead = (cols) => {
    for (const c of cols) {
      const th = document.createElement('th');
      th.textContent = c;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
  };

  if (state.festMode === 'ekadashi') {
    addHead(['Ekadashi', 'Month / Paksha', 'Smarta (AD)', 'Vaishnava (AD)', 'Dashami-viddha', 'Rule']);
    const list = resolveEkadashisForYear(state.festYear, state.profile, obs);
    for (const e of list) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      const cells = [
        [e.name, ''],
        [`${e.lunarMonthName} ${e.paksha}`, ''],
        [fmtDate(e.smartaAd), 'mono'],
        [fmtDate(e.vaishnavaAd), `mono${e.isDashamiViddha ? ' status-warn' : ''}`],
        [e.isDashamiViddha ? 'Yes (+1d split)' : 'No (Shuddha)', e.isDashamiViddha ? 'status-warn' : 'status-ok'],
        [e.provenance.rule, ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => openDrawer(e.ad));
      tbody.appendChild(tr);
    }
    return;
  }

  if (state.festMode === 'pitru') {
    addHead(['Shraddha Day', 'Tithi', 'BS Date', 'AD Date', 'Aparahna (NPT)', 'Overlap']);
    const list = resolvePitruPakshaForYear(state.festYear, state.profile, obs);
    for (const p of list) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      const cells = [
        [`Day ${p.tithiDay}`, 'mono'],
        [p.tithiName, ''],
        [`${BS_MONTH_NAMES[p.bs.month - 1]} ${p.bs.day}, ${p.bs.year}`, 'mono'],
        [fmtDate(p.ad), 'mono'],
        [p.aparahnaWindowNpt, 'mono'],
        [`${p.overlapMinutes} min`, 'mono status-ok'],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => openDrawer(p.ad));
      tbody.appendChild(tr);
    }
    return;
  }

  if (state.festMode === 'rajpatra') {
    addHead(['Holiday', 'Category', 'BS Date', 'AD Date', 'Tier / Source']);
    const list = getRajpatraHolidays(state.festYear);
    if (list.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.style.color = 'var(--text-muted)';
      td.textContent = `No Rajpatra holiday pack archived yet for BS ${state.festYear} (BS 2082–2083 available).`;
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    for (const h of list) {
      const tr = document.createElement('tr');
      const cells = [
        [`${h.name} (${h.nameNe})`, ''],
        [h.category, 'mono'],
        [h.bs ? `${BS_MONTH_NAMES[h.bs.month - 1]} ${h.bs.day}, ${h.bs.year}` : 'Lunar / variable', 'mono'],
        [h.ad ? fmtDate(h.ad) : '—', 'mono'],
        [`${h.tier} · ${h.gazetteSource}`, ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    return;
  }

  if (state.festMode === 'lhosar') {
    addHead(['Tradition', 'BS Date', 'AD Date', 'Confidence', 'Rule']);
    for (const l of resolveLhosarDates(state.festYear, state.profile)) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      const cells = [
        [`${l.tradition} (${l.traditionNe})`, ''],
        [`${BS_MONTH_NAMES[l.bs.month - 1]} ${l.bs.day}, ${l.bs.year}`, 'mono'],
        [fmtDate(l.ad), 'mono'],
        [`${Math.round(l.confidence * 100)}%`, 'mono status-ok'],
        [l.rule, ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => openDrawer(l.ad));
      tbody.appendChild(tr);
    }
    return;
  }

  if (state.festMode === 'newari') {
    addHead(['Festival', 'BS Date', 'AD Date', 'Nepal Sambat', 'Rule']);
    for (const n of resolveNewariFestivals(state.festYear, state.profile)) {
      const tr = document.createElement('tr');
      tr.style.cursor = 'pointer';
      const cells = [
        [`${n.name} (${n.nameNe})`, ''],
        [`${BS_MONTH_NAMES[n.bs.month - 1]} ${n.bs.day}, ${n.bs.year}`, 'mono'],
        [fmtDate(n.ad), 'mono'],
        [n.nepalSambat, 'mono'],
        [n.rule, ''],
      ];
      for (const [text, cls] of cells) {
        const td = document.createElement('td');
        if (cls) td.className = cls;
        td.textContent = text;
        tr.appendChild(td);
      }
      tr.addEventListener('click', () => openDrawer(n.ad));
      tbody.appendChild(tr);
    }
    return;
  }

  const isNe = state.lang === 'ne';
  const s = UI_STRINGS[state.lang];
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const fmtBs = (d) =>
    isNe
      ? `${BS_MONTH_NAMES_NE[d.month - 1]} ${locDigits(d.day)}, ${locDigits(d.year)}`
      : `${BS_MONTH_NAMES[d.month - 1]} ${d.day}, ${d.year}`;

  addHead([s.thFestival, s.thBsDate, s.thAdDate, s.thTithi, s.thRegion, s.thObservance, s.thRuleCitation]);
  const fests = resolveFestivalsForYear(state.festYear, state.profile, obs);
  const majorBtn = document.querySelector('[data-fest-mode="major"]');
  if (majorBtn) majorBtn.textContent = `${s.festMajor} (${locDigits(fests.length)})`;
  for (const f of fests) {
    const tr = document.createElement('tr');
    tr.style.cursor = 'pointer';

    const tdName = document.createElement('td');
    const st = document.createElement('strong');
    st.textContent = isNe ? f.nameNe : f.name;
    const ne = document.createElement('div');
    ne.style.fontSize = '12px';
    ne.style.color = 'var(--text-muted)';
    ne.textContent = isNe ? f.name : f.nameNe;
    tdName.append(st, ne);

    const tdBs = document.createElement('td');
    tdBs.className = 'mono';
    tdBs.textContent = fmtBs(f.bs);

    const tdAd = document.createElement('td');
    tdAd.className = 'mono';
    tdAd.textContent = locDigits(fmtDate(f.ad));

    const tdT = document.createElement('td');
    tdT.textContent = f.tithiName;
    const tdR = document.createElement('td');
    tdR.textContent = f.region;
    const tdObs = document.createElement('td');
    tdObs.className = 'mono';
    tdObs.style.color = 'var(--text-muted)';
    tdObs.textContent = f.observance;
    const tdRule = document.createElement('td');
    tdRule.style.color = 'var(--text-muted)';
    tdRule.style.maxWidth = '260px';
    tdRule.textContent = f.provenance.rule;

    tr.append(tdName, tdBs, tdAd, tdT, tdR, tdObs, tdRule);
    tr.addEventListener('click', () => openDrawer(f.ad));
    tbody.appendChild(tr);
  }
}

function renderAccuracy() {
  const isNe = state.lang === 'ne';
  const s = UI_STRINGS[state.lang];
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));

  const gBody = $('golden-tbody');
  gBody.innerHTML = '';
  for (const a of GOLDEN_ANCHORS) {
    const got = bsToAd(a.bs, 'Surya-Nepal');
    const pass = fmtDate(got) === fmtDate(a.ad);
    const tr = document.createElement('tr');
    const tdNote = document.createElement('td');
    tdNote.textContent = a.note;
    const subBs = document.createElement('div');
    subBs.className = 'mono';
    subBs.style.fontSize = '11px';
    subBs.style.color = 'var(--text-dim)';
    subBs.textContent = `${isNe ? 'वि.सं.' : 'BS'} ${locDigits(fmtDate(a.bs))}`;
    tdNote.appendChild(subBs);

    const tdExp = document.createElement('td');
    tdExp.className = 'mono';
    tdExp.textContent = locDigits(fmtDate(a.ad));

    const tdGot = document.createElement('td');
    tdGot.className = 'mono';
    tdGot.textContent = locDigits(fmtDate(got));

    const tdRes = document.createElement('td');
    tdRes.className = pass ? 'status-ok' : 'status-err';
    tdRes.textContent = pass ? s.statusPass : s.statusDiff;

    const tdStatus = document.createElement('td');
    tdStatus.style.color = 'var(--text-muted)';
    tdStatus.textContent = a.verified ? s.statusVerified : s.statusRefCheck;

    tr.append(tdNote, tdExp, tdGot, tdRes, tdStatus);
    gBody.appendChild(tr);
  }

  const engine2084 = getBsYearEntry(2084, 'Surya-Nepal');
  const strip = $('forecast-strip');
  strip.innerHTML = '';
  let matches = 0;
  for (let i = 0; i < 12; i++) {
    const ref = FROZEN_FORECAST_2084.monthLengths[i];
    const got = engine2084.monthLengths[i];
    const ok = ref === got;
    if (ok) matches++;
    const box = document.createElement('div');
    box.className = `f-box${ok ? '' : ' diff'}`;
    const fm = document.createElement('div');
    fm.className = 'f-m';
    fm.textContent = isNe ? BS_MONTH_NAMES_NE[i] : BS_MONTH_NAMES[i].slice(0, 3);
    const fv = document.createElement('div');
    fv.className = 'f-v';
    fv.textContent = locDigits(got);
    const fref = document.createElement('div');
    fref.className = 'f-ref';
    fref.textContent = ok ? s.matchLabel : `${isNe ? 'सन्दर्भ' : 'ref'}:${locDigits(ref)}`;
    box.append(fm, fv, fref);
    strip.appendChild(box);
  }
  const ashadh1 = bsToAd({ year: 2084, month: 3, day: 1 }, 'Surya-Nepal');
  const b2085 = getBsYearEntry(2085, 'Surya-Nepal').sankrantis[0];
  $('forecast-summary').textContent = isNe
    ? `${locDigits(matches)}/${locDigits(12)} महिना मिल्यो · असार १: ${locDigits(fmtDate(ashadh1))}`
    : `${matches}/12 months match · Ashadh 1: ${fmtDate(ashadh1)}`;
  $('forecast-note').textContent = isNe
    ? matches === 12
      ? `वि.सं. २०८४ को आधारभूत अनुमानसँग १२/१२ महिना पूर्ण मिल्यो। २०८५ मेष सङ्क्रान्ति: ${locDigits(fmtDate(b2085.nptDate))} ${locDigits(b2085.nptTime)} NPT।`
      : `${locDigits(matches)}/१२ महिना मिल्यो। ${locDigits(12 - matches)} महिना फरक छन्; २०८५ मेष सङ्क्रान्ति: ${locDigits(fmtDate(b2085.nptDate))} ${locDigits(b2085.nptTime)} NPT।`
    : matches === 12
      ? `Exact 12/12 match with the frozen BS 2084 baseline forecast. Mesha Sankranti 2085 lands at ${fmtDate(b2085.nptDate)} ${b2085.nptTime} NPT.`
      : `${matches}/12 months match. ${12 - matches} month(s) differ; Mesha Sankranti 2085 lands at ${fmtDate(b2085.nptDate)} ${b2085.nptTime} NPT.`;

  const refBody = $('ref-scores-tbody');
  if (refBody) {
    refBody.innerHTML = '';
    const { fullYears, partialQuarters } = scoreReferenceDatasets();
    const allScores = [...fullYears, ...partialQuarters];
    for (const sc of allScores) {
      const tr = document.createElement('tr');
      const tdYear = document.createElement('td');
      tdYear.className = 'mono';
      tdYear.textContent = `${isNe ? 'वि.सं.' : 'BS'} ${locDigits(sc.bsYear)}${sc.totalMonths === 3 ? ' (Q1)' : ''}`;

      const tdTier = document.createElement('td');
      tdTier.style.color = 'var(--text-muted)';
      tdTier.textContent = sc.tier;

      const tdMatch = document.createElement('td');
      const perfect = sc.matchedMonths === sc.totalMonths;
      tdMatch.className = `mono ${perfect ? 'status-ok' : 'status-warn'}`;
      tdMatch.textContent = `${locDigits(sc.matchedMonths)}/${locDigits(sc.totalMonths)}`;

      const tdSrc = document.createElement('td');
      tdSrc.style.color = 'var(--text-muted)';
      if (sc.diffs.length === 0) {
        tdSrc.textContent = `${sc.source} · ${isNe ? 'पूर्ण मिलान' : 'Exact match'}`;
      } else {
        const diffText = sc.diffs.map((d) => `${d.month}: ${locDigits(d.engine)} vs ${locDigits(d.reference)}`).join(', ');
        tdSrc.textContent = `${sc.source} · ${s.statusDiff}: ${diffText}`;
      }

      tr.append(tdYear, tdTier, tdMatch, tdSrc);
      refBody.appendChild(tr);
    }
  }
}

function renderDiagnostics() {
  const panel = $('diag-panel');
  const btn = $('run-diag-btn');
  if (!panel || !btn) return;
  btn.disabled = true;
  btn.textContent = 'Running audit…';

  setTimeout(() => {
    try {
      const comp = compareProfiles(2083);
      const bounds = findBoundaryDays(2083, 30, 'Surya-Nepal');
      const sampleDates = [
        { year: 2026, month: 4, day: 14 },
        { year: 2026, month: 6, day: 15 },
        { year: 2026, month: 8, day: 17 },
        { year: 2026, month: 9, day: 17 },
        { year: 2026, month: 10, day: 18 },
        { year: 2026, month: 12, day: 16 },
        { year: 2027, month: 1, day: 15 },
        { year: 2027, month: 3, day: 15 },
      ];
      const ablations = runAblationStudy(sampleDates);

      panel.innerHTML = '';

      const grid = document.createElement('div');
      grid.className = 'sun-row';
      grid.style.paddingTop = '0';
      grid.style.borderTop = 'none';
      grid.style.marginBottom = '18px';

      const kpis = [
        ['Profile tithi diffs', `${comp.tithiDiffCount} / ${comp.totalDays} days`],
        ['Mean / max Moon Δ', `${comp.meanMoonDeltaDeg}° / ${comp.maxMoonDeltaDeg}°`],
        ['Kshaya / Vriddhi / near', `${bounds.tithiEvents.filter((e) => e.kind === 'kshaya').length} / ${bounds.tithiEvents.filter((e) => e.kind === 'vriddhi').length} / ${bounds.tithiEvents.filter((e) => e.kind === 'near-sunrise').length}`],
      ];
      for (const [label, val] of kpis) {
        const box = document.createElement('div');
        const l = document.createElement('div');
        l.className = 'metric-label';
        l.textContent = label;
        const v = document.createElement('div');
        v.className = 'metric-val';
        v.style.fontSize = '16px';
        v.textContent = val;
        box.append(l, v);
        grid.appendChild(box);
      }
      panel.appendChild(grid);

      const kvList = document.createElement('div');
      kvList.className = 'kv-list';
      const rows = [
        ['Nakshatra diffs (BS 2083)', `${comp.nakshatraDiffCount} days`],
        ['Mean Sun Δ (Surya vs Drik)', `${comp.meanSunDeltaDeg}°`],
        ['Month-length diffs (BS 2083)', comp.monthLengthDiffCount === 0 ? 'None' : comp.monthLengthDiffs.map((m) => `${m.month}: ${m.suryaNepal}/${m.modernDrik}`).join(', ')],
        ['Sankrantis ≤30m of boundary', bounds.sankrantiEvents.length === 0 ? 'None' : bounds.sankrantiEvents.map((s) => `${s.bsMonth} (${s.nearBoundary} ${s.nptTime})`).join(', ')],
        ...ablations.map((a) => [a.label, `mean ${a.meanMoonShiftArcsec}″ · max ${a.maxMoonShiftArcsec}″`]),
      ];
      for (const [k, v] of rows) {
        const row = document.createElement('div');
        row.className = 'kv-row';
        const ke = document.createElement('span');
        ke.className = 'kv-key';
        ke.textContent = k;
        const ve = document.createElement('span');
        ve.className = 'kv-val mono';
        ve.style.fontSize = '12px';
        ve.textContent = v;
        row.append(ke, ve);
        kvList.appendChild(row);
      }
      panel.appendChild(kvList);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Re-run live audit (BS 2083)';
    }
  }, 16);
}

function openDrawer(ad) {
  const p = getDayPanchang(ad, state.profile);
  state.inspectedAd = ad;
  $('drawer-title').textContent = `${fmtBsLong(p.bs)} · ${fmtDate(p.ad)}`;

  const ns = p.nepalSambat.value;
  const kshayaText = p.tithi.value.kshayaTithiIndices.length > 0 ? p.tithi.value.kshayaTithiIndices.join(', ') : 'None';

  const customHits = resolveCustomEventsForAdDate(loadCustomEventsStorage(), ad, state.profile, getActiveCity());
  const kv = [
    ['Engine version', `v${VERSION}`],
    ['Profile', p.profile],
    ['Status', p.tithi.status],
    ['Sunrise / Sunset', `${p.sunriseNpt} / ${p.sunsetNpt} NPT (${Math.round(p.dayLengthMinutes)}m)`],
    ['Nepal Sambat', `NS ${ns.year} ${ns.monthName}${ns.isAdhik ? ' (Adhik)' : ''} ${ns.paksha} ${ns.tithiDay}`],
    ['Ayana / Ritu', `${p.ayana} · ${p.ritu.name}`],
    ['Sun / Moon Rashi', `${p.sunRashi.name} / ${p.moonRashi.name}`],
    ['Sun longitude', `${p.sunLongitude.toFixed(4)}° sidereal`],
    ['Moon longitude', `${p.moonLongitude.toFixed(4)}° sidereal`],
    ['Rahu / Ketu', `${p.rahuLongitude.toFixed(2)}° / ${p.ketuLongitude.toFixed(2)}°`],
    ['Tithi flags', `Vriddhi: ${p.tithi.value.isVriddhi ? 'Yes' : 'No'} · Kshaya: ${kshayaText}`],
    ['Tithi end (ghadi-pala)', `${p.tithi.value.endsAt} NPT (${fmtGp(p.tithi.value.endsAtGhadiPala)})`],
    ['Brahma Muhurta', `${p.muhurta.brahmaMuhurta.startNpt}–${p.muhurta.brahmaMuhurta.endNpt}`],
    ['Abhijit Muhurta', `${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt}`],
    ['Rahu Kaal', `${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}`],
    ['Yamaganda / Gulika', `${p.muhurta.yamaganda.startNpt}–${p.muhurta.yamaganda.endNpt} / ${p.muhurta.gulikaKaal.startNpt}–${p.muhurta.gulikaKaal.endNpt}`],
    ['Tithi rule', p.tithi.rule],
    ['Lunar month', `${p.lunarMonth.value.name} (${p.lunarMonth.value.isAdhik ? 'Adhik' : 'Regular'})`],
    ['Custom Days', customHits.length > 0 ? customHits.map((c) => `${c.title} (${c.ruleSummary})`).join(' · ') : 'None on this date'],
    ['Source', p.tithi.source],
    ['Confidence', `${Math.round(p.tithi.confidence * 100)}%`],
    ['Profile comparison', p.profileNote || '—'],
  ];

  const kvWrap = $('drawer-kv');
  kvWrap.innerHTML = '';
  for (const [k, v] of kv) {
    const row = document.createElement('div');
    row.className = 'kv-row';
    const ke = document.createElement('span');
    ke.className = 'kv-key';
    ke.textContent = k;
    const ve = document.createElement('span');
    ve.className = 'kv-val mono';
    ve.style.fontSize = '12px';
    ve.textContent = v;
    row.append(ke, ve);
    kvWrap.appendChild(row);
  }

  const payload = {
    version: VERSION,
    bs: p.bs,
    ad: p.ad,
    profile: p.profile,
    sunriseNpt: p.sunriseNpt,
    sunsetNpt: p.sunsetNpt,
    dayLengthMinutes: p.dayLengthMinutes,
    nepalSambat: p.nepalSambat,
    ayana: p.ayana,
    ritu: p.ritu,
    sunRashi: p.sunRashi,
    moonRashi: p.moonRashi,
    rahuLongitude: p.rahuLongitude,
    ketuLongitude: p.ketuLongitude,
    muhurta: p.muhurta,
    tithi: p.tithi,
    nakshatra: p.nakshatra,
    yoga: p.yoga,
    karana: p.karana,
    lunarMonth: p.lunarMonth,
  };
  state.lastProofJson = JSON.stringify(payload, null, 2);
  $('drawer-json').textContent = state.lastProofJson;

  $('proof-drawer').classList.add('open');
  $('drawer-backdrop').classList.add('open');
  $('proof-drawer').setAttribute('aria-hidden', 'false');
}

function closeDrawer() {
  $('proof-drawer').classList.remove('open');
  $('drawer-backdrop').classList.remove('open');
  $('proof-drawer').setAttribute('aria-hidden', 'true');
}

function appendKv(container, rows) {
  container.innerHTML = '';
  for (const [k, v, cls] of rows) {
    const row = document.createElement('div');
    row.className = 'kv-row';
    const ke = document.createElement('span');
    ke.className = 'kv-key';
    ke.textContent = k;
    const ve = document.createElement('span');
    ve.className = `kv-val mono${cls ? ` ${cls}` : ''}`;
    ve.style.fontSize = '12px';
    ve.textContent = v;
    row.append(ke, ve);
    container.appendChild(row);
  }
}

function renderSky() {
  populateCitySelectors();
  const obs = getGlobalCityById(state.skyObserverId);
  const ad = state.skyAd || state.todayNpt.ad;
  const dateInput = $('sky-date-input');
  if (dateInput && dateInput.value !== fmtDate(ad)) dateInput.value = fmtDate(ad);

  const { sunriseJdUtc } = computeSunriseSunsetUtc(ad, obs.latDeg, obs.lonDeg);
  const altProfile = state.profile === 'Surya-Nepal' ? 'Modern-Drik' : 'Surya-Nepal';
  const chart = computeNavagrahaChart(sunriseJdUtc, state.profile, obs);
  const altChart = computeNavagrahaChart(sunriseJdUtc, altProfile, obs);
  const sunCmp = compareSunrises(ad, obs);
  const p = getDayPanchang(ad, state.profile);

  $('sky-meta-line').textContent = `${obs.latDeg.toFixed(2)}°N, ${obs.lonDeg.toFixed(2)}°E · LST ${chart.lstDeg.toFixed(1)}°`;
  $('sky-lagna').textContent = `${chart.lagnaRashi.name}`;
  $('sky-lagna-deg').textContent = `${chart.lagnaRashi.degreeInSign.toFixed(2)}° (${chart.lagnaRashi.nameNe})`;
  $('sky-lagna-d9').textContent = chart.lagnaNavamsha.name;
  $('sky-mc').textContent = `MC ${chart.mcSiderealDeg.toFixed(1)}°`;
  $('sky-ayanamsa').textContent = `${chart.ayanamsaDeg.toFixed(3)}°`;
  $('sky-deltat').textContent = `ΔT ${chart.deltaTSeconds.toFixed(1)}s`;

  appendKv($('sky-sunrise-cmp'), [
    ['Modern (-0.833°)', `${sunCmp.modernSunriseNpt} / ${sunCmp.modernSunsetNpt} NPT`],
    ['Classical Surya', `${sunCmp.classicalSunriseNpt} / ${sunCmp.classicalSunsetNpt} NPT`],
    ['Sunrise Δ / Sunset Δ', `${sunCmp.sunriseDiffSeconds}s / ${sunCmp.sunsetDiffSeconds}s`],
    ['Charakhanda / Deshantara', `${sunCmp.charakhandaMin}m / ${sunCmp.deshantaraMin}m`],
  ]);

  const gBody = $('graha-tbody');
  gBody.innerHTML = '';
  for (let i = 0; i < chart.grahas.length; i++) {
    const g = chart.grahas[i];
    const altG = altChart.grahas[i];
    const delta = signedDiffDeg(g.siderealLonDeg, altG.siderealLonDeg);

    const tr = document.createElement('tr');
    const tdName = document.createElement('td');
    const strong = document.createElement('strong');
    strong.textContent = g.id;
    const ne = document.createElement('div');
    ne.style.fontSize = '11px';
    ne.style.color = 'var(--text-muted)';
    ne.textContent = g.nameNe;
    tdName.append(strong, ne);

    const tdLon = document.createElement('td');
    tdLon.className = 'mono';
    tdLon.textContent = `${g.siderealLonDeg.toFixed(2)}°`;

    const tdDel = document.createElement('td');
    tdDel.className = 'mono';
    tdDel.style.color = 'var(--text-muted)';
    tdDel.textContent = `${delta >= 0 ? '+' : ''}${delta.toFixed(2)}°`;

    const tdRashi = document.createElement('td');
    tdRashi.textContent = `${g.rashi.name} ${g.rashi.degreeInSign.toFixed(1)}°`;

    const tdD9 = document.createElement('td');
    tdD9.style.color = 'var(--text-muted)';
    tdD9.textContent = g.navamsha.name;

    const tdNak = document.createElement('td');
    tdNak.textContent = `${g.nakshatra.name} · P${g.nakshatra.pada}`;

    const flags = [];
    if (g.isRetrograde) flags.push('R');
    if (g.isCombust) flags.push('Combust');
    const tdMot = document.createElement('td');
    tdMot.className = `mono ${g.isRetrograde ? 'status-warn' : ''}`;
    tdMot.textContent = `${g.dailyMotionDeg >= 0 ? '+' : ''}${g.dailyMotionDeg.toFixed(2)}°/d${flags.length ? ` · ${flags.join(', ')}` : ''}`;

    const tdDig = document.createElement('td');
    tdDig.className = g.dignity === 'Exalted' || g.dignity === 'Own' ? 'status-ok' : g.dignity === 'Debilitated' ? 'status-err' : '';
    tdDig.textContent = g.dignity;

    tr.append(tdName, tdLon, tdDel, tdRashi, tdD9, tdNak, tdMot, tdDig);
    gBody.appendChild(tr);
  }

  if (!state.lastCinaDossier) {
    runBirthRecordTool(false);
  } else {
    renderActiveKundaliSvg();
  }

  // Eclipse predictor (with local visibility, Besselian gamma, C1–C4 contacts & Sutak Kaal)
  const eYearInput = $('eclipse-year-input');
  if (eYearInput) eYearInput.value = String(state.eclipseYear);
  const eclipses = findEclipsesInYear(state.eclipseYear, obs);
  state.lastEclipses = eclipses;
  const eBody = $('eclipse-tbody');
  eBody.innerHTML = '';
  for (let idx = 0; idx < eclipses.length; idx++) {
    const ev = eclipses[idx];
    const tr = document.createElement('tr');
    tr.style.cursor = 'pointer';
    const magObs = ev.obscurationPct !== undefined ? `${ev.magnitude.toFixed(3)} / ${ev.obscurationPct.toFixed(1)}%` : ev.magnitude.toFixed(3);
    const contactStr = ev.contactStartNpt
      ? `${ev.contactStartNpt}–${ev.contactEndNpt}${ev.c2Npt && ev.c3Npt ? ` (C2–C3 ${ev.c2Npt}–${ev.c3Npt})` : ''}`
      : '--';
    const cells = [
      [`${fmtDate(ev.nptDate)} ${ev.nptTime}`, 'mono'],
      [`${ev.kind === 'solar' ? 'Solar' : 'Lunar'} · ${ev.phaseType}`, ''],
      [magObs, 'mono'],
      [ev.visibleLocally ? `Yes (${ev.bodyAltitudeDeg}°)` : `No (${ev.bodyAltitudeDeg}°)`, ev.visibleLocally ? 'status-ok' : ''],
      [contactStr, 'mono'],
      [ev.sutakStartNpt ? `${ev.sutakStartNpt}–${ev.sutakEndNpt}` : 'N/A', 'mono'],
      [ev.suryaAgrees ? 'Agree' : `Diff (${ev.suryaMoonLatDeg.toFixed(2)}°)`, ev.suryaAgrees ? 'status-ok' : 'status-warn'],
    ];
    for (const [text, cls] of cells) {
      const td = document.createElement('td');
      if (cls) td.className = cls;
      td.textContent = text;
      tr.appendChild(td);
    }
    tr.addEventListener('click', () => {
      state.selectedEclipseIndex = idx;
      renderNepalEclipseMap(state.lastEclipses);
    });
    eBody.appendChild(tr);
  }
  renderNepalEclipseMap(eclipses);

  // Choghadiya Day / Night / Hora 24h
  if (state.slotMode === 'hora') {
    const horas = computeHora(ad, obs);
    appendKv(
      $('choghadiya-list'),
      horas.slice(0, 12).map((h) => [`#${h.index} ${h.ruler} (${h.period})`, `${h.startNpt}–${h.endNpt}`, ''])
    );
  } else {
    const chog = computeChoghadiya(ad, obs).filter((c) => c.period === state.slotMode);
    appendKv(
      $('choghadiya-list'),
      chog.map((c) => [
        `${c.name} (${c.ruler})`,
        `${c.startNpt}–${c.endNpt}`,
        c.quality === 'auspicious' ? 'status-ok' : c.quality === 'inauspicious' ? 'status-warn' : '',
      ])
    );
  }

  // Vimshottari Dasha & Moon Shodashvarga (D1–D60)
  const moonG = chart.grahas.find((g) => g.id === 'Moon');
  if (moonG) {
    const dasha = computeVimshottariDasha(moonG.siderealLonDeg, ad, state.dashaMode);
    $('dasha-head-note').textContent = `Nakshatra: ${dasha.birthNakshatra} (${dasha.birthNakshatraLord}) · ${state.dashaMode}`;
    appendKv(
      $('dasha-list'),
      dasha.mahadashas.map((m) => [
        `${m.lord} (${m.years}y)`,
        `${fmtDate(m.startAd)} → ${fmtDate(m.endAd)}`,
        '',
      ])
    );
    const svStrip = $('shodashvarga-strip');
    if (svStrip) {
      svStrip.innerHTML = '';
      const sv = computeShodashvarga(moonG.siderealLonDeg);
      for (const [div, info] of Object.entries(sv)) {
        const box = document.createElement('div');
        box.className = 'f-box';
        const dEl = document.createElement('div');
        dEl.className = 'f-m mono';
        dEl.textContent = div;
        const rEl = document.createElement('div');
        rEl.className = 'f-v';
        rEl.style.fontSize = '12px';
        rEl.textContent = info.rashiName.slice(0, 6);
        const nEl = document.createElement('div');
        nEl.className = 'f-ref';
        nEl.textContent = info.rashiNameNe;
        box.append(dEl, rEl, nEl);
        svStrip.appendChild(box);
      }
    }
  }

  // Special yogas
  const yogas = evaluateSpecialYogas(
    p.vara.index,
    p.tithi.value.index,
    p.nakshatra.value.index,
    p.karana.value.name
  );
  const yStrip = $('special-yogas-strip');
  yStrip.textContent =
    yogas.length === 0
      ? 'No major weekday/nakshatra special yogas triggered at sunrise.'
      : yogas.map((y) => `${y.name} (${y.kind}): ${y.rule}`).join(' · ');

  // 3-way profile diff + Hijri
  const diffKv = $('three-way-diff-kv');
  if (diffKv) {
    diffKv.innerHTML = '';
    const d3 = compareDayAcrossProfiles(ad);
    const hijri = computeHijriDate(ad);
    appendKv(diffKv, [
      ['Surya-Nepal', `${fmtDate(d3.bs['Surya-Nepal'])} BS · ${d3.tithi['Surya-Nepal']}`, ''],
      ['Ketaki-Nepal', `${fmtDate(d3.bs['Ketaki-Nepal'])} BS · ${d3.tithi['Ketaki-Nepal']}`, ''],
      ['Modern-Drik', `${fmtDate(d3.bs['Modern-Drik'])} BS · ${d3.tithi['Modern-Drik']}`, ''],
      ['Moon Δ (S-K / K-D / S-D)', `${d3.moonDeltaSuryaKetakiDeg}° / ${d3.moonDeltaKetakiDrikDeg}° / ${d3.moonDeltaSuryaDrikDeg}°`, ''],
      ['All tithis agree', d3.allTithisAgree ? 'Yes' : 'Split at sunrise', d3.allTithisAgree ? 'status-ok' : 'status-warn'],
      ['Hijri (tabular ±1d)', `${hijri.year}-${pad(hijri.month)}-${pad(hijri.day)} (${hijri.monthName})`, ''],
    ]);
  }

  // Ashtakavarga (337 bindu invariant)
  const avStrip = $('ashtakavarga-strip');
  if (avStrip) {
    avStrip.innerHTML = '';
    const av = computeAshtakavarga(chart);
    const rShort = ['Me', 'Vr', 'Mi', 'Ka', 'Si', 'Kn', 'Tu', 'Vs', 'Dh', 'Mk', 'Ku', 'Mn'];
    av.sarvashtakavarga.forEach((val, idx) => {
      const box = document.createElement('div');
      box.className = 'f-box';
      const mEl = document.createElement('div');
      mEl.className = 'f-m mono';
      mEl.textContent = rShort[idx];
      const vEl = document.createElement('div');
      vEl.className = `f-v mono${val >= 30 ? ' status-ok' : val <= 24 ? ' status-warn' : ''}`;
      vEl.textContent = String(val);
      box.append(mEl, vEl);
      avStrip.appendChild(box);
    });
  }

  // Shadbala (Rupas)
  const shadEl = $('shadbala-list');
  if (shadEl) {
    shadEl.innerHTML = '';
    appendKv(
      shadEl,
      computeShadbala(chart).map((s) => [
        s.planet,
        `${s.totalRupas} / ${s.requiredRupas} Rupas`,
        s.meetsMinimum ? 'status-ok' : 'status-warn',
      ])
    );
  }

  // Combustion (Asta / Udaya)
  const combEl = $('combustion-list');
  if (combEl) {
    combEl.innerHTML = '';
    const srJd = computeSunriseSunsetUtc(ad, obs.latDeg, obs.lonDeg, { elevationM: obs.elevationM }).sunriseJdUtc;
    appendKv(
      combEl,
      getCombustionStatuses(srJd, state.profile).map((c) => [
        `${c.id} (${c.elongationFromSunDeg}°)`,
        c.statusLabel,
        c.isCombust ? 'status-warn' : 'status-ok',
      ])
    );
  }
}

function renderMuhurats() {
  const el = $('muhurat-list');
  if (!el) return;
  el.innerHTML = '';
  const type = $('muhurat-type-select')?.value || 'bibaha';
  const list = findMuhurats(state.festYear, type, state.profile, 8);
  if (list.length === 0) {
    appendKv(el, [['No hits', `No ${type} dates matched in BS ${state.festYear}`, 'status-warn']]);
    return;
  }
  appendKv(
    el,
    list.map((m) => [
      `${BS_MONTH_NAMES[m.bs.month - 1]} ${m.bs.day}, ${m.bs.year} (${m.vara.slice(0, 3)})`,
      `${m.nakshatraName} · ${m.score}`,
      'status-ok',
    ])
  );
}

function renderGunMilan() {
  const el = $('gm-result-list');
  if (!el) return;
  el.innerHTML = '';
  const boy = parseFloat($('gm-boy-deg')?.value || '45.2');
  const girl = parseFloat($('gm-girl-deg')?.value || '112.8');
  const r = computeGunMilan(boy, girl);
  appendKv(el, [
    ['Total score', `${r.totalScore} / ${r.maxScore} (${r.verdict})`, r.totalScore >= 21 ? 'status-ok' : 'status-warn'],
    ...r.kootas.map((k) => [k.name, `${k.score} / ${k.maxPoints}`, '']),
    ...(r.cancellations.length ? [['Cancellation', r.cancellations.join('; '), 'status-ok']] : []),
  ]);
}

function getKundaliChartData() {
  const dossier = state.lastCinaDossier;
  if (!dossier) return null;
  const abbr = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
  const bySign = Array.from({ length: 12 }, () => []);

  if (state.kundaliVarga === 'd9') {
    const lagnaItem = dossier.chartD9.find((p) => p.id === 'Lagna');
    const lagnaIdx = lagnaItem ? lagnaItem.rashiIndex : dossier.chartD1.lagnaNavamsha.index;
    for (const item of dossier.chartD9) {
      if (item.id === 'Lagna') continue;
      bySign[item.rashiIndex].push(`${abbr[item.id]}${item.isRetrograde ? 'R' : ''}`);
    }
    return { title: `Navamsha D9 (${state.kundaliStyle === 'north' ? 'North-Indian' : 'South-Indian'})`, lagnaIdx, bySign };
  }

  const lagnaIdx = state.kundaliVarga === 'chandra' ? dossier.chandraLagnaIndex : dossier.chartD1.lagnaRashi.index;
  for (const g of dossier.chartD1.grahas) {
    bySign[g.rashi.index].push(`${abbr[g.id]}${g.isRetrograde ? 'R' : ''}`);
  }
  const vLabel = state.kundaliVarga === 'chandra' ? 'Chandra Kundali' : 'Janam Patri D1';
  return { title: `${vLabel} (${state.kundaliStyle === 'north' ? 'North-Indian' : 'South-Indian'})`, lagnaIdx, bySign };
}

function renderActiveKundaliSvg() {
  const data = getKundaliChartData();
  if (!data) return;
  if ($('kundali-card-title')) $('kundali-card-title').textContent = data.title;
  renderKundaliSvg(data.lagnaIdx, data.bySign, state.kundaliStyle);
}

function renderKundaliSvg(lagnaIdx, bySign, style = 'north') {
  const svg = $('kundali-svg');
  if (!svg) return;
  const ns = 'http://www.w3.org/2000/svg';
  svg.innerHTML = '';

  const add = (tag, attrs, text) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    svg.appendChild(el);
  };

  if (style === 'south') {
    const signBoxes = [
      [1, 0], [2, 0], [3, 0], [3, 1],
      [3, 2], [3, 3], [2, 3], [1, 3],
      [0, 3], [0, 2], [0, 1], [0, 0],
    ]; // Mesha=0 at col 1,row 0 clockwise around perimeter (Meena=11 at col 0,row 0)
    const rShort = ['Me', 'Vr', 'Mi', 'Ka', 'Si', 'Kn', 'Tu', 'Vs', 'Dh', 'Mk', 'Ku', 'Mn'];
    const cell = 75;
    add('rect', { x: 10, y: 10, width: 300, height: 300, fill: 'var(--bg)', stroke: 'var(--border-strong)', 'stroke-width': 1.5 });
    for (let rIdx = 0; rIdx < 12; rIdx++) {
      const [col, row] = signBoxes[rIdx];
      const x = 10 + col * cell;
      const y = 10 + row * cell;
      const isAsc = rIdx === lagnaIdx;
      add('rect', {
        x,
        y,
        width: cell,
        height: cell,
        fill: isAsc ? 'var(--accent-soft)' : 'transparent',
        stroke: isAsc ? 'var(--accent)' : 'var(--border-strong)',
        'stroke-width': isAsc ? 1.5 : 1,
      });
      add('text', { x: x + 6, y: y + 14, fill: 'var(--text-dim)', 'font-size': 9.5, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, `${rIdx + 1}·${rShort[rIdx]}`);
      if (isAsc) {
        add('text', { x: x + cell - 6, y: y + 14, 'text-anchor': 'end', fill: 'var(--accent)', 'font-size': 9.5, 'font-weight': '700', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, 'ASC');
      }
      const occ = bySign[rIdx] || [];
      if (occ.length > 0) {
        add('text', { x: x + cell / 2, y: y + 43, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 10.5, 'font-weight': '600', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, occ.slice(0, 3).join(' '));
        if (occ.length > 3) {
          add('text', { x: x + cell / 2, y: y + 58, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 10.5, 'font-weight': '600', 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, occ.slice(3).join(' '));
        }
      }
    }
    add('text', { x: 160, y: 155, 'text-anchor': 'middle', fill: 'var(--text-muted)', 'font-size': 12, 'font-weight': '600' }, 'चिना · Kundali');
    add('text', { x: 160, y: 173, 'text-anchor': 'middle', fill: 'var(--text-dim)', 'font-size': 10, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, state.profile);
    return;
  }

  // Outer square, diagonals, inner diamond (classic North-Indian / Nepali Patri)
  add('rect', { x: 10, y: 10, width: 300, height: 300, fill: 'var(--bg)', stroke: 'var(--border-strong)', 'stroke-width': 1.5 });
  add('line', { x1: 10, y1: 10, x2: 310, y2: 310, stroke: 'var(--border)', 'stroke-width': 1.2 });
  add('line', { x1: 310, y1: 10, x2: 10, y2: 310, stroke: 'var(--border)', 'stroke-width': 1.2 });
  add('polygon', { points: '160,10 310,160 160,310 10,160', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.3, 'stroke-opacity': 0.85 });

  // Fixed house center coordinates (House 1 = top center diamond)
  const housePos = [
    [160, 86], [85, 48], [46, 86], [85, 160],
    [46, 234], [85, 272], [160, 234], [235, 272],
    [274, 234], [235, 160], [274, 86], [235, 48],
  ];

  for (let h = 0; h < 12; h++) {
    const rIdx = (lagnaIdx + h) % 12;
    const [cx, cy] = housePos[h];
    const occupants = bySign[rIdx] || [];
    add('text', {
      x: cx,
      y: cy - 12,
      'text-anchor': 'middle',
      fill: 'var(--text-dim)',
      'font-size': '10',
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    }, `${rIdx + 1}`);
    if (h === 0) {
      add('text', {
        x: cx,
        y: cy + 2,
        'text-anchor': 'middle',
        fill: 'var(--accent)',
        'font-size': '10',
        'font-weight': '600',
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      }, 'ASC');
    }
    if (occupants.length > 0) {
      add('text', {
        x: cx,
        y: cy + (h === 0 ? 16 : 6),
        'text-anchor': 'middle',
        fill: 'var(--text)',
        'font-size': '11',
        'font-weight': '600',
        'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      }, occupants.join(' '));
    }
  }
}

function renderNepalEclipseMap(eclipses) {
  const svg = $('nepal-eclipse-svg');
  const sel = $('nepal-eclipse-select');
  const caption = $('nepal-eclipse-caption');
  if (!svg || !sel || !caption) return;

  sel.innerHTML = '';
  eclipses.forEach((ev, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = `${fmtDate(ev.nptDate)} · ${ev.kind === 'solar' ? 'Solar' : 'Lunar'} (${ev.phaseType})`;
    sel.appendChild(opt);
  });
  if (eclipses.length > 0) {
    if (state.selectedEclipseIndex >= eclipses.length) state.selectedEclipseIndex = 0;
    sel.value = String(state.selectedEclipseIndex);
  }
  const ev = eclipses[state.selectedEclipseIndex];
  const obs = OBSERVER_PRESETS.find((o) => o.id === state.skyObserverId) || OBSERVER_PRESETS[0];

  const ns = 'http://www.w3.org/2000/svg';
  svg.innerHTML = '';
  const mk = (tag, attrs, text, parent = svg) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text !== undefined) el.textContent = text;
    parent.appendChild(el);
    return el;
  };

  // Lon 79.8–88.6°E -> x 22–518, Lat 26.1–30.7°N -> y 222–22
  const proj = (lon, lat) => [
    22 + ((lon - 79.8) / (88.6 - 79.8)) * 496,
    222 - ((lat - 26.1) / (30.7 - 26.1)) * 200,
  ];

  // Simplified Nepal international border outline
  const border = [
    [80.06, 30.18], [80.42, 30.22], [80.95, 30.15], [81.65, 30.40], [82.35, 29.95],
    [83.10, 29.52], [83.95, 29.22], [84.55, 28.60], [85.35, 28.35], [86.05, 28.18],
    [86.92, 27.99], [87.60, 27.85], [88.18, 27.78], [88.18, 26.65], [88.00, 26.35],
    [87.25, 26.40], [86.50, 26.58], [85.85, 26.68], [85.10, 26.75], [84.45, 27.02],
    [83.85, 27.38], [83.25, 27.45], [82.65, 27.68], [81.90, 27.92], [81.15, 28.18],
    [80.50, 28.55], [80.08, 28.88], [80.12, 29.55],
  ];
  const polyPts = border.map(([lo, la]) => {
    const [x, y] = proj(lo, la);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const defs = mk('defs', {});
  const clip = mk('clipPath', { id: 'nepal-clip' }, undefined, defs);
  mk('polygon', { points: polyPts }, undefined, clip);

  // Graticule
  for (const lat of [27, 28, 29, 30]) {
    const [, y] = proj(80, lat);
    mk('line', { x1: 22, y1: y.toFixed(1), x2: 518, y2: y.toFixed(1), stroke: 'var(--border)', 'stroke-width': 0.8, 'stroke-dasharray': '2 4' });
    mk('text', { x: 6, y: (y + 3).toFixed(1), fill: 'var(--text-dim)', 'font-size': 8.5, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, `${lat}°`);
  }
  for (const lon of [81, 83, 85, 87]) {
    const [x] = proj(lon, 26.1);
    mk('line', { x1: x.toFixed(1), y1: 18, x2: x.toFixed(1), y2: 224, stroke: 'var(--border)', 'stroke-width': 0.8, 'stroke-dasharray': '2 4' });
    mk('text', { x: x.toFixed(1), y: 237, 'text-anchor': 'middle', fill: 'var(--text-dim)', 'font-size': 8.5, 'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }, `${lon}°E`);
  }

  // Country fill
  mk('polygon', { points: polyPts, fill: 'var(--surface-elev)', stroke: 'var(--border-strong)', 'stroke-width': 1.5 });

  // Eclipse shadow / visibility overlay clipped to Nepal
  if (ev && ev.visibleLocally) {
    const obsFrac = Math.min(1, Math.max(0.15, (ev.obscurationPct ?? ev.magnitude * 100) / 100));
    const fillColor = ev.kind === 'solar' ? 'var(--accent)' : 'var(--err)';
    mk('polygon', { points: polyPts, fill: fillColor, 'fill-opacity': (0.12 + obsFrac * 0.28).toFixed(2), 'clip-path': 'url(#nepal-clip)' });
  }

  // Plot central path segment if solar eclipse sample passes near Nepal
  if (ev && ev.kind === 'solar' && Array.isArray(ev.pathSample) && ev.pathSample.length > 1) {
    const nearPts = ev.pathSample
      .filter((pt) => pt.lonDeg >= 78 && pt.lonDeg <= 90 && pt.latDeg >= 24 && pt.latDeg <= 32)
      .map((pt) => {
        const [x, y] = proj(pt.lonDeg, pt.latDeg);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
    if (nearPts.length >= 2) {
      mk('polyline', {
        points: nearPts.join(' '),
        fill: 'none',
        stroke: 'var(--err)',
        'stroke-width': 3,
        'stroke-opacity': 0.85,
        'clip-path': 'url(#nepal-clip)',
      });
    }
  }

  // Clickable Nepal district markers (all 77 districts clickable; labels for key regional anchors + active selection)
  const labelHubIds = new Set(['kathmandu', 'pokhara', 'biratnagar', 'janakpur', 'lumbini', 'nepalgunj', 'dhangadhi', 'jumla', 'jomsom', 'ebc', 'taplejung', 'ilam', state.skyObserverId]);
  const nepalPresets = [...loadCustomCities(), ...OBSERVER_PRESETS].filter((o) => Math.abs(o.tzOffsetHours - 5.75) < 0.01);
  for (const city of nepalPresets) {
    const [cx, cy] = proj(city.lonDeg, city.latDeg);
    const active = city.id === state.skyObserverId;
    const isHub = labelHubIds.has(city.id);
    const g = mk('g', { style: 'cursor:pointer;' });
    const title = document.createElementNS(ns, 'title');
    title.textContent = `${city.name} · ${city.latDeg.toFixed(2)}°N, ${city.lonDeg.toFixed(2)}°E · ${city.elevationM ?? 0}m`;
    g.appendChild(title);

    if (active) {
      mk('circle', { cx: cx.toFixed(1), cy: cy.toFixed(1), r: 10, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 1.5, 'stroke-opacity': 0.8 }, undefined, g);
    }
    mk('circle', {
      cx: cx.toFixed(1),
      cy: cy.toFixed(1),
      r: active ? 4.8 : isHub ? 3.5 : 2.1,
      fill: active ? 'var(--accent)' : isHub ? 'var(--text)' : 'var(--text-dim)',
      stroke: 'var(--bg)',
      'stroke-width': isHub || active ? 1.1 : 0.6,
    }, undefined, g);

    if (isHub) {
      const shortName = city.name.split(' (')[0].split(' /')[0];
      const dy = city.id === 'janakpur' || city.id === 'lumbini' ? 14 : -7;
      mk('text', {
        x: cx.toFixed(1),
        y: (cy + dy).toFixed(1),
        'text-anchor': 'middle',
        fill: active ? 'var(--accent)' : 'var(--text-muted)',
        'font-size': active ? 9.5 : 8,
        'font-weight': active ? '600' : '500',
        'font-family': 'system-ui, -apple-system, Segoe UI, Noto Sans Devanagari, sans-serif',
      }, shortName, g);
    }

    g.addEventListener('click', () => {
      syncSelectedCity(city.id, false);
      renderSky();
      showToast(`Observer: ${city.name}`);
    });
  }

  if (!ev) {
    caption.textContent = `No eclipses found in ${state.eclipseYear} AD.`;
    return;
  }
  const bits = [
    `${fmtDate(ev.nptDate)} ${ev.nptTime} NPT`,
    `${ev.kind === 'solar' ? 'Solar' : 'Lunar'} (${ev.phaseType})`,
    `Mag ${ev.magnitude.toFixed(3)}`,
  ];
  if (ev.obscurationPct !== undefined) bits.push(`Obs ${ev.obscurationPct.toFixed(1)}%`);
  if (ev.gamma !== undefined) bits.push(`γ=${ev.gamma.toFixed(3)}`);
  if (ev.c2Npt && ev.c3Npt) bits.push(`C2–C3 ${ev.c2Npt}–${ev.c3Npt}`);
  bits.push(`${obs.name}: ${ev.visibleLocally ? `Visible (alt ${ev.bodyAltitudeDeg}°)` : `Below horizon (alt ${ev.bodyAltitudeDeg}°)`}`);
  caption.textContent = bits.join(' · ');
}

function sanitizeSavedCharts(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const item of list.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : '';
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 80) : '';
    if (!id || !label || seen.has(id)) continue;
    seen.add(id);
    out.push({ ...item, id, label });
  }
  return out;
}

function loadSavedCharts() {
  const raw = safeStorageGet(CHARTS_STORAGE_KEY);
  if (!raw) return [];
  try {
    return sanitizeSavedCharts(JSON.parse(raw));
  } catch {
    return [];
  }
}

function saveSavedCharts(list) {
  return safeStorageSet(CHARTS_STORAGE_KEY, JSON.stringify(list));
}

function renderSavedCharts() {
  const box = $('saved-charts-list');
  if (!box) return;
  box.innerHTML = '';
  const list = loadSavedCharts();
  if (list.length === 0) {
    const empty = document.createElement('div');
    empty.style.fontSize = '12px';
    empty.style.color = 'var(--text-dim)';
    empty.textContent = 'No saved charts yet on this device. Enter a BS birth date & ghadi-pala, add a label, and click Save.';
    box.appendChild(empty);
    return;
  }

  for (const item of list) {
    const row = document.createElement('div');
    row.className = 'saved-chart-row';

    const info = document.createElement('div');
    info.style.minWidth = '0';
    const title = document.createElement('div');
    title.style.fontWeight = '600';
    title.style.color = 'var(--text)';
    title.textContent = item.label;
    const meta = document.createElement('div');
    meta.className = 'mono';
    meta.style.fontSize = '11px';
    meta.style.color = 'var(--text-muted)';
    meta.textContent = `${item.bs.year}-${pad(item.bs.month)}-${pad(item.bs.day)} · ${item.ghadi}g ${pad(item.pala)}p · ${item.lagnaName} · Moon ${Number(item.moonLonDeg).toFixed(1)}°`;
    info.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'saved-chart-actions';
    const mkBtn = (label, onClick) => {
      const b = document.createElement('button');
      b.className = 'mini-btn';
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };

    actions.append(
      mkBtn('Load', () => {
        $('birth-bs-y').value = String(item.bs.year);
        $('birth-bs-m').value = String(item.bs.month);
        $('birth-bs-d').value = String(item.bs.day);
        $('birth-ghadi').value = String(item.ghadi);
        $('birth-pala').value = String(item.pala);
        if (item.dashaMode && $('dasha-mode-select')) {
          state.dashaMode = item.dashaMode;
          $('dasha-mode-select').value = item.dashaMode;
        }
        if (item.observerId && OBSERVER_PRESETS.some((o) => o.id === item.observerId)) {
          state.skyObserverId = item.observerId;
          const obsSel = $('sky-observer-select');
          if (obsSel) obsSel.value = item.observerId;
        }
        runBirthRecordTool();
        showToast(`Loaded "${item.label}"`);
      }),
      mkBtn('Groom', () => {
        const inp = $('gm-boy-deg');
        if (inp) inp.value = Number(item.moonLonDeg).toFixed(2);
        renderGunMilan();
        showToast(`Set Groom Moon: ${item.label}`);
      }),
      mkBtn('Bride', () => {
        const inp = $('gm-girl-deg');
        if (inp) inp.value = Number(item.moonLonDeg).toFixed(2);
        renderGunMilan();
        showToast(`Set Bride Moon: ${item.label}`);
      }),
      mkBtn('Del', () => {
        const next = loadSavedCharts().filter((c) => c.id !== item.id);
        saveSavedCharts(next);
        renderSavedCharts();
        showToast(`Deleted "${item.label}"`);
      })
    );

    row.append(info, actions);
    box.appendChild(row);
  }
  populateProfileMatchSelectors(list);
  populateHoroscopeProfileSelect(list);
}

function populateProfileMatchSelectors(list = loadSavedCharts()) {
  const selA = $('gm-profile-a');
  const selB = $('gm-profile-b');
  if (!selA || !selB) return;
  const prevA = selA.value;
  const prevB = selB.value;
  selA.innerHTML = '';
  selB.innerHTML = '';
  if (list.length === 0) {
    for (const sel of [selA, selB]) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = state.lang === 'ne' ? 'पहिले चिना सुरक्षित गर्नुहोस्' : 'Save 2 Cina charts first…';
      sel.appendChild(opt);
    }
    return;
  }
  list.forEach((item, idx) => {
    const label = `${item.label} (${item.lagnaName})`;
    const optA = document.createElement('option');
    optA.value = item.id;
    optA.textContent = label;
    selA.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = item.id;
    optB.textContent = label;
    selB.appendChild(optB);
    if (idx === 0 && !prevA) selA.value = item.id;
    if (idx === Math.min(1, list.length - 1) && !prevB) selB.value = item.id;
  });
  if (prevA && list.some((c) => c.id === prevA)) selA.value = prevA;
  if (prevB && list.some((c) => c.id === prevB)) selB.value = prevB;
}

function runProfileMatchTool() {
  const list = loadSavedCharts();
  const idA = $('gm-profile-a')?.value;
  const idB = $('gm-profile-b')?.value;
  const itemA = list.find((c) => c.id === idA);
  const itemB = list.find((c) => c.id === idB);
  if (!itemA || !itemB) {
    showToast('Save at least 1–2 Cina charts in the library first');
    return;
  }
  const custom = loadCustomCities();
  const dA = generateCinaDossier({
    mode: 'bs-ghadi',
    name: itemA.label,
    bs: itemA.bs,
    ghadi: itemA.ghadi,
    pala: itemA.pala,
    observer: getGlobalCityById(itemA.observerId || 'kathmandu', custom),
    profile: state.profile,
    dashaYearMode: itemA.dashaMode || 'solar',
  });
  const dB = generateCinaDossier({
    mode: 'bs-ghadi',
    name: itemB.label,
    bs: itemB.bs,
    ghadi: itemB.ghadi,
    pala: itemB.pala,
    observer: getGlobalCityById(itemB.observerId || 'kathmandu', custom),
    profile: state.profile,
    dashaYearMode: itemB.dashaMode || 'solar',
  });
  const match = compareCinaProfiles(dA, dB);
  const r = match.gunMilan;
  if ($('gm-boy-deg')) $('gm-boy-deg').value = Number(itemA.moonLonDeg).toFixed(2);
  if ($('gm-girl-deg')) $('gm-girl-deg').value = Number(itemB.moonLonDeg).toFixed(2);

  appendKv($('gm-result-list'), [
    ['Matched Profiles', `${match.personA} × ${match.personB}`, ''],
    ['Ashtakoota Total', `${r.totalScore} / ${r.maxScore} (${r.verdict})`, r.totalScore >= 18 ? 'status-ok' : 'status-warn'],
    ['Manglik Harmony', `${match.manglikStatusA} vs ${match.manglikStatusB} · ${match.manglikHarmony}`, r.totalScore >= 18 ? 'status-ok' : ''],
    ['Nakshatras', `${r.boyNakshatra} × ${r.girlNakshatra}`, ''],
    ...r.kootas.map((k) => [`${k.name} (${k.obtained}/${k.max})`, k.detail, k.obtained === 0 ? 'status-warn' : '']),
    ...(r.cancellations.length ? [['Cancellation', r.cancellations.join('; '), 'status-ok']] : []),
  ]);
  showToast(match.overallSummary);
}

function buildCinaInputFromForm() {
  const name = ($('birth-label-input')?.value || '').trim() || 'Janma Patrika';
  const cityId = $('cina-city-select')?.value || state.selectedCityId;
  const custom = loadCustomCities();
  const observer = getGlobalCityById(cityId, custom);
  if (state.cinaMode === 'ad-clock') {
    const dateParts = ($('birth-ad-date')?.value || '1995-06-15').split('-').map((x) => parseInt(x, 10));
    const timeParts = ($('birth-ad-time')?.value || '10:15').split(':').map((x) => parseInt(x, 10));
    return {
      mode: 'ad-clock',
      name,
      ad: { year: dateParts[0] || 1995, month: dateParts[1] || 6, day: dateParts[2] || 15 },
      hours: Number.isFinite(timeParts[0]) ? timeParts[0] : 10,
      minutes: Number.isFinite(timeParts[1]) ? timeParts[1] : 15,
      observer,
      profile: state.profile,
      dashaYearMode: state.dashaMode,
    };
  }
  const y = parseInt($('birth-bs-y').value, 10);
  const m = parseInt($('birth-bs-m').value, 10);
  const d = parseInt($('birth-bs-d').value, 10);
  const g = parseInt($('birth-ghadi').value, 10);
  const p = parseInt($('birth-pala').value, 10);
  return {
    mode: 'bs-ghadi',
    name,
    bs: { year: y, month: m, day: d },
    ghadi: g,
    pala: p,
    observer,
    profile: state.profile,
    dashaYearMode: state.dashaMode,
  };
}

function renderCinaDossierPanel(dossier) {
  if ($('cina-dossier-title')) {
    $('cina-dossier-title').textContent = `${dossier.personName} · ${dossier.city.name} (${dossier.city.country})`;
  }
  if ($('cina-dossier-meta')) {
    $('cina-dossier-meta').textContent =
      `BS ${fmtDate(dossier.bs)} · AD ${fmtDate(dossier.ad)} (${dossier.weekday.name}) · ${dossier.birthTimeLocal} ${dossier.city.tzLabel} · ${fmtGp(dossier.ghadiPalaFromSunrise)}`;
  }
  if ($('cina-print-subtitle')) {
    $('cina-print-subtitle').textContent = `${dossier.personName} · ${dossier.city.name} (${dossier.city.country}) · ${state.profile}`;
  }
  if ($('cina-print-stamp')) {
    $('cina-print-stamp').textContent = `BS ${fmtDate(dossier.bs)} · AD ${fmtDate(dossier.ad)} · ${dossier.birthTimeLocal} ${dossier.city.tzLabel}`;
  }
  if ($('cina-print-generated')) {
    $('cina-print-generated').textContent = `${UI_STRINGS[state.lang].cinaPrintGenerated}: ${fmtDate(state.todayNpt.ad)} (${state.profile})`;
  }

  // Personal Daily Transit & Tara Bala Banner
  const targetAd = state.skyAd || state.todayNpt.ad;
  const briefing = computePersonalDayBriefing(dossier, targetAd, state.profile);
  const briefEl = $('cina-personal-briefing');
  if (briefEl) {
    briefEl.classList.remove('auspicious', 'caution');
    if (briefing.overallStatus === 'auspicious') briefEl.classList.add('auspicious');
    else if (briefing.overallStatus === 'caution') briefEl.classList.add('caution');
  }
  if ($('cina-personal-headline')) {
    $('cina-personal-headline').textContent = `${fmtDate(targetAd)}: ${state.lang === 'ne' ? briefing.headlineNe : briefing.headline}`;
  }
  if ($('cina-personal-advisory')) {
    $('cina-personal-advisory').textContent = briefing.advisory;
  }

  if ($('cina-nawaran')) {
    $('cina-nawaran').textContent = `${dossier.avakahada.nawaranSyllable} (${dossier.avakahada.nawaranSyllableNe})`;
  }
  if ($('cina-nawaran-note')) {
    $('cina-nawaran-note').textContent =
      `Janma Rashi: ${dossier.avakahada.rashi} (${dossier.avakahada.rashiNe}) · ${dossier.avakahada.nakshatra} Pada ${dossier.avakahada.nakshatraPada} · Lord ${dossier.avakahada.nakshatraLord}`;
  }

  const avaGrid = $('cina-avakahada-grid');
  if (avaGrid) {
    avaGrid.innerHTML = '';
    const items = [
      ['Janma Rashi', `${dossier.avakahada.rashi} (${dossier.avakahada.rashiNe})`],
      ['Rashi Swami', dossier.avakahada.rashiLord],
      ['Janma Nakshatra', `${dossier.avakahada.nakshatra} · P${dossier.avakahada.nakshatraPada}`],
      ['Nakshatra Swami', dossier.avakahada.nakshatraLord],
      ['Varna / Vashya', `${dossier.avakahada.varna} / ${dossier.avakahada.vashya}`],
      ['Yoni / Gana', `${dossier.avakahada.yoni} / ${dossier.avakahada.gana}`],
      ['Nadi / Tatva', `${dossier.avakahada.nadi} / ${dossier.avakahada.tatva}`],
      ['Janma Paya', dossier.avakahada.paya],
    ];
    for (const [k, v] of items) {
      const cell = document.createElement('div');
      cell.className = 'ava-cell';
      const kl = document.createElement('div');
      kl.className = 'metric-label';
      kl.textContent = k;
      const vl = document.createElement('div');
      vl.className = 'ava-val';
      vl.textContent = v;
      cell.append(kl, vl);
      avaGrid.appendChild(cell);
    }
  }

  const p = dossier.panchangAtBirth;
  const ns = p.nepalSambat.value;
  if ($('cina-panchang-kv')) {
    appendKv($('cina-panchang-kv'), [
      ['Nepal Sambat', `NS ${ns.year} ${ns.monthName} ${ns.paksha} ${ns.tithiDay}`, ''],
      ['Tithi / Yoga / Karana', `${p.tithi.value.paksha} ${p.tithi.value.name} · ${p.yoga.value.name} · ${p.karana.value.name}`, ''],
      ['Lagna / D9 Lagna', `${dossier.chartD1.lagnaRashi.name} ${dossier.chartD1.lagnaRashi.degreeInSign.toFixed(1)}° / ${dossier.chartD1.lagnaNavamsha.name}`, 'status-ok'],
      ['Sunrise / Birth Local', `${dossier.sunriseLocal} / ${dossier.birthTimeLocal} ${dossier.city.tzLabel}`, ''],
      ['Sade Sati now', dossier.sadeSatiNow.isActive ? `${dossier.sadeSatiNow.phase} (Saturn in ${dossier.sadeSatiNow.transitSaturnRashiName})` : 'Inactive', dossier.sadeSatiNow.isActive ? 'status-warn' : 'status-ok'],
      ['Active Mahadasha', `${dossier.currentDashaSummary?.mahadasha?.lord || '--'} / ${dossier.currentDashaSummary?.antardasha?.lord || '--'}`, ''],
    ]);
  }

  if ($('cina-gochara-kv')) {
    appendKv(
      $('cina-gochara-kv'),
      dossier.gocharaNow.map((g) => [
        `${g.id} (${g.nameNe})`,
        `H${g.houseFromNatalMoon} · ${g.transitRashi}${g.isRetrograde ? ' (R)' : ''}`,
        [1, 8, 12].includes(g.houseFromNatalMoon) ? 'status-warn' : 'status-ok',
      ])
    );
  }

  // Classical Dosha Screening
  if ($('cina-dosha-kv') && dossier.doshas) {
    const ds = dossier.doshas;
    appendKv($('cina-dosha-kv'), [
      ['Manglik / Kuja', `${ds.manglik.status} (${ds.manglik.reason})`, ds.manglik.status === 'None' || ds.manglik.status === 'Cancelled' ? 'status-ok' : 'status-warn'],
      ['Kaalsarpa Yoga', ds.kaalsarpa.present ? ds.kaalsarpa.type : 'None', ds.kaalsarpa.present ? 'status-warn' : 'status-ok'],
      ['Gandamoola Nak', ds.gandamoola.present ? `Yes (${ds.gandamoola.nakshatra})` : 'No', ds.gandamoola.present ? 'status-warn' : 'status-ok'],
      ['Kemadruma Yoga', ds.kemadruma.present ? 'Present' : 'Cancelled / Clear', ds.kemadruma.present ? 'status-warn' : 'status-ok'],
    ]);
  }

  // Active Mahadasha & Full Antardasha Timeline
  if ($('cina-antardasha-list') && dossier.currentDashaSummary?.mahadasha) {
    const m = dossier.currentDashaSummary.mahadasha;
    const activeAntarLord = dossier.currentDashaSummary.antardasha?.lord;
    appendKv(
      $('cina-antardasha-list'),
      m.antardashas.map((a) => [
        `${m.lord} → ${a.lord}${a.lord === activeAntarLord ? ' (NOW)' : ''}`,
        `${fmtDate(a.startAd)} – ${fmtDate(a.endAd)}`,
        a.lord === activeAntarLord ? 'status-ok' : '',
      ])
    );
  }

  // Ashtakavarga (337 Bindu) & Shadbala Printable Digest
  if ($('cina-bala-digest')) {
    const rashiShorts = ['Mes', 'Vri', 'Mit', 'Kar', 'Sim', 'Kan', 'Tul', 'Vrs', 'Dha', 'Mak', 'Kum', 'Mee'];
    const topSav = dossier.ashtakavarga.sarvashtakavarga
      .map((pts, i) => `${rashiShorts[i] || `R${i + 1}`}:${pts}`)
      .join(' · ');
    appendKv($('cina-bala-digest'), [
      ['Sarvashtakavarga', `${dossier.ashtakavarga.grandTotal} Bindus (${topSav})`, dossier.ashtakavarga.grandTotal === 337 ? 'status-ok' : ''],
      ...dossier.shadbala.map((sb) => [
        `${sb.planet}`,
        `${sb.totalRupas.toFixed(2)} Rupas (${Math.round((sb.ratio || 0) * 100)}%)`,
        sb.meetsMinimum ? 'status-ok' : 'status-warn',
      ]),
    ]);
  }

  if ($('cina-boundary-note')) {
    $('cina-boundary-note').textContent = dossier.interpretationBoundary;
  }
}

function saveCurrentBirthChart() {
  const input = buildCinaInputFromForm();
  const label =
    ($('birth-label-input')?.value || '').trim() ||
    (input.mode === 'bs-ghadi'
      ? `BS ${input.bs.year}-${pad(input.bs.month)}-${pad(input.bs.day)} (${input.ghadi}g${pad(input.pala)}p)`
      : `AD ${fmtDate(input.ad)} ${pad(input.hours)}:${pad(input.minutes)}`);

  try {
    const dossier = generateCinaDossier({ ...input, name: label });
    const moon = dossier.chartD1.grahas.find((gr) => gr.id === 'Moon');
    const record = {
      id: `${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
      label,
      bs: dossier.bs,
      ghadi: dossier.ghadiPalaFromSunrise.ghadi,
      pala: dossier.ghadiPalaFromSunrise.pala,
      dashaMode: state.dashaMode,
      observerId: dossier.city.id,
      moonLonDeg: moon ? moon.siderealLonDeg : 0,
      lagnaName: dossier.chartD1.lagnaRashi.name,
      nawaran: dossier.avakahada.nawaranSyllable,
      savedAt: new Date().toISOString(),
    };
    const next = [record, ...loadSavedCharts()].slice(0, 100);
    saveSavedCharts(next);
    if ($('birth-label-input')) $('birth-label-input').value = '';
    renderSavedCharts();
    state.lastCinaDossier = dossier;
    renderActiveKundaliSvg();
    renderCinaDossierPanel(dossier);
    appendKv($('birth-result-kv'), [
      ['BS / AD', `${fmtDate(dossier.bs)} BS · ${fmtDate(dossier.ad)} AD`],
      ['Local / NPT Birth', `${dossier.birthTimeLocal} ${dossier.city.tzLabel} / ${dossier.birthTimeNpt} NPT`],
      ['Lagna / D9', `${dossier.chartD1.lagnaRashi.name} / ${dossier.chartD1.lagnaNavamsha.name}`],
      ['Nawaran Syllable', `${dossier.avakahada.nawaranSyllable} (${dossier.avakahada.nawaranSyllableNe})`, 'status-ok'],
      ['Sade Sati now', dossier.sadeSatiNow.isActive ? `${dossier.sadeSatiNow.phase}` : 'Inactive'],
    ]);
    showToast(`Saved "${label}"`);
  } catch (err) {
    appendKv($('birth-result-kv'), [['Error', err instanceof Error ? err.message : 'Invalid input', 'status-err']]);
  }
}

function runBirthRecordTool(showNotice = false) {
  try {
    const dossier = generateCinaDossier(buildCinaInputFromForm());
    state.lastCinaDossier = dossier;
    renderActiveKundaliSvg();
    renderCinaDossierPanel(dossier);
    appendKv($('birth-result-kv'), [
      ['BS / AD', `${fmtDate(dossier.bs)} BS · ${fmtDate(dossier.ad)} AD`],
      ['Local / NPT Birth', `${dossier.birthTimeLocal} ${dossier.city.tzLabel} / ${dossier.birthTimeNpt} NPT`],
      ['Lagna / D9', `${dossier.chartD1.lagnaRashi.name} / ${dossier.chartD1.lagnaNavamsha.name}`],
      ['Nawaran Syllable', `${dossier.avakahada.nawaranSyllable} (${dossier.avakahada.nawaranSyllableNe})`, 'status-ok'],
      ['Sade Sati now', dossier.sadeSatiNow.isActive ? `${dossier.sadeSatiNow.phase}` : 'Inactive'],
    ]);
    if (showNotice) showToast(`Computed Cina for ${dossier.personName}`);
  } catch (err) {
    appendKv($('birth-result-kv'), [['Error', err instanceof Error ? err.message : 'Invalid input', 'status-err']]);
  }
}

function exportShareCardPng(title, subtitle, rows, footerLine, filename) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#0B0D12';
  ctx.fillRect(0, 0, 1080, 720);
  ctx.strokeStyle = '#E6A23C';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 1032, 672);

  ctx.fillStyle = '#E6A23C';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('nMiti · Offline Bikram Sambat & Panchang Almanac', 56, 78);

  ctx.fillStyle = '#F3F5F9';
  ctx.font = '700 38px system-ui, sans-serif';
  ctx.fillText(title.slice(0, 44), 56, 134);

  ctx.fillStyle = '#A4B0C2';
  ctx.font = '500 22px monospace';
  ctx.fillText(subtitle.slice(0, 66), 56, 174);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, 200);
  ctx.lineTo(1024, 200);
  ctx.stroke();

  let y = 248;
  const maxValWidth = 656;
  for (const [k, v] of rows.slice(0, 8)) {
    ctx.fillStyle = '#8F9BB0';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(String(k).slice(0, 26), 56, y);
    ctx.fillStyle = '#F3F5F9';
    ctx.font = '600 20px monospace';
    const rawVal = String(v);
    if (ctx.measureText(rawVal).width <= maxValWidth) {
      ctx.fillText(rawVal, 360, y);
      y += 46;
    } else {
      const words = rawVal.split(/\s+/);
      let line1 = '';
      let idx = 0;
      while (idx < words.length) {
        const candidate = line1 ? `${line1} ${words[idx]}` : words[idx];
        if (ctx.measureText(candidate).width <= maxValWidth) {
          line1 = candidate;
          idx++;
        } else break;
      }
      const line2 = words.slice(idx).join(' ');
      ctx.fillText(line1, 360, y);
      if (line2) {
        ctx.fillText(line2.slice(0, 54), 360, y + 24);
        y += 58;
      } else {
        y += 46;
      }
    }
  }

  ctx.fillStyle = '#8F9BB0';
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillText(footerLine.slice(0, 92), 56, 664);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Saved PNG card: ${filename}`);
  }, 'image/png');
}

function applySkyFocus(focus = state.skyFocus) {
  state.skyFocus = focus;
  document.querySelectorAll('[data-sky-focus]').forEach((b) => {
    b.classList.toggle('active', b.dataset.skyFocus === focus);
  });
  const map = {
    'ws-overview': focus === 'all' || focus === 'sky',
    'ws-ephemeris': focus === 'all' || focus === 'sky',
    'ws-kundali': focus === 'all' || focus === 'cina',
    'cina-dossier-panel': focus === 'all' || focus === 'cina' || focus === 'personal',
    'ws-eclipse': focus === 'all' || focus === 'sky',
    'ws-muhurta': focus === 'all' || focus === 'cina' || focus === 'personal',
    'ws-deep': focus === 'all' || focus === 'cina',
    'ws-match': focus === 'all' || focus === 'personal',
  };
  for (const [id, visible] of Object.entries(map)) {
    const el = $(id);
    if (el) el.classList.toggle('sky-panel-hidden', !visible);
  }
}

function getRibbonStatusText() {
  const s = UI_STRINGS[state.lang];
  if (state.profile === 'Surya-Nepal') return s.ribbonStatusSurya;
  if (state.profile === 'Ketaki-Nepal') return s.ribbonStatusKetaki;
  return s.ribbonStatusDrik;
}

function applyLocale() {
  const s = UI_STRINGS[state.lang];
  const setText = (sel, txt) => {
    const el = document.querySelector(sel);
    if (el && txt) el.textContent = txt;
  };
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key && s[key]) el.textContent = s[key];
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key && s[key]) el.setAttribute('placeholder', s[key]);
  });
  if (s.pageTitle) document.title = s.pageTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && s.pageDesc) metaDesc.setAttribute('content', s.pageDesc);
  setText('#ribbon-status', getRibbonStatusText());

  setText('#brand-home', s.brand);
  setText('.nav-btn[data-view="today"]', s.navToday);
  setText('.nav-btn[data-view="month"]', s.navMonth);
  setText('.nav-btn[data-view="convert"]', s.navConvert);
  setText('.nav-btn[data-view="festivals"]', s.navFestivals);
  setText('.nav-btn[data-view="sky"]', s.navSky);
  setText('.nav-btn[data-view="accuracy"]', s.navAccuracy);

  setText('.mbn-btn[data-view="today"] span', s.navToday);
  setText('.mbn-btn[data-view="month"] span', s.navMonth);
  setText('.mbn-btn[data-view="convert"] span', s.navConvert);
  setText('.mbn-btn[data-view="festivals"] span', s.mbnSaait);
  setText('.mbn-btn[data-view="sky"] span', s.mbnCina);
  setText('.mbn-btn[data-view="accuracy"] span', s.mbnAudit);

  setText('#inspect-proof-btn', s.inspectProof);
  setText('#pwa-install-btn', s.installApp);
  setText('#open-custom-city-btn', s.addCustomCity);
  setText('#download-ics-btn', s.downloadIcs);
  setText('#download-global-saait-ics-btn', s.downloadGlobalSaaitIcs);
  setText('#saait-map-heading', s.saaitMapTitle);
  setText('#save-saait-card-btn', s.saveSaaitCard);
  setText('#cina-kicker-label', s.cinaTitle);
  setText('#cina-input-heading', s.cinaInputTitle);
  setText('#birth-convert-btn', s.cinaComputeBtn);
  setText('#birth-save-btn', s.cinaSaveBtn);
  setText('#print-cina-btn', s.cinaPrintBtn);
  setText('#save-cina-card-btn', s.cinaCardBtn);
  setText('#saved-library-heading', s.savedLibraryTitle);
  setText('#backup-export-enc-btn', s.encryptedBackupBtn);
  setText('#backup-import-btn', s.restoreBackupBtn);
  setText('#cina-personal-heading', s.personalBriefingTitle);
  setText('#cina-dosha-heading', s.doshaTitle);
  setText('#cina-antardasha-heading', s.antardashaTitle);
  setText('#direct-match-heading', s.directMatchTitle);
  setText('#gm-match-profiles-btn', s.compareProfilesBtn);
  setText('[data-sky-focus="all"]', s.focusAll);
  setText('[data-sky-focus="cina"]', s.focusCina);
  setText('[data-sky-focus="personal"]', s.focusPersonal);
  setText('[data-sky-focus="sky"]', s.focusSky);
  setText('#orbit-hint-text', s.orbitHint);
  setText('#orbit-zoom-reset', s.orbitReset);
  setText('#orbit-panel-kicker', s.orbitTitle);
  setText('#today-rise-label', s.sunrise);
  setText('#today-set-label', s.sunset);
  setText('#today-lunar-label', s.lunarMonth);
  setText('#five-limbs-heading', s.fiveLimbs);
  setText('#five-limbs-sub', s.fiveLimbsSub);
  setText('#saait-chime-test-btn', s.chimeTest);
  setText('#saait-chime-preset-label', s.bellPresetLabel);
  setText('#saait-chime-lead-label', s.chimeAlertLabel);
  setText('#open-global-saait-btn', s.openGlobalSaaitBtn);
  setText('#open-next-festivals', s.openFestivalsBtn);
  setText('#civic-banner-tag', s.civicBannerTag);
  setText('#offline-banner-text', s.offlineBannerText);
  setText('#theme-dark-btn', s.themeDark);
  setText('#theme-paper-btn', s.themePaper);
  setText('#print-patro-btn', s.printPatroBtn);
  setText('#prev-month-btn', s.prevMonth);
  setText('#next-month-btn', s.nextMonth);
  setText('#conv-run-btn', s.convertRunBtn);
  setText('#conv-today-btn', s.convertTodayBtn);
  setText('#conv-copy-btn', s.convertCopyBtn);
  setText('#golden-heading', s.goldenTitle);
  setText('#horoscope-kicker', s.horoscopeTitle);
  setText('#horoscope-subtitle', s.horoscopeSubtitle);
  setText('#horoscope-profile-label', s.horoscopeProfileLabel);
  setText('#open-cina-from-today-btn', s.horoscopeSavedBtn);
  setText('#timeline-title', s.timelineTitle);
  setText('#timeline-hint', s.timelineHint);
  setText('#tl-leg-peak', s.timelinePeak);
  setText('#tl-leg-avg', s.timelineAvg);
  setText('#tl-leg-caution', s.timelineCaution);
  const searchEl = $('global-city-search');
  if (searchEl) searchEl.placeholder = s.searchPlaceholder;
  const birthNameEl = $('birth-name');
  if (birthNameEl && s.birthNamePlaceholder) birthNameEl.placeholder = s.birthNamePlaceholder;
  document.documentElement.lang = state.lang;
  populateConvMonths();
  syncChimeControlsUi();
  syncOrbitTimelapseUi();
  if (state.lastTodayPanchang) syncOrbitEpochClassification(state.lastTodayPanchang.bs.year);
  if (typeof syncEclipseAlertUi === 'function') syncEclipseAlertUi();
  if (typeof updateEclipseCountdownWidget === 'function') updateEclipseCountdownWidget();
  if (state.view === 'today') {
    updateSaaitChimeStatus();
    renderDailyHoroscope();
  } else {
    renderCurrentView();
  }
}

function renderBenchmark() {
  const panel = $('diag-panel');
  const btn = $('run-bench-btn');
  if (!panel || !btn) return;
  btn.disabled = true;
  btn.textContent = 'Running 131-year benchmark…';
  setTimeout(() => {
    try {
      const b = runHistoricalBenchmark(1970, 2100);
      panel.innerHTML = '';
      const kvList = document.createElement('div');
      kvList.className = 'kv-list';
      appendKv(kvList, [
        ['Span checked', `BS ${b.minBsYear}–${b.maxBsYear} (${b.spanYears} years, ${b.totalMonthsChecked} months)`],
        ['All round-trips exact', b.allRoundTripsPassed ? 'PASS' : 'FAIL', b.allRoundTripsPassed ? 'status-ok' : 'status-err'],
        ['All lengths 29–32 valid', b.allLengthsValid ? 'PASS' : 'FAIL', b.allLengthsValid ? 'status-ok' : 'status-err'],
        ['Golden schema valid', b.schemaValid ? 'PASS' : `FAIL (${b.schemaErrors.join('; ')})`, b.schemaValid ? 'status-ok' : 'status-err'],
        ['Mean Sun Δ (Surya vs Drik)', `${b.meanSuryaDrikSunDeltaDeg}°`],
        ['Mean Moon Δ (Surya vs Drik)', `${b.meanSuryaDrikMoonDeltaDeg}°`],
        ['Elapsed runtime', `${b.elapsedMs} ms`],
      ]);
      panel.appendChild(kvList);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Run 131-year benchmark';
    }
  }, 16);
}

function renderCurrentView() {
  if (state.view === 'today') renderToday();
  else if (state.view === 'month') renderMonth();
  else if (state.view === 'convert') runConvert();
  else if (state.view === 'festivals') renderFestivals();
  else if (state.view === 'sky') renderSky();
  else if (state.view === 'accuracy') renderAccuracy();
}

function setView(viewName) {
  state.view = viewName;
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
  $(`view-${viewName}`).classList.add('active');
  document.querySelectorAll('.nav-btn, .mbn-btn').forEach((btn) => {
    if (btn.dataset.view === viewName) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  renderCurrentView();
}

function updateOfflineBanner() {
  const banner = $('offline-banner');
  if (!banner) return;
  banner.classList.toggle('is-visible', navigator.onLine === false);
}

function initPwaAndInstall() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('Offline app updated — refresh for latest version');
            }
          });
        });
      })
      .catch(() => {});
  }
  updateOfflineBanner();
  window.addEventListener('online', updateOfflineBanner);
  window.addEventListener('offline', updateOfflineBanner);

  const installBtn = $('pwa-install-btn');
  const modal = $('pwa-install-modal');
  const closeModal = () => {
    if (modal) modal.classList.remove('open');
  };

  const isStandalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;

  if (isStandalone && installBtn) {
    installBtn.style.display = 'none';
  }

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
  if (isIOS && $('pwa-modal-desc')) {
    $('pwa-modal-desc').textContent =
      'On iPhone or iPad Safari, tap the Share button in the toolbar, then choose "Add to Home Screen" for full offline app access.';
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    if (installBtn && !isStandalone) {
      installBtn.style.display = 'inline-flex';
      installBtn.textContent = UI_STRINGS[state.lang]?.installApp || 'Install App';
    }
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    if (installBtn) installBtn.style.display = 'none';
    showToast('nMiti installed for offline use');
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        try {
          await state.deferredInstallPrompt.prompt();
          const choice = await state.deferredInstallPrompt.userChoice;
          if (choice?.outcome === 'accepted') {
            state.deferredInstallPrompt = null;
            installBtn.style.display = 'none';
          }
        } catch {
          if (modal) modal.classList.add('open');
        }
        return;
      }
      if (modal) modal.classList.add('open');
    });
  }

  if ($('pwa-modal-close')) $('pwa-modal-close').addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

// Event bindings
document.querySelectorAll('.nav-btn, .mbn-btn').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

$('brand-home').addEventListener('click', (e) => {
  e.preventDefault();
  setView('today');
});

$('open-next-festivals').addEventListener('click', () => setView('festivals'));
if ($('open-global-saait-btn')) {
  $('open-global-saait-btn').addEventListener('click', () => {
    state.festMode = 'saait';
    document.querySelectorAll('[data-fest-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.festMode === 'saait');
    });
    setView('festivals');
  });
}

const globalCitySearch = $('global-city-search');
if (globalCitySearch) {
  globalCitySearch.addEventListener('input', (e) => {
    state.cityFilterQuery = e.target.value;
    populateCitySelectors(state.cityFilterQuery);
  });
  globalCitySearch.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const sel = $('global-city-select');
      if (sel && sel.options.length > 0) {
        syncSelectedCity(sel.options[0].value, true);
        showToast(`City calibrated: ${getActiveCity().name}`);
      }
    }
  });
}

const globalCitySel = $('global-city-select');
if (globalCitySel) {
  globalCitySel.addEventListener('change', (e) => {
    syncSelectedCity(e.target.value, true);
    showToast(`City calibrated: ${getActiveCity().name}`);
  });
}

const customModal = $('custom-city-modal');
function renderCustomCitiesList() {
  const box = $('custom-cities-list');
  if (!box) return;
  const list = loadCustomCities();
  box.innerHTML = '';
  for (const c of list) {
    const row = document.createElement('div');
    row.className = 'kv-row';
    const k = document.createElement('span');
    k.className = 'kv-key';
    k.textContent = `${c.name} (${c.country}) · ${c.latDeg}°, ${c.lonDeg}°`;
    const btn = document.createElement('button');
    btn.className = 'mini-btn';
    btn.textContent = 'Remove';
    btn.addEventListener('click', () => {
      const next = loadCustomCities().filter((x) => x.id !== c.id);
      saveCustomCities(next);
      if (state.selectedCityId === c.id) state.selectedCityId = 'kathmandu';
      populateCitySelectors();
      syncSelectedCity(state.selectedCityId, true);
      renderCustomCitiesList();
    });
    row.append(k, btn);
    box.appendChild(row);
  }
}

if ($('open-custom-city-btn') && customModal) {
  $('open-custom-city-btn').addEventListener('click', () => {
    renderCustomCitiesList();
    customModal.classList.add('open');
  });
}
if ($('custom-city-close') && customModal) {
  $('custom-city-close').addEventListener('click', () => customModal.classList.remove('open'));
}
if (customModal) {
  customModal.addEventListener('click', (e) => {
    if (e.target === customModal) customModal.classList.remove('open');
  });
}
if ($('custom-city-save') && customModal) {
  $('custom-city-save').addEventListener('click', () => {
    const errEl = $('custom-city-err');
    if (errEl) errEl.textContent = '';
    try {
      const city = createCustomGlobalCity({
        name: $('custom-city-name')?.value || '',
        country: $('custom-city-country')?.value || 'Custom',
        latDeg: parseFloat($('custom-city-lat')?.value || ''),
        lonDeg: parseFloat($('custom-city-lon')?.value || ''),
        tzOffsetHours: parseFloat($('custom-city-tz')?.value || ''),
        elevationM: parseFloat($('custom-city-elev')?.value || '100'),
      });
      const existing = loadCustomCities().filter((x) => x.id !== city.id);
      saveCustomCities([city, ...existing]);
      state.cityFilterQuery = '';
      if ($('global-city-search')) $('global-city-search').value = '';
      populateCitySelectors('');
      syncSelectedCity(city.id, true);
      renderCustomCitiesList();
      customModal.classList.remove('open');
      showToast(`Custom city added: ${city.name}`);
    } catch (err) {
      if (errEl) errEl.textContent = err instanceof Error ? err.message : 'Invalid coordinates';
    }
  });
}

const cinaCitySel = $('cina-city-select');
if (cinaCitySel) {
  cinaCitySel.addEventListener('change', (e) => {
    syncSelectedCity(e.target.value, false);
    runBirthRecordTool(true);
  });
}

document.querySelectorAll('[data-sky-focus]').forEach((btn) => {
  btn.addEventListener('click', () => applySkyFocus(btn.dataset.skyFocus));
});

const saaitFestSel = $('saait-festival-select');
if (saaitFestSel) {
  saaitFestSel.addEventListener('change', (e) => {
    state.saaitFestivalId = e.target.value;
    renderSaaitWorkspace();
  });
}

const saaitRegSel = $('saait-region-select');
if (saaitRegSel) {
  saaitRegSel.addEventListener('change', (e) => {
    state.saaitRegion = e.target.value;
    renderSaaitWorkspace();
  });
}

document.querySelectorAll('[data-kundali-varga]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.kundaliVarga = btn.dataset.kundaliVarga;
    document.querySelectorAll('[data-kundali-varga]').forEach((b) => {
      b.classList.toggle('active', b.dataset.kundaliVarga === state.kundaliVarga);
    });
    renderActiveKundaliSvg();
  });
});

document.querySelectorAll('[data-kundali-style]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.kundaliStyle = btn.dataset.kundaliStyle;
    document.querySelectorAll('[data-kundali-style]').forEach((b) => {
      b.classList.toggle('active', b.dataset.kundaliStyle === state.kundaliStyle);
    });
    renderActiveKundaliSvg();
  });
});

document.querySelectorAll('[data-cina-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.cinaMode = btn.dataset.cinaMode;
    document.querySelectorAll('[data-cina-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cinaMode === state.cinaMode);
    });
    if ($('cina-bs-inputs')) $('cina-bs-inputs').style.display = state.cinaMode === 'bs-ghadi' ? 'block' : 'none';
    if ($('cina-ad-inputs')) $('cina-ad-inputs').style.display = state.cinaMode === 'ad-clock' ? 'block' : 'none';
    runBirthRecordTool(false);
  });
});

const printCinaBtn = $('print-cina-btn');
if (printCinaBtn) {
  printCinaBtn.addEventListener('click', () => {
    if (!state.lastCinaDossier) {
      runBirthRecordTool(false);
    }
    if (state.lastCinaDossier) {
      renderCinaDossierPanel(state.lastCinaDossier);
    }
    showToast(UI_STRINGS[state.lang].cinaPdfHint);
    document.body.classList.remove('printing-bhittepatro');
    document.body.classList.add('printing-cina');
    window.addEventListener(
      'afterprint',
      () => document.body.classList.remove('printing-cina'),
      { once: true }
    );
    window.print();
    setTimeout(() => document.body.classList.remove('printing-cina'), 1500);
  });
}

if ($('save-cina-card-btn')) {
  $('save-cina-card-btn').addEventListener('click', () => {
    const d = state.lastCinaDossier;
    if (!d) return;
    exportShareCardPng(
      `${d.personName} · Janma Patrika`,
      `BS ${fmtDate(d.bs)} · AD ${fmtDate(d.ad)} · ${d.city.name} (${d.birthTimeLocal} ${d.city.tzLabel})`,
      [
        ['Nawaran Syllable', `${d.avakahada.nawaranSyllable} (${d.avakahada.nawaranSyllableNe})`],
        ['Janma Rashi', `${d.avakahada.rashi} (${d.avakahada.rashiNe}) · Lord ${d.avakahada.rashiLord}`],
        ['Nakshatra', `${d.avakahada.nakshatra} Pada ${d.avakahada.nakshatraPada}`],
        ['Lagna / D9', `${d.chartD1.lagnaRashi.name} ${d.chartD1.lagnaRashi.degreeInSign.toFixed(1)}° / ${d.chartD1.lagnaNavamsha.name}`],
        ['Varna / Gana / Nadi', `${d.avakahada.varna} · ${d.avakahada.gana} · ${d.avakahada.nadi}`],
        ['Active Dasha', `${d.currentDashaSummary?.mahadasha?.lord || '--'} / ${d.currentDashaSummary?.antardasha?.lord || '--'}`],
        ['Manglik / Kaalsarpa', `${d.doshas?.manglik.status || 'None'} / ${d.doshas?.kaalsarpa.present ? d.doshas.kaalsarpa.type : 'None'}`],
        ['Ashtakavarga Total', `${d.ashtakavarga.grandTotal} Bindus`],
      ],
      `nMiti (${d.profile}) · Deterministic astronomical coordinates`,
      `nmiti-cina-${d.bs.year}-${pad(d.bs.month)}-${pad(d.bs.day)}.png`
    );
  });
}

if ($('save-saait-card-btn')) {
  $('save-saait-card-btn').addEventListener('click', () => {
    const s = state.lastSaaitSpotlight;
    if (!s) return;
    exportShareCardPng(
      `${s.festivalName} — ${s.city.name}`,
      `${fmtDate(s.localAd)} AD · BS ${fmtDate(s.localBs)} · Peak ${s.peakTimeLocal} ${s.tzLabel}`,
      [
        ['Peak Shubha Saait', `${s.peakTimeLocal} ${s.tzLabel}`],
        ['Household Window', `${s.auspiciousWindowLocal} ${s.tzLabel}`],
        ['Receiver Faces', s.facingDirection],
        ['Giver Faces', s.giverDirection],
        ['Sunrise / Sunset', `${s.localSunrise} / ${s.localSunset} ${s.tzLabel}`],
        ['Abhijit Muhurta', `${s.abhijitWindow} ${s.tzLabel}`],
        ['Avoid Rahu Kaal', `${s.rahuKaalWindow} ${s.tzLabel}`],
        ['Lagna / Score', `${s.activeLagnaAtPeak} · Score ${s.score}`],
      ],
      s.provenance.rule,
      `nmiti-saait-${s.city.id}-${s.festivalId}-${s.bsYear}.png`
    );
  });
}

document.querySelectorAll('[data-profile]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.profile = btn.dataset.profile;
    document.querySelectorAll('[data-profile]').forEach((b) => {
      b.classList.toggle('active', b.dataset.profile === state.profile);
    });
    $('ribbon-status').textContent = getRibbonStatusText();
    renderCurrentView();
  });
});

$('month-select').addEventListener('change', (e) => {
  state.monthIndex = parseInt(e.target.value, 10);
  renderMonth();
});

$('year-input').addEventListener('change', (e) => {
  const v = parseInt(e.target.value, 10);
  if (v >= 1901 && v <= 2199) {
    state.monthYear = v;
    renderMonth();
  }
});

$('prev-month-btn').addEventListener('click', () => {
  if (state.monthIndex === 1) {
    if (state.monthYear > 1901) {
      state.monthYear -= 1;
      state.monthIndex = 12;
    }
  } else {
    state.monthIndex -= 1;
  }
  renderMonth();
});

$('next-month-btn').addEventListener('click', () => {
  if (state.monthIndex === 12) {
    if (state.monthYear < 2199) {
      state.monthYear += 1;
      state.monthIndex = 1;
    }
  } else {
    state.monthIndex += 1;
  }
  renderMonth();
});

document.querySelectorAll('[data-dir]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.convDir = btn.dataset.dir;
    document.querySelectorAll('[data-dir]').forEach((b) => {
      b.classList.toggle('active', b.dataset.dir === state.convDir);
    });
    populateConvMonths();
    const src = state.convDir === 'bs-to-ad' ? state.todayNpt.bs : state.todayNpt.ad;
    $('conv-year').value = String(src.year);
    $('conv-month').value = String(src.month);
    $('conv-day').value = String(src.day);
    runConvert();
  });
});

$('conv-run-btn').addEventListener('click', runConvert);
$('conv-today-btn').addEventListener('click', () => {
  const src = state.convDir === 'bs-to-ad' ? state.todayNpt.bs : state.todayNpt.ad;
  $('conv-year').value = String(src.year);
  $('conv-month').value = String(src.month);
  $('conv-day').value = String(src.day);
  runConvert();
});

$('conv-copy-btn').addEventListener('click', async () => {
  const s = UI_STRINGS[state.lang];
  const txt = `${$('conv-result-date').textContent} (${$('conv-result-weekday').textContent})`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast(s.toastCopied);
  } catch {
    showToast(s.toastClipboardFail);
  }
});

$('fest-year-select').addEventListener('change', (e) => {
  state.festYear = parseInt(e.target.value, 10);
  renderFestivals();
});

$('inspect-proof-btn').addEventListener('click', () => openDrawer(state.inspectedAd || state.todayNpt.ad));
$('drawer-close-btn').addEventListener('click', closeDrawer);
$('drawer-backdrop').addEventListener('click', closeDrawer);
$('drawer-copy-btn').addEventListener('click', async () => {
  const s = UI_STRINGS[state.lang];
  try {
    await navigator.clipboard.writeText(state.lastProofJson);
    showToast(s.toastCopied);
  } catch {
    showToast(s.toastClipboardFail);
  }
});

const diagBtn = $('run-diag-btn');
if (diagBtn) {
  diagBtn.addEventListener('click', renderDiagnostics);
}

const skyObsSel = $('sky-observer-select');
if (skyObsSel) {
  skyObsSel.addEventListener('change', (e) => {
    syncSelectedCity(e.target.value, false);
    renderSky();
  });
}

const skyDateInput = $('sky-date-input');
if (skyDateInput) {
  skyDateInput.addEventListener('change', (e) => {
    const parts = e.target.value.split('-').map((n) => parseInt(n, 10));
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
      state.skyAd = { year: parts[0], month: parts[1], day: parts[2] };
      renderSky();
    }
  });
}

const eclipseYearInput = $('eclipse-year-input');
if (eclipseYearInput) {
  eclipseYearInput.addEventListener('change', (e) => {
    const y = parseInt(e.target.value, 10);
    if (y >= 1900 && y <= 2150) {
      state.eclipseYear = y;
      renderSky();
    }
  });
}

document.querySelectorAll('[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.lang = btn.dataset.lang;
    safeStorageSet(LANG_STORAGE_KEY, state.lang);
    document.querySelectorAll('[data-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === state.lang);
    });
    if (state.view === 'today') {
      renderToday();
    }
    applyLocale();
  });
});

document.querySelectorAll('[data-fest-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.festMode = btn.dataset.festMode;
    document.querySelectorAll('[data-fest-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.festMode === state.festMode);
    });
    renderFestivals();
  });
});

const icsBtn = $('download-ics-btn');
if (icsBtn) {
  icsBtn.addEventListener('click', () => {
    downloadIcs(
      generateFestivalsIcs(state.festYear, state.profile),
      `nepali-festivals-bs-${state.festYear}.ics`,
      `Exported BS ${state.festYear} festivals .ics`
    );
  });
}

const downloadTimedSaaitIcs = () => {
  const city = getActiveCity();
  downloadIcs(
    generateGlobalSaaitIcs(state.festYear, city, state.profile),
    `nmiti-global-saait-${city.id}-bs-${state.festYear}.ics`,
    `Exported timed Global Saait .ics for ${city.name}`
  );
};
if ($('download-global-saait-ics-btn')) $('download-global-saait-ics-btn').addEventListener('click', downloadTimedSaaitIcs);
if ($('spotlight-saait-ics-btn')) $('spotlight-saait-ics-btn').addEventListener('click', downloadTimedSaaitIcs);

const ekaIcsBtn = $('download-ekadashi-ics-btn');
if (ekaIcsBtn) {
  ekaIcsBtn.addEventListener('click', () => {
    downloadIcs(
      generateEkadashiIcs(state.festYear, state.profile),
      `nepali-ekadashi-bs-${state.festYear}.ics`,
      `Exported BS ${state.festYear} Ekadashi .ics`
    );
  });
}

const rajIcsBtn = $('download-rajpatra-ics-btn');
if (rajIcsBtn) {
  rajIcsBtn.addEventListener('click', () => {
    downloadIcs(
      generateRajpatraIcs(state.festYear),
      `nepal-rajpatra-holidays-bs-${state.festYear}.ics`,
      `Exported BS ${state.festYear} Rajpatra .ics`
    );
  });
}

document.querySelectorAll('[data-theme-opt]').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.themeOpt);
    showToast(btn.dataset.themeOpt === 'paper' ? 'Paper Bhittepatro theme' : 'Dark console theme');
  });
});

const printPatroBtn = $('print-patro-btn');
if (printPatroBtn) {
  printPatroBtn.addEventListener('click', () => {
    document.body.classList.remove('printing-cina', 'printing-bhittepatro');
    window.print();
  });
}

(function initBhittepatroPdfExport() {
  const modal = $('bhitte-pdf-modal');
  const openBtn = $('export-patro-pdf-btn');
  const closeBtn = $('bhitte-pdf-close');
  const cancelBtn = $('bhitte-pdf-cancel');
  const scopeSel = $('bhitte-pdf-scope');
  const startSel = $('bhitte-pdf-start');
  const auspiciousChk = $('bhitte-pdf-auspicious');
  const runBtn = $('bhitte-pdf-run');
  const noteEl = $('bhitte-pdf-preview-note');
  if (!modal || !openBtn) return;

  const updateNote = () => {
    if (!noteEl) return;
    const count = parseInt(scopeSel?.value || '12', 10) || 12;
    const startMonth = startSel?.value === 'baisakh' ? 1 : state.monthIndex;
    const startYear = state.monthYear;
    const endIdx = startMonth - 1 + count - 1;
    const endYear = startYear + Math.floor(endIdx / 12);
    const endMonth = (endIdx % 12) + 1;
    const obs = getActiveCity();
    const withHi = auspiciousChk?.checked ? 'with Auspicious Festivals, Ekadashi & Yoga digest' : 'clean calendar grid only';
    noteEl.textContent = `${count} A4 Landscape sheet${count > 1 ? 's' : ''} · ${BS_MONTH_NAMES[startMonth - 1]} ${startYear} → ${BS_MONTH_NAMES[endMonth - 1]} ${endYear} BS · ${obs.name} (${withHi})`;
  };

  const closeModal = () => modal.classList.remove('open');
  openBtn.addEventListener('click', () => {
    updateNote();
    modal.classList.add('open');
  });
  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  [scopeSel, startSel, auspiciousChk].forEach((el) => {
    if (el) el.addEventListener('change', updateNote);
  });

  if (runBtn) {
    runBtn.addEventListener('click', () => {
      const container = $('bhitte-print-container');
      const count = parseInt(scopeSel?.value || '12', 10) || 12;
      const startMonth = startSel?.value === 'baisakh' ? 1 : state.monthIndex;
      const includeAuspicious = Boolean(auspiciousChk?.checked);
      closeModal();
      const renderedCount = renderBhittepatroPrintSheets(container, {
        startBsYear: state.monthYear,
        startBsMonth: startMonth,
        pageCount: count,
        includeAuspicious,
        profile: state.profile,
        observer: getActiveCity(),
        customRules: loadCustomEventsStorage(),
        lang: state.lang,
      });
      document.body.classList.remove('printing-cina');
      document.body.classList.add('printing-bhittepatro');
      showToast(`Prepared ${renderedCount}-page A4 Bhittepatro PDF · Choose Save as PDF`);
      const cleanup = () => document.body.classList.remove('printing-bhittepatro');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
      setTimeout(cleanup, 2500);
    });
  }
})();

const exportMonthCsvBtn = $('export-month-csv-btn');
if (exportMonthCsvBtn) {
  exportMonthCsvBtn.addEventListener('click', () => {
    const csv = generateMonthPanchangCsv(state.monthYear, state.monthIndex, state.profile, getActiveCity());
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nmiti-panchang-${state.monthYear}-${String(state.monthIndex).padStart(2, '0')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported Panchang CSV (${BS_MONTH_NAMES[state.monthIndex - 1]} ${state.monthYear})`);
  });
}

const exportEclipsesCsvBtn = $('export-eclipses-csv-btn');
if (exportEclipsesCsvBtn) {
  exportEclipsesCsvBtn.addEventListener('click', () => {
    if (!state.lastEclipses || state.lastEclipses.length === 0) {
      showToast(`No eclipses to export for AD ${state.eclipseYear}.`);
      return;
    }
    const csv = generateEclipsesCsv(state.lastEclipses);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nmiti-eclipses-${state.eclipseYear}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported Eclipses CSV (AD ${state.eclipseYear})`);
  });
}

const eclipseSel = $('nepal-eclipse-select');
if (eclipseSel) {
  eclipseSel.addEventListener('change', (e) => {
    state.selectedEclipseIndex = parseInt(e.target.value, 10) || 0;
    renderNepalEclipseMap(state.lastEclipses);
  });
}

const birthSaveBtn = $('birth-save-btn');
if (birthSaveBtn) {
  birthSaveBtn.addEventListener('click', saveCurrentBirthChart);
}

const exportChartsBtn = $('export-charts-btn');
if (exportChartsBtn) {
  exportChartsBtn.addEventListener('click', () => {
    const json = JSON.stringify(loadSavedCharts(), null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nmiti-saved-charts.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Exported saved charts JSON');
  });
}

const backupModal = $('backup-modal');
const openBackupModal = () => {
  if ($('backup-status')) $('backup-status').textContent = '';
  if (backupModal) backupModal.classList.add('open');
};
if ($('backup-export-enc-btn')) $('backup-export-enc-btn').addEventListener('click', openBackupModal);
if ($('backup-import-btn')) $('backup-import-btn').addEventListener('click', openBackupModal);
if ($('backup-modal-close') && backupModal) {
  $('backup-modal-close').addEventListener('click', () => backupModal.classList.remove('open'));
}
if (backupModal) {
  backupModal.addEventListener('click', (e) => {
    if (e.target === backupModal) backupModal.classList.remove('open');
  });
}
if ($('backup-download-enc-btn')) {
  $('backup-download-enc-btn').addEventListener('click', async () => {
    const statusEl = $('backup-status');
    const pass = $('backup-passphrase')?.value || '';
    try {
      const payload = {
        charts: loadSavedCharts(),
        customCities: loadCustomCities(),
        customEvents: loadCustomEventsStorage(),
      };
      const env = await encryptBackupPayload(payload, pass);
      const blob = new Blob([JSON.stringify(env, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nmiti-backup-${fmtDate(state.todayNpt.ad)}.nmiti.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (statusEl) statusEl.textContent = 'Encrypted backup downloaded.';
      showToast('Downloaded encrypted backup');
    } catch (err) {
      if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Encryption error';
    }
  });
}
if ($('backup-file-input')) {
  $('backup-file-input').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const statusEl = $('backup-status');
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error('Backup file exceeds the 5 MB safety limit');
      }
      const text = await file.text();
      const parsed = JSON.parse(text);
      let restored;
      if (parsed && parsed.format === 'nmiti-encrypted-backup-v1') {
        const pass = $('backup-passphrase')?.value || '';
        restored = await decryptBackupPayload(parsed, pass);
      } else if (Array.isArray(parsed)) {
        restored = { charts: parsed, customCities: [], customEvents: [] };
      } else if (parsed && Array.isArray(parsed.charts)) {
        restored = parsed;
      } else {
        throw new Error('Unrecognized backup file');
      }
      const validCharts = sanitizeSavedCharts(restored?.charts);
      const validCities = sanitizeCustomCities(restored?.customCities);
      const validEvents = sanitizeCustomEvents(restored?.customEvents);
      if (validCharts.length > 0) {
        const mergedCharts = [...validCharts, ...loadSavedCharts()]
          .filter((c, i, arr) => arr.findIndex((x) => x.id === c.id) === i)
          .slice(0, 100);
        saveSavedCharts(mergedCharts);
      }
      if (validCities.length > 0) {
        const mergedCities = [...validCities, ...loadCustomCities()]
          .filter((c, i, arr) => arr.findIndex((x) => x.id === c.id) === i)
          .slice(0, 100);
        saveCustomCities(mergedCities);
        populateCitySelectors();
      }
      if (validEvents.length > 0) {
        const mergedEvents = [...validEvents, ...loadCustomEventsStorage()]
          .filter((ev, i, arr) => arr.findIndex((x) => x.id === ev.id) === i)
          .slice(0, 200);
        saveCustomEventsStorage(mergedEvents);
        if (customDaysHandle) customDaysHandle.refresh();
        renderMonth();
        renderToday();
      }
      renderSavedCharts();
      if (statusEl) statusEl.textContent = `Restored ${validCharts.length} chart(s), ${validCities.length} city pin(s), and ${validEvents.length} custom day(s).`;
      showToast('Backup restored on-device');
    } catch (err) {
      if (statusEl) statusEl.textContent = err instanceof Error ? err.message : 'Restore failed';
    } finally {
      e.target.value = '';
    }
  });
}

document.querySelectorAll('[data-slot-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.slotMode = btn.dataset.slotMode;
    document.querySelectorAll('[data-slot-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.slotMode === state.slotMode);
    });
    renderSky();
  });
});

const dashaModeSel = $('dasha-mode-select');
if (dashaModeSel) {
  dashaModeSel.addEventListener('change', (e) => {
    state.dashaMode = e.target.value;
    renderSky();
  });
}

const birthBtn = $('birth-convert-btn');
if (birthBtn) {
  birthBtn.addEventListener('click', () => runBirthRecordTool(true));
}

const benchBtn = $('run-bench-btn');
if (benchBtn) {
  benchBtn.addEventListener('click', renderBenchmark);
}

const muhBtn = $('find-muhurat-btn');
if (muhBtn) {
  muhBtn.addEventListener('click', renderMuhurats);
}

const gmBtn = $('gm-calc-btn');
if (gmBtn) {
  gmBtn.addEventListener('click', renderGunMilan);
}

const gmMatchBtn = $('gm-match-profiles-btn');
if (gmMatchBtn) {
  gmMatchBtn.addEventListener('click', runProfileMatchTool);
}

// Initialize
const savedCity = safeStorageGet(CITY_STORAGE_KEY);
const initialPool = [...loadCustomCities(), ...GLOBAL_CITIES];
if (savedCity && initialPool.some((c) => c.id === savedCity)) {
  state.selectedCityId = savedCity;
  state.skyObserverId = savedCity;
}
applyTheme(safeStorageGet(THEME_STORAGE_KEY) || 'dark');
populateConvMonths();
populateCitySelectors();
populateSaaitFestivalSelect();
syncSelectedCity(state.selectedCityId, false);
$('conv-year').value = String(state.todayNpt.bs.year);
$('conv-month').value = String(state.todayNpt.bs.month);
$('conv-day').value = String(state.todayNpt.bs.day);
const horoscopeProfileSel = $('horoscope-profile-select');
if (horoscopeProfileSel) {
  horoscopeProfileSel.addEventListener('change', (e) => {
    state.horoscopeChoice = e.target.value;
    safeStorageSet(HOROSCOPE_CHOICE_KEY, state.horoscopeChoice);
    renderDailyHoroscope();
  });
}

const openCinaFromTodayBtn = $('open-cina-from-today-btn');
if (openCinaFromTodayBtn) {
  openCinaFromTodayBtn.addEventListener('click', () => {
    setView('sky');
    applySkyFocus('cina');
    $('ws-kundali')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

const savedLang = safeStorageGet(LANG_STORAGE_KEY);
if (savedLang === 'en' || savedLang === 'ne') {
  state.lang = savedLang;
  document.querySelectorAll('[data-lang]').forEach((b) => {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  });
}
const savedHorizon = safeStorageGet(HOROSCOPE_HORIZON_KEY);
if (savedHorizon && ['daily', 'weekly', 'monthly'].includes(savedHorizon)) {
  state.horoscopeHorizon = savedHorizon;
}

document.querySelectorAll('[data-horoscope-horizon]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.horoscopeHorizon = btn.dataset.horoscopeHorizon;
    state.selectedTimelineIdx = 0;
    safeStorageSet(HOROSCOPE_HORIZON_KEY, state.horoscopeHorizon);
    renderDailyHoroscope();
  });
});

function initOrbitTimelapse() {
  const prevBtn = $('orbit-prev-day');
  const nextBtn = $('orbit-next-day');
  const todayBtn = $('orbit-today-btn');
  const playBtn = $('orbit-play-btn');

  const histYearBtn = $('orbit-hist-year');
  const hist2058Btn = $('orbit-hist-2058');
  const foreYearBtn = $('orbit-fore-year');
  const fore2085Btn = $('orbit-fore-2085');

  if (prevBtn) prevBtn.addEventListener('click', () => stepOrbitDate(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => stepOrbitDate(1));
  if (histYearBtn) histYearBtn.addEventListener('click', () => { stopOrbitPlayback(); stepOrbitDate(-365); });
  if (hist2058Btn) hist2058Btn.addEventListener('click', () => jumpOrbitToBs(2058, 1, 1));
  if (foreYearBtn) foreYearBtn.addEventListener('click', () => { stopOrbitPlayback(); stepOrbitDate(365); });
  if (fore2085Btn) fore2085Btn.addEventListener('click', () => jumpOrbitToBs(2085, 1, 1));
  if (todayBtn) {
    todayBtn.addEventListener('click', () => {
      stopOrbitPlayback();
      state.orbitDateOffsetDays = 0;
      renderToday();
    });
  }
  if (playBtn) playBtn.addEventListener('click', toggleOrbitPlayback);

  document.querySelectorAll('[data-orbit-speed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sp = Number(btn.dataset.orbitSpeed);
      if (!Number.isFinite(sp) || sp <= 0) return;
      state.orbitSpeed = sp;
      syncOrbitTimelapseUi();
      if (state.orbitPlaying) startOrbitPlayback();
    });
  });
  syncOrbitTimelapseUi();
}

function requestGpsPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator) || !navigator.geolocation) {
      reject(new Error('UNSUPPORTED'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    });
  });
}

function getGpsErrorMessage(err) {
  const s = UI_STRINGS[state.lang];
  if (!err) return s.geoUnavailable;
  if (err.message === 'UNSUPPORTED') return s.geoUnsupported;
  if (err.code === 1) return s.geoDenied;
  if (err.code === 3) return s.geoTimeout;
  return s.geoUnavailable;
}

function fillCustomCityModalFromCoords(latDeg, lonDeg, elevM) {
  const latEl = $('custom-city-lat');
  const lonEl = $('custom-city-lon');
  const tzEl = $('custom-city-tz');
  const elevEl = $('custom-city-elev');
  if (latEl) latEl.value = latDeg.toFixed(4);
  if (lonEl) lonEl.value = lonDeg.toFixed(4);
  if (tzEl) {
    const offsetHrs = Math.round((-new Date().getTimezoneOffset() / 60) * 4) / 4;
    tzEl.value = String(offsetHrs);
  }
  if (elevEl && Number.isFinite(elevM) && elevM >= 0) {
    elevEl.value = String(Math.round(elevM));
  }
}

async function detectNearestCityWithGps() {
  const s = UI_STRINGS[state.lang];
  const btn = $('geo-locate-btn');
  const label = $('geo-locate-label');
  if (btn) {
    btn.disabled = true;
    btn.classList.add('is-locating');
  }
  if (label) label.textContent = s.geoLocating;
  try {
    const pos = await requestGpsPosition();
    const { latitude, longitude, altitude } = pos.coords;
    const match = findNearestGlobalCity(latitude, longitude, loadCustomCities());
    state.cityFilterQuery = '';
    if ($('global-city-search')) $('global-city-search').value = '';
    populateCitySelectors('');
    syncSelectedCity(match.city.id, true);
    const distTxt = state.lang === 'ne' ? `${toDevanagariDigits(match.distanceKm)} किमी` : `${match.distanceKm} km`;
    if (match.distanceKm > 50) {
      fillCustomCityModalFromCoords(latitude, longitude, altitude);
      showToast(`${s.geoMatched}: ${match.city.name} (${distTxt}). ${s.geoFarHint}`);
    } else {
      showToast(`${s.geoMatched}: ${match.city.name} (${distTxt})`);
    }
  } catch (err) {
    showToast(getGpsErrorMessage(err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('is-locating');
    }
    if (label) label.textContent = UI_STRINGS[state.lang].geoLocateBtn;
  }
}

function initGeolocation() {
  const btn = $('geo-locate-btn');
  if (btn) btn.addEventListener('click', detectNearestCityWithGps);

  const fillBtn = $('custom-city-gps-btn');
  if (fillBtn) {
    fillBtn.addEventListener('click', async () => {
      const errEl = $('custom-city-err');
      if (errEl) errEl.textContent = '';
      fillBtn.disabled = true;
      fillBtn.classList.add('is-locating');
      try {
        const pos = await requestGpsPosition();
        fillCustomCityModalFromCoords(pos.coords.latitude, pos.coords.longitude, pos.coords.altitude);
        showToast(UI_STRINGS[state.lang].geoFillBtn);
      } catch (err) {
        if (errEl) errEl.textContent = getGpsErrorMessage(err);
      } finally {
        fillBtn.disabled = false;
        fillBtn.classList.remove('is-locating');
      }
    });
  }
}

function initCommandPalette() {
  const modal = $('cmd-palette-modal');
  const openBtn = $('cmd-open-btn');
  const closeBtn = $('cmd-close-btn');
  const input = $('cmd-search-input');
  const resultsEl = $('cmd-results');
  if (!modal || !input || !resultsEl) return;

  let activeItems = [];
  let selectedIdx = 0;

  const close = () => {
    modal.classList.remove('open');
  };

  const getBaseCommands = () => {
    const s = UI_STRINGS[state.lang];
    return [
      { group: 'Views', label: s.navToday, meta: 'View', action: () => setView('today') },
      { group: 'Views', label: s.navMonth, meta: 'View', action: () => setView('month') },
      { group: 'Views', label: s.navConvert, meta: 'View', action: () => setView('convert') },
      { group: 'Views', label: s.festSaait, meta: 'Map', action: () => { state.festMode = 'saait'; setView('festivals'); } },
      { group: 'Views', label: s.navSky, meta: 'Cina', action: () => setView('sky') },
      { group: 'Views', label: s.navAccuracy, meta: 'Audit', action: () => setView('accuracy') },
      { group: 'Actions', label: `${s.geoLocateBtn} · ${s.geoMatched}`, meta: 'GPS', action: () => detectNearestCityWithGps() },
      { group: 'Actions', label: state.orbitPlaying ? s.orbitPause : s.orbitPlay, meta: 'Orbit', action: () => { setView('today'); toggleOrbitPlayback(); } },
      { group: 'Actions', label: `${s.themeDark} / ${s.themePaper}`, meta: 'Theme', action: () => applyTheme(state.theme === 'dark' ? 'paper' : 'dark') },
      { group: 'Actions', label: state.lang === 'en' ? 'Switch to नेपाली' : 'Switch to English', meta: 'Lang', action: () => {
        state.lang = state.lang === 'en' ? 'ne' : 'en';
        safeStorageSet(LANG_STORAGE_KEY, state.lang);
        document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === state.lang));
        applyLocale();
      } },
      { group: 'Actions', label: s.cinaPrintBtn, meta: 'PDF', action: () => { setView('sky'); applySkyFocus('cina'); setTimeout(() => $('print-cina-btn')?.click(), 60); } },
      { group: 'Actions', label: 'Multi-Page Bhittepatro PDF Export (1–12 Months)', meta: 'PDF', action: () => { setView('month'); setTimeout(() => $('export-patro-pdf-btn')?.click(), 60); } },
      { group: 'Actions', label: 'Upcoming Total Lunar Eclipse Countdown (Nepal)', meta: 'Grahan', action: () => { setView('sky'); applySkyFocus('all'); setTimeout(() => $('eclipse-countdown-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); } },
      { group: 'Actions', label: 'Build Own Days & Custom Festivals', meta: 'Custom', action: () => { setView('festivals'); setTimeout(() => $('custom-days-panel')?.scrollIntoView({ behavior: 'smooth' }), 60); } },
      { group: 'Actions', label: s.addCustomCity, meta: 'Pin', action: () => $('open-custom-city-btn')?.click() },
      { group: 'Actions', label: s.encryptedBackupBtn, meta: 'AES', action: () => $('backup-export-enc-btn')?.click() },
    ];
  };

  const highlightSelected = () => {
    const nodes = resultsEl.querySelectorAll('.cmd-item');
    nodes.forEach((n, idx) => n.classList.toggle('is-selected', idx === selectedIdx));
    nodes[selectedIdx]?.scrollIntoView({ block: 'nearest' });
  };

  const renderList = (query = '') => {
    const q = query.trim().toLowerCase();
    const s = UI_STRINGS[state.lang];
    const base = getBaseCommands().filter((c) => !q || `${c.label} ${c.group} ${c.meta}`.toLowerCase().includes(q));
    const cityHits = searchGlobalCities(q, loadCustomCities()).slice(0, q ? 12 : 6).map((c) => ({
      group: 'Cities',
      label: state.lang === 'ne' && c.nameNe ? `${c.nameNe} (${c.name})` : `${c.name}, ${c.country}`,
      meta: c.tzLabel,
      action: () => {
        syncSelectedCity(c.id, true);
        showToast(`${c.name} (${c.country})`);
      },
    }));

    activeItems = [...base, ...cityHits];
    selectedIdx = 0;
    resultsEl.innerHTML = '';

    if (activeItems.length === 0) {
      const empty = document.createElement('div');
      empty.style.padding = '16px';
      empty.style.textAlign = 'center';
      empty.style.fontSize = '13px';
      empty.style.color = 'var(--text-muted)';
      empty.textContent = s.cmdEmpty;
      resultsEl.appendChild(empty);
      return;
    }

    let lastGroup = '';
    activeItems.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const gl = document.createElement('div');
        gl.className = 'cmd-group-label';
        gl.textContent = lastGroup;
        resultsEl.appendChild(gl);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item${idx === 0 ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'option');
      const lbl = document.createElement('span');
      lbl.textContent = item.label;
      const meta = document.createElement('span');
      meta.className = 'cmd-item-meta';
      meta.textContent = item.meta;
      btn.append(lbl, meta);
      btn.addEventListener('click', () => {
        close();
        item.action();
      });
      resultsEl.appendChild(btn);
    });
  };

  const open = () => {
    input.value = '';
    renderList('');
    modal.classList.add('open');
    setTimeout(() => input.focus(), 20);
  };

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  input.addEventListener('input', (e) => renderList(e.target.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx + 1) % activeItems.length;
        highlightSelected();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeItems.length) {
        selectedIdx = (selectedIdx - 1 + activeItems.length) % activeItems.length;
        highlightSelected();
      }
    } else if (e.key === 'Enter' && activeItems[selectedIdx]) {
      e.preventDefault();
      const chosen = activeItems[selectedIdx];
      close();
      chosen.action();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });

  document.addEventListener('keydown', (e) => {
    const isCmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    if (isCmdK) {
      e.preventDefault();
      if (modal.classList.contains('open')) close();
      else open();
    } else if (e.key === 'Escape' && modal.classList.contains('open')) {
      close();
    }
  });
}

let customDaysHandle = null;
let globalEclipseMapHandle = null;

function loadEclipseAlertPrefs() {
  const raw = safeStorageGet(ECLIPSE_ALERT_STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (Number.isFinite(parsed.leadMin)) state.eclipseAlertLeadMin = parsed.leadMin;
    if (typeof parsed.browserNotif === 'boolean') state.eclipseBrowserNotif = parsed.browserNotif;
  } catch {
    // Ignore malformed prefs
  }
}

function saveEclipseAlertPrefs() {
  safeStorageSet(
    ECLIPSE_ALERT_STORAGE_KEY,
    JSON.stringify({
      leadMin: state.eclipseAlertLeadMin,
      browserNotif: state.eclipseBrowserNotif,
    })
  );
}

function getNepalCountdownObserver() {
  const city = getActiveCity();
  if (Math.abs(city.tzOffsetHours - 5.75) < 0.01) return city;
  return OBSERVER_PRESETS[0];
}

function syncEclipseAlertUi() {
  const isNe = state.lang === 'ne';
  const leadSel = $('eclipse-alert-lead');
  if (leadSel) leadSel.value = String(state.eclipseAlertLeadMin);
  const notifBtn = $('eclipse-notif-toggle-btn');
  if (notifBtn) {
    const perm = getBrowserNotifPermission();
    notifBtn.disabled = perm === 'denied';
    const active = state.eclipseBrowserNotif && perm === 'granted';
    notifBtn.setAttribute('aria-pressed', String(active));
    if (perm === 'denied') {
      notifBtn.textContent = isNe ? 'ग्रहण सूचना रोक्का' : 'Alerts Blocked';
    } else if (active) {
      notifBtn.textContent = isNe ? 'ग्रहण सूचना चालु' : 'Eclipse Alert: ON';
    } else {
      notifBtn.textContent = isNe ? 'ग्रहण सूचना चालु गर्नुहोस्' : 'Eclipse Browser Alert';
    }
  }
}

function updateEclipseCountdownWidget() {
  const panel = $('eclipse-countdown-panel');
  if (!panel) return;
  const isNe = state.lang === 'ne';
  const locDigits = (val) => (isNe ? toDevanagariDigits(val) : String(val));
  const nepalObs = getNepalCountdownObserver();
  const nowMs = Date.now();
  const upcoming = findUpcomingEclipse({
    nowUtcMs: nowMs,
    observer: nepalObs,
    kind: 'lunar',
    phaseType: 'total',
    visibleOnly: true,
    maxSearchYears: 12,
  });

  if (!upcoming) {
    state.lastCountdownEclipse = null;
    if ($('eclipse-cd-title')) {
      $('eclipse-cd-title').textContent = isNe
        ? 'आगामी १२ वर्षमा खग्रास चन्द्रग्रहण भेटिएन'
        : 'No visible Total Lunar Eclipse in search window';
    }
    return;
  }

  state.lastCountdownEclipse = upcoming;
  const cd = evaluateEclipseCountdown(
    upcoming,
    nowMs,
    state.eclipseAlertLeadMin,
    state.firedEclipseKeys
  );
  const bs = adToBs(upcoming.nptDate, state.profile);
  const bsLabel = isNe
    ? `${toDevanagariDigits(bs.year)} ${BS_MONTH_NAMES_NE[bs.month - 1]} ${toDevanagariDigits(bs.day)} वि.सं.`
    : `${BS_MONTH_NAMES[bs.month - 1]} ${bs.day}, ${bs.year} BS`;

  if ($('eclipse-cd-kicker')) {
    $('eclipse-cd-kicker').textContent = isNe
      ? `आगामी खग्रास चन्द्रग्रहण (${nepalObs.name} बाट देखिने)`
      : `Upcoming Total Lunar Eclipse (Visible in ${nepalObs.name}, Nepal)`;
  }
  if ($('eclipse-cd-title')) {
    $('eclipse-cd-title').textContent = isNe
      ? `खग्रास चन्द्रग्रहण · ${bsLabel}`
      : `Khagras Chandra Grahan · ${bsLabel}`;
  }
  if ($('eclipse-cd-meta')) {
    const activeCity = getActiveCity();
    const diasporaNote = activeCity.id !== nepalObs.id ? ` · Viewing from ${activeCity.name}` : '';
    $('eclipse-cd-meta').textContent =
      `${locDigits(fmtDate(upcoming.nptDate))} ${locDigits(upcoming.nptTime)} NPT · Max Alt ${locDigits(upcoming.bodyAltitudeDeg)}° · Mag ${locDigits(upcoming.magnitude.toFixed(3))} · Sutak ${upcoming.sutakStartNpt || '--'}–${upcoming.sutakEndNpt || '--'}${diasporaNote}`;
  }

  if ($('ec-days')) $('ec-days').textContent = locDigits(pad(cd.days));
  if ($('ec-hours')) $('ec-hours').textContent = locDigits(pad(cd.hours));
  if ($('ec-mins')) $('ec-mins').textContent = locDigits(pad(cd.minutes));
  if ($('ec-secs')) $('ec-secs').textContent = locDigits(pad(cd.seconds));

  if ($('eclipse-cd-stage')) {
    const stageStr = isNe
      ? cd.stage === 'totality'
        ? 'अवस्था: खग्रास पूर्ण ग्रहण चालु'
        : cd.stage === 'partial'
          ? 'अवस्था: आंशिक स्पर्श चालु'
          : cd.stage === 'sutak-active'
            ? 'अवस्था: सूतक काल चालु · स्पर्श प्रतीक्षा'
            : 'अवस्था: प्रथम स्पर्श (C1) प्रतीक्षा'
      : `Stage: ${cd.stageLabel} · ${cd.nextMilestoneLabel}`;
    $('eclipse-cd-stage').textContent = stageStr;
  }
  if ($('eclipse-cd-contacts')) {
    $('eclipse-cd-contacts').textContent =
      `C1 ${upcoming.c1Npt || '--'} · C2–C3 ${upcoming.c2Npt || '--'}–${upcoming.c3Npt || '--'} · C4 ${upcoming.c4Npt || '--'}`;
  }
  if ($('eclipse-cd-bar')) {
    $('eclipse-cd-bar').style.width = `${cd.eclipseProgressPct}%`;
  }

  if (cd.shouldNotify && state.eclipseBrowserNotif) {
    state.firedEclipseKeys.add(cd.alertKey);
    playSaaitChime(state.chimePreset);
    const title = isNe
      ? `खग्रास चन्द्रग्रहण चेतावनी (${nepalObs.name})`
      : `Total Lunar Eclipse Alert (${nepalObs.name})`;
    const body = `${bsLabel} (${fmtDate(upcoming.nptDate)}): ${cd.nextMilestoneLabel} · C1 ${upcoming.c1Npt || upcoming.nptTime} NPT`;
    sendBrowserNotification(title, body, cd.alertKey, true);
    showToast(body);
  }
}

let eclipseCountdownTimerId = null;

function initEclipseCountdownPanel() {
  loadEclipseAlertPrefs();
  syncEclipseAlertUi();

  const leadSel = $('eclipse-alert-lead');
  const notifBtn = $('eclipse-notif-toggle-btn');
  const testBtn = $('eclipse-test-alert-btn');
  const focusBtn = $('eclipse-focus-map-btn');
  const icsBtn = $('eclipse-download-ics-btn');

  if (leadSel) {
    leadSel.addEventListener('change', (e) => {
      state.eclipseAlertLeadMin = parseInt(e.target.value, 10) || 60;
      saveEclipseAlertPrefs();
      updateEclipseCountdownWidget();
    });
  }

  if (notifBtn) {
    notifBtn.addEventListener('click', async () => {
      const isNe = state.lang === 'ne';
      const perm = getBrowserNotifPermission();
      if (perm === 'unsupported') {
        showToast(isNe ? 'यो ब्राउजरमा सूचना उपलब्ध छैन' : 'Browser notifications are not supported here');
        return;
      }
      if (perm === 'denied') {
        showToast(isNe ? 'ब्राउजर सेटिङमा सूचना बन्द गरिएको छ' : 'Notifications blocked in browser settings');
        return;
      }
      if (state.eclipseBrowserNotif && perm === 'granted') {
        state.eclipseBrowserNotif = false;
        saveEclipseAlertPrefs();
        syncEclipseAlertUi();
        showToast(isNe ? 'चन्द्रग्रहण सूचना बन्द गरियो' : 'Eclipse browser alert disabled');
        return;
      }
      try {
        const result = perm === 'granted' ? 'granted' : await window.Notification.requestPermission();
        if (result === 'granted') {
          state.eclipseBrowserNotif = true;
          saveEclipseAlertPrefs();
          syncEclipseAlertUi();
          const ev = state.lastCountdownEclipse;
          sendBrowserNotification(
            isNe ? 'एनमिति ग्रहण सूचना चालु' : 'nMiti Total Lunar Eclipse Alert Active',
            ev
              ? `Tracking ${fmtDate(ev.nptDate)} ${ev.nptTime} NPT (${state.eclipseAlertLeadMin}m lead).`
              : 'Eclipse notification trigger armed.',
            'nmiti-eclipse-armed',
            true
          );
          showToast(isNe ? 'चन्द्रग्रहण ब्राउजर सूचना चालु भयो' : 'Eclipse alert armed');
        } else {
          state.eclipseBrowserNotif = false;
          saveEclipseAlertPrefs();
          syncEclipseAlertUi();
          showToast(isNe ? 'सूचना अनुमति दिइएन' : 'Notification permission declined');
        }
      } catch {
        showToast(isNe ? 'सूचना अनुरोध असफल भयो' : 'Could not enable notification');
      }
    });
  }

  if (testBtn) {
    testBtn.addEventListener('click', async () => {
      const isNe = state.lang === 'ne';
      const ev = state.lastCountdownEclipse;
      playSaaitChime(state.chimePreset);
      if (getBrowserNotifPermission() === 'granted') {
        await sendBrowserNotification(
          isNe ? 'परीक्षण: खग्रास चन्द्रग्रहण चेतावनी' : 'Test Alert: Total Lunar Eclipse',
          ev
            ? `${fmtDate(ev.nptDate)} · C1 ${ev.c1Npt || ev.nptTime} NPT · Sutak ${ev.sutakStartNpt || '--'}`
            : 'Eclipse browser alert & chime are working offline.',
          'nmiti-eclipse-test',
          true
        );
      } else if (getBrowserNotifPermission() === 'default' && 'Notification' in window) {
        const perm = await window.Notification.requestPermission().catch(() => 'default');
        if (perm === 'granted') {
          state.eclipseBrowserNotif = true;
          saveEclipseAlertPrefs();
          syncEclipseAlertUi();
          await sendBrowserNotification(
            'Total Lunar Eclipse Alert Armed',
            ev ? `${fmtDate(ev.nptDate)} ${ev.nptTime} NPT` : 'Offline alert ready.',
            'nmiti-eclipse-test',
            true
          );
        }
      }
      showToast(
        ev
          ? `Eclipse test alert fired (${fmtDate(ev.nptDate)} ${ev.nptTime} NPT)`
          : 'Eclipse test chime fired'
      );
    });
  }

  if (focusBtn) {
    focusBtn.addEventListener('click', () => {
      const ev = state.lastCountdownEclipse;
      if (!ev) return;
      const evIso = fmtDate(ev.nptDate);
      state.eclipseYear = ev.nptDate.year;
      const list = findEclipsesInYear(ev.nptDate.year, getNepalCountdownObserver());
      const hitIdx = list.findIndex((item) => fmtDate(item.nptDate) === evIso);
      state.selectedEclipseIndex = hitIdx >= 0 ? hitIdx : 0;
      setView('sky');
      applySkyFocus('eclipse');
      if (globalEclipseMapHandle && typeof globalEclipseMapHandle.focusEclipse === 'function') {
        globalEclipseMapHandle.focusEclipse(ev.nptDate.year, evIso);
      }
      $('ws-eclipse')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      showToast(`Focused maps on ${evIso} Total Lunar Eclipse`);
    });
  }

  if (icsBtn) {
    icsBtn.addEventListener('click', () => {
      const ev = state.lastCountdownEclipse;
      if (!ev) return;
      const nepalObs = getNepalCountdownObserver();
      downloadIcs(
        generateEclipseIcs(ev, nepalObs.name),
        `nepal-total-lunar-eclipse-${fmtDate(ev.nptDate)}.ics`,
        `Exported Total Lunar Eclipse alert .ics (${fmtDate(ev.nptDate)})`
      );
    });
  }

  updateEclipseCountdownWidget();
  if (eclipseCountdownTimerId) clearInterval(eclipseCountdownTimerId);
  eclipseCountdownTimerId = setInterval(updateEclipseCountdownWidget, 1000);
}

initOrbitInteractions();
initOrbitTimelapse();
initGeolocation();
initCommandPalette();
initSaaitChimeAlerts();
initPwaAndInstall();
renderSavedCharts();
renderGunMilan();
renderToday();
applyLocale();

attachSaaitShareCopyButton(
  document.querySelector('#save-saait-card-btn')?.parentElement,
  () => state.lastSaaitSpotlight,
  showToast
);
mountTithiPlanner(
  document.getElementById('tithi-planner-panel'),
  () => ({ profile: state.profile, observer: getActiveCity() }),
  showToast
);
customDaysHandle = mountCustomDaysWorkbench(
  document.getElementById('custom-days-panel'),
  () => ({ bsYear: state.festYear || state.todayNpt.bs.year, profile: state.profile, observer: getActiveCity() }),
  showToast,
  () => {
    renderMonth();
    renderToday();
  }
);
globalEclipseMapHandle = mountGlobalEclipseMap(
  document.getElementById('global-eclipse-map-panel'),
  () => ({ observer: getActiveCity() }),
  showToast
);
initEclipseCountdownPanel();
mountProfileDiffPanel(
  document.getElementById('profile-diff-panel'),
  () => getActiveCity(),
  showToast
);
mountVerificationLab(
  document.getElementById('verification-lab-panel'),
  showToast
);
