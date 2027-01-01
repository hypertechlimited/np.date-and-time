/**
 * Multi-Page Printable Bhittepatro (Wall Calendar) PDF Generator & Month
 * Auspicious Highlights Collector for nMiti PWA.
 *
 * Pure offline DOM builder producing A4 Landscape print sheets for 1, 3, 6, or
 * 12 BS months complete with Rajpatra holidays, computed lunar festivals,
 * Ekadashis, Sarvartha/Amrit Siddhi yogas, Custom Days, and Sankranti timings.
 */
import {
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  bsToAd,
  evaluateSpecialYogas,
  findSankrantiJdUtc,
  formatNptTime,
  getBsYearEntry,
  getDayPanchang,
  getRajpatraHolidays,
  OBSERVER_PRESETS,
  resolveCustomEventsForBsYear,
  resolveEkadashisForYear,
  resolveFestivalsForYear,
  toDevanagariDigits,
  WEEKDAY_SHORT,
  weekdayIndex,
} from '../index.js';

const AD_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(n) {
  return String(n).padStart(2, '0');
}

function fmtIso(d) {
  return `${d.year}-${pad(d.month)}-${pad(d.day)}`;
}

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Collect complete month data + auspicious highlights for one BS month.
 */
export function buildBhittepatroMonthData(
  bsYear,
  bsMonth,
  profile = 'Surya-Nepal',
  observer = OBSERVER_PRESETS[0],
  customRules = []
) {
  const y = Math.min(2199, Math.max(1901, bsYear));
  const m = Math.min(12, Math.max(1, bsMonth));
  const entry = getBsYearEntry(y, profile);
  const len = entry.monthLengths[m - 1];
  const firstAd = bsToAd({ year: y, month: m, day: 1 }, profile);
  const lastAd = bsToAd({ year: y, month: m, day: len }, profile);
  const firstDow = weekdayIndex(firstAd);

  const holsByAd = new Map();
  for (const h of getRajpatraHolidays(y)) {
    if (h.ad) {
      const k = fmtIso(h.ad);
      const list = holsByAd.get(k) || [];
      list.push(h);
      holsByAd.set(k, list);
    }
  }

  const festsByAd = new Map();
  try {
    for (const f of resolveFestivalsForYear(y, profile, observer)) {
      const k = fmtIso(f.ad);
      const list = festsByAd.get(k) || [];
      list.push(f);
      festsByAd.set(k, list);
    }
  } catch {
    // Fallback for out-of-window years
  }

  const ekadashisByAd = new Map();
  try {
    for (const ek of resolveEkadashisForYear(y, profile, observer)) {
      const k = fmtIso(ek.smartaAd);
      ekadashisByAd.set(k, ek);
    }
  } catch {
    // Optional fallback
  }

  const customByAd = new Map();
  try {
    for (const c of resolveCustomEventsForBsYear(customRules, y, profile, observer)) {
      const list = customByAd.get(c.adIso) || [];
      list.push(c);
      customByAd.set(c.adIso, list);
    }
  } catch {
    // Optional fallback
  }

  const cells = [];
  const highlights = {
    festivals: [],
    ekadashis: [],
    auspiciousYogas: [],
    lunarMilestones: [],
    customDays: [],
  };

  let firstNs = null;
  let lastNs = null;

  for (let day = 1; day <= len; day++) {
    const ad = bsToAd({ year: y, month: m, day }, profile);
    const adStr = fmtIso(ad);
    const dow = (firstDow + day - 1) % 7;
    const p = getDayPanchang(ad, profile, observer);
    const ns = p.nepalSambat.value;
    if (!firstNs) firstNs = ns;
    lastNs = ns;

    const civicList = holsByAd.get(adStr) || [];
    const festList = festsByAd.get(adStr) || [];
    const ekadashi = ekadashisByAd.get(adStr) || null;
    const customList = customByAd.get(adStr) || [];

    const specialYogas = evaluateSpecialYogas(
      dow,
      p.tithi.value.index,
      p.nakshatra.value.index,
      p.karana.value.name
    );
    const goodYogas = specialYogas.filter((yg) => yg.kind === 'auspicious');
    const isPurnima = p.tithi.value.index === 15;
    const isAmavasya = p.tithi.value.index === 30;
    const isAuspiciousStar = goodYogas.length > 0 || Boolean(ekadashi) || isPurnima;

    for (const c of civicList) {
      highlights.festivals.push({ day, ad, kind: 'civic', name: c.name, nameNe: c.nameNe });
    }
    for (const f of festList) {
      if (!civicList.some((c) => c.name.toLowerCase().includes(f.name.toLowerCase().slice(0, 6)))) {
        highlights.festivals.push({ day, ad, kind: 'festival', name: f.name, nameNe: f.nameNe });
      }
    }
    if (ekadashi) {
      highlights.ekadashis.push({ day, ad, name: ekadashi.name, paksha: ekadashi.paksha });
    }
    if (isPurnima || isAmavasya) {
      highlights.lunarMilestones.push({
        day,
        ad,
        kind: isPurnima ? 'Purnima' : 'Amavasya',
        nameNe: isPurnima ? 'पूर्णिमा' : 'औँसी',
        tithiEnd: p.tithi.value.endsAt,
      });
    }
    if (goodYogas.length > 0) {
      highlights.auspiciousYogas.push({
        day,
        ad,
        yogas: goodYogas.map((yg) => yg.name),
      });
    }
    for (const cu of customList) {
      highlights.customDays.push({ day, ad, title: cu.title, category: cu.category });
    }

    cells.push({
      day,
      ad,
      adStr,
      dow,
      panchang: p,
      civic: civicList[0] || null,
      civicList,
      fest: festList[0] || null,
      festList,
      ekadashi,
      customList,
      goodYogas,
      isPurnima,
      isAmavasya,
      isAuspiciousStar,
    });
  }

  let sankrantiNpt = '--:--';
  let sankrantiRule = entry.rules?.[m - 1] || '';
  try {
    const targetLon = ((m - 1) * 30) % 360;
    const approxJd = getDayPanchang(firstAd, profile, observer).sunriseJdUtc;
    const sJd = findSankrantiJdUtc(targetLon, approxJd, profile);
    sankrantiNpt = `${formatNptTime(sJd)} NPT`;
  } catch {
    // Keep fallback
  }

  const adSpan =
    firstAd.year === lastAd.year
      ? `${AD_SHORT[firstAd.month - 1]}–${AD_SHORT[lastAd.month - 1]} ${firstAd.year}`
      : `${AD_SHORT[firstAd.month - 1]} ${firstAd.year}–${AD_SHORT[lastAd.month - 1]} ${lastAd.year}`;

  const nsSpan =
    firstNs && lastNs
      ? firstNs.monthName === lastNs.monthName
        ? `NS ${firstNs.year} ${firstNs.monthName}`
        : `NS ${firstNs.year} ${firstNs.monthName}–${lastNs.monthName}`
      : '';

  return {
    bsYear: y,
    bsMonth: m,
    monthName: BS_MONTH_NAMES[m - 1],
    monthNameNe: BS_MONTH_NAMES_NE[m - 1],
    lengthDays: len,
    totalYearDays: entry.totalDays,
    firstDow,
    adSpan,
    nsSpan,
    sankrantiNpt,
    sankrantiRule,
    isProjected: y >= 2084,
    cells,
    highlights,
  };
}

