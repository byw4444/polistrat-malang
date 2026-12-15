/**
 * Tab 3: Audit Petahana, Visi-Misi WALI, LKPJ Pemda vs Jatim/Nasional,
 * Anatomi Perda APBD 2026 (Pendapatan Pajak + Belanja Fungsi),
 * Kinerja Infrastruktur & Ekonomi Makro, Harga Komoditas vs Jatim/HET Nasional,
 * serta Sebaran 16 Pasar Rakyat (Kelas I/II/III & Penduduk Terlayani).
 */

import { renderDonutChart, renderInflationComparisonChart } from './charts.js';

const FMT = new Intl.NumberFormat('id-ID');

function barMini(label, pct, color = 'var(--civic-navy)', extra = '') {
  return `<div style="margin-bottom:8px;">
    <div class="slider-meta" style="margin-bottom:3px;">
      <span>${label} ${extra ? `<span style="color:var(--ink-muted);font-weight:400;">${extra}</span>` : ''}</span>
      <strong class="mono">${pct}%</strong>
    </div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${color};"></div></div>
  </div>`;
}

export function renderAuditTab(bundle, state) {
  const vl = bundle.incumbent_vision_lkpj;
  const apbd = bundle.apbd_economy;
  const avgScore = Math.round(
    bundle.incumbent_promises.reduce((s, p) => s + p.delivery_score, 0) / bundle.incumbent_promises.length
  );

  // Market filters
  const filteredMarkets = bundle.traditional_markets.filter((m) => {
    const classOk =
      state.marketClassFilter === 'ALL' ||
      (state.marketClassFilter === 'I' && m.market_class.startsWith('Kelas I ')) ||
      (state.marketClassFilter === 'II' && m.market_class.startsWith('Kelas II ')) ||
      (state.marketClassFilter === 'III' && m.market_class.startsWith('Kelas III '));
    const kecOk = state.marketKecFilter === 'ALL' || m.kecamatan === state.marketKecFilter;
    return classOk && kecOk;
  });
  const totalTraders = filteredMarkets.reduce((s, m) => s + m.traders, 0);
  const totalServed = filteredMarkets.reduce((s, m) => s + m.served_pop, 0);

  return `
    <!-- 1. VISI MISI PETAHANA & LKPJ VS JATIM/NASIONAL -->
    <div class="grid-equal" style="margin-bottom:18px;">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Visi-Misi Pasangan Petahana &amp; Capaian Terkini</h2>
            <p class="panel-desc"><strong>${vl.pair}</strong> · ${vl.period}</p>
          </div>
          <span class="badge badge-navy mono">RPJMD 2025–2029</span>
        </div>

        <div class="callout" style="margin-bottom:12px;">
          <div class="kpi-label" style="margin-bottom:2px;">Visi Resmi Pemerintahan</div>
          <strong style="font-size:15px;color:var(--civic-navy);">“${vl.vision}”</strong>
        </div>

        <div class="kpi-label" style="margin-bottom:6px;">Capaian 4 Misi Resmi RPJMD (Estimasi s.d. Des 2026)</div>
        ${vl.missions
          .map((m) => {
            const col = m.progress_pct >= 68 ? 'var(--civic-emerald)' : m.progress_pct >= 50 ? 'var(--civic-amber)' : 'var(--signal-crimson)';
            return `<div style="margin-bottom:10px;padding:8px 10px;background:var(--surface-subtle);border-radius:6px;border:1px solid var(--border);">
              ${barMini(`Misi ${m.no}: ${m.text}`, m.progress_pct, col)}
              <div style="font-size:11.5px;color:var(--ink-secondary);">${m.note}</div>
            </div>`;
          })
          .join('')}

        <div class="kpi-label" style="margin:12px 0 6px;">Ringkasan 5 Program Unggulan Utama</div>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${vl.five_flagships
            .map((f) => {
              const bClass = f.score >= 70 ? 'badge-emerald' : f.score >= 50 ? 'badge-amber' : 'badge-crimson';
              return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--border);border-radius:6px;font-size:12px;">
                <div><strong>${f.name}</strong><div style="font-size:11px;color:var(--ink-muted);">${f.status}</div></div>
                <span class="badge ${bClass} mono">${f.score}%</span>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">LKPJ Pemda ke DPRD vs Pembanding Provinsi Jatim &amp; Nasional</h2>
            <p class="panel-desc">Disarikan dari LKPJ TA 2025, LHP BPK RI Jatim (Mei 2026), Refleksi DPRD (Des 2026) &amp; BPS Jatim/Nasional.</p>
          </div>
          <span class="badge badge-emerald">LKPD 2025: WTP</span>
        </div>

        ${vl.lkpj_reports
          .map(
            (r) => `<div class="callout" style="margin-bottom:10px;">
            <strong>📄 ${r.doc}</strong><br />
            <span style="font-size:12px;">${r.highlight}</span>
          </div>`
          )
          .join('')}

        <div class="table-wrap" style="margin-top:10px;">
          <table>
            <thead>
              <tr><th>Indikator Kinerja</th><th>Kota Malang</th><th>Prov. Jatim</th><th>Nasional</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${vl.provincial_national_comparison
                .map((c) => {
                  const bad = c.verdict.includes('Kritis') || c.verdict.includes('Rentan');
                  const bCls = bad ? 'badge-crimson' : c.verdict.includes('Unggul') ? 'badge-emerald' : 'badge-navy';
                  return `<tr>
                    <td><strong>${c.indicator}</strong><div style="font-size:11px;color:var(--ink-muted);">${c.note}</div></td>
                    <td class="mono"><strong>${c.malang}</strong></td>
                    <td class="mono">${c.jatim}</td>
                    <td class="mono">${c.national}</td>
                    <td><span class="badge ${bCls}">${c.verdict}</span></td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- 2. AUDIT 7 JANJI POLITIK -->
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Matriks Audit 7 Janji Politik Kampanye vs Realisasi Lapangan (2025–2026)</h2>
          <p class="panel-desc">Verifikasi silang janji kampanye WALI terhadap data resmi Perda RPJMD, APBD 2026, BPS, BPBD &amp; pengawasan DPRD.</p>
        </div>
        <span class="badge badge-amber mono">Rata-rata Delivery Index: ${avgScore}/100</span>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th style="width:22%;">Janji Kampanye &amp; Sumber</th>
              <th style="width:32%;">Capaian Riil &amp; Bukti Data (2025–2026)</th>
              <th style="width:14%;">Skor &amp; Status</th>
              <th style="width:32%;">Sudut Serang / Defensif Debat</th>
            </tr>
          </thead>
          <tbody>
            ${bundle.incumbent_promises
              .map((p) => {
                const badgeClass = p.delivery_score >= 70 ? 'badge-emerald' : p.delivery_score >= 45 ? 'badge-amber' : 'badge-crimson';
                const barColor = p.delivery_score >= 70 ? 'var(--civic-emerald)' : p.delivery_score >= 45 ? 'var(--civic-amber)' : 'var(--signal-crimson)';
                return `<tr>
                  <td>
                    <div class="kpi-label">${p.category}</div>
                    <strong>${p.promise}</strong>
                    <div class="panel-desc">${p.campaign_source}</div>
                  </td>
                  <td>
                    <div>${p.real_data}</div>
                    <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:4px;">
                      ${p.evidence_sources.map((s) => `<span class="badge badge-navy">${s}</span>`).join('')}
                    </div>
                  </td>
                  <td>
                    <div class="mono" style="font-weight:700;margin-bottom:4px;">${p.delivery_score}%</div>
                    <div class="bar-track" style="margin-bottom:6px;"><div class="bar-fill" style="width:${p.delivery_score}%;background:${barColor};"></div></div>
                    <span class="badge ${badgeClass}">${p.status}</span>
                  </td>
                  <td style="font-size:12.5px;">
                    <div style="margin-bottom:6px;"><strong class="text-crimson">Penantang:</strong> ${p.debate_angle}</div>
                    <div><strong class="text-emerald">Petahana:</strong> ${p.defend_angle}</div>
                  </td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 3. ANATOMI PERDA APBD 2026 (PENDAPATAN, PAJAK DAERAH & BELANJA FUNGSI) -->
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Anatomi Perda APBD Kota Malang 2026 — Pendapatan, Kantong Pajak &amp; Breakdown Belanja</h2>
          <p class="panel-desc">${apbd.legal_basis}</p>
        </div>
        <span class="badge badge-crimson mono">Belanja Pegawai 43–49% vs Modal 8,54%</span>
      </div>

      <div class="grid-equal" style="margin-bottom:16px;">
        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">A. Struktur Sumber Pendapatan Daerah (Rp 2,63 Triliun)</div>
          ${renderDonutChart(
            apbd.revenue_sources.map((r, i) => ({
              key: `rev_${i}`,
              label: r.label,
              value: r.pct,
              displayValue: `Rp ${r.value_bn}M (${r.pct}%)`,
              color: r.color,
            })),
            { size: 146, thickness: 26, centerTop: 'Rp 2,63 T', centerSub: 'PAD 40,3%', dataAttr: 'data-apbd-info' }
          )}
          <div class="callout warn" style="margin-top:10px;font-size:12px;">
            <strong>Ketergantungan Fiskal:</strong> 58,6% pendapatan masih bergantung pada Transfer Pusat (TKD). Saat TKD dipangkas Rp 301 M di penetapan awal 2026, ruang fiskal langsung tertekan.
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">B. Breakdown Belanja APBD per Urusan / Fungsi (Perda APBD 2026)</div>
          ${renderDonutChart(
            apbd.expenditure_by_function.map((e, i) => ({
              key: `exp_${i}`,
              label: e.func,
              value: e.pct,
              displayValue: `Rp ${e.value_bn}M (${e.pct}%)`,
              color: e.color,
            })),
            { size: 146, thickness: 26, centerTop: '8,54%', centerSub: 'Belanja Modal', dataAttr: 'data-apbd-info' }
          )}
          <div class="callout warn" style="margin-top:10px;font-size:12px;">
            <strong>Ketimpangan Belanja:</strong> Pendidikan (24,3%) &amp; Kesehatan (15,7%) menyerap mandatory spending, sementara agregat belanja pegawai lintas OPD menembus <strong>43–49%</strong> (batas ideal UU HKPD &lt;30%), menyisakan belanja modal murni hanya 8,54% (Rp 224 M)!
          </div>
        </div>
      </div>

      <div class="kpi-label" style="margin-bottom:6px;">C. Rincian Kantong Pajak Daerah (Bapenda Kota Malang TA 2026 · Target Rp 872,9 M — Kurang Rp 167 M per Nov 2026)</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Jenis Pajak Daerah (Perda 7/2023)</th><th>Target 2026</th><th>Realisasi Nov 2026</th><th>Capaian</th><th>Catatan Bapenda &amp; Potensi Optimalisasi</th></tr></thead>
          <tbody>
            ${apbd.tax_pockets_2026
              .map((t) => {
                const col = t.pct >= 88 ? 'var(--civic-emerald)' : t.pct >= 74 ? 'var(--civic-amber)' : 'var(--signal-crimson)';
                return `<tr>
                  <td><strong>${t.tax}</strong></td>
                  <td class="mono">Rp ${t.target_bn.toFixed(1)} M</td>
                  <td class="mono"><strong>Rp ${t.real_bn.toFixed(1)} M</strong></td>
                  <td style="min-width:110px;">
                    <div class="mono" style="font-size:11.5px;margin-bottom:2px;"><strong>${t.pct}%</strong></div>
                    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, t.pct)}%;background:${col};"></div></div>
                  </td>
                  <td style="font-size:12px;color:var(--ink-secondary);">${t.note}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 4. KINERJA PEMBANGUNAN INFRASTRUKTUR & KINERJA EKONOMI MAKRO -->
    <div class="grid-equal" style="margin-bottom:18px;">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Kinerja Pembangunan Infrastruktur Kota Malang (2025–2026)</h2>
            <p class="panel-desc">Evaluasi fisik jalan, drainase banjir, pasar rakyat, parkir terpadu, air minum &amp; TPA Supit Urang.</p>
          </div>
        </div>
        ${apbd.infrastructure_performance
          .map((inf) => {
            const col = inf.score >= 75 ? 'var(--civic-emerald)' : inf.score >= 50 ? 'var(--civic-amber)' : 'var(--signal-crimson)';
            const bCls = inf.score >= 75 ? 'badge-emerald' : inf.score >= 50 ? 'badge-amber' : 'badge-crimson';
            return `<div style="margin-bottom:10px;padding:9px 11px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
                <strong style="font-size:12.5px;">${inf.metric}</strong>
                <span class="badge ${bCls}">${inf.status}</span>
              </div>
              ${barMini(`Capaian (Target: ${inf.target})`, inf.score, col)}
              <div style="font-size:11.5px;color:var(--ink-secondary);">${inf.detail}</div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Kinerja Ekonomi Makro, Struktur PDRB &amp; Tren Inflasi</h2>
            <p class="panel-desc">Sumber: BPS Kota Malang, BPS Prov. Jawa Timur &amp; Bank Indonesia (2025–2026).</p>
          </div>
          <span class="badge badge-emerald mono">PDRB/Kapita Rp 114,8 Jt</span>
        </div>

        <div class="kpi-label" style="margin-bottom:8px;">Kontribusi Lapangan Usaha PDRB Kota Malang (Pertumbuhan 5,92%)</div>
        ${renderDonutChart(
          apbd.pdrb_sectors.map((s, i) => ({
            key: `pdrb_${i}`,
            label: s.sector,
            value: s.share_pct,
            displayValue: `${s.share_pct}% (↑${s.growth_pct}%)`,
            color: s.color,
          })),
          { size: 138, thickness: 24, centerTop: '5,92%', centerSub: 'PDRB 2025', dataAttr: 'data-pdrb-info' }
        )}

        <div class="kpi-label" style="margin:16px 0 6px;">Perbandingan Tren Inflasi YoY: Kota Malang vs Jawa Timur vs Nasional (2026)</div>
        ${renderInflationComparisonChart(apbd.inflation_series)}

        <div class="callout" style="margin-top:12px;">
          <strong>Insight Ekonomi-Politik:</strong> Sektor <strong>Perdagangan (29,6%)</strong> &amp; <strong>Akomodasi/Mamin (+8,9% — penyumbang PBJT Rp 176,5 M)</strong> adalah motor utama ekonomi Malang. Namun inflasi Malang (puncak 4,81% Feb 2026 → 2,62% Nov 2026) selalu sedikit lebih tinggi dari Jatim (2,38%) karena Malang adalah kota konsumen pangan non-produsen!
        </div>
      </div>
    </div>

    <!-- 5. HARGA KOMODITAS VS JATIM & ACUAN NASIONAL (HET/HAP) -->
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Harga Komoditas Pangan: Kota Malang vs Provinsi Jawa Timur vs Acuan Nasional (HET/HAP)</h2>
          <p class="panel-desc">Baseline PIHPS Bank Indonesia, SISKAPERBAPO Jatim &amp; HET/HAP Badan Pangan Nasional (Desember 2026).</p>
        </div>
        <span class="badge badge-crimson mono">3 Komoditas Kunci Di Atas HET/HAP</span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Komoditas</th>
              <th>Kota Malang</th>
              <th>Rata2 Prov. Jatim</th>
              <th>Acuan Nasional (HET/HAP)</th>
              <th>Δ Mingguan</th>
              <th>Rentang Pasar Malang</th>
              <th>Sensitivitas Pemilih</th>
            </tr>
          </thead>
          <tbody>
            ${bundle.market_prices
              .map((c) => {
                const overRef = c.price_rp > c.national_ref_rp;
                const diffPct = Math.round(((c.price_rp - c.national_ref_rp) / c.national_ref_rp) * 1000) / 10;
                return `<tr>
                  <td><strong>${c.commodity}</strong> <span class="panel-desc">/${c.unit}</span></td>
                  <td class="mono"><strong class="${overRef ? 'text-crimson' : ''}">Rp ${FMT.format(c.price_rp)}</strong></td>
                  <td class="mono">Rp ${FMT.format(c.jatim_rp)}</td>
                  <td class="mono">Rp ${FMT.format(c.national_ref_rp)}<div style="font-size:10.5px;color:var(--ink-muted);">${c.ref_label} (${diffPct >= 0 ? '+' : ''}${diffPct}%)</div></td>
                  <td class="mono ${c.wow_pct > 0 ? 'text-crimson' : 'text-emerald'}">${c.wow_pct > 0 ? '+' : ''}${c.wow_pct}%</td>
                  <td style="font-size:11.5px;">${c.market_low}<br /><span style="color:var(--ink-muted);">${c.market_high}</span></td>
                  <td>
                    <div class="mono" style="font-size:11px;margin-bottom:2px;">${c.voter_sensitivity}/100 · <span class="${overRef ? 'text-crimson' : 'text-emerald'}">${c.status}</span></div>
                    <div class="bar-track"><div class="bar-fill" style="width:${c.voter_sensitivity}%;background:${overRef ? 'var(--signal-crimson)' : 'var(--civic-navy)'};"></div></div>
                  </td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. SEBARAN 16 PASAR RAKYAT PER KELAS, KELURAHAN/KECAMATAN & PENDUDUK TERLAYANI -->
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Sebaran Lokasi &amp; Klasifikasi Pasar Rakyat Kota Malang (Diskopindag)</h2>
          <p class="panel-desc">Pemetaan 16 pasar rakyat strategis (dari total 26 pasar Kota Malang) berdasarkan Kelas Pasar (I / II / III), jumlah pedagang &amp; jangkauan penduduk terlayani.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <select id="marketClassSel" aria-label="Filter Kelas Pasar">
            <option value="ALL" ${state.marketClassFilter === 'ALL' ? 'selected' : ''}>Semua Kelas Pasar (16)</option>
            <option value="I" ${state.marketClassFilter === 'I' ? 'selected' : ''}>Kelas I — Pusat / Induk (4)</option>
            <option value="II" ${state.marketClassFilter === 'II' ? 'selected' : ''}>Kelas II — Menengah / SNI (7)</option>
            <option value="III" ${state.marketClassFilter === 'III' ? 'selected' : ''}>Kelas III — Lingkungan (5)</option>
          </select>
          <select id="marketKecSel" aria-label="Filter Kecamatan Pasar">
            <option value="ALL" ${state.marketKecFilter === 'ALL' ? 'selected' : ''}>Semua Kecamatan</option>
            ${bundle.districts.map((d) => `<option value="${d.name}" ${state.marketKecFilter === d.name ? 'selected' : ''}>Kec. ${d.name}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:14px;">
        <div class="kpi-card">
          <div class="kpi-label">Pasar Terfilter</div>
          <div class="kpi-value" style="font-size:18px;">${filteredMarkets.length} Pasar</div>
          <div class="kpi-foot">Kelas I (4) · Kelas II (7) · Kelas III (5)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Total Pedagang / Kios</div>
          <div class="kpi-value text-amber" style="font-size:18px;">${FMT.format(totalTraders)}</div>
          <div class="kpi-foot">Basis ekonomi mikro &amp; paguyuban lokal</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Cakupan Layanan Penduduk</div>
          <div class="kpi-value text-emerald" style="font-size:18px;">~${FMT.format(totalServed)}</div>
          <div class="kpi-foot">Akumulasi jangkauan konsumen Malang Raya</div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama Pasar &amp; Alamat</th>
              <th>Kelurahan / Kecamatan</th>
              <th>Kelas Pasar</th>
              <th>Pedagang</th>
              <th>Penduduk Terlayani</th>
              <th>Kondisi &amp; Isu Politik-Ekonomi</th>
              <th>Peta</th>
            </tr>
          </thead>
          <tbody>
            ${filteredMarkets
              .map((m) => {
                const cCls = m.market_class.startsWith('Kelas I ') ? 'badge-crimson' : m.market_class.startsWith('Kelas II ') ? 'badge-amber' : 'badge-navy';
                return `<tr>
                  <td><strong>${m.name}</strong><div style="font-size:11px;color:var(--ink-muted);">${m.street}</div></td>
                  <td><strong>${m.kelurahan}</strong><div style="font-size:11px;color:var(--ink-muted);">Kec. ${m.kecamatan}</div></td>
                  <td><span class="badge ${cCls}">${m.market_class}</span></td>
                  <td class="mono">${FMT.format(m.traders)}</td>
                  <td class="mono"><strong>~${FMT.format(m.served_pop)} jiwa</strong></td>
                  <td style="font-size:12px;"><strong>${m.condition}:</strong> ${m.issue}</td>
                  <td><button type="button" class="btn" style="padding:4px 8px;font-size:11px;" data-view-market-map="${m.kelurahan}">📍 Peta</button></td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
