/**
 * Tab 4: Sosmed & Media 7-Kanal Analyzer + Top 10 Media (Nasional 3x, Regional 2x, Lokal 1x),
 * Spider Web SNA (Filter Topik, Filter Channel, & Mode Korelasi Antar Tokoh & Afiliasi),
 * Aliran Berita & Percakapan (Likes, Comment, Share, Engagement, Klik Ringkasan + Link Asli),
 * serta Panduan Interaktif 3-Langkah Rules Engine & Live Text Tester.
 */

import { classifyMalangText } from './engine.js';

const FMT = new Intl.NumberFormat('id-ID');
const ALL_PLATFORMS = ['Berita Mainstream', 'Berita Lokal', 'X', 'Facebook', 'Threads', 'Instagram', 'TikTok'];

export const RULE_PRESETS = [
  {
    id: 'banjir',
    label: '🌧 Uji Keluhan Banjir Warga',
    text: 'Hujan 40 menit sore ini Jl. Soekarno-Hatta dan Purwodadi Blimbing banjir lagi sampai 150 cm, motor mogok semua!',
  },
  {
    id: 'nasional',
    label: '📰 Uji Berita APBD Nasional',
    text: 'Sorotan DPRD Kota Malang: belanja pegawai menembus 49% sementara belanja modal infrastruktur hanya 8,54% dan realisasi pajak kurang Rp 167 miliar.',
  },
  {
    id: 'buzzer',
    label: '🤖 Uji Postingan Buzzer (#Tagar)',
    text: 'Mantap kinerja Pemkot Malang Mbois Berkelas!! Ekonomi melesat 5,92%, WTP BPK, keren banget!! #MalangMbois #WALI #MalangBerkelas',
  },
  {
    id: 'debat',
    label: '🎤 Uji Draf Jawaban Debat Anda',
    text: 'Kami menawarkan solusi nyata: revitalisasi Pasar Besar tanpa gusur, operasi pasar beras & MinyaKita sesuai HET, serta transparansi dana RT Berkelas digital.',
  },
];

