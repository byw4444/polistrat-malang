/**
 * Client-side mirror of PoliStrat Scientific & Game Theory Engine
 * (Matches backend/engine/game_theory.py mathematically for 60fps real-time simulation).
 */

export function allocateSainteLague(partyVotes, totalSeats) {
  const quotients = [];
  for (const [party, votes] of Object.entries(partyVotes)) {
    if (votes <= 0) continue;
    for (let k = 0; k < totalSeats; k++) {
      const divisor = 2 * k + 1;
      quotients.push({
        party,
        votes,
        divisor,
        seatRank: k + 1,
        quotient: votes / divisor,
      });
    }
  }
  quotients.sort((a, b) => b.quotient - a.quotient || b.votes - a.votes || a.party.localeCompare(b.party));
  const winners = quotients.slice(0, totalSeats);
  const runnerUp = quotients[totalSeats] || null;
  const seats = {};
  for (const p of Object.keys(partyVotes)) seats[p] = 0;
  for (const w of winners) seats[w.party] += 1;

  const cutoff = winners.length ? winners[winners.length - 1].quotient : 0;
  const marginalToGain = {};
  for (const [party, votes] of Object.entries(partyVotes)) {
    const nextDiv = 2 * seats[party] + 1;
    const needed = Math.floor(cutoff * nextDiv) + 1;
    marginalToGain[party] = Math.max(0, needed - votes);
  }

  let lastMargin = 0;
  if (winners.length && runnerUp) {
    const last = winners[winners.length - 1];
    const safeMin = Math.floor(runnerUp.quotient * last.divisor) + 1;
    lastMargin = Math.max(0, last.votes - safeMin);
  }

  return {
    totalSeats,
    seats,
    cutoff: Math.round(cutoff * 10) / 10,
    lastSeatParty: winners.length ? winners[winners.length - 1].party : '-',
    runnerUpParty: runnerUp ? runnerUp.party : '-',
    runnerUpQuotient: runnerUp ? Math.round(runnerUp.quotient * 10) / 10 : 0,
    lastMargin,
    marginalToGain,
    topQuotients: quotients.slice(0, totalSeats + 4).map((q, idx) => ({
      ...q,
      rank: idx + 1,
      won: idx < totalSeats,
    })),
  };
}

export function analyzeIntraparty(partyVotes, seatsWon, myVotes, teammateVotes) {
  const all = [...teammateVotes, myVotes].sort((a, b) => b - a);
  const rank = all.indexOf(myVotes) + 1;
  const wins = seatsWon > 0 && rank <= seatsWon;
  let gap = 0;
  let status = 'PARTAI BELUM DAPAT KURSI';
  if (seatsWon > 0) {
    if (wins) {
      const nextRival = all[seatsWon] || 0;
      gap = -(myVotes - nextRival);
      status = myVotes - nextRival > 750 ? 'AMAN TERPILIH' : 'RAWAN GESER INTERNAL';
    } else {
      gap = all[seatsWon - 1] - myVotes + 1;
      status = 'KALAH KANIBALISASI INTERNAL';
    }
  }
  return {
    seatsWon,
    rank,
    wins,
    gap,
    status,
    personalSharePct: Math.round((myVotes / Math.max(1, partyVotes)) * 1000) / 10,
  };
}

export function evaluateCoalitionMK60(selectedParties, partiesList, totalValid = 503887) {
  const map = Object.fromEntries(partiesList.map((p) => [p.party, p]));
  let votes = 0;
  let seats = 0;
  for (const name of selectedParties) {
    const p = map[name];
    if (p) {
      votes += p.votes;
      seats += p.seats;
    }
  }
  const votePct = (votes / totalValid) * 100;
  const seatPct = (seats / 45) * 100;
  const eligible = votePct >= 7.5;
  let gov = 'MINORITAS (RAWAN DEADLOCK APBD)';
  if (seats >= 23) gov = 'MAYORITAS KUAT DPRD (≥23 KURSI)';
  else if (seats >= 15) gov = 'KOALISI MENENGAH (BUTUH LOBI FRAKSI)';
  return {
    votes,
    votePct: Math.round(votePct * 100) / 100,
    seats,
    seatPct: Math.round(seatPct * 10) / 10,
    eligible,
    gov,
    thresholdVotes: 37792,
  };
}

