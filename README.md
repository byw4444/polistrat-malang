# PoliStrat Intelligence — Dashboard Intelijen Politik Kota Malang

- **Live Dashboard Politik (GitHub Pages):** https://byw4444.github.io/polistrat-malang/
- **Web Mandiri Asesmen & Game Theory Simulator:** https://byw4444.github.io/polistrat-simulator/

Platform intelijen kampanye & dashboard strategi politik berbasis data riil (KPU Kota Malang 2024 & PDPB TW I 2026, BPS Kota Malang 2025–2026, Perda APBD 2026, LKPJ Pemda TA 2025, BPBD, PIHPS BI & SISKAPERBAPO Jatim).

## Fitur Utama (5 Modul Murni Dashboard Politik)
- **Dual-Mode (Pilkada & Pileg DPRD)** + **Display Bright & Dark Mode** + **Shortcut Langsung ke Web Simulator & Game Theory**.
- **1. Peta Geospasial Asli 57 Kelurahan & RW/RT** — Highlight statistik spasial samping, 15 pin jalan banjir BPBD (hover detail jalan), 16 pin pasar, Donut Chart Demografi Lengkap lintas-modul (*cross-link*), dan Upload CSV RW/RT/TPS dengan UU PDP PII Guard.
- **2. Audit LKPJ, APBD & Pasar Rakyat** — Visi-Misi WALI, audit janji vs LKPJ TA 2025 & pembanding Jatim/Nasional, anatomi Perda APBD 2026 (pendapatan pajak, belanja per fungsi, capaian infrastruktur), grafik inflasi, harga komoditas vs HET/Jatim, dan direktori 16 pasar (Kelas I–III & cakupan penduduk).
- **3. Sosmed & Berita 7-Kanal + SNA Dual-Mode** — Top 10 Media berbobot (Nasional 3×, Regional 2×, Lokal 1×), aliran berita/sosmed dengan modal ringkasan + link asli + likes/comments/shares, Spider Web Ekosistem & Korelasi Aktor berfilter topik/kanal, serta Rules Engine interaktif.
- **4. Profil KOL & Elit Lokal** — 18 tokoh berlogo resmi partai KPU, avatar/foto, tautan sosmed/portal, berita terakhir & positioning, potensi kandidat, kekuatan/kelemahan, dan proyeksi 5 tahun (2026–2031).
- **5. Debate Warbook (6 Tema Resmi KPU Kota Malang)** — Pertanyaan tajam panelis, data wajib kutip, jebakan *backfire*, skrip 60 detik Penantang vs Petahana, dan *micro-targeting* 4 aliran sosiologis.

## Struktur Proyek

- `backend/engine/game_theory.py` — Mesin analitik & Game Theory:
  - **Sainte-Laguë Solver + Open-List Intraparty Competition** (terverifikasi 100% mereproduksi 45/45 kursi resmi DPRD Kota Malang 2024).
  - **Shapley-Shubik & Banzhaf Power Index** + evaluator koalisi Putusan MK No. 60/PUU-XXII/2024 (7,5% suara sah).
  - **Colonel Blotto Game** (Tullock CSF + Nash Best Response Optimizer lintas 5 Kecamatan + bobot kustom `r`, rasio Swing vs Golput, Incumbent Floor).
  - **Downsian Spatial Voting + Fiorina Retrospective Economic Voting Simulator** (termasuk model konversi Golput 35,36% & bobot kustom β, γ, Awareness, dan isu).
  - **Social Network Analysis (SNA)**: Brandes Betweenness, Weighted Degree, PageRank, dan pemisahan Organik vs CIB/Buzzer.
- `backend/data/malang_dataset.py` — Baseline data riil Kota Malang (2024–2026).
- `backend/scrapers/connectors.py` — Konektor BPS WebAPI (domain `3573`), SISKAPERBAPO Jatim, RSS Media Malang + Rules Engine, serta Field CSV Ingestor RW/RT/TPS dengan PII scrubbing otomatis (patuh UU PDP No. 27/2022).
- `backend/scripts/prepare_geo.py` — Processor GeoJSON asli 57 Kelurahan & 5 Kecamatan Kota Malang (`HDX-BPS-2020`).
- `backend/app.py` — Cloud-ready FastAPI REST API.
- `frontend/` — Aplikasi web interaktif Vite + Vanilla CSS (Bright & Dark Mode) & Modular JS.
- `tests/test_engine.py` — Suite validasi matematis & reproduksi hasil KPU 2024.

## Menjalankan di Cloud / Lokal

### Backend FastAPI
```bash
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

### Frontend Vite
```bash
cd frontend
npm install
npm run dev
```

### Menjalankan Validasi Engine
```bash
PYTHONPATH=. python3 -c "import tests.test_engine as t; [getattr(t,n)() for n in dir(t) if n.startswith('test_')]; print('ALL PASSED')"
```
