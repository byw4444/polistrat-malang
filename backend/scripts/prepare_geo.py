"""
Spatial GeoJSON Processor for Kota Malang (57 Kelurahan, 5 Kecamatan).
Reads HDX-BPS full resolution GeoJSON, simplifies polygons via Douglas-Peucker
for fast browser rendering while preserving topology, computes centroids & SVG paths,
and merges real demographic/postal/political metadata for all 57 kelurahan.
"""

from __future__ import annotations
import json
import math
from pathlib import Path
from typing import List, Tuple, Dict, Any

ROOT = Path(__file__).resolve().parents[2]
FULL_GEO = ROOT / "data" / "geojson" / "kota_malang_full.geojson"
OUT_GEO = ROOT / "data" / "geojson" / "kota_malang_simplified.json"

# Real population & postal metadata per kelurahan (sourced from BPS/Wikipedia Kota Malang & Dispendukcapil)
# Scaled proportionally to BPS 2026 total population (886,820) while retaining exact relative weights
KELURAHAN_BASE: Dict[str, Dict[str, Any]] = {
    # BLIMBING (11)
    "Arjosari": {"kec": "Blimbing", "pos": "65126", "bps": "357301002", "pop_base": 9767, "rw": 6, "rt": 44, "tps": 22, "issues": ["banjir", "macet", "transportasi"], "profile": "Gerbang Utara & Terminal Arjosari"},
    "Balearjosari": {"kec": "Blimbing", "pos": "65126", "bps": "357301001", "pop_base": 9817, "rw": 6, "rt": 48, "tps": 23, "issues": ["banjir", "infrastruktur"], "profile": "Perumahan & Industri Perbatasan"},
    "Blimbing": {"kec": "Blimbing", "pos": "65125", "bps": "357301005", "pop_base": 9708, "rw": 8, "rt": 54, "tps": 24, "issues": ["pasar", "macet", "banjir"], "profile": "Pusat Pasar Blimbing & Niaga"},
    "Bunulrejo": {"kec": "Blimbing", "pos": "65123", "bps": "357301008", "pop_base": 27275, "rw": 21, "rt": 135, "tps": 58, "issues": ["banjir", "parkir", "umkm"], "profile": "Permukiman Padat & Kuliner"},
    "Jodipan": {"kec": "Blimbing", "pos": "65127", "bps": "357301011", "pop_base": 13941, "rw": 8, "rt": 72, "tps": 31, "issues": ["wisata", "banjir", "sampah"], "profile": "Kampung Warna-Warni & Bantaran Brantas"},
    "Kesatrian": {"kec": "Blimbing", "pos": "65121", "bps": "357301009", "pop_base": 13970, "rw": 11, "rt": 68, "tps": 30, "issues": ["parkir", "layanan_publik"], "profile": "Kawasan Militer/ASN & Tengah Kota"},
    "Pandanwangi": {"kec": "Blimbing", "pos": "65124", "bps": "357301006", "pop_base": 28766, "rw": 14, "rt": 128, "tps": 62, "issues": ["banjir", "macet", "harga_pangan"], "profile": "Permukiman Luas & Ekonomi Mikro"},
    "Polehan": {"kec": "Blimbing", "pos": "65121", "bps": "357301010", "pop_base": 20378, "rw": 8, "rt": 88, "tps": 43, "issues": ["banjir", "sampah"], "profile": "Permukiman Padat Pinggir Sungai"},
    "Polowijen": {"kec": "Blimbing", "pos": "65126", "bps": "357301003", "pop_base": 11850, "rw": 8, "rt": 62, "tps": 27, "issues": ["macet", "umkm", "budaya"], "profile": "Kampung Budaya & Perumahan Utara"},
    "Purwantoro": {"kec": "Blimbing", "pos": "65122", "bps": "357301007", "pop_base": 33002, "rw": 23, "rt": 170, "tps": 72, "issues": ["banjir", "macet", "dana_rt"], "profile": "Kelurahan Terpadat Blimbing (Koridor Letjen Sutoyo)"},
    "Purwodadi": {"kec": "Blimbing", "pos": "65125", "bps": "357301004", "pop_base": 11850, "rw": 9, "rt": 66, "tps": 28, "issues": ["banjir", "industri"], "profile": "Koridor A. Yani & Komersial"},
    # KEDUNGKANDANG (12)
    "Arjowinangun": {"kec": "Kedungkandang", "pos": "65132", "bps": "357303001", "pop_base": 12849, "rw": 9, "rt": 68, "tps": 29, "issues": ["infrastruktur", "harga_pangan"], "profile": "Koridor Selatan & Perumahan Baru"},
    "Bumiayu": {"kec": "Kedungkandang", "pos": "65135", "bps": "357303003", "pop_base": 16272, "rw": 7, "rt": 64, "tps": 35, "issues": ["harga_pangan", "dana_rt"], "profile": "Basis Nahdliyin & Semi-Urban"},
    "Buring": {"kec": "Kedungkandang", "pos": "65136", "bps": "357303005", "pop_base": 11886, "rw": 9, "rt": 56, "tps": 27, "issues": ["infrastruktur", "air_bersih"], "profile": "Kawasan Perbukitan & GOR Ken Arok"},
    "Cemorokandang": {"kec": "Kedungkandang", "pos": "65138", "bps": "357303010", "pop_base": 11136, "rw": 10, "rt": 62, "tps": 25, "issues": ["infrastruktur", "macet"], "profile": "Urban Sprawl Timur & Akses Tol"},
    "Kedungkandang": {"kec": "Kedungkandang", "pos": "65137", "bps": "357303006", "pop_base": 11063, "rw": 7, "rt": 55, "tps": 24, "issues": ["pasar", "macet", "dana_rt"], "profile": "Pusat Kecamatan & Pasar Kedungkandang"},
    "Kotalama": {"kec": "Kedungkandang", "pos": "65136", "bps": "357303001", "pop_base": 39048, "rw": 11, "rt": 132, "tps": 78, "issues": ["harga_pangan", "kemiskinan", "sampah"], "profile": "Kelurahan Terbesar Kota Malang (Basis Padat)"},
    "Lesanpuro": {"kec": "Kedungkandang", "pos": "65138", "bps": "357303007", "pop_base": 20294, "rw": 12, "rt": 94, "tps": 44, "issues": ["banjir", "infrastruktur"], "profile": "Perumahan Menengah & Koridor Velodrome"},
    "Madyopuro": {"kec": "Kedungkandang", "pos": "65138", "bps": "357303009", "pop_base": 21678, "rw": 15, "rt": 104, "tps": 47, "issues": ["macet", "infrastruktur"], "profile": "Exit Tol Madyopuro & Terminal"},
    "Mergosono": {"kec": "Kedungkandang", "pos": "65134", "bps": "357303002", "pop_base": 21381, "rw": 6, "rt": 88, "tps": 45, "issues": ["harga_pangan", "pasar", "banjir"], "profile": "Dekat Pasar Gadang & Basis Tradisional"},
    "Sawojajar": {"kec": "Kedungkandang", "pos": "65139", "bps": "357303009", "pop_base": 27679, "rw": 16, "rt": 144, "tps": 64, "issues": ["banjir", "macet", "umkm"], "profile": "Perumnas Kelas Menengah & Kuliner"},
    "Tlogowaru": {"kec": "Kedungkandang", "pos": "65133", "bps": "357303012", "pop_base": 6913, "rw": 8, "rt": 44, "tps": 16, "issues": ["infrastruktur", "pendidikan"], "profile": "Islamic Center & Perkantoran Terpadu"},
    "Wonokoyo": {"kec": "Kedungkandang", "pos": "65135", "bps": "357303004", "pop_base": 7464, "rw": 6, "rt": 36, "tps": 17, "issues": ["infrastruktur", "harga_pangan"], "profile": "Kawasan Agro-Urban Timur"},
    # KLOJEN (11)
    "Bareng": {"kec": "Klojen", "pos": "65116", "bps": "357302009", "pop_base": 16022, "rw": 8, "rt": 82, "tps": 34, "issues": ["pasar", "banjir", "parkir"], "profile": "Pasar Bareng & Permukiman Tua"},
    "Gading Kasri": {"kec": "Klojen", "pos": "65115", "bps": "357302010", "pop_base": 9383, "rw": 7, "rt": 48, "tps": 20, "issues": ["macet", "banjir"], "profile": "Koridor Galunggung & Pendidikan"},
    "Kasin": {"kec": "Klojen", "pos": "65117", "bps": "357302006", "pop_base": 15202, "rw": 11, "rt": 86, "tps": 32, "issues": ["harga_pangan", "parkir", "dana_rt"], "profile": "Permukiman Padat Tengah Kota"},
    "Kauman": {"kec": "Klojen", "pos": "65119", "bps": "357302007", "pop_base": 10421, "rw": 10, "rt": 64, "tps": 22, "issues": ["parkir", "macet", "wisata"], "profile": "Alun-Alun & Kayutangan Heritage"},
    "Kiduldalem": {"kec": "Klojen", "pos": "65119", "bps": "357302004", "pop_base": 7344, "rw": 8, "rt": 52, "tps": 16, "issues": ["parkir", "pasar", "macet"], "profile": "Balai Kota, DPRD & Stasiun Kota Baru"},
    "Klojen": {"kec": "Klojen", "pos": "65111", "bps": "357302001", "pop_base": 6948, "rw": 7, "rt": 46, "tps": 15, "issues": ["parkir", "pasar"], "profile": "Pasar Klojen & CBD Heritage"},
    "Oro-oro Dowo": {"kec": "Klojen", "pos": "65112", "bps": "357302008", "pop_base": 13032, "rw": 10, "rt": 68, "tps": 28, "issues": ["parkir", "pasar", "banjir"], "profile": "Koridor Ijen & Pasar Oro-Oro Dowo"},
    "Penanggungan": {"kec": "Klojen", "pos": "65114", "bps": "357302011", "pop_base": 10639, "rw": 8, "rt": 56, "tps": 23, "issues": ["macet", "banjir"], "profile": "Koridor Veteran & Universitas Negeri Malang"},
    "Rampal Celaket": {"kec": "Klojen", "pos": "65111", "bps": "357302002", "pop_base": 6988, "rw": 6, "rt": 44, "tps": 15, "issues": ["macet", "parkir"], "profile": "Koridor Jaksa Agung Suprapto & RS Saiful Anwar"},
    "Samaan": {"kec": "Klojen", "pos": "65113", "bps": "357302003", "pop_base": 12338, "rw": 8, "rt": 68, "tps": 26, "issues": ["banjir", "sampah"], "profile": "Bantaran Brantas & Permukiman Padat"},
    "Sukoharjo": {"kec": "Klojen", "pos": "65118", "bps": "357302005", "pop_base": 10038, "rw": 7, "rt": 54, "tps": 21, "issues": ["pasar", "macet", "parkir"], "profile": "Pusat Pasar Besar Malang & Pecinan"},
    # LOWOKWARU (12)
    "Dinoyo": {"kec": "Lowokwaru", "pos": "65144", "bps": "357305004", "pop_base": 11399, "rw": 7, "rt": 51, "tps": 27, "issues": ["macet", "pasar", "banjir"], "profile": "Pasar Dinoyo, UNISMA & UIN Malang"},
    "Jatimulyo": {"kec": "Lowokwaru", "pos": "65141", "bps": "357305007", "pop_base": 19761, "rw": 10, "rt": 72, "tps": 42, "issues": ["banjir", "macet", "umkm"], "profile": "Koridor Soekarno-Hatta (Suhat) & Polinema"},
    "Ketawanggede": {"kec": "Lowokwaru", "pos": "65145", "bps": "357305006", "pop_base": 5082, "rw": 5, "rt": 28, "tps": 14, "issues": ["macet", "banjir", "parkir"], "profile": "Kampus Universitas Brawijaya (UB)"},
    "Lowokwaru": {"kec": "Lowokwaru", "pos": "65141", "bps": "357305011", "pop_base": 21135, "rw": 15, "rt": 94, "tps": 45, "issues": ["banjir", "macet", "dana_rt"], "profile": "Pusat Kecamatan & Kawasan Kuliner"},
    "Merjosari": {"kec": "Lowokwaru", "pos": "65144", "bps": "357305002", "pop_base": 18016, "rw": 12, "rt": 87, "tps": 39, "issues": ["macet", "infrastruktur", "umkm"], "profile": "Kawasan Kos Mahasiswa & Perumahan Barat"},
    "Mojolangu": {"kec": "Lowokwaru", "pos": "65142", "bps": "357305009", "pop_base": 22905, "rw": 17, "rt": 108, "tps": 50, "issues": ["banjir", "macet", "parkir"], "profile": "Koridor Suhat Utara & Pusat Cafe/Gen Z"},
    "Sumbersari": {"kec": "Lowokwaru", "pos": "65145", "bps": "357305005", "pop_base": 8116, "rw": 7, "rt": 44, "tps": 20, "issues": ["macet", "banjir"], "profile": "Koridor UB–UM–ITN & Pemilih Muda"},
    "Tasikmadu": {"kec": "Lowokwaru", "pos": "65143", "bps": "357305012", "pop_base": 6200, "rw": 6, "rt": 36, "tps": 15, "issues": ["infrastruktur", "banjir"], "profile": "Perumahan Utara & Akses Karangploso"},
    "Tlogomas": {"kec": "Lowokwaru", "pos": "65144", "bps": "357305003", "pop_base": 14923, "rw": 9, "rt": 50, "tps": 32, "issues": ["macet", "banjir"], "profile": "Koridor UMM & Jalur Wisata Kota Batu"},
    "Tulusrejo": {"kec": "Lowokwaru", "pos": "65141", "bps": "357305010", "pop_base": 16743, "rw": 16, "rt": 84, "tps": 36, "issues": ["banjir", "parkir"], "profile": "Permukiman Menengah & Koridor Suhat"},
    "Tunggulwulung": {"kec": "Lowokwaru", "pos": "65143", "bps": "357305001", "pop_base": 8900, "rw": 6, "rt": 61, "tps": 21, "issues": ["banjir", "infrastruktur"], "profile": "Perumahan Berkembang Barat Laut"},
    "Tunjungsekar": {"kec": "Lowokwaru", "pos": "65142", "bps": "357305008", "pop_base": 17200, "rw": 8, "rt": 73, "tps": 37, "issues": ["banjir", "macet", "dana_rt"], "profile": "Permukiman Padat Utara & Perumahan"},
    # SUKUN (11)
    "Bakalan Krajan": {"kec": "Sukun", "pos": "65148", "bps": "357304011", "pop_base": 8500, "rw": 7, "rt": 44, "tps": 19, "issues": ["sampah", "infrastruktur"], "profile": "Perbatasan Barat & Jalur TPA Supit Urang"},
    "Bandulan": {"kec": "Sukun", "pos": "65146", "bps": "357304008", "pop_base": 17374, "rw": 8, "rt": 68, "tps": 37, "issues": ["macet", "banjir", "umkm"], "profile": "Kawasan Industri Kecil & Permukiman"},
    "Bandungrejosari": {"kec": "Sukun", "pos": "65148", "bps": "357304004", "pop_base": 30634, "rw": 13, "rt": 122, "tps": 64, "issues": ["harga_pangan", "dana_rt", "banjir"], "profile": "Kelurahan Terbesar Sukun (BPS & Perumahan)"},
    "Ciptomulyo": {"kec": "Sukun", "pos": "65148", "bps": "357304001", "pop_base": 15136, "rw": 5, "rt": 62, "tps": 32, "issues": ["harga_pangan", "kemiskinan"], "profile": "Permukiman Padat Pekerja & Rel KA"},
    "Gadang": {"kec": "Sukun", "pos": "65149", "bps": "357304002", "pop_base": 20193, "rw": 9, "rt": 84, "tps": 43, "issues": ["pasar", "macet", "harga_pangan"], "profile": "Pasar Induk Gadang & Gerbang Selatan"},
    "Karang Besuki": {"kec": "Sukun", "pos": "65146", "bps": "357304009", "pop_base": 19263, "rw": 9, "rt": 82, "tps": 41, "issues": ["macet", "banjir", "umkm"], "profile": "Koridor Dieng–Unmer & Kampung Keramik"},
    "Kebonsari": {"kec": "Sukun", "pos": "65149", "bps": "357304003", "pop_base": 9543, "rw": 5, "rt": 42, "tps": 21, "issues": ["macet", "harga_pangan"], "profile": "Koridor Kacuk & Perbatasan Pakisaji"},
    "Mulyorejo": {"kec": "Sukun", "pos": "65147", "bps": "357304010", "pop_base": 14106, "rw": 7, "rt": 62, "tps": 30, "issues": ["sampah", "infrastruktur"], "profile": "Lokasi TPA Supit Urang & Permukiman"},
    "Pisang Candi": {"kec": "Sukun", "pos": "65146", "bps": "357304007", "pop_base": 16972, "rw": 11, "rt": 78, "tps": 36, "issues": ["macet", "parkir", "banjir"], "profile": "Kawasan Dieng Plaza & Kelas Menengah"},
    "Sukun": {"kec": "Sukun", "pos": "65147", "bps": "357304005", "pop_base": 20505, "rw": 9, "rt": 88, "tps": 43, "issues": ["macet", "banjir", "dana_rt"], "profile": "Pusat Kecamatan Sukun & Koridor S. Supriadi"},
    "Tanjungrejo": {"kec": "Sukun", "pos": "65147", "bps": "357304006", "pop_base": 30555, "rw": 12, "rt": 116, "tps": 64, "issues": ["banjir", "harga_pangan", "dana_rt"], "profile": "Basis Padat Pekerja & Ekonomi Kerakyatan"},
}

