/**
 * Modular Custom Days & Own Festivals Builder for nMiti PWA.
 * Powered directly by nMiti's BS, Adhik-aware Dharmasindhu Lunar Tithi,
 * and AD resolution engines — stored strictly offline on-device.
 */
import {
  BS_MONTH_NAMES,
  generateCustomEventsCsv,
  generateCustomEventsIcs,
  resolveCustomEventsForBsYear,
  sanitizeCustomEvents,
  TITHI_NAMES,
} from '../index.js';

export const CUSTOM_EVENTS_STORAGE_KEY = 'nmiti-custom-events';

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function downloadBlob(content, mime, filename) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function loadCustomEventsStorage() {
  try {
    const raw = localStorage.getItem(CUSTOM_EVENTS_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeCustomEvents(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveCustomEventsStorage(list) {
  try {
    const clean = sanitizeCustomEvents(list);
    localStorage.setItem(CUSTOM_EVENTS_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return list;
  }
}

export function mountCustomDaysWorkbench(container, getContext, notify, onChange) {
  if (!container) return;

  let editingId = null;

  const head = el('div', { class: 'section-head', style: 'margin-bottom:8px;' });
  head.append(
    el('h2', {}, 'Build Your Own Days & Custom Festivals'),
    el('span', { class: 'mono', style: 'font-size:11px;color:var(--text-dim);' }, 'Powered by nMiti BS & Dharmasindhu Tithi engine · Offline & Encrypted-Backup Ready')
  );

  const desc = el(
    'p',
    { style: 'font-size:13px;color:var(--text-muted);margin-bottom:12px;' },
    'Create your own recurring Bikram Sambat birthdays, Lunar Tithi festivals/Shraddha days, AD anniversaries, or community events. Events automatically compute across every BS year and appear on the Month calendar and Today view.'
  );

  const presetRow = el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;align-items:center;' });
  presetRow.append(el('span', { style: 'font-size:12px;color:var(--text-dim);' }, 'Quick templates:'));
  const tBsBday = el('button', { type: 'button', class: 'mini-btn' }, '+ BS Birthday');
  const tLunarFest = el('button', { type: 'button', class: 'mini-btn' }, '+ Lunar Tithi Festival');
  const tShraddha = el('button', { type: 'button', class: 'mini-btn' }, '+ Family Tithi Memorial');
  presetRow.append(tBsBday, tLunarFest, tShraddha);

  const formGrid = el('div', { class: 'planner-grid' });
  const titleIn = el('input', { type: 'text', id: 'cd-title', class: 'field-input', placeholder: 'e.g. Kul Puja / Birth Anniversary' });
  const titleNeIn = el('input', { type: 'text', id: 'cd-title-ne', class: 'field-input', placeholder: 'Optional Nepali title (e.g. कुल पूजा)' });

  const catSel = el('select', { id: 'cd-category', class: 'field-select' });
  catSel.append(
    el('option', { value: 'festival' }, 'Custom Festival'),
    el('option', { value: 'personal' }, 'Personal / Birthday'),
    el('option', { value: 'memorial' }, 'Memorial / Shraddha'),
    el('option', { value: 'community' }, 'Community / Kul')
  );

  const recSel = el('select', { id: 'cd-recurrence', class: 'field-select' });
  recSel.append(
    el('option', { value: 'bs-annual' }, 'Every Year on BS Date'),
    el('option', { value: 'lunar-tithi' }, 'Every Year on Lunar Tithi (Panchang)'),
    el('option', { value: 'ad-annual' }, 'Every Year on AD Date'),
    el('option', { value: 'one-time' }, 'One-Time BS Date')
  );

  const wrapField = (lbl, inputEl, extraCls = '') => {
    const d = el('div', { class: extraCls, style: 'display:flex;flex-direction:column;gap:4px;' });
    d.append(el('label', { class: 'metric-label', for: inputEl.id }, lbl), inputEl);
    return d;
  };

  formGrid.append(
    wrapField('Title *', titleIn),
    wrapField('Nepali Label', titleNeIn),
    wrapField('Category', catSel),
    wrapField('Calendar Engine Rule', recSel)
  );

  // Conditional parameter blocks
  const bsParams = el('div', { class: 'planner-grid', style: 'margin-top:10px;' });
  const bsYearIn = el('input', { type: 'number', id: 'cd-bs-year', class: 'field-input mono', min: '1901', max: '2199', value: '2083' });
  const bsYearWrap = wrapField('BS Year (for One-Time)', bsYearIn);
  const bsMonthSel = el('select', { id: 'cd-bs-month', class: 'field-select' });
  BS_MONTH_NAMES.forEach((m, i) => bsMonthSel.appendChild(el('option', { value: String(i + 1) }, `${i + 1}. ${m}`)));
  const bsDayIn = el('input', { type: 'number', id: 'cd-bs-day', class: 'field-input mono', min: '1', max: '32', value: '1' });
  bsParams.append(bsYearWrap, wrapField('BS Month', bsMonthSel), wrapField('BS Day (1–32)', bsDayIn));

  const lunarParams = el('div', { class: 'planner-grid', style: 'margin-top:10px;display:none;' });
  const lMonthSel = el('select', { id: 'cd-l-month', class: 'field-select' });
  BS_MONTH_NAMES.forEach((m, i) => lMonthSel.appendChild(el('option', { value: String(i) }, m)));
  const lPakshaSel = el('select', { id: 'cd-l-paksha', class: 'field-select' });
  lPakshaSel.append(el('option', { value: 'Shukla' }, 'Shukla Paksha'), el('option', { value: 'Krishna' }, 'Krishna Paksha'));
  const lTithiSel = el('select', { id: 'cd-l-tithi', class: 'field-select' });
  const syncTithiOpts = () => {
    const prev = parseInt(lTithiSel.value, 10) || 1;
    const isK = lPakshaSel.value === 'Krishna';
    lTithiSel.replaceChildren();
    for (let d = 1; d <= 15; d++) {
      const idx = isK ? 15 + d : d;
      const opt = el('option', { value: String(d) }, `${d}. ${TITHI_NAMES[idx - 1]}`);
      if (d === prev) opt.selected = true;
      lTithiSel.appendChild(opt);
    }
  };
  syncTithiOpts();
  lPakshaSel.addEventListener('change', syncTithiOpts);
  const lObsSel = el('select', { id: 'cd-l-obs', class: 'field-select' });
  lObsSel.append(el('option', { value: 'sunrise' }, 'Sunrise (Udaya Tithi)'), el('option', { value: 'aparahna' }, 'Afternoon (Aparahna / Shraddha)'));
  lunarParams.append(
    wrapField('Lunar Month', lMonthSel),
    wrapField('Paksha', lPakshaSel),
    wrapField('Tithi', lTithiSel),
    wrapField('Vyapti Rule', lObsSel)
  );

  const adParams = el('div', { class: 'planner-grid', style: 'margin-top:10px;display:none;' });
  const adMonthSel = el('select', { id: 'cd-ad-month', class: 'field-select' });
  ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].forEach((m, i) =>
    adMonthSel.appendChild(el('option', { value: String(i + 1) }, `${i + 1}. ${m}`))
  );
  const adDayIn = el('input', { type: 'number', id: 'cd-ad-day', class: 'field-input mono', min: '1', max: '31', value: '14' });
  adParams.append(wrapField('AD Month', adMonthSel), wrapField('AD Day (1–31)', adDayIn));

  const notesIn = el('input', { type: 'text', id: 'cd-notes', class: 'field-input', placeholder: 'Optional notes / family tradition or Puja items', style: 'margin-top:10px;width:100%;' });

  const actionBar = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0;' });
  const saveBtn = el('button', { type: 'button', class: 'primary-btn', id: 'cd-save-btn' }, 'Save Custom Day');
  const cancelEditBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'cd-cancel-btn', style: 'display:none;' }, 'Cancel Edit');
  const exportIcsBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'cd-ics-btn' }, 'Export .ics');
  const exportCsvBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'cd-csv-btn' }, 'Export .csv');
  const exportJsonBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'cd-json-btn' }, 'Export .json');
  const importIn = el('input', { type: 'file', accept: '.json', id: 'cd-import-input', style: 'display:none;' });
  const importBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'cd-import-btn' }, 'Import .json');
  actionBar.append(saveBtn, cancelEditBtn, exportIcsBtn, exportCsvBtn, exportJsonBtn, importBtn, importIn);

  const summary = el('div', { class: 'mono', style: 'font-size:12px;color:var(--text-muted);margin-bottom:8px;' });
  const tableWrap = el('div', { class: 'table-wrap', style: 'margin-bottom:0;max-height:320px;overflow:auto;' });
  const table = el('table');
  const thead = el('thead');
  const trH = el('tr');
  for (const h of ['Title', 'Category', 'BS Date', 'AD Date', 'Engine Rule', 'Actions']) {
    trH.appendChild(el('th', {}, h));
  }
  thead.appendChild(trH);
  const tbody = el('tbody', { id: 'cd-tbody' });
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  container.replaceChildren(
    head,
    desc,
    presetRow,
    formGrid,
    bsParams,
    lunarParams,
    adParams,
    notesIn,
    actionBar,
    summary,
    tableWrap
  );

  const syncRuleVisibility = () => {
    const rec = recSel.value;
    bsParams.style.display = rec === 'bs-annual' || rec === 'one-time' ? 'grid' : 'none';
    bsYearWrap.style.display = rec === 'one-time' ? 'flex' : 'none';
    lunarParams.style.display = rec === 'lunar-tithi' ? 'grid' : 'none';
    adParams.style.display = rec === 'ad-annual' ? 'grid' : 'none';
  };
  recSel.addEventListener('change', syncRuleVisibility);
  syncRuleVisibility();

  const resetForm = () => {
    editingId = null;
    titleIn.value = '';
    titleNeIn.value = '';
    notesIn.value = '';
    saveBtn.textContent = 'Save Custom Day';
    cancelEditBtn.style.display = 'none';
  };

  const renderTable = () => {
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const bsYear = ctx.bsYear || 2083;
    const profile = ctx.profile || 'Surya-Nepal';
    const observer = ctx.observer;
    const rules = loadCustomEventsStorage();
    const resolved = resolveCustomEventsForBsYear(rules, bsYear, profile, observer);
    const byId = new Map(rules.map((r) => [r.id, r]));

    summary.textContent = `${rules.length} custom rule(s) saved locally · ${resolved.length} date(s) active in BS ${bsYear} (${profile})`;

    if (rules.length === 0) {
      const tr = el('tr');
      tr.appendChild(el('td', { colspan: '6', style: 'color:var(--text-muted);' }, 'No custom days created yet. Add one above or pick a quick template.'));
      tbody.replaceChildren(tr);
      return;
    }

    // Show active resolved rows first, plus any one-time rules from other years
    const shownRuleIds = new Set(resolved.map((r) => r.ruleId));
    const orphanRules = rules.filter((r) => !shownRuleIds.has(r.id));

    const rows = [];
    for (const ev of resolved) {
      const rule = byId.get(ev.ruleId);
      const tr = el('tr');
      const actCell = el('td');
      const editBtn = el('button', { type: 'button', class: 'mini-btn', style: 'margin-right:4px;' }, 'Edit');
      const delBtn = el('button', { type: 'button', class: 'mini-btn' }, 'Delete');
      editBtn.addEventListener('click', () => {
        if (!rule) return;
        editingId = rule.id;
        titleIn.value = rule.title;
        titleNeIn.value = rule.titleNe || '';
        catSel.value = rule.category;
        recSel.value = rule.recurrence;
        if (rule.bsYear) bsYearIn.value = String(rule.bsYear);
        if (rule.bsMonth) bsMonthSel.value = String(rule.bsMonth);
        if (rule.bsDay) bsDayIn.value = String(rule.bsDay);
        if (rule.lunarMonthIndex0Baisakh !== undefined) lMonthSel.value = String(rule.lunarMonthIndex0Baisakh);
        if (rule.paksha) {
          lPakshaSel.value = rule.paksha;
          syncTithiOpts();
        }
        if (rule.tithiDay1to15) lTithiSel.value = String(rule.tithiDay1to15);
        if (rule.observance) lObsSel.value = rule.observance;
        if (rule.adMonth) adMonthSel.value = String(rule.adMonth);
        if (rule.adDay) adDayIn.value = String(rule.adDay);
        notesIn.value = rule.notes || '';
        syncRuleVisibility();
        saveBtn.textContent = 'Update Custom Day';
        cancelEditBtn.style.display = 'inline-flex';
      });
      delBtn.addEventListener('click', () => {
        const next = loadCustomEventsStorage().filter((x) => x.id !== ev.ruleId);
        saveCustomEventsStorage(next);
        if (editingId === ev.ruleId) resetForm();
        renderTable();
        if (onChange) onChange();
        if (notify) notify(`Removed "${ev.title}".`);
      });
      actCell.append(editBtn, delBtn);

      tr.append(
        el('td', {}, ev.titleNe ? `${ev.title} (${ev.titleNe})` : ev.title),
        el('td', { class: 'mono', style: 'font-size:11px;' }, ev.category),
        el('td', { class: 'mono' }, ev.bsIso),
        el('td', { class: 'mono' }, ev.adIso),
        el('td', { style: 'font-size:12px;color:var(--text-muted);' }, ev.ruleSummary),
        actCell
      );
      rows.push(tr);
    }

    for (const rule of orphanRules) {
      const tr = el('tr');
      const actCell = el('td');
      const delBtn = el('button', { type: 'button', class: 'mini-btn' }, 'Delete');
      delBtn.addEventListener('click', () => {
        const next = loadCustomEventsStorage().filter((x) => x.id !== rule.id);
        saveCustomEventsStorage(next);
        renderTable();
        if (onChange) onChange();
      });
      actCell.append(delBtn);
      tr.append(
        el('td', {}, rule.title),
        el('td', { class: 'mono', style: 'font-size:11px;' }, rule.category),
        el('td', { class: 'mono', style: 'color:var(--text-dim);' }, rule.bsYear ? `${rule.bsYear}-${rule.bsMonth}-${rule.bsDay}` : '—'),
        el('td', { class: 'mono', style: 'color:var(--text-dim);' }, 'Other year'),
        el('td', { style: 'font-size:12px;color:var(--text-dim);' }, rule.recurrence),
        actCell
      );
      rows.push(tr);
    }

    tbody.replaceChildren(...rows);
  };

  saveBtn.addEventListener('click', () => {
    const title = titleIn.value.trim();
    if (!title) {
      if (notify) notify('Enter a title for your custom day.');
      titleIn.focus();
      return;
    }
    const rec = recSel.value;
    const nextRule = {
      id: editingId || `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      titleNe: titleNeIn.value.trim() || undefined,
      category: catSel.value,
      recurrence: rec,
      bsYear: rec === 'one-time' ? parseInt(bsYearIn.value, 10) || 2083 : undefined,
      bsMonth: rec === 'bs-annual' || rec === 'one-time' ? parseInt(bsMonthSel.value, 10) || 1 : undefined,
      bsDay: rec === 'bs-annual' || rec === 'one-time' ? parseInt(bsDayIn.value, 10) || 1 : undefined,
      lunarMonthIndex0Baisakh: rec === 'lunar-tithi' ? parseInt(lMonthSel.value, 10) || 0 : undefined,
      paksha: rec === 'lunar-tithi' ? lPakshaSel.value : undefined,
      tithiDay1to15: rec === 'lunar-tithi' ? parseInt(lTithiSel.value, 10) || 1 : undefined,
      observance: rec === 'lunar-tithi' ? lObsSel.value : undefined,
      adMonth: rec === 'ad-annual' ? parseInt(adMonthSel.value, 10) || 1 : undefined,
      adDay: rec === 'ad-annual' ? parseInt(adDayIn.value, 10) || 1 : undefined,
      notes: notesIn.value.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const existing = loadCustomEventsStorage();
    const updated = editingId
      ? existing.map((x) => (x.id === editingId ? nextRule : x))
      : [nextRule, ...existing];
    saveCustomEventsStorage(updated);
    resetForm();
    renderTable();
    if (onChange) onChange();
    if (notify) notify(`Saved custom day "${title}".`);
  });

  cancelEditBtn.addEventListener('click', resetForm);

  tBsBday.addEventListener('click', () => {
    titleIn.value = 'Family Birthday (BS)';
    titleNeIn.value = 'जन्मदिन';
    catSel.value = 'personal';
    recSel.value = 'bs-annual';
    bsMonthSel.value = '1';
    bsDayIn.value = '15';
    syncRuleVisibility();
  });
  tLunarFest.addEventListener('click', () => {
    titleIn.value = 'Kul Devata Puja';
    titleNeIn.value = 'कुल देवता पूजा';
    catSel.value = 'festival';
    recSel.value = 'lunar-tithi';
    lMonthSel.value = '7';
    lPakshaSel.value = 'Shukla';
    syncTithiOpts();
    lTithiSel.value = '15';
    lObsSel.value = 'sunrise';
    syncRuleVisibility();
  });
  tShraddha.addEventListener('click', () => {
    titleIn.value = 'Annual Pitru Shraddha';
    titleNeIn.value = 'वार्षिक श्राद्ध';
    catSel.value = 'memorial';
    recSel.value = 'lunar-tithi';
    lMonthSel.value = '5';
    lPakshaSel.value = 'Krishna';
    syncTithiOpts();
    lTithiSel.value = '5';
    lObsSel.value = 'aparahna';
    syncRuleVisibility();
  });

  exportIcsBtn.addEventListener('click', () => {
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const bsYear = ctx.bsYear || 2083;
    const rules = loadCustomEventsStorage();
    if (rules.length === 0) {
      if (notify) notify('Add at least one custom day before exporting.');
      return;
    }
    const ics = generateCustomEventsIcs(rules, bsYear, ctx.profile || 'Surya-Nepal', ctx.observer);
    downloadBlob(ics, 'text/calendar;charset=utf-8', `nmiti-custom-days-bs-${bsYear}.ics`);
    if (notify) notify(`Exported custom days .ics for BS ${bsYear}.`);
  });

  exportCsvBtn.addEventListener('click', () => {
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const bsYear = ctx.bsYear || 2083;
    const resolved = resolveCustomEventsForBsYear(loadCustomEventsStorage(), bsYear, ctx.profile || 'Surya-Nepal', ctx.observer);
    if (resolved.length === 0) {
      if (notify) notify('No resolved custom events for this BS year.');
      return;
    }
    downloadBlob(generateCustomEventsCsv(resolved), 'text/csv;charset=utf-8', `nmiti-custom-days-bs-${bsYear}.csv`);
    if (notify) notify(`Exported custom days CSV for BS ${bsYear}.`);
  });

  exportJsonBtn.addEventListener('click', () => {
    const rules = loadCustomEventsStorage();
    downloadBlob(JSON.stringify(rules, null, 2), 'application/json;charset=utf-8', 'nmiti-custom-days.json');
    if (notify) notify('Exported custom day rules JSON.');
  });

  importBtn.addEventListener('click', () => importIn.click());
  importIn.addEventListener('change', async () => {
    const file = importIn.files && importIn.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = sanitizeCustomEvents(Array.isArray(parsed) ? parsed : parsed?.customEvents);
      if (incoming.length === 0) {
        if (notify) notify('No valid custom event rules found in JSON.');
        return;
      }
      const merged = [...incoming, ...loadCustomEventsStorage()].filter(
        (c, i, arr) => arr.findIndex((x) => x.id === c.id) === i
      );
      saveCustomEventsStorage(merged);
      renderTable();
      if (onChange) onChange();
      if (notify) notify(`Imported ${incoming.length} custom event rule(s).`);
    } catch {
      if (notify) notify('Invalid JSON file.');
    } finally {
      importIn.value = '';
    }
  });

  renderTable();
  return { refresh: renderTable };
}
