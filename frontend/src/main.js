import './styles.css';
import BUNDLE from './data/bootstrap_malang.json';
import {
  allocateSainteLague,
  analyzeIntraparty,
  evaluateCoalitionMK60,
  solveColonelBlotto,
  simulateSpatialPolicy,
  classifyMalangText,
  parseAndSanitizeCSV,
} from './engine.js';
import { renderSNACanvas } from './sna.js';

const FMT = new Intl.NumberFormat('id-ID');

const ALL_PLATFORMS = ['Berita Mainstream', 'Berita Lokal', 'X', 'Facebook', 'Threads', 'Instagram', 'TikTok'];

const SAMPLE_CSV = `kelurahan,rw,rt,tps,dpt,target_suara,swing_pct,isu_utama,status_saksi,nik,no_hp
Mojolangu,RW 02,RT 04,TPS 011,294,158,48,Banjir Jl. Soekarno-Hatta & Parkir,Terverifikasi,3573051204900001,081234560001
Mojolangu,RW 06,RT 03,TPS 024,288,152,44,Kemacetan Jam Kampus & Gen Z Golput,Prioritas #1,3573051807920002,081234560002
Purwantoro,RW 05,RT 02,TPS 019,296,154,39,Genangan Letjen Sutoyo & Harga Beras,Terverifikasi,3573010903850004,081234560004
Kotalama,RW 04,RT 07,TPS 028,298,168,31,Harga Pangan & Kuota Seragam Gratis,Terverifikasi,3573032506800006,081234560006
Sukoharjo,RW 02,RT 03,TPS 007,276,144,43,Revitalisasi Pasar Besar Malang,Terverifikasi,3573021402840008,081234560008
Bandungrejosari,RW 06,RT 04,TPS 031,295,156,37,Macet S. Supriadi & Harga MinyaKita,Terverifikasi,3573042805860010,081234560010`;

const DEFAULT_WEIGHTS = {
  spatialBeta: 2.2,
  incGap: 1.0,
  awarenessBeta: 0.65,
  issueMults: { banjir: 1.0, pangan: 1.0, pasar_parkir: 1.0, dana_rt: 1.0, umkm_kerja: 1.0 },
  contestExponent: 0.72,
  swingGolputRatio: 0.50,
  incumbentFloor: 5.0,
  pilegCoattail: 0.60,
  pilegTurnoutScale: 1.0,
  pilegRivalStrength: 1.0,
};

const savedTheme = typeof localStorage !== 'undefined' ? localStorage.getItem('polistrat_theme') : null;

const state = {
  theme: savedTheme === 'dark' ? 'dark' : 'bright',
  tier: 'warroom',
  mode: 'pilkada',
  tab: 'atlas',
  mapLayer: 'swing',
  selectedKel: 'Mojolangu',
  demoScope: 'district', // 'city' | 'district'
  uploadedRwRt: {},
  uploadNotice: '',
  // Pilkada simulator + customizable weights
  platform: { banjir: 88, pangan: 84, pasar_parkir: 80, dana_rt: 78, umkm_kerja: 86 },
  awareness: 70,
  spatialBeta: DEFAULT_WEIGHTS.spatialBeta,
  incGap: DEFAULT_WEIGHTS.incGap,
  awarenessBeta: DEFAULT_WEIGHTS.awarenessBeta,
  issueMults: { ...DEFAULT_WEIGHTS.issueMults },
  showShareCard: false,
  blotto: { klojen: 15, blimbing: 22, kedungkandang: 20, sukun: 18, lowokwaru: 25 },
  oppStrat: 'incumbent_defense',
  contestExponent: DEFAULT_WEIGHTS.contestExponent,
  swingGolputRatio: DEFAULT_WEIGHTS.swingGolputRatio,
  incumbentFloor: DEFAULT_WEIGHTS.incumbentFloor,
  coalition: ['PKB', 'PDI-P'],
  // Pileg simulator + customizable weights
  dapilId: 'lowokwaru',
  pilegParty: 'PDI-P',
  pilegVoteDelta: 2500,
  pilegPersonalVotes: 4200,
  pilegCoattail: DEFAULT_WEIGHTS.pilegCoattail,
  pilegTurnoutScale: DEFAULT_WEIGHTS.pilegTurnoutScale,
  pilegRivalStrength: DEFAULT_WEIGHTS.pilegRivalStrength,
  // Sosmed & News multi-source analyzer
  selectedPlatforms: [...ALL_PLATFORMS],
  selectedTopic: 'ALL',
  rules: BUNDLE.monitoring_rules.map((r) => ({ ...r })),
  hideBuzzer: false,
  selectedSnaNode: 'n_infomlg',
  ruleTestText: 'Hujan deras sore ini Suhat dan Blimbing banjir lagi, harga cabai di Pasar Blimbing hampir 60 ribu!',
  // KOL filter
  kolFilter: 'ALL',
  // Debate Warbook
  debateDistrict: 'lowokwaru',
  debateRole: 'challenger',
};

const DIST_MAP = Object.fromEntries(BUNDLE.districts.map((d) => [d.name.toLowerCase(), d]));
const PARTY_COLORS = Object.fromEntries(BUNDLE.parties.map((p) => [p.party, p.color]));

function getKelColor(feat, layer) {
  const dist = DIST_MAP[feat.kecamatan.toLowerCase()];
  const isDark = state.theme === 'dark';
  if (!dist) return isDark ? '#334155' : '#cbd5e1';
  if (layer === 'swing') {
    const s = dist.swing_index + (feat.issues.includes('banjir') ? 0.04 : 0);
    if (s >= 0.8) return isDark ? '#d97706' : '#b45309';
    if (s >= 0.55) return isDark ? '#f59e0b' : '#d97706';
    if (s >= 0.45) return isDark ? '#14b8a6' : '#0f766e';
    return isDark ? '#1e4976' : '#13293d';
  }
  if (layer === 'pilwali') {
    const sh = dist.incumbent_share_2024;
    if (sh >= 0.53) return isDark ? '#1e4976' : '#13293d';
    if (sh >= 0.50) return isDark ? '#2b6cb0' : '#274c6b';
    if (sh >= 0.48) return isDark ? '#4a90d9' : '#4b7496';
    return isDark ? '#d97706' : '#b45309';
  }
  if (layer === 'flood') {
    const hasFlood = feat.issues.includes('banjir');
    if (hasFlood && dist.flood_hotspots >= 70) return isDark ? '#ef4444' : '#991b1b';
    if (hasFlood) return isDark ? '#f87171' : '#dc2626';
    if (dist.flood_hotspots >= 50) return '#f59e0b';
    return isDark ? '#475569' : '#94a3b8';
  }
  if (layer === 'party') {
    const entries = Object.entries(dist.pileg_votes_2024).sort((a, b) => b[1] - a[1]);
    return PARTY_COLORS[entries[0][0]] || '#475569';
  }
  if (feat.dpt_est >= 22000) return isDark ? '#0284c7' : '#13293d';
  if (feat.dpt_est >= 15000) return isDark ? '#1e4976' : '#2c5375';
  if (feat.dpt_est >= 10000) return isDark ? '#336699' : '#5c85a6';
  return isDark ? '#475569' : '#a8c2d6';
}

function barRow(label, pct, color = 'var(--civic-navy)', extra = '') {
  return `<div style="margin-bottom:8px;">
    <div class="slider-meta" style="margin-bottom:3px;">
      <span>${label} ${extra ? `<span style="color:var(--ink-muted);font-weight:400;">${extra}</span>` : ''}</span>
      <strong class="mono">${pct}%</strong>
    </div>
    <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, pct)}%;background:${color};"></div></div>
  </div>`;
}

function renderTopKPIs() {
  const m = BUNDLE.macro;
  const demoCity = BUNDLE.demographics.city_overview;
  if (state.mode === 'pilkada') {
    return `
      <section class="kpi-strip">
        <div class="kpi-card">
          <div class="kpi-label">Pemilih PDPB 2026 (KPU)</div>
          <div class="kpi-value">${FMT.format(demoCity.voters_pdpb_2026)}</div>
          <div class="kpi-foot">Perempuan ${demoCity.gender.female_pct}% · Muda (Z+Mil) 54,4%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Kantong Golput Pilwali 2024</div>
          <div class="kpi-value text-amber">${m.golput_pilwali_2024_pct}%</div>
          <div class="kpi-foot">${FMT.format(m.golput_pilwali_2024)} suara (&gt; suara pemenang!)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Gap Fiskal APBD 2026</div>
          <div class="kpi-value text-crimson">${m.capex_share_2025_pct}%</div>
          <div class="kpi-foot">Belanja Modal TA 2025 (APBD Rp ${m.apbd_2026_trillion_rp}T)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Titik Genangan Banjir (BPBD)</div>
          <div class="kpi-value text-crimson">${m.flood_hotspots_2025}</div>
          <div class="kpi-foot">Naik +63,7% dari ${m.flood_hotspots_2024} titik (2024)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Ekonomi, IPM &amp; UMK 2027</div>
          <div class="kpi-value text-emerald">${m.gdp_growth_2025_pct}%</div>
          <div class="kpi-foot">IPM ${m.ipm_score} · UMK 2027 Rp 4,008 Jt</div>
        </div>
      </section>
    `;
  }
  return `
    <section class="kpi-strip">
      <div class="kpi-card">
        <div class="kpi-label">Total Kursi DPRD Kota Malang</div>
        <div class="kpi-value">45 Kursi</div>
        <div class="kpi-foot">5 Dapil (= 5 Kecamatan) · 9 Fraksi Parpol</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Total Suara Sah Pileg 2024</div>
        <div class="kpi-value">${FMT.format(m.total_valid_votes_pileg_2024)}</div>
        <div class="kpi-foot">Sainte-Laguë exact 45/45 kursi KPU</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Ambang Batas MK No. 60/2024</div>
        <div class="kpi-value text-emerald">7,5%</div>
        <div class="kpi-foot">${FMT.format(m.mk60_threshold_votes)} suara (5 Parpol mandiri)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pemenang Kursi DPRD 2024</div>
        <div class="kpi-value">PDI-P (9)</div>
        <div class="kpi-foot">PKB (8), PKS (7), Gerindra (6), Golkar (6)</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Pemilih Muda &amp; Perempuan</div>
        <div class="kpi-value text-amber">54,4% / 51,1%</div>
        <div class="kpi-foot">Gen Z+Milenial 359,5rb · Perempuan 346,1rb</div>
      </div>
    </section>
  `;
}

