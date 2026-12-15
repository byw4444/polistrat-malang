import './styles.css';
import BUNDLE from './data/bootstrap_malang.json';
import {
  solveColonelBlotto,
  classifyMalangText,
  parseAndSanitizeCSV,
} from './engine.js';
import { renderSNACanvas } from './sna.js';
import { renderAtlasTab } from './tab_atlas.js';
import { renderWizardTab, derivePlatformFromAssessment } from './tab_wizard.js';
import { renderAuditTab } from './tab_audit.js';
import { renderSosmedTab, renderNewsModal, RULE_PRESETS } from './tab_sosmed.js';
import { renderKOLTab, renderDebateTab } from './tab_kol_debate.js';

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
  // Tab 1: Map, Highlights, Flood/Market Pins & Cross-Linked Demographics
  mapLayer: 'swing',
  showFloodPins: true,
  showMarketPins: false,
  selectedFloodPin: null,
  selectedKel: 'Mojolangu',
  demoScope: 'district',
  selectedDemoSlice: 'female',
  uploadedRwRt: {},
  uploadNotice: '',
  // Tab 2: 4-Step Interactive Game Theory Assessment Wizard
  wizStep: 1,
  wizSubmitted: false,
  wizRole: 'cawali',
  wizPersona: 'ekonom',
  wizPromises: ['pr_banjir', 'pr_pangan', 'pr_umkm'],
  wizFlagship: 'fl_drainase',
  wizResourceStyle: 'battleground',
  wizStance: 'oposisi_data',
  platform: { banjir: 88, pangan: 84, pasar_parkir: 80, dana_rt: 78, umkm_kerja: 86 },
  awareness: 70,
  spatialBeta: DEFAULT_WEIGHTS.spatialBeta,
  incGap: DEFAULT_WEIGHTS.incGap,
  awarenessBeta: DEFAULT_WEIGHTS.awarenessBeta,
  issueMults: { ...DEFAULT_WEIGHTS.issueMults },
  showShareCard: false,
  blotto: { klojen: 14, blimbing: 26, kedungkandang: 16, sukun: 16, lowokwaru: 28 },
  oppStrat: 'incumbent_defense',
  contestExponent: DEFAULT_WEIGHTS.contestExponent,
  swingGolputRatio: DEFAULT_WEIGHTS.swingGolputRatio,
  incumbentFloor: DEFAULT_WEIGHTS.incumbentFloor,
  coalition: ['PKB', 'PDI-P'],
  dapilId: 'lowokwaru',
  pilegParty: 'PDI-P',
  pilegVoteDelta: 2500,
  pilegPersonalVotes: 4200,
  pilegCoattail: DEFAULT_WEIGHTS.pilegCoattail,
  pilegTurnoutScale: DEFAULT_WEIGHTS.pilegTurnoutScale,
  pilegRivalStrength: DEFAULT_WEIGHTS.pilegRivalStrength,
  // Tab 3: Markets filter
  marketClassFilter: 'ALL',
  marketKecFilter: 'ALL',
  // Tab 4: Sosmed 7-Kanal, Media Tiers, Dual-Mode SNA & Rules
  selectedPlatforms: [...ALL_PLATFORMS],
  selectedMediaTier: 'ALL',
  selectedTopic: 'ALL',
  hideBuzzer: false,
  activeNewsId: null,
  snaViewMode: 'ecosystem', // 'ecosystem' | 'actors'
  snaTopicFilter: 'ALL',
  snaChannelFilter: 'ALL',
  selectedSnaNode: 'n_infomlg',
  rules: BUNDLE.monitoring_rules.map((r) => ({ ...r, keywords: [...r.keywords] })),
  ruleTestText: RULE_PRESETS[0].text,
  newRuleTopic: '',
  newRuleKeywords: '',
  // Tab 5: KOL filters
  kolFilter: 'ALL',
  kolPotentialFilter: 'ALL',
  kolSearch: '',
  // Tab 6: Real Debate Warbook
  debateDistrict: 'lowokwaru',
  debateRole: 'challenger',
  debateTopicId: 'deb1',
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
    if (hasFlood && dist.flood_hotspots >= 70) return isDark ? '#991b1b' : '#b91c1c';
    if (hasFlood) return isDark ? '#b45309' : '#dc2626';
    if (dist.flood_hotspots >= 50) return isDark ? '#475569' : '#f59e0b';
    return isDark ? '#1e293b' : '#94a3b8';
  }
  if (layer === 'party') {
    const entries = Object.entries(dist.pileg_votes_2024).sort((a, b) => b[1] - a[1]);
    return PARTY_COLORS[entries[0][0]] || '#475569';
  }
  if (feat.density_km2 >= 20000) return isDark ? '#0284c7' : '#13293d';
  if (feat.density_km2 >= 12000) return isDark ? '#1e4976' : '#2c5375';
  if (feat.density_km2 >= 7000) return isDark ? '#336699' : '#5c85a6';
  return isDark ? '#475569' : '#a8c2d6';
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
          <div class="kpi-foot">Belanja Modal vs Pegawai 43–49% (Rp 2,63T)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Titik Banjir BPBD</div>
          <div class="kpi-value text-crimson">${m.flood_hotspots_2025}</div>
          <div class="kpi-foot">Naik +63,7% · 39 titik 150cm (11 Des 2026)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Ekonomi, IPM &amp; TPT</div>
          <div class="kpi-value text-emerald">${m.gdp_growth_2025_pct}%</div>
          <div class="kpi-foot">IPM ${m.ipm_2025_score} · TPT ${m.tpt_2025_pct}% (Jatim 3,42%)</div>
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