export function solveColonelBlotto(districts, myAlloc, opponentStrategy = 'incumbent_defense', custom = {}) {
  const r = custom.contestExponent ?? 0.72;
  const sgRatio = custom.swingGolputRatio ?? 0.50; // 0 = pure swing, 1 = pure golput focus
  const incFloor = custom.incumbentFloor ?? 5.0;
  const totalBudget = 100;
  const rawSum = districts.reduce((acc, d) => acc + Math.max(0, myAlloc[d.id] || 0), 0) || 1;
  const normMy = {};
  for (const d of districts) {
    normMy[d.id] = (Math.max(0, myAlloc[d.id] || 0) / rawSum) * totalBudget;
  }

  const oppWeights = {};
  let oppWsum = 0;
  for (const d of districts) {
    let w = d.dpt;
    if (opponentStrategy === 'incumbent_defense') w = d.dpt * (0.6 + d.incumbent_share_2024);
    else if (opponentStrategy === 'swing_blitz') w = d.dpt * (1.0 + 2.5 * d.swing_index);
    oppWeights[d.id] = w;
    oppWsum += w;
  }
  const oppAlloc = {};
  for (const d of districts) oppAlloc[d.id] = (oppWeights[d.id] / oppWsum) * totalBudget;

  const swingW = 0.15 + (1 - sgRatio) * 0.60;
  const golputW = 0.06 + sgRatio * 0.34;

  function evalAlloc(alloc) {
    let myTot = 0;
    let oppTot = 0;
    const rows = districts.map((d) => {
      const baseVoters = d.dpt * d.turnout_2024;
      const pool = d.dpt * (d.swing_index * swingW + (1 - d.turnout_2024) * golputW);
      const coreMy = baseVoters * (1 - d.incumbent_share_2024) * 0.62;
      const coreOpp = baseVoters * d.incumbent_share_2024 * 0.72;
      const bi = alloc[d.id] + 4;
      const ai = oppAlloc[d.id] + incFloor;
      const csf = Math.pow(bi, r) / (Math.pow(bi, r) + Math.pow(ai, r));
      const myV = Math.round(coreMy + pool * csf);
      const oppV = Math.round(coreOpp + pool * (1 - csf));
      myTot += myV;
      oppTot += oppV;
      return {
        id: d.id,
        name: d.name,
        myBudget: Math.round(alloc[d.id] * 10) / 10,
        oppBudget: Math.round(oppAlloc[d.id] * 10) / 10,
        pool: Math.round(pool),
        myVotes: myV,
        oppVotes: oppV,
        myShare: Math.round((myV / Math.max(1, myV + oppV)) * 1000) / 10,
        win: myV > oppV,
      };
    });
    return { myTot, oppTot, rows };
  }

  const current = evalAlloc(normMy);

  // Nash Best Response hill-climbing
  const best = {};
  for (const d of districts) best[d.id] = 5;
  let rem = totalBudget - 5 * districts.length;
  while (rem > 0) {
    let bestId = districts[0].id;
    let bestGain = -1;
    for (const d of districts) {
      const curB = best[d.id] + 4;
      const nxtB = curB + 1;
      const ai = oppAlloc[d.id] + incFloor;
      const pool = d.dpt * (d.swing_index * swingW + (1 - d.turnout_2024) * golputW);
      const curC = Math.pow(curB, r) / (Math.pow(curB, r) + Math.pow(ai, r));
      const nxtC = Math.pow(nxtB, r) / (Math.pow(nxtB, r) + Math.pow(ai, r));
      const gain = pool * (nxtC - curC);
      if (gain > bestGain) {
        bestGain = gain;
        bestId = d.id;
      }
    }
    best[bestId] += 1;
    rem -= 1;
  }
  const opt = evalAlloc(best);
  const topPair = Object.entries(best).sort((a, b) => b[1] - a[1])[0];
  const topName = districts.find((d) => d.id === topPair[0])?.name || topPair[0];

  const notes = [];
  if (r > 0.9) {
    notes.push(`Contest Exponent tinggi (r = ${r.toFixed(2)}): kompetisi bersifat agresif/winner-take-all — memusatkan logistik di ${topName} (${topPair[1]} poin) jauh lebih produktif daripada sebar merata.`);
  } else if (r < 0.55) {
    notes.push(`Contest Exponent rendah (r = ${r.toFixed(2)}): diminishing returns terjadi sangat cepat — penambahan logistik berlebih di 1 kecamatan tidak efisien; sebaran lebih merata disarankan.`);
  } else {
    notes.push(`Contest Exponent seimbang (r = ${r.toFixed(2)}): rezim Tullock moderat dengan prioritas tertinggi di ${topName} (${topPair[1]} poin).`);
  }
  if (sgRatio > 0.62) {
    notes.push(`Fokus Aktivasi Golput (${Math.round(sgRatio * 100)}%): bobot kecamatan ber-DPT besar & golput tinggi (Lowokwaru & Kedungkandang) meningkat untuk menarik 234rb non-pemilih.`);
  } else if (sgRatio < 0.38) {
    notes.push(`Fokus Rebut Swing Voters (${Math.round((1 - sgRatio) * 100)}%): sumber daya terkonsentrasi kuat pada battleground Lowokwaru (swing 86%) & Blimbing (swing 56%).`);
  }
  if (incFloor >= 8) {
    notes.push(`Incumbent Floor tinggi (${incFloor.toFixed(1)}): mencerminkan dominasi birokrasi/baliho petahana yang kuat sehingga butuh konsentrasi budget lebih tinggi untuk membalik margin.`);
  } else if (incFloor <= 3) {
    notes.push(`Incumbent Floor rendah (${incFloor.toFixed(1)}): petahana rentan atau tidak maju lagi — peluang terobosan di semua kecamatan terbuka lebar.`);
  }

  return {
    myTot: current.myTot,
    oppTot: current.oppTot,
    mySharePct: Math.round((current.myTot / Math.max(1, current.myTot + current.oppTot)) * 1000) / 10,
    win: current.myTot > current.oppTot,
    rows: current.rows,
    nashBest: best,
    nashSharePct: Math.round((opt.myTot / Math.max(1, opt.myTot + opt.oppTot)) * 1000) / 10,
    efficiencyGap: Math.max(0, opt.myTot - current.myTot),
    explanations: notes,
  };
}