function renderDemographicsPanel(distObj) {
  const city = BUNDLE.demographics.city_overview;
  const distDemo = BUNDLE.demographics.by_district[distObj.id];
  const isCity = state.demoScope === 'city';

  const gender = isCity ? city.gender : distDemo.gender;
  const gens = isCity
    ? city.generations
    : [
        { label: 'Gen Z (17–27 th)', pct: distDemo.generations.gen_z, channel: 'TikTok & IG Reels' },
        { label: 'Milenial (28–43 th)', pct: distDemo.generations.milenial, channel: 'IG, Threads, X & WA' },
        { label: 'Gen X (44–59 th)', pct: distDemo.generations.gen_x, channel: 'Facebook, WA Grup & RT' },
        { label: 'Boomer & Pre-Boomer (60+)', pct: distDemo.generations.boomer_plus, channel: 'Tatap Muka & Tokoh' },
      ];
  const edu = isCity
    ? city.education
    : [
        { label: 'Diploma / S1 / S2 / S3', pct: distDemo.education.pt },
        { label: 'SMA / SMK Sederajat', pct: distDemo.education.sma },
        { label: 'SMP Sederajat', pct: distDemo.education.smp },
        { label: 'SD / Belum Tamat', pct: distDemo.education.sd },
      ];
  const occ = isCity
    ? city.occupation
    : [
        { label: 'Perdagangan, Kuliner & UMKM', pct: distDemo.occupation.umkm },
        { label: 'Karyawan Swasta & Jasa', pct: distDemo.occupation.swasta },
        { label: 'Mengurus Rumah Tangga (IRT)', pct: distDemo.occupation.irt },
        { label: 'Buruh Industri / Harian Informal', pct: distDemo.occupation.buruh },
        { label: 'Pelajar / Mahasiswa (Pemilih)', pct: distDemo.occupation.pelajar },
        { label: 'ASN / TNI / Polri / Pendidik', pct: distDemo.occupation.asn },
      ];
  const rel = isCity
    ? city.religion
    : [
        { label: 'Islam', pct: distDemo.religion.islam },
        { label: 'Kristen Protestan & Katolik', pct: distDemo.religion.kristen_katolik },
        { label: 'Hindu, Buddha & Lainnya', pct: distDemo.religion.lainnya },
      ];

  const desilPct = isCity ? city.socio_econ.desil_1_4_pct : distDemo.desil_1_4_pct;
  const playbook = isCity ? city.socio_econ.decision_summary : distDemo.political_playbook;

  return `
    <div class="panel" style="margin-top:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Demografi Pemilih Lengkap untuk Keputusan Politik — ${isCity ? 'Kota Malang (677.336 Pemilih PDPB 2026)' : `Kec. ${distObj.name} (${FMT.format(distDemo.voters_2026)} Pemilih PDPB 2026)`}</h2>
          <p class="panel-desc">Sumber: KPU Kota Malang (PDPB TW I 2026 &amp; BA 356/2024), BPS Kota Malang 2025–2026, Dukcapil &amp; SK UMK Jatim Nov 2026.</p>
        </div>
        <div class="segmented" role="group" aria-label="Cakupan Demografi">
          <button type="button" class="${!isCity ? 'active' : ''}" data-demoscope="district">Kec. ${distObj.name}</button>
          <button type="button" class="${isCity ? 'active' : ''}" data-demoscope="city">Seluruh Kota Malang</button>
        </div>
      </div>

      <div class="grid-3">
        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">1. Jenis Kelamin (KPU PDPB TW I 2026)</div>
          ${barRow('Perempuan', gender.female_pct, 'var(--signal-crimson)', `(${FMT.format(gender.female)} jiwa)`)}
          ${barRow('Laki-Laki', gender.male_pct, 'var(--civic-navy)', `(${FMT.format(gender.male)} jiwa)`)}
          <div class="panel-desc" style="margin-top:8px;"><strong>Implikasi:</strong> Pemilih perempuan mendominasi (${gender.female_pct}%). Isu harga pangan pasar, seragam gratis, layanan kesehatan keluarga &amp; keamanan lingkungan memiliki daya ungkit elektoral terbesar.</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">2. Struktur Usia &amp; Generasi (KPU)</div>
          ${gens.map((g, i) => barRow(g.label, g.pct, ['var(--civic-emerald)', 'var(--civic-navy)', 'var(--civic-amber)', 'var(--ink-muted)', 'var(--border-strong)'][i] || 'var(--civic-navy)', `· ${g.channel}`)).join('')}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">3. Tingkat Pendidikan Pemilih</div>
          ${edu.map((e, i) => barRow(e.label, e.pct, ['var(--civic-emerald)', 'var(--civic-navy)', 'var(--civic-amber)', 'var(--ink-muted)'][i])).join('')}
          <div class="panel-desc" style="margin-top:8px;"><strong>Efek Kota Pendidikan:</strong> &gt;${Math.round(edu[0].pct + edu[1].pct)}% berpendidikan SMA–PT. Debat berbasis bukti APBD &amp; data faktual jauh lebih kredibel dibanding retorika kosong.</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">4. Struktur Pekerjaan &amp; Mata Pencaharian</div>
          ${occ.map((o, i) => barRow(o.label, o.pct, ['var(--civic-navy)', 'var(--civic-emerald)', 'var(--signal-crimson)', 'var(--civic-amber)', 'var(--civic-blue)', 'var(--ink-muted)'][i])).join('')}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">5. Agama &amp; Aliran Sosio-Kultural</div>
          ${rel.map((r, i) => barRow(r.label, r.pct, ['var(--civic-emerald)', 'var(--civic-blue)', 'var(--civic-amber)', 'var(--ink-muted)', 'var(--border-strong)'][i])).join('')}
          <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;">
            <strong>Aliran Politik ${distObj.name}:</strong> Nasionalis ${distObj.aliran.nasionalis}% · Nahdliyin ${distObj.aliran.nahdliyin}% · Santri Mod. ${distObj.aliran.santri_modernis}% · Urban/Gen Z ${distObj.aliran.urban_pragmatis}%
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">6. Status Ekonomi, Desil &amp; UMK</div>
          ${barRow('Rumah Tangga Rentan (Desil 1–4 / Target Bansos)', desilPct, 'var(--signal-crimson)')}
          ${barRow('Kelas Menengah &amp; Mapan (Desil 5–10)', Math.round((100 - desilPct) * 10) / 10, 'var(--civic-emerald)')}
          <div style="font-size:12px;margin-top:10px;padding:8px 10px;background:var(--surface-subtle);border-radius:6px;">
            <strong>UMK Kota Malang:</strong> Rp ${FMT.format(city.umk_2026_rp)} (2026) → <strong class="text-emerald">Rp ${FMT.format(city.umk_2027_rp)} (2027, +7,3%)</strong>.<br />
            Pemilih baru Q1 2026: <strong class="mono">+${FMT.format(city.new_voters_q1_2026)}</strong> (usia 17 th &amp; pensiunan TNI/Polri).
          </div>
        </div>
      </div>

      <div class="callout good" style="margin-top:14px;">
        <strong>Political Decision Playbook (${isCity ? 'Level Kota Malang' : `Kec. ${distObj.name}`}):</strong> ${playbook}
      </div>
    </div>
  `;
}