function renderApp() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const app = document.getElementById('app');
  const tabs = [
    { id: 'atlas', label: '1. Peta, Demografi & RW/RT' },
    { id: 'simulator', label: '2. Asesmen & Game Theory' },
    { id: 'incumbent', label: '3. Audit LKPJ, APBD & Pasar' },
    { id: 'sna', label: '4. Sosmed 7-Kanal & SNA' },
    { id: 'kol', label: '5. Profil KOL & Elit Lokal' },
    { id: 'debate', label: '6. Debate Warbook (6 Tema)' },
  ];

  const tierBannerHtml =
    state.tier === 'public'
      ? `<div class="tier-banner">
          <p><strong>Mode Publik (Lead Magnet Viral ala Threads):</strong> Publik memainkan Asesmen Interaktif &amp; Game Theory Kota Malang berbasis data BPS/KPU. Modul Audit LKPJ, APBD, Sosmed/SNA &amp; Upload RW/RT adalah pintu <em>upsell</em> ke <strong>War Room Pro</strong>.</p>
          <button class="btn" id="switchToProBtn">Buka Akses War Room Pro →</button>
        </div>`
      : '';

  let contentHtml = '';
  if (state.tab === 'atlas') contentHtml = renderAtlasTab(BUNDLE, state, getKelColor);
  else if (state.tab === 'simulator') contentHtml = renderWizardTab(BUNDLE, state);
  else if (state.tab === 'incumbent') contentHtml = renderAuditTab(BUNDLE, state);
  else if (state.tab === 'sna') contentHtml = renderSosmedTab(BUNDLE, state);
  else if (state.tab === 'kol') contentHtml = renderKOLTab(BUNDLE, state);
  else contentHtml = renderDebateTab(BUNDLE, state);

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

    ${renderNewsModal(BUNDLE, state)}
  `;

  bindEvents();
}

function bindEvents() {
  // Header controls
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.onclick = () => {
      state.theme = btn.dataset.themeToggle === 'dark' ? 'dark' : 'bright';
      try { localStorage.setItem('polistrat_theme', state.theme); } catch (_) {}
      document.documentElement.setAttribute('data-theme', state.theme);
      renderApp();
    };
  });
  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.onclick = () => {
      state.mode = btn.dataset.mode;
      if (state.mode === 'pileg' && !['caleg', 'timses_caleg'].includes(state.wizRole)) state.wizRole = 'caleg';
      if (state.mode === 'pilkada' && !['cawali', 'timses_kada'].includes(state.wizRole)) state.wizRole = 'cawali';
      renderApp();
    };
  });
  document.querySelectorAll('[data-tier]').forEach((btn) => {
    btn.onclick = () => {
      state.tier = btn.dataset.tier;
      if (state.tier === 'public') state.tab = 'simulator';
      renderApp();
    };
  });
  const proBtn = document.getElementById('switchToProBtn');
  if (proBtn) proBtn.onclick = () => { state.tier = 'warroom'; renderApp(); };
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => { state.tab = btn.dataset.tab; renderApp(); };
  });

  // =========================================================================
  // TAB 1: ATLAS, HIGHLIGHTS, FLOOD/MARKET PINS & CROSS-LINKED DEMOGRAPHICS
  // =========================================================================
  const mapLayerSel = document.getElementById('mapLayerSelect');
  if (mapLayerSel) mapLayerSel.onchange = (e) => { state.mapLayer = e.target.value; renderApp(); };
  const flPinToggle = document.getElementById('toggleFloodPins');
  if (flPinToggle) flPinToggle.onchange = (e) => { state.showFloodPins = e.target.checked; renderApp(); };
  const mkPinToggle = document.getElementById('toggleMarketPins');
  if (mkPinToggle) mkPinToggle.onchange = (e) => { state.showMarketPins = e.target.checked; renderApp(); };
  document.querySelectorAll('[data-demoscope]').forEach((btn) => {
    btn.onclick = () => { state.demoScope = btn.dataset.demoscope; renderApp(); };
  });
  document.querySelectorAll('[data-demo-slice]').forEach((el) => {
    el.onclick = () => { state.selectedDemoSlice = el.dataset.demoSlice; renderApp(); };
  });

  // Cross-link jumps from Demographics & Spatial Highlights
  document.querySelectorAll('[data-jump-kel]').forEach((btn) => {
    btn.onclick = () => {
      state.selectedKel = btn.dataset.jumpKel;
      state.demoScope = 'district';
      state.tab = 'atlas';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-jump-sosmed]').forEach((btn) => {
    btn.onclick = () => {
      state.selectedPlatforms = [btn.dataset.jumpSosmed];
      state.tab = 'sna';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-jump-kol]').forEach((btn) => {
    btn.onclick = () => {
      state.kolFilter = btn.dataset.jumpKol;
      state.tab = 'kol';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-jump-debate]').forEach((btn) => {
    btn.onclick = () => {
      state.debateTopicId = btn.dataset.jumpDebate;
      state.tab = 'debate';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  // Map polygon hover + click
  const tooltip = document.getElementById('mapTooltip');
  const stage = document.getElementById('mapStage');
  const showMapTip = (e, html) => {
    if (!tooltip || !stage) return;
    const rect = stage.getBoundingClientRect();
    tooltip.style.display = 'block';
    tooltip.style.left = `${Math.min(rect.width - 250, Math.max(8, e.clientX - rect.left + 12))}px`;
    tooltip.style.top = `${Math.max(8, e.clientY - rect.top - 10)}px`;
    tooltip.innerHTML = html;
  };
  const hideMapTip = () => { if (tooltip) tooltip.style.display = 'none'; };

  document.querySelectorAll('.kel-poly').forEach((poly) => {
    const name = poly.dataset.kel;
    const feat = BUNDLE.geo.features.find((f) => f.name === name);
    poly.onclick = () => { state.selectedKel = name; state.demoScope = 'district'; renderApp(); };
    poly.onmousemove = (e) => {
      if (!feat) return;
      showMapTip(e, `<strong>Kel. ${feat.name}</strong> (${feat.kecamatan})<br/>Penduduk: ${FMT.format(feat.pop_2026)} · Luas: ${feat.area_km2} km²<br/>Kepadatan: ${FMT.format(feat.density_km2)}/km² · ${feat.rw_count} RW / ${feat.rt_count} RT`);
    };
    poly.onmouseleave = hideMapTip;
  });

  // BPBD Flood Pin Hover (Exact Street Detail!) + Click
  document.querySelectorAll('[data-flood-pin]').forEach((pin) => {
    const fl = BUNDLE.flood_pins.find((x) => x.id === pin.dataset.floodPin);
    if (!fl) return;
    pin.onmousemove = (e) => {
      e.stopPropagation();
      showMapTip(e, `<strong style="color:#fca5a5;">🔴 BANJIR BPBD: ${fl.street}</strong><br/>Kel. ${fl.kelurahan} (${fl.kecamatan})<br/>Tinggi: <strong>${fl.depth_cm}</strong> · ${fl.freq}<br/><span style="color:#cbd5e1;">Klik pin untuk detail teknis &amp; status</span>`);
    };
    pin.onmouseleave = hideMapTip;
    pin.onclick = (e) => {
      e.stopPropagation();
      state.selectedFloodPin = fl.id;
      state.selectedKel = fl.kelurahan;
      renderApp();
    };
  });

  // Market Pin Hover + Click
  document.querySelectorAll('[data-market-pin]').forEach((pin) => {
    const mk = BUNDLE.traditional_markets.find((x) => x.id === pin.dataset.marketPin);
    if (!mk) return;
    pin.onmousemove = (e) => {
      e.stopPropagation();
      showMapTip(e, `<strong style="color:#5eead4;">◆ ${mk.name}</strong><br/>${mk.market_class} · ${mk.street}<br/>Pedagang: ${FMT.format(mk.traders)} · Layanan: ~${FMT.format(mk.served_pop)} jiwa`);
    };
    pin.onmouseleave = hideMapTip;
    pin.onclick = (e) => {
      e.stopPropagation();
      state.selectedKel = mk.kelurahan;
      renderApp();
    };
  });

  // CSV RW/RT upload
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

  // =========================================================================
  // TAB 2: 4-STEP INTERACTIVE GAME THEORY ASSESSMENT WIZARD
  // =========================================================================
  document.querySelectorAll('[data-wiz-step]').forEach((btn) => {
    btn.onclick = () => {
      const n = Number(btn.dataset.wizStep);
      if (n === 4 && !state.wizSubmitted) return;
      state.wizStep = n;
      renderApp();
    };
  });
  document.querySelectorAll('[data-wiz-next]').forEach((btn) => {
    btn.onclick = () => {
      state.wizStep = Number(btn.dataset.wizNext);
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
  document.querySelectorAll('[data-wiz-role]').forEach((btn) => {
    btn.onclick = () => {
      state.wizRole = btn.dataset.wizRole;
      const roleObj = BUNDLE.wizard_config.roles.find((r) => r.id === state.wizRole);
      if (roleObj) state.mode = roleObj.mode;
      renderApp();
    };
  });
  document.querySelectorAll('[data-wiz-persona]').forEach((btn) => {
    btn.onclick = () => { state.wizPersona = btn.dataset.wizPersona; renderApp(); };
  });
  const wizAw = document.getElementById('wizAwSlider');
  if (wizAw) wizAw.oninput = (e) => { state.awareness = Number(e.target.value); renderApp(); };
  document.querySelectorAll('[data-wiz-promise]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.wizPromise;
      if (state.wizPromises.includes(id)) {
        if (state.wizPromises.length > 1) state.wizPromises = state.wizPromises.filter((x) => x !== id);
      } else if (state.wizPromises.length < 4) {
        state.wizPromises = [...state.wizPromises, id];
      }
      renderApp();
    };
  });
  document.querySelectorAll('[data-wiz-flagship]').forEach((btn) => {
    btn.onclick = () => { state.wizFlagship = btn.dataset.wizFlagship; renderApp(); };
  });
  document.querySelectorAll('[data-wiz-resstyle]').forEach((inp) => {
    inp.onchange = () => { state.wizResourceStyle = inp.dataset.wizResstyle; renderApp(); };
  });
  document.querySelectorAll('[data-wiz-stance]').forEach((inp) => {
    inp.onchange = () => { state.wizStance = inp.dataset.wizStance; renderApp(); };
  });

  const submitWiz = document.getElementById('submitWizardBtn');
  if (submitWiz) {
    submitWiz.onclick = () => {
      const derived = derivePlatformFromAssessment(BUNDLE, state);
      state.platform = { ...derived.plat };
      const rs = BUNDLE.wizard_config.resource_styles.find((x) => x.id === state.wizResourceStyle);
      if (rs) {
        if (rs.id === 'nash_auto') {
          const bl = solveColonelBlotto(BUNDLE.districts, rs.alloc, state.oppStrat, {
            contestExponent: state.contestExponent,
            swingGolputRatio: state.swingGolputRatio,
            incumbentFloor: state.incumbentFloor,
          });
          state.blotto = { ...bl.nashBest };
        } else {
          state.blotto = { ...rs.alloc };
        }
      }
      state.wizSubmitted = true;
      state.wizStep = 4;
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  }

  // Post-submit Simulator Tuning & Custom Weights
  document.querySelectorAll('[data-platform]').forEach((inp) => { inp.oninput = (e) => { state.platform[inp.dataset.platform] = Number(e.target.value); renderApp(); }; });
  const wSp = document.getElementById('w_spatial'); if (wSp) wSp.oninput = (e) => { state.spatialBeta = Number(e.target.value); renderApp(); };
  const wRe = document.getElementById('w_retro'); if (wRe) wRe.oninput = (e) => { state.incGap = Number(e.target.value); renderApp(); };
  const wAw = document.getElementById('w_aware'); if (wAw) wAw.oninput = (e) => { state.awarenessBeta = Number(e.target.value); renderApp(); };
  const rSp = document.getElementById('resetSpatialWeightsBtn');
  if (rSp) rSp.onclick = () => { state.spatialBeta = DEFAULT_WEIGHTS.spatialBeta; state.incGap = DEFAULT_WEIGHTS.incGap; state.awarenessBeta = DEFAULT_WEIGHTS.awarenessBeta; renderApp(); };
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
    const bl = solveColonelBlotto(BUNDLE.districts, state.blotto, state.oppStrat, {
      contestExponent: state.contestExponent,
      swingGolputRatio: state.swingGolputRatio,
      incumbentFloor: state.incumbentFloor,
    });
    state.blotto = { ...bl.nashBest };
    renderApp();
  };
  document.querySelectorAll('[data-coal]').forEach((btn) => {
    btn.onclick = () => { const p = btn.dataset.coal; state.coalition = state.coalition.includes(p) ? state.coalition.filter((x) => x !== p) : [...state.coalition, p]; renderApp(); };
  });
  const dapilSel = document.getElementById('dapilSelect'); if (dapilSel) dapilSel.onchange = (e) => { state.dapilId = e.target.value; renderApp(); };
  const pPartySel = document.getElementById('pilegPartySelect'); if (pPartySel) pPartySel.onchange = (e) => { state.pilegParty = e.target.value; renderApp(); };
  const pDelta = document.getElementById('pilegDeltaSlider'); if (pDelta) pDelta.oninput = (e) => { state.pilegVoteDelta = Number(e.target.value); renderApp(); };
  const pPers = document.getElementById('personalVotesSlider'); if (pPers) pPers.oninput = (e) => { state.pilegPersonalVotes = Number(e.target.value); renderApp(); };
  const plTurn = document.getElementById('pl_turnout'); if (plTurn) plTurn.oninput = (e) => { state.pilegTurnoutScale = Number(e.target.value); renderApp(); };
  const plRiv = document.getElementById('pl_rival'); if (plRiv) plRiv.oninput = (e) => { state.pilegRivalStrength = Number(e.target.value); renderApp(); };
  const plCoat = document.getElementById('pl_coattail'); if (plCoat) plCoat.oninput = (e) => { state.pilegCoattail = Number(e.target.value); renderApp(); };

  // =========================================================================
  // TAB 3: AUDIT & TRADITIONAL MARKETS FILTERS
  // =========================================================================
  const mkClassSel = document.getElementById('marketClassSel');
  if (mkClassSel) mkClassSel.onchange = (e) => { state.marketClassFilter = e.target.value; renderApp(); };
  const mkKecSel = document.getElementById('marketKecSel');
  if (mkKecSel) mkKecSel.onchange = (e) => { state.marketKecFilter = e.target.value; renderApp(); };
  document.querySelectorAll('[data-view-market-map]').forEach((btn) => {
    btn.onclick = () => {
      state.selectedKel = btn.dataset.viewMarketMap;
      state.showMarketPins = true;
      state.tab = 'atlas';
      renderApp();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  // =========================================================================
  // TAB 4: SOSMED 7-KANAL, NEWS SUMMARY MODAL, DUAL-MODE SNA & RULES GUIDE
  // =========================================================================
  const mediaTierSel = document.getElementById('mediaTierSel');
  if (mediaTierSel) mediaTierSel.onchange = (e) => { state.selectedMediaTier = e.target.value; renderApp(); };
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
  const topSel = document.getElementById('topicFilterSel');
  if (topSel) topSel.onchange = (e) => { state.selectedTopic = e.target.value; renderApp(); };
  const buzzCheck = document.getElementById('hideBuzzerCheck');
  if (buzzCheck) buzzCheck.onchange = (e) => { state.hideBuzzer = e.target.checked; renderApp(); };

  // News Modal open / close
  document.querySelectorAll('[data-open-news]').forEach((card) => {
    card.onclick = () => { state.activeNewsId = card.dataset.openNews; renderApp(); };
  });
  const closeModal = () => { state.activeNewsId = null; renderApp(); };
  const cm1 = document.getElementById('closeNewsModalBtn'); if (cm1) cm1.onclick = closeModal;
  const cm2 = document.getElementById('closeNewsModalBtn2'); if (cm2) cm2.onclick = closeModal;
  const backdrop = document.getElementById('newsModalBackdrop');
  if (backdrop) backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

  // Dual-Mode SNA + Topic/Channel filters
  document.querySelectorAll('[data-snaview]').forEach((btn) => {
    btn.onclick = () => {
      state.snaViewMode = btn.dataset.snaview;
      state.selectedSnaNode = state.snaViewMode === 'actors' ? 'a_amithya' : 'n_infomlg';
      renderApp();
    };
  });
  const snaTopSel = document.getElementById('snaTopicSel');
  if (snaTopSel) snaTopSel.onchange = (e) => { state.snaTopicFilter = e.target.value; renderApp(); };
  const snaChSel = document.getElementById('snaChannelSel');
  if (snaChSel) snaChSel.onchange = (e) => { state.snaChannelFilter = e.target.value; renderApp(); };
  const resetSnaBtn = document.getElementById('resetSnaFilterBtn');
  if (resetSnaBtn) resetSnaBtn.onclick = () => { state.snaTopicFilter = 'ALL'; state.snaChannelFilter = 'ALL'; renderApp(); };

  const snaCanvas = document.getElementById('snaCanvas');
  if (snaCanvas) {
    const graphObj = state.snaViewMode === 'actors' ? BUNDLE.sna_actors : BUNDLE.sna;
    renderSNACanvas(snaCanvas, graphObj, {
      hideBuzzer: state.hideBuzzer,
      selectedId: state.selectedSnaNode,
      dark: state.theme === 'dark',
      topicFilter: state.snaTopicFilter,
      channelFilter: state.snaChannelFilter,
      onSelect: (id) => { state.selectedSnaNode = id; renderApp(); },
    });
  }

  // Rules Engine Presets, Custom Rule Adder & Live Text Tester (no focus loss!)
  document.querySelectorAll('[data-rule-preset]').forEach((btn) => {
    btn.onclick = () => {
      const pr = RULE_PRESETS.find((x) => x.id === btn.dataset.rulePreset);
      if (pr) { state.ruleTestText = pr.text; renderApp(); }
    };
  });
  const ruleInp = document.getElementById('ruleTestInput');
  if (ruleInp) {
    ruleInp.oninput = (e) => {
      state.ruleTestText = e.target.value;
      const box = document.getElementById('ruleTestResult');
      if (box) {
        const rr = classifyMalangText(state.ruleTestText, state.rules);
        box.className = `callout ${rr.sentiment < 0 ? 'warn' : 'good'}`;
        box.innerHTML = `<strong>Topik Terdeteksi:</strong> ${rr.primaryTopic} · <strong>Sentimen:</strong> <span class="mono">${rr.sentiment}</span> · <strong>Indikasi Gaya Buzzer (CIB):</strong> <span class="mono">${rr.cib} ${rr.cib >= 0.55 ? '(⚠ Terlalu banyak tagar/seruan — rawan dicap buzzer!)' : '(✓ Natural/Organik)'}</span><br /><span style="font-size:11.5px;">Kata kunci pemicu: ${rr.matched.map((m) => `${m.topic} [${m.hits.join(', ')}]`).join(' · ') || 'Tidak ada rule aktif yang cocok'}</span>`;
      }
    };
  }
  document.querySelectorAll('[data-rule]').forEach((btn) => {
    btn.onclick = () => { const r = state.rules.find((x) => x.id === btn.dataset.rule); if (r) r.active = !r.active; renderApp(); };
  });
  const newTopInp = document.getElementById('newRuleTopic');
  if (newTopInp) newTopInp.oninput = (e) => { state.newRuleTopic = e.target.value; };
  const newKwInp = document.getElementById('newRuleKeywords');
  if (newKwInp) newKwInp.oninput = (e) => { state.newRuleKeywords = e.target.value; };
  const addRuleBtn = document.getElementById('addCustomRuleBtn');
  if (addRuleBtn) {
    addRuleBtn.onclick = () => {
      const topic = (state.newRuleTopic || '').trim();
      const kws = (state.newRuleKeywords || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (!topic || !kws.length) return;
      state.rules.push({ id: `custom_${Date.now()}`, topic, keywords: kws, weight: 1.25, target_kec: ['Lowokwaru'], active: true });
      state.newRuleTopic = '';
      state.newRuleKeywords = '';
      renderApp();
    };
  }

  // =========================================================================
  // TAB 5 & 6: KOL & REAL DEBATE WARBOOK
  // =========================================================================
  document.querySelectorAll('[data-kolfilter]').forEach((btn) => { btn.onclick = () => { state.kolFilter = btn.dataset.kolfilter; renderApp(); }; });
  const kolPotSel = document.getElementById('kolPotentialSel');
  if (kolPotSel) kolPotSel.onchange = (e) => { state.kolPotentialFilter = e.target.value; renderApp(); };
  const kolSearchInp = document.getElementById('kolSearchInput');
  if (kolSearchInp) {
    kolSearchInp.oninput = (e) => {
      state.kolSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderApp();
      const nextInp = document.getElementById('kolSearchInput');
      if (nextInp) { nextInp.focus(); try { nextInp.setSelectionRange(pos, pos); } catch (_) {} }
    };
  }
  const debDist = document.getElementById('debateDistSelect'); if (debDist) debDist.onchange = (e) => { state.debateDistrict = e.target.value; renderApp(); };
  const debRole = document.getElementById('debateRoleSelect'); if (debRole) debRole.onchange = (e) => { state.debateRole = e.target.value; renderApp(); };
  document.querySelectorAll('[data-debtopic]').forEach((btn) => { btn.onclick = () => { state.debateTopicId = btn.dataset.debtopic; renderApp(); }; });
}

renderApp();