export function simulateSpatialPolicy(districts, platform, awareness = 68, incGap = 1.0, custom = {}) {
  const issues = ['banjir', 'pangan', 'pasar_parkir', 'dana_rt', 'umkm_kerja'];
  const issueLabels = {
    banjir: 'Banjir & Drainase',
    pangan: 'Harga Pangan',
    pasar_parkir: 'Pasar Besar & Parkir',
    dana_rt: 'Dana Rp 50 Jt/RT',
    umkm_kerja: 'UMKM & Kerja Muda',
  };
  const incPos = { banjir: 42, pangan: 58, pasar_parkir: 64, dana_rt: 72, umkm_kerja: 65 };
  const spatialBeta = custom.spatialBeta ?? 2.2;
  const awarenessBeta = custom.awarenessBeta ?? 0.65;
  const mults = custom.issueMults || { banjir: 1, pangan: 1, pasar_parkir: 1, dana_rt: 1, umkm_kerja: 1 };

  let totCand = 0;
  let totInc = 0;
  let totGolput = 0;

  const rows = districts.map((d) => {
    const rawW = {};
    let wSum = 0;
    for (const k of issues) {
      rawW[k] = d.issue_weights[k] * Math.max(0.2, mults[k] ?? 1);
      wSum += rawW[k];
    }
    let distC = 0;
    let distI = 0;
    for (const k of issues) {
      const w = rawW[k] / (wSum || 1);
      distC += w * Math.pow((d.issue_ideal[k] - (platform[k] ?? 50)) / 100, 2);
      distI += w * Math.pow((d.issue_ideal[k] - incPos[k]) / 100, 2);
    }
    const retro = d.incumbent_vulnerability * 0.32 * incGap;
    const awareBoost = ((awareness - 55) / 100) * awarenessBeta;
    const uC = -spatialBeta * distC + awareBoost + 0.15;
    const uI = -spatialBeta * distI + 0.28 - retro;
    const expC = Math.exp(Math.max(-5, Math.min(5, uC * 2.4)));
    const expI = Math.exp(Math.max(-5, Math.min(5, uI * 2.4)));
    const pC = expC / (expC + expI);

    const resonance = Math.max(0, 1 - Math.sqrt(distC));
    const golputPool = d.dpt * (1 - d.turnout_2024);
    const mobilized = Math.round(golputPool * 0.14 * resonance * (awareness / 100));
    const baseActive = Math.round(d.dpt * d.turnout_2024);
    const cVotes = Math.round(baseActive * pC + mobilized * 0.72);
    const iVotes = Math.round(baseActive * (1 - pC) + mobilized * 0.28);
    totCand += cVotes;
    totInc += iVotes;
    totGolput += mobilized;

    return {
      id: d.id,
      name: d.name,
      resonancePct: Math.round(resonance * 1000) / 10,
      candSharePct: Math.round((cVotes / Math.max(1, cVotes + iVotes)) * 1000) / 10,
      candVotes: cVotes,
      incVotes: iVotes,
      golputMobilized: mobilized,
    };
  });

  const sharePct = Math.round((totCand / Math.max(1, totCand + totInc)) * 1000) / 10;

  // Build real-time diagnostic explanations whenever weights deviate from baseline
  const notes = [];
  if (incGap > 1.15) {
    notes.push(`Bobot Retrospective Fiorina diperbesar (${incGap.toFixed(2)}×): pemilih menghukum petahana lebih keras atas lonjakan 298 titik banjir & belanja modal 8,54% — Lowokwaru & Blimbing berbalik signifikan ke penantang.`);
  } else if (incGap < 0.85) {
    notes.push(`Bobot Retrospective Fiorina diperkecil (${incGap.toFixed(2)}×): pemilih cenderung memaafkan celah kinerja petahana (mis. karena puas dengan pertumbuhan 5,92% & IPM 84,06); penantang wajib unggul jauh di isu & awareness.`);
  }
  if (spatialBeta > 2.6) {
    notes.push(`Sensitivitas Downsian tinggi (β = ${spatialBeta.toFixed(1)}): perilaku pemilih diasumsikan sangat rasional/programatik (khas segmen kampus Lowokwaru & Klojen) — penajaman tema debat langsung mendongkrak suara.`);
  } else if (spatialBeta < 1.6) {
    notes.push(`Sensitivitas Downsian rendah (β = ${spatialBeta.toFixed(1)}): pemilih kurang terpengaruh program kebijakan & lebih ditentukan oleh patronase/popularitas/mesin partai.`);
  }
  if (awarenessBeta > 0.85) {
    notes.push(`Bobot Awareness tinggi (${awarenessBeta.toFixed(2)}): dominasi pengenalan figur, konten TikTok/IG & kehadiran darat menjadi faktor paling menentukan dibanding posisi isu.`);
  } else if (awarenessBeta < 0.45) {
    notes.push(`Bobot Awareness rendah (${awarenessBeta.toFixed(2)}): pengenalan nama saja tidak cukup; kandidat baru dengan program tajam tetap mampu menyalip petahana.`);
  }
  const boosted = issues.filter((k) => (mults[k] ?? 1) >= 1.35).map((k) => `${issueLabels[k]} (${(mults[k]).toFixed(1)}×)`);
  const lowered = issues.filter((k) => (mults[k] ?? 1) <= 0.7).map((k) => `${issueLabels[k]} (${(mults[k]).toFixed(1)}×)`);
  if (boosted.length) {
    notes.push(`Prioritas Isu Diperbesar: ${boosted.join(', ')} — menaikkan dampak elektoral tema tersebut saat kampanye & debat publik.`);
  }
  if (lowered.length) {
    notes.push(`Prioritas Isu Diturunkan: ${lowered.join(', ')} — mengecilkan sensitivitas pemilih pada topik tersebut.`);
  }
  if (!notes.length) {
    notes.push('Model menggunakan kalibrasi empiris standar Kota Malang (Downs β=2.2, Fiorina γ=1.0, Awareness=0.65, bobot isu 1.0×). Geser bobot di atas untuk melihat skenario sensitivitas & penjelasannya.');
  }

  return {
    totCand,
    totInc,
    sharePct,
    golputMobilized: totGolput,
    turnoutPct: Math.round(((totCand + totInc) / 660774) * 1000) / 10,
    explanations: notes,
    rows,
  };
}

