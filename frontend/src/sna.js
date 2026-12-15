/**
 * Interactive Social Network Analysis (Spider Web) Canvas Renderer.
 * Supports deterministic radial-force layout by cluster, Anti-Buzzer (CIB) filter,
 * click-to-inspect node neighborhood, and crisp HiDPI scaling.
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
  'Media Lokal': Math.PI * 0.15,
  'Warga & Komunitas': Math.PI * 0.52,
  'Kritis / Gen Z': Math.PI * 0.85,
  'Oposisi-Kritis': Math.PI * 1.15,
};

export function renderSNACanvas(canvas, snaData, options = {}) {
  const { hideBuzzer = false, selectedId = null, onSelect = null, dark = false } = options;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(320, rect.width || 620);
  const h = Math.max(360, rect.height || 440);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const visibleNodes = snaData.nodes.filter((n) => !(hideBuzzer && n.is_coordinated_amplifier));
  const nodeSet = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = snaData.edges.filter((e) => nodeSet.has(e.source) && nodeSet.has(e.target));

  // Deterministic cluster-aware layout with centrality pulled toward center
  const cx = w * 0.5;
  const cy = h * 0.5;
  const rx = Math.min(w * 0.37, 250);
  const ry = Math.min(h * 0.37, 165);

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
      // High betweenness bridges sit closer to center
      const pull = Math.max(0.28, 1.0 - n.betweenness * 2.1 + (idx % 2 === 1 ? 0.08 : 0));
      const x = cx + Math.cos(angle) * rx * pull;
      const y = cy + Math.sin(angle) * ry * pull;
      pos[n.id] = { x, y, r: 9 + (n.pagerank || 4) * 1.15 };
    });
  }

  // Find direct neighbors of selectedId
  const neighborSet = new Set();
  if (selectedId && nodeSet.has(selectedId)) {
    neighborSet.add(selectedId);
    for (const e of visibleEdges) {
      if (e.source === selectedId) neighborSet.add(e.target);
      if (e.target === selectedId) neighborSet.add(e.source);
    }
  }

  ctx.clearRect(0, 0, w, h);

  // Subtle concentric radar rings for spider-web visual reference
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
    const activeEdge = !selectedId || (e.source === selectedId || e.target === selectedId);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = activeEdge
      ? (dark ? 'rgba(148,163,184,0.68)' : 'rgba(19,41,61,0.34)')
      : (dark ? 'rgba(148,163,184,0.18)' : 'rgba(19,41,61,0.08)');
    ctx.lineWidth = activeEdge ? Math.max(1.2, e.weight * 0.55) : 0.8;
    ctx.stroke();
    ctx.restore();
  }

  // Draw nodes
  for (const n of visibleNodes) {
    const p = pos[n.id];
    const isSel = selectedId === n.id;
    const dimmed = selectedId && !neighborSet.has(n.id);
    const fill = dark && n.cluster === 'Warga & Komunitas' ? '#38bdf8' : (CLUSTER_COLORS[n.cluster] || '#334155');

    ctx.save();
    ctx.globalAlpha = dimmed ? (dark ? 0.42 : 0.28) : 1.0;

    // CIB warning dashed halo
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

    // Label
    ctx.font = `${isSel ? '700' : '600'} 11.5px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = dark ? '#edf2f7' : '#111827';
    ctx.fillText(n.label, p.x, p.y + p.r + 13);
    ctx.restore();
  }

  // Attach click handler
  canvas.onclick = (evt) => {
    const bounds = canvas.getBoundingClientRect();
    const mx = evt.clientX - bounds.left;
    const my = evt.clientY - bounds.top;
    let hit = null;
    for (const n of visibleNodes) {
      const p = pos[n.id];
      const dist = Math.hypot(mx - p.x, my - p.y);
      if (dist <= p.r + 8) {
        hit = n;
        break;
      }
    }
    if (onSelect) onSelect(hit ? hit.id : null);
  };
}
