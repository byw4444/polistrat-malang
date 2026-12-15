/**
 * Reusable Interactive SVG Charts, Party Emblem Logos, Portrait Avatars & Mini-Charts.
 * Zero external chart library dependencies; adapts cleanly to Bright & Dark CSS variables.
 */

export function renderDonutChart(segments, options = {}) {
  const {
    size = 132,
    thickness = 24,
    centerTop = '',
    centerSub = '',
    activeKey = null,
    dataAttr = 'data-demo-slice',
  } = options;

  const total = segments.reduce((s, x) => s + Math.max(0, Number(x.value) || 0), 0) || 1;
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;

  let offset = 0;
  const circles = segments.map((seg) => {
    const val = Math.max(0, Number(seg.value) || 0);
    const frac = val / total;
    const len = frac * circ;
    const isAct = activeKey && activeKey === seg.key;
    const dash = `${Math.max(1.2, len - 1.2)} ${circ}`;
    const rot = -90 + (offset / circ) * 360;
    offset += len;
    const keyAttr = seg.key ? `${dataAttr}="${seg.key}"` : '';
    return `<circle
      cx="${cx}" cy="${cy}" r="${r}"
      fill="none"
      stroke="${seg.color}"
      stroke-width="${isAct ? thickness + 4 : thickness}"
      stroke-dasharray="${dash}"
      transform="rotate(${rot} ${cx} ${cy})"
      class="donut-slice ${isAct ? 'active' : ''}"
      ${keyAttr}
    ><title>${seg.label}: ${seg.displayValue || `${seg.value}%`}</title></circle>`;
  });

  const legend = segments
    .map((seg) => {
      const isAct = activeKey && activeKey === seg.key;
      const keyAttr = seg.key ? `${dataAttr}="${seg.key}"` : '';
      return `<button type="button" class="donut-legend-row ${isAct ? 'active' : ''}" ${keyAttr}>
        <span class="donut-dot" style="background:${seg.color};"></span>
        <span class="donut-lbl">${seg.label}${seg.sub ? ` <em class="donut-sub">${seg.sub}</em>` : ''}</span>
        <strong class="mono">${seg.displayValue || `${seg.value}%`}</strong>
      </button>`;
    })
    .join('');

  return `
    <div class="donut-wrap">
      <div class="donut-svg-box" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${centerTop || 'Diagram'}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-subtle)" stroke-width="${thickness}" />
          ${circles.join('')}
        </svg>
        <div class="donut-center">
          <div class="donut-center-top mono">${centerTop}</div>
          ${centerSub ? `<div class="donut-center-sub">${centerSub}</div>` : ''}
        </div>
      </div>
      <div class="donut-legend">${legend}</div>
    </div>
  `;
}

const PARTY_META = {
  PDIP: { bg: '#DC2626', fg: '#ffffff', short: 'PDI-P', full: 'PDI Perjuangan (No. 3)', logo: 'pdip.png' },
  PKB: { bg: '#15803D', fg: '#ffffff', short: 'PKB', full: 'Partai Kebangkitan Bangsa (No. 1)', logo: 'pkb.png' },
  GERINDRA: { bg: '#B45309', fg: '#ffffff', short: 'GERINDRA', full: 'Partai Gerindra (No. 2)', logo: 'gerindra.png' },
  PKS: { bg: '#EA580C', fg: '#ffffff', short: 'PKS', full: 'Partai Keadilan Sejahtera (No. 8)', logo: 'pks.png' },
  GOLKAR: { bg: '#CA8A04', fg: '#111827', short: 'GOLKAR', full: 'Partai Golkar (No. 4)', logo: 'golkar.png' },
  NASDEM: { bg: '#1E3A8A', fg: '#FACC15', short: 'NASDEM', full: 'Partai NasDem (No. 5)', logo: 'nasdem.png' },
  DEMOKRAT: { bg: '#2563EB', fg: '#ffffff', short: 'DEMOKRAT', full: 'Partai Demokrat (No. 14)', logo: 'demokrat.png' },
  PSI: { bg: '#E11D48', fg: '#ffffff', short: 'PSI', full: 'Partai Solidaritas Indonesia (No. 15)', logo: 'psi.png' },
  PAN: { bg: '#0284C7', fg: '#ffffff', short: 'PAN', full: 'Partai Amanat Nasional (No. 12)', logo: 'pan.png' },
  IND: { bg: '#0369A1', fg: '#ffffff', short: 'MEDIA', full: 'Media / Independen', motif: 'M5 7 H19 V17 H5 Z M8 10 H16 M8 13 H13' },
  ORMAS: { bg: '#0F766E', fg: '#ffffff', short: 'ORMAS', full: 'Ormas / Tokoh Masyarakat', motif: 'M12 4 L19 8 V16 L12 20 L5 16 V8 Z' },
  KAMPUS: { bg: '#334155', fg: '#ffffff', short: 'KAMPUS', full: 'Akademisi / Kampus', motif: 'M12 5 L21 10 L12 15 L3 10 Z M6 12 V17 C6 18 9 19 12 19 C15 19 18 18 18 17 V12' },
};

