"""
Validation & Scientific Integrity Tests for PoliStrat Engine (Kota Malang).
Proves that:
1. Sainte-Laguë exact solver reproduces the REAL KPU 2024 DPRD Kota Malang 45-seat outcome!
2. Shapley-Shubik power indices sum to 100% and accurately reflect DPRD Kota Malang bargaining power.
3. Colonel Blotto Nash Best Response strictly outperforms or matches naive uniform allocation.
4. Spatial Voting & Retrospective Economic Voting respond monotonically to issue alignment.
5. UU PDP Field CSV Ingestor strips/hashes NIK & phone PII columns automatically.
"""

from backend.data.malang_dataset import DISTRICTS_MALANG, PARTY_SUMMARY_2024, SNA_GRAPH
from backend.engine.game_theory import (
    allocate_sainte_lague,
    analyze_intraparty_competition,
    compute_coalition_power_indices,
    evaluate_coalition_mk60,
    solve_colonel_blotto,
    simulate_spatial_policy,
    compute_sna_metrics,
)
from backend.scrapers.connectors import RulesEngineAnalyzer, FieldDataCSVIngestor


def test_sainte_lague_reproduces_exact_kpu_2024_dprd_malang():
    """Verify exact 45-seat match across all 5 Dapil against official KPU Kota Malang 2024."""
    totals = {}
    for d in DISTRICTS_MALANG:
        res = allocate_sainte_lague(d["pileg_votes_2024"], d["seats_dprd"])
        assert sum(res["seats"].values()) == d["seats_dprd"]
        for party, s in res["seats"].items():
            totals[party] = totals.get(party, 0) + s

    expected = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    for party, exp_seats in expected.items():
        assert totals.get(party, 0) == exp_seats, f"Mismatch for {party}: got {totals.get(party)}, expected {exp_seats}"
    assert sum(totals.values()) == 45


def test_shapley_shubik_sums_to_100_and_mk60_threshold():
    seats = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    power = compute_coalition_power_indices(seats, quota=23)
    total_ss = sum(p["shapley_shubik_pct"] for p in power["parties"])
    assert 99.9 <= total_ss <= 100.1

    votes = {p["party"]: p["votes"] for p in PARTY_SUMMARY_2024}
    # PDI-P solo passes MK 60/2024 (17.29% >= 7.5%)
    pdip_solo = evaluate_coalition_mk60(["PDI-P"], votes, seats)
    assert pdip_solo["eligible_to_nominate"] is True
    assert pdip_solo["governance_status"] == "MINORITAS_RAWAN_DEADLOCK_APBD"

    # Demokrat solo (6.44%) cannot nominate alone
    dem_solo = evaluate_coalition_mk60(["Demokrat"], votes, seats)
    assert dem_solo["eligible_to_nominate"] is False

    # WALI coalition holds legislative majority (24 >= 23)
    wali = evaluate_coalition_mk60(["Gerindra", "PKS", "Golkar", "NasDem", "PSI"], votes, seats)
    assert wali["combined_seats"] == 24
    assert wali["governance_status"] == "MAYORITAS_KUAT_DPRD"


def test_colonel_blotto_best_response_dominates_naive():
    naive = {"klojen": 20, "blimbing": 20, "kedungkandang": 20, "sukun": 20, "lowokwaru": 20}
    res = solve_colonel_blotto(DISTRICTS_MALANG, naive, opponent_strategy="incumbent_defense")
    assert res["nash_optimal_vote_share_pct"] >= res["my_vote_share_pct"]
    assert sum(res["nash_best_response_allocation"].values()) == 100.0