const POS_WORDS = ['tumbuh', 'melesat', 'resmikan', 'stabil', 'terkendali', 'kolaborasi', 'mantap', 'keren', 'berhasil', 'gratis', 'solusi', 'apresiasi', 'turun kemiskinan'];
const NEG_WORDS = ['banjir', 'genangan', 'macet', 'timpang', 'stagnan', 'tertunda', 'menjerit', 'naik', 'mahal', 'lambat', 'ribet', 'protes', 'kecewa', 'rendah', 'bau', 'sampah', 'kritis', 'susah'];

export function classifyMalangText(text, rules) {
  const low = text.toLowerCase();
  const matched = [];
  for (const r of rules) {
    if (!r.active) continue;
    const hits = r.keywords.filter((kw) => low.includes(kw.toLowerCase()));
    if (hits.length) matched.push({ topic: r.topic, hits, weight: r.weight });
  }
  const pos = POS_WORDS.filter((w) => low.includes(w)).length;
  const neg = NEG_WORDS.filter((w) => low.includes(w)).length;
  const sentiment = pos + neg === 0 ? 0 : Math.round(((pos - neg) / (pos + neg)) * 100) / 100;
  const hashtags = (text.match(/#\w+/g) || []).length;
  const exclaims = (text.match(/!/g) || []).length;
  const cib = Math.min(0.95, Math.round((0.08 + hashtags * 0.22 + exclaims * 0.12) * 100) / 100);
  return {
    primaryTopic: matched.length ? matched[0].topic : 'Umum / Lainnya',
    matched,
    sentiment,
    cib,
  };
}

export function parseAndSanitizeCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return { ok: false, error: 'CSV harus memiliki header dan minimal 1 baris data.' };
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const req = ['kelurahan', 'rw', 'rt', 'tps', 'dpt'];
  const missing = req.filter((c) => !headers.includes(c));
  if (missing.length) return { ok: false, error: `Kolom wajib hilang: ${missing.join(', ')}` };

  const piiSet = new Set(['nik', 'no_ktp', 'ktp', 'telepon', 'no_hp', 'hp', 'whatsapp', 'wa', 'alamat_lengkap']);
  const scrubbed = headers.filter((h) => piiSet.has(h));
  const records = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((v) => v.trim());
    const obj = {};
    headers.forEach((h, idx) => {
      if (!piiSet.has(h)) obj[h] = cols[idx] || '';
    });
    const dpt = parseInt((obj.dpt || '0').replace(/[^\d]/g, ''), 10) || 0;
    const target = parseInt((obj.target_suara || '0').replace(/[^\d]/g, ''), 10) || Math.round(dpt * 0.5);
    records.push({
      kelurahan: obj.kelurahan || 'Unknown',
      rw: obj.rw || '-',
      rt: obj.rt || '-',
      tps: obj.tps || '-',
      dpt,
      target_votes: target,
      swing_pct: parseFloat(obj.swing_pct) || 35,
      top_issue: obj.isu_utama || obj.top_issue || 'Belum dipetakan',
      relawan_status: obj.status_saksi || obj.relawan_status || 'Terunggah',
    });
  }
  return { ok: true, count: records.length, scrubbed, records };
}
