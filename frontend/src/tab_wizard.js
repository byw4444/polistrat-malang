/**
 * Tab 2: Interactive Campaign Strategy Assessment & Game Theory Simulator Wizard.
 * 4-Step Flow:
 *   Step 1: Role Selection (Cawali/Wawali, Caleg, Timses Kada, Timses Caleg)
 *   Step 2: Candidate Profile & Initial Capital (Persona + Coalition / Dapil)
 *   Step 3: Campaign Promises, Flagship Program, Resource Style & Stance Assessment
 *   Step 4: Comprehensive Multi-Framework Game Theory Analysis (Signaling, Downsian/Fiorina,
 *           Colonel Blotto/Nash, Shapley-Shubik/MK60 or Sainte-Laguë/Open-List + Custom Weights!)
 */

import {
  allocateSainteLague,
  analyzeIntraparty,
  evaluateCoalitionMK60,
  solveColonelBlotto,
  simulateSpatialPolicy,
} from './engine.js';

const FMT = new Intl.NumberFormat('id-ID');

export function derivePlatformFromAssessment(bundle, state) {
  const cfg = bundle.wizard_config;
  const persona = cfg.personas.find((p) => p.id === state.wizPersona) || cfg.personas[1];
  const flagship = cfg.flagships.find((f) => f.id === state.wizFlagship) || cfg.flagships[0];
  const stance = cfg.stances.find((s) => s.id === state.wizStance) || cfg.stances[0];
  const chosenPromises = cfg.campaign_promises.filter((pr) => state.wizPromises.includes(pr.id));

  const plat = { banjir: 56, pangan: 56, pasar_parkir: 56, dana_rt: 54, umkm_kerja: 56 };
  for (const pr of chosenPromises) {
    plat[pr.dim] = Math.min(98, (plat[pr.dim] || 56) + pr.boost);
  }
  for (const [dim, bonus] of Object.entries(flagship.dim_bonus || {})) {
    plat[dim] = Math.min(98, (plat[dim] || 56) + bonus);
  }

  // Awareness combines persona baseline + campaign effort slider
  const effectiveAwareness = Math.max(35, Math.min(96, Math.round(persona.base_awareness * 0.55 + state.awareness * 0.45)));
  const totalCostBn = chosenPromises.reduce((s, p) => s + p.cost_bn, 0) + flagship.cost_bn;

  // Signaling Game credibility score (Spence / Crawford-Sobel): balances fiscal feasibility vs persona credibility
  const capexBaselineBn = 224; // Realisasi Belanja Modal APBD TA 2025 = Rp 224 M
  const fiscalRatio = totalCostBn / capexBaselineBn;
  let fiscalPenalty = 0;
  if (fiscalRatio > 1.8) fiscalPenalty = 24;
  else if (fiscalRatio > 1.35) fiscalPenalty = 14;
  else if (fiscalRatio > 1.0) fiscalPenalty = 6;

  const avgFeas = chosenPromises.length
    ? chosenPromises.reduce((s, p) => s + p.feasibility, 0) / chosenPromises.length
    : 75;
  const signalingScore = Math.max(
    32,
    Math.min(97, Math.round(persona.credibility_fiscal * 0.4 + avgFeas * 0.35 + flagship.credibility * 0.25 - fiscalPenalty))
  );

  // Archetype label
  let archetype = 'The Balanced Strategist';
  if (totalCostBn >= 380) archetype = 'The Populist High-Spender (Rentan Audit Fiskal)';
  else if (persona.id === 'ekonom' || persona.id === 'profesional') archetype = 'The Technocratic Reformer';
  else if (persona.id === 'ormas' || state.wizResourceStyle === 'grassroots') archetype = 'The Grassroots Mobilizer';
  else if (persona.id === 'aktivis') archetype = 'The Digital Golput Converter';
  else if (persona.id === 'politisi') archetype = 'The Coalition Architect';

  return {
    persona,
    flagship,
    stance,
    chosenPromises,
    plat,
    effectiveAwareness,
    totalCostBn,
    fiscalRatio,
    signalingScore,
    archetype,
  };
}

