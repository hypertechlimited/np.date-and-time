/**
 * Shareable Offline Global Saait Card text formatter & Canvas PNG helper.
 * Adds one-click plain-text family-share copy alongside the PNG download button.
 */
function fmtDate(d) {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

export function formatSaaitShareText(s) {
  if (!s) return '';
  const tier = s.provenance && s.provenance.status ? s.provenance.status : 'computed';
  return [
    `${s.festivalName} (${s.festivalNameNe})`,
    `Location: ${s.city.name}, ${s.city.country} (${s.tzLabel})`,
    `Date: ${fmtDate(s.localAd)} AD · ${fmtDate(s.localBs)} BS`,
    `Peak Shubha Saait: ${s.peakTimeLocal} ${s.tzLabel}`,
    `Auspicious Window: ${s.auspiciousWindowLocal} ${s.tzLabel}`,
    `Receiver Faces: ${s.facingDirection}`,
    `Giver Faces: ${s.giverDirection}`,
    `Avoid Rahu Kaal: ${s.rahuKaalWindow} ${s.tzLabel}`,
    `Score: ${s.score}/100 · Status: ${tier} (${s.provenance.profile})`,
  ].join('\n');
}

export function attachSaaitShareCopyButton(buttonContainer, getSpotlight, notify) {
  if (!buttonContainer || document.getElementById('copy-saait-text-btn')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'copy-saait-text-btn';
  btn.className = 'mini-btn';
  btn.textContent = 'Copy Share Text';
  btn.addEventListener('click', async () => {
    const s = typeof getSpotlight === 'function' ? getSpotlight() : null;
    if (!s) return;
    const text = formatSaaitShareText(s);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        if (notify) notify('Saait summary copied for family sharing.');
        return;
      }
    } catch {
      // Fallback below
    }
    if (notify) notify('Copy unavailable — use Save Saait Card PNG.');
  });
  buttonContainer.appendChild(btn);
}
