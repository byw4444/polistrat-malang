/**
 * Tab 1: Peta Geospasial 57 Kelurahan, Highlight Wilayah Samping,
 * Pin Lokasi Banjir BPBD (Hover Detail Jalan), Pin Pasar Rakyat,
 * Visualisasi Demografi Donut Interaktif (Cross-Link ke Peta/Sosmed/KOL/Debat),
 * & Upload Data RW/RT/TPS (UU PDP Guard).
 */

import { renderDonutChart } from './charts.js';

const FMT = new Intl.NumberFormat('id-ID');

// Cross-link intelligence map: clicking any demographic slice illuminates linked insights across tabs!
export const DEMO_CROSSLINKS = {
  female: {
    title: 'Segmen Pemilih Perempuan (51,11% — 346.188 Pemilih PDPB 2026)',
    summary: 'Blok pemilih mayoritas di SEMUA 5 kecamatan Kota Malang (tertinggi Klojen 51,93% & Lowokwaru 51,42%). Paling sensitif terhadap harga beras/MinyaKita di atas HET, distribusi seragam gratis tepat waktu, dan keamanan anak.',
    topKel: 'Kotalama',
    topDistLabel: 'Fokus Pasar & Keluarga: Kotalama / Klojen',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Facebook & TikTok Ibu Rumah Tangga',
    kolFilter: 'Elit Legislatif & Partai',
    kolLabel: 'Lihat KOL: Tokoh Perempuan & Muslimat NU',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Harga Pangan, Pasar & Seragam',
  },
  male: {
    title: 'Segmen Pemilih Laki-Laki (48,89% — 331.148 Pemilih PDPB 2026)',
    summary: 'Dominan pada pekerja sektor perdagangan, industri pengolahan, transportasi & komunitas Aremania. Sensitif pada UMK 2027 Rp 4,008 juta, kemacetan, parkir, dan drainase banjir.',
    topKel: 'Bandungrejosari',
    topDistLabel: 'Fokus Pekerja: Bandungrejosari (Sukun)',
    sosmedPlatform: 'TikTok',
    sosmedLabel: 'Buka Sosmed: TikTok & X Isu Kota/Kerja',
    kolFilter: 'KOL Komunitas & Identitas',
    kolLabel: 'Lihat KOL: Komunitas Aremania & Tokoh Lokal',
    debateTopic: 'deb2',
    debateLabel: 'Buka Debat: Banjir, Parkir & Infrastruktur',
  },
  gen_z: {
    title: 'Gen Z (17–27 th · 21,96% — Konsentrasi Tertinggi di Lowokwaru 25,1%)',
    summary: 'Kunci utama mengonversi blok Golput 35,36% (234.864 suara)! Alergi kampanye seremonial/baliho; sangat responsif pada data TPT 5,69%, banjir Suhat, angkutan kampus BRT & konten visual cepat di TikTok/IG.',
    topKel: 'Mojolangu',
    topDistLabel: 'Fokus Kampus/Gen Z: Mojolangu (Lowokwaru)',
    sosmedPlatform: 'TikTok',
    sosmedLabel: 'Buka Sosmed: Filter TikTok (Viral Organik)',
    kolFilter: 'KOL Intelektual & Gen Z',
    kolLabel: 'Lihat KOL: BEM & Akademisi Kampus UB/UM',
    debateTopic: 'deb6',
    debateLabel: 'Buka Debat: Pemuda, Ekraf & Pluralisme',
  },
  milenial: {
    title: 'Milenial (28–43 th · 32,46% — Blok Usia Terbesar di Kota Malang!)',
    summary: 'Pekerja profesional muda, pelaku UMKM kreatif & keluarga muda. Menentukan opini kelas menengah di Threads, Instagram & X; kritis terhadap ketimpangan belanja modal APBD (8,54%) dan biaya hidup.',
    topKel: 'Sawojajar',
    topDistLabel: 'Fokus Keluarga Muda: Sawojajar / Purwantoro',
    sosmedPlatform: 'Threads',
    sosmedLabel: 'Buka Sosmed: Filter Threads & Instagram',
    kolFilter: 'Influencer & Media Warga',
    kolLabel: 'Lihat KOL: @infomalang & Reformis Muda',
    debateTopic: 'deb3',
    debateLabel: 'Buka Debat: Reformasi Fiskal & APBD',
  },
  gen_x: {
    title: 'Gen X (44–59 th · 28,41% — Tulang Punggung Pengurus RT/RW & Pedagang)',
    summary: 'Tingkat kehadiran di TPS sangat tinggi. Paling peduli pada realisasi RT Berkelas Rp 50 Jt/RT, kepastian revitalisasi Pasar Besar/Blimbing, dan kualitas sekolah negeri.',
    topKel: 'Purwantoro',
    topDistLabel: 'Fokus RT/RW: Purwantoro (Blimbing)',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Filter Facebook Grup Warga',
    kolFilter: 'Elit Partai & Ormas',
    kolLabel: 'Lihat KOL: Elit Partai & PCNU/Muhammadiyah',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Pasar Rakyat & Kesejahteraan',
  },
  boomer: {
    title: 'Baby Boomer & Pre-Boomer (60+ th · 17,18% — Paling Loyal pada Figur & Ormas)',
    summary: 'Memiliki tingkat partisipasi pemilu tertinggi & paling menghargai silaturahmi tatap muka, ketokohan kiai/ormas, dan rekam jejak layanan kesehatan/pensiunan.',
    topKel: 'Oro-oro Dowo',
    topDistLabel: 'Fokus Senior: Oro-oro Dowo (Klojen)',
    sosmedPlatform: 'Berita Mainstream',
    sosmedLabel: 'Buka Sosmed: Filter Berita Mainstream (Radar/Kompas)',
    kolFilter: 'KOL Keagamaan & Sosial',
    kolLabel: 'Lihat KOL: PCNU & PD Muhammadiyah',
    debateTopic: 'deb4',
    debateLabel: 'Buka Debat: Layanan Kesehatan & Pendidikan',
  },
  edu_pt: {
    title: 'Lulusan Perguruan Tinggi (24,4% Kota · 33,8% di Lowokwaru & 31,2% di Klojen)',
    summary: 'Kota Pendidikan dengan IPM 85,55 (#12 RI). Pemilih berpendidikan tinggi memverifikasi klaim debat dengan angka BPS, LKPJ & APBD — sangat tidak mempan dengan janji populis tanpa sumber dana.',
    topKel: 'Ketawanggede',
    topDistLabel: 'Fokus Kampus: Ketawanggede / Penanggungan',
    sosmedPlatform: 'X',
    sosmedLabel: 'Buka Sosmed: Filter X (Utas Data APBD)',
    kolFilter: 'KOL Intelektual & Gen Z',
    kolLabel: 'Lihat KOL: Akademisi & Ekonom Kampus',
    debateTopic: 'deb3',
    debateLabel: 'Buka Debat: Tata Kelola APBD & PAD',
  },
  edu_sma: {
    title: 'Lulusan SMA/SMK Sederajat (38,6% — Segmen Pendidikan Terbesar)',
    summary: 'Pekerja sektor jasa, ritel, kafe, UMKM & buruh terampil. Fokus utama: penyerapan lapangan kerja formal (TPT 5,69%), UMK 2027 Rp 4,008 jt & pelatihan kerja.',
    topKel: 'Sukun',
    topDistLabel: 'Fokus Pekerja: Sukun / Blimbing',
    sosmedPlatform: 'Instagram',
    sosmedLabel: 'Buka Sosmed: Filter Instagram & TikTok',
    kolFilter: 'Influencer & Media Warga',
    kolLabel: 'Lihat KOL: Media Warga & Komunitas',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Pengangguran & UMK 2027',
  },
  edu_dasar: {
    title: 'Lulusan SD–SMP (37,0% Kota · 47,7% di Kedungkandang)',
    summary: 'Pekerja informal, pedagang kecil & rumah tangga Desil 1–4. Paling membutuhkan bantuan tepat sasaran (seragam gratis, sembako HET, layanan UHC kesehatan tanpa ribet).',
    topKel: 'Kotalama',
    topDistLabel: 'Fokus Padat: Kotalama (Kedungkandang)',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Filter Facebook Akar Rumput',
    kolFilter: 'KOL Keagamaan & Sosial',
    kolLabel: 'Lihat KOL: Jaringan PCNU & PKB',
    debateTopic: 'deb4',
    debateLabel: 'Buka Debat: Seragam Gratis & Layanan Dasar',
  },
  occ_umkm: {
    title: 'Pedagang, Kuliner & UMKM (27,5% — Sektor Pekerjaan #1 Kota Malang)',
    summary: 'Motor utama PDRB perdagangan (29,6%) & penyumbang pajak PBJT Mamin terbesar (Rp 176,5 M). Menuntut revitalisasi Pasar Besar/Blimbing tanpa gusur, kemudahan izin & akses modal.',
    topKel: 'Sukoharjo',
    topDistLabel: 'Fokus Pasar: Sukoharjo (Pasar Besar)',
    sosmedPlatform: 'Berita Lokal',
    sosmedLabel: 'Buka Sosmed: Berita Lokal & Paguyuban Pasar',
    kolFilter: 'Tokoh Pengusaha & Generasi Muda',
    kolLabel: 'Lihat KOL: Ekosistem Pengusaha & Pasar',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Revitalisasi Pasar & UMKM',
  },
  occ_irt: {
    title: 'Ibu Rumah Tangga / IRT (18,4% — Pengambil Keputusan Belanja Keluarga)',
    summary: 'Barometer paling jujur untuk Retrospective Economic Voting: merasakan langsung lonjakan cabai rawit (Rp 59.150), beras di atas HET & keterlambatan seragam gratis.',
    topKel: 'Gadang',
    topDistLabel: 'Fokus Pasar Induk: Gadang (Sukun)',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Grup FB Emak-Emak & Warga',
    kolFilter: 'Elit Partai & Ormas',
    kolLabel: 'Lihat KOL: Muslimat/Fatayat & Ketua DPRD',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Harga Komoditas & HET',
  },
  occ_buruh: {
    title: 'Buruh Industri & Pekerja Informal (11,9% Kota · 17,8% Kedungkandang & 16,5% Sukun)',
    summary: 'Sangat sensitif terhadap pengawalan UMK 2027 (Rp 4.008.000), transportasi murah, dan jaminan kesehatan BPJS/UHC.',
    topKel: 'Tanjungrejo',
    topDistLabel: 'Fokus Buruh: Tanjungrejo / Ciptomulyo',
    sosmedPlatform: 'TikTok',
    sosmedLabel: 'Buka Sosmed: TikTok & Facebook Pekerja',
    kolFilter: 'Elit Legislatif & Partai',
    kolLabel: 'Lihat KOL: Fraksi DPRD Pengawal UMK',
    debateTopic: 'deb1',
    debateLabel: 'Buka Debat: Kesejahteraan & UMK 2027',
  },
  desil_14: {
    title: 'Rumah Tangga Rentan — Desil 1–4 (26,5% Kota · 35,0% Kedungkandang & 31,0% Sukun)',
    summary: 'Sasaran utama program seragam gratis (baru menjangkau 3.513 siswa), operasi pasar murah, BSPS renovasi rumah & dana RT Berkelas. Kunci kemenangan di lumbung DPT selatan-timur.',
    topKel: 'Kotalama',
    topDistLabel: 'Fokus Desil 1–4: Kotalama (47rb jiwa/km²)',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Facebook & Berita Lokal',
    kolFilter: 'KOL Keagamaan & Sosial',
    kolLabel: 'Lihat KOL: PCNU, PKB & Jaringan RT',
    debateTopic: 'deb4',
    debateLabel: 'Buka Debat: Bansos, Seragam & Pendidikan',
  },
  desil_510: {
    title: 'Kelas Menengah & Mapan — Desil 5–10 (73,5% Kota · 82,0% Klojen & 80,5% Lowokwaru)',
    summary: 'Pembayar utama PBB-P2, BPHTB & PBJT. Menuntut efisiensi APBD (belanja modal >15%), penuntasan banjir Suhat/Blimbing, kualitas parkir/trotoar & ruang kreatif bersih.',
    topKel: 'Mojolangu',
    topDistLabel: 'Fokus Menengah: Mojolangu / Sawojajar',
    sosmedPlatform: 'Threads',
    sosmedLabel: 'Buka Sosmed: Threads, X & Media Nasional',
    kolFilter: 'Elit Legislatif & Reformis Muda',
    kolLabel: 'Lihat KOL: Pengawas Fiskal & Akademisi',
    debateTopic: 'deb3',
    debateLabel: 'Buka Debat: Audit APBD & Pajak Daerah',
  },
  rel_islam: {
    title: 'Pemilih Muslim (90,46% — 95,8% di Kedungkandang)',
    summary: 'Terbagi ke aliran Nahdliyin (PCNU/PKB), Santri Modernis (Muhammadiyah/PKS/PAN) & Nasionalis-Religius. Pendekatan silaturahmi masjid, guru ngaji & ekonomi umat sangat efektif.',
    topKel: 'Bumiayu',
    topDistLabel: 'Fokus Basis NU: Bumiayu (Kedungkandang)',
    sosmedPlatform: 'Facebook',
    sosmedLabel: 'Buka Sosmed: Facebook & Berita Lokal',
    kolFilter: 'KOL Keagamaan & Sosial',
    kolLabel: 'Lihat KOL: PCNU & PD Muhammadiyah',
    debateTopic: 'deb6',
    debateLabel: 'Buka Debat: Sosial Budaya & Kerukunan',
  },
  rel_plural: {
    title: 'Pemilih Kristen, Katolik, Hindu & Buddha (9,54% Kota · 16,8% di Klojen!)',
    summary: 'Konsentrasi kuat di Klojen (15,1% Kristen/Katolik) & Blimbing (10,1%). Sangat menghargai kepemimpinan inklusif, perlindungan kerukunan & tata kelola bebas diskriminasi.',
    topKel: 'Kauman',
    topDistLabel: 'Fokus Pluralis: Kauman / Klojen',
    sosmedPlatform: 'Berita Mainstream',
    sosmedLabel: 'Buka Sosmed: Media Mainstream & Instagram',
    kolFilter: 'Elit Legislatif Senior',
    kolLabel: 'Lihat KOL: Tokoh Pluralis & Lintas Agama',
    debateTopic: 'deb6',
    debateLabel: 'Buka Debat: Pluralisme Kota Pendidikan',
  },
};