export function renderWizardTab(bundle, state) {
  const cfg = bundle.wizard_config;
  const roleObj = cfg.roles.find((r) => r.id === state.wizRole) || cfg.roles[0];
  const isPilegRole = roleObj.mode === 'pileg';
  const partyColors = Object.fromEntries(bundle.parties.map((p) => [p.party, p.color]));

  const stepsMeta = [
    { n: 1, title: '1. Pilih Peran (Role)' },
    { n: 2, title: '2. Profil & Modal Awal' },
    { n: 3, title: '3. Janji & Program Unggulan' },
    { n: 4, title: '4. Hasil Analisis Game Theory' },
  ];

  const stepperHtml = `
    <div class="wizard-stepper" role="tablist" aria-label="Tahapan Simulator Game Theory">
      ${stepsMeta
        .map((st) => {
          const isAct = state.wizStep === st.n;
          const isDone = st.n < state.wizStep || (st.n < 4 && state.wizSubmitted);
          const locked = st.n === 4 && !state.wizSubmitted;
          return `<button type="button" class="wizard-step ${isAct ? 'active' : ''} ${isDone && !isAct ? 'done' : ''}" data-wiz-step="${st.n}" ${locked ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            <span class="wizard-step-num">${isDone && !isAct ? '✓' : st.n}</span>
            <span>${st.title}</span>
          </button>`;
        })
        .join('')}
    </div>
  `;

  // STEP 1: ROLE SELECTION
  if (state.wizStep === 1) {
    return `
      ${stepperHtml}
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Tahap 1 — Pilih Peran Anda dalam Simulasi Politik Kota Malang</h2>
            <p class="panel-desc">Simulator ini bersifat interaktif layaknya <em>campaign war-game</em> berbasis data riil Kota Malang (KPU, BPS, APBD, BPBD). Pilih peran Anda untuk menentukan arena dan kerangka Game Theory yang dipakai.</p>
          </div>
          <span class="badge badge-navy">Tahap 1 dari 3 Asesmen</span>
        </div>

        <div class="choice-grid" style="margin-bottom:16px;">
          ${cfg.roles
            .map(
              (r) => `<button type="button" class="choice-card ${state.wizRole === r.id ? 'selected' : ''}" data-wiz-role="${r.id}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:15px;color:var(--civic-navy);">${r.icon} ${r.label}</strong>
                <span class="badge ${r.mode === 'pilkada' ? 'badge-amber' : 'badge-emerald'}">${r.mode === 'pilkada' ? 'Arena Pilwali' : 'Arena Pileg DPRD'}</span>
              </div>
              <p style="margin:0;font-size:12.5px;color:var(--ink-secondary);">${r.desc}</p>
            </button>`
            )
            .join('')}
        </div>

        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="btn btn-primary" data-wiz-next="2" style="padding:10px 18px;font-size:13px;">Lanjut ke Tahap 2: Profil &amp; Modal Awal →</button>
        </div>
      </div>
    `;
  }

  // STEP 2: PROFILE & INITIAL CAPITAL
  if (state.wizStep === 2) {
    const mk60 = evaluateCoalitionMK60(bundle.parties, state.coalition);
    return `
      ${stepperHtml}
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Tahap 2 — Profil Latar Belakang Kandidat &amp; Modal Awal (${roleObj.icon} ${roleObj.label})</h2>
            <p class="panel-desc">Setiap profil latar belakang memiliki parameter ilmiah berbeda pada <em>Signaling Game</em> (kredibilitas fiskal, awareness awal, kekuatan akar rumput, dan daya tarik Gen Z).</p>
          </div>
          <span class="badge badge-navy">Tahap 2 dari 3 Asesmen</span>
        </div>

        <div class="kpi-label" style="margin-bottom:8px;">A. Pilih Latar Belakang Utama Kandidat</div>
        <div class="grid-3" style="margin-bottom:16px;">
          ${cfg.personas
            .map(
              (p) => `<button type="button" class="choice-card ${state.wizPersona === p.id ? 'selected' : ''}" data-wiz-persona="${p.id}">
              <strong style="font-size:13.5px;color:var(--civic-navy);display:block;margin-bottom:4px;">${p.label}</strong>
              <p style="margin:0 0 8px;font-size:11.5px;color:var(--ink-secondary);">${p.desc}</p>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <span class="badge badge-navy mono">Aware ${p.base_awareness}%</span>
                <span class="badge badge-emerald mono">Fiskal ${p.credibility_fiscal}</span>
                <span class="badge badge-amber mono">Gen Z ${p.genz_bonus}×</span>
              </div>
            </button>`
            )
            .join('')}
        </div>

        ${
          !isPilegRole
            ? `<div style="padding:14px 16px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px;margin-bottom:16px;">
                <div class="kpi-label" style="margin-bottom:6px;">B. Rancang Poros Koalisi Partai Pengusung (Syarat Putusan MK No. 60/2024: ≥7,5% = 37.792 Suara)</div>
                <div class="party-grid" style="margin-bottom:10px;">
                  ${bundle.parties
                    .map(
                      (p) => `<button type="button" class="party-toggle ${state.coalition.includes(p.party) ? 'checked' : ''}" data-coal="${p.party}">
                      <span class="dot" style="background:${p.color};"></span>${p.party} (${p.seats}k · ${p.pct}%)
                    </button>`
                    )
                    .join('')}
                </div>
                <div class="callout ${mk60.canNominate ? 'good' : 'warn'}" style="margin-bottom:12px;">
                  <strong>Status Tiket Pilwali:</strong> ${mk60.canNominate ? '✓ LOLOS SYARAT PENDAFTARAN' : '✕ BELUM CUKUP'} ·
                  Total <strong class="mono">${FMT.format(mk60.votes)} suara (${mk60.pct}%)</strong> ·
                  <strong class="mono">${mk60.seats}/45 kursi DPRD</strong> (${mk60.hasMajority ? 'Mayoritas Parlemen!' : 'Koalisi Minoritas — perlu negosiasi Banggar'})
                </div>
                <div class="slider-row" style="margin-bottom:0;">
                  <div class="slider-meta">
                    <label for="wizAwSlider">Modal Kampanye &amp; Target Awareness Publik Anda</label>
                    <span class="mono"><strong>${state.awareness}%</strong></span>
                  </div>
                  <input type="range" id="wizAwSlider" min="35" max="95" value="${state.awareness}" />
                </div>
              </div>`
            : `<div style="padding:14px 16px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:10px;margin-bottom:16px;">
                <div class="kpi-label" style="margin-bottom:8px;">B. Pilih Dapil, Partai &amp; Target Suara Pribadi Caleg DPRD Kota Malang</div>
                <div class="grid-3">
                  <div>
                    <label class="kpi-label" style="display:block;margin-bottom:4px;">Dapil Pertarungan</label>
                    <select id="dapilSelect" style="width:100%;">
                      ${bundle.districts.map((d) => `<option value="${d.id}" ${d.id === state.dapilId ? 'selected' : ''}>${d.dapil} — ${d.name} (${d.seats_dprd} Kursi)</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label class="kpi-label" style="display:block;margin-bottom:4px;">Partai Target</label>
                    <select id="pilegPartySelect" style="width:100%;">
                      ${bundle.parties.map((p) => `<option value="${p.party}" ${p.party === state.pilegParty ? 'selected' : ''}>${p.party} (${p.seats} kursi kota)</option>`).join('')}
                    </select>
                  </div>
                  <div class="slider-row" style="margin:0;">
                    <div class="slider-meta"><label for="personalVotesSlider">Target Suara Pribadi Caleg</label><span class="mono"><strong>${FMT.format(state.pilegPersonalVotes)}</strong></span></div>
                    <input type="range" id="personalVotesSlider" min="500" max="9000" step="100" value="${state.pilegPersonalVotes}" />
                  </div>
                </div>
              </div>`
        }

        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn" data-wiz-next="1">← Kembali ke Tahap 1</button>
          <button type="button" class="btn btn-primary" data-wiz-next="3" style="padding:10px 18px;font-size:13px;">Lanjut ke Tahap 3: Janji &amp; Program Unggulan →</button>
        </div>
      </div>
    `;
  }

  // STEP 3: CAMPAIGN PROMISES, FLAGSHIP PROGRAM & MANEUVER STYLE
  if (state.wizStep === 3) {
    const preview = derivePlatformFromAssessment(bundle, state);
    return `
      ${stepperHtml}
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Tahap 3 — Asesmen Janji Kampanye, Program Unggulan &amp; Gaya Manuver</h2>
            <p class="panel-desc">Pilih <strong>hingga 3–4 janji kampanye utama</strong> dan <strong>1 program unggulan ikonik</strong>. Hati-hati: janji populis berbiaya tinggi akan diaudit oleh <em>Signaling Game</em> terhadap realitas Belanja Modal APBD Kota Malang (Rp 224 M / 8,54%)!</p>
          </div>
          <span class="badge ${preview.totalCostBn > 340 ? 'badge-crimson' : 'badge-emerald'} mono">Estimasi Biaya Janji: Rp ${preview.totalCostBn} M/thn</span>
        </div>

        <div class="kpi-label" style="margin-bottom:8px;">A. Pilih Janji Kampanye Utama Anda (Terpilih: ${state.wizPromises.length} janji · Rekomendasi 3 janji tajam)</div>
        <div class="choice-grid" style="margin-bottom:16px;">
          ${cfg.campaign_promises
            .map((pr) => {
              const on = state.wizPromises.includes(pr.id);
              return `<button type="button" class="choice-card ${on ? 'selected' : ''}" data-wiz-promise="${pr.id}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:4px;">
                  <strong style="font-size:12.5px;color:var(--civic-navy);">${on ? '☑' : '☐'} ${pr.label}</strong>
                  <span class="badge ${pr.cost_bn >= 180 ? 'badge-crimson' : 'badge-navy'} mono">~Rp ${pr.cost_bn}M</span>
                </div>
                <div style="font-size:11px;color:var(--ink-secondary);">Daya Tarik: ${pr.salience} · Kelayakan Fiskal: <strong class="mono">${pr.feasibility}/100</strong></div>
              </button>`;
            })
            .join('')}
        </div>

        <div class="kpi-label" style="margin-bottom:8px;">B. Pilih 1 Program Unggulan Ikonik (Flagship Headline Debat &amp; Baliho)</div>
        <div class="choice-grid" style="margin-bottom:16px;">
          ${cfg.flagships
            .map((fl) => {
              const on = state.wizFlagship === fl.id;
              return `<button type="button" class="choice-card ${on ? 'selected' : ''}" data-wiz-flagship="${fl.id}">
                <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
                  <strong style="font-size:13px;color:var(--civic-navy);">${on ? '●' : '○'} ${fl.label}</strong>
                  <span class="badge ${fl.cost_bn >= 250 ? 'badge-crimson' : 'badge-emerald'} mono">Rp ${fl.cost_bn}M</span>
                </div>
                <p style="margin:0;font-size:11.5px;color:var(--ink-secondary);">${fl.desc}</p>
              </button>`;
            })
            .join('')}
        </div>

        <div class="grid-equal" style="margin-bottom:18px;">
          <div style="padding:12px 14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
            <div class="kpi-label" style="margin-bottom:8px;">C. Gaya Alokasi Sumber Daya / Logistik (Colonel Blotto)</div>
            ${cfg.resource_styles
              .map(
                (rs) => `<label style="display:flex;gap:8px;align-items:flex-start;margin-bottom:7px;cursor:pointer;font-size:12px;">
                <input type="radio" name="wizResStyle" value="${rs.id}" ${state.wizResourceStyle === rs.id ? 'checked' : ''} data-wiz-resstyle="${rs.id}" style="margin-top:3px;" />
                <span><strong>${rs.label}</strong><br /><span style="color:var(--ink-secondary);font-size:11px;">${rs.desc}</span></span>
              </label>`
              )
              .join('')}
          </div>

          <div style="padding:12px 14px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
            <div class="kpi-label" style="margin-bottom:8px;">D. Stance / Posisi Komunikasi terhadap Petahana</div>
            ${cfg.stances
              .map(
                (st) => `<label style="display:flex;gap:8px;align-items:flex-start;margin-bottom:7px;cursor:pointer;font-size:12px;">
                <input type="radio" name="wizStance" value="${st.id}" ${state.wizStance === st.id ? 'checked' : ''} data-wiz-stance="${st.id}" style="margin-top:3px;" />
                <span><strong>${st.label}</strong><br /><span style="color:var(--ink-secondary);font-size:11px;">${st.desc}</span></span>
              </label>`
              )
              .join('')}
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn" data-wiz-next="2">← Kembali ke Tahap 2</button>
          <button type="button" class="btn btn-primary" id="submitWizardBtn" style="padding:11px 22px;font-size:13.5px;">🚀 Submit Asesmen &amp; Jalankan Analisis Game Theory →</button>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // STEP 4: COMPREHENSIVE MULTI-FRAMEWORK GAME THEORY REPORT (POST-SUBMIT!)
  // =========================================================================
  const derived = derivePlatformFromAssessment(bundle, state);
  const spatial = simulateSpatialPolicy(bundle.districts, state.platform, derived.effectiveAwareness, {
    spatialBeta: state.spatialBeta,
    incumbentGapIntensity: state.incGap * derived.stance.inc_gap_mult,
    awarenessBeta: state.awarenessBeta,
    issueWeightMults: state.issueMults,
  });
  const blotto = solveColonelBlotto(bundle.districts, state.blotto, state.oppStrat, {
    contestExponent: state.contestExponent,
    swingGolputRatio: state.swingGolputRatio,
    incumbentFloor: state.incumbentFloor,
  });
  const mk60 = evaluateCoalitionMK60(bundle.parties, state.coalition);

  // Pileg computation for Caleg / Timses Caleg roles
  const dist = bundle.districts.find((d) => d.id === state.dapilId) || bundle.districts[4];
  const scaledBaseVotes = {};
  for (const [k, v] of Object.entries(dist.pileg_votes_2024)) {
    scaledBaseVotes[k] = Math.round(v * state.pilegTurnoutScale);
  }
  const simVotes = { ...scaledBaseVotes };
  simVotes[state.pilegParty] = Math.max(
    0,
    (simVotes[state.pilegParty] || 0) + state.pilegVoteDelta + Math.round((state.pilegCoattail - 0.6) * state.pilegPersonalVotes)
  );
  const baseAlloc = allocateSainteLague(dist.pileg_votes_2024, dist.seats_dprd);
  const simAlloc = allocateSainteLague(simVotes, dist.seats_dprd);
  const teammates = dist.top_dprd_incumbents
    .filter((i) => i.party === state.pilegParty)
    .map((i) => Math.round(i.votes * state.pilegRivalStrength));
  const intra = analyzeIntraparty(simVotes[state.pilegParty] || 0, simAlloc.seats[state.pilegParty] || 0, state.pilegPersonalVotes, teammates);

  const blottoSum = Object.values(state.blotto).reduce((s, v) => s + v, 0);
  const winsMain = isPilegRole ? intra.wins : spatial.challengerPct >= 50;

  // Role-specific 90-day tactical playbook
  const actionPlan =
    roleObj.id === 'cawali'
      ? [
          `Amankan tiket koalisi MK 60/2024 (${mk60.canNominate ? 'sudah lolos ' + mk60.pct + '%' : 'URGENT: tambah partai agar ≥7,5%'}) sebelum deklarasi terbuka.`,
          `Tampil langsung di forum kampus UB/UM/UIN (Lowokwaru) & dialog pedagang Pasar Besar untuk menutup celah awareness (${derived.effectiveAwareness}%).`,
          `Fokuskan skrip debat pada Program Unggulan "${derived.flagship.label}" dengan bukti sumber dana APBD (efisiensi belanja pegawai 43–49% + digitalisasi pajak kurang Rp 167 M).`,
        ]
      : roleObj.id === 'timses_kada'
      ? [
          `Terapkan alokasi logistik Nash Equilibrium (Lowokwaru ${blotto.nashBest.lowokwaru}%, Blimbing ${blotto.nashBest.blimbing}%, Kedungkandang ${blotto.nashBest.kedungkandang}%) untuk mengamankan +${FMT.format(blotto.nashBestGain)} suara ayunan.`,
          `Aktifkan Radar Anti-Buzzer (Tab 4) & kerahkan konten video lapangan 45 detik di TikTok/IG (banjir Purwodadi/Suhat & cek harga Pasar Blimbing) untuk mengonversi Golput 35,36%.`,
          `Unggah database relawan RW/RT/TPS via CSV di Tab 1 (dilindungi UU PDP Guard) agar seluruh 4.294 RT terpantau saksi terverifikasi.`,
        ]
      : roleObj.id === 'caleg'
      ? [
          `Kunci suara personal minimal ${FMT.format(Math.max(state.pilegPersonalVotes, (teammates[0] || 3500) + 300))} di ${dist.dapil} (${dist.name}) agar aman di peringkat #1–#${simAlloc.seats[state.pilegParty] || 1} internal ${state.pilegParty}.`,
          `Hindari bentrok TPS dengan petahana separtai (${dist.top_dprd_incumbents.filter((i) => i.party === state.pilegParty).map((x) => x.name).join(', ') || 'rival internal'}) — pilih 3–4 kelurahan target eksklusif di Tab 1.`,
          `Bawa isu lokal paling tajam di ${dist.name} (${dist.key_issues[0]}) dalam pertemuan RT/RW dan Facebook Grup Warga.`,
        ]
      : [
          `Hitung ketat Cutoff Kursi #${dist.seats_dprd} ${dist.dapil} (${FMT.format(Math.round(simAlloc.cutoff))} quotient) & kawal suara partai ${state.pilegParty} (+${FMT.format(simAlloc.marginalToGain[state.pilegParty] || 0)} suara untuk kursi tambahan).`,
          `Rekrut koordinator saksi per RW/RT di kelurahan ber-DPT besar ${dist.name} dan monitor sentimen hyperlocal @infomalang / grup Facebook lokal.`,
          `Latih caleg menggunakan 6 tema debat riil di Tab 6 agar unggul di forum warga & media lokal.`,
        ];

  return `
    ${stepperHtml}

    <!-- EXECUTIVE VERDICT HERO -->
    <div class="verdict-hero">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;">
        <div>
          <span class="badge" style="background:rgba(56,189,248,0.2);color:#7dd3fc;border-color:rgba(56,189,248,0.35);margin-bottom:6px;">
            HASIL ASESMEN GAME THEORY · ${roleObj.icon} ${roleObj.label.toUpperCase()}
          </span>
          <h2 style="margin:2px 0 4px;font-family:var(--font-serif);font-size:23px;color:#ffffff;">
            Arketipe Strategi Anda: ${derived.archetype}
          </h2>
          <p style="margin:0;font-size:12.5px;color:#cbd5e1;">
            Profil: <strong>${derived.persona.label}</strong> · Flagship: <strong>${derived.flagship.label}</strong> · Stance: <strong>${derived.stance.label}</strong>
          </p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" data-wiz-next="1" style="background:rgba(255,255,255,0.12);color:#ffffff;border-color:rgba(255,255,255,0.28);">← Ubah Asesmen</button>
          <button type="button" class="btn" id="toggleShareCardBtn" style="background:#38bdf8;color:#081018;border-color:#38bdf8;">Bagikan Kartu Hasil</button>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-top:14px;">
        <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;">
          <div style="font-size:10.5px;text-transform:uppercase;color:#94a3b8;">${isPilegRole ? `Proyeksi Kursi ${dist.dapil}` : 'Proyeksi Elektabilitas'}</div>
          <div class="mono" style="font-size:22px;font-weight:700;color:${winsMain ? '#2dd4bf' : '#fbbf24'};">
            ${isPilegRole ? `${intra.wins ? 'LOLOS' : 'TERANCAM'} (#${intra.rank})` : `${spatial.challengerPct}%`}
          </div>
          <div style="font-size:11px;color:#cbd5e1;">${isPilegRole ? `${state.pilegParty}: ${simAlloc.seats[state.pilegParty] || 0} kursi` : `${FMT.format(spatial.totalChallenger)} suara`}</div>
        </div>
        <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;">
          <div style="font-size:10.5px;text-transform:uppercase;color:#94a3b8;">Signaling Credibility</div>
          <div class="mono" style="font-size:22px;font-weight:700;color:${derived.signalingScore >= 72 ? '#2dd4bf' : '#f87171'};">${derived.signalingScore}/100</div>
          <div style="font-size:11px;color:#cbd5e1;">${derived.signalingScore >= 72 ? 'Credible Signal (Dipercaya)' : 'Risiko Cheap Talk Tinggi!'}</div>
        </div>
        <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;">
          <div style="font-size:10.5px;text-transform:uppercase;color:#94a3b8;">Beban Fiskal Janji vs Modal</div>
          <div class="mono" style="font-size:22px;font-weight:700;color:${derived.totalCostBn > 340 ? '#f87171' : '#7dd3fc'};">Rp ${derived.totalCostBn} M</div>
          <div style="font-size:11px;color:#cbd5e1;">${(derived.fiscalRatio * 100).toFixed(0)}% dari Belanja Modal 2025 (Rp 224M)</div>
        </div>
        <div style="background:rgba(255,255,255,0.08);padding:10px 12px;border-radius:8px;">
          <div style="font-size:10.5px;text-transform:uppercase;color:#94a3b8;">Gain Colonel Blotto / Golput</div>
          <div class="mono" style="font-size:22px;font-weight:700;color:#fbbf24;">+${FMT.format(isPilegRole ? state.pilegPersonalVotes : spatial.totalGolputMobilized)}</div>
          <div style="font-size:11px;color:#cbd5e1;">${isPilegRole ? 'Target suara personal caleg' : 'Konversi blok Golput 35,36%'}</div>
        </div>
      </div>

      ${
        state.showShareCard
          ? `<div style="margin-top:12px;padding:12px 14px;background:rgba(15,23,42,0.55);border:1px dashed rgba(125,211,252,0.5);border-radius:8px;font-size:12px;">
              <strong>📲 Kartu Ringkas Siap Bagikan (Threads / X / IG Story):</strong><br />
              “Saya baru mencoba <strong>PoliStrat Game Theory Simulator — Kota Malang</strong> sebagai <em>${roleObj.label} (${derived.persona.label})</em>! Arketipe: <strong>${derived.archetype}</strong> · Proyeksi: <strong>${isPilegRole ? `${intra.status} di ${dist.dapil}` : `${spatial.challengerPct}%`}</strong> · Signaling Credibility: <strong>${derived.signalingScore}/100</strong> · Beban Janji: <strong>Rp ${derived.totalCostBn} M</strong>. Coba uji strategimu di https://byw4444.github.io/polistrat-malang/”
            </div>`
          : ''
      }
    </div>

    <!-- FRAMEWORK 1: SIGNALING GAME & CREDIBILITY AUDIT -->
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Framework 1 — Signaling Game &amp; Audit Kredibilitas Fiskal (Spence, 1973; Crawford–Sobel, 1982)</h2>
          <p class="panel-desc">Menguji apakah paket janji kampanye &amp; program unggulan Anda dipercaya pemilih terdidik Kota Malang (IPM 85,55) atau jatuh menjadi <em>Cheap Talk</em>.</p>
        </div>
        <span class="badge ${derived.signalingScore >= 72 ? 'badge-emerald' : 'badge-crimson'} mono">Credibility Score: ${derived.signalingScore}/100</span>
      </div>
      <div class="grid-equal">
        <div class="callout ${derived.signalingScore >= 72 ? 'good' : 'warn'}">
          <strong>Diagnosis Signaling Game:</strong><br />
          Kombinasi profil <strong>${derived.persona.label}</strong> (kredibilitas fiskal dasar ${derived.persona.credibility_fiscal}/100) dengan total biaya janji + flagship <strong>Rp ${derived.totalCostBn} Miliar/tahun</strong>
          ${
            derived.totalCostBn > 340
              ? `<strong>MELAMPAUI kapasitas Belanja Modal murni APBD Kota Malang (Rp 224 M / 8,54%)!</strong> Di mata pemilih kelas menengah Klojen & akademisi Lowokwaru, janji ini rawan diserang lawan sebagai <em>Cheap Talk</em> tanpa sumber dana kecuali Anda menjelaskan skema pemotongan belanja pegawai (43–49%) & KPBU.`
              : `<strong>REALISTIS & TERUKUR</strong> terhadap kapasitas APBD Rp 2,63 T (jika disertai optimalisasi kekurangan pajak daerah Rp 167 M & efisiensi belanja seremonial). Ini menghasilkan <em>Costly/Credible Signal</em> yang sangat kuat di panggung debat!`
          }
        </div>
        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:6px;">Rekomendasi Aksi 90 Hari Khusus Role: ${roleObj.label}</div>
          <ol style="margin:0 0 0 16px;padding:0;font-size:12.5px;">
            ${actionPlan.map((a) => `<li style="margin-bottom:5px;">${a}</li>`).join('')}
          </ol>
        </div>
      </div>
    </div>

    <!-- FRAMEWORK 2 & 3: DOWNSIAN/FIORINA + COLONEL BLOTTO (WITH FULL CUSTOMIZABLE WEIGHTS) -->
    <div class="grid-equal" style="margin-bottom:18px;">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Framework 2 — Downsian Spatial &amp; Fiorina Retrospective Voting</h2>
            <p class="panel-desc">Anthony Downs (1957) + Morris Fiorina (1981): jarak platform janji Anda terhadap <em>median voter</em> 5 kecamatan + hukuman atas 298 titik banjir &amp; APBD 8,54%.</p>
          </div>
          <span class="badge ${spatial.challengerPct >= 50 ? 'badge-emerald' : 'badge-amber'} mono">${spatial.challengerPct}% (${FMT.format(spatial.totalChallenger)})</span>
        </div>

        <div class="kpi-label" style="margin-bottom:6px;">Tune Intensitas Platform Anda (Diisi Otomatis dari Asesmen Tahap 3)</div>
        ${[
          ['banjir', 'Prioritas Drainase & Penuntasan Banjir (298 titik)'],
          ['pangan', 'Stabilitas Harga Pangan HET & Seragam Gratis'],
          ['pasar_parkir', 'Revitalisasi Pasar Besar, BRT & Parkir Digital'],
          ['dana_rt', 'Reformasi Dana Rp 50 Jt/RT Transparan'],
          ['umkm_kerja', 'UMKM, Tekan TPT 5,69% & Kawal UMK Rp 4,008 Jt'],
        ]
          .map(
            ([k, lbl]) => `<div class="slider-row">
              <div class="slider-meta"><label for="sl_${k}">${lbl}</label><span class="mono">${state.platform[k]}/100</span></div>
              <input type="range" id="sl_${k}" data-platform="${k}" min="20" max="100" value="${state.platform[k]}" />
            </div>`
          )
          .join('')}

        <div style="margin:12px 0;padding:10px 12px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:12px;color:var(--civic-navy);">Customize Bobot Teori (Downs β, Fiorina γ &amp; Awareness)</strong>
            <button type="button" class="btn" id="resetSpatialWeightsBtn" style="padding:3px 8px;font-size:11px;">Reset Default</button>
          </div>
          <div class="slider-row">
            <div class="slider-meta"><label for="w_spatial">Sensitivitas Isu Downsian (β · default 2.2)</label><span class="mono">${state.spatialBeta.toFixed(1)}</span></div>
            <input type="range" id="w_spatial" min="0.8" max="4.0" step="0.1" value="${state.spatialBeta}" />
          </div>
          <div class="slider-row">
            <div class="slider-meta"><label for="w_retro">Hukuman Kinerja Petahana Fiorina (γ · default 1.0×)</label><span class="mono">${state.incGap.toFixed(2)}×</span></div>
            <input type="range" id="w_retro" min="0.4" max="2.0" step="0.05" value="${state.incGap}" />
          </div>
          <div class="slider-row" style="margin-bottom:0;">
            <div class="slider-meta"><label for="w_aware">Bobot Popularitas / Awareness (default 0.65)</label><span class="mono">${state.awarenessBeta.toFixed(2)}</span></div>
            <input type="range" id="w_aware" min="0.2" max="1.3" step="0.05" value="${state.awarenessBeta}" />
          </div>
        </div>

        <div class="callout good" style="margin-bottom:12px;">
          <strong>Live Diagnostic Bobot Downsian &amp; Fiorina:</strong>
          <ul style="margin:5px 0 0 16px;padding:0;font-size:12px;">
            ${spatial.weightNotes.map((n) => `<li style="margin-bottom:3px;">${n}</li>`).join('')}
          </ul>
        </div>

        <div class="table-wrap">
          <table>
            <thead><tr><th>Kecamatan</th><th>Resonansi</th><th>Suara Anda</th><th>Share</th><th>Golput Aktif</th></tr></thead>
            <tbody>
              ${spatial.byDistrict
                .map(
                  (d) => `<tr>
                  <td><strong>${d.name}</strong></td>
                  <td class="mono">${d.resonancePct}%</td>
                  <td class="mono">${FMT.format(d.challengerVotes)}</td>
                  <td class="mono ${d.challengerPct >= 50 ? 'text-emerald' : 'text-crimson'}"><strong>${d.challengerPct}%</strong></td>
                  <td class="mono">+${FMT.format(d.golputMobilized)}</td>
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
            <h2 class="panel-title">Framework 3 — Colonel Blotto Game &amp; Nash Best Response</h2>
            <p class="panel-desc">Émile Borel (1921) &amp; Gordon Tullock CSF: pertarungan alokasi sumber daya terbatas melawan respons lawan di 5 kecamatan.</p>
          </div>
          <select id="oppStratSelect" aria-label="Strategi Lawan">
            <option value="incumbent_defense" ${state.oppStrat === 'incumbent_defense' ? 'selected' : ''}>Lawan: Pertahanan Petahana</option>
            <option value="uniform" ${state.oppStrat === 'uniform' ? 'selected' : ''}>Lawan: Merata 20%</option>
            <option value="dpt_proportional" ${state.oppStrat === 'dpt_proportional' ? 'selected' : ''}>Lawan: Proporsional DPT</option>
            <option value="lowokwaru_blitz" ${state.oppStrat === 'lowokwaru_blitz' ? 'selected' : ''}>Lawan: Blitz Lowokwaru</option>
          </select>
        </div>

        ${bundle.districts
          .map(
            (d) => `<div class="slider-row">
              <div class="slider-meta">
                <label for="bl_${d.id}">Alokasi ${d.name} <span style="color:var(--ink-muted);font-weight:400;">(Swing ${d.swing_index})</span></label>
                <span class="mono">Anda ${state.blotto[d.id]}% · Lawan ${blotto.oppAlloc[d.id]}% · <strong class="text-emerald">Nash ${blotto.nashBest[d.id]}%</strong></span>
              </div>
              <input type="range" id="bl_${d.id}" data-blotto="${d.id}" min="0" max="60" value="${state.blotto[d.id]}" />
            </div>`
          )
          .join('')}

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 12px;">
          <span class="badge ${blottoSum === 100 ? 'badge-emerald' : 'badge-amber'} mono">Total Alokasi: ${blottoSum}%</span>
          <button type="button" class="btn btn-primary" id="applyNashBtn">Terapkan Nash Best Response (+${FMT.format(blotto.nashBestGain)})</button>
        </div>

        <div style="margin-bottom:12px;padding:10px 12px;background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:12px;color:var(--civic-navy);">Customize Parameter Blotto (Tullock r, Swing/Golput, Floor)</strong>
            <button type="button" class="btn" id="resetBlottoWeightsBtn" style="padding:3px 8px;font-size:11px;">Reset Default</button>
          </div>
          <div class="slider-row">
            <div class="slider-meta"><label for="bl_r">Tullock Contest Exponent (r · default 0.72)</label><span class="mono">${state.contestExponent.toFixed(2)}</span></div>
            <input type="range" id="bl_r" min="0.35" max="1.40" step="0.05" value="${state.contestExponent}" />
          </div>
          <div class="slider-row">
            <div class="slider-meta"><label for="bl_sg">Bobot Swing vs Golput (default 0.50)</label><span class="mono">${Math.round(state.swingGolputRatio * 100)}% Swing</span></div>
            <input type="range" id="bl_sg" min="0.15" max="0.85" step="0.05" value="${state.swingGolputRatio}" />
          </div>
          <div class="slider-row" style="margin-bottom:0;">
            <div class="slider-meta"><label for="bl_inc">Incumbent Floor Advantage (default 5.0)</label><span class="mono">+${state.incumbentFloor.toFixed(1)}</span></div>
            <input type="range" id="bl_inc" min="0" max="12" step="0.5" value="${state.incumbentFloor}" />
          </div>
        </div>

        <div class="callout ${blotto.efficiencyPct >= 95 ? 'good' : 'warn'}" style="margin-bottom:10px;">
          <strong>Efisiensi Alokasi Anda: ${blotto.efficiencyPct}%</strong> (+${FMT.format(blotto.userTotalGain)} suara vs Nash Optimal +${FMT.format(blotto.nashBestGain)}).
          <ul style="margin:5px 0 0 16px;padding:0;font-size:12px;">
            ${blotto.weightNotes.map((n) => `<li style="margin-bottom:3px;">${n}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>

    <!-- FRAMEWORK 4: COOPERATIVE COALITION (PILKADA) OR SAINTE-LAGUË + OPEN-LIST (PILEG) -->
    ${
      !isPilegRole
        ? `<div class="panel">
            <div class="panel-head">
              <div>
                <h2 class="panel-title">Framework 4 — Cooperative Game Theory: Shapley-Shubik, Banzhaf &amp; MK No. 60/2024</h2>
                <p class="panel-desc">Lloyd Shapley &amp; Martin Shubik (1954): mengukur kekuatan tawar riil (pivotal power) tiap partai di DPRD Kota Malang (45 kursi, mayoritas = 23 kursi).</p>
              </div>
              <span class="badge ${mk60.canNominate ? 'badge-emerald' : 'badge-crimson'}">${mk60.canNominate ? 'LOLOS MK 60/2024' : 'BELUM LOLOS 7,5%'}</span>
            </div>

            <div class="party-grid" style="margin-bottom:12px;">
              ${bundle.parties
                .map(
                  (p) => `<button type="button" class="party-toggle ${state.coalition.includes(p.party) ? 'checked' : ''}" data-coal="${p.party}">
                  <span class="dot" style="background:${p.color};"></span>${p.party} (${p.seats}k · ${p.pct}%)
                </button>`
                )
                .join('')}
            </div>

            <div class="table-wrap">
              <table>
                <thead><tr><th>Partai</th><th>Suara 2024</th><th>Kursi</th><th>Shapley-Shubik</th><th>Banzhaf</th><th>Bonus Tawar</th><th>Usung Mandiri MK 60</th></tr></thead>
                <tbody>
                  ${bundle.coalition_power.parties
                    .map((cp) => {
                      const pInfo = bundle.parties.find((x) => x.party === cp.party);
                      return `<tr>
                        <td><strong style="color:${partyColors[cp.party]};">${cp.party}</strong></td>
                        <td class="mono">${FMT.format(pInfo.votes)} (${pInfo.pct}%)</td>
                        <td class="mono"><strong>${cp.seats}</strong></td>
                        <td class="mono"><strong>${cp.shapley_shubik_pct}%</strong></td>
                        <td class="mono">${cp.banzhaf_pct}%</td>
                        <td class="mono ${cp.bargaining_premium_pct >= 0 ? 'text-emerald' : 'text-crimson'}">${cp.bargaining_premium_pct >= 0 ? '+' : ''}${cp.bargaining_premium_pct}%</td>
                        <td><span class="badge ${pInfo.can_solo_mk60 ? 'badge-emerald' : 'badge-navy'}">${pInfo.can_solo_mk60 ? 'Ya (≥7,5%)' : 'Wajib Koalisi'}</span></td>
                      </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>`
        : `<div class="grid-equal">
            <div class="panel">
              <div class="panel-head">
                <div>
                  <h2 class="panel-title">Framework 4A — Simulator Sainte-Laguë (${dist.dapil} · ${dist.name})</h2>
                  <p class="panel-desc">André Sainte-Laguë (1910) &amp; UU No. 7/2017 — terverifikasi 100% mereproduksi 45/45 kursi resmi KPU Kota Malang 2024.</p>
                </div>
                <select id="dapilSelect">
                  ${bundle.districts.map((d) => `<option value="${d.id}" ${d.id === state.dapilId ? 'selected' : ''}>${d.dapil} — ${d.name} (${d.seats_dprd}k)</option>`).join('')}
                </select>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:10px;margin-bottom:12px;">
                <select id="pilegPartySelect">${bundle.parties.map((p) => `<option value="${p.party}" ${p.party === state.pilegParty ? 'selected' : ''}>Partai: ${p.party}</option>`).join('')}</select>
                <div class="slider-row" style="margin:0;">
                  <div class="slider-meta"><label for="pilegDeltaSlider">Simulasi Δ Suara Partai</label><span class="mono">${state.pilegVoteDelta >= 0 ? '+' : ''}${FMT.format(state.pilegVoteDelta)}</span></div>
                  <input type="range" id="pilegDeltaSlider" min="-6000" max="12000" step="250" value="${state.pilegVoteDelta}" />
                </div>
              </div>
              <div class="callout good" style="margin-bottom:12px;">
                Kursi <strong>${state.pilegParty}</strong>: <span class="mono">${baseAlloc.seats[state.pilegParty]} → ${simAlloc.seats[state.pilegParty]}</span> ·
                Cutoff Kursi #${dist.seats_dprd}: <span class="mono">${FMT.format(Math.round(simAlloc.cutoff))}</span> (${simAlloc.lastSeatParty}) ·
                Butuh <strong class="mono">+${FMT.format(simAlloc.marginalToGain[state.pilegParty] || 0)}</strong> suara lagi untuk tambah 1 kursi.
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>Rank</th><th>Partai</th><th>Pembagi</th><th>Quotient</th><th>Status</th></tr></thead>
                  <tbody>
                    ${simAlloc.topQuotients
                      .map(
                        (q) => `<tr>
                        <td class="mono">#${q.rank}</td>
                        <td><strong style="color:${partyColors[q.party] || 'inherit'};">${q.party}</strong></td>
                        <td class="mono">÷ ${q.divisor}</td>
                        <td class="mono">${FMT.format(Math.round(q.quotient))}</td>
                        <td><span class="badge ${q.won ? 'badge-emerald' : 'badge-amber'}">${q.won ? 'KURSI' : 'RUNNER-UP'}</span></td>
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
                  <h2 class="panel-title">Framework 4B — Intraparty Open-List Competition (Carey &amp; Shugart, 1995)</h2>
                  <p class="panel-desc">Persaingan internal sesama caleg ${state.pilegParty} di ${dist.dapil} + stress-test bobot turnout &amp; rival.</p>
                </div>
                <span class="badge ${intra.wins ? 'badge-emerald' : 'badge-crimson'}">${intra.status}</span>
              </div>
              <div class="slider-row">
                <div class="slider-meta"><label for="personalVotesSlider">Target Suara Pribadi Caleg</label><span class="mono"><strong>${FMT.format(state.pilegPersonalVotes)}</strong></span></div>
                <input type="range" id="personalVotesSlider" min="500" max="9000" step="100" value="${state.pilegPersonalVotes}" />
              </div>
              <div class="slider-row">
                <div class="slider-meta"><label for="pl_turnout">Skala Turnout Dapil</label><span class="mono">${state.pilegTurnoutScale.toFixed(2)}×</span></div>
                <input type="range" id="pl_turnout" min="0.80" max="1.20" step="0.05" value="${state.pilegTurnoutScale}" />
              </div>
              <div class="slider-row">
                <div class="slider-meta"><label for="pl_rival">Agresivitas Rival Internal</label><span class="mono">${state.pilegRivalStrength.toFixed(2)}×</span></div>
                <input type="range" id="pl_rival" min="0.75" max="1.35" step="0.05" value="${state.pilegRivalStrength}" />
              </div>
              <div class="slider-row">
                <div class="slider-meta"><label for="pl_coattail">Coattail Effect Personal → Partai</label><span class="mono">${Math.round(state.pilegCoattail * 100)}%</span></div>
                <input type="range" id="pl_coattail" min="0.20" max="1.00" step="0.05" value="${state.pilegCoattail}" />
              </div>
              <div class="table-wrap" style="margin-top:10px;">
                <table>
                  <thead><tr><th>Petahana DPRD ${dist.dapil}</th><th>Partai</th><th>Suara (Simulasi)</th></tr></thead>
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
          </div>`
    }
  `;
}
