/**
 * Tab 5: Profil KOL & Elit Lokal Kota Malang (Avatar/Foto, Logo Partai SVG,
 * Link Sosmed Aktif, Berita Terakhir & Positioning 2025-2026, Potensi Kandidat,
 * Afiliasi, Kekuatan, Kelemahan & Proyeksi 5 Tahun 2026-2031)
 * + Tab 6: Debate Warbook Berbasis 6 Tema Resmi Debat KPU Kota Malang.
 */

import { renderAvatar, renderPartyLogo } from './charts.js';

export function renderKOLTab(bundle, state) {
  const categories = ['ALL', ...new Set(bundle.kols.map((k) => k.category))];
  const search = (state.kolSearch || '').trim().toLowerCase();

  const filtered = bundle.kols.filter((k) => {
    const catOk = state.kolFilter === 'ALL' || k.category === state.kolFilter;
    const potOk =
      state.kolPotentialFilter === 'ALL' ||
      (state.kolPotentialFilter === 'kandidat' && !k.candidate_potential.level.includes('Non-Kandidat')) ||
      (state.kolPotentialFilter === 'kingmaker' && (k.candidate_potential.level.includes('Kingmaker') || k.candidate_potential.level.includes('Non-Kandidat')));
    const qOk =
      !search ||
      k.name.toLowerCase().includes(search) ||
      k.party.toLowerCase().includes(search) ||
      k.base_district.toLowerCase().includes(search) ||
      k.position.toLowerCase().includes(search);
    return catOk && potOk && qOk;
  });

  return `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Profiling KOL, Tokoh Politik &amp; Elit Lokal Kota Malang (${bundle.kols.length} Profil Terverifikasi 2025–2026)</h2>
          <p class="panel-desc">Dilengkapi avatar/foto publik, logo resmi partai KPU, tautan sosmed/portal, berita terakhir &amp; positioning, skor potensi kandidat, kekuatan, kelemahan, serta proyeksi 5 tahun (2026–2031).</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <input type="text" id="kolSearchInput" placeholder="Cari tokoh / partai / dapil..." value="${state.kolSearch || ''}" style="min-width:190px;" />
          <select id="kolPotentialSel" aria-label="Filter Potensi Kandidat">
            <option value="ALL" ${state.kolPotentialFilter === 'ALL' ? 'selected' : ''}>Semua Peran (Kandidat &amp; Kingmaker)</option>
            <option value="kandidat" ${state.kolPotentialFilter === 'kandidat' ? 'selected' : ''}>Potensial Maju Kandidat</option>
            <option value="kingmaker" ${state.kolPotentialFilter === 'kingmaker' ? 'selected' : ''}>Kingmaker / Amplifier / Ormas</option>
          </select>
        </div>
      </div>

      <div class="party-grid" style="margin-bottom:14px;">
        ${categories
          .map(
            (c) => `<button type="button" class="party-toggle ${state.kolFilter === c ? 'checked' : ''}" data-kolfilter="${c}">${c === 'ALL' ? `Semua Kategori (${bundle.kols.length})` : c}</button>`
          )
          .join('')}
      </div>

      <div class="grid-equal">
        ${
          filtered.length
            ? filtered
                .map((k) => {
                  const stClass = k.stance.includes('Petahana')
                    ? 'badge-amber'
                    : k.stance.includes('Oposisi') || k.stance.includes('Kritis')
                    ? 'badge-crimson'
                    : 'badge-emerald';
                  const potCls = k.candidate_potential.score >= 82 ? 'badge-emerald' : k.candidate_potential.score >= 70 ? 'badge-amber' : 'badge-navy';
                  const socials = k.socials || {};
                  const socialLinks = [
                    socials.instagram ? `<a href="${socials.instagram}" target="_blank" rel="noopener noreferrer" class="social-link-btn">IG ↗</a>` : '',
                    socials.x ? `<a href="${socials.x}" target="_blank" rel="noopener noreferrer" class="social-link-btn">X ↗</a>` : '',
                    socials.tiktok ? `<a href="${socials.tiktok}" target="_blank" rel="noopener noreferrer" class="social-link-btn">TikTok ↗</a>` : '',
                    socials.web ? `<a href="${socials.web}" target="_blank" rel="noopener noreferrer" class="social-link-btn">Portal/Partai ↗</a>` : '',
                  ]
                    .filter(Boolean)
                    .join('');

                  return `<article class="kpi-card" style="display:flex;flex-direction:column;gap:10px;">
                    <div style="display:flex;gap:12px;align-items:flex-start;">
                      ${renderAvatar(k)}
                      <div style="flex:1;min-width:0;">
                        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                          <div>
                            <div class="kpi-label">${k.category}</div>
                            <h3 style="margin:2px 0 3px;font-size:15.5px;color:var(--civic-navy);">${k.name}</h3>
                          </div>
                          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                            ${renderPartyLogo(k.party_code, 30)}
                            <span class="badge ${stClass} mono">Pengaruh ${k.influence_score}/100</span>
                          </div>
                        </div>
                        <div style="font-size:12px;color:var(--ink-secondary);">
                          <strong>${k.position}</strong> · ${k.base_district} · <span class="mono">${k.votes_2024}</span>
                        </div>
                        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
                          ${socialLinks}
                          <span class="badge ${potCls}">${k.candidate_potential.level} (${k.candidate_potential.score}/100)</span>
                        </div>
                      </div>
                    </div>

                    <div style="padding:8px 10px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:7px;font-size:12px;">
                      <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;margin-bottom:3px;">
                        <strong style="color:var(--civic-navy);">📰 Berita &amp; Positioning Terakhir (${k.latest_news.date})</strong>
                        <a href="${k.latest_news.url}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:700;color:var(--civic-navy);text-decoration:none;">${k.latest_news.source} ↗</a>
                      </div>
                      <div style="font-weight:600;margin-bottom:3px;">${k.latest_news.title}</div>
                      <div style="color:var(--ink-secondary);"><strong>Positioning:</strong> ${k.latest_news.positioning}</div>
                    </div>

                    <div style="font-size:12px;">
                      <strong>Afiliasi &amp; Jejaring:</strong> ${k.affiliation}<br />
                      <strong>Target/Potensi:</strong> ${k.candidate_potential.target_office} — <span style="color:var(--ink-secondary);">${k.candidate_potential.rationale}</span>
                    </div>

                    <div class="grid-equal" style="gap:8px;font-size:11.5px;">
                      <div style="padding:8px 10px;border-radius:6px;background:var(--civic-emerald-soft);border:1px solid var(--badge-emerald-border);">
                        <strong class="text-emerald">✓ Kekuatan Utama</strong>
                        <ul style="margin:4px 0 0 14px;padding:0;">
                          ${k.strengths.map((s) => `<li style="margin-bottom:2px;">${s}</li>`).join('')}
                        </ul>
                      </div>
                      <div style="padding:8px 10px;border-radius:6px;background:var(--signal-crimson-soft);border:1px solid var(--badge-crimson-border);">
                        <strong class="text-crimson">⚠ Kelemahan / Celah</strong>
                        <ul style="margin:4px 0 0 14px;padding:0;">
                          ${k.weaknesses.map((w) => `<li style="margin-bottom:2px;">${w}</li>`).join('')}
                        </ul>
                      </div>
                    </div>

                    <div class="callout" style="margin-top:auto;font-size:12px;">
                      <strong>🔭 Proyeksi 5 Tahun Mendatang (2026–2031):</strong> ${k.projection_5y}
                    </div>
                  </article>`;
                })
                .join('')
            : `<div class="callout">Tidak ada profil KOL yang cocok dengan kata kunci/filter saat ini.</div>`
        }
      </div>
    </div>
  `;
}