export function renderSosmedTab(bundle, state) {
  const activeGraph = state.snaViewMode === 'actors' ? bundle.sna_actors : bundle.sna;
  const selNode = activeGraph.nodes.find((n) => n.id === state.selectedSnaNode) || activeGraph.nodes[0];
  const nodeEdges = selNode
    ? activeGraph.edges.filter((e) => e.source === selNode.id || e.target === selNode.id)
    : [];

  const allTopics = [...new Set(bundle.social_feed.map((f) => f.topic))];
  const filteredFeed = bundle.social_feed.filter((item) => {
    const platOk = state.selectedPlatforms.includes(item.platform);
    const tierOk = state.selectedMediaTier === 'ALL' || item.media_tier === state.selectedMediaTier;
    const topicOk = state.selectedTopic === 'ALL' || item.topic === state.selectedTopic;
    const orgOk = !state.hideBuzzer || item.organic;
    return platOk && tierOk && topicOk && orgOk;
  });

  const totalEng = filteredFeed.reduce((s, f) => s + f.engagement, 0);
  const totalComments = filteredFeed.reduce((s, f) => s + (f.comments || 0), 0);
  const totalShares = filteredFeed.reduce((s, f) => s + (f.shares || 0), 0);
  const totalWeightedImpact = Math.round(filteredFeed.reduce((s, f) => s + f.engagement * (f.tier_weight || 1), 0));

  const weightedSent = filteredFeed.length
    ? Math.round(
        (filteredFeed.reduce((s, f) => s + f.sentiment * (f.tier_weight || 1), 0) /
          filteredFeed.reduce((s, f) => s + (f.tier_weight || 1), 0)) *
          100
      )
    : 0;
  const orgItems = filteredFeed.filter((f) => f.organic);
  const orgWeightedSent = orgItems.length
    ? Math.round(
        (orgItems.reduce((s, f) => s + f.sentiment * (f.tier_weight || 1), 0) /
          orgItems.reduce((s, f) => s + (f.tier_weight || 1), 0)) *
          100
      )
    : 0;
  const buzzerItems = filteredFeed.filter((f) => !f.organic);
  const cibRatio = filteredFeed.length ? Math.round((buzzerItems.length / filteredFeed.length) * 100) : 0;

  const nationalCount = filteredFeed.filter((f) => f.media_tier === 'Nasional').length;

  // Per-platform comparative analytics
  const platformSummary = ALL_PLATFORMS.map((pl) => {
    const items = bundle.social_feed.filter((f) => f.platform === pl);
    const org = items.filter((f) => f.organic);
    const eng = items.reduce((s, f) => s + f.engagement, 0);
    const wImpact = Math.round(items.reduce((s, f) => s + f.engagement * (f.tier_weight || 1), 0));
    const orgSent = org.length ? Math.round((org.reduce((s, f) => s + f.sentiment, 0) / org.length) * 100) : 0;
    const cibPct = items.length ? Math.round((items.filter((f) => !f.organic).length / items.length) * 100) : 0;
    return { platform: pl, count: items.length, eng, wImpact, orgSent, cibPct, active: state.selectedPlatforms.includes(pl) };
  });

  const ruleResult = classifyMalangText(state.ruleTestText, state.rules);

  return `
    <!-- 1. MULTI-SOURCE FILTER, WEIGHTED NATIONAL/REGIONAL/LOCAL SCORING & FEED -->
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Multi-Source Media &amp; Social Analyzer (Nasional 3× · Regional 2× · Lokal 1× + 5 Sosmed)</h2>
          <p class="panel-desc">Berita yang tayang di <strong>Media Nasional</strong> otomatis mendapat bobot pengaruh <strong>3.0×</strong> (Regional Jatim <strong>2.0×</strong>, Lokal Malang <strong>1.0×</strong>). Klik kartu berita untuk membaca ringkasan &amp; membuka tautan asli.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <select id="mediaTierSel" aria-label="Filter Level Media">
            <option value="ALL" ${state.selectedMediaTier === 'ALL' ? 'selected' : ''}>Semua Level (Nas/Reg/Lok/Sosmed)</option>
            <option value="Nasional" ${state.selectedMediaTier === 'Nasional' ? 'selected' : ''}>Media Nasional (Bobot 3.0×)</option>
            <option value="Regional Jatim" ${state.selectedMediaTier === 'Regional Jatim' ? 'selected' : ''}>Media Regional Jatim (Bobot 2.0×)</option>
            <option value="Lokal Malang" ${state.selectedMediaTier === 'Lokal Malang' ? 'selected' : ''}>Media Lokal Malang (Bobot 1.0×)</option>
            <option value="Sosmed" ${state.selectedMediaTier === 'Sosmed' ? 'selected' : ''}>Media Sosial (X/FB/Threads/IG/TikTok)</option>
          </select>
          <select id="topicFilterSel" aria-label="Filter Topik">
            <option value="ALL" ${state.selectedTopic === 'ALL' ? 'selected' : ''}>Semua Topik</option>
            ${allTopics.map((t) => `<option value="${t}" ${state.selectedTopic === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="hideBuzzerCheck" ${state.hideBuzzer ? 'checked' : ''} />
            <span>Anti-Buzzer (Organik Saja)</span>
          </label>
        </div>
      </div>

      <div class="party-grid" style="margin-bottom:14px;">
        <button type="button" class="party-toggle ${state.selectedPlatforms.length === ALL_PLATFORMS.length ? 'checked' : ''}" id="selectAllPlatBtn">
          Semua 7 Kanal (${bundle.social_feed.length})
        </button>
        ${ALL_PLATFORMS.map((pl) => {
          const cnt = bundle.social_feed.filter((f) => f.platform === pl).length;
          const on = state.selectedPlatforms.includes(pl);
          return `<button type="button" class="party-toggle ${on ? 'checked' : ''}" data-platfilter="${pl}">${pl} (${cnt})</button>`;
        }).join('')}
      </div>

      <div class="kpi-strip" style="margin-bottom:14px;">
        <div class="kpi-card">
          <div class="kpi-label">Weighted Impact Score</div>
          <div class="kpi-value text-amber" style="font-size:19px;">${FMT.format(totalWeightedImpact)}</div>
          <div class="kpi-foot">${nationalCount} berita Nasional (bobot 3.0×) aktif</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Engagement · Comment · Share</div>
          <div class="kpi-value" style="font-size:18px;">${FMT.format(totalEng)}</div>
          <div class="kpi-foot">💬 ${FMT.format(totalComments)} komen · 🔁 ${FMT.format(totalShares)} share</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sentimen Berbobot (Organik)</div>
          <div class="kpi-value ${orgWeightedSent < 0 ? 'text-crimson' : 'text-emerald'}" style="font-size:19px;">${weightedSent} → ${orgWeightedSent}</div>
          <div class="kpi-foot">Dihitung dgn bobot Nasional 3× / Reg 2×</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Kontaminasi Buzzer (CIB)</div>
          <div class="kpi-value ${cibRatio >= 20 ? 'text-crimson' : 'text-emerald'}" style="font-size:19px;">${cibRatio}%</div>
          <div class="kpi-foot">${buzzerItems.length} dari ${filteredFeed.length} item terindikasi CIB</div>
        </div>
      </div>

      <div class="grid-2">
        <div>
          <div class="kpi-label" style="margin-bottom:8px;">Aliran Berita &amp; Percakapan Terfilter (${filteredFeed.length} Item — Klik Kartu untuk Ringkasan &amp; Link Asli)</div>
          <div style="display:flex;flex-direction:column;gap:9px;max-height:540px;overflow-y:auto;padding-right:4px;">
            ${
              filteredFeed.length
                ? filteredFeed
                    .map((item) => {
                      const tierBadge =
                        item.media_tier === 'Nasional'
                          ? `<span class="badge badge-crimson mono">NASIONAL · ${item.tier_weight.toFixed(1)}×</span>`
                          : item.media_tier === 'Regional Jatim'
                          ? `<span class="badge badge-amber mono">REGIONAL · ${item.tier_weight.toFixed(1)}×</span>`
                          : item.media_tier === 'Lokal Malang'
                          ? `<span class="badge badge-emerald mono">LOKAL · ${item.tier_weight.toFixed(1)}×</span>`
                          : `<span class="badge badge-navy mono">${item.platform} · ${item.tier_weight.toFixed(1)}×</span>`;
                      return `<article class="feed-card" data-open-news="${item.id}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                          <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                            ${tierBadge}
                            <strong style="font-size:12.5px;">${item.source}</strong>
                            <span style="font-size:11px;color:var(--ink-muted);">${item.date}</span>
                          </div>
                          <div style="display:flex;gap:4px;align-items:center;">
                            <span class="badge ${item.organic ? 'badge-emerald' : 'badge-crimson'}">${item.organic ? 'Organik' : 'CIB/Buzzer'}</span>
                            <span class="badge ${item.sentiment < 0 ? 'badge-crimson' : 'badge-emerald'} mono">${item.sentiment > 0 ? '+' : ''}${item.sentiment}</span>
                          </div>
                        </div>
                        <div style="font-weight:700;font-size:13px;color:var(--civic-navy);margin-bottom:3px;">${item.title}</div>
                        <p style="margin:0 0 7px;font-size:12px;color:var(--ink-secondary);">${item.text}</p>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--ink-muted);">
                          <div class="mono" style="display:flex;gap:10px;flex-wrap:wrap;">
                            <span>👍 ${FMT.format(item.likes || 0)}</span>
                            <span>💬 ${FMT.format(item.comments || 0)}</span>
                            <span>🔁 ${FMT.format(item.shares || 0)}</span>
                            <strong style="color:var(--ink);">Total: ${FMT.format(item.engagement)}</strong>
                            <span class="text-amber">Impact: ${FMT.format(Math.round(item.engagement * (item.tier_weight || 1)))}</span>
                          </div>
                          <div style="display:flex;gap:6px;align-items:center;">
                            <span style="color:var(--civic-navy);font-weight:600;">Ringkasan →</span>
                            <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="social-link-btn" onclick="event.stopPropagation();">Link ↗</a>
                          </div>
                        </div>
                      </article>`;
                    })
                    .join('')
                : `<div class="callout">Tidak ada percakapan untuk kombinasi filter ini.</div>`
            }
          </div>
        </div>

        <div>
          <div class="kpi-label" style="margin-bottom:8px;">Top 10 Media &amp; Ekosistem Informasi Berpengaruh (Follower, Engagement &amp; Bobot)</div>
          <div class="table-wrap" style="margin-bottom:14px;">
            <table>
              <thead><tr><th>#</th><th>Media / Ekosistem</th><th>Tier &amp; Bobot</th><th>Follower</th><th>Avg Eng.</th><th>Link</th></tr></thead>
              <tbody>
                ${bundle.top_10_media
                  .map((m) => {
                    const bCls = m.weight >= 2.5 ? 'badge-crimson' : m.weight >= 2.0 ? 'badge-amber' : 'badge-navy';
                    return `<tr>
                      <td class="mono"><strong>#${m.rank}</strong></td>
                      <td><strong>${m.name}</strong><div style="font-size:10.5px;color:var(--ink-muted);">${m.focus}</div></td>
                      <td><span class="badge ${bCls} mono">${m.tier} (${m.weight.toFixed(1)}×)</span></td>
                      <td style="font-size:11.5px;">${m.followers}</td>
                      <td class="mono"><strong>${FMT.format(m.avg_engagement)}</strong></td>
                      <td><a href="${m.url}" target="_blank" rel="noopener noreferrer" class="social-link-btn">Buka ↗</a></td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="kpi-label" style="margin-bottom:6px;">Komparasi Cepat 7 Kanal (Klik Baris untuk Fokus 1 Kanal)</div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Kanal</th><th>Item</th><th>Sent. Organik</th><th>Weighted Impact</th><th>CIB</th></tr></thead>
              <tbody>
                ${platformSummary
                  .map(
                    (p) => `<tr data-focusplat="${p.platform}" style="cursor:pointer;${p.active ? '' : 'opacity:0.45;'}">
                    <td><strong>${p.platform}</strong></td>
                    <td class="mono">${p.count}</td>
                    <td class="mono ${p.orgSent < 0 ? 'text-crimson' : 'text-emerald'}"><strong>${p.orgSent}</strong></td>
                    <td class="mono">${FMT.format(p.wImpact)}</td>
                    <td class="mono">${p.cibPct}%</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. SPIDER WEB SNA (DUAL MODE + FILTER TOPIK + FILTER CHANNEL) -->
    <div class="grid-2" style="margin-bottom:18px;">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Spider Web SNA — ${state.snaViewMode === 'actors' ? 'Korelasi Antar Tokoh Politik & Afiliasi' : 'Jejaring Ekosistem Media, Warga & Isu'}</h2>
            <p class="panel-desc">Filter jejaring berdasarkan <strong>Mode (Ekosistem vs Korelasi Tokoh)</strong>, <strong>Topik</strong>, dan <strong>Channel</strong>. Klik node untuk melihat label relasi antar aktor!</p>
          </div>
          <div class="segmented" role="group" aria-label="Mode Spider Web SNA">
            <button type="button" class="${state.snaViewMode === 'ecosystem' ? 'active' : ''}" data-snaview="ecosystem">Ekosistem Media &amp; Isu</button>
            <button type="button" class="${state.snaViewMode === 'actors' ? 'active' : ''}" data-snaview="actors">Korelasi Tokoh &amp; Afiliasi</button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;align-items:center;">
          <select id="snaTopicSel" aria-label="Filter Topik SNA">
            <option value="ALL" ${state.snaTopicFilter === 'ALL' ? 'selected' : ''}>Topik SNA: Semua Topik</option>
            ${allTopics.map((t) => `<option value="${t}" ${state.snaTopicFilter === t ? 'selected' : ''}>Topik: ${t}</option>`).join('')}
          </select>
          <select id="snaChannelSel" aria-label="Filter Channel SNA">
            <option value="ALL" ${state.snaChannelFilter === 'ALL' ? 'selected' : ''}>Channel SNA: Semua Kanal</option>
            ${ALL_PLATFORMS.map((pl) => `<option value="${pl}" ${state.snaChannelFilter === pl ? 'selected' : ''}>Channel: ${pl}</option>`).join('')}
          </select>
          <button type="button" class="btn" id="resetSnaFilterBtn">Reset Filter SNA</button>
        </div>

        <div class="sna-canvas-wrap">
          <canvas id="snaCanvas" aria-label="Graf Spider Web Social Network Analysis Kota Malang"></canvas>
        </div>
        <div class="legend-bar">
          <div class="legend-swatches">
            <span class="swatch"><i style="background:#D97706;"></i>Pro-Petahana</span>
            <span class="swatch"><i style="background:#DC2626;"></i>Oposisi-Kritis</span>
            <span class="swatch"><i style="background:#0F766E;"></i>Jembatan Politik</span>
            <span class="swatch"><i style="background:#1D4ED8;"></i>Media Lokal</span>
            <span class="swatch"><i style="background:#38bdf8;"></i>Warga / Komunitas</span>
          </div>
          <span class="mono">Top Bridges: ${activeGraph.top_bridges.slice(0, 2).join(', ')}</span>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Inspektor Node &amp; Afiliasi Terpilih</h2>
            <p class="panel-desc">Klik salah satu lingkaran di Spider Web untuk membedah sentralitas dan garis afiliasinya.</p>
          </div>
          ${selNode ? `<span class="badge ${selNode.is_coordinated_amplifier ? 'badge-crimson' : 'badge-emerald'}">${selNode.is_coordinated_amplifier ? 'Terindikasi CIB' : selNode.cluster}</span>` : ''}
        </div>

        ${
          selNode
            ? `<div style="margin-bottom:14px;">
                <h3 style="margin:0 0 4px;font-size:16px;color:var(--civic-navy);">${selNode.label}</h3>
                <div class="panel-desc" style="margin-bottom:10px;">${selNode.party ? `Partai: <strong>${selNode.party}</strong> · ${selNode.role || ''}` : `Tipe: <strong>${selNode.type}</strong> · Klaster: <strong>${selNode.cluster}</strong>`}</div>
                <div class="grid-3" style="margin-bottom:12px;">
                  <div class="kpi-card">
                    <div class="kpi-label">Betweenness</div>
                    <div class="kpi-value" style="font-size:17px;">${selNode.betweenness}</div>
                    <div class="kpi-foot">Daya jembatan</div>
                  </div>
                  <div class="kpi-card">
                    <div class="kpi-label">PageRank</div>
                    <div class="kpi-value" style="font-size:17px;">${selNode.pagerank}</div>
                    <div class="kpi-foot">Otoritas jaringan</div>
                  </div>
                  <div class="kpi-card">
                    <div class="kpi-label">Sentimen / CIB</div>
                    <div class="kpi-value ${selNode.sentiment < 0 ? 'text-crimson' : 'text-emerald'}" style="font-size:17px;">${selNode.sentiment}</div>
                    <div class="kpi-foot">Skor CIB: ${selNode.cib_score}</div>
                  </div>
                </div>
                <div class="kpi-label" style="margin-bottom:6px;">Relasi &amp; Afiliasi Terhubung (${nodeEdges.length} Koneksi)</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${nodeEdges
                    .map((e) => {
                      const otherId = e.source === selNode.id ? e.target : e.source;
                      const other = activeGraph.nodes.find((x) => x.id === otherId);
                      return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 9px;border:1px solid var(--border);border-radius:6px;font-size:12px;">
                        <strong>${other ? other.label : otherId}</strong>
                        <span class="badge badge-navy">${e.rel} (w=${e.weight})</span>
                      </div>`;
                    })
                    .join('')}
                </div>
              </div>`
            : `<div class="callout">Klik salah satu node di kanvas Spider Web untuk melihat detail koneksi &amp; afiliasinya.</div>`
        }
      </div>
    </div>

    <!-- 3. PANDUAN INTERAKTIF CARA PENGGUNAAN RULES ENGINE & LIVE TEXT CLASSIFIER -->
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Panduan &amp; Sandbox Rules Engine + Live Text Classifier</h2>
          <p class="panel-desc">Dirancang khusus untuk timses &amp; konsultan politik: mengotomatisasi pemantauan isu dan menguji draf narasi sebelum dipublikasikan.</p>
        </div>
        <span class="badge badge-emerald">Interaktif · Tanpa Coding</span>
      </div>

      <div class="guide-steps">
        <div class="guide-step-box">
          <strong style="color:var(--civic-navy);">Langkah 1 · Atur Kamus Aturan (Rules Engine)</strong>
          <p style="margin:4px 0 0;color:var(--ink-secondary);"><em>Rules Engine</em> adalah daftar topik &amp; kata kunci radar timses. Klik pill topik di bawah untuk <strong>menyalakan / mematikan</strong> pemantauan topik tertentu, atau tambahkan kata kunci kampanye Anda sendiri (mis. nama kandidat/tagline).</p>
        </div>
        <div class="guide-step-box">
          <strong style="color:var(--civic-navy);">Langkah 2 · Uji Teks di Live Text Sandbox</strong>
          <p style="margin:4px 0 0;color:var(--ink-secondary);">Tempel (<em>paste</em>) berita yang baru viral, komentar warga, atau <strong>draf caption/rilis pers</strong> Anda ke kotak uji di kanan. Anda juga bisa klik salah satu dari 4 tombol skenario cepat untuk melihat cara kerjanya langsung.</p>
        </div>
        <div class="guide-step-box">
          <strong style="color:var(--civic-navy);">Langkah 3 · Baca Alarm Krisis &amp; Risiko Buzzer</strong>
          <p style="margin:4px 0 0;color:var(--ink-secondary);">Mesin otomatis mengeluarkan: (1) <strong>Topik Terpicu</strong>, (2) <strong>Skor Sentimen (-1 s.d. +1)</strong>, dan (3) <strong>Skor CIB/Buzzer</strong> (jika terlalu banyak tagar &amp; tanda seru, draf Anda berisiko dianggap konten buzzer oleh pemilih urban!).</p>
        </div>
      </div>

      <div class="grid-equal">
        <div>
          <div class="kpi-label" style="margin-bottom:6px;">A. Daftar Rules Aktif (Klik untuk ON / OFF)</div>
          <div class="party-grid" style="margin-bottom:12px;">
            ${state.rules
              .map(
                (r) => `<button type="button" class="party-toggle ${r.active ? 'checked' : ''}" data-rule="${r.id}">
                ${r.active ? '✓' : '○'} ${r.topic} <span class="mono" style="opacity:0.8;">(${r.keywords.length} kw)</span>
              </button>`
              )
              .join('')}
          </div>

          <div style="padding:10px 12px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
            <div class="kpi-label" style="margin-bottom:6px;">Tambah Rule Monitoring Baru (Contoh: Nama Kandidat / Tagline Anda)</div>
            <div style="display:grid;grid-template-columns:1fr 1.3fr auto;gap:6px;">
              <input type="text" id="newRuleTopic" placeholder="Nama Topik (mis. Kandidat X)" value="${state.newRuleTopic || ''}" />
              <input type="text" id="newRuleKeywords" placeholder="Kata kunci pisah koma (mis. budi, malang maju)" value="${state.newRuleKeywords || ''}" />
              <button type="button" class="btn btn-primary" id="addCustomRuleBtn">+ Tambah</button>
            </div>
          </div>
        </div>

        <div>
          <div class="kpi-label" style="margin-bottom:6px;">B. Live Text Tester — Klik Skenario Cepat atau Ketik/Tempel Sendiri</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            ${RULE_PRESETS.map((p) => `<button type="button" class="btn" style="padding:4px 9px;font-size:11px;" data-rule-preset="${p.id}">${p.label}</button>`).join('')}
          </div>
          <textarea id="ruleTestInput" rows="3" style="width:100%;margin-bottom:8px;" placeholder="Tempel draf rilis media, caption TikTok, atau cuitan netizen di sini...">${state.ruleTestText}</textarea>
          <div id="ruleTestResult" class="callout ${ruleResult.sentiment < 0 ? 'warn' : 'good'}">
            <strong>Topik Terdeteksi:</strong> ${ruleResult.primaryTopic} ·
            <strong>Sentimen:</strong> <span class="mono">${ruleResult.sentiment}</span> ·
            <strong>Indikasi Gaya Buzzer (CIB):</strong> <span class="mono">${ruleResult.cib} ${ruleResult.cib >= 0.55 ? '(⚠ Terlalu banyak tagar/seruan — rawan dicap buzzer!)' : '(✓ Natural/Organik)'}</span><br />
            <span style="font-size:11.5px;">Kata kunci pemicu: ${ruleResult.matched.map((m) => `${m.topic} [${m.hits.join(', ')}]`).join(' · ') || 'Tidak ada rule aktif yang cocok'}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderNewsModal(bundle, state) {
  if (!state.activeNewsId) return '';
  const item = bundle.social_feed.find((f) => f.id === state.activeNewsId);
  if (!item) return '';
  return `
    <div class="news-modal-backdrop" id="newsModalBackdrop" role="dialog" aria-modal="true" aria-label="Ringkasan Berita">
      <div class="news-modal">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">
          <div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
              <span class="badge ${item.media_tier === 'Nasional' ? 'badge-crimson' : item.media_tier === 'Regional Jatim' ? 'badge-amber' : 'badge-navy'} mono">${item.media_tier} · Bobot ${item.tier_weight.toFixed(1)}×</span>
              <span class="badge badge-navy">${item.platform}</span>
              <span class="badge ${item.sentiment < 0 ? 'badge-crimson' : 'badge-emerald'} mono">Sentimen ${item.sentiment}</span>
            </div>
            <h3 style="margin:0;font-family:var(--font-serif);font-size:18px;color:var(--civic-navy);">${item.title}</h3>
            <div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">Sumber: <strong>${item.source}</strong> · Tanggal: ${item.date} · Topik: ${item.topic}</div>
          </div>
          <button type="button" class="btn" id="closeNewsModalBtn">✕ Tutup</button>
        </div>

        <div class="callout" style="margin-bottom:12px;">
          <strong>Ringkasan Eksekutif (Intelligence Brief):</strong><br />
          ${item.summary}
        </div>

        <div class="grid-3" style="margin-bottom:12px;">
          <div class="kpi-card">
            <div class="kpi-label">Likes / Views</div>
            <div class="kpi-value" style="font-size:16px;">${FMT.format(item.likes || 0)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Comments &amp; Shares</div>
            <div class="kpi-value" style="font-size:16px;">${FMT.format(item.comments || 0)} / ${FMT.format(item.shares || 0)}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Weighted Impact</div>
            <div class="kpi-value text-amber" style="font-size:16px;">${FMT.format(Math.round(item.engagement * (item.tier_weight || 1)))}</div>
          </div>
        </div>

        ${
          item.actors && item.actors.length
            ? `<div style="margin-bottom:14px;font-size:12px;">
                <strong>Tokoh Terkait:</strong> ${item.actors.map((a) => `<span class="badge badge-navy" style="margin-right:4px;">${a}</span>`).join('')}
              </div>`
            : ''
        }

        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" id="closeNewsModalBtn2">Tutup</button>
          <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="text-decoration:none;">Buka Link Berita / Sumber Asli ↗</a>
        </div>
      </div>
    </div>
  `;
}
