"""
Exports the verified Kota Malang intelligence bundle (57-kelurahan real GeoJSON,
KPU 2024 Pilwali & Pileg, BPS 2025-2026, APBD 2026, Market Prices, Incumbent Audit,
Shapley-Shubik, Sainte-Laguë, SNA metrics, KOL profiles) to JSON for frontend consumption.
"""

from __future__ import annotations
import json
from pathlib import Path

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
    compute_coalition_power_indices,
    compute_sna_metrics,
)

ROOT = Path(__file__).resolve().parents[2]
GEO_FILE = ROOT / "data" / "geojson" / "kota_malang_simplified.json"
OUT_BUNDLE = ROOT / "data" / "bootstrap_malang.json"


def export_bundle() -> Path:
    geo_data = json.loads(GEO_FILE.read_text(encoding="utf-8"))
    # Strip raw lon/lat rings from compact web bundle (keep svg_path & centroid for ultra-fast rendering)
    compact_geo = {
        "meta": geo_data["meta"],
        "features": [
            {k: v for k, v in feat.items() if k != "rings"}
            for feat in geo_data["features"]
        ],
    }

    party_seats = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    power_indices = compute_coalition_power_indices(party_seats, quota=23)
    sna_computed = compute_sna_metrics(SNA_GRAPH["nodes"], SNA_GRAPH["edges"])
    dapil_allocations = {
        d["id"]: allocate_sainte_lague(d["pileg_votes_2024"], d["seats_dprd"])
        for d in DISTRICTS_MALANG
    }

    bundle = {
        "macro": MACRO_MALANG,
        "parties": PARTY_SUMMARY_2024,
        "districts": DISTRICTS_MALANG,
        "demographics": DEMOGRAPHICS_MALANG,
        "geo": compact_geo,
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
    OUT_BUNDLE.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return OUT_BUNDLE


if __name__ == "__main__":
    p = export_bundle()
    data = json.loads(p.read_text(encoding="utf-8"))
    print(f"Exported {p} ({p.stat().st_size:,} bytes)")
    print("Top Shapley-Shubik:", [(x["party"], x["seats"], x["shapley_shubik_pct"]) for x in data["coalition_power"]["parties"][:5]])
    print("Top SNA Bridges:", data["sna"]["top_bridges"])