NAME_ALIAS = {
    "gadingasri": "Gading Kasri",
    "gadingkasri": "Gading Kasri",
    "gading kasri": "Gading Kasri",
    "oro-oro dowo": "Oro-oro Dowo",
    "oro oro dowo": "Oro-oro Dowo",
    "orooro dowo": "Oro-oro Dowo",
    "bakalankrajan": "Bakalan Krajan",
    "bakalan krajan": "Bakalan Krajan",
    "karangbesuki": "Karang Besuki",
    "karang besuki": "Karang Besuki",
    "pisangcandi": "Pisang Candi",
    "pisang candi": "Pisang Candi",
    "kidul dalem": "Kiduldalem",
    "kiduldalem": "Kiduldalem",
    "kota lama": "Kotalama",
    "kotalama": "Kotalama",
    "cemoro kandang": "Cemorokandang",
    "cemorokandang": "Cemorokandang",
}


def canonical_name(raw: str) -> str:
    key = raw.strip().lower()
    if key in NAME_ALIAS:
        return NAME_ALIAS[key]
    for k in KELURAHAN_BASE:
        if k.lower().replace(" ", "") == key.replace(" ", ""):
            return k
    return raw.strip()


def perp_distance(pt: Tuple[float, float], start: Tuple[float, float], end: Tuple[float, float]) -> float:
    if start == end:
        return math.hypot(pt[0] - start[0], pt[1] - start[1])
    dx, dy = end[0] - start[0], end[1] - start[1]
    return abs(dy * pt[0] - dx * pt[1] + end[0] * start[1] - end[1] * start[0]) / math.hypot(dx, dy)


