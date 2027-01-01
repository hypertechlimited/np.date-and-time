/**
 * Modular NPNS Anchor Importer & Diff Scorer Workbench for nMiti PWA.
 * Scores built-in secondary references or user-supplied JSON/CSV PDF extracts
 * across Surya-Nepal, Ketaki-Nepal, and Modern-Drik, and exports report JSON.
 */
import {
  buildVerificationReportJson,
  parseAnchorInput,
  scoreVerificationAnchors,
  SECONDARY_REFERENCE_BENCHMARKS,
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
  return d ? `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}` : '—';
}

function downloadJson(content, filename) {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const SAMPLE_CSV = [
  'bs,ad,label,tithi,tithiEndNpt,nakshatra,sourceType,source',
  '2083-01-01,2026-04-14,Nepali New Year 2083,,,,secondary-reference,Sample CSV template',
  '2083-07-04,2026-10-21,Vijaya Dashami 2083,Shukla Dashami,,,secondary-reference,Sample CSV template',
].join('\n');

export function mountVerificationLab(container, notify) {
  if (!container) return;

  let lastReport = null;

  const head = el('div', { class: 'section-head', style: 'margin-bottom:8px;' });
  head.append(
    el('h2', {}, 'NPNS Anchor Importer & Scorer Workbench'),
    el('span', { class: 'mono', style: 'font-size:11px;color:var(--text-dim);' }, 'HYA-649 / HYA-661 · Zero upload (local only)')
  );

  const desc = el(
    'p',
    { style: 'font-size:13px;color:var(--text-muted);margin-bottom:10px;' },
    'Paste or load JSON/CSV anchors extracted from official NPNS 2082–2084 PDFs, or score the built-in secondary-reference baseline. Unverified entries are never labeled official.'
  );

  const toolbar = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;' });
  const loadSecondaryBtn = el('button', { type: 'button', class: 'secondary-btn' }, 'Load Secondary Baseline (9)');
  const loadSampleCsvBtn = el('button', { type: 'button', class: 'secondary-btn' }, 'Insert CSV Template');
  const fileInput = el('input', { type: 'file', accept: '.json,.csv,.txt', style: 'display:none;', id: 'vlab-file-input' });
  const uploadBtn = el('button', { type: 'button', class: 'secondary-btn' }, 'Import JSON/CSV File');
  const tolLabel = el('label', { for: 'vlab-tol', style: 'font-size:12px;color:var(--text-muted);margin-left:4px;' }, 'End tol (min)');
  const tolInput = el('input', { type: 'number', id: 'vlab-tol', class: 'field-input mono', min: '0', max: '120', value: '1', style: 'width:68px;' });
  const scoreBtn = el('button', { type: 'button', class: 'primary-btn', id: 'vlab-score-btn' }, 'Score Anchors');
  const exportBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'vlab-export-btn' }, 'Export Report JSON');
  exportBtn.disabled = true;
  toolbar.append(loadSecondaryBtn, loadSampleCsvBtn, uploadBtn, fileInput, tolLabel, tolInput, scoreBtn, exportBtn);

  const textarea = el('textarea', {
    id: 'vlab-input',
    class: 'field-input mono',
    rows: '6',
    placeholder: 'Paste JSON array / { "anchors": [...] } or CSV with header: bs,ad,label,tithi,tithiEndNpt,nakshatra,sourceType,source',
    style: 'width:100%;resize:vertical;font-size:12px;line-height:1.45;margin-bottom:10px;',
  });

  const warnBox = el('div', { style: 'font-size:12px;color:var(--warn);margin-bottom:8px;' });
  const scoreGrid = el('div', { class: 'modular-stat-grid' });
  const tableWrap = el('div', { class: 'table-wrap', style: 'margin-top:12px;max-height:360px;overflow:auto;' });
  const table = el('table');
  const thead = el('thead');
  const trH = el('tr');
  for (const h of ['Anchor', 'Source Tier', 'Expected AD / Tithi', 'Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik']) {
    trH.appendChild(el('th', {}, h));
  }
  thead.appendChild(trH);
  const tbody = el('tbody');
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  container.replaceChildren(head, desc, toolbar, textarea, warnBox, scoreGrid, tableWrap);

  const renderReport = (anchors, warnings = []) => {
    warnBox.textContent = warnings.length > 0 ? warnings.join(' · ') : '';
    const tol = Math.max(0, parseInt(tolInput.value, 10) || 1);
    const report = scoreVerificationAnchors(anchors, { toleranceMinutes: tol });
    lastReport = report;
    exportBtn.disabled = report.totalAnchors === 0;

    scoreGrid.replaceChildren(
      ...['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik'].map((p) => {
        const s = report.profiles[p];
        const card = el('div', { class: 'modular-stat-card' });
        const mae = s.tithiEndMaeMin === null ? 'n/a' : `${s.tithiEndMaeMin} min`;
        card.append(
          el('div', { class: 'metric-label' }, p),
          el('div', { class: 'mono', style: 'font-size:15px;font-weight:700;margin-top:2px;' }, `${s.passedAnchors}/${s.totalAnchors} passed`),
          el('div', { class: 'mono', style: 'font-size:11px;color:var(--text-muted);margin-top:2px;' }, `Date ${s.dateExact}/${s.dateChecked} · Tithi ${s.tithiExact}/${s.tithiChecked} · MAE ${mae}`)
        );
        return card;
      })
    );

    tbody.replaceChildren(
      ...report.rows.map((row) => {
        const tr = el('tr');
        const expText = [
          fmtDate(row.anchor.ad),
          row.anchor.tithiName || '',
          row.anchor.tithiEndNpt ? `end ${row.anchor.tithiEndNpt}` : '',
        ]
          .filter(Boolean)
          .join(' · ');
        tr.append(
          el('td', {}, row.anchor.label),
          el('td', { class: 'mono', style: 'font-size:11px;' }, row.anchor.sourceType),
          el('td', { class: 'mono', style: 'font-size:12px;' }, expText)
        );
        for (const p of ['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik']) {
          const res = row.byProfile[p];
          const deltaTxt = res.bsToAdDayDelta !== undefined ? `Δ${res.bsToAdDayDelta}d` : '';
          const endTxt = res.tithiEndDeltaMin !== undefined ? ` · ${res.tithiEndDeltaMin >= 0 ? '+' : ''}${res.tithiEndDeltaMin}m` : '';
          const label = `${res.passed ? 'PASS' : 'DIFF'} ${deltaTxt}${endTxt} · ${res.computedTithiName}`;
          tr.appendChild(el('td', { class: `mono ${res.passed ? 'status-ok' : 'status-warn'}`, style: 'font-size:12px;' }, label));
        }
        return tr;
      })
    );
  };

  loadSecondaryBtn.addEventListener('click', () => {
    textarea.value = JSON.stringify({ anchors: SECONDARY_REFERENCE_BENCHMARKS }, null, 2);
    renderReport(SECONDARY_REFERENCE_BENCHMARKS);
    if (notify) notify('Loaded 9 secondary-reference & BS 2084 baseline anchors.');
  });

  loadSampleCsvBtn.addEventListener('click', () => {
    textarea.value = SAMPLE_CSV;
    const parsed = parseAnchorInput(SAMPLE_CSV);
    renderReport(parsed.anchors, parsed.warnings);
  });

  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const raw = await file.text();
    textarea.value = raw;
    const parsed = parseAnchorInput(raw);
    renderReport(parsed.anchors, parsed.warnings);
    if (notify) notify(`Scored ${parsed.anchors.length} anchors from ${file.name}.`);
  });

  scoreBtn.addEventListener('click', () => {
    if (!textarea.value.trim()) {
      renderReport(SECONDARY_REFERENCE_BENCHMARKS);
      return;
    }
    const parsed = parseAnchorInput(textarea.value);
    renderReport(parsed.anchors, parsed.warnings);
  });

  exportBtn.addEventListener('click', () => {
    if (!lastReport) return;
    downloadJson(buildVerificationReportJson(lastReport), `nmiti-verification-report-${new Date().toISOString().slice(0, 10)}.json`);
    if (notify) notify('Verification report JSON exported.');
  });

  // Render honest secondary-reference baseline immediately
  renderReport(SECONDARY_REFERENCE_BENCHMARKS);
}
