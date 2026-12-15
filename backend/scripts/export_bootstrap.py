"""
Exports the verified Kota Malang intelligence bundle (57-kelurahan real GeoJSON with areas/densities,
BPBD street-level flood pins, Diskopindag traditional markets by class, KPU 2024 Pilwali & Pileg,
BPS 2025-2026, LKPJ & Perda APBD 2026 breakdown, Commodity benchmarks vs Jatim/National,
Top 10 Media, Enriched Social Feed, Ecosystem & Actor SNA, Enriched KOLs, Real Debate Themes,
and Interactive Game Theory Wizard config) to JSON for frontend consumption.
"""

from __future__ import annotations
import json
import shutil
from pathlib import Path
from typing import Dict, Any, List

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
from backend.data.malang_enrichment import (
    FLOOD_HOTSPOTS_BPBD,
    TRADITIONAL_MARKETS_MALANG,
    INCUMBENT_VISION_LKPJ,
    APBD_ECONOMY_DETAIL,
    MARKET_PRICES_BENCHMARK,
    TOP_10_MEDIA,
    SOCIAL_MEDIA_FEED_V2,
    SNA_NODE_TAGS,
    SNA_ACTORS_GRAPH,
    KOL_PROFILES_V2,
    DEBATE_TOPICS_REAL,
    WIZARD_CONFIG,
)
from backend.engine.game_theory import (
    allocate_sainte_lague,
    compute_coalition_power_indices,
    compute_sna_metrics,
)

ROOT = Path(__file__).resolve().parents[2]
GEO_FILE = ROOT / "data" / "geojson" / "kota_malang_simplified.json"
OUT_BUNDLE = ROOT / "data" / "bootstrap_malang.json"
FRONTEND_BUNDLE = ROOT / "frontend" / "src" / "data" / "bootstrap_malang.json"


def project_lonlat(proj: Dict[str, float], lon: float, lat: float) -> List[float]:
    x = proj["ox"] + (lon - proj["min_lon"]) * proj["cos_lat"] * proj["scale"]
    y = proj["oy"] + (proj["max_lat"] - lat) * proj["scale"]
    return [round(x, 1), round(y, 1)]


def compute_geo_highlights(features: List[Dict[str, Any]], districts: List[Dict[str, Any]]) -> Dict[str, Any]:
    # Aggregate kecamatan metrics from exact 57-kelurahan features
    kec_agg: Dict[str, Dict[str, Any]] = {}
    for f in features:
        k = f["kecamatan"]
        if k not in kec_agg:
            kec_agg[k] = {"name": k, "pop": 0, "dpt": 0, "area_km2": 0.0, "kel_count": 0, "rw": 0, "rt": 0, "tps": 0}
        kec_agg[k]["pop"] += f["pop_2026"]
        kec_agg[k]["dpt"] += f["dpt_est"]
        kec_agg[k]["area_km2"] += f.get("area_km2", 1.0)
        kec_agg[k]["kel_count"] += 1
        kec_agg[k]["rw"] += f["rw_count"]
        kec_agg[k]["rt"] += f["rt_count"]
        kec_agg[k]["tps"] += f["tps_count"]

    kec_list = []
    for k, v in kec_agg.items():
        v["area_km2"] = round(v["area_km2"], 2)
        v["density_km2"] = round(v["pop"] / max(0.1, v["area_km2"]))
        d_match = next((d for d in districts if d["name"].lower() == k.lower()), None)
        v["id"] = d_match["id"] if d_match else k.lower()
        v["rep_kel"] = max([f for f in features if f["kecamatan"] == k], key=lambda x: x["pop_2026"])["name"]
        kec_list.append(v)

    kel_densest = max(features, key=lambda x: x["density_km2"])
    kel_largest = max(features, key=lambda x: x["area_km2"])
    kel_smallest = min(features, key=lambda x: x["area_km2"])
    kel_most_pop = max(features, key=lambda x: x["pop_2026"])
    kel_least_pop = min(features, key=lambda x: x["pop_2026"])

    kec_densest = max(kec_list, key=lambda x: x["density_km2"])
    kec_largest = max(kec_list, key=lambda x: x["area_km2"])
    kec_smallest = min(kec_list, key=lambda x: x["area_km2"])
    kec_most_pop = max(kec_list, key=lambda x: x["pop"])

    return {
        "kecamatan": {
            "terpadat": {"name": kec_densest["name"], "value": f"{kec_densest['density_km2']:,}".replace(",", ".") + " jiwa/km²", "sub": f"Luas {kec_densest['area_km2']} km² · {kec_densest['kel_count']} kel.", "rep_kel": kec_densest["rep_kel"]},
            "terluas": {"name": kec_largest["name"], "value": f"{kec_largest['area_km2']} km²", "sub": "36,2% total luas Kota Malang (12 kel.)", "rep_kel": kec_largest["rep_kel"]},
            "tersempit": {"name": kec_smallest["name"], "value": f"{kec_smallest['area_km2']} km²", "sub": "Pusat CBD & pemerintahan (11 kel.)", "rep_kel": kec_smallest["rep_kel"]},
            "terbanyak_penduduk": {"name": kec_most_pop["name"], "value": f"{kec_most_pop['pop']:,}".replace(",", ".") + " jiwa", "sub": "DPT PDPB 2026 terbesar (163.054 · 11 kursi)", "rep_kel": kec_most_pop["rep_kel"]},
        },
        "kelurahan": {
            "terpadat": {"name": kel_densest["name"], "kecamatan": kel_densest["kecamatan"], "value": f"{kel_densest['density_km2']:,}".replace(",", ".") + " jiwa/km²", "sub": f"Luas {kel_densest['area_km2']} km² · {kel_densest['pop_2026']:,}".replace(",", ".") + " jiwa"},
            "terluas": {"name": kel_largest["name"], "kecamatan": kel_largest["kecamatan"], "value": f"{kel_largest['area_km2']} km²", "sub": f"Kec. {kel_largest['kecamatan']} · Agro-urban timur"},
            "tersempit": {"name": kel_smallest["name"], "kecamatan": kel_smallest["kecamatan"], "value": f"{kel_smallest['area_km2']} km²", "sub": f"Kec. {kel_smallest['kecamatan']} · Bantaran Brantas padat"},
            "terbanyak_penduduk": {"name": kel_most_pop["name"], "kecamatan": kel_most_pop["kecamatan"], "value": f"{kel_most_pop['pop_2026']:,}".replace(",", ".") + " jiwa", "sub": f"{kel_most_pop['rw_count']} RW / {kel_most_pop['rt_count']} RT · {kel_most_pop['tps_count']} TPS"},
            "tersedikit_penduduk": {"name": kel_least_pop["name"], "kecamatan": kel_least_pop["kecamatan"], "value": f"{kel_least_pop['pop_2026']:,}".replace(",", ".") + " jiwa", "sub": f"Kec. {kel_least_pop['kecamatan']} · Kawasan Kampus UB"},
        },
    }


