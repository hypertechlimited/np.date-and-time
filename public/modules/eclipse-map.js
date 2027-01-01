/**
 * Modular Interactive Offline Global Eclipse Visibility Map for nMiti PWA.
 * Reuses owned WORLD_LANDMASSES vector geometry and computeEclipseVisibilityMap
 * with zero external tile servers or network requests.
 */
import { computeEclipseVisibilityMap, findEclipsesInYear, WORLD_LANDMASSES } from '../index.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 720;
const H = 360;

function proj(lon, lat) {
  return [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function renderGlobalEclipseSvg(svg, ev, observer) {
  svg.replaceChildren();
  svg.appendChild(svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'var(--bg)' }));

  // Subtle equirectangular graticule
  for (let lon = -120; lon <= 120; lon += 60) {
    const [x] = proj(lon, 0);
    svg.appendChild(svgEl('line', { x1: x, y1: 0, x2: x, y2: H, stroke: 'var(--border)', 'stroke-width': 0.7, opacity: 0.55 }));
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const [, y] = proj(0, lat);
    svg.appendChild(svgEl('line', { x1: 0, y1: y, x2: W, y2: y, stroke: 'var(--border)', 'stroke-width': lat === 0 ? 1 : 0.7, opacity: lat === 0 ? 0.75 : 0.55 }));
  }

  // Landmasses
  for (const land of WORLD_LANDMASSES) {
    const pts = land.coords.map(([lon, lat]) => proj(lon, lat).map((n) => n.toFixed(1)).join(',')).join(' ');
    svg.appendChild(
      svgEl('polygon', {
        points: pts,
        fill: 'var(--surface-elev)',
        stroke: 'var(--border-strong)',
        'stroke-width': 0.8,
      })
    );
  }

  if (!ev) return;

  const vis = computeEclipseVisibilityMap(ev);
  const accent = ev.kind === 'solar' ? '#F59E0B' : '#F87171';

  // Plot terminator / visible hemisphere dots (robust across antimeridian wrap)
  let seg = [];
  const flushSeg = () => {
    if (seg.length > 1) {
      svg.appendChild(
        svgEl('polyline', {
          points: seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
          fill: 'none',
          stroke: accent,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 4',
          opacity: 0.9,
        })
      );
    }
    seg = [];
  };

  for (let i = 0; i < vis.visibleHemispherePoly.length; i++) {
    const pt = vis.visibleHemispherePoly[i];
    const [x, y] = proj(pt.lonDeg, pt.latDeg);
    if (seg.length > 0 && Math.abs(x - seg[seg.length - 1][0]) > W * 0.45) {
      flushSeg();
    }
    seg.push([x, y]);
  }
  flushSeg();

  // Plot translucent footprint dots for visible hemisphere interior
  for (let lat = -75; lat <= 75; lat += 15) {
    for (let lon = -165; lon <= 180; lon += 15) {
      const phi1 = (vis.subPointLatDeg * Math.PI) / 180;
      const phi2 = (lat * Math.PI) / 180;
      const dLon = ((lon - vis.subPointLonDeg) * Math.PI) / 180;
      const cosZ = Math.sin(phi1) * Math.sin(phi2) + Math.cos(phi1) * Math.cos(phi2) * Math.cos(dLon);
      if (cosZ > 0) {
        const [px, py] = proj(lon, lat);
        svg.appendChild(
          svgEl('circle', {
            cx: px.toFixed(1),
            cy: py.toFixed(1),
            r: 2.2,
            fill: accent,
            opacity: (0.12 + 0.25 * cosZ).toFixed(2),
          })
        );
      }
    }
  }

  // Central solar track if available
  if (vis.centralPath.length > 1) {
    let pSeg = [];
    const flushPath = () => {
      if (pSeg.length > 1) {
        svg.appendChild(
          svgEl('polyline', {
            points: pSeg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
            fill: 'none',
            stroke: '#FDE68A',
            'stroke-width': 2.5,
            'stroke-linecap': 'round',
          })
        );
      }
      pSeg = [];
    };
    for (const pt of vis.centralPath) {
      const [x, y] = proj(pt.lonDeg, pt.latDeg);
      if (pSeg.length > 0 && Math.abs(x - pSeg[pSeg.length - 1][0]) > W * 0.45) {
        flushPath();
      }
      pSeg.push([x, y]);
    }
    flushPath();
  }

  // Interactive animated shadow pulse at phase Progress (0..1 -> C1..Max..C4)
  let trackPts = [];
  if (vis.centralPath.length > 1) {
    trackPts = vis.centralPath;
  } else {
    // Smooth east->west arc near subpoint for lunar or non-central eclipses
    for (let k = -4; k <= 4; k++) {
      trackPts.push({
        lonDeg: ((vis.subPointLonDeg + k * 14 + 540) % 360) - 180,
        latDeg: vis.subPointLatDeg,
      });
    }
  }

  const phaseGroup = svgEl('g', { id: 'gem-phase-marker' });
  svg.appendChild(phaseGroup);

  const updatePhasePoint = (progress0to1) => {
    phaseGroup.replaceChildren();
    if (!trackPts.length) return;
    const idx = Math.min(trackPts.length - 1, Math.max(0, Math.round(progress0to1 * (trackPts.length - 1))));
    const pt = trackPts[idx];
    const [px, py] = proj(pt.lonDeg, pt.latDeg);
    phaseGroup.appendChild(
      svgEl('circle', {
        cx: px.toFixed(1),
        cy: py.toFixed(1),
        r: 13,
        fill: accent,
        opacity: 0.22,
      })
    );
    phaseGroup.appendChild(
      svgEl('circle', {
        cx: px.toFixed(1),
        cy: py.toFixed(1),
        r: 5.5,
        fill: '#FFFFFF',
        stroke: accent,
        'stroke-width': 2.2,
      })
    );
  };

  // Greatest eclipse sub-point
  const [sx, sy] = proj(vis.subPointLonDeg, vis.subPointLatDeg);
  svg.appendChild(svgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: 6.5, fill: 'none', stroke: accent, 'stroke-width': 2 }));
  svg.appendChild(svgEl('circle', { cx: sx.toFixed(1), cy: sy.toFixed(1), r: 2.6, fill: accent }));

  // Observer city marker
  if (observer) {
    const [ox, oy] = proj(observer.lonDeg, observer.latDeg);
    svg.appendChild(svgEl('circle', { cx: ox.toFixed(1), cy: oy.toFixed(1), r: 4.2, fill: '#34D399', stroke: 'var(--bg)', 'stroke-width': 1.5 }));
  }

  return updatePhasePoint;
}