export function normalizePartyCode(input = 'IND') {
  const raw = String(input || 'IND').toUpperCase().replace(/[^A-Z]/g, '');
  if (raw.includes('PDIP') || raw.includes('PERJUANGAN')) return 'PDIP';
  if (raw === 'PKB' || raw.includes('KEBANGKITAN')) return 'PKB';
  if (raw.includes('GERINDRA')) return 'GERINDRA';
  if (raw === 'PKS' || raw.includes('KEADILANSEJAHTERA')) return 'PKS';
  if (raw.includes('GOLKAR')) return 'GOLKAR';
  if (raw.includes('NASDEM')) return 'NASDEM';
  if (raw.includes('DEMOKRAT')) return 'DEMOKRAT';
  if (raw === 'PSI' || raw.includes('SOLIDARITAS')) return 'PSI';
  if (raw === 'PAN' || raw.includes('AMANATNASIONAL')) return 'PAN';
  if (raw === 'ORMAS') return 'ORMAS';
  if (raw === 'KAMPUS') return 'KAMPUS';
  return 'IND';
}

export function renderPartyLogo(partyCode = 'IND', size = 28) {
  const code = normalizePartyCode(partyCode);
  const m = PARTY_META[code] || PARTY_META.IND;
  if (m.logo) {
    return `<span class="party-emblem party-emblem-official" title="${m.full}" style="--party-accent:${m.bg};">
      <span class="party-logo-frame" style="width:${size}px;height:${size}px;">
        <img src="./logos/${m.logo}" alt="Logo ${m.short}" class="party-logo-img" loading="lazy" />
      </span>
      <span class="party-emblem-txt">${m.short}</span>
    </span>`;
  }
  return `<span class="party-emblem" title="Afiliasi: ${m.full}" style="background:${m.bg};color:${m.fg};">
    <svg width="${Math.round(size * 0.62)}" height="${Math.round(size * 0.62)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="${m.motif}" fill="currentColor" fill-opacity="0.22" />
    </svg>
    <span>${m.short}</span>
  </span>`;
}

export function renderPartyIcon(partyCode = 'IND', size = 22) {
  const code = normalizePartyCode(partyCode);
  const m = PARTY_META[code] || PARTY_META.IND;
  if (!m.logo) return '';
  return `<span class="party-logo-frame party-icon-chip" title="${m.full}" style="width:${size}px;height:${size}px;">
    <img src="./logos/${m.logo}" alt="Logo ${m.short}" class="party-logo-img" loading="lazy" />
  </span>`;
}

export function renderAvatar(kol) {
  const initials = kol.initials || kol.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const bg = kol.avatar_bg || '#13293d';
  if (kol.photo_url) {
    return `<div class="kol-avatar" style="background:${bg};">
      <img src="${kol.photo_url}" alt="${kol.name}" loading="lazy" referrerpolicy="no-referrer"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
      <span class="kol-avatar-fallback" style="display:none;">${initials}</span>
    </div>`;
  }
  return `<div class="kol-avatar" style="background:${bg};">
    <span class="kol-avatar-fallback">${initials}</span>
  </div>`;
}

export function renderInflationComparisonChart(series) {
  const maxVal = Math.max(5.2, ...series.flatMap((s) => [s.malang, s.jatim, s.national]));
  const w = 520;
  const h = 165;
  const padL = 34;
  const padB = 26;
  const padT = 14;
  const plotH = h - padB - padT;
  const groupW = (w - padL - 16) / series.length;

  const bars = series
    .map((s, idx) => {
      const gx = padL + idx * groupW + 10;
      const bw = 18;
      const items = [
        { val: s.malang, col: 'var(--signal-crimson)', lbl: 'Malang' },
        { val: s.jatim, col: 'var(--civic-navy)', lbl: 'Jatim' },
        { val: s.national, col: 'var(--civic-emerald)', lbl: 'Nasional' },
      ];
      return `
        ${items
          .map((it, j) => {
            const bh = (it.val / maxVal) * plotH;
            const bx = gx + j * (bw + 4);
            const by = padT + (plotH - bh);
            return `<rect x="${bx}" y="${by.toFixed(1)}" width="${bw}" height="${bh.toFixed(1)}" rx="3" fill="${it.col}">
              <title>${s.period} — ${it.lbl}: ${it.val}%</title>
            </rect>
            <text x="${bx + bw / 2}" y="${(by - 3).toFixed(1)}" text-anchor="middle" fill="var(--ink-secondary)" font-size="9" font-family="JetBrains Mono, monospace">${it.val}</text>`;
          })
          .join('')}
        <text x="${gx + 30}" y="${h - 7}" text-anchor="middle" fill="var(--ink-muted)" font-size="10">${s.period}</text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Perbandingan Inflasi Kota Malang vs Jatim vs Nasional">
      ${[0, 2, 4].map((tick) => {
        const y = padT + plotH - (tick / maxVal) * plotH;
        return `<line x1="${padL}" y1="${y}" x2="${w - 8}" y2="${y}" stroke="var(--border)" stroke-dasharray="2 3" />
          <text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="var(--ink-muted)" font-size="9.5" font-family="JetBrains Mono, monospace">${tick}%</text>`;
      }).join('')}
      ${bars}
    </svg>
    <div class="legend-swatches" style="margin-top:4px;font-size:11.5px;">
      <span class="swatch"><i style="background:var(--signal-crimson);"></i>Kota Malang</span>
      <span class="swatch"><i style="background:var(--civic-navy);"></i>Prov. Jawa Timur</span>
      <span class="swatch"><i style="background:var(--civic-emerald);"></i>Nasional (Target BI 2,5±1%)</span>
    </div>
  `;
}
