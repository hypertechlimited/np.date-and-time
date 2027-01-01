/**
 * Modular Janma Tithi & Annual Shraddha Recurrence Planner for nMiti PWA.
 * Computes multi-year lunar observance dates with Adhik Maas handling and
 * exports downloadable RFC 5545 .ics calendar subscriptions.
 */
import {
  BS_MONTH_NAMES,
  generateTithiPlannerIcs,
  planRecurringTithiDates,
  TITHI_NAMES,
} from '../index.js';

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function fmtDate(d) {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

function downloadIcsFile(content, filename) {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountTithiPlanner(container, getContext, notify) {
  if (!container) return;

  let currentPlan = null;

  const head = el('div', { class: 'section-head', style: 'margin-bottom:8px;' });
  head.append(
    el('h2', {}, 'Janma Tithi & Shraddha Recurrence Planner'),
    el('span', { class: 'mono', style: 'font-size:11px;color:var(--text-dim);' }, 'Multi-year offline planner · .ics export')
  );

  const form = el('div', { class: 'planner-grid' });

  const labelField = el('input', { type: 'text', id: 'tp-label', class: 'field-input', value: 'Family Janma Tithi', placeholder: 'e.g. Grandfather Shraddha' });
  const kindSel = el('select', { id: 'tp-kind', class: 'field-select' });
  kindSel.append(
    el('option', { value: 'janma-tithi' }, 'Janma Tithi (Sunrise / Pratah)'),
    el('option', { value: 'shraddha' }, 'Annual Shraddha (Aparahna 3/5–4/5)')
  );

  const monthSel = el('select', { id: 'tp-month', class: 'field-select' });
  BS_MONTH_NAMES.forEach((m, i) => {
    const opt = el('option', { value: String(i) }, m);
    if (i === 0) opt.selected = true;
    monthSel.appendChild(opt);
  });

  const pakshaSel = el('select', { id: 'tp-paksha', class: 'field-select' });
  pakshaSel.append(el('option', { value: 'Shukla' }, 'Shukla Paksha'), el('option', { value: 'Krishna' }, 'Krishna Paksha'));

  const tithiSel = el('select', { id: 'tp-tithi', class: 'field-select' });
  const rebuildTithiOpts = () => {
    const prev = parseInt(tithiSel.value, 10) || 1;
    const isKrishna = pakshaSel.value === 'Krishna';
    tithiSel.replaceChildren();
    for (let d = 1; d <= 15; d++) {
      const idx = isKrishna ? 15 + d : d;
      const opt = el('option', { value: String(d) }, `${d}. ${TITHI_NAMES[idx - 1]}`);
      if (d === prev) opt.selected = true;
      tithiSel.appendChild(opt);
    }
  };
  rebuildTithiOpts();
  pakshaSel.addEventListener('change', rebuildTithiOpts);

  const startYr = el('input', { type: 'number', id: 'tp-start-yr', class: 'field-input mono', min: '1901', max: '2190', value: '2083', style: 'width:90px;' });
  const countYr = el('select', { id: 'tp-years', class: 'field-select mono' });
  for (const n of [3, 5, 10]) {
    const opt = el('option', { value: String(n) }, `${n} years`);
    if (n === 5) opt.selected = true;
    countYr.appendChild(opt);
  }

  const wrapField = (lbl, inputEl) => {
    const d = el('div', { style: 'display:flex;flex-direction:column;gap:4px;' });
    d.append(el('label', { class: 'metric-label', for: inputEl.id }, lbl), inputEl);
    return d;
  };

  form.append(
    wrapField('Title', labelField),
    wrapField('Observance Rule', kindSel),
    wrapField('Lunar Month (Purnimanta)', monthSel),
    wrapField('Paksha', pakshaSel),
    wrapField('Tithi', tithiSel),
    wrapField('Start BS Year', startYr),
    wrapField('Horizon', countYr)
  );

  const actions = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;' });
  const runBtn = el('button', { type: 'button', class: 'primary-btn', id: 'tp-run-btn' }, 'Plan Recurring Dates');
  const icsBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'tp-ics-btn' }, 'Download Reminder .ics');
  actions.append(runBtn, icsBtn);

  const summary = el('div', { class: 'mono', style: 'font-size:12px;color:var(--text-muted);margin-bottom:8px;' });
  const tableWrap = el('div', { class: 'table-wrap', style: 'margin-bottom:0;max-height:320px;overflow:auto;' });
  const table = el('table');
  const thead = el('thead');
  const trH = el('tr');
  for (const h of ['BS Year', 'BS Date', 'AD Date', 'Lunar Month', 'Overlap', 'Status / Notes']) {
    trH.appendChild(el('th', {}, h));
  }
  thead.appendChild(trH);
  const tbody = el('tbody');
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  container.replaceChildren(head, form, actions, summary, tableWrap);

  const renderPlan = () => {
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const plan = planRecurringTithiDates({
      label: labelField.value,
      kind: kindSel.value,
      lunarMonthIndex0Baisakh: parseInt(monthSel.value, 10) || 0,
      paksha: pakshaSel.value,
      tithiDay1to15: parseInt(tithiSel.value, 10) || 1,
      startBsYear: parseInt(startYr.value, 10) || 2083,
      years: parseInt(countYr.value, 10) || 5,
      profile: ctx.profile || 'Surya-Nepal',
      observer: ctx.observer,
    });
    currentPlan = plan;
    summary.textContent = `${plan.targetLabel} · ${plan.profile} · Observer: ${plan.observerName} · ${plan.occurrences.length} date(s) resolved`;

    tbody.replaceChildren(
      ...plan.occurrences.map((o) => {
        const tr = el('tr');
        const notes = [o.isProjected ? 'projected (BS 2084+)' : 'computed', o.edgeNote || '']
          .filter(Boolean)
          .join(' · ');
        tr.append(
          el('td', { class: 'mono' }, String(o.bsYear)),
          el('td', { class: 'mono' }, fmtDate(o.bs)),
          el('td', { class: 'mono' }, fmtDate(o.ad)),
          el('td', {}, o.lunarMonthName),
          el('td', { class: 'mono' }, `${o.overlapMinutes} min`),
          el('td', { style: 'font-size:12px;color:var(--text-muted);' }, notes)
        );
        return tr;
      })
    );
  };

  runBtn.addEventListener('click', renderPlan);
  icsBtn.addEventListener('click', () => {
    if (!currentPlan) renderPlan();
    if (!currentPlan || currentPlan.occurrences.length === 0) return;
    const slug = (currentPlan.label || 'tithi').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
    downloadIcsFile(generateTithiPlannerIcs(currentPlan), `nmiti-${slug}.ics`);
    if (notify) notify(`Downloaded ${currentPlan.occurrences.length}-year reminder .ics file.`);
  });

  renderPlan();
}