export function mountGlobalEclipseMap(container, getContext, notify) {
  if (!container) return;

  const head = el('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;' });
  head.append(
    el('h3', { style: 'margin:0;' }, 'Global Offline Eclipse Visibility Map'),
    el('span', { class: 'mono', style: 'font-size:11px;color:var(--text-dim);' }, 'Zero external tiles · TT/ΔT terminator · Phase animation')
  );

  const bar = el('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;' });
  const yearInput = el('input', { type: 'number', id: 'gem-year', class: 'field-input mono', min: '1900', max: '2150', value: '2026', style: 'width:84px;' });
  const eventSel = el('select', { id: 'gem-select', class: 'field-select mono', style: 'flex:1;min-width:210px;' });
  const playBtn = el('button', { type: 'button', class: 'secondary-btn', id: 'gem-play-btn' }, '▶ Animate Path');
  const phaseRange = el('input', { type: 'range', id: 'gem-phase-range', min: '0', max: '100', value: '50', style: 'width:130px;', 'aria-label': 'Eclipse contact phase slider' });
  const phaseReadout = el('span', { class: 'mono', id: 'gem-phase-label', style: 'font-size:11px;color:var(--accent);min-width:94px;' }, 'Max Eclipse');
  const svgBtn = el('button', { type: 'button', class: 'mini-btn', id: 'gem-export-svg-btn' }, 'Save SVG');
  bar.append(el('label', { for: 'gem-year', style: 'font-size:12px;color:var(--text-muted);' }, 'AD Year'), yearInput, eventSel, playBtn, phaseRange, phaseReadout, svgBtn);

  const mapWrap = el('div', { class: 'world-map-wrap' });
  const svg = svgEl('svg', {
    id: 'global-eclipse-svg',
    viewBox: `0 0 ${W} ${H}`,
    style: 'width:100%;height:auto;display:block;',
    role: 'img',
    'aria-label': 'Global offline eclipse visibility footprint map',
  });
  mapWrap.appendChild(svg);

  const caption = el('div', { class: 'mono', style: 'font-size:12px;color:var(--text-muted);margin-top:8px;line-height:1.5;' });
  const legend = el('div', { class: 'legend-bar', style: 'margin:8px 0 0;font-size:11px;' });
  const addLeg = (color, text) => {
    const item = el('span', { class: 'legend-item' });
    item.append(el('span', { class: 'swatch', style: `background:${color};height:8px;width:8px;border-radius:50%;` }), el('span', {}, text));
    legend.appendChild(item);
  };
  addLeg('#F59E0B', 'Solar visible zone');
  addLeg('#F87171', 'Lunar visible zone');
  addLeg('#FDE68A', 'Central solar path');
  addLeg('#34D399', 'Active observer city');

  container.replaceChildren(head, bar, mapWrap, caption, legend);

  let currentEclipses = [];
  let updatePhaseFn = null;
  let animTimer = null;

  const stopAnim = () => {
    if (animTimer) {
      clearInterval(animTimer);
      animTimer = null;
    }
    playBtn.textContent = '▶ Animate Path';
  };

  const syncPhaseUi = () => {
    const pct = parseInt(phaseRange.value, 10) || 0;
    const tag = pct < 20 ? 'C1 Start' : pct < 42 ? 'Ingress' : pct <= 58 ? 'Max Eclipse' : pct <= 80 ? 'Egress' : 'C4 End';
    const ev = currentEclipses[parseInt(eventSel.value, 10) || 0];
    const tNote = ev && pct < 15 && ev.c1Npt ? ` · ${ev.c1Npt}` : ev && pct > 85 && ev.c4Npt ? ` · ${ev.c4Npt}` : ev ? ` · ${ev.nptTime}` : '';
    phaseReadout.textContent = `${tag}${tNote}`;
    if (updatePhaseFn) updatePhaseFn(pct / 100);
  };

  const drawSelected = () => {
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const idx = parseInt(eventSel.value, 10) || 0;
    const ev = currentEclipses[idx];
    updatePhaseFn = renderGlobalEclipseSvg(svg, ev, ctx.observer) || null;
    syncPhaseUi();
    if (!ev) {
      caption.textContent = `No eclipses predicted for AD ${yearInput.value}.`;
      return;
    }
    const vis = computeEclipseVisibilityMap(ev);
    const dStr = `${ev.nptDate.year}-${String(ev.nptDate.month).padStart(2, '0')}-${String(ev.nptDate.day).padStart(2, '0')}`;
    const sutak = ev.sutakStartNpt ? ` · Sutak ${ev.sutakStartNpt}–${ev.sutakEndNpt} NPT` : ' · No local Sutak';
    caption.textContent = `${ev.kind.toUpperCase()} (${ev.phaseType}) · ${dStr} ${ev.nptTime} NPT · Greatest point ${vis.subPointLatDeg}°, ${vis.subPointLonDeg}° · Local ${ev.visibleLocally ? 'VISIBLE' : 'NOT VISIBLE'}${sutak}`;
  };

  const loadYear = () => {
    stopAnim();
    const ctx = typeof getContext === 'function' ? getContext() : {};
    const yr = Math.max(1900, Math.min(2150, parseInt(yearInput.value, 10) || 2026));
    yearInput.value = String(yr);
    currentEclipses = findEclipsesInYear(yr, ctx.observer);
    eventSel.replaceChildren();
    currentEclipses.forEach((ev, idx) => {
      const dStr = `${ev.nptDate.year}-${String(ev.nptDate.month).padStart(2, '0')}-${String(ev.nptDate.day).padStart(2, '0')}`;
      eventSel.appendChild(el('option', { value: String(idx) }, `${dStr} · ${ev.kind} ${ev.phaseType} (mag ${ev.magnitude})`));
    });
    drawSelected();
  };

  playBtn.addEventListener('click', () => {
    if (animTimer) {
      stopAnim();
      return;
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      phaseRange.value = '50';
      syncPhaseUi();
      return;
    }
    playBtn.textContent = '⏸ Pause';
    animTimer = setInterval(() => {
      const next = ((parseInt(phaseRange.value, 10) || 0) + 4) % 104;
      phaseRange.value = String(Math.min(100, next));
      syncPhaseUi();
    }, 110);
  });

  phaseRange.addEventListener('input', syncPhaseUi);
  svgBtn.addEventListener('click', () => {
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nmiti-eclipse-map-${yearInput.value}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (notify) notify(`Saved eclipse map SVG for AD ${yearInput.value}.`);
  });

  yearInput.addEventListener('change', loadYear);
  eventSel.addEventListener('change', () => {
    stopAnim();
    phaseRange.value = '50';
    drawSelected();
  });
  loadYear();

  return {
    focusEclipse(targetYear, targetDateIso) {
      stopAnim();
      yearInput.value = String(targetYear);
      loadYear();
      if (targetDateIso) {
        const hitIdx = currentEclipses.findIndex((ev) => {
          const dStr = `${ev.nptDate.year}-${String(ev.nptDate.month).padStart(2, '0')}-${String(ev.nptDate.day).padStart(2, '0')}`;
          return dStr === targetDateIso;
        });
        if (hitIdx >= 0) {
          eventSel.value = String(hitIdx);
          phaseRange.value = '50';
          drawSelected();
        }
      }
    },
  };
}