function renderDemographicsInteractive(bundle, state, distObj) {
  const city = bundle.demographics.city_overview;
  const distDemo = bundle.demographics.by_district[distObj.id];
  const isCity = state.demoScope === 'city';
  const gender = isCity ? city.gender : distDemo.gender;
  const desilPct = isCity ? city.socio_econ.desil_1_4_pct : distDemo.desil_1_4_pct;
  const playbook = isCity ? city.socio_econ.decision_summary : distDemo.political_playbook;

  const gens = isCity
    ? [
        { key: 'gen_z', label: 'Gen Z (17–27)', value: 21.96, sub: 'TikTok/IG', color: 'var(--civic-emerald)' },
        { key: 'milenial', label: 'Milenial (28–43)', value: 32.46, sub: 'IG/Threads', color: 'var(--civic-navy)' },
        { key: 'gen_x', label: 'Gen X (44–59)', value: 28.41, sub: 'FB/RT', color: 'var(--civic-amber)' },
        { key: 'boomer', label: 'Boomer+ (60+)', value: 17.18, sub: 'Tatap Muka', color: 'var(--ink-muted)' },
      ]
    : [
        { key: 'gen_z', label: 'Gen Z (17–27)', value: distDemo.generations.gen_z, sub: 'TikTok/IG', color: 'var(--civic-emerald)' },
        { key: 'milenial', label: 'Milenial (28–43)', value: distDemo.generations.milenial, sub: 'IG/Threads', color: 'var(--civic-navy)' },
        { key: 'gen_x', label: 'Gen X (44–59)', value: distDemo.generations.gen_x, sub: 'FB/RT', color: 'var(--civic-amber)' },
        { key: 'boomer', label: 'Boomer+ (60+)', value: distDemo.generations.boomer_plus, sub: 'Tatap Muka', color: 'var(--ink-muted)' },
      ];

  const edu = isCity
    ? [
        { key: 'edu_pt', label: 'Diploma / S1–S3', value: 24.4, color: 'var(--civic-emerald)' },
        { key: 'edu_sma', label: 'SMA / SMK', value: 38.6, color: 'var(--civic-navy)' },
        { key: 'edu_dasar', label: 'SD & SMP', value: 37.0, color: 'var(--civic-amber)' },
      ]
    : [
        { key: 'edu_pt', label: 'Diploma / S1–S3', value: distDemo.education.pt, color: 'var(--civic-emerald)' },
        { key: 'edu_sma', label: 'SMA / SMK', value: distDemo.education.sma, color: 'var(--civic-navy)' },
        { key: 'edu_dasar', label: 'SD & SMP', value: Math.round((distDemo.education.smp + distDemo.education.sd) * 10) / 10, color: 'var(--civic-amber)' },
      ];

  const occ = isCity
    ? [
        { key: 'occ_umkm', label: 'UMKM & Dagang', value: 27.5, color: 'var(--civic-navy)' },
        { key: 'edu_sma', label: 'Swasta & Jasa', value: 22.8, color: 'var(--civic-emerald)' },
        { key: 'occ_irt', label: 'Ibu Rumah Tangga', value: 18.4, color: 'var(--signal-crimson)' },
        { key: 'occ_buruh', label: 'Buruh / Informal', value: 11.9, color: 'var(--civic-amber)' },
        { key: 'gen_z', label: 'Mahasiswa / Pelajar', value: 10.6, color: 'var(--civic-blue)' },
        { key: 'edu_pt', label: 'ASN / Pendidik', value: 8.8, color: 'var(--ink-muted)' },
      ]
    : [
        { key: 'occ_umkm', label: 'UMKM & Dagang', value: distDemo.occupation.umkm, color: 'var(--civic-navy)' },
        { key: 'edu_sma', label: 'Swasta & Jasa', value: distDemo.occupation.swasta, color: 'var(--civic-emerald)' },
        { key: 'occ_irt', label: 'Ibu Rumah Tangga', value: distDemo.occupation.irt, color: 'var(--signal-crimson)' },
        { key: 'occ_buruh', label: 'Buruh / Informal', value: distDemo.occupation.buruh, color: 'var(--civic-amber)' },
        { key: 'gen_z', label: 'Mahasiswa / Pelajar', value: distDemo.occupation.pelajar, color: 'var(--civic-blue)' },
        { key: 'edu_pt', label: 'ASN / Pendidik', value: distDemo.occupation.asn, color: 'var(--ink-muted)' },
      ];

  const rel = isCity
    ? [
        { key: 'rel_islam', label: 'Islam', value: 90.46, color: 'var(--civic-emerald)' },
        { key: 'rel_plural', label: 'Kristen, Katolik, Hindu, Buddha', value: 9.54, color: 'var(--civic-blue)' },
      ]
    : [
        { key: 'rel_islam', label: 'Islam', value: distDemo.religion.islam, color: 'var(--civic-emerald)' },
        { key: 'rel_plural', label: 'Kristen, Katolik & Lainnya', value: Math.round((distDemo.religion.kristen_katolik + distDemo.religion.lainnya) * 10) / 10, color: 'var(--civic-blue)' },
      ];

  const activeLink = DEMO_CROSSLINKS[state.selectedDemoSlice] || DEMO_CROSSLINKS.female;

  return `
    <div class="panel" style="margin-top:18px;">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Visualisasi Demografi Pemilih Interaktif — ${isCity ? 'Kota Malang (677.336 Pemilih PDPB 2026)' : `Kec. ${distObj.name} (${FMT.format(distDemo.voters_2026)} Pemilih PDPB 2026)`}</h2>
          <p class="panel-desc"><strong>Klik segmen mana saja pada Pie/Donut Chart</strong> untuk langsung melihat taktik lintas modul dan melompat ke Peta Kelurahan, Filter Sosmed, Profil KOL, atau Skrip Debat terkait!</p>
        </div>
        <div class="segmented" role="group" aria-label="Cakupan Demografi">
          <button type="button" class="${!isCity ? 'active' : ''}" data-demoscope="district">Kec. ${distObj.name}</button>
          <button type="button" class="${isCity ? 'active' : ''}" data-demoscope="city">Seluruh Kota Malang</button>
        </div>
      </div>

      <div class="grid-3">
        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">1. Jenis Kelamin (KPU PDPB TW I 2026)</div>
          ${renderDonutChart(
            [
              { key: 'female', label: 'Perempuan', value: gender.female_pct, sub: `(${FMT.format(gender.female)})`, color: 'var(--signal-crimson)' },
              { key: 'male', label: 'Laki-Laki', value: gender.male_pct, sub: `(${FMT.format(gender.male)})`, color: 'var(--civic-navy)' },
            ],
            { centerTop: `${gender.female_pct}%`, centerSub: 'Perempuan', activeKey: state.selectedDemoSlice }
          )}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">2. Struktur Usia &amp; Generasi (KPU)</div>
          ${renderDonutChart(gens, {
            centerTop: `${Math.round((gens[0].value + gens[1].value) * 10) / 10}%`,
            centerSub: 'Gen Z + Mil',
            activeKey: state.selectedDemoSlice,
          })}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">3. Tingkat Pendidikan Pemilih</div>
          ${renderDonutChart(edu, {
            centerTop: `${Math.round(edu[0].value + edu[1].value)}%`,
            centerSub: 'SMA – PT',
            activeKey: state.selectedDemoSlice,
          })}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">4. Struktur Pekerjaan &amp; Mata Pencaharian</div>
          ${renderDonutChart(occ, {
            centerTop: `${occ[0].value}%`,
            centerSub: 'UMKM #1',
            activeKey: state.selectedDemoSlice,
          })}
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">5. Agama &amp; Aliran Sosio-Kultural</div>
          ${renderDonutChart(rel, {
            centerTop: `${rel[0].value}%`,
            centerSub: 'Islam',
            activeKey: state.selectedDemoSlice,
          })}
          <div style="margin-top:8px;padding-top:6px;border-top:1px solid var(--border);font-size:11.5px;color:var(--ink-secondary);">
            <strong>Aliran ${distObj.name}:</strong> Nas ${distObj.aliran.nasionalis}% · NU ${distObj.aliran.nahdliyin}% · Santri ${distObj.aliran.santri_modernis}% · Urban ${distObj.aliran.urban_pragmatis}%
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-label" style="margin-bottom:8px;">6. Status Ekonomi (Desil) &amp; UMK 2027</div>
          ${renderDonutChart(
            [
              { key: 'desil_14', label: 'Rentan (Desil 1–4 / Target Bansos)', value: desilPct, color: 'var(--signal-crimson)' },
              { key: 'desil_510', label: 'Menengah & Mapan (Desil 5–10)', value: Math.round((100 - desilPct) * 10) / 10, color: 'var(--civic-emerald)' },
            ],
            { centerTop: `${desilPct}%`, centerSub: 'Desil 1–4', activeKey: state.selectedDemoSlice }
          )}
          <div style="font-size:11.5px;margin-top:8px;padding:6px 8px;background:var(--surface-subtle);border-radius:6px;">
            <strong>UMK:</strong> Rp ${FMT.format(city.umk_2026_rp)} → <strong class="text-emerald">Rp ${FMT.format(city.umk_2027_rp)} (+7,3%)</strong> · Pemula Q1: <strong class="mono">+${FMT.format(city.new_voters_q1_2026)}</strong>
          </div>
        </div>
      </div>

      <div class="crosslink-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div>
            <span class="badge badge-navy" style="margin-bottom:4px;">Cross-Link Demografi Aktif · Klik Segmen Donut Lain untuk Ubah</span>
            <h3 style="margin:2px 0 4px;font-size:14.5px;color:var(--civic-navy);">${activeLink.title}</h3>
            <p style="margin:0;font-size:12.5px;color:var(--ink-secondary);">${activeLink.summary}</p>
          </div>
        </div>
        <div class="crosslink-actions">
          <button type="button" class="btn btn-primary" data-jump-kel="${activeLink.topKel}">📍 ${activeLink.topDistLabel}</button>
          <button type="button" class="btn" data-jump-sosmed="${activeLink.sosmedPlatform}">📡 ${activeLink.sosmedLabel} →</button>
          <button type="button" class="btn" data-jump-kol="${activeLink.kolFilter}">👥 ${activeLink.kolLabel} →</button>
          <button type="button" class="btn" data-jump-debate="${activeLink.debateTopic}">🎤 ${activeLink.debateLabel} →</button>
        </div>
      </div>

      <div class="callout good" style="margin-top:12px;">
        <strong>Political Decision Playbook (${isCity ? 'Level Kota Malang' : `Kec. ${distObj.name}`}):</strong> ${playbook}
      </div>
    </div>
  `;
}