/**
 * Render multi-page A4 landscape printable Bhittepatro sheets into `#bhitte-print-container`.
 */
export function renderBhittepatroPrintSheets(container, options) {
  if (!container) return 0;
  const {
    startBsYear,
    startBsMonth,
    pageCount = 1,
    includeAuspicious = true,
    profile = 'Surya-Nepal',
    observer = OBSERVER_PRESETS[0],
    customRules = [],
    lang = 'en',
  } = options || {};

  const isNe = lang === 'ne';
  const locDigits = (v) => (isNe ? toDevanagariDigits(v) : String(v));
  const totalPages = Math.max(1, Math.min(12, Number(pageCount) || 1));

  const sheets = [];
  let y = startBsYear;
  let m = startBsMonth;

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    if (y > 2199) break;
    const data = buildBhittepatroMonthData(y, m, profile, observer, customRules);
    const sheet = el('section', { class: 'bhitte-print-page' });

    // 1. Ceremonial Bhittepatro Header
    const hdr = el('header', { class: 'bhitte-print-header' });
    const hLeft = el('div');
    const titleStr = isNe
      ? `${data.monthNameNe} ${locDigits(data.bsYear)} वि.सं. · भित्तेपात्रो`
      : `${data.monthName} ${data.bsYear} BS · ${data.monthNameNe} ${toDevanagariDigits(data.bsYear)}`;
    hLeft.appendChild(el('h1', { class: 'bhitte-ph-title' }, titleStr));
    hLeft.appendChild(
      el(
        'div',
        { class: 'bhitte-ph-sub' },
        `${data.adSpan} AD · ${data.nsSpan} · ${locDigits(data.lengthDays)} days · Sankranti ${data.sankrantiNpt}`
      )
    );

    const hRight = el('div', { class: 'bhitte-ph-meta' });
    hRight.appendChild(
      el('div', { style: 'font-weight:700;' }, `${profile} · ${observer.name}`)
    );
    hRight.appendChild(
      el(
        'div',
        { style: 'font-size:10px;' },
        `${data.isProjected ? 'Projected (BS 2084+)' : 'Computed (Pending NPNS PDF)'} · Page ${pIdx + 1}/${totalPages}`
      )
    );
    hdr.append(hLeft, hRight);
    sheet.appendChild(hdr);

    // 2. 7-column Bhittepatro Grid
    const grid = el('div', { class: 'bhitte-grid' });
    const dows = WEEKDAY_SHORT[isNe ? 'ne' : 'en'];
    dows.forEach((d, idx) => {
      grid.appendChild(
        el('div', { class: `bhitte-dow${idx === 6 ? ' sat' : ''}` }, d)
      );
    });

    for (let i = 0; i < data.firstDow; i++) {
      grid.appendChild(el('div', { class: 'bhitte-cell empty' }));
    }

    for (const c of data.cells) {
      const cls = ['bhitte-cell'];
      if (c.dow === 6) cls.push('sat');
      if (c.civic) cls.push('civic');
      if (c.fest) cls.push('fest');
      if (c.customList.length > 0) cls.push('custom');
      if (c.isAuspiciousStar && includeAuspicious) cls.push('auspicious');

      const cell = el('div', { class: cls.join(' ') });
      const top = el('div', { class: 'bhitte-top' });
      const leftDay = el('span', { class: 'bhitte-bs' }, locDigits(c.day));
      const rightMeta = el('span', { class: 'bhitte-ad' }, `${AD_SHORT[c.ad.month - 1]} ${c.ad.day}`);
      top.append(leftDay, rightMeta);
      cell.appendChild(top);

      const tithiText = isNe
        ? `${c.panchang.tithi.value.paksha === 'Shukla' ? 'शु' : 'कृ'} ${c.panchang.tithi.value.nameNe}`
        : `${c.panchang.tithi.value.paksha.slice(0, 3)} ${c.panchang.tithi.value.name}`;
      const nakText = isNe ? c.panchang.nakshatra.value.nameNe : c.panchang.nakshatra.value.name;
      cell.appendChild(
        el(
          'div',
          { class: 'bhitte-tithi' },
          `${c.isAuspiciousStar && includeAuspicious ? '★ ' : ''}${tithiText} · ${nakText}`
        )
      );

      if (c.civic) {
        cell.appendChild(el('div', { class: 'bhitte-tag civic' }, isNe ? c.civic.nameNe : c.civic.name));
      } else if (c.fest) {
        cell.appendChild(el('div', { class: 'bhitte-tag fest' }, isNe ? c.fest.nameNe : c.fest.name));
      } else if (c.ekadashi) {
        cell.appendChild(el('div', { class: 'bhitte-tag ekadashi' }, c.ekadashi.name));
      } else if (includeAuspicious && c.goodYogas.length > 0) {
        cell.appendChild(el('div', { class: 'bhitte-tag yoga' }, c.goodYogas[0].name.replace(' Yoga', '')));
      }

      if (c.customList.length > 0) {
        cell.appendChild(
          el('div', { class: 'bhitte-tag custom' }, c.customList.map((cu) => cu.title).join(', '))
        );
      }

      grid.appendChild(cell);
    }

    const rem = (data.firstDow + data.lengthDays) % 7;
    if (rem !== 0) {
      for (let i = rem; i < 7; i++) {
        grid.appendChild(el('div', { class: 'bhitte-cell empty' }));
      }
    }
    sheet.appendChild(grid);

    // 3. Auspicious & Festival Highlights Panel
    if (includeAuspicious) {
      const hiBox = el('div', { class: 'bhitte-highlights' });

      const col1 = el('div', { class: 'bhitte-hi-col' });
      col1.appendChild(
        el('div', { class: 'bhitte-hi-title' }, isNe ? 'प्रमुख पर्व तथा बिदा' : 'Festivals & Public Holidays')
      );
      const festItems = data.highlights.festivals.slice(0, 8);
      col1.appendChild(
        el(
          'div',
          { class: 'bhitte-hi-body' },
          festItems.length > 0
            ? festItems
                .map((f) => `${locDigits(f.day)} (${AD_SHORT[f.ad.month - 1]} ${f.ad.day}): ${isNe ? f.nameNe : f.name}`)
                .join(' · ')
            : isNe
              ? 'यस महिनामा प्रमुख पर्व सूचीकृत छैन।'
              : 'No major listed festivals in this month.'
        )
      );

      const col2 = el('div', { class: 'bhitte-hi-col' });
      col2.appendChild(
        el('div', { class: 'bhitte-hi-title' }, isNe ? 'एकादशी, पूर्णिमा र संक्रान्ति' : 'Ekadashi, Purnima & Sankranti')
      );
      const lunarBits = [
        ...data.highlights.ekadashis.map((e) => `${locDigits(e.day)}: ${e.name}`),
        ...data.highlights.lunarMilestones.map((l) => `${locDigits(l.day)}: ${isNe ? l.nameNe : l.kind} (${l.tithiEnd})`),
        `Sankranti: ${data.sankrantiNpt}`,
      ];
      col2.appendChild(el('div', { class: 'bhitte-hi-body' }, lunarBits.join(' · ')));

      const col3 = el('div', { class: 'bhitte-hi-col' });
      col3.appendChild(
        el('div', { class: 'bhitte-hi-title' }, isNe ? 'शुभ योग र व्यक्तिगत दिन' : 'Auspicious Yogas & Custom Days')
      );
      const yogaBits = data.highlights.auspiciousYogas
        .slice(0, 5)
        .map((yg) => `${locDigits(yg.day)} (${yg.yogas.map((n) => n.replace(' Yoga', '')).join('+')})`);
      const customBits = data.highlights.customDays
        .slice(0, 4)
        .map((cu) => `${locDigits(cu.day)}: ${cu.title}`);
      const merged = [...yogaBits, ...customBits];
      col3.appendChild(
        el(
          'div',
          { class: 'bhitte-hi-body' },
          merged.length > 0 ? merged.join(' · ') : 'Check daily drawer for Muhurta windows'
        )
      );

      hiBox.append(col1, col2, col3);
      sheet.appendChild(hiBox);
    }

    // Footer legend
    const foot = el('footer', { class: 'bhitte-print-footer' });
    foot.append(
      el('span', {}, '★ Auspicious Yoga / Ekadashi / Purnima · Crimson = Saturday / Public Holiday'),
      el('span', {}, `nMiti Offline Calendar · ${BS_MONTH_NAMES[m - 1]} ${y} BS`)
    );
    sheet.appendChild(foot);

    sheets.push(sheet);

    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }

  container.replaceChildren(...sheets);
  return sheets.length;
}
