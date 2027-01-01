import {
  adToBs,
  adToBsSourced,
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  bsToAd,
  bsToAdSourced,
  compareDayAcrossProfiles,
  compareProfiles,
  compareSunrises,
  computeAshtakavarga,
  computeChoghadiya,
  computeGunMilan,
  computeHijriDate,
  computeHora,
  computeNavagrahaChart,
  computeShadbala,
  computeShodashvarga,
  computeSunriseSunsetUtc,
  computeVimshottariDasha,
  convertGhadiPalaBirthRecord,
  evaluateSpecialYogas,
  findBoundaryDays,
  findEclipsesInYear,
  findMuhurats,
  FROZEN_FORECAST_2084,
  generateFestivalsIcs,
  getBsYearEntry,
  getCombustionStatuses,
  getDayPanchang,
  getRajpatraHolidays,
  getTodayNpt,
  GOLDEN_ANCHORS,
  OBSERVER_PRESETS,
  resolveEkadashisForYear,
  resolveFestivalsForYear,
  resolveLhosarDates,
  resolveNewariFestivals,
  resolvePitruPakshaForYear,
  runAblationStudy,
  runHistoricalBenchmark,
  scoreReferenceDatasets,
  signedDiffDeg,
  toDevanagariDigits,
  UI_STRINGS,
  weekdayIndex,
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
  skyObserverId: 'kathmandu',
  skyAd: null,
  eclipseYear: 2026,
  slotMode: 'day',
  dashaMode: 'solar',
  inspectedAd: null,
  lastProofJson: '',
};

state.monthYear = state.todayNpt.bs.year;
state.monthIndex = state.todayNpt.bs.month;
state.skyAd = state.todayNpt.ad;
state.eclipseYear = state.todayNpt.ad.year;
state.inspectedAd = state.todayNpt.ad;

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
    line.setAttribute('stroke', '#334155');
    line.setAttribute('stroke-width', '1');
    g.appendChild(line);

    const lr = ((i * 30 + 15 - 90) * Math.PI) / 180;
    const tx = 130 + Math.cos(lr) * 96;
    const ty = 110 + Math.sin(lr) * 96 + 3;
    const txt = document.createElementNS(ns, 'text');
    txt.setAttribute('x', tx.toFixed(1));
    txt.setAttribute('y', ty.toFixed(1));
    txt.setAttribute('text-anchor', 'middle');
    txt.setAttribute('fill', '#64748B');
    txt.setAttribute('font-size', '9');
    txt.setAttribute('font-family', 'IBM Plex Mono, monospace');
    txt.textContent = labels[i];
    g.appendChild(txt);
  }
}

function updateOrbit(sunLon, moonLon) {
  drawZodiacTicks();
  const sunRad = ((sunLon - 90) * Math.PI) / 180;
  const moonRad = ((moonLon - 90) * Math.PI) / 180;

  const sx = 130 + Math.cos(sunRad) * 82;
  const sy = 110 + Math.sin(sunRad) * 82;
  const mx = 130 + Math.cos(moonRad) * 56;
  const my = 110 + Math.sin(moonRad) * 56;

  $('sun-ray').setAttribute('x2', sx.toFixed(1));
  $('sun-ray').setAttribute('y2', sy.toFixed(1));
  $('sun-dot').setAttribute('cx', sx.toFixed(1));
  $('sun-dot').setAttribute('cy', sy.toFixed(1));

  $('moon-ray').setAttribute('x2', mx.toFixed(1));
  $('moon-ray').setAttribute('y2', my.toFixed(1));
  $('moon-dot').setAttribute('cx', mx.toFixed(1));
  $('moon-dot').setAttribute('cy', my.toFixed(1));

  $('orbit-sun').textContent = `Sun ${sunLon.toFixed(2)}°`;
  $('orbit-moon').textContent = `Moon ${moonLon.toFixed(2)}°`;
}

