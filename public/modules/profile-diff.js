/**
 * Modular 3-Profile Diff Explorer panel for nMiti PWA.
 * Compares Surya-Nepal, Ketaki-Nepal, and Modern-Drik side-by-side over an entire BS year.
 */
import { buildThreeProfileYearDiff, generateProfileDiffCsv } from '../index.js';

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

function downloadFile(content, mime, filename) {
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

export function mountProfileDiffPanel(container, getObserver, notify) {
  if (!container) return;

  let lastReport = null;

  const head = el('div', { class: 'section-head', style: 'margin-bottom:8px;' });
  const title = el('h2', {}, '3-Profile Year Diff Explorer');
  const controls = el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;' });

  const yearLabel = el('label', { for: 'diff-bs-year', style: 'font-size:12px;color:var(--text-muted);' }, 'BS Year');
  const yearSel = el('select', { id: 'diff-bs-year', class: 'field-select mono' });
  for (const y of [2082, 2083, 2084, 2085, 2090, 2100]) {
    const opt = el('option', { value: String(y) }, y >= 2084 ? `${y} (Forecast)` : String(y));
    if (y === 2083) opt.selected = true;
    yearSel.appendChild(opt);
  }
  const runBtn = el('button', { type: 'button', class: 'primary-btn', id: 'diff-run-btn' }, 'Compare 3 Profiles');
  const csvBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'diff-csv-btn' }, 'Export CSV');
  const jsonBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'diff-json-btn' }, 'Export JSON');
  controls.append(yearLabel, yearSel, runBtn, csvBtn, jsonBtn);
  head.append(title, controls);

  const desc = el(
    'p',
    { style: 'font-size:13px;color:var(--text-muted);margin-bottom:12px;' },
    'Compare Surya-Nepal, Ketaki-Nepal, and Modern-Drik (TT/ΔT) across every sunrise in a BS year to inspect date shifts, tithi disagreements, and exact end-time minute deltas.'
  );

  const summaryGrid = el('div', { class: 'modular-stat-grid', id: 'diff-summary-grid' });
  const tableWrap = el('div', { class: 'table-wrap', style: 'margin-top:12px;max-height:360px;overflow:auto;' });
  const table = el('table');
  const thead = el('thead');
  const trH = el('tr');
  for (const h of ['AD Date', 'BS (S/K/D)', 'Surya Tithi', 'Ketaki Tithi', 'Drik Tithi', 'End Δ S−K', 'End Δ K−D']) {
    trH.appendChild(el('th', {}, h));
  }
  thead.appendChild(trH);
  const tbody = el('tbody', { id: 'diff-tbody' });
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  container.replaceChildren(head, desc, summaryGrid, tableWrap);

  const renderDiff = () => {
    const bsYear = parseInt(yearSel.value, 10) || 2083;
    const obs = typeof getObserver === 'function' ? getObserver() : undefined;
    const report = buildThreeProfileYearDiff(bsYear, { maxRows: 100, observer: obs });
    lastReport = report;

    const stats = [
      ['Days Scanned', `${report.totalDays}`],
      ['BS Date Shifts', `${report.bsDateDiffCount}`],
      ['Tithi Disagreements', `${report.tithiDiffCount}`],
      ['Mean |ΔMoon| S−K', `${report.meanAbsMoonSuryaKetakiDeg}°`],
      ['Mean |ΔMoon| K−D', `${report.meanAbsMoonKetakiDrikDeg}°`],
      ['Max |End Δ| S−K', `${report.maxAbsEndDeltaSuryaKetakiMin} min`],
      ['Max |End Δ| K−D', `${report.maxAbsEndDeltaKetakiDrikMin} min`],
      [
        'Ayanamsa (S / K / L)',
        `${report.ayanamsaMidYear.suryaDeg.toFixed(2)}° / ${report.ayanamsaMidYear.ketakiDeg.toFixed(2)}° / ${report.ayanamsaMidYear.lahiriDeg.toFixed(2)}°`,
      ],
    ];
    summaryGrid.replaceChildren(
      ...stats.map(([k, v]) => {
        const card = el('div', { class: 'modular-stat-card' });
        card.append(el('div', { class: 'metric-label' }, k), el('div', { class: 'mono', style: 'font-size:14px;font-weight:600;margin-top:2px;' }, v));
        return card;
      })
    );

    if (report.sampleDisagreements.length === 0) {
      const tr = el('tr');
      const td = el('td', { colspan: '7', style: 'color:var(--text-muted);' }, 'All three profiles agreed on every sunrise date and tithi.');
      tr.appendChild(td);
      tbody.replaceChildren(tr);
      return;
    }

    tbody.replaceChildren(
      ...report.sampleDisagreements.map((r) => {
        const tr = el('tr');
        const bsCol = r.bsDatesDiffer
          ? `${fmtDate(r.bsSurya)} / ${fmtDate(r.bsKetaki)} / ${fmtDate(r.bsDrik)}`
          : fmtDate(r.bsSurya);
        const cells = [
          [fmtDate(r.ad), 'mono'],
          [bsCol, r.bsDatesDiffer ? 'mono status-warn' : 'mono'],
          [r.tithiSurya, ''],
          [r.tithiKetaki, ''],
          [r.tithiDrik, ''],
          [`${r.endDeltaSuryaKetakiMin >= 0 ? '+' : ''}${r.endDeltaSuryaKetakiMin}m`, 'mono'],
          [`${r.endDeltaKetakiDrikMin >= 0 ? '+' : ''}${r.endDeltaKetakiDrikMin}m`, 'mono'],
        ];
        for (const [text, cls] of cells) {
          tr.appendChild(el('td', cls ? { class: cls } : {}, text));
        }
        return tr;
      })
    );
  };

  csvBtn.addEventListener('click', () => {
    if (!lastReport) renderDiff();
    if (!lastReport) return;
    downloadFile(generateProfileDiffCsv(lastReport), 'text/csv;charset=utf-8', `nmiti-3profile-diff-bs-${lastReport.bsYear}.csv`);
    if (notify) notify(`Exported 3-Profile Diff CSV for BS ${lastReport.bsYear}.`);
  });

  jsonBtn.addEventListener('click', () => {
    if (!lastReport) renderDiff();
    if (!lastReport) return;
    downloadFile(JSON.stringify(lastReport, null, 2), 'application/json;charset=utf-8', `nmiti-3profile-diff-bs-${lastReport.bsYear}.json`);
    if (notify) notify(`Exported 3-Profile Diff JSON for BS ${lastReport.bsYear}.`);
  });

  runBtn.addEventListener('click', renderDiff);
  yearSel.addEventListener('change', renderDiff);
  renderDiff();
}