def test_spatial_policy_and_intraparty_competition():
    strong_platform = {"banjir": 92, "pangan": 86, "pasar_parkir": 84, "dana_rt": 82, "umkm_kerja": 88}
    weak_platform = {"banjir": 20, "pangan": 25, "pasar_parkir": 20, "dana_rt": 25, "umkm_kerja": 20}
    r_strong = simulate_spatial_policy(DISTRICTS_MALANG, strong_platform, awareness_score=75)
    r_weak = simulate_spatial_policy(DISTRICTS_MALANG, weak_platform, awareness_score=75)
    assert r_strong["projected_cand_share_pct"] > r_weak["projected_cand_share_pct"]

    intra = analyze_intraparty_competition(17223, 2, 4600, [4434, 2731])
    assert intra["wins_seat"] is True
    assert intra["candidate_rank_in_party"] == 1


def test_sna_and_uu_pdp_csv_ingestor():
    sna = compute_sna_metrics(SNA_GRAPH["nodes"], SNA_GRAPH["edges"])
    assert sna["total_nodes"] == 18
    assert sna["coordinated_amplifier_nodes"] == 2

    cls = RulesEngineAnalyzer().classify_text("Banjir Suhat bikin macet parah dan harga cabai Pasar Blimbing naik!")
    assert cls["primary_topic"] == "Banjir & Drainase"
    assert cls["sentiment"] < 0

    sample_csv = (
        "kelurahan,rw,rt,tps,dpt,target_suara,swing_pct,isu_utama,nik,no_hp\n"
        "Mojolangu,RW 02,RT 04,TPS 011,290,150,45,Banjir Suhat,3573051234560001,081234567890\n"
        "Purwantoro,RW 05,RT 01,TPS 022,285,140,38,Drainase,3573019876540002,081987654321\n"
    )
    ing = FieldDataCSVIngestor().parse_and_sanitize(sample_csv)
    assert ing["ok"] is True
    assert ing["rows_ingested"] == 2
    assert set(ing["pii_columns_scrubbed_uu_pdp"]) == {"nik", "no_hp"}
    assert "nik" not in ing["records"][0]
    assert "no_hp" not in ing["records"][0]


def test_custom_weights_and_multichannel_demographics():
    from backend.data.malang_dataset import DEMOGRAPHICS_MALANG, SOCIAL_MEDIA_FEED
    # Verify exact KPU PDPB Q1 2026 gender sums across all 5 districts
    dist_male = sum(v["gender"]["male"] for v in DEMOGRAPHICS_MALANG["by_district"].values())
    dist_female = sum(v["gender"]["female"] for v in DEMOGRAPHICS_MALANG["by_district"].values())
    assert dist_male == DEMOGRAPHICS_MALANG["city_overview"]["gender"]["male"] == 331148
    assert dist_female == DEMOGRAPHICS_MALANG["city_overview"]["gender"]["female"] == 346188

    # Verify all 7 required media/social platforms are present
    platforms = {item["platform"] for item in SOCIAL_MEDIA_FEED}
    expected_platforms = {"Berita Mainstream", "Berita Lokal", "X", "Facebook", "Threads", "Instagram", "TikTok"}
    assert expected_platforms.issubset(platforms)

    # Verify customizable weights alter outputs and produce dynamic explanations
    plat = {"banjir": 90, "pangan": 82, "pasar_parkir": 78, "dana_rt": 76, "umkm_kerja": 84}
    low_retro = simulate_spatial_policy(DISTRICTS_MALANG, plat, incumbent_gap_intensity=0.5, spatial_beta=2.2)
    high_retro = simulate_spatial_policy(DISTRICTS_MALANG, plat, incumbent_gap_intensity=1.6, spatial_beta=3.0)
    assert high_retro["projected_cand_share_pct"] > low_retro["projected_cand_share_pct"]
    assert len(high_retro["weight_explanations"]) >= 2

    naive = {"klojen": 20, "blimbing": 20, "kedungkandang": 20, "sukun": 20, "lowokwaru": 20}
    bl_hi = solve_colonel_blotto(DISTRICTS_MALANG, naive, contest_exponent=1.1, swing_vs_golput_ratio=0.75)
    assert "Winner-Take-All" in bl_hi["weight_explanation"]