function renderToday() {
  const p = getDayPanchang(state.todayNpt.ad, state.profile);
  state.inspectedAd = state.todayNpt.ad;

  $('today-bs').textContent = fmtBsLong(p.bs);
  $('today-bs-ne').textContent = fmtBsNe(p.bs);
  $('today-weekday').textContent = `${p.vara.name} · ${p.vara.nameNe}`;
  $('today-ad').textContent = `${fmtDate(p.ad)} AD`;
  $('today-status').textContent = `${p.tithi.status === 'projected' ? 'Projected' : 'Computed'} · ${p.profile}`;
  $('today-sunrise').textContent = p.sunriseNpt;
  $('today-sunset').textContent = p.sunsetNpt;
  $('today-lunar-month').textContent = p.lunarMonth.value.name;

  updateOrbit(p.sunLongitude, p.moonLongitude);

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

  const todayStr = fmtDate(state.todayNpt.ad);
  for (let day = 1; day <= len; day++) {
    const ad = bsToAd({ year: y, month: m, day }, state.profile);
    const adStr = fmtDate(ad);
    const dow = (firstDow + day - 1) % 7;
    const p = getDayPanchang(ad, state.profile);

    const btn = document.createElement('button');
    btn.className = 'cal-cell';
    if (dow === 6) btn.classList.add('cal-sat');
    if (adStr === todayStr) btn.classList.add('is-today');
    btn.setAttribute('aria-label', `${BS_MONTH_NAMES[m - 1]} ${day}, ${y} BS (${adStr} AD), ${p.tithi.value.name}`);
    btn.innerHTML = `
      <div class="cal-top">
        <span class="cal-bs">${day}</span>
        <span class="cal-ad">${ad.day}</span>
      </div>
      <div class="cal-tithi">${p.tithi.value.paksha[0]}·${p.tithi.value.name}</div>
    `;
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

function renderFestivals() {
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

function setView(viewName) {
  state.view = viewName;
  document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
  $(`view-${viewName}`).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    if (btn.dataset.view === viewName) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  renderCurrentView();
}

function populateSkyObservers() {
  const sel = $('sky-observer-select');
  if (!sel || sel.options.length > 0) return;
  for (const obs of OBSERVER_PRESETS) {
    const opt = document.createElement('option');
    opt.value = obs.id;
    opt.textContent = obs.name;
    sel.appendChild(opt);
  }
  sel.value = state.skyObserverId;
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
  populateSkyObservers();
  const obs = OBSERVER_PRESETS.find((o) => o.id === state.skyObserverId) || OBSERVER_PRESETS[0];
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

  // North-Indian / Nepali Diamond Janam Patri SVG
  renderKundaliSvg(chart);

  // Eclipse predictor (with local visibility, C1–C4 contacts & Sutak Kaal)
  const eYearInput = $('eclipse-year-input');
  if (eYearInput) eYearInput.value = String(state.eclipseYear);
  const eclipses = findEclipsesInYear(state.eclipseYear, obs);
  const eBody = $('eclipse-tbody');
  eBody.innerHTML = '';
  for (const ev of eclipses) {
    const tr = document.createElement('tr');
    const cells = [
      [`${fmtDate(ev.nptDate)} ${ev.nptTime}`, 'mono'],
      [`${ev.kind === 'solar' ? 'Solar' : 'Lunar'} · ${ev.phaseType}`, ''],
      [ev.magnitude.toFixed(3), 'mono'],
      [ev.visibleLocally ? `Yes (${ev.bodyAltitudeDeg}°)` : `No (${ev.bodyAltitudeDeg}°)`, ev.visibleLocally ? 'status-ok' : ''],
      [`${ev.contactStartNpt || '--'}–${ev.contactEndNpt || '--'}`, 'mono'],
      [ev.sutakStartNpt ? `${ev.sutakStartNpt}–${ev.sutakEndNpt}` : 'N/A', 'mono'],
      [ev.suryaAgrees ? 'Agree' : `Diff (${ev.suryaMoonLatDeg.toFixed(2)}°)`, ev.suryaAgrees ? 'status-ok' : 'status-warn'],
    ];
    for (const [text, cls] of cells) {
      const td = document.createElement('td');
      if (cls) td.className = cls;
      td.textContent = text;
      tr.appendChild(td);
    }
    eBody.appendChild(tr);
  }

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

function renderKundaliSvg(chart) {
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

  // Outer square, diagonals, inner diamond (classic North-Indian / Nepali Patri)
  add('rect', { x: 10, y: 10, width: 300, height: 300, fill: '#0B0E17', stroke: '#2E3B52', 'stroke-width': 1.5 });
  add('line', { x1: 10, y1: 10, x2: 310, y2: 310, stroke: '#1E293B', 'stroke-width': 1.2 });
  add('line', { x1: 310, y1: 10, x2: 10, y2: 310, stroke: '#1E293B', 'stroke-width': 1.2 });
  add('polygon', { points: '160,10 310,160 160,310 10,160', fill: 'none', stroke: '#F59E0B', 'stroke-width': 1.2, 'stroke-opacity': 0.7 });

  // Fixed house center coordinates (House 1 = top center diamond)
  const housePos = [
    [160, 86], [85, 48], [46, 86], [85, 160],
    [46, 234], [85, 272], [160, 234], [235, 272],
    [274, 234], [235, 160], [274, 86], [235, 48],
  ];
  const abbr = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' };
  const lagnaIdx = chart.lagnaRashi.index;

  for (let h = 0; h < 12; h++) {
    const rIdx = (lagnaIdx + h) % 12;
    const [cx, cy] = housePos[h];
    const occupants = chart.grahas
      .filter((g) => g.rashi.index === rIdx)
      .map((g) => `${abbr[g.id]}${g.isRetrograde ? 'R' : ''}`);
    add('text', {
      x: cx,
      y: cy - 12,
      'text-anchor': 'middle',
      fill: '#64748B',
      'font-size': '10',
      'font-family': 'IBM Plex Mono, monospace',
    }, `${rIdx + 1}`);
    if (h === 0) {
      add('text', {
        x: cx,
        y: cy + 2,
        'text-anchor': 'middle',
        fill: '#F59E0B',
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
        fill: '#E8EDF5',
        'font-size': '11',
        'font-weight': '600',
        'font-family': 'IBM Plex Mono, monospace',
      }, occupants.join(' '));
    }
  }
}

function runBirthRecordTool() {
  const y = parseInt($('birth-bs-y').value, 10);
  const m = parseInt($('birth-bs-m').value, 10);
  const d = parseInt($('birth-bs-d').value, 10);
  const g = parseInt($('birth-ghadi').value, 10);
  const p = parseInt($('birth-pala').value, 10);
  const obs = OBSERVER_PRESETS.find((o) => o.id === state.skyObserverId) || OBSERVER_PRESETS[0];
  try {
    const res = convertGhadiPalaBirthRecord({
      bs: { year: y, month: m, day: d },
      ghadi: g,
      pala: p,
      observer: obs,
      profile: state.profile,
      dashaYearMode: state.dashaMode,
    });
    renderKundaliSvg(res.chart);
    appendKv($('birth-result-kv'), [
      ['AD birth date', fmtDate(res.ad)],
      ['Sunrise / Birth (NPT)', `${res.sunriseNpt} / ${res.birthTimeNpt}`],
      ['Lagna / D9', `${res.chart.lagnaRashi.name} / ${res.chart.lagnaNavamsha.name}`],
      ['Janma Nakshatra', `${res.dasha.birthNakshatra} (${res.dasha.birthNakshatraLord})`],
      ['Sade Sati now', res.sadeSatiNow.isActive ? `${res.sadeSatiNow.phase} (Saturn in ${res.sadeSatiNow.transitSaturnRashiName})` : 'Inactive'],
    ]);
  } catch (err) {
    appendKv($('birth-result-kv'), [['Error', err instanceof Error ? err.message : 'Invalid input', 'status-err']]);
  }
}

function applyLocale() {
  const s = UI_STRINGS[state.lang];
  const setText = (sel, txt) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = txt;
  };
  setText('#brand-home', s.brand);
  setText('[data-view="today"]', s.navToday);
  setText('[data-view="month"]', s.navMonth);
  setText('[data-view="convert"]', s.navConvert);
  setText('[data-view="festivals"]', s.navFestivals);
  setText('[data-view="sky"]', s.navSky);
  setText('[data-view="accuracy"]', s.navAccuracy);
  setText('#inspect-proof-btn', s.inspectProof);
  setText('#today-kicker', s.todayKicker);
  setText('#download-ics-btn', s.downloadIcs);
  if (state.lang === 'ne') {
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

// Event bindings
document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view));
});

$('brand-home').addEventListener('click', (e) => {
  e.preventDefault();
  setView('today');
});

$('open-next-festivals').addEventListener('click', () => setView('festivals'));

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
    state.skyObserverId = e.target.value;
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
    const ics = generateFestivalsIcs(state.festYear, state.profile);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nepali-festivals-bs-${state.festYear}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported BS ${state.festYear} .ics calendar`);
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
  birthBtn.addEventListener('click', runBirthRecordTool);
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

// Initialize
populateConvMonths();
populateSkyObservers();
$('conv-year').value = String(state.todayNpt.bs.year);
$('conv-month').value = String(state.todayNpt.bs.month);
$('conv-day').value = String(state.todayNpt.bs.day);
renderGunMilan();
renderToday();
applyLocale();
