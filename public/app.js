import {
  adToBs,
  adToBsSourced,
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  bsToAd,
  bsToAdSourced,
  compareCinaProfiles,
  compareDayAcrossProfiles,
  compareProfiles,
  compareSunrises,
  computeAshtakavarga,
  computeChoghadiya,
  computeGunMilan,
  computeHijriDate,
  computeHora,
  computeNavagrahaChart,
  computePersonalDayBriefing,
  computeShadbala,
  computeShodashvarga,
  computeSunriseSunsetUtc,
  computeVimshottariDasha,
  createCustomGlobalCity,
  decryptBackupPayload,
  encryptBackupPayload,
  evaluateSpecialYogas,
  findBoundaryDays,
  findEclipsesInYear,
  findMuhurats,
  formatObserverTime,
  FROZEN_FORECAST_2084,
  generateCinaDossier,
  generateEkadashiIcs,
  generateFestivalsIcs,
  generateGlobalSaaitIcs,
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
  resolveAllMajorSaaitsForCity,
  resolveCityUtcOffsetHours,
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
  scoreReferenceDatasets,
  searchGlobalCities,
  signedDiffDeg,
  toDevanagariDigits,
  UI_STRINGS,
  weekdayIndex,
  WORLD_LANDMASSES,
  VARA_NAMES,
  VERSION,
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
  lastTodayPanchang: null,
  pinnedOrbitKey: null,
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
    return {
      title: 'Sun (Surya)',
      ne: 'सूर्य',
      rows: [
        ['Longitude', `${p.sunLongitude.toFixed(3)}°`],
        ['Rashi', `${p.sunRashi.name} ${p.sunRashi.degreeInSign.toFixed(2)}°`],
        ['Ayana / Ritu', `${p.ayana} · ${p.ritu.name}`],
        ['Rise / Set', `${p.sunriseNpt} / ${p.sunsetNpt}`],
      ],
    };
  }

  if (key === 'moon') {
    return {
      title: 'Moon (Chandra)',
      ne: 'चन्द्र',
      rows: [
        ['Longitude', `${p.moonLongitude.toFixed(3)}°`],
        ['Rashi', `${p.moonRashi.name} ${p.moonRashi.degreeInSign.toFixed(2)}°`],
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

function initOrbitInteractions() {
  bindOrbitTrigger($('sun-hit'), 'sun');
  bindOrbitTrigger($('moon-hit'), 'moon');
  bindOrbitTrigger($('rahu-hit'), 'rahu');
  bindOrbitTrigger($('ketu-hit'), 'ketu');
  bindOrbitTrigger($('earth-hit'), 'earth');
  bindOrbitTrigger($('orbit-sun'), 'sun');
  bindOrbitTrigger($('orbit-moon'), 'moon');
  bindOrbitTrigger($('orbit-elong'), 'elong');

  document.addEventListener('click', (e) => {
    const stage = $('orbit-stage');
    if (stage && !stage.contains(e.target) && !e.target.closest('.orbit-cap-btn')) {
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
    txt.setAttribute('font-family', 'IBM Plex Mono, monospace');
    txt.setAttribute('class', 'orbit-tick-label');
    txt.setAttribute('tabindex', '0');
    txt.setAttribute('role', 'button');
    txt.setAttribute('aria-label', `${RASHI_TOOLTIP_META[i][0]} sector`);
    txt.textContent = labels[i];
    bindOrbitTrigger(txt, `rashi-${i}`);
    g.appendChild(txt);
  }
}

function updateOrbit(sunLon, moonLon, rahuLon = 0, ketuLon = 180) {
  drawZodiacTicks();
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

  const arc = $('elongation-arc');
  if (arc) arc.setAttribute('d', buildElongationArc(sunLon, moonLon, 44));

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

function loadCustomCities() {
  const raw = safeStorageGet(CUSTOM_CITIES_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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
}

function renderToday() {
  const city = getActiveCity();
  const p = getDayPanchang(state.todayNpt.ad, state.profile);
  state.inspectedAd = state.todayNpt.ad;
  state.lastTodayPanchang = p;

  const offHours = resolveCityUtcOffsetHours(city, p.ad);
  const localSun = computeSunriseSunsetUtc(p.ad, city.latDeg, city.lonDeg, { elevationM: city.elevationM || 0 });
  const localRise = formatObserverTime(localSun.sunriseJdUtc, offHours);
  const localSet = formatObserverTime(localSun.sunsetJdUtc, offHours);

  $('today-kicker').textContent = city.id === 'kathmandu' ? UI_STRINGS[state.lang].todayKicker : `${state.lang === 'ne' ? 'आज' : 'Today'} · ${city.name} (${city.country})`;
  $('today-bs').textContent = fmtBsLong(p.bs);
  $('today-bs-ne').textContent = fmtBsNe(p.bs);
  $('today-weekday').textContent = `${p.vara.name} · ${p.vara.nameNe}`;
  $('today-ad').textContent = `${fmtDate(p.ad)} AD`;
  $('today-status').textContent = `${p.tithi.status === 'projected' ? 'Projected' : 'Computed'} · ${p.profile}`;
  $('today-sunrise').textContent = localRise;
  $('today-sunset').textContent = localSet;
  if ($('today-rise-unit')) $('today-rise-unit').textContent = city.tzLabel;
  if ($('today-set-unit')) $('today-set-unit').textContent = city.tzLabel;
  $('today-lunar-month').textContent = p.lunarMonth.value.name;

  updateOrbit(p.sunLongitude, p.moonLongitude, p.rahuLongitude, p.ketuLongitude);
  if (state.pinnedOrbitKey) {
    const anchor = $(`${state.pinnedOrbitKey}-hit`) || $(`orbit-${state.pinnedOrbitKey}`);
    showOrbitTooltip(state.pinnedOrbitKey, anchor, false);
  }

  const tFlags = [];
  if (p.tithi.value.isVriddhi) tFlags.push('Vriddhi');
  if (p.tithi.value.kshayaTithiIndices.length > 0) tFlags.push('Kshaya');
  const tFlagStr = tFlags.length > 0 ? ` · ${tFlags.join(', ')}` : '';

  const limbs = [
    {
      label: 'Tithi',
      name: `${p.tithi.value.paksha} ${p.tithi.value.name}`,
      ne: `${p.tithi.value.pakshaNe} ${p.tithi.value.nameNe}${tFlagStr}`,
      end: `Ends ${p.tithi.value.endsAt} NPT (${fmtGp(p.tithi.value.endsAtGhadiPala)})`,
    },
    {
      label: 'Nakshatra',
      name: `${p.nakshatra.value.name} · P${p.nakshatra.value.pada}`,
      ne: p.nakshatra.value.nameNe,
      end: `Ends ${p.nakshatra.value.endsAt} NPT (${fmtGp(p.nakshatra.value.endsAtGhadiPala)})`,
    },
    {
      label: 'Yoga',
      name: p.yoga.value.name,
      ne: p.yoga.value.nameNe,
      end: `Ends ${p.yoga.value.endsAt} NPT (${fmtGp(p.yoga.value.endsAtGhadiPala)})`,
    },
    {
      label: 'Karana',
      name: p.karana.value.name,
      ne: p.karana.value.nameNe,
      end: `Ends ${p.karana.value.endsAt} NPT (${fmtGp(p.karana.value.endsAtGhadiPala)})`,
    },
    {
      label: 'Vara',
      name: p.vara.name,
      ne: p.vara.nameNe,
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
  const nsText = `NS ${ns.year} ${ns.monthName}${ns.isAdhik ? ' (Adhik)' : ''} ${ns.paksha} ${ns.tithiDay}`;
  const muhurtaSummary = `Abhijit ${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt} · Rahu Kaal ${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}`;
  $('today-profile-note').textContent = `${nsText} · ${p.sunRashi.name} / ${p.moonRashi.name} · ${muhurtaSummary}${p.profileNote ? ` · ${p.profileNote}` : ''}`;

  const saaitStripText = $('today-saait-text');
  if (saaitStripText) {
    try {
      const todayKey = fmtDate(p.ad);
      const allSaaits = resolveAllMajorSaaitsForCity(p.bs.year, city, state.profile);
      const upcoming = allSaaits.find((s) => fmtDate(s.localAd) >= todayKey) ||
        resolveAllMajorSaaitsForCity(p.bs.year + 1, city, state.profile)[0];
      if (upcoming) {
        const shiftText =
          upcoming.dateShiftVsNepalDays === 0
            ? 'Same day as Nepal'
            : `${upcoming.dateShiftVsNepalDays > 0 ? '+' : ''}${upcoming.dateShiftVsNepalDays}d vs Nepal`;
        saaitStripText.textContent = `Next Saait (${city.name}): ${upcoming.festivalName} · ${fmtDate(upcoming.localAd)} (${shiftText}) · Peak ${upcoming.peakTimeLocal} ${upcoming.tzLabel}`;
      }
    } catch {
      saaitStripText.textContent = `Global Saait engine ready for ${city.name}.`;
    }
  }

  const civicStrip = $('today-civic-strip');
  const civicText = $('today-civic-text');
  if (civicStrip && civicText) {
    const todayAdStr = fmtDate(p.ad);
    const raj = getRajpatraHolidays(p.bs.year).filter((h) => h.ad && fmtDate(h.ad) === todayAdStr);
    if (raj.length > 0) {
      civicStrip.style.borderLeft = '3px solid var(--err)';
      civicText.textContent = `Rajpatra public holiday (${raj[0].category} · ${raj[0].tier}): ${raj[0].name} (${raj[0].nameNe})`;
    } else {
      civicStrip.style.borderLeft = '1px solid var(--border)';
      civicText.textContent = `No fixed-date Rajpatra holiday archived for ${todayAdStr} (BS ${p.bs.year}; lunar festival blocks tracked separately).`;
    }
  }
}

function renderMonthSelectors() {
  const sel = $('month-select');
  if (sel.options.length === 0) {
    BS_MONTH_NAMES.forEach((m, i) => {
      const opt = document.createElement('option');
      opt.value = String(i + 1);
      opt.textContent = `${m} (${BS_MONTH_NAMES_NE[i]})`;
      sel.appendChild(opt);
    });
  }
  sel.value = String(state.monthIndex);
  $('year-input').value = String(state.monthYear);
}

function renderMonth() {
  renderMonthSelectors();
  const y = Math.min(2199, Math.max(1901, state.monthYear));
  const m = state.monthIndex;
  const entry = getBsYearEntry(y, state.profile);
  const len = entry.monthLengths[m - 1];
  const firstAd = bsToAd({ year: y, month: m, day: 1 }, state.profile);
  const firstDow = weekdayIndex(firstAd);

  $('month-summary').textContent = `${BS_MONTH_NAMES[m - 1]} ${y} BS · ${len} days · ${entry.totalDays} days in year · ${state.profile}`;

  const grid = $('cal-grid');
  grid.innerHTML = '';

  const dows = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

  const isProjectedYear = y >= 2084;
  const todayStr = fmtDate(state.todayNpt.ad);
  for (let day = 1; day <= len; day++) {
    const ad = bsToAd({ year: y, month: m, day }, state.profile);
    const adStr = fmtDate(ad);
    const dow = (firstDow + day - 1) % 7;
    const p = getDayPanchang(ad, state.profile);
    const civic = holsByAd.get(adStr);
    const fest = festsByAd.get(adStr);

    const btn = document.createElement('button');
    btn.className = 'cal-cell';
    if (dow === 6) btn.classList.add('cal-sat');
    if (adStr === todayStr) btn.classList.add('is-today');
    if (civic) btn.classList.add('is-rajpatra');
    if (fest) btn.classList.add('is-computed-fest');
    if (isProjectedYear) btn.classList.add('is-projected');

    const ariaExtra = [civic ? `Rajpatra: ${civic.name}` : '', fest ? `Festival: ${fest.name}` : ''].filter(Boolean).join(', ');
    btn.setAttribute(
      'aria-label',
      `${BS_MONTH_NAMES[m - 1]} ${day}, ${y} BS (${adStr} AD), ${p.tithi.value.name}${ariaExtra ? `, ${ariaExtra}` : ''}`
    );

    const top = document.createElement('div');
    top.className = 'cal-top';
    const bsSpan = document.createElement('span');
    bsSpan.className = 'cal-bs';
    bsSpan.textContent = String(day);
    const adSpan = document.createElement('span');
    adSpan.className = 'cal-ad';
    adSpan.textContent = String(ad.day);
    top.append(bsSpan, adSpan);
    btn.appendChild(top);

    const tithiEl = document.createElement('div');
    tithiEl.className = 'cal-tithi';
    tithiEl.textContent = `${p.tithi.value.paksha[0]}·${p.tithi.value.name}`;
    btn.appendChild(tithiEl);

    if (civic) {
      const cTag = document.createElement('div');
      cTag.className = 'cal-tag civic';
      cTag.textContent = civic.name;
      btn.appendChild(cTag);
    }
    if (fest && (!civic || fest.name !== civic.name)) {
      const fTag = document.createElement('div');
      fTag.className = 'cal-tag fest';
      fTag.textContent = fest.name;
      btn.appendChild(fTag);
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

  $('sankranti-year').textContent = String(y);
  const tbody = $('sankranti-tbody');
  tbody.innerHTML = '';
  for (let i = 0; i < 12; i++) {
    const sk = entry.sankrantis[i];
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${BS_MONTH_NAMES[i]}</td>
      <td class="mono">${sk.longitudeDeg}°</td>
      <td class="mono">${fmtDate(sk.nptDate)} ${sk.nptTime}</td>
      <td class="mono">${fmtDate(sk.adjustedDay)}</td>
      <td class="mono">${entry.monthLengths[i]} d</td>
      <td style="color:var(--text-muted);">${sk.ruleApplied}</td>
    `;
    tbody.appendChild(tr);
  }
}

function populateConvMonths() {
  const sel = $('conv-month');
  sel.innerHTML = '';
  const names =
    state.convDir === 'bs-to-ad'
      ? BS_MONTH_NAMES
      : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  names.forEach((n, i) => {
    const opt = document.createElement('option');
    opt.value = String(i + 1);
    opt.textContent = `${i + 1} · ${n}`;
    sel.appendChild(opt);
  });
}

function runConvert() {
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
      state.convDir === 'bs-to-ad' ? 'Gregorian (AD) result' : 'Bikram Sambat (BS) result';
    $('conv-result-date').textContent =
      state.convDir === 'bs-to-ad'
        ? `${fmtDate(out)} AD`
        : `${BS_MONTH_NAMES[out.month - 1]} ${out.day}, ${out.year} BS`;
    $('conv-result-weekday').textContent = `${w.name} · ${w.nameNe}`;
    $('conv-result-status').textContent = `${sourced.status} · ${sourced.profile}`;

    const rows = [
      ['Confidence', `${Math.round(sourced.confidence * 100)}%`],
      ['Rule', sourced.rule],
      ['Source', sourced.source],
      [
        `Compare (${altProfile})`,
        same ? `Matches (${fmtDate(altOut)})` : `Differs: ${fmtDate(altOut)}`,
      ],
    ];
    $('conv-provenance').innerHTML = rows
      .map(
        ([k, v]) =>
          `<div class="kv-row"><span class="kv-key">${k}</span><span class="kv-val">${v}</span></div>`
      )
      .join('');
    state.inspectedAd = adForWeekday;
  } catch (err) {
    errEl.textContent = err instanceof Error ? err.message : 'Invalid date';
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
        'font-family': 'Plus Jakarta Sans, system-ui, sans-serif',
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

  addHead(['Festival', 'BS date', 'AD date', 'Tithi', 'Region', 'Observance', 'Rule citation']);
  const fests = resolveFestivalsForYear(state.festYear, state.profile, obs);
  const majorBtn = document.querySelector('[data-fest-mode="major"]');
  if (majorBtn) majorBtn.textContent = `Major (${fests.length})`;
  for (const f of fests) {
    const tr = document.createElement('tr');
    tr.style.cursor = 'pointer';

    const tdName = document.createElement('td');
    const st = document.createElement('strong');
    st.textContent = f.name;
    const ne = document.createElement('div');
    ne.style.fontSize = '12px';
    ne.style.color = 'var(--text-muted)';
    ne.textContent = f.nameNe;
    tdName.append(st, ne);

    const tdBs = document.createElement('td');
    tdBs.className = 'mono';
    tdBs.textContent = `${BS_MONTH_NAMES[f.bs.month - 1]} ${f.bs.day}, ${f.bs.year}`;

    const tdAd = document.createElement('td');
    tdAd.className = 'mono';
    tdAd.textContent = fmtDate(f.ad);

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
  const gBody = $('golden-tbody');
  gBody.innerHTML = '';
  for (const a of GOLDEN_ANCHORS) {
    const got = bsToAd(a.bs, 'Surya-Nepal');
    const pass = fmtDate(got) === fmtDate(a.ad);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${a.note}<div class="mono" style="font-size:11px;color:var(--text-dim);">BS ${fmtDate(a.bs)}</div></td>
      <td class="mono">${fmtDate(a.ad)}</td>
      <td class="mono">${fmtDate(got)}</td>
      <td class="${pass ? 'status-ok' : 'status-err'}">${pass ? 'Pass' : 'Diff'}</td>
      <td style="color:var(--text-muted);">${a.verified ? 'Verified' : 'Pending PDF read (HYA-649)'}</td>
    `;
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
    box.innerHTML = `
      <div class="f-m">${BS_MONTH_NAMES[i].slice(0, 3)}</div>
      <div class="f-v">${got}</div>
      <div class="f-ref">${ok ? 'match' : `R17:${ref}`}</div>
    `;
    strip.appendChild(box);
  }
  const ashadh1 = bsToAd({ year: 2084, month: 3, day: 1 }, 'Surya-Nepal');
  const b2085 = getBsYearEntry(2085, 'Surya-Nepal').sankrantis[0];
  $('forecast-summary').textContent = `${matches}/12 months match · Ashadh 1: ${fmtDate(ashadh1)}`;
  $('forecast-note').textContent =
    matches === 12
      ? `Exact 12/12 match with the frozen R17 BS 2084 forecast (zero fitting). Mesha Sankranti 2085 lands at ${fmtDate(b2085.nptDate)} ${b2085.nptTime} NPT.`
      : `${matches}/12 months match. ${12 - matches} month(s) differ; Mesha Sankranti 2085 lands at ${fmtDate(b2085.nptDate)} ${b2085.nptTime} NPT.`;

  const refBody = $('ref-scores-tbody');
  if (refBody) {
    refBody.innerHTML = '';
    const { fullYears, partialQuarters } = scoreReferenceDatasets();
    const allScores = [...fullYears, ...partialQuarters];
    for (const s of allScores) {
      const tr = document.createElement('tr');
      const tdYear = document.createElement('td');
      tdYear.className = 'mono';
      tdYear.textContent = `BS ${s.bsYear}${s.totalMonths === 3 ? ' (Q1)' : ''}`;

      const tdTier = document.createElement('td');
      tdTier.style.color = 'var(--text-muted)';
      tdTier.textContent = s.tier;

      const tdMatch = document.createElement('td');
      const perfect = s.matchedMonths === s.totalMonths;
      tdMatch.className = `mono ${perfect ? 'status-ok' : 'status-warn'}`;
      tdMatch.textContent = `${s.matchedMonths}/${s.totalMonths}`;

      const tdSrc = document.createElement('td');
      tdSrc.style.color = 'var(--text-muted)';
      if (s.diffs.length === 0) {
        tdSrc.textContent = `${s.source} · Exact match`;
      } else {
        const diffText = s.diffs.map((d) => `${d.month}: ${d.engine} vs ${d.reference}`).join(', ');
        tdSrc.textContent = `${s.source} · Diff: ${diffText}`;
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
      add('text', { x: x + 6, y: y + 14, fill: 'var(--text-dim)', 'font-size': 9.5, 'font-family': 'IBM Plex Mono, monospace' }, `${rIdx + 1}·${rShort[rIdx]}`);
      if (isAsc) {
        add('text', { x: x + cell - 6, y: y + 14, 'text-anchor': 'end', fill: 'var(--accent)', 'font-size': 9.5, 'font-weight': '700', 'font-family': 'IBM Plex Mono, monospace' }, 'ASC');
      }
      const occ = bySign[rIdx] || [];
      if (occ.length > 0) {
        add('text', { x: x + cell / 2, y: y + 43, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 10.5, 'font-weight': '600', 'font-family': 'IBM Plex Mono, monospace' }, occ.slice(0, 3).join(' '));
        if (occ.length > 3) {
          add('text', { x: x + cell / 2, y: y + 58, 'text-anchor': 'middle', fill: 'var(--text)', 'font-size': 10.5, 'font-weight': '600', 'font-family': 'IBM Plex Mono, monospace' }, occ.slice(3).join(' '));
        }
      }
    }
    add('text', { x: 160, y: 155, 'text-anchor': 'middle', fill: 'var(--text-muted)', 'font-size': 12, 'font-weight': '600' }, 'चिना · Kundali');
    add('text', { x: 160, y: 173, 'text-anchor': 'middle', fill: 'var(--text-dim)', 'font-size': 10, 'font-family': 'IBM Plex Mono, monospace' }, state.profile);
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
      'font-family': 'IBM Plex Mono, monospace',
    }, `${rIdx + 1}`);
    if (h === 0) {
      add('text', {
        x: cx,
        y: cy + 2,
        'text-anchor': 'middle',
        fill: 'var(--accent)',
        'font-size': '10',
        'font-weight': '600',
        'font-family': 'IBM Plex Mono, monospace',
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
        'font-family': 'IBM Plex Mono, monospace',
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
    mk('text', { x: 6, y: (y + 3).toFixed(1), fill: 'var(--text-dim)', 'font-size': 8.5, 'font-family': 'IBM Plex Mono, monospace' }, `${lat}°`);
  }
  for (const lon of [81, 83, 85, 87]) {
    const [x] = proj(lon, 26.1);
    mk('line', { x1: x.toFixed(1), y1: 18, x2: x.toFixed(1), y2: 224, stroke: 'var(--border)', 'stroke-width': 0.8, 'stroke-dasharray': '2 4' });
    mk('text', { x: x.toFixed(1), y: 237, 'text-anchor': 'middle', fill: 'var(--text-dim)', 'font-size': 8.5, 'font-family': 'IBM Plex Mono, monospace' }, `${lon}°E`);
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
        'font-family': 'Plus Jakarta Sans, system-ui, sans-serif',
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

function loadSavedCharts() {
  const raw = safeStorageGet(CHARTS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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
  ctx.fillText('nMiti 2.0 · Offline Vedic & Bikram Sambat Almanac', 56, 78);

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

function applyLocale() {
  const s = UI_STRINGS[state.lang];
  const setText = (sel, txt) => {
    const el = document.querySelector(sel);
    if (el && txt) el.textContent = txt;
  };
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

  if (state.lang === 'ne' && $('today-bs')) {
    $('today-bs').textContent = toDevanagariDigits($('today-bs').textContent);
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
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  updateOfflineBanner();
  window.addEventListener('online', updateOfflineBanner);
  window.addEventListener('offline', updateOfflineBanner);

  const installBtn = $('pwa-install-btn');
  const modal = $('pwa-install-modal');
  const closeModal = () => {
    if (modal) modal.classList.remove('open');
  };

  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches && installBtn) {
    installBtn.style.display = 'none';
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    if (installBtn) {
      installBtn.style.display = 'inline-flex';
      installBtn.textContent = 'Install App';
    }
  });

  window.addEventListener('appinstalled', () => {
    state.deferredInstallPrompt = null;
    if (installBtn) installBtn.style.display = 'none';
    showToast('nMiti 2.0 installed for offline use');
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          state.deferredInstallPrompt = null;
          installBtn.style.display = 'none';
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
    document.body.classList.add('printing-cina');
    window.addEventListener(
      'afterprint',
      () => document.body.classList.remove('printing-cina'),
      { once: true }
    );
    window.print();
    setTimeout(() => document.body.classList.remove('printing-cina'), 1000);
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
      `nMiti 2.0 (${d.profile}) · Deterministic astronomical coordinates`,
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
    $('ribbon-status').textContent =
      state.profile === 'Surya-Nepal'
        ? 'Surya Siddhanta (bija -4) · Pending NPNS PDF verification'
        : state.profile === 'Ketaki-Nepal'
          ? 'Ketaki Grahaganit (NPNS BS 2083 transitional standard) · Isolated profile'
          : 'Modern-Drik (Meeus series, Lahiri ayanamsa) · Comparison profile';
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
  const txt = `${$('conv-result-date').textContent} (${$('conv-result-weekday').textContent})`;
  try {
    await navigator.clipboard.writeText(txt);
    showToast('Result copied');
  } catch {
    showToast('Clipboard unavailable');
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
  try {
    await navigator.clipboard.writeText(state.lastProofJson);
    showToast('Provenance JSON copied');
  } catch {
    showToast('Clipboard unavailable');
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
    document.querySelectorAll('[data-lang]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === state.lang);
    });
    renderCurrentView();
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
    document.body.classList.remove('printing-cina');
    window.print();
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
      const text = await file.text();
      const parsed = JSON.parse(text);
      let restored;
      if (parsed && parsed.format === 'nmiti-encrypted-backup-v1') {
        const pass = $('backup-passphrase')?.value || '';
        restored = await decryptBackupPayload(parsed, pass);
      } else if (Array.isArray(parsed)) {
        restored = { charts: parsed, customCities: [] };
      } else if (parsed && Array.isArray(parsed.charts)) {
        restored = parsed;
      } else {
        throw new Error('Unrecognized backup file');
      }
      if (Array.isArray(restored.charts)) {
        const mergedCharts = [...restored.charts, ...loadSavedCharts()].filter(
          (c, i, arr) => arr.findIndex((x) => x.id === c.id) === i
        );
        saveSavedCharts(mergedCharts);
      }
      if (Array.isArray(restored.customCities)) {
        const mergedCities = [...restored.customCities, ...loadCustomCities()].filter(
          (c, i, arr) => arr.findIndex((x) => x.id === c.id) === i
        );
        saveCustomCities(mergedCities);
        populateCitySelectors();
      }
      renderSavedCharts();
      if (statusEl) statusEl.textContent = `Restored ${restored.charts?.length || 0} chart(s) and ${restored.customCities?.length || 0} custom city pin(s).`;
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
initOrbitInteractions();
initPwaAndInstall();
renderSavedCharts();
renderGunMilan();
renderToday();
applyLocale();