def export_bundle() -> Path:
    geo_data = json.loads(GEO_FILE.read_text(encoding="utf-8"))
    proj = geo_data["meta"]["projection"]

    # Strip raw lon/lat rings from compact web bundle (keep svg_path, area_km2, density_km2, centroid)
    compact_geo = {
        "meta": geo_data["meta"],
        "features": [
            {k: v for k, v in feat.items() if k != "rings"}
            for feat in geo_data["features"]
        ],
    }

    geo_highlights = compute_geo_highlights(compact_geo["features"], DISTRICTS_MALANG)

    flood_pins = [
        {**fl, "svg_xy": project_lonlat(proj, fl["lon"], fl["lat"])}
        for fl in FLOOD_HOTSPOTS_BPBD
    ]
    market_pins = [
        {**mk, "svg_xy": project_lonlat(proj, mk["lon"], mk["lat"])}
        for mk in TRADITIONAL_MARKETS_MALANG
    ]

    party_seats = {p["party"]: p["seats"] for p in PARTY_SUMMARY_2024}
    power_indices = compute_coalition_power_indices(party_seats, quota=23)

    # Enrich ecosystem SNA nodes with topic & channel tags
    sna_nodes_tagged = [
        {**n, **SNA_NODE_TAGS.get(n["id"], {"topics": [], "channels": []})}
        for n in SNA_GRAPH["nodes"]
    ]
    sna_computed = compute_sna_metrics(sna_nodes_tagged, SNA_GRAPH["edges"])
    sna_actors_computed = compute_sna_metrics(SNA_ACTORS_GRAPH["nodes"], SNA_ACTORS_GRAPH["edges"])

    dapil_allocations = {
        d["id"]: allocate_sainte_lague(d["pileg_votes_2024"], d["seats_dprd"])
        for d in DISTRICTS_MALANG
    }

    bundle = {
        "macro": {**MACRO_MALANG, "ipm_2025_score": 85.55, "tpt_2025_pct": 5.69, "gini_ratio": 0.418},
        "parties": PARTY_SUMMARY_2024,
        "districts": DISTRICTS_MALANG,
        "demographics": DEMOGRAPHICS_MALANG,
        "geo": compact_geo,
        "geo_highlights": geo_highlights,
        "flood_pins": flood_pins,
        "traditional_markets": market_pins,
        "market_prices": MARKET_PRICES_BENCHMARK,
        "incumbent_vision_lkpj": INCUMBENT_VISION_LKPJ,
        "apbd_economy": APBD_ECONOMY_DETAIL,
        "incumbent_promises": INCUMBENT_PROMISES,
        "monitoring_rules": MONITORING_RULES,
        "platform_profiles": PLATFORM_PROFILES,
        "top_10_media": TOP_10_MEDIA,
        "social_feed": SOCIAL_MEDIA_FEED_V2,
        "sna": {**sna_computed, "edges": SNA_GRAPH["edges"]},
        "sna_actors": {**sna_actors_computed, "edges": SNA_ACTORS_GRAPH["edges"]},
        "kols": KOL_PROFILES_V2,
        "debate_topics": DEBATE_TOPICS_REAL,
        "wizard_config": WIZARD_CONFIG,
        "sample_rwrt_tps": SAMPLE_RWRT_TPS,
        "coalition_power": power_indices,
        "dapil_sainte_lague": dapil_allocations,
    }
    OUT_BUNDLE.write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    FRONTEND_BUNDLE.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(OUT_BUNDLE, FRONTEND_BUNDLE)
    return OUT_BUNDLE


if __name__ == "__main__":
    p = export_bundle()
    data = json.loads(p.read_text(encoding="utf-8"))
    print(f"Exported {p} ({p.stat().st_size:,} bytes) -> copied to {FRONTEND_BUNDLE}")
    print("Flood pins:", len(data["flood_pins"]), "| Markets:", len(data["traditional_markets"]), "| Feed:", len(data["social_feed"]), "| KOLs:", len(data["kols"]), "| Debates:", len(data["debate_topics"]))
    print("Actor SNA top bridges:", data["sna_actors"]["top_bridges"])
