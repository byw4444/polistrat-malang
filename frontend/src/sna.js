/**
 * Interactive Social Network Analysis (Spider Web) Canvas Renderer V2.
 * Supports:
 * - Dual Graph Modes: Ecosystem Media/Isu vs Korelasi Antar Tokoh & Afiliasi
 * - Topic Filter & Channel Filter
 * - Anti-Buzzer (CIB) filter
 * - Active Edge Relationship Labels on node selection
 * - Crisp Bright & Dark mode rendering with HiDPI scaling
 */

const CLUSTER_COLORS = {
  'Pro-Petahana': '#D97706',
  'Oposisi-Kritis': '#DC2626',
  'Jembatan Politik': '#0F766E',
  'Media Lokal': '#1D4ED8',
  'Warga & Komunitas': '#13293D',
  'Kritis / Gen Z': '#B45309',
};

const CLUSTER_ANGLES = {
  'Pro-Petahana': -Math.PI * 0.78,
  'Jembatan Politik': -Math.PI * 0.25,
  'Media Lokal': Math.PI * 0.14,
  'Warga & Komunitas': Math.PI * 0.52,
  'Kritis / Gen Z': Math.PI * 0.85,
  'Oposisi-Kritis': Math.PI * 1.15,
};

export function renderSNACanvas(canvas, snaData, options = {}) {
  const {
    hideBuzzer = false,
    selectedId = null,
    onSelect = null,
    dark = false,
    topicFilter = 'ALL',
    channelFilter = 'ALL',
  } = options;

  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, rect.width || 620);
  const h = Math.max(380, rect.height || 450);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const visibleNodes = snaData.nodes.filter((n) => {
    if (hideBuzzer && n.is_coordinated_amplifier) return false;
    if (topicFilter !== 'ALL' && Array.isArray(n.topics) && n.topics.length && !n.topics.includes(topicFilter)) return false;
    if (channelFilter !== 'ALL' && Array.isArray(n.channels) && n.channels.length && !n.channels.includes(channelFilter)) return false;
    return true;
  });

  const nodeSet = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = snaData.edges.filter((e) => nodeSet.has(e.source) && nodeSet.has(e.target));

  ctx.clearRect(0, 0, w, h);

  if (!visibleNodes.length) {
    ctx.font = '600 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? '#94a3b8' : '#64748b';
    ctx.fillText('Tidak ada node yang cocok dengan kombinasi filter Topik & Channel ini. Reset filter ke "Semua".', w / 2, h / 2);
    canvas.onclick = null;
    return;
  }

  const cx = w * 0.5;
  const cy = h * 0.5;
  const rx = Math.min(w * 0.37, 255);
  const ry = Math.min(h * 0.37, 168);

  const grouped = {};
  for (const n of visibleNodes) {
    grouped[n.cluster] = grouped[n.cluster] || [];
    grouped[n.cluster].push(n);
  }

  const pos = {};
  for (const [cluster, list] of Object.entries(grouped)) {
    const baseAngle = CLUSTER_ANGLES[cluster] ?? 0;
    list.forEach((n, idx) => {
      const spread = list.length > 1 ? (idx - (list.length - 1) / 2) * 0.44 : 0;
      const angle = baseAngle + spread;
      const pull = Math.max(0.28, 1.0 - (n.betweenness || 0.08) * 1.9 + (idx % 2 === 1 ? 0.08 : 0));
      const x = cx + Math.cos(angle) * rx * pull;
      const y = cy + Math.sin(angle) * ry * pull;
      pos[n.id] = { x, y, r: 9 + (n.pagerank || 4.5) * 1.05 };
    });
  }

  const activeSel = selectedId && nodeSet.has(selectedId) ? selectedId : null;
  const neighborSet = new Set();
  if (activeSel) {
    neighborSet.add(activeSel);
    for (const e of visibleEdges) {
      if (e.source === activeSel) neighborSet.add(e.target);
      if (e.target === activeSel) neighborSet.add(e.source);
    }
  }

  // Concentric radar rings
  ctx.save();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(19,41,61,0.07)';
  ctx.lineWidth = 1;
  [0.35, 0.68, 1.0].forEach((mult) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * mult, ry * mult, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();

  // Draw edges
  for (const e of visibleEdges) {
    const a = pos[e.source];
    const b = pos[e.target];
    if (!a || !b) continue;
    const isConnected = activeSel && (e.source === activeSel || e.target === activeSel);
    const activeEdge = !activeSel || isConnected;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = activeEdge
      ? (isConnected
          ? (dark ? 'rgba(56,189,248,0.85)' : 'rgba(19,41,61,0.68)')
          : (dark ? 'rgba(148,163,184,0.48)' : 'rgba(19,41,61,0.28)'))
      : (dark ? 'rgba(148,163,184,0.14)' : 'rgba(19,41,61,0.07)');
    ctx.lineWidth = activeEdge ? Math.max(1.2, (e.weight || 2) * 0.55) : 0.8;
    ctx.stroke();

    // Draw relationship pill on directly connected edges when a node is selected
    if (isConnected && e.rel) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.font = '600 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
      const tw = ctx.measureText(e.rel).width + 8;
      ctx.fillStyle = dark ? 'rgba(15,23,34,0.92)' : 'rgba(255,255,255,0.92)';
      ctx.fillRect(mx - tw / 2, my - 7, tw, 14);
      ctx.fillStyle = dark ? '#7dd3fc' : '#13293d';
      ctx.textAlign = 'center';
      ctx.fillText(e.rel, mx, my + 3);
    }
    ctx.restore();
  }

  // Draw nodes
  for (const n of visibleNodes) {
    const p = pos[n.id];
    const isSel = activeSel === n.id;
    const dimmed = activeSel && !neighborSet.has(n.id);
    const fill = dark && n.cluster === 'Warga & Komunitas' ? '#38bdf8' : (CLUSTER_COLORS[n.cluster] || '#334155');

    ctx.save();
    ctx.globalAlpha = dimmed ? (dark ? 0.4 : 0.28) : 1.0;

    if (n.is_coordinated_amplifier) {
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = dark ? '#f87171' : '#DC2626';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = isSel ? 3 : 1.8;
    ctx.strokeStyle = isSel ? (dark ? '#f8fafc' : '#111827') : (dark ? '#0f1722' : '#ffffff');
    ctx.stroke();

    ctx.font = `${isSel ? '700' : '600'} 11px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? '#edf2f7' : '#111827';
    ctx.fillText(n.label, p.x, p.y + p.r + 13);
    ctx.restore();
  }

  canvas.onclick = (evt) => {
    const bounds = canvas.getBoundingClientRect();
    const mx = evt.clientX - bounds.left;
    const my = evt.clientY - bounds.top;
    let hit = null;
    for (const n of visibleNodes) {
      const p = pos[n.id];
      if (Math.hypot(mx - p.x, my - p.y) <= p.r + 9) {
        hit = n;
        break;
      }
    }
    if (onSelect) onSelect(hit ? hit.id : null);
  };
}
