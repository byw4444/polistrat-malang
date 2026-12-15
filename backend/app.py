"""
PoliStrat Intelligence — Cloud-Ready FastAPI Backend (Pilot: Kota Malang).
Exposes Dual-Mode Pilkada & Pileg analytics, Game Theory solvers,
GeoJSON 57 Kelurahan, Incumbent Audit, SNA Spider Web, KOL Profiling,
Hybrid Data Scrapers, and UU PDP-Compliant Field CSV Upload.
"""

from __future__ import annotations
import json
from pathlib import Path
from typing import Dict, List, Any, Optional

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from backend.data.malang_dataset import (
    MACRO_MALANG,
    PARTY_SUMMARY_2024,
    DISTRICTS_MALANG,
    MARKET_PRICES_DEC_2026,
    INCUMBENT_PROMISES,
    MONITORING_RULES,
    PLATFORM_PROFILES,
    SOCIAL_MEDIA_FEED,
    DEMOGRAPHICS_MALANG,
    SNA_GRAPH,
    KOL_PROFILES,
    SAMPLE_RWRT_TPS,
)
from backend.engine.game_theory import (
    allocate_sainte_lague,
    analyze_intraparty_competition,
    compute_coalition_power_indices,
    evaluate_coalition_mk60,
    solve_colonel_blotto,
    simulate_spatial_policy,
    compute_sna_metrics,
)
from backend.scrapers.connectors import (
    BPSMalangClient,
    SiskaperbapoPriceScraper,
    MalangNewsCollector,
    RulesEngineAnalyzer,
    FieldDataCSVIngestor,
)

ROOT = Path(__file__).resolve().parents[1]
GEO_FILE = ROOT / "data" / "geojson" / "kota_malang_simplified.json"

app = FastAPI(
    title="PoliStrat Intelligence API — Kota Malang",
    description="Dual-Mode Political Strategy Simulator & Cloud War Room (Pilkada & Pileg)",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BlottoRequest(BaseModel):
    allocation: Dict[str, float] = Field(..., description="Budget points per kecamatan id (klojen, blimbing, kedungkandang, sukun, lowokwaru)")
    opponent_strategy: str = Field("incumbent_defense", description="proportional | incumbent_defense | swing_blitz")
    contest_exponent: float = 0.72
    swing_vs_golput_ratio: float = 0.50
    incumbent_floor: float = 5.0


class SpatialPolicyRequest(BaseModel):
    platform: Dict[str, float] = Field(..., description="0-100 scores for banjir, pangan, pasar_parkir, dana_rt, umkm_kerja")
    awareness_score: float = 65.0
    incumbent_gap_intensity: float = 1.0
    spatial_beta: float = 2.2
    awareness_beta: float = 0.65
    issue_weight_multipliers: Optional[Dict[str, float]] = None


class CoalitionRequest(BaseModel):
    selected_parties: List[str]


class SainteLagueRequest(BaseModel):
    dapil_id: str
    vote_adjustments: Dict[str, int] = Field(default_factory=dict)
    candidate_party: Optional[str] = None
    candidate_personal_votes: int = 3500


class RuleClassifyRequest(BaseModel):
    text: str


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "pilot": "Kota Malang", "modes": ["pilkada", "pileg"]}


@app.get("/api/bootstrap")
def bootstrap_payload() -> Dict[str, Any]:
    """Returns full verified baseline bundle for Kota Malang dashboard."""
    geo_data = json.loads(GEO_FILE.read_text(encoding="utf-8")) if GEO_FILE.exists() else {}
    party_seats = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    power_indices = compute_coalition_power_indices(party_seats, quota=23)
    sna_computed = compute_sna_metrics(SNA_GRAPH["nodes"], SNA_GRAPH["edges"])
    dapil_allocations = {
        d["id"]: allocate_sainte_lague(d["pileg_votes_2024"], d["seats_dprd"])
        for d in DISTRICTS_MALANG
    }
    return {
        "macro": MACRO_MALANG,
        "parties": PARTY_SUMMARY_2024,
        "districts": DISTRICTS_MALANG,
        "demographics": DEMOGRAPHICS_MALANG,
        "geo": geo_data,
        "market_prices": MARKET_PRICES_DEC_2026,
        "incumbent_promises": INCUMBENT_PROMISES,
        "monitoring_rules": MONITORING_RULES,
        "platform_profiles": PLATFORM_PROFILES,
        "social_feed": SOCIAL_MEDIA_FEED,
        "sna": {**sna_computed, "edges": SNA_GRAPH["edges"]},
        "kols": KOL_PROFILES,
        "sample_rwrt_tps": SAMPLE_RWRT_TPS,
        "coalition_power": power_indices,
        "dapil_sainte_lague": dapil_allocations,
    }