export function renderDebateTab(bundle, state) {
  const dist = bundle.districts.find((d) => d.id === state.debateDistrict) || bundle.districts[4];
  const isChallenger = state.debateRole === 'challenger';
  const activeTopic = bundle.debate_topics.find((t) => t.id === state.debateTopicId) || bundle.debate_topics[0];

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Debate &amp; Micro-Targeting Warbook (6 Tema Resmi Debat Publik KPU Kota Malang)</h2>
          <p class="panel-desc">Berbasis <em>Signaling Game</em> &amp; 6 tema resmi 3 kali debat Pilwali Kota Malang (RPJMD) yang diperbarui dengan data riil 2025–2026.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <select id="debateDistSelect" aria-label="Target Wilayah">
            ${bundle.districts.map((d) => `<option value="${d.id}" ${d.id === state.debateDistrict ? 'selected' : ''}>Target Wilayah: ${d.name} (${d.dapil})</option>`).join('')}
          </select>
          <select id="debateRoleSelect" aria-label="Posisi Panggung">
            <option value="challenger" ${isChallenger ? 'selected' : ''}>Posisi: Penantang / Caleg Oposisi</option>
            <option value="incumbent" ${!isChallenger ? 'selected' : ''}>Posisi: Petahana / Koalisi Pendukung</option>
          </select>
        </div>
      </div>

      <div class="kpi-label" style="margin-bottom:6px;">Pilih Tema Debat Resmi KPU (Klik untuk Buka Pertanyaan Panelis, Data &amp; Skrip 60 Detik)</div>
      <div class="party-grid" style="margin-bottom:16px;">
        ${bundle.debate_topics
          .map(
            (t) => `<button type="button" class="party-toggle ${t.id === activeTopic.id ? 'checked' : ''}" data-debtopic="${t.id}">
            ${t.stage}
          </button>`
          )
          .join('')}
      </div>

      <div class="grid-equal">
        <div>
          <div class="kpi-card" style="margin-bottom:12px;">
            <span class="badge badge-navy" style="margin-bottom:6px;">${activeTopic.stage}</span>
            <h3 style="margin:0 0 8px;font-size:16px;color:var(--civic-navy);">${activeTopic.title}</h3>
            <div class="callout" style="margin-bottom:12px;">
              <strong>🎤 Simulasi Pertanyaan Tajam Panelis:</strong><br />
              “${activeTopic.panelist_question}”
            </div>
            <div class="kpi-label" style="margin-bottom:6px;">Data Verifikatif Wajib Kutip di Panggung</div>
            <ul style="margin:0 0 0 16px;padding:0;font-size:12.5px;">
              ${activeTopic.mandatory_data.map((d) => `<li style="margin-bottom:4px;">${d}</li>`).join('')}
            </ul>
          </div>

          <div class="callout warn">
            <strong>⛔ Jebakan Backfire (WAJIB HINDARI!):</strong><br />
            ${activeTopic.backfire_trap}
          </div>
        </div>

        <div>
          <div class="kpi-card" style="margin-bottom:12px;border-left:4px solid ${isChallenger ? 'var(--signal-crimson)' : 'var(--civic-emerald)'};">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:14px;color:var(--civic-navy);">Skrip 60 Detik — ${isChallenger ? 'Sudut Penantang / Oposisi Data' : 'Sudut Petahana / Counter-Attack'}</strong>
              <span class="badge ${isChallenger ? 'badge-crimson' : 'badge-emerald'}">Siap Panggung</span>
            </div>
            <p style="margin:0;font-size:13px;line-height:1.6;">“${isChallenger ? activeTopic.challenger_script : activeTopic.incumbent_script}”</p>
          </div>

          <div class="kpi-card" style="margin-bottom:12px;opacity:0.92;">
            <div class="kpi-label" style="margin-bottom:4px;">Antisipasi Jawaban Lawan (${isChallenger ? 'Prediksi Pembelaan Petahana' : 'Prediksi Serangan Penantang'})</div>
            <p style="margin:0;font-size:12px;color:var(--ink-secondary);">“${isChallenger ? activeTopic.incumbent_script : activeTopic.challenger_script}”</p>
          </div>

          <div class="kpi-card">
            <div class="kpi-label" style="margin-bottom:8px;">Micro-Targeting 4 Aliran Sosiologis — Kec. ${dist.name} (${dist.dapil})</div>
            <div style="font-size:12px;display:flex;flex-direction:column;gap:7px;">
              <div><strong>Urban &amp; Gen Z (${dist.aliran.urban_pragmatis}%):</strong> Bawa data rasio belanja modal 8,54% vs 298 titik banjir &amp; TPT 5,69% (vs Jatim 3,42%) + tawarkan BRT kampus &amp; transparansi e-budgeting.</div>
              <div><strong>Nahdliyin &amp; Akar Rumput (${dist.aliran.nahdliyin}%):</strong> Kepastian verifikasi dana Rp 50 jt/RT tanpa birokrasi berbelit, voucher seragam gratis tepat waktu H-30, dan stabilisasi beras/MinyaKita di pasar rakyat.</div>
              <div><strong>Nasionalis &amp; Pekerja (${dist.aliran.nasionalis}%):</strong> Revitalisasi Pasar Besar tanpa menggusur 4.250 pedagang, kawal UMK 2027 Rp 4,008 juta, dan lindungi UMKM lokal.</div>
              <div><strong>Santri Modernis &amp; Menengah (${dist.aliran.santri_modernis}%):</strong> Tata kelola birokrasi bersih, screening perlindungan anak 2×/tahun, layanan pendidikan/kesehatan unggul, dan ekosistem ekraf terukur.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