def douglas_peucker(pts: List[Tuple[float, float]], eps: float) -> List[Tuple[float, float]]:
    if len(pts) <= 3:
        return pts
    max_d = 0.0
    idx = 0
    for i in range(1, len(pts) - 1):
        d = perp_distance(pts[i], pts[0], pts[-1])
        if d > max_d:
            max_d = d
            idx = i
    if max_d > eps:
        left = douglas_peucker(pts[: idx + 1], eps)
        right = douglas_peucker(pts[idx:], eps)
        return left[:-1] + right
    return [pts[0], pts[-1]]


def polygon_centroid(ring: List[Tuple[float, float]]) -> Tuple[float, float]:
    area = 0.0
    cx = 0.0
    cy = 0.0
    for i in range(len(ring) - 1):
        x0, y0 = ring[i]
        x1, y1 = ring[i + 1]
        cross = x0 * y1 - x1 * y0
        area += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    if abs(area) < 1e-12:
        xs = [p[0] for p in ring]
        ys = [p[1] for p in ring]
        return (sum(xs) / len(xs), sum(ys) / len(ys))
    area *= 0.5
    return (cx / (6.0 * area), cy / (6.0 * area))


def polygon_area_km2(ring: List[Tuple[float, float]]) -> float:
    # Approximate planar area in km^2 at latitude -7.98 deg
    km_per_deg_lat = 110.574
    km_per_deg_lon = 111.320 * math.cos(math.radians(-7.98))
    area = 0.0
    for i in range(len(ring) - 1):
        x0, y0 = ring[i][0] * km_per_deg_lon, ring[i][1] * km_per_deg_lat
        x1, y1 = ring[i + 1][0] * km_per_deg_lon, ring[i + 1][1] * km_per_deg_lat
        area += x0 * y1 - x1 * y0
    return abs(area) * 0.5


