# PoliStrat Intelligence — Kota Malang MVP (Dual-Mode Pilkada & Pileg)

**Live App (GitHub Pages):** https://byw4444.github.io/polistrat-malang/

Platform intelijen kampanye & simulator strategi politik berbasis data riil (KPU Kota Malang 2024 & PDPB TW I 2026, BPS Kota Malang 2025–2026, APBD 2026, BPBD, PIHPS BI & SISKAPERBAPO Jatim) dan kerangka ilmiah ilmu politik, ekonomi, sosial budaya, serta Game Theory.

## Fitur Utama
- **Dual-Mode (Pilkada & Pileg DPRD)** + **Dual-Tier (Public Simulator & War Room Pro)** + **Display Bright & Dark Mode**.
- **Peta Geospasial Asli 57 Kelurahan & 5 Kecamatan** + **Demografi Politik Lengkap** (Jenis Kelamin, Usia/Generasi, Pendidikan, Pekerjaan, Agama & Aliran Sosio-Kultural, Desil 1–4, UMK 2026→2027, Political Decision Playbook) + **Upload Data RW/RT/TPS** dengan UU PDP PII Guard.
- **Simulator & Game Theory dengan Bobot Kustom + Penjelasan Teori & Dampak Real-Time** (Downsian Spatial, Fiorina Retrospective, Colonel Blotto + Nash Best Response, Shapley-Shubik & Banzhaf, MK No. 60/2024, Sainte-Laguë exact 45/45 kursi & Open-List Intraparty).
- **Sosmed & Berita 7-Kanal** (`Berita Mainstream`, `Berita Lokal`, `X`, `Facebook`, `Threads`, `Instagram`, `TikTok`) dengan multi-filter sumber, Rules Engine interaktif, Anti-Buzzer (CIB) filter, dan Spider Web SNA.
- **Audit Petahana vs Realisasi Riil**, **Harga Komoditas 5 Pasar Tradisional**, **Profiling KOL & Elit Lokal**, serta **Debate Warbook (Signaling Game)**.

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