export function renderAtlasTab(bundle, state, getKelColor) {
  const distMap = Object.fromEntries(bundle.districts.map((d) => [d.name.toLowerCase(), d]));
  const selectedFeat = bundle.geo.features.find((f) => f.name === state.selectedKel) || bundle.geo.features[0];
  const distObj = distMap[selectedFeat.kecamatan.toLowerCase()];
  const baseRows = bundle.sample_rwrt_tps[selectedFeat.name] || [];
  const uploadedRows = state.uploadedRwRt[selectedFeat.name] || [];
  const rows = [...uploadedRows, ...baseRows];
  const totalUploaded = Object.values(state.uploadedRwRt).reduce((s, arr) => s + arr.length, 0);
  const hl = bundle.geo_highlights;

  // Compute kecamatan label centers
  const kecCentroids = {};
  for (const f of bundle.geo.features) {
    if (!kecCentroids[f.kecamatan]) kecCentroids[f.kecamatan] = { sx: 0, sy: 0, n: 0 };
    kecCentroids[f.kecamatan].sx += f.svg_centroid[0];
    kecCentroids[f.kecamatan].sy += f.svg_centroid[1];
    kecCentroids[f.kecamatan].n += 1;
  }
  const kecLabelsSvg = Object.entries(kecCentroids)
    .map(([k, v]) => {
      const x = Math.round(v.sx / v.n);
      const y = Math.round(v.sy / v.n);
      return `<g pointer-events="none">
        <rect x="${x - 46}" y="${y - 10}" width="92" height="19" rx="4" fill="rgba(15,23,42,0.82)" />
        <text x="${x}" y="${y + 3}" text-anchor="middle" fill="#ffffff" font-size="10.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${k.toUpperCase()}</text>
      </g>`;
    })
    .join('');

  // Flood Hotspot Pins (always visible when flood layer active OR checkbox enabled)
  const showFloodPins = state.mapLayer === 'flood' || state.showFloodPins;
  const floodPinsSvg = showFloodPins
    ? bundle.flood_pins
        .map((fl) => {
          const [px, py] = fl.svg_xy;
          const isCrit = fl.severity === 'Kritis';
          const isAct = state.selectedFloodPin === fl.id;
          return `<g class="flood-pin" data-flood-pin="${fl.id}" transform="translate(${px},${py})">
            <circle r="${isCrit ? 10 : 7.5}" fill="rgba(220,38,38,0.22)" />
            <circle class="pin-core" r="${isAct ? 6.5 : 5}" fill="${isCrit ? '#dc2626' : '#f59e0b'}" stroke="#ffffff" stroke-width="1.6" />
          </g>`;
        })
        .join('')
    : '';

  // Market Pins (optional overlay toggle)
  const marketPinsSvg = state.showMarketPins
    ? bundle.traditional_markets
        .map((mk) => {
          const [px, py] = mk.svg_xy;
          const isK1 = mk.market_class.includes('Kelas I ');
          return `<g class="market-pin" data-market-pin="${mk.id}" transform="translate(${px},${py})">
            <rect x="-5" y="-5" width="10" height="10" rx="2" transform="rotate(45)" fill="${isK1 ? '#0f766e' : '#0284c7'}" stroke="#ffffff" stroke-width="1.4" />
          </g>`;
        })
        .join('')
    : '';

  const activeFlood = state.selectedFloodPin ? bundle.flood_pins.find((x) => x.id === state.selectedFloodPin) : null;

  const layerLegends = {
    swing: [
      ['#b45309', 'Battleground Kritis (Swing ≥0.80)'],
      ['#d97706', 'Kompetitif Tinggi (0.55–0.79)'],
      ['#0f766e', 'Moderat (0.45–0.54)'],
      ['#1e4976', 'Basis Stabil (<0.45)'],
    ],
    pilwali: [
      ['#1e4976', 'Basis Kuat Petahana (≥53%)'],
      ['#2b6cb0', 'Unggul Tipis (50–53%)'],
      ['#4a90d9', 'Imbang (48–50%)'],
      ['#d97706', 'Rentan / Kalah Marginal (<48%)'],
    ],
    flood: [
      ['#dc2626', 'Pin Merah: Titik Banjir Kritis (Hover Jalan!)'],
      ['#f59e0b', 'Pin Oranye: Genangan Tinggi/Sedang'],
      ['#64748b', 'Relatif Rendah Genangan'],
    ],
    party: [
      ['#DC2626', 'PDI-P (Klojen, Blimbing, Sukun)'],
      ['#16A34A', 'PKB (Kedungkandang)'],
      ['#D97706', 'Gerindra (Lowokwaru)'],
    ],
    density: [
      ['#0284c7', 'Kepadatan / DPT Sangat Tinggi'],
      ['#1e4976', 'Tinggi'],
      ['#336699', 'Menengah'],
      ['#64748b', 'Rendah'],
    ],
  };

  return `
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Peta Geospasial Asli 57 Kelurahan + Pin Banjir BPBD &amp; Pasar</h2>
            <p class="panel-desc">Poligon HDX-BPS Kota Malang. <strong>Hover pin merah</strong> untuk melihat detail jalan titik banjir BPBD 2025–2026, atau klik kelurahan untuk drill-down RW/RT.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <select id="mapLayerSelect" aria-label="Pilih Layer Peta">
              <option value="swing" ${state.mapLayer === 'swing' ? 'selected' : ''}>Layer: Swing &amp; Battleground Index</option>
              <option value="pilwali" ${state.mapLayer === 'pilwali' ? 'selected' : ''}>Layer: Basis Petahana Pilwali 2024</option>
              <option value="flood" ${state.mapLayer === 'flood' ? 'selected' : ''}>Layer: Titik Banjir BPBD (298 Titik)</option>
              <option value="party" ${state.mapLayer === 'party' ? 'selected' : ''}>Layer: Partai Pemenang Pileg 2024</option>
              <option value="density" ${state.mapLayer === 'density' ? 'selected' : ''}>Layer: Kepadatan Penduduk / DPT</option>
            </select>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:10px;font-size:12px;">
          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
            <input type="checkbox" id="toggleFloodPins" ${showFloodPins ? 'checked' : ''} />
            <span>🔴 Tampilkan 15 Pin Jalan Banjir BPBD (Des 2026)</span>
          </label>
          <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-weight:600;">
            <input type="checkbox" id="toggleMarketPins" ${state.showMarketPins ? 'checked' : ''} />
            <span>◆ Tampilkan 16 Pin Pasar Rakyat (Kelas I–III)</span>
          </label>
        </div>

        <div class="map-stage" id="mapStage">
          <svg class="map-svg" viewBox="0 0 760 720" role="img" aria-label="Peta 57 Kelurahan Kota Malang dengan Pin Banjir dan Pasar">
            ${bundle.geo.features
              .map(
                (f) => `<path
                  class="kel-poly ${f.name === state.selectedKel ? 'selected' : ''}"
                  data-kel="${f.name}"
                  d="${f.svg_path}"
                  fill="${getKelColor(f, state.mapLayer)}"
                />`
              )
              .join('')}
            ${kecLabelsSvg}
            ${marketPinsSvg}
            ${floodPinsSvg}
          </svg>
          <div class="map-tooltip" id="mapTooltip"></div>
        </div>

        ${
          activeFlood
            ? `<div class="callout warn" style="margin-top:10px;">
                <strong>📍 Detail Titik Banjir BPBD Terpilih — ${activeFlood.street}</strong> (${activeFlood.kelurahan}, Kec. ${activeFlood.kecamatan})<br />
                Ketinggian: <strong class="mono">${activeFlood.depth_cm}</strong> · Frekuensi: <strong>${activeFlood.freq}</strong><br />
                <strong>Penyebab Teknis:</strong> ${activeFlood.cause}<br />
                <strong>Status Penanganan:</strong> ${activeFlood.status}
              </div>`
            : ''
        }

        <div class="legend-bar">
          <div class="legend-swatches">
            ${layerLegends[state.mapLayer].map(([col, lbl]) => `<span class="swatch"><i style="background:${col};"></i>${lbl}</span>`).join('')}
          </div>
          <span class="mono">57 Kel · 5 Kec · 110,06 km²</span>
        </div>
      </div>

      <div>
        <div class="panel" style="margin-bottom:16px;">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Highlight Statistik Spasial Kota Malang</h2>
              <p class="panel-desc">Klik kartu untuk langsung menyorot wilayah terkait pada peta (BPS Kota Malang 2025–2026).</p>
            </div>
            <span class="badge badge-navy mono">8.100 jiwa/km²</span>
          </div>

          <div class="kpi-label" style="margin-bottom:6px;">Level Kecamatan (5 Dapil)</div>
          <div class="highlight-grid" style="margin-bottom:12px;">
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kecamatan.terpadat.rep_kel}">
              <div class="hl-tag">Kecamatan Terpadat</div>
              <div class="hl-name">${hl.kecamatan.terpadat.name}</div>
              <div class="hl-val mono text-crimson">${hl.kecamatan.terpadat.value}</div>
              <div class="hl-sub">${hl.kecamatan.terpadat.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kecamatan.terluas.rep_kel}">
              <div class="hl-tag">Kecamatan Terluas</div>
              <div class="hl-name">${hl.kecamatan.terluas.name}</div>
              <div class="hl-val mono text-emerald">${hl.kecamatan.terluas.value}</div>
              <div class="hl-sub">${hl.kecamatan.terluas.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kecamatan.tersempit.rep_kel}">
              <div class="hl-tag">Kecamatan Tersempit</div>
              <div class="hl-name">${hl.kecamatan.tersempit.name}</div>
              <div class="hl-val mono text-amber">${hl.kecamatan.tersempit.value}</div>
              <div class="hl-sub">${hl.kecamatan.tersempit.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kecamatan.terbanyak_penduduk.rep_kel}">
              <div class="hl-tag">DPT &amp; Penduduk Terbanyak</div>
              <div class="hl-name">${hl.kecamatan.terbanyak_penduduk.name}</div>
              <div class="hl-val mono">${hl.kecamatan.terbanyak_penduduk.value}</div>
              <div class="hl-sub">${hl.kecamatan.terbanyak_penduduk.sub}</div>
            </button>
          </div>

          <div class="kpi-label" style="margin-bottom:6px;">Level Kelurahan (57 Kelurahan)</div>
          <div class="highlight-grid">
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kelurahan.terpadat.name}">
              <div class="hl-tag">Kel. Terpadat &amp; Pop. #1</div>
              <div class="hl-name">${hl.kelurahan.terpadat.name} (${hl.kelurahan.terpadat.kecamatan})</div>
              <div class="hl-val mono text-crimson">${hl.kelurahan.terpadat.value}</div>
              <div class="hl-sub">${hl.kelurahan.terpadat.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kelurahan.terluas.name}">
              <div class="hl-tag">Kelurahan Terluas</div>
              <div class="hl-name">${hl.kelurahan.terluas.name}</div>
              <div class="hl-val mono text-emerald">${hl.kelurahan.terluas.value}</div>
              <div class="hl-sub">${hl.kelurahan.terluas.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kelurahan.tersempit.name}">
              <div class="hl-tag">Kelurahan Tersempit</div>
              <div class="hl-name">${hl.kelurahan.tersempit.name}</div>
              <div class="hl-val mono text-amber">${hl.kelurahan.tersempit.value}</div>
              <div class="hl-sub">${hl.kelurahan.tersempit.sub}</div>
            </button>
            <button type="button" class="highlight-pill" data-jump-kel="${hl.kelurahan.tersedikit_penduduk.name}">
              <div class="hl-tag">Penduduk Tersedikit</div>
              <div class="hl-name">${hl.kelurahan.tersedikit_penduduk.name}</div>
              <div class="hl-val mono">${hl.kelurahan.tersedikit_penduduk.value}</div>
              <div class="hl-sub">${hl.kelurahan.tersedikit_penduduk.sub}</div>
            </button>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Kel. ${selectedFeat.name} · Kec. ${selectedFeat.kecamatan}</h2>
              <p class="panel-desc">${selectedFeat.profile} · Kode Pos ${selectedFeat.kode_pos} · ${distObj.dapil} (${distObj.seats_dprd} Kursi)</p>
            </div>
            <span class="badge ${distObj.swing_index >= 0.7 ? 'badge-amber' : 'badge-navy'}">Swing ${distObj.swing_index}</span>
          </div>

          <div class="grid-3" style="margin-bottom:12px;">
            <div class="kpi-card">
              <div class="kpi-label">Penduduk &amp; Luas</div>
              <div class="kpi-value" style="font-size:16px;">${FMT.format(selectedFeat.pop_2026)}</div>
              <div class="kpi-foot">${selectedFeat.area_km2} km² (${FMT.format(selectedFeat.density_km2)}/km²)</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Struktur RW/RT/TPS</div>
              <div class="kpi-value" style="font-size:16px;">${selectedFeat.rw_count} / ${selectedFeat.rt_count}</div>
              <div class="kpi-foot">${selectedFeat.tps_count} TPS · DPT ~${FMT.format(selectedFeat.dpt_est)}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">Pilwali 2024 Kec.</div>
              <div class="kpi-value" style="font-size:16px;">${Math.round(distObj.incumbent_share_2024 * 1000) / 10}%</div>
              <div class="kpi-foot">WALI (${FMT.format(distObj.pilwali_2024.wali)} suara)</div>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <div class="kpi-label">Granularitas RW / RT / TPS ${totalUploaded ? `(+${totalUploaded} baris timses)` : ''}</div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-primary" id="loadSampleCsvBtn">Simulasi Upload CSV</button>
              <label class="btn" style="display:inline-flex;align-items:center;">Upload CSV<input type="file" id="csvFileInput" accept=".csv" style="display:none;" /></label>
            </div>
          </div>
          ${state.uploadNotice ? `<div class="callout good" style="margin-bottom:10px;">${state.uploadNotice}</div>` : ''}

          <div class="table-wrap">
            <table>
              <thead><tr><th>RW / RT</th><th>TPS</th><th>DPT</th><th>Swing</th><th>Isu Lapangan</th><th>Status</th></tr></thead>
              <tbody>
                ${
                  rows.length
                    ? rows
                        .map(
                          (r) => `<tr>
                          <td class="mono">${r.rw} / ${r.rt}</td>
                          <td class="mono">${r.tps}</td>
                          <td class="mono">${r.dpt}</td>
                          <td class="mono">${r.swing_pct}%</td>
                          <td>${r.top_issue}</td>
                          <td><span class="badge ${r.relawan_status.includes('Prioritas') ? 'badge-crimson' : 'badge-emerald'}">${r.relawan_status}</span></td>
                        </tr>`
                        )
                        .join('')
                    : `<tr><td colspan="6" style="color:var(--ink-muted);">Belum ada data Coklit privat untuk Kel. ${selectedFeat.name} (${selectedFeat.rw_count} RW / ${selectedFeat.rt_count} RT). Klik <strong>Simulasi Upload CSV</strong> atau unggah CSV timses (NIK/HP otomatis dihapus UU PDP Guard).</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    ${renderDemographicsInteractive(bundle, state, distObj)}
  `;
}