@app.post("/api/simulate/blotto")
def api_blotto(req: BlottoRequest) -> Dict[str, Any]:
    return solve_colonel_blotto(
        districts=DISTRICTS_MALANG,
        my_allocation=req.allocation,
        opponent_strategy=req.opponent_strategy,
        contest_exponent=req.contest_exponent,
        swing_vs_golput_ratio=req.swing_vs_golput_ratio,
        incumbent_floor=req.incumbent_floor,
    )


@app.post("/api/simulate/spatial")
def api_spatial(req: SpatialPolicyRequest) -> Dict[str, Any]:
    return simulate_spatial_policy(
        districts=DISTRICTS_MALANG,
        candidate_platform=req.platform,
        awareness_score=req.awareness_score,
        incumbent_gap_intensity=req.incumbent_gap_intensity,
        spatial_beta=req.spatial_beta,
        awareness_beta=req.awareness_beta,
        issue_weight_multipliers=req.issue_weight_multipliers,
    )


@app.post("/api/simulate/coalition")
def api_coalition(req: CoalitionRequest) -> Dict[str, Any]:
    votes = {p["party"]: p["votes"] for p in PARTY_SUMMARY_2024}
    seats = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    return evaluate_coalition_mk60(req.selected_parties, votes, seats)


@app.post("/api/simulate/sainte-lague")
def api_sainte_lague(req: SainteLagueRequest) -> Dict[str, Any]:
    dist = next((d for d in DISTRICTS_MALANG if d["id"] == req.dapil_id), None)
    if not dist:
        raise HTTPException(status_code=404, detail=f"Dapil '{req.dapil_id}' tidak ditemukan.")
    votes = dict(dist["pileg_votes_2024"])
    for party, delta in req.vote_adjustments.items():
        votes[party] = max(0, votes.get(party, 0) + delta)
    alloc = allocate_sainte_lague(votes, dist["seats_dprd"])
    intraparty = None
    if req.candidate_party:
        teammate_votes = [
            inc["votes"]
            for inc in dist["top_dprd_incumbents"]
            if inc["party"] == req.candidate_party
        ]
        intraparty = analyze_intraparty_competition(
            party_total_votes=votes.get(req.candidate_party, 0),
            party_seats_won=alloc["seats"].get(req.candidate_party, 0),
            candidate_personal_votes=req.candidate_personal_votes,
            incumbent_teammate_votes=teammate_votes,
        )
    return {"dapil": dist["dapil"], "kecamatan": dist["name"], "allocation": alloc, "intraparty": intraparty}


@app.post("/api/rules/classify")
def api_classify_text(req: RuleClassifyRequest) -> Dict[str, Any]:
    return RulesEngineAnalyzer().classify_text(req.text)


@app.get("/api/scrapers/status")
def api_scrapers_status(live: bool = False) -> Dict[str, Any]:
    return {
        "bps": BPSMalangClient().fetch_latest_indicators(live=live),
        "siskaperbapo": SiskaperbapoPriceScraper().fetch_malang_prices(live=live),
        "news": MalangNewsCollector().collect(live=live, limit=6),
    }


@app.post("/api/field-data/upload")
async def api_upload_field_csv(file: UploadFile = File(...)) -> Dict[str, Any]:
    raw = (await file.read()).decode("utf-8", errors="ignore")
    result = FieldDataCSVIngestor().parse_and_sanitize(raw)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error"))
    return result