function renderAtlasTab() {
  const kelObj = BUNDLE.geo.features.find((f) => f.name === state.selectedKel) || BUNDLE.geo.features[0];
  const distObj = DIST_MAP[kelObj.kecamatan.toLowerCase()];
  const rwrtRows = [
    ...(state.uploadedRwRt[kelObj.name] || []),
    ...(BUNDLE.sample_rwrt_tps[kelObj.name] || []),
  ];

  const layerLabels = {
    swing: 'Indeks Swing / Battleground (Kuning/Cokelat = Sangat Kompetitif)',
    pilwali: 'Hasil Pilwali 2024 (WALI vs Penantang)',
    flood: 'Hotspot Banjir & Drainase (BPBD 2025: 298 Titik)',
    party: 'Dominasi Partai Pileg DPRD 2024 per Dapil',
    dpt: 'Kepadatan Estimasi DPT per Kelurahan',
  };

  const polysSvg = BUNDLE.geo.features
    .map((f) => {
      const fill = getKelColor(f, state.mapLayer);
      const isSel = f.name === kelObj.name;
      return `<path class="kel-poly ${isSel ? 'selected' : ''}" data-kel="${f.name}" d="${f.svg_path}" fill="${fill}"></path>`;
    })
    .join('');

  const kecCenters = {};
  for (const f of BUNDLE.geo.features) {
    const k = f.kecamatan;
    kecCenters[k] = kecCenters[k] || { sx: 0, sy: 0, n: 0 };
    kecCenters[k].sx += f.svg_centroid[0];
    kecCenters[k].sy += f.svg_centroid[1];
    kecCenters[k].n += 1;
  }
  const labelsSvg = Object.entries(kecCenters)
    .map(([k, v]) => {
      const x = Math.round(v.sx / v.n);
      const y = Math.round(v.sy / v.n);
      return `<g pointer-events="none">
        <rect x="${x - 48}" y="${y - 11}" width="96" height="20" rx="4" fill="rgba(19,41,61,0.84)"></rect>
        <text x="${x}" y="${y + 3}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${k.toUpperCase()}</text>
      </g>`;
    })
    .join('');

  const allUploadedCount = Object.values(state.uploadedRwRt).reduce((s, a) => s + a.length, 0);

  return `
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Peta Geografis Asli 57 Kelurahan Kota Malang</h2>
            <p class="panel-desc">Poligon administrasi HDX-BPS Kemendagri (35.73). Klik kelurahan untuk drill-down hingga demografi kecamatan &amp; RW/RT/TPS.</p>
          </div>
          <select id="mapLayerSelect" aria-label="Pilih Layer Peta">
            <option value="swing" ${state.mapLayer === 'swing' ? 'selected' : ''}>Layer: Indeks Swing / Battleground</option>
            <option value="pilwali" ${state.mapLayer === 'pilwali' ? 'selected' : ''}>Layer: Hasil Pilwali 2024</option>
            <option value="flood" ${state.mapLayer === 'flood' ? 'selected' : ''}>Layer: Hotspot Banjir BPBD</option>
            <option value="party" ${state.mapLayer === 'party' ? 'selected' : ''}>Layer: Partai Pemenang Pileg 2024</option>
            <option value="dpt" ${state.mapLayer === 'dpt' ? 'selected' : ''}>Layer: Kepadatan DPT Kelurahan</option>
          </select>
        </div>

        <div class="map-stage" id="mapStage">
          <div class="map-tooltip" id="mapTooltip"></div>
          <svg class="map-svg" viewBox="0 0 760 720" role="img" aria-label="Peta 57 Kelurahan Kota Malang">
            ${polysSvg}
            ${labelsSvg}
          </svg>
        </div>
        <div class="legend-bar">
          <span>${layerLabels[state.mapLayer]}</span>
          <span class="mono">5 Kecamatan · 57 Kelurahan · ~548 RW · ~4.294 RT</span>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Kel. ${kelObj.name} — Kec. ${kelObj.kecamatan}</h2>
              <p class="panel-desc">${kelObj.profile} · Kode Pos ${kelObj.kode_pos} · ${distObj.dapil} (${distObj.seats_dprd} Kursi DPRD)</p>
            </div>
            <span class="badge ${distObj.swing_index >= 0.7 ? 'badge-amber' : 'badge-navy'}">
              Swing Index ${Math.round(distObj.swing_index * 100)}/100
            </span>
          </div>

          <div class="grid-3" style="margin-bottom:14px;">
            <div class="kpi-card">
              <div class="kpi-label">Penduduk (2026)</div>
              <div class="kpi-value" style="font-size:17px;">${FMT.format(kelObj.pop_2026)}</div>
              <div class="kpi-foot">Est. DPT: ${FMT.format(kelObj.dpt_est)}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Struktur Akar Rumput</div>
              <div class="kpi-value" style="font-size:17px;">${kelObj.rw_count} RW / ${kelObj.rt_count} RT</div>
              <div class="kpi-foot">Est. ${kelObj.tps_count} TPS</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Pilwali 2024 (Kec.)</div>
              <div class="kpi-value" style="font-size:17px;">${Math.round(distObj.incumbent_share_2024 * 1000) / 10}%</div>
              <div class="kpi-foot">WALI · ${distObj.flood_hotspots} titik banjir</div>
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <div class="kpi-label" style="margin-bottom:6px;">Isu Kunci Lapangan</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${distObj.key_issues.map((iss) => `<span class="badge badge-crimson">${iss}</span>`).join('')}
            </div>
          </div>

          <div>
            <div class="kpi-label" style="margin-bottom:6px;">Drill-Down RW / RT / TPS — Kel. ${kelObj.name}</div>
            ${
              rwrtRows.length
                ? `<div class="table-wrap"><table>
                    <thead><tr><th>RW/RT</th><th>TPS</th><th>DPT</th><th>Swing</th><th>Isu Lokal</th><th>Status</th></tr></thead>
                    <tbody>
                      ${rwrtRows
                        .map(
                          (r) => `<tr>
                          <td class="mono">${r.rw} / ${r.rt}</td>
                          <td class="mono">${r.tps}</td>
                          <td class="mono">${r.dpt}</td>
                          <td class="mono">${r.swing_pct}%</td>
                          <td>${r.top_issue}</td>
                          <td><span class="badge ${r.relawan_status.includes('Prioritas') ? 'badge-amber' : 'badge-emerald'}">${r.relawan_status}</span></td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table></div>`
                : `<div class="callout">Belum ada data mikro RW/RT terunggah untuk <strong>Kel. ${kelObj.name}</strong> (sesuai UU PDP, data level RT/RW diisi tim lapangan klien). Klik <strong>Mojolangu, Purwantoro, Kotalama, Sukoharjo, Bandungrejosari</strong> atau unggah CSV di bawah.</div>`
            }
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">Modul Unggah Data Lapangan Tim Sukses (RW/RT/TPS)</h3>
              <p class="panel-desc">Hybrid Data Engine dengan <strong>UU PDP PII Masking</strong> (kolom <code>nik</code> &amp; <code>no_hp</code> otomatis dihapus).</p>
            </div>
            <span class="badge badge-navy mono">${allUploadedCount} baris terunggah</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input type="file" id="csvFileInput" accept=".csv" />
            <button class="btn btn-primary" id="loadSampleCsvBtn">Muat Contoh CSV Malang (Uji Masking NIK)</button>
          </div>
          ${state.uploadNotice ? `<div class="callout good" style="margin-top:10px;">${state.uploadNotice}</div>` : ''}
        </div>
      </div>
    </div>

    ${renderDemographicsPanel(distObj)}
  `;
}

function renderSimulatorTab() {
  if (state.mode === 'pilkada') {
    const spBase = simulateSpatialPolicy(BUNDLE.districts, state.platform, state.awareness, 1.0, {
      spatialBeta: 2.2,
      awarenessBeta: 0.65,
      issueMults: DEFAULT_WEIGHTS.issueMults,
    });
    const sp = simulateSpatialPolicy(BUNDLE.districts, state.platform, state.awareness, state.incGap, {
      spatialBeta: state.spatialBeta,
      awarenessBeta: state.awarenessBeta,
      issueMults: state.issueMults,
    });
    const deltaShare = Math.round((sp.sharePct - spBase.sharePct) * 10) / 10;
    const deltaVotes = sp.totCand - spBase.totCand;

    const blBase = solveColonelBlotto(BUNDLE.districts, state.blotto, state.oppStrat);
    const bl = solveColonelBlotto(BUNDLE.districts, state.blotto, state.oppStrat, {
      contestExponent: state.contestExponent,
      swingGolputRatio: state.swingGolputRatio,
      incumbentFloor: state.incumbentFloor,
    });
    const blDeltaShare = Math.round((bl.mySharePct - blBase.mySharePct) * 10) / 10;

    const coal = evaluateCoalitionMK60(state.coalition, BUNDLE.parties);

    const issuesMeta = [
      { key: 'banjir', label: 'Pengendalian Banjir & Drainase (Suhat/Blimbing)' },
      { key: 'pangan', label: 'Stabilitas Harga Pangan & Pasar Tradisional' },
      { key: 'pasar_parkir', label: 'Revitalisasi Pasar Besar & Penataan Parkir' },
      { key: 'dana_rt', label: 'Transparansi Dana Rp 50 Jt/RT & Seragam Gratis' },
      { key: 'umkm_kerja', label: 'Ekonomi Kreatif, UMKM & Lapangan Kerja Muda' },
    ];

    return `
      <div class="grid-equal">
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Malang Political Simulator (Spatial + Retrospective Voting)</h2>
              <p class="panel-desc">Sesuaikan posisi kebijakan &amp; bobot parameter ilmiah untuk menguji respons pemilih Kota Malang.</p>
            </div>
            <span class="badge ${sp.sharePct >= 50 ? 'badge-emerald' : 'badge-amber'} mono">
              Proyeksi: ${sp.sharePct}% (${deltaShare >= 0 ? '+' : ''}${deltaShare}% vs default)
            </span>
          </div>

          <div class="callout" style="margin-bottom:14px;">
            <strong>Landasan Teori Ilmiah:</strong><br />
            1. <strong>Spatial Voting &amp; Median Voter (Anthony Downs, 1957):</strong> Pemilih memilih kandidat dengan jarak utilitas isu terkecil terhadap preferensi ideal wilayahnya: <code>U = −β·Σwᵢ(xᵢ − pᵢ)² + β_aw·Aware</code>.<br />
            2. <strong>Retrospective Economic Voting (Morris Fiorina, 1981):</strong> Petahana dihukum secara proporsional atas celah kinerja objektif (<code>γ_retro</code>: lonjakan 298 titik banjir &amp; belanja modal 8,54%).<br />
            3. <strong>Issue Ownership (John Petrocik, 1996):</strong> Kenaikan bobot isu tertentu (<code>wᵢ</code>) memperkuat keunggulan kandidat yang menguasai solusi tema tersebut.
          </div>

          <div class="kpi-label" style="margin-bottom:8px;">A. Posisi Kebijakan Kandidat (0–100) &amp; Awareness</div>
          ${issuesMeta
            .map(
              (im) => `
            <div class="slider-row">
              <div class="slider-meta">
                <label for="sl_${im.key}">${im.label}</label>
                <span class="mono">Posisi: ${state.platform[im.key]} · Bobot Isu: ${state.issueMults[im.key].toFixed(1)}×</span>
              </div>
              <input type="range" id="sl_${im.key}" data-platform="${im.key}" min="10" max="100" value="${state.platform[im.key]}" />
            </div>`
            )
            .join('')}

          <div class="slider-row">
            <div class="slider-meta">
              <label for="sl_awareness">Tingkat Awareness Kandidat (Survei / Digital)</label>
              <span class="mono">${state.awareness}%</span>
            </div>
            <input type="range" id="sl_awareness" min="25" max="95" value="${state.awareness}" />
          </div>

          <div style="margin:14px 0;padding:12px 14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong style="font-size:12.5px;color:var(--civic-navy);">B. Customize Bobot Teori &amp; Kepentingan Isu</strong>
              <button type="button" class="btn" id="resetSpatialWeightsBtn">Reset Bobot Default</button>
            </div>
            <div class="slider-row">
              <div class="slider-meta">
                <label for="w_spatial">Sensitivitas Rasionalitas Isu — Downsian β (default 2.2)</label>
                <span class="mono">${state.spatialBeta.toFixed(1)}</span>
              </div>
              <input type="range" id="w_spatial" min="0.8" max="4.0" step="0.1" value="${state.spatialBeta}" />
            </div>
            <div class="slider-row">
              <div class="slider-meta">
                <label for="w_retro">Bobot Hukuman Retrospektif Petahana — Fiorina γ (default 1.0×)</label>
                <span class="mono">${state.incGap.toFixed(2)}×</span>
              </div>
              <input type="range" id="w_retro" min="0.2" max="2.0" step="0.05" value="${state.incGap}" />
            </div>
            <div class="slider-row">
              <div class="slider-meta">
                <label for="w_aware">Bobot Pengaruh Awareness / Mesin Kampanye (default 0.65)</label>
                <span class="mono">${state.awarenessBeta.toFixed(2)}</span>
              </div>
              <input type="range" id="w_aware" min="0.20" max="1.40" step="0.05" value="${state.awarenessBeta}" />
            </div>
            <div class="kpi-label" style="margin:10px 0 6px;">Multiplier Bobot Kepentingan Isu (0.5× s/d 2.0×)</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;">
              ${issuesMeta
                .map(
                  (im) => `<div>
                  <div style="display:flex;justify-content:space-between;font-size:11px;"><span>${im.key.replace('_', '/')}</span><strong class="mono">${state.issueMults[im.key].toFixed(1)}×</strong></div>
                  <input type="range" data-issmult="${im.key}" min="0.5" max="2.0" step="0.1" value="${state.issueMults[im.key]}" />
                </div>`
                )
                .join('')}
            </div>
          </div>

          <div class="callout ${deltaShare >= 0 ? 'good' : 'warn'}" style="margin-bottom:14px;">
            <strong>Penjelasan Dampak Bobot Custom (Live Diagnostic):</strong>
            <div class="mono" style="margin:4px 0;font-size:12px;">
              Dampak vs Kalibrasi Default: <strong>${deltaShare >= 0 ? '+' : ''}${deltaShare}%</strong> (${deltaVotes >= 0 ? '+' : ''}${FMT.format(deltaVotes)} suara) · Golput Aktif: <strong>+${FMT.format(sp.golputMobilized)}</strong>
            </div>
            <ul style="margin:6px 0 0 16px;padding:0;font-size:12px;">
              ${sp.explanations.map((txt) => `<li style="margin-bottom:4px;">${txt}</li>`).join('')}
            </ul>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Kecamatan</th><th>Resonansi</th><th>Suara Anda</th><th>Share</th><th>Golput Aktif</th></tr></thead>
              <tbody>
                ${sp.rows
                  .map(
                    (r) => `<tr>
                    <td><strong>${r.name}</strong></td>
                    <td class="mono">${r.resonancePct}%</td>
                    <td class="mono">${FMT.format(r.candVotes)}</td>
                    <td class="mono ${r.candSharePct >= 50 ? 'text-emerald' : 'text-crimson'}"><strong>${r.candSharePct}%</strong></td>
                    <td class="mono">+${FMT.format(r.golputMobilized)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div style="margin-top:12px;">
            <button class="btn btn-primary" id="toggleShareCardBtn">
              ${state.showShareCard ? 'Tutup Kartu Viral Threads/IG' : 'Buat Kartu Hasil Simulator (Lead Magnet Threads/IG)'}
            </button>
          </div>
          ${
            state.showShareCard
              ? `<div class="share-card">
                  <div style="font-size:11px;letter-spacing:0.08em;text-transform:uppercase;opacity:0.8;">POLISTRAT SIMULATOR · KOTA MALANG (DATA RIIL 2026)</div>
                  <div class="serif" style="font-size:20px;margin:6px 0;">Proyeksi Pilwali Malang: <strong>${sp.sharePct}%</strong> (${sp.sharePct >= 50 ? 'Menang di Simulasi!' : 'Butuh Penguatan Lowokwaru'})</div>
                  <div style="font-size:12.5px;opacity:0.9;">Parameter: Downs β=${state.spatialBeta.toFixed(1)} · Fiorina γ=${state.incGap.toFixed(2)}× · Berhasil mengaktifkan +${FMT.format(sp.golputMobilized)} pemilih golput!</div>
                </div>`
              : ''
          }
        </div>

        <div>
          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Colonel Blotto Game — Optimasi Alokasi Kampanye</h2>
                <p class="panel-desc">Permainan strategis zero-sum alokasi sumber daya terbatas lintas 5 kecamatan melawan alokasi lawan.</p>
              </div>
              <select id="oppStratSelect">
                <option value="incumbent_defense" ${state.oppStrat === 'incumbent_defense' ? 'selected' : ''}>Lawan: Incumbent Defense</option>
                <option value="swing_blitz" ${state.oppStrat === 'swing_blitz' ? 'selected' : ''}>Lawan: Swing Blitz</option>
                <option value="proportional" ${state.oppStrat === 'proportional' ? 'selected' : ''}>Lawan: Proporsional DPT</option>
              </select>
            </div>

            <div class="callout" style="margin-bottom:12px;">
              <strong>Landasan Teori Game Theory:</strong> <strong>Colonel Blotto Game (Émile Borel, 1921)</strong> dengan <strong>Tullock Contest Success Function (1980)</strong>: peluang merebut pemilih <em>persuadable</em> di kecamatan <em>i</em> mengikuti <code>bᵢʳ / (bᵢʳ + aᵢʳ)</code>. Parameter <code>r</code> mengatur seberapa cepat <em>diminishing returns</em> terjadi; <strong>Nash Best Response</strong> mencari alokasi marginal optimal terhadap strategi lawan.
            </div>

            ${BUNDLE.districts
              .map(
                (d) => `
              <div class="slider-row">
                <div class="slider-meta">
                  <label for="bl_${d.id}">${d.name} <span style="color:var(--ink-muted);font-weight:400;">(DPT ${FMT.format(d.dpt)} · Swing ${Math.round(d.swing_index * 100)}%)</span></label>
                  <span class="mono">Anda: ${state.blotto[d.id]} · Nash Opt: ${bl.nashBest[d.id]}</span>
                </div>
                <input type="range" id="bl_${d.id}" data-blotto="${d.id}" min="5" max="45" value="${state.blotto[d.id]}" />
              </div>`
              )
              .join('')}

            <div style="margin:12px 0;padding:12px 14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:12.5px;color:var(--civic-navy);">Customize Parameter Bobot Blotto</strong>
                <button type="button" class="btn" id="resetBlottoWeightsBtn">Reset Parameter</button>
              </div>
              <div class="slider-row">
                <div class="slider-meta">
                  <label for="bl_r">Contest Exponent / Intensitas Kompetisi (r, default 0.72)</label>
                  <span class="mono">${state.contestExponent.toFixed(2)}</span>
                </div>
                <input type="range" id="bl_r" min="0.35" max="1.25" step="0.05" value="${state.contestExponent}" />
              </div>
              <div class="slider-row">
                <div class="slider-meta">
                  <label for="bl_sg">Bobot Target: Rebut Swing (0%) ↔ Aktivasi Golput (100%)</label>
                  <span class="mono">${Math.round(state.swingGolputRatio * 100)}% Golput</span>
                </div>
                <input type="range" id="bl_sg" min="0.10" max="0.90" step="0.05" value="${state.swingGolputRatio}" />
              </div>
              <div class="slider-row" style="margin-bottom:0;">
                <div class="slider-meta">
                  <label for="bl_inc">Keunggulan Visibilitas Petahana / Incumbent Floor (default 5.0)</label>
                  <span class="mono">${state.incumbentFloor.toFixed(1)}</span>
                </div>
                <input type="range" id="bl_inc" min="1.0" max="12.0" step="0.5" value="${state.incumbentFloor}" />
              </div>
            </div>

            <div class="callout good" style="margin-bottom:12px;">
              <strong>Penjelasan Dampak Bobot Blotto (Δ vs Default: ${blDeltaShare >= 0 ? '+' : ''}${blDeltaShare}%):</strong>
              <ul style="margin:6px 0 0 16px;padding:0;font-size:12px;">
                ${bl.explanations.map((txt) => `<li style="margin-bottom:4px;">${txt}</li>`).join('')}
              </ul>
            </div>

            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
              <div class="mono" style="font-size:13px;">
                Share Anda: <strong class="${bl.win ? 'text-emerald' : 'text-crimson'}">${bl.mySharePct}%</strong> ·
                Nash Optimal: <strong class="text-emerald">${bl.nashSharePct}%</strong>
                (Potensi: <strong>+${FMT.format(bl.efficiencyGap)} suara</strong>)
              </div>
              <button class="btn btn-primary" id="applyNashBtn">Terapkan Nash Best Response</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Koalisi MK No. 60/2024 &amp; Shapley-Shubik Power Index</h2>
                <p class="panel-desc">Teori Permainan Kooperatif (Shapley &amp; Shubik, 1954; Banzhaf, 1965) untuk mengukur daya tawar <em>pivotal player</em> di DPRD.</p>
              </div>
            </div>

            <div class="callout" style="margin-bottom:12px;">
              <strong>Mengapa Shapley-Shubik Penting?</strong> Proporsi kursi tidak selalu sama dengan daya tawar koalisi! Di DPRD Kota Malang (kuota mayoritas 23/45 kursi), <strong>PKB (8 kursi = 17,78%)</strong> memiliki <strong>Shapley-Shubik 19,60% (+1,82% bargaining premium)</strong> dan <strong>PDI-P (+1,75%)</strong> karena paling sering menjadi penentu (<em>pivotal</em>) terbentuknya mayoritas.
            </div>

            <div class="party-grid" style="margin-bottom:12px;">
              ${BUNDLE.parties
                .map((p) => {
                  const active = state.coalition.includes(p.party);
                  return `<button type="button" class="party-toggle ${active ? 'checked' : ''}" data-coal="${p.party}">
                    <span class="dot" style="background:${p.color};"></span>${p.party} (${p.seats})
                  </button>`;
                })
                .join('')}
            </div>

            <div class="callout ${coal.eligible ? 'good' : 'warn'}" style="margin-bottom:12px;">
              <strong>Suara Gabungan:</strong> <span class="mono">${FMT.format(coal.votes)} (${coal.votePct}%)</span> —
              <strong>${coal.eligible ? 'MEMENUHI SYARAT MK 60/2024 (≥7,5%)' : 'BELUM MEMENUHI SYARAT MK 60/2024'}</strong><br />
              <strong>Kursi DPRD:</strong> <span class="mono">${coal.seats} / 45 (${coal.seatPct}%)</span> — <strong>${coal.gov}</strong>
            </div>

            <div class="table-wrap">
              <table>
                <thead><tr><th>Partai</th><th>Kursi</th><th>% Kursi</th><th>Shapley-Shubik</th><th>Banzhaf</th><th>Premium</th></tr></thead>
                <tbody>
                  ${BUNDLE.coalition_power.parties
                    .map(
                      (p) => `<tr>
                      <td><strong>${p.party}</strong></td>
                      <td class="mono">${p.seats}</td>
                      <td class="mono">${p.seat_share_pct}%</td>
                      <td class="mono"><strong>${p.shapley_shubik_pct}%</strong></td>
                      <td class="mono">${p.banzhaf_pct}%</td>
                      <td class="mono ${p.bargaining_premium > 0 ? 'text-emerald' : 'text-amber'}">${p.bargaining_premium > 0 ? '+' : ''}${p.bargaining_premium}%</td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // MODE PILEG (SAINTE-LAGUË + OPEN-LIST INTRAPARTY + CUSTOM WEIGHTS)
  const dist = BUNDLE.districts.find((d) => d.id === state.dapilId) || BUNDLE.districts[4];
  const scaledBaseVotes = {};
  for (const [k, v] of Object.entries(dist.pileg_votes_2024)) {
    scaledBaseVotes[k] = Math.round(v * state.pilegTurnoutScale);
  }
  const coattailBoost = Math.round(state.pilegPersonalVotes * state.pilegCoattail);
  const simVotes = { ...scaledBaseVotes };
  simVotes[state.pilegParty] = Math.max(0, (simVotes[state.pilegParty] || 0) + state.pilegVoteDelta + Math.round((state.pilegCoattail - 0.6) * state.pilegPersonalVotes));

  const baseAlloc = allocateSainteLague(dist.pileg_votes_2024, dist.seats_dprd);
  const simAlloc = allocateSainteLague(simVotes, dist.seats_dprd);

  const teammates = dist.top_dprd_incumbents
    .filter((i) => i.party === state.pilegParty)
    .map((i) => Math.round(i.votes * state.pilegRivalStrength));
  const intra = analyzeIntraparty(simVotes[state.pilegParty] || 0, simAlloc.seats[state.pilegParty] || 0, state.pilegPersonalVotes, teammates);

  const pilegNotes = [];
  if (state.pilegTurnoutScale > 1.05) {
    pilegNotes.push(`Partisipasi Dapil naik (${Math.round(state.pilegTurnoutScale * 100)}%): cutoff kursi #${dist.seats_dprd} naik menjadi ${FMT.format(Math.round(simAlloc.cutoff))} — caleg wajib menaikkan target suara aman.`);
  } else if (state.pilegTurnoutScale < 0.95) {
    pilegNotes.push(`Partisipasi Dapil turun (${Math.round(state.pilegTurnoutScale * 100)}%): harga kursi lebih murah (${FMT.format(Math.round(simAlloc.cutoff))}), sangat menguntungkan mesin kader militan dengan basis loyal.`);
  }
  if (state.pilegRivalStrength > 1.08) {
    pilegNotes.push(`Agresivitas rival internal tinggi (${state.pilegRivalStrength.toFixed(2)}×): risiko kanibalisasi meningkat — wajib diferensiasi kelurahan agar tidak berebut TPS yang sama dengan petahana separtai.`);
  }
  if (state.pilegCoattail > 0.75) {
    pilegNotes.push(`Coattail Effect kuat (${Math.round(state.pilegCoattail * 100)}%): kampanye personal Anda menyumbang +${FMT.format(coattailBoost)} suara bersih ke agregat partai untuk membuka kursi tambahan.`);
  }
  if (!pilegNotes.length) {
    pilegNotes.push('Model Pileg berjalan pada baseline resmi KPU Kota Malang 2024 (Turnout 100%, Rival 1.0×, Coattail 60%). Geser bobot di bawah untuk simulasi stress-test Dapil.');
  }

  return `
    <div class="grid-equal">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Simulator Sainte-Laguë (DPRD Kota Malang)</h2>
            <p class="panel-desc">Terverifikasi 100% mereproduksi 45/45 kursi resmi KPU Kota Malang 2024.</p>
          </div>
          <select id="dapilSelect">
            ${BUNDLE.districts
              .map((d) => `<option value="${d.id}" ${d.id === state.dapilId ? 'selected' : ''}>${d.dapil} — ${d.name} (${d.seats_dprd} Kursi)</option>`)
              .join('')}
          </select>
        </div>

        <div class="callout" style="margin-bottom:12px;">
          <strong>Landasan Teori Sistem Pemilu:</strong> <strong>Metode Sainte-Laguë (André Sainte-Laguë, 1910; UU No. 7/2017)</strong> membagi suara partai dengan bilangan ganjil <code>1, 3, 5, 7...</code> sehingga lebih proporsional bagi partai menengah dibanding divisor D'Hondt. Kunci strategi adalah mengetahui <em>Cutoff Quotient</em> kursi terakhir dan <em>Marginal Votes to Flip</em>.
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:12px;margin-bottom:14px;">
          <div>
            <label class="kpi-label" style="display:block;margin-bottom:4px;">Partai Target Anda</label>
            <select id="pilegPartySelect" style="width:100%;">
              ${BUNDLE.parties.map((p) => `<option value="${p.party}" ${p.party === state.pilegParty ? 'selected' : ''}>${p.party}</option>`).join('')}
            </select>
          </div>
          <div class="slider-row" style="margin:0;">
            <div class="slider-meta">
              <label for="pilegDeltaSlider">Simulasi Tambahan Suara Partai</label>
              <span class="mono">${state.pilegVoteDelta >= 0 ? '+' : ''}${FMT.format(state.pilegVoteDelta)} suara</span>
            </div>
            <input type="range" id="pilegDeltaSlider" min="-6000" max="12000" step="250" value="${state.pilegVoteDelta}" />
          </div>
        </div>

        <div class="callout ${simAlloc.seats[state.pilegParty] > baseAlloc.seats[state.pilegParty] ? 'good' : ''}" style="margin-bottom:14px;">
          <strong>Hasil ${dist.dapil} (${dist.name}):</strong> Kursi <strong>${state.pilegParty}</strong>:
          <span class="mono">${baseAlloc.seats[state.pilegParty]} → ${simAlloc.seats[state.pilegParty]} kursi</span> ·
          Cutoff Kursi #${dist.seats_dprd}: <span class="mono">${FMT.format(Math.round(simAlloc.cutoff))}</span> (${simAlloc.lastSeatParty}) ·
          Butuh <strong class="mono">+${FMT.format(simAlloc.marginalToGain[state.pilegParty] || 0)} suara</strong> untuk tambah 1 kursi lagi.
        </div>

        <div class="table-wrap">
          <table>
            <thead><tr><th>Peringkat</th><th>Partai</th><th>Pembagi</th><th>Hasil Bagi (Quotient)</th><th>Status Kursi</th></tr></thead>
            <tbody>
              ${simAlloc.topQuotients
                .map(
                  (q) => `<tr>
                  <td class="mono">#${q.rank}</td>
                  <td><strong style="color:${PARTY_COLORS[q.party] || 'inherit'};">${q.party}</strong></td>
                  <td class="mono">÷ ${q.divisor}</td>
                  <td class="mono">${FMT.format(Math.round(q.quotient))}</td>
                  <td><span class="badge ${q.won ? 'badge-emerald' : 'badge-amber'}">${q.won ? 'DAPAT KURSI' : 'RUNNER-UP'}</span></td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Intraparty Open-List Competition &amp; Stress-Test Bobot</h2>
            <p class="panel-desc">Model <strong>Carey &amp; Shugart (1995)</strong> &amp; <strong>Edward Aspinall (2014)</strong>: persaingan internal caleg satu partai di sistem proporsional terbuka.</p>
          </div>
          <span class="badge ${intra.wins ? 'badge-emerald' : 'badge-crimson'}">${intra.status}</span>
        </div>

        <div class="slider-row">
          <div class="slider-meta">
            <label for="personalVotesSlider">Target Suara Pribadi Caleg (${state.pilegParty} — ${dist.dapil})</label>
            <span class="mono">${FMT.format(state.pilegPersonalVotes)} suara</span>
          </div>
          <input type="range" id="personalVotesSlider" min="500" max="9000" step="100" value="${state.pilegPersonalVotes}" />
        </div>

        <div style="margin:12px 0;padding:12px 14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
          <strong style="font-size:12.5px;color:var(--civic-navy);display:block;margin-bottom:8px;">Customize Bobot Dinamika Dapil (Pileg)</strong>
          <div class="slider-row">
            <div class="slider-meta"><label for="pl_turnout">Skala Partisipasi / Turnout Dapil (default 1.00×)</label><span class="mono">${state.pilegTurnoutScale.toFixed(2)}×</span></div>
            <input type="range" id="pl_turnout" min="0.80" max="1.20" step="0.05" value="${state.pilegTurnoutScale}" />
          </div>
          <div class="slider-row">
            <div class="slider-meta"><label for="pl_rival">Agresivitas Petahana / Rival Separtai (default 1.00×)</label><span class="mono">${state.pilegRivalStrength.toFixed(2)}×</span></div>
            <input type="range" id="pl_rival" min="0.75" max="1.35" step="0.05" value="${state.pilegRivalStrength}" />
          </div>
          <div class="slider-row" style="margin-bottom:0;">
            <div class="slider-meta"><label for="pl_coattail">Bobot Coattail Effect Personal → Partai (default 0.60)</label><span class="mono">${Math.round(state.pilegCoattail * 100)}%</span></div>
            <input type="range" id="pl_coattail" min="0.20" max="1.00" step="0.05" value="${state.pilegCoattail}" />
          </div>
        </div>

        <div class="callout good" style="margin-bottom:14px;">
          <strong>Penjelasan Dampak Bobot Pileg:</strong>
          <ul style="margin:5px 0 0 16px;padding:0;font-size:12px;">
            ${pilegNotes.map((n) => `<li style="margin-bottom:3px;">${n}</li>`).join('')}
          </ul>
        </div>

        <div class="grid-3" style="margin:14px 0;">
          <div class="kpi-card">
            <div class="kpi-label">Peringkat Internal</div>
            <div class="kpi-value" style="font-size:18px;">#${intra.rank}</div>
            <div class="kpi-foot">Dari jatah ${intra.seatsWon} kursi partai</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Kontribusi ke Partai</div>
            <div class="kpi-value" style="font-size:18px;">${intra.personalSharePct}%</div>
            <div class="kpi-foot">Personal Vote Share</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">${intra.wins ? 'Bantalan Aman' : 'Kurang Suara'}</div>
            <div class="kpi-value ${intra.wins ? 'text-emerald' : 'text-crimson'}" style="font-size:18px;">${FMT.format(Math.abs(intra.gap))}</div>
            <div class="kpi-foot">${intra.wins ? 'Unggul atas rival internal' : 'Untuk menyalip petahana'}</div>
          </div>
        </div>

        <div class="kpi-label" style="margin-bottom:6px;">Benchmark Petahana Terpilih 2024–2029 di ${dist.dapil} (${dist.name})</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Anggota DPRD Terpilih</th><th>Partai</th><th>Suara 2024 (Simulasi Rival)</th></tr></thead>
            <tbody>
              ${dist.top_dprd_incumbents
                .map((inc) => {
                  const isMine = inc.party === state.pilegParty;
                  const adjV = isMine ? Math.round(inc.votes * state.pilegRivalStrength) : inc.votes;
                  return `<tr style="${isMine ? 'background:var(--rival-row-bg);' : ''}">
                    <td><strong>${inc.name}</strong> ${isMine ? '<span class="badge badge-amber">Rival Internal</span>' : ''}</td>
                    <td>${inc.party}</td>
                    <td class="mono"><strong>${FMT.format(adjV)}</strong></td>
                  </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderIncumbentTab() {
  const avgScore = Math.round(BUNDLE.incumbent_promises.reduce((s, p) => s + p.delivery_score, 0) / BUNDLE.incumbent_promises.length);
  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Audit Janji Politik Petahana vs Realisasi Riil (2025–2026)</h2>
          <p class="panel-desc">Wali Kota <strong>${BUNDLE.macro.incumbent_mayor}</strong> &amp; Wakil Wali Kota <strong>${BUNDLE.macro.incumbent_vice_mayor}</strong> (dilantik ${BUNDLE.macro.incumbent_inauguration}). Disandingkan dengan Perda RPJMD 2025–2029, APBD 2026, BPS, BPBD &amp; berita lokal.</p>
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
            ${BUNDLE.incumbent_promises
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

    <div class="grid-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Harga Komoditas 5 Pasar Tradisional Kota Malang</h2>
            <p class="panel-desc">Baseline PIHPS Bank Indonesia &amp; SISKAPERBAPO Jatim (Desember 2026). Indikator utama <em>Retrospective Economic Voting</em>.</p>
          </div>
          <span class="badge badge-navy mono">Inflasi Nov 2026: 2,62% YoY</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Komoditas</th><th>Harga Rata-rata</th><th>Δ Mingguan</th><th>Rentang Pasar</th><th>Sensitivitas Pemilih</th></tr></thead>
            <tbody>
              ${BUNDLE.market_prices
                .map(
                  (c) => `<tr>
                  <td><strong>${c.commodity}</strong> <span class="panel-desc">/${c.unit}</span></td>
                  <td class="mono"><strong>Rp ${FMT.format(c.price_rp)}</strong></td>
                  <td class="mono ${c.wow_pct > 0 ? 'text-crimson' : 'text-emerald'}">${c.wow_pct > 0 ? '+' : ''}${c.wow_pct}%</td>
                  <td style="font-size:12px;">${c.market_low}<br/><span style="color:var(--ink-muted);">${c.market_high}</span></td>
                  <td>
                    <div class="mono" style="font-size:11px;margin-bottom:2px;">${c.voter_sensitivity}/100 · ${c.status}</div>
                    <div class="bar-track"><div class="bar-fill" style="width:${c.voter_sensitivity}%;background:${c.voter_sensitivity >= 88 ? 'var(--signal-crimson)' : 'var(--civic-navy)'};"></div></div>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Anatomi Ketimpangan APBD Kota Malang 2026</h2>
            <p class="panel-desc">Data SIKD DJPK Kemenkeu &amp; Evaluasi Fraksi DPRD Kota Malang (2025–2026).</p>
          </div>
        </div>
        ${barRow('Belanja Operasional (Pegawai, Barang & Jasa)', 91.5, 'var(--signal-crimson)')}
        ${barRow('Realisasi Belanja Modal TA 2025 (Infrastruktur Baru)', 8.54, 'var(--civic-amber)')}
        ${barRow('Target Minimum Belanja Modal Dorongan DPRD', 15.0, 'var(--civic-emerald)')}
        <div class="callout warn" style="margin-top:14px;">
          <strong>Insight Ekonom-Politik:</strong> Dengan total APBD Rp 2,63 Triliun namun belanja modal di bawah 9%, Pemkot memiliki ruang fiskal terbatas untuk membiayai sekaligus <em>Rp 50 Jt/RT</em> (±Rp 214 M/tahun), <em>revitalisasi Pasar Besar</em>, dan <em>drainase 298 titik banjir</em> tanpa realokasi belanja operasional atau skema KPBU/APBN.
        </div>
      </div>
    </div>
  `;
}

function renderSNATab() {
  const platSet = new Set(state.selectedPlatforms);
  const byPlatformAll = BUNDLE.social_feed.filter((f) => platSet.has(f.platform));
  const byTopic = byPlatformAll.filter((f) => state.selectedTopic === 'ALL' || f.topic === state.selectedTopic);
  const feedFiltered = byTopic.filter((f) => !(state.hideBuzzer && !f.organic));

  const totalEng = feedFiltered.reduce((s, f) => s + f.engagement, 0);
  const rawSent = byTopic.length ? Math.round((byTopic.reduce((s, f) => s + f.sentiment, 0) / byTopic.length) * 100) : 0;
  const orgItems = byTopic.filter((f) => f.organic);
  const orgSent = orgItems.length ? Math.round((orgItems.reduce((s, f) => s + f.sentiment, 0) / orgItems.length) * 100) : 0;
  const cibCount = byTopic.filter((f) => !f.organic).length;
  const cibPct = byTopic.length ? Math.round((cibCount / byTopic.length) * 100) : 0;

  // Topic share of voice within selected platforms
  const topicCounts = {};
  feedFiltered.forEach((f) => { topicCounts[f.topic] = (topicCounts[f.topic] || 0) + f.engagement; });
  const topTopicEntry = Object.entries(topicCounts).sort((a, b) => b[1] - a[1])[0];

  // Cross-platform comparison across all 7 channels
  const platStats = ALL_PLATFORMS.map((pl) => {
    const items = BUNDLE.social_feed.filter((f) => f.platform === pl);
    const org = items.filter((f) => f.organic);
    const eng = items.reduce((s, f) => s + f.engagement, 0);
    const avgOrg = org.length ? Math.round((org.reduce((s, f) => s + f.sentiment, 0) / org.length) * 100) : 0;
    const cib = items.length ? Math.round(((items.length - org.length) / items.length) * 100) : 0;
    return { pl, count: items.length, eng, avgOrg, cib, active: platSet.has(pl) };
  });

  // Dynamic strategic insight based on selected sources
  let sourceInsightHtml = '';
  if (state.selectedPlatforms.length === 1) {
    const pName = state.selectedPlatforms[0];
    const prof = BUNDLE.platform_profiles[pName];
    sourceInsightHtml = `
      <strong>Analisa Spesifik Kanal ${pName}:</strong><br />
      • <strong>Audiens Utama:</strong> ${prof.audience}<br />
      • <strong>Kekuatan Kanal:</strong> ${prof.strength}<br />
      • <strong>Risiko:</strong> ${prof.risk}<br />
      • <strong>Rekomendasi Aksi:</strong> ${prof.tactic}
    `;
  } else {
    const activeNames = state.selectedPlatforms.length === ALL_PLATFORMS.length ? 'Semua 7 Sumber (Berita + X + FB + Threads + IG + TikTok)' : state.selectedPlatforms.join(', ');
    const highestEngPl = [...platStats].filter((p) => p.active).sort((a, b) => b.eng - a.eng)[0];
    const mostCritPl = [...platStats].filter((p) => p.active).sort((a, b) => a.avgOrg - b.avgOrg)[0];
    sourceInsightHtml = `
      <strong>Analisa Lintas Sumber Aktif (${activeNames}):</strong><br />
      • Volume engagement terbesar berasal dari <strong>${highestEngPl?.pl || '-'}</strong> (${FMT.format(highestEngPl?.eng || 0)} interaksi) dengan topik paling dominan: <strong>${topTopicEntry ? topTopicEntry[0] : '-'}</strong>.<br />
      • Sentimen organik paling kritis muncul di <strong>${mostCritPl?.pl || '-'}</strong> (skor <span class="mono">${mostCritPl?.avgOrg}</span>), sementara kontaminasi buzzer/CIB pada filter aktif tercatat <strong>${cibPct}%</strong> (tertinggi di X).<br />
      • <strong>Strategi Multi-Kanal:</strong> Gunakan <em>Berita Mainstream &amp; X/Threads</em> untuk serangan data APBD 8,54%, <em>TikTok &amp; Instagram</em> untuk bukti visual banjir Suhat &amp; harga cabai, serta <em>Facebook Grup Warga</em> untuk menyapa RT/RW soal Rp 50 jt/RT &amp; seragam gratis.
    `;
  }

  const selNode = BUNDLE.sna.nodes.find((n) => n.id === state.selectedSnaNode) || BUNDLE.sna.nodes[0];
  const ruleRes = classifyMalangText(state.ruleTestText, state.rules);
  const allTopics = ['ALL', ...Array.from(new Set(BUNDLE.social_feed.map((f) => f.topic)))];

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Multi-Source Social Media &amp; News Analyzer (7 Kanal Aktif)</h2>
          <p class="panel-desc">Filter percakapan berdasarkan sumber (Berita Mainstream, Berita Lokal, X, Facebook, Threads, Instagram, TikTok) untuk melihat analisa sentimen organik, buzzer &amp; strategi kanal.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <select id="topicFilterSel" aria-label="Filter Topik">
            ${allTopics.map((t) => `<option value="${t}" ${state.selectedTopic === t ? 'selected' : ''}>${t === 'ALL' ? 'Semua Topik' : t}</option>`).join('')}
          </select>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="hideBuzzerCheck" ${state.hideBuzzer ? 'checked' : ''} />
            Filter Anti-Buzzer (Organik Saja)
          </label>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;">
        <button type="button" class="btn ${state.selectedPlatforms.length === ALL_PLATFORMS.length ? 'btn-primary' : ''}" id="selectAllPlatBtn">Semua 7 Sumber (${BUNDLE.social_feed.length})</button>
        ${ALL_PLATFORMS.map((pl) => {
          const on = platSet.has(pl);
          const cnt = BUNDLE.social_feed.filter((f) => f.platform === pl).length;
          return `<button type="button" class="party-toggle ${on ? 'checked' : ''}" data-platfilter="${pl}">${pl} (${cnt})</button>`;
        }).join('')}
      </div>

      <div class="kpi-strip" style="margin-bottom:14px;">
        <div class="kpi-card">
          <div class="kpi-label">Item Terfilter / Engagement</div>
          <div class="kpi-value" style="font-size:18px;">${feedFiltered.length} / ${FMT.format(totalEng)}</div>
          <div class="kpi-foot">${state.selectedPlatforms.length} sumber aktif</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sentimen Mentah (vs Organik)</div>
          <div class="kpi-value ${orgSent < 0 ? 'text-crimson' : 'text-emerald'}" style="font-size:18px;">${rawSent > 0 ? '+' : ''}${rawSent} → ${orgSent > 0 ? '+' : ''}${orgSent}</div>
          <div class="kpi-foot">Organik lebih jujur tanpa buzzer</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Kontaminasi Buzzer (CIB)</div>
          <div class="kpi-value ${cibPct >= 15 ? 'text-crimson' : 'text-emerald'}" style="font-size:18px;">${cibPct}%</div>
          <div class="kpi-foot">${cibCount} dari ${byTopic.length} item terindikasi CIB</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Topik Terpanas di Filter Ini</div>
          <div class="kpi-value" style="font-size:14px;line-height:1.3;">${topTopicEntry ? topTopicEntry[0] : 'Tidak ada data'}</div>
          <div class="kpi-foot">${topTopicEntry ? FMT.format(topTopicEntry[1]) + ' engagement' : '-'}</div>
        </div>
      </div>

      <div class="callout" style="margin-bottom:14px;">${sourceInsightHtml}</div>

      <div class="kpi-label" style="margin-bottom:6px;">Komparasi Lintas 7 Sumber (Klik baris untuk fokus 1 sumber)</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Sumber / Platform</th><th>Item</th><th>Total Engagement</th><th>Sentimen Organik</th><th>Buzzer (CIB)</th><th>Audiens Utama</th></tr></thead>
          <tbody>
            ${platStats
              .map(
                (ps) => `<tr data-focusplat="${ps.pl}" style="cursor:pointer;${ps.active ? '' : 'opacity:0.45;'}">
                <td><strong>${ps.pl}</strong> ${ps.active ? '<span class="badge badge-navy">Aktif</span>' : ''}</td>
                <td class="mono">${ps.count}</td>
                <td class="mono"><strong>${FMT.format(ps.eng)}</strong></td>
                <td class="mono ${ps.avgOrg < 0 ? 'text-crimson' : 'text-emerald'}"><strong>${ps.avgOrg > 0 ? '+' : ''}${ps.avgOrg}</strong></td>
                <td class="mono ${ps.cib > 20 ? 'text-crimson' : 'text-emerald'}">${ps.cib}%</td>
                <td style="font-size:12px;color:var(--ink-secondary);">${BUNDLE.platform_profiles[ps.pl].audience}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Spider Web — Social Network Analysis (SNA) Kota Malang</h2>
            <p class="panel-desc">Klik node untuk melihat koneksi langsung, <em>Betweenness Centrality</em>, dan <em>PageRank</em>. Garis putus merah = indikasi amplifikasi buzzer (CIB ≥ 0,65).</p>
          </div>
        </div>

        <div class="sna-canvas-wrap">
          <canvas id="snaCanvas"></canvas>
        </div>

        <div class="callout" style="margin-top:12px;">
          <strong>Inspeksi Node Terpilih — ${selNode.label}</strong> (${selNode.cluster} · ${selNode.type})<br />
          Reach Score: <span class="mono">${selNode.reach}/100</span> · Weighted Degree: <span class="mono">${selNode.weighted_degree}</span> ·
          Betweenness: <span class="mono">${selNode.betweenness}</span> · CIB Buzzer Score: <span class="mono ${selNode.is_coordinated_amplifier ? 'text-crimson' : 'text-emerald'}">${selNode.cib_score}</span>
        </div>
      </div>

      <div>
        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Rules Engine &amp; Live Text Classifier</h2>
              <p class="panel-desc">Uji teks berita/post X/Threads/TikTok/IG/FB secara langsung terhadap aturan pemantauan Malang.</p>
            </div>
          </div>

          <textarea id="ruleTestInput" rows="3" style="width:100%;margin-bottom:8px;">${state.ruleTestText}</textarea>
          <div id="ruleTestResult" class="callout ${ruleRes.sentiment < 0 ? 'warn' : 'good'}" style="margin-bottom:14px;">
            <strong>Topik Terdeteksi:</strong> ${ruleRes.primaryTopic} ·
            <strong>Sentimen:</strong> <span class="mono">${ruleRes.sentiment}</span> ·
            <strong>Estimasi CIB/Buzzer:</strong> <span class="mono">${ruleRes.cib}</span><br />
            <span style="font-size:11.5px;">Kata kunci pemicu: ${ruleRes.matched.map((m) => `${m.topic} [${m.hits.join(', ')}]`).join(' · ') || 'Tidak ada rule aktif yang cocok'}</span>
          </div>

          <div class="kpi-label" style="margin-bottom:6px;">Toggle Aturan Pemantauan Aktif (${state.rules.filter((r) => r.active).length}/${state.rules.length})</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${state.rules
              .map(
                (r) => `<button type="button" class="party-toggle ${r.active ? 'checked' : ''}" data-rule="${r.id}">${r.topic} (×${r.weight})</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h3 class="panel-title">Aliran Berita &amp; Percakapan Terfilter (${feedFiltered.length} item)</h3>
            </div>
          </div>
          <div class="table-wrap" style="max-height:420px;overflow-y:auto;">
            <table>
              <thead><tr><th>Platform &amp; Akun</th><th>Konten &amp; Tag</th><th>Sentimen</th></tr></thead>
              <tbody>
                ${feedFiltered
                  .map(
                    (f) => `<tr>
                    <td style="white-space:nowrap;">
                      <span class="badge badge-navy">${f.platform}</span><br />
                      <strong style="font-size:12px;">${f.source}</strong><br />
                      <span class="panel-desc">${f.date} · ${FMT.format(f.engagement)} eng</span>
                    </td>
                    <td>
                      <div>${f.text}</div>
                      <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
                        <span class="badge badge-amber">${f.topic}</span>
                        ${!f.organic ? '<span class="badge badge-crimson">Buzzer/CIB</span>' : '<span class="badge badge-emerald">Organik</span>'}
                      </div>
                    </td>
                    <td class="mono ${f.sentiment < 0 ? 'text-crimson' : 'text-emerald'}"><strong>${f.sentiment > 0 ? '+' : ''}${f.sentiment}</strong></td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderKOLTab() {
  const categories = ['ALL', 'Eksekutif / Petahana', 'Elit Legislatif & Partai', 'Tokoh & Oposisi', 'Influencer, Media & Komunitas'];
  const list = BUNDLE.kols.filter((k) => {
    if (state.kolFilter === 'ALL') return true;
    if (state.kolFilter === 'Eksekutif / Petahana') return k.category.includes('Eksekutif');
    if (state.kolFilter === 'Elit Legislatif & Partai') return k.category.includes('Elit');
    if (state.kolFilter === 'Tokoh & Oposisi') return k.category.includes('Tokoh');
    return k.category.includes('Influencer') || k.category.includes('KOL');
  });

  return `
    <div class="panel">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Profiling KOL, Tokoh Politik Lokal &amp; Peta Afiliasi Kota Malang</h2>
          <p class="panel-desc">Database tokoh struktural partai (update kepengurusan 2025–2026), pimpinan DPRD, eks paslon, ormas, media warga &amp; influencer lokal.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${categories
            .map((c) => `<button type="button" class="btn ${state.kolFilter === c ? 'btn-primary' : ''}" data-kolfilter="${c}">${c === 'ALL' ? 'Semua (16)' : c}</button>`)
            .join('')}
        </div>
      </div>

      <div class="grid-3">
        ${list
          .map((k) => {
            const stClass = k.stance.includes('Petahana') ? 'badge-amber' : k.stance.includes('Oposisi') ? 'badge-crimson' : 'badge-emerald';
            return `<article class="kpi-card" style="display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                  <div class="kpi-label">${k.category}</div>
                  <h3 style="margin:2px 0 0;font-size:15px;color:var(--civic-navy);">${k.name}</h3>
                </div>
                <span class="badge ${stClass} mono">${k.influence_score}/100</span>
              </div>
              <div style="font-size:12px;">
                <strong>Partai / Entitas:</strong> ${k.party}<br />
                <strong>Jabatan:</strong> ${k.position}<br />
                <strong>Basis Wilayah:</strong> ${k.base_district} · <span class="mono">${k.votes_2024}</span>
              </div>
              <div style="font-size:12px;color:var(--ink-secondary);padding-top:6px;border-top:1px solid var(--border);">
                <strong>Afiliasi:</strong> ${k.affiliation}
              </div>
              <div style="font-size:12px;background:var(--surface-subtle);padding:8px 10px;border-radius:6px;margin-top:auto;">
                <strong>Catatan Strategis:</strong> ${k.strategic_note}
              </div>
            </article>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderDebateTab() {
  const dist = BUNDLE.districts.find((d) => d.id === state.debateDistrict) || BUNDLE.districts[4];
  const isChallenger = state.debateRole === 'challenger';
  const sortedByGap = [...BUNDLE.incumbent_promises].sort((a, b) => a.delivery_score - b.delivery_score);
  const topAttacks = sortedByGap.slice(0, 3);
  const trapTopics = [...BUNDLE.incumbent_promises].sort((a, b) => b.delivery_score - a.delivery_score).slice(0, 2);

  return `
    <div class="panel" style="margin-bottom:16px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Debate &amp; Micro-Targeting Warbook (Signaling Game Framework)</h2>
          <p class="panel-desc">Menyusun amunisi debat faktual tanpa risiko <em>backfire</em> serta pesan kampanye terkalibrasi per aliran sosiologis &amp; demografi wilayah.</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <select id="debateDistSelect">
            ${BUNDLE.districts.map((d) => `<option value="${d.id}" ${d.id === state.debateDistrict ? 'selected' : ''}>Target Wilayah: ${d.name} (${d.dapil})</option>`).join('')}
          </select>
          <select id="debateRoleSelect">
            <option value="challenger" ${isChallenger ? 'selected' : ''}>Posisi: Penantang / Caleg Oposisi</option>
            <option value="incumbent" ${!isChallenger ? 'selected' : ''}>Posisi: Petahana / Koalisi Pendukung</option>
          </select>
        </div>
      </div>

      <div class="grid-equal">
        <div>
          <div class="kpi-label" style="margin-bottom:8px;">${isChallenger ? 'Top 3 Amunisi Serangan Berbasis Data (High Fact-Score, Low Backfire)' : 'Top 2 Etalase Kinerja & Counter-Attack Berbasis Data'}</div>
          ${(isChallenger ? topAttacks : trapTopics)
            .map(
              (p, i) => `
            <div class="kpi-card" style="margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <strong>#${i + 1} · ${p.promise}</strong>
                <span class="badge ${isChallenger ? 'badge-crimson' : 'badge-emerald'} mono">Skor ${p.delivery_score}%</span>
              </div>
              <p style="margin:0 0 6px;font-size:12.5px;color:var(--ink-secondary);"><strong>Fakta Verifikatif:</strong> ${p.real_data}</p>
              <p style="margin:0;font-size:12.5px;"><strong>Skrip Panggung:</strong> ${isChallenger ? p.debate_angle : p.defend_angle}</p>
            </div>`
            )
            .join('')}
        </div>

        <div>
          <div class="kpi-label" style="margin-bottom:8px;">${isChallenger ? 'Topik Jebakan (Hindari Serangan Frontal — Risiko Backfire!)' : 'Titik Rawan Serangan Lawan & Mitigasi Defensif'}</div>
          ${(isChallenger ? trapTopics : topAttacks.slice(0, 2))
            .map(
              (p) => `
            <div class="callout warn" style="margin-bottom:10px;">
              <strong>${p.promise} (Delivery ${p.delivery_score}%)</strong><br />
              ${isChallenger ? p.debate_angle : p.defend_angle}
            </div>`
            )
            .join('')}

          <div class="kpi-label" style="margin:14px 0 8px;">Micro-Targeting Pesan untuk Kec. ${dist.name} (${dist.dapil})</div>
          <div class="kpi-card">
            <div style="font-size:12.5px;display:flex;flex-direction:column;gap:8px;">
              <div><strong>Segmen Gen Z &amp; Urban (${dist.aliran.urban_pragmatis}%):</strong> Bawa data rasio belanja modal 8,54% vs 298 titik banjir &amp; tawarkan dashboard transparansi APBD terbuka + transportasi publik terintegrasi.</div>
              <div><strong>Segmen Nahdliyin &amp; Akar Rumput (${dist.aliran.nahdliyin}%):</strong> Fokus kepastian verifikasi dana Rp 50 jt/RT tanpa birokrasi berbelit, perluasan kuota seragam gratis, dan stabilisasi harga beras/MinyaKita di pasar rakyat.</div>
              <div><strong>Segmen Nasionalis &amp; Pekerja (${dist.aliran.nasionalis}%):</strong> Tekankan revitalisasi Pasar Besar tanpa menggusur pedagang kecil, pengawalan UMK 2027 Rp 4,008 juta, serta perlindungan UMKM lokal.</div>
              <div><strong>Segmen Santri Modernis &amp; Menengah (${dist.aliran.santri_modernis}%):</strong> Dorong tata kelola birokrasi bersih, layanan pendidikan/kesehatan unggul, dan ekosistem ekonomi kreatif halal/modern.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderApp() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const app = document.getElementById('app');
  const tabs = [
    { id: 'atlas', label: '1. Peta, Demografi & RW/RT' },
    { id: 'simulator', label: state.mode === 'pilkada' ? '2. Simulator & Game Theory' : '2. Sainte-Laguë & Dapil' },
    { id: 'incumbent', label: '3. Audit Petahana & Pasar' },
    { id: 'sna', label: '4. Sosmed 7-Kanal & SNA' },
    { id: 'kol', label: '5. Profil KOL & Elit Lokal' },
    { id: 'debate', label: '6. Debate Warbook' },
  ];

  const tierBannerHtml =
    state.tier === 'public'
      ? `<div class="tier-banner">
          <p><strong>Mode Publik (Lead Magnet Viral ala Threads):</strong> Publik dapat menguji simulasi Kota Malang berbasis data terbuka BPS/KPU. Modul audit mendalam, upload RT/RW &amp; Multi-Source Sosmed/SNA adalah pintu <em>upsell</em> ke <strong>Exclusive War Room</strong>.</p>
          <button class="btn" id="switchToProBtn">Buka Akses War Room Pro →</button>
        </div>`
      : '';

  let contentHtml = '';
  if (state.tab === 'atlas') contentHtml = renderAtlasTab();
  else if (state.tab === 'simulator') contentHtml = renderSimulatorTab();
  else if (state.tab === 'incumbent') contentHtml = renderIncumbentTab();
  else if (state.tab === 'sna') contentHtml = renderSNATab();
  else if (state.tab === 'kol') contentHtml = renderKOLTab();
  else contentHtml = renderDebateTab();

  app.innerHTML = `
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand">
          <h1>PoliStrat Intelligence</h1>
          <span class="brand-sub">Pilot: Kota Malang (Jawa Timur) · Data Riil 2024–2026</span>
        </div>
        <div class="controls-cluster">
          <div class="segmented" role="group" aria-label="Mode Kontestasi">
            <button type="button" class="${state.mode === 'pilkada' ? 'active' : ''}" data-mode="pilkada">Mode Pilkada (Pilwali)</button>
            <button type="button" class="${state.mode === 'pileg' ? 'active' : ''}" data-mode="pileg">Mode Pileg (DPR/DPRD)</button>
          </div>
          <div class="segmented" role="group" aria-label="Tier Produk">
            <button type="button" class="${state.tier === 'warroom' ? 'active' : ''}" data-tier="warroom">War Room (Pro)</button>
            <button type="button" class="${state.tier === 'public' ? 'active' : ''}" data-tier="public">Public Simulator</button>
          </div>
          <div class="segmented" role="group" aria-label="Tampilan Display">
            <button type="button" class="${state.theme === 'bright' ? 'active' : ''}" data-theme-toggle="bright" title="Mode Terang (Bright)">☀ Bright</button>
            <button type="button" class="${state.theme === 'dark' ? 'active' : ''}" data-theme-toggle="dark" title="Mode Gelap (Dark)">☾ Dark</button>
          </div>
        </div>
      </div>
    </header>

    <nav class="nav-bar" aria-label="Modul Utama">
      <div class="nav-inner">
        ${tabs.map((t) => `<button type="button" class="nav-tab ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
    </nav>

    <main class="workspace">
      ${tierBannerHtml}
      ${renderTopKPIs()}
      ${contentHtml}
    </main>
  `;

  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.onclick = () => {
      state.theme = btn.dataset.themeToggle === 'dark' ? 'dark' : 'bright';
      try { localStorage.setItem('polistrat_theme', state.theme); } catch (_) {}
      document.documentElement.setAttribute('data-theme', state.theme);
      renderApp();
    };
  });
  document.querySelectorAll('[data-mode]').forEach((btn) => { btn.onclick = () => { state.mode = btn.dataset.mode; renderApp(); }; });
  document.querySelectorAll('[data-tier]').forEach((btn) => {
    btn.onclick = () => { state.tier = btn.dataset.tier; if (state.tier === 'public') state.tab = 'simulator'; renderApp(); };
  });
  const proBtn = document.getElementById('switchToProBtn');
  if (proBtn) proBtn.onclick = () => { state.tier = 'warroom'; renderApp(); };
  document.querySelectorAll('[data-tab]').forEach((btn) => { btn.onclick = () => { state.tab = btn.dataset.tab; renderApp(); }; });

  // Atlas & Demographics
  const mapLayerSel = document.getElementById('mapLayerSelect');
  if (mapLayerSel) mapLayerSel.onchange = (e) => { state.mapLayer = e.target.value; renderApp(); };
  document.querySelectorAll('[data-demoscope]').forEach((btn) => { btn.onclick = () => { state.demoScope = btn.dataset.demoscope; renderApp(); }; });

  const tooltip = document.getElementById('mapTooltip');
  const stage = document.getElementById('mapStage');
  document.querySelectorAll('.kel-poly').forEach((poly) => {
    const name = poly.dataset.kel;
    const feat = BUNDLE.geo.features.find((f) => f.name === name);
    poly.onclick = () => { state.selectedKel = name; state.demoScope = 'district'; renderApp(); };
    poly.onmousemove = (e) => {
      if (!tooltip || !stage || !feat) return;
      const rect = stage.getBoundingClientRect();
      tooltip.style.display = 'block';
      tooltip.style.left = `${Math.min(rect.width - 230, Math.max(8, e.clientX - rect.left + 12))}px`;
      tooltip.style.top = `${Math.max(8, e.clientY - rect.top - 10)}px`;
      tooltip.innerHTML = `<strong>Kel. ${feat.name}</strong> (${feat.kecamatan})<br/>Penduduk: ${FMT.format(feat.pop_2026)} · DPT: ${FMT.format(feat.dpt_est)}<br/>${feat.rw_count} RW / ${feat.rt_count} RT · ${feat.tps_count} TPS`;
    };
    poly.onmouseleave = () => { if (tooltip) tooltip.style.display = 'none'; };
  });

  const ingestCsvText = (text) => {
    const res = parseAndSanitizeCSV(text);
    if (!res.ok) state.uploadNotice = `Gagal: ${res.error}`;
    else {
      const grouped = {};
      for (const r of res.records) { grouped[r.kelurahan] = grouped[r.kelurahan] || []; grouped[r.kelurahan].push(r); }
      state.uploadedRwRt = grouped;
      state.selectedKel = res.records[0].kelurahan;
      state.uploadNotice = `Berhasil mengunggah ${res.count} baris TPS/RT/RW! UU PDP Guard menghapus kolom PII: [${res.scrubbed.join(', ') || 'tidak ada PII'}].`;
    }
    renderApp();
  };
  const sampleBtn = document.getElementById('loadSampleCsvBtn');
  if (sampleBtn) sampleBtn.onclick = () => ingestCsvText(SAMPLE_CSV);
  const fileInput = document.getElementById('csvFileInput');
  if (fileInput) fileInput.onchange = (e) => { const file = e.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => ingestCsvText(String(reader.result || '')); reader.readAsText(file); };

  // Simulator & Customizable Weights (Pilkada)
  document.querySelectorAll('[data-platform]').forEach((inp) => { inp.oninput = (e) => { state.platform[inp.dataset.platform] = Number(e.target.value); renderApp(); }; });
  const awSl = document.getElementById('sl_awareness'); if (awSl) awSl.oninput = (e) => { state.awareness = Number(e.target.value); renderApp(); };
  const wSp = document.getElementById('w_spatial'); if (wSp) wSp.oninput = (e) => { state.spatialBeta = Number(e.target.value); renderApp(); };
  const wRe = document.getElementById('w_retro'); if (wRe) wRe.oninput = (e) => { state.incGap = Number(e.target.value); renderApp(); };
  const wAw = document.getElementById('w_aware'); if (wAw) wAw.oninput = (e) => { state.awarenessBeta = Number(e.target.value); renderApp(); };
  document.querySelectorAll('[data-issmult]').forEach((inp) => { inp.oninput = (e) => { state.issueMults[inp.dataset.issmult] = Number(e.target.value); renderApp(); }; });
  const rSp = document.getElementById('resetSpatialWeightsBtn');
  if (rSp) rSp.onclick = () => { state.spatialBeta = DEFAULT_WEIGHTS.spatialBeta; state.incGap = DEFAULT_WEIGHTS.incGap; state.awarenessBeta = DEFAULT_WEIGHTS.awarenessBeta; state.issueMults = { ...DEFAULT_WEIGHTS.issueMults }; renderApp(); };

  const shareBtn = document.getElementById('toggleShareCardBtn'); if (shareBtn) shareBtn.onclick = () => { state.showShareCard = !state.showShareCard; renderApp(); };
  document.querySelectorAll('[data-blotto]').forEach((inp) => { inp.oninput = (e) => { state.blotto[inp.dataset.blotto] = Number(e.target.value); renderApp(); }; });
  const oppSel = document.getElementById('oppStratSelect'); if (oppSel) oppSel.onchange = (e) => { state.oppStrat = e.target.value; renderApp(); };
  const blR = document.getElementById('bl_r'); if (blR) blR.oninput = (e) => { state.contestExponent = Number(e.target.value); renderApp(); };
  const blSg = document.getElementById('bl_sg'); if (blSg) blSg.oninput = (e) => { state.swingGolputRatio = Number(e.target.value); renderApp(); };
  const blInc = document.getElementById('bl_inc'); if (blInc) blInc.oninput = (e) => { state.incumbentFloor = Number(e.target.value); renderApp(); };
  const rBl = document.getElementById('resetBlottoWeightsBtn');
  if (rBl) rBl.onclick = () => { state.contestExponent = DEFAULT_WEIGHTS.contestExponent; state.swingGolputRatio = DEFAULT_WEIGHTS.swingGolputRatio; state.incumbentFloor = DEFAULT_WEIGHTS.incumbentFloor; renderApp(); };
  const nashBtn = document.getElementById('applyNashBtn');
  if (nashBtn) nashBtn.onclick = () => {
    const bl = solveColonelBlotto(BUNDLE.districts, state.blotto, state.oppStrat, { contestExponent: state.contestExponent, swingGolputRatio: state.swingGolputRatio, incumbentFloor: state.incumbentFloor });
    state.blotto = { ...bl.nashBest };
    renderApp();
  };
  document.querySelectorAll('[data-coal]').forEach((btn) => {
    btn.onclick = () => { const p = btn.dataset.coal; state.coalition = state.coalition.includes(p) ? state.coalition.filter((x) => x !== p) : [...state.coalition, p]; renderApp(); };
  });

  // Pileg
  const dapilSel = document.getElementById('dapilSelect'); if (dapilSel) dapilSel.onchange = (e) => { state.dapilId = e.target.value; renderApp(); };
  const pPartySel = document.getElementById('pilegPartySelect'); if (pPartySel) pPartySel.onchange = (e) => { state.pilegParty = e.target.value; renderApp(); };
  const pDelta = document.getElementById('pilegDeltaSlider'); if (pDelta) pDelta.oninput = (e) => { state.pilegVoteDelta = Number(e.target.value); renderApp(); };
  const pPers = document.getElementById('personalVotesSlider'); if (pPers) pPers.oninput = (e) => { state.pilegPersonalVotes = Number(e.target.value); renderApp(); };
  const plTurn = document.getElementById('pl_turnout'); if (plTurn) plTurn.oninput = (e) => { state.pilegTurnoutScale = Number(e.target.value); renderApp(); };
  const plRiv = document.getElementById('pl_rival'); if (plRiv) plRiv.oninput = (e) => { state.pilegRivalStrength = Number(e.target.value); renderApp(); };
  const plCoat = document.getElementById('pl_coattail'); if (plCoat) plCoat.oninput = (e) => { state.pilegCoattail = Number(e.target.value); renderApp(); };

  // Sosmed 7-Source & SNA
  const allPBtn = document.getElementById('selectAllPlatBtn');
  if (allPBtn) allPBtn.onclick = () => { state.selectedPlatforms = [...ALL_PLATFORMS]; renderApp(); };
  document.querySelectorAll('[data-platfilter]').forEach((btn) => {
    btn.onclick = () => {
      const pl = btn.dataset.platfilter;
      if (state.selectedPlatforms.includes(pl)) {
        if (state.selectedPlatforms.length > 1) state.selectedPlatforms = state.selectedPlatforms.filter((x) => x !== pl);
      } else {
        state.selectedPlatforms = [...state.selectedPlatforms, pl];
      }
      renderApp();
    };
  });
  document.querySelectorAll('[data-focusplat]').forEach((tr) => {
    tr.onclick = () => { state.selectedPlatforms = [tr.dataset.focusplat]; renderApp(); };
  });
  const topSel = document.getElementById('topicFilterSel'); if (topSel) topSel.onchange = (e) => { state.selectedTopic = e.target.value; renderApp(); };

  const snaCanvas = document.getElementById('snaCanvas');
  if (snaCanvas) {
    renderSNACanvas(snaCanvas, BUNDLE.sna, {
      hideBuzzer: state.hideBuzzer,
      selectedId: state.selectedSnaNode,
      dark: state.theme === 'dark',
      onSelect: (id) => { state.selectedSnaNode = id; renderApp(); },
    });
  }
  const buzzCheck = document.getElementById('hideBuzzerCheck'); if (buzzCheck) buzzCheck.onchange = (e) => { state.hideBuzzer = e.target.checked; renderApp(); };
  const ruleInp = document.getElementById('ruleTestInput');
  if (ruleInp) {
    ruleInp.oninput = (e) => {
      state.ruleTestText = e.target.value;
      const box = document.getElementById('ruleTestResult');
      if (box) {
        const rr = classifyMalangText(state.ruleTestText, state.rules);
        box.className = `callout ${rr.sentiment < 0 ? 'warn' : 'good'}`;
        box.innerHTML = `<strong>Topik Terdeteksi:</strong> ${rr.primaryTopic} · <strong>Sentimen:</strong> <span class="mono">${rr.sentiment}</span> · <strong>Estimasi CIB/Buzzer:</strong> <span class="mono">${rr.cib}</span><br /><span style="font-size:11.5px;">Kata kunci pemicu: ${rr.matched.map((m) => `${m.topic} [${m.hits.join(', ')}]`).join(' · ') || 'Tidak ada rule aktif yang cocok'}</span>`;
      }
    };
  }
  document.querySelectorAll('[data-rule]').forEach((btn) => { btn.onclick = () => { const r = state.rules.find((x) => x.id === btn.dataset.rule); if (r) r.active = !r.active; renderApp(); }; });

  // KOL & Debate
  document.querySelectorAll('[data-kolfilter]').forEach((btn) => { btn.onclick = () => { state.kolFilter = btn.dataset.kolfilter; renderApp(); }; });
  const debDist = document.getElementById('debateDistSelect'); if (debDist) debDist.onchange = (e) => { state.debateDistrict = e.target.value; renderApp(); };
  const debRole = document.getElementById('debateRoleSelect'); if (debRole) debRole.onchange = (e) => { state.debateRole = e.target.value; renderApp(); };
}

renderApp();