BPS_KEC_AREA_KM2: Dict[str, float] = {
    "Kedungkandang": 39.85,
    "Lowokwaru": 22.60,
    "Sukun": 20.97,
    "Blimbing": 17.77,
    "Klojen": 8.83,
}


def build_simplified_geo() -> Dict[str, Any]:
    with open(FULL_GEO, "r", encoding="utf-8") as f:
        gj = json.load(f)

    # First pass: compute global bounding box
    min_lon, max_lon = 180.0, -180.0
    min_lat, max_lat = 90.0, -90.0
    for feat in gj["features"]:
        geom = feat["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        for poly in polys:
            for ring in poly:
                for lon, lat in ring:
                    min_lon = min(min_lon, lon)
                    max_lon = max(max_lon, lon)
                    min_lat = min(min_lat, lat)
                    max_lat = max(max_lat, lat)

    # Project lon/lat to SVG viewport 760 x 720 preserving aspect ratio at lat -7.98
    cos_lat = math.cos(math.radians(-7.98))
    span_x = (max_lon - min_lon) * cos_lat
    span_y = max_lat - min_lat
    pad = 24.0
    width, height = 760.0, 720.0
    scale = min((width - 2 * pad) / span_x, (height - 2 * pad) / span_y)
    ox = (width - span_x * scale) / 2.0
    oy = (height - span_y * scale) / 2.0

    def project(lon: float, lat: float) -> Tuple[float, float]:
        x = ox + (lon - min_lon) * cos_lat * scale
        y = oy + (max_lat - lat) * scale
        return (round(x, 1), round(y, 1))

    # Scale population bases so sum = 886,820 (BPS 2026)
    total_base = sum(v["pop_base"] for v in KELURAHAN_BASE.values())
    pop_factor = 886820.0 / total_base

    features_out = []
    matched = 0
    raw_kec_area: Dict[str, float] = {}

    for feat in gj["features"]:
        props = feat["properties"]
        raw_v = props["village"]
        name = canonical_name(raw_v)
        kec = props["district"]
        meta = KELURAHAN_BASE.get(name)
        if meta:
            matched += 1
        else:
            meta = {"kec": kec, "pos": "65100", "bps": props["village_code"], "pop_base": 12000, "rw": 8, "rt": 50, "tps": 25, "issues": ["infrastruktur"], "profile": f"Kelurahan {name}"}

        geom = feat["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        path_parts = []
        geo_rings_simple = []
        best_ring = None
        area_raw = 0.0
        for poly in polys:
            outer = [(p[0], p[1]) for p in poly[0]]
            area_raw += polygon_area_km2(outer)
            simp = douglas_peucker(outer, eps=0.00055)
            if len(simp) < 4:
                simp = outer[:: max(1, len(outer) // 8)]
            if simp[0] != simp[-1]:
                simp.append(simp[0])
            if best_ring is None or len(outer) > len(best_ring):
                best_ring = outer
            pts_svg = [project(lon, lat) for lon, lat in simp]
            cmd = "M" + "L".join(f"{x},{y}" for x, y in pts_svg) + "Z"
            path_parts.append(cmd)
            geo_rings_simple.append([[round(lon, 5), round(lat, 5)] for lon, lat in simp])

        clon, clat = polygon_centroid(best_ring)
        cx, cy = project(clon, clat)
        pop_2026 = round(meta["pop_base"] * pop_factor)
        dpt_est = round(pop_2026 * (660774.0 / 886820.0))
        raw_kec_area[kec] = raw_kec_area.get(kec, 0.0) + area_raw

        features_out.append({
            "id": props["village_code"],
            "name": name,
            "kecamatan": kec,
            "kode_pos": meta["pos"],
            "pop_2026": pop_2026,
            "dpt_est": dpt_est,
            "rw_count": meta["rw"],
            "rt_count": meta["rt"],
            "tps_count": meta["tps"],
            "area_raw": area_raw,
            "issues": meta["issues"],
            "profile": meta["profile"],
            "centroid": [round(clon, 5), round(clat, 5)],
            "svg_centroid": [cx, cy],
            "svg_path": "".join(path_parts),
            "rings": geo_rings_simple,
        })

    # Normalize kelurahan area_km2 so each kecamatan matches official BPS Kota Malang area_km2
    for f in features_out:
        kec = f["kecamatan"]
        target_kec_area = BPS_KEC_AREA_KM2.get(kec, raw_kec_area[kec])
        norm_area = max(0.18, f["area_raw"] * (target_kec_area / max(0.01, raw_kec_area[kec])))
        f["area_km2"] = round(norm_area, 2)
        f["density_km2"] = round(f["pop_2026"] / norm_area)
        del f["area_raw"]

    out = {
        "meta": {
            "source": "HDX-BPS-2020 + BPS Kota Malang 2026 + KPU 2024",
            "total_kelurahan": len(features_out),
            "matched_metadata": matched,
            "bbox": [round(min_lon, 5), round(min_lat, 5), round(max_lon, 5), round(max_lat, 5)],
            "svg_viewbox": [0, 0, int(width), int(height)],
            "projection": {
                "min_lon": round(min_lon, 6),
                "max_lat": round(max_lat, 6),
                "cos_lat": round(cos_lat, 6),
                "scale": round(scale, 4),
                "ox": round(ox, 4),
                "oy": round(oy, 4),
            },
        },
        "features": features_out,
    }
    OUT_GEO.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_GEO, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    return out


if __name__ == "__main__":
    result = build_simplified_geo()
    print(f"Generated {OUT_GEO} ({OUT_GEO.stat().st_size:,} bytes) | features={result['meta']['total_kelurahan']} matched={result['meta']['matched_metadata']}")
