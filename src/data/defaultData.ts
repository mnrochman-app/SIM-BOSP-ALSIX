import { AppState, StrategicPlanProfile } from '../types';

export function createDefaultStrategicPlan(): StrategicPlanProfile {
  return {
    nomorSkRkt: '051/SK-RKT/SMPIA6/XII/2026',
    nomorSkRkjm: '052/SK-RKJM/SMPIA6/XII/2026',
    tanggalPenetapanRkt: '2026-12-18',
    periodeRkjm: '2027–2030',
    namaPengawasPembina: 'Pengawas Pembina Dinas Pendidikan Kota Bekasi',
    nipPengawasPembina: 'NIP. -',
    namaPenelaahYpi: 'Husin Chalid, S.Pd',
    nipPenelaahYpi: 'NIP. 107011034',
    namaKepalaDirdikdasmenYpi: 'Dra. Ai Kiki Rokibah',
    nipKepalaDirdikdasmenYpi: 'NIP. 108950491',
    namaKetuaYayasan: 'H. Irwan Setiawan, S.T (Pengurus YWAM)',
    visiYpi:
      'Mewujudkan cendikiawan muslim yang bertaqwa dan berakhlak mulia, sehat jasmani dan rohani, cerdas, cakap dan terampil, percaya pada diri sendiri, memiliki kepribadian yang kuat, berwatak pejuang dan memiliki pula kemampuan untuk mengembangkan diri dan keluarganya serta bertanggung jawab atas pembangunan umat dan bangsa.',
    misiYpi: [
      'Mewujudkan sistem pendidikan yang bertumpu kepada Imtaq dan Iptek.',
      'Menjadi sumber penghasil guru berkualitas tinggi yang menguasai ilmu agama maupun ilmu umum.',
      'Menjadi sumber sekolah unggulan yang menjadi rujukan dari sekolah-sekolah lain, dalam kualitas lulusan, kualitas metodologi, dan kualitas gurunya.',
      'Menjadi penyebarluas pendidikan berkualitas yang dijiwai Islam melalui penyebaran teknologi pendidikan serta guru yang berkualitas.',
      'Membantu pendidikan anak di luar "jam sekolah tradisional" dengan melaksanakan pendidikan dari pagi sampai sore.',
    ],
    visiSekolah:
      'Mewujudkan Generasi SIGAP yang Islami, Kolaboratif, Berwawasan Global, Cakap Teknologi, Peduli Lingkungan, dan Berprestasi.',
    sloganSekolah:
      'SIGAP Menghadapi Masa Depan: Islami, Inovatif, Global, Kolaboratif, dan Juara.',
    taglineSekolah: 'Be SIGAP, Be Global, Be Champion.',
    maknaSigap: [
      {
        huruf: 'S',
        dimensi: 'Spiritual dan Berakhlak (Islami)',
        deskripsi:
          'Aqidah lurus, shalat berjamaah, Tahsin/Tahfidz Al-Qur’an, 7 Kebiasaan Anak Indonesia Hebat (KAIH), serta internalisasi 8 Muatan Adab Al Azhar melalui Rapor Adab Digital (piketjp.web.app).',
      },
      {
        huruf: 'I',
        dimensi: 'Inovatif dan Inspiratif (Cakap Teknologi)',
        deskripsi:
          'Ekosistem Digital Smart School iPad rasio 1:1, pembelajaran berdiferensiasi Deep Learning (Mindful, Meaningful, Joyful), serta Kurikulum Koding (Swift Playgrounds, Scratch, Python) & Etika AI.',
      },
      {
        huruf: 'G',
        dimensi: 'Global Mindset (Berwawasan Global)',
        deskripsi:
          'Integrasi Kurikulum Merdeka, YPI Al Azhar & Cambridge Bilingual (English, Math, Science), Bahasa Arab, English Camp, Model United Nations (MUN), dan Overseas Program.',
      },
      {
        huruf: 'A',
        dimensi: 'Adaptif dan Kolaboratif',
        deskripsi:
          'Internalisasi nilai AGILE YWAM (Al Muhajirien Global, Initiative, Leadership, Excellence) dalam proyek kokurikuler lintas disiplin dan sinergi erat Sekolah–YWAM–Jammiyah.',
      },
      {
        huruf: 'P',
        dimensi: 'Peduli Lingkungan dan Berprestasi',
        deskripsi:
          'Kawasan Green & Clean School / Zero Plastic Waste dan ekosistem "Sekolah Juara" berbasis Multiple Intelligences dengan target minimal 1 Murid 1 Piala serta 5 Besar OSN/OSA/MHQ/ASBD/FELKA.',
      },
    ],
    misiSekolah: [
      'Membentuk generasi Islami (Spiritual & Berakhlak) yang beradab dan menghafal Al-Qur’an melalui pembiasaan ibadah rutin, penguatan 8 Muatan Adab Al Azhar, serta program Tahsin dan Tahfidz terstruktur.',
      'Melaksanakan pembelajaran inovatif, berteknologi, dan berkolaboratif (Digital Smart School) dengan perangkat iPad 1:1, pembelajaran berdiferensiasi, serta membentuk warga digital yang beradab (digital citizenship).',
      'Melaksanakan pembinaan wawasan global (Global Mindset) dan nasionalisme melalui penguatan Bahasa Inggris/Arab, Cambridge Bilingual, English Camp, MUN, dan Overseas Program.',
      'Mewujudkan Sekolah Hijau (Green & Clean School) yang peduli lingkungan, bebas sampah plastik (Zero Plastic Waste), rindang, asri, dan mendukung kesejahteraan lahir batin murid.',
      'Mewujudkan "Sekolah Juara" yang memfasilitasi minat, bakat, dan kecerdasan unik (Multiple Intelligences) hingga setiap murid menyumbangkan minimal satu piala/penghargaan prestasi.',
      'Mencetak para juara dan mempertahankan posisi 5 besar dalam ajang OSN/OSA, keagamaan (MHQ/MTQ), olahraga (ASBD/Futsal/Basket/Panahan), dan seni (FELKA) dari tingkat Kota Bekasi hingga Internasional.',
      'Mewujudkan tata kelola sekolah yang adaptif, ramah, disiplin, inklusif, dan aman (School Wellbeing) melalui sinergi harmonis antara Sekolah, Yayasan (YWAM), Jammiyah (Komite Sekolah), dan Masyarakat.',
    ],
    tujuanJangkaPendek: [
      'Penguatan Karakter (S): Internalisasi 8 Muatan Adab Al Azhar, 7 KAIH, Shalat berjamaah, Tahfidz, dan Rapor Adab Digital dengan target 0% pelanggaran berat etika digital.',
      'Optimalisasi Teknologi & Kolaborasi (I & A): 100% guru mendesain modul ajar berdiferensiasi Deep Learning terintegrasi iPad 1:1, Koding (Swift/Python), dan AI Ethics.',
      'Pembinaan Wawasan Global (G): Penguatan kelas Cambridge Bilingual (Math, Science, English), English Day, Bahasa Arab, serta persiapan English Camp & MUN.',
      'Realisasi Sekolah Hijau (P): Penerapan Zero Plastic Waste, pengadaan bak sampah terpilah 3 kategori, bank sampah/alat pengolah plastik, dan penghijauan taman kelas.',
      'Pencapaian Prestasi Merata (P): 100% murid berpartisipasi dalam 18 ekstrakurikuler dan ajang kompetisi dengan target minimal 1 Murid 1 Piala/Penghargaan.',
      'Pencapaian Puncak Kejuaraan (P): Mempertahankan posisi 5 Besar pada OSN/OSA, MHQ/MTQ, Kejurnas ASBD, Futsal, Panahan, KIR (LPB), dan FELKA tingkat Kota hingga Internasional.',
      'Peningkatan Mutu & Wellbeing (Rapor PBD): Menjaga Literasi 100% kompeten (rerata ≥ 93,39), menaikkan Numerasi > 91,11% (penguatan domain Aljabar & Data/Ketidakpastian), serta menjaga School Wellbeing ≥ 78,97.',
    ],
    tujuanJangkaPanjang: [
      'Lulusan Generasi SIGAP: Melahirkan lulusan beriman, berakhlak Al Azhar, cakap teknologi, berwawasan global, dan tangguh menghadapi era revolusi industri 5.0.',
      'Realisasi Potensi Unik (Multiple Intelligences): Memastikan setiap murid menemukan fitrah keunggulannya dan memiliki portofolio prestasi resmi serta portofolio karya digital selama masa studi.',
      'Keberlanjutan Sekolah Hijau (Sustainable Green School): Membudayakan ekosistem bebas sampah dan konservasi energi yang menjadi pusat edukasi lingkungan bagi masyarakat sekitar.',
      '100% Penyerapan Sekolah Lanjutan Favorit: Mengantarkan 100% lulusan diterima di SMA/SMK unggulan negeri maupun swasta favorit serta menginternalisasi Profil Lulusan dan Adab Al Azhar.',
      'Pengukuhan Reputasi Center of Excellence: Mengukuhkan SMPIA 6 Bekasi sebagai rujukan nasional Digital Smart School dan Sekolah Juara kategori Tahap Mahir dalam jaringan YPI Al Azhar.',
      'Kemitraan Strategis & Global: Memperluas kolaborasi lintas institusi nasional & internasional untuk Overseas Program, MUN, sertifikasi Apple Distinguished School/Educator, dan Cambridge Assessment.',
    ],
    profilKspRingkas: {
      kurikulumIntegrasi:
        'Kurikulum Merdeka (Kemendikdasmen) + Kurikulum Khas YPI Al Azhar (8 Muatan Adab) + Kurikulum Cambridge Bilingual',
      jumlahRombel: 11,
      jumlahGuruS1: 20,
      jumlahGuruS2: 5,
      jumlahTendik: 3,
      luasTanahM2: 7000,
      luasBangunanM2: 1890,
      wellbeingScore: 78.97,
      rasioPerangkatDigital: '1:1 iPad Murid + 12 Ruang Kelas AC & Smartboard',
      catatanPrestasi:
        'Peringkat Atas 1–20% Rapor Pendidikan Nasional (Tahap Mahir Dirdikdasmen YPI Al Azhar), Akreditasi A, 41+ prestasi Kota–Internasional (ASBD, Singa Cup, FORNAS Panahan, KIR LPB, Tari Kreasi, Pramuka).',
    },
    swot: {
      strengths: [
        'Reputasi kuat Al Azhar & status Kategori Tahap Mahir Dirdikdasmen YPI Al Azhar (Akreditasi A, Peringkat Atas 1–20% Nasional).',
        '100% pendidik S1/S2 linier (20 S1, 5 S2) disertai sertifikasi global Apple Teacher, Apple Distinguished Educator (ADE), Google Educator, dan Guru Penggerak.',
        'Infrastruktur Digital Smart School iPad rasio 1:1, 12 ruang kelas Smartboard ber-AC, 4 Lab (IPA/Komputer/Multimedia), Masjid, dan e-Library.',
        'Dukungan finansial & komunitas solid dari Yayasan (YWAM) dan Jammiyah (Komite Sekolah) serta well-being murid sangat tinggi (78,97).',
      ],
      weaknesses: [
        'Konsistensi penalaran numerasi tingkat tinggi (domain Aljabar skor 76,11 dan Data/Ketidakpastian skor 75,88) perlu klinik dan asesmen HOTS berkelanjutan.',
        'Dinamika status kepegawaian antara Guru Tetap Yayasan (GTY) dan Guru Non-YPI menuntut penyelarasan pembinaan keagamaan, kesejahteraan, dan kultur kerja AGILE.',
        'Status Penerima BOSP Reguler Perdana TA 2027 menuntut kepatuhan administratif ketat (pemisahan belanja BOSP vs Yayasan/Jammiyah dan tata kelola ARKAS 4).',
      ],
      opportunities: [
        'Integrasi Kurikulum Cambridge (English, Math, Science), Program Koding & Kecerdasan Artifisial (AI), serta Overseas Program / MUN.',
        'Dukungan dana BOSP Reguler TA 2027–2030 untuk pemenuhan buku teks/nonteks, lab komputer AKM/TKA, IHT guru, dan pemeliharaan sarpras.',
        'Pemanfaatan data Rapor Pendidikan (PBD) dan digitalisasi Rapor Adab (piketjp.web.app) untuk akselerasi mutu terukur.',
      ],
      threats: [
        'Paparan konten negatif digital, distraksi gawai, dan potensi cyberbullying pada ekosistem iPad 1:1 -> dimitigasi melalui 8 Muatan Adab, Rapor Adab Digital, dan Tim Roots/TPPK.',
        'Tuntutan kepatuhan audit pengawas & ketentuan Permendikdasmen No. 8 Tahun 2026 terkait larangan percampuran biaya operasional komersial/yayasan ke dalam dana BOSP.',
      ],
    },
    kemitraanStrategis: [
      {
        mitra: 'Yayasan Waqaf Al-Muhajirien Jakapermai (YWAM) & YPI Al Azhar Pusat',
        peran:
          'Supervisi penjaminan mutu Dirdikdasmen, pembinaan GTK/keagamaan, dukungan fasilitas Digital Smart School & kesejahteraan GTY/PTY.',
      },
      {
        mitra: 'Dinas Pendidikan Kota Bekasi & Pengawas Pembina',
        peran:
          'Penyelarasan kebijakan Kurikulum Nasional, pembinaan tata kelola BOSP/ARKAS 4, supervisi PBD Rapor Pendidikan, dan TKA/ANBK.',
      },
      {
        mitra: 'Cambridge Assessment International Education',
        peran:
          'Standardisasi kurikulum, bahan ajar, dan asesmen internasional pada Kelas Bilingual (English, Mathematics, Science).',
      },
      {
        mitra: 'Jammiyah al-Walidiin (Komite Sekolah)',
        peran:
          'Dukungan program kokurikuler, parenting 7 KAIH, kepanitiaan bersama gelar karya & Sekolah Juara, serta pengawasan partisipatif RKAS.',
      },
    ],
    roadmapSnp: [
      {
        snpCode: 'SNP-1',
        snpName: 'Standar Kompetensi Lulusan',
        baseline2026:
          'Karakter 64,97 (+8,77); 41+ prestasi non-akademik; 8 Muatan Adab & LDKM berjalan',
        target2027:
          '100% murid ikut min. 1 kompetisi (1 Murid 1 Piala), LDKM 7 KAIH, 0% pelanggaran adab digital',
        target2028:
          'Skor Karakter >= 72; 100% lulusan khatam & capai target Tahfidz + 5 Besar OSN/OSA',
        target2029:
          'Portofolio digital Koding/AI & prestasi tuntas 100% siswa; 5 Besar Nasional ASBD/FELKA',
        target2030:
          '100% lulusan Generasi SIGAP diterima SMA/SMK favorit & rujukan nasional Sekolah Juara',
        penanggungJawab: 'Wakasek Kesiswaan & Koordinator Keagamaan',
        proyeksiBosp2028: 5500000,
        proyeksiBosp2029: 6000000,
        proyeksiBosp2030: 6500000,
      },
      {
        snpCode: 'SNP-2',
        snpName: 'Standar Isi',
        baseline2026:
          'KSP Generasi SIGAP (Merdeka + YPI + Cambridge), Literasi 93,39 (100% min), koleksi bacaan nonteks terbatas',
        target2027:
          'Pengadaan Buku Teks Pendamping & Buku Pengayaan Non-Teks Perpustakaan (SIPLah) sebesar Rp 26.600.000 (10,62% pagu, lulus >= 10%; catatan kode 5.1.02.03.05.0001 vs 5.2.05)',
        target2028:
          'Rasio buku teks 1:1 seluruh mapel + e-Library iPad terintegrasi & literasi bacaan 100%',
        target2029:
          'Pemutakhiran KSP berbasis AI Ethics & Cambridge Checkpoint pada seluruh jenjang bilingual',
        target2030:
          'KSP Generasi SIGAP menjadi model kurikulum rujukan sekolah Islam modern se-Indonesia',
        penanggungJawab: 'Wakasek Kurikulum & Kepala Perpustakaan',
        proyeksiBosp2028: 26500000,
        proyeksiBosp2029: 27000000,
        proyeksiBosp2030: 28000000,
      },
      {
        snpCode: 'SNP-3',
        snpName: 'Standar Proses',
        baseline2026:
          'iPad 1:1 & 18 ekstrakurikuler aktif; Pembelajaran Kualitas D.1 skor 67,52 (Metode 64,41)',
        target2027:
          '100% modul Deep Learning berdiferensiasi, proyek Zero Plastic Waste, LMS, TPPK/Roots & Simulasi Bencana',
        target2028:
          'Skor Kualitas Pembelajaran > 75; proyek kokurikuler lintas disiplin terpublikasi digital',
        target2029:
          'Ekspansi Koding Swift/Python & AI Project-Based Learning pada 100% kelas VII–IX',
        target2030:
          'Ekosistem Digital Smart School & Sustainable Green School terstandar internasional',
        penanggungJawab: 'Wakasek Kurikulum & Tim TIK Sekolah',
        proyeksiBosp2028: 31500000,
        proyeksiBosp2029: 34000000,
        proyeksiBosp2030: 36500000,
      },
      {
        snpCode: 'SNP-4',
        snpName: 'Standar Pendidik dan Tenaga Kependidikan',
        baseline2026:
          '25 guru (80% S1, 20% S2), 3 TU; IHT & Kombel berjalan; perlu penguatan soal HOTS Numerasi',
        target2027:
          'IHT Deep Learning/Koding/AI, Workshop Numerasi L3, Kombel 15x, Pelatihan PDBK/PPI, Honor Non-ASN <= 40%',
        target2028:
          '100% guru tersertifikasi Apple Teacher/Google Educator & 30% studi S2 linier',
        target2029:
          'Lahir >= 2 karya inovasi numerasi/AI per tahun yang didiseminasikan tingkat nasional',
        target2030:
          'Minimal 2 guru berpredikat Apple Distinguished Educator (ADE) & 50% GTK berkualifikasi S2',
        penanggungJawab: 'Kepala Sekolah & Koordinator Kombel',
        proyeksiBosp2028: 29500000,
        proyeksiBosp2029: 31000000,
        proyeksiBosp2030: 32500000,
      },
      {
        snpCode: 'SNP-5',
        snpName: 'Standar Sarana dan Prasarana',
        baseline2026:
          'Tanah 7.000m², 12 kelas Smartboard/AC, 4 Lab; perlu peremajaan PC Lab & bak sampah terpilah',
        target2027:
          'Pengadaan 7 unit Gitar Klasik, 2 unit Speaker Audio 15 Inch, 5 unit Mebel Kursi Guru, 8 unit Laptop Core i7 (6 unit pada 05.09.01 & 2 unit pada 05.09.02), 1 unit Printer Ijazah & TKA, serta 1 unit Mesin Scanner Ijazah & Dokumen (Total Rp 113.025.000)',
        target2028:
          'Penambahan perangkat lab multimedia & pemeliharaan berkala ruang belajar ramah lingkungan',
        target2029:
          'Modernisasi infrastruktur jaringan Wi-Fi 6/fiber & perangkat praktikum IPA digital',
        target2030:
          '100% rasio sarpras digital, laboratorium, dan aksesibilitas inklusif berstandar unggul',
        penanggungJawab: 'Wakasek Sarpras & Kepala Tata Usaha',
        proyeksiBosp2028: 112000000,
        proyeksiBosp2029: 115000000,
        proyeksiBosp2030: 118000000,
      },
      {
        snpCode: 'SNP-6',
        snpName: 'Standar Pengelolaan',
        baseline2026:
          'Penerima BOSP Perdana TA 2027, PBD Rapor Pendidikan aktif, kemitraan YWAM & Jammiyah solid',
        target2027:
          'SPMB inklusif PDBK, lokakarya KSP/RKT/RKAS, kelas parenting 7 KAIH & pelaporan ARKAS 4.3.0 tepat waktu',
        target2028:
          'Audit BOSP TA 2027 Wajar Tanpa Pengecualian (WTP) & digitalisasi penuh tata kelola sekolah',
        target2029:
          'Evaluasi tengah periode RKJM & perluasan kemitraan global (Overseas/Cambridge/MUN)',
        target2030:
          'Tata kelola berbasis PBD transparan, akuntabel, & meraih akreditasi unggul berulang',
        penanggungJawab: 'Kepala Sekolah, Operator ARKAS & Komite',
        proyeksiBosp2028: 8500000,
        proyeksiBosp2029: 9500000,
        proyeksiBosp2030: 10500000,
      },
      {
        snpCode: 'SNP-7',
        snpName: 'Standar Pembiayaan',
        baseline2026:
          'Pagu BOSP Perdana 2027 Rp 250.480.000 (202 siswa); pembiayaan non-BOSP didukung YWAM & Jammiyah',
        target2027:
          'Pengadaan 120 lembar Materai 10000 (Rp 1.200.000) serta pembayaran Honorarium 3 Guru/Pendidik (Rp 75.600.000) dan 2 Petugas Kebersihan (Rp 24.000.000) — total Rp 100.800.000 (Honor K-12 39,76%, lulus <= 40% swasta)',
        target2028:
          'Proyeksi 210 siswa; efisiensi daya jasa & transparansi laporan publikasi BOSP triwulanan',
        target2029:
          'Proyeksi 218 siswa; penguatan diversifikasi sumber dana kemitraan & wakaf produktif pendidikan',
        target2030:
          'Proyeksi 225 siswa; kemandirian finansial sekolah unggul berbiaya efektif dan akuntabel',
        penanggungJawab: 'Bendahara BOSP & Tim Keuangan Yayasan',
        proyeksiBosp2028: 17500000,
        proyeksiBosp2029: 18500000,
        proyeksiBosp2030: 19500000,
      },
      {
        snpCode: 'SNP-8',
        snpName: 'Standar Penilaian Pendidikan',
        baseline2026:
          'Literasi 93,39 (100% min); Numerasi 79,83 (91,11% min, Aljabar 76,11 & Data 75,88); KKTP 75–78',
        target2027:
          'Asesmen diagnostik Hippocrates, Sumatif Bersama Dirdikdasmen, TKA/ANBK, penguatan Aljabar & Data',
        target2028:
          'Numerasi menembus > 95% kompeten dengan rerata >= 85; asesmen digital SIAK/LMS real-time',
        target2029:
          'Integrasi portofolio proyek AI/Koding & Cambridge Assessment sebagai standar evaluasi lulusan',
        target2030:
          'Capaian Literasi 100% Mahir & Numerasi >= 98% kompeten (Top 10% Rapor Nasional)',
        penanggungJawab: 'Wakasek Kurikulum & Koordinator Asesmen',
        proyeksiBosp2028: 12500000,
        proyeksiBosp2029: 14000000,
        proyeksiBosp2030: 15500000,
      },
    ],
    nonBospPrograms: [
      {
        id: 'nb-1',
        namaProgram:
          'Program Kurikulum Cambridge Bilingual (Lisensi, Bahan Ajar & Checkpoint Math-Science-English)',
        snpCode: 'SNP-2',
        sumberDana: 'YWAM (Yayasan)',
        sasaran: 'Kelas VII, VIII & IX Program Bilingual (11 Rombel)',
        anggaran2027: 85000000,
        anggaran2028: 90000000,
        anggaran2029: 95000000,
        anggaran2030: 100000000,
        alasanNonBosp:
          'Kurikulum internasional / afiliasi luar negeri tidak dibiayai oleh BOSP Reguler (Permendikdasmen 8/2026).',
      },
      {
        id: 'nb-2',
        namaProgram:
          'Ekosistem Digital Smart School (MDM iPad 1:1, Pemeliharaan Smartboard Kelas & Aplikasi Rapor Adab Digital)',
        snpCode: 'SNP-5',
        sumberDana: 'YWAM (Yayasan)',
        sasaran: '202 Murid & 12 Ruang Kelas Ber-AC/Smartboard',
        anggaran2027: 75000000,
        anggaran2028: 80000000,
        anggaran2029: 85000000,
        anggaran2030: 90000000,
        alasanNonBosp:
          'Pengadaan/pengelolaan gawai pribadi siswa & perangkat kelas premium di atas standar reguler dibiayai Yayasan.',
      },
      {
        id: 'nb-3',
        namaProgram:
          'Kesejahteraan Tambahan, Tunjangan Yayasan & Beasiswa S2 Linier Guru/Tendik (25 Guru + 3 TU)',
        snpCode: 'SNP-4',
        sumberDana: 'YWAM (Yayasan)',
        sasaran: '30 GTK Tetap & Kontrak Yayasan',
        anggaran2027: 145000000,
        anggaran2028: 155000000,
        anggaran2029: 165000000,
        anggaran2030: 175000000,
        alasanNonBosp:
          'Tambahan kesejahteraan/insentif keagamaan di luar ketentuan Pasal 43 BOSP tetap ditanggung Yayasan.',
      },
      {
        id: 'nb-4',
        namaProgram:
          'Pembinaan Lomba Internasional (Singa Cup, ASBD Internasional, MUN, English Camp & Overseas Program)',
        snpCode: 'SNP-1',
        sumberDana: 'Jammiyah / Komite',
        sasaran: 'Tim Delegasi Sekolah Juara & Target 1 Murid 1 Piala',
        anggaran2027: 65000000,
        anggaran2028: 72000000,
        anggaran2029: 80000000,
        anggaran2030: 88000000,
        alasanNonBosp:
          'Perjalanan luar negeri/akomodasi kompetisi komersial di luar ketentuan Juknis dibiayai Jammiyah & Sponsor.',
      },
      {
        id: 'nb-5',
        namaProgram:
          'Rehabilitasi Sarpras Skala Sedang-Berat, Masjid Kampus & Pembangunan Ruang Belajar Masa Depan',
        snpCode: 'SNP-5',
        sumberDana: 'YWAM (Yayasan)',
        sasaran: 'Gedung 1.890 m² & Lahan 7.000 m² Komplek Jakapermai',
        anggaran2027: 90000000,
        anggaran2028: 110000000,
        anggaran2029: 120000000,
        anggaran2030: 130000000,
        alasanNonBosp:
          'Pasal 66 Permendikdasmen 8/2026 melarang penggunaan dana BOSP untuk rehabilitasi sedang/berat & bangun baru.',
      },
    ],
  };
}

export function createDefaultAppState(): AppState {
  return {
    school: {
      namaSekolah: 'SMP Islam Al Azhar 6 Bekasi',
      npsn: '20223036 · Swasta (Terakreditasi A)',
      statusSekolah: 'Swasta (Terakreditasi A)',
      naunganYayasan:
        'Yayasan Waqaf Al Muhajirien Jakapermai (YWAM) & YPI Al Azhar',
      alamatSekolah:
        'Jl. Cendana II No. 84 Jaka Permai, Kel. Jakasampurna, Kec. Bekasi Barat, Kota Bekasi, Jawa Barat',
      kotaProvinsi: 'Kota Bekasi, Jawa Barat',
      teleponEmail: 'Telp. (021) 8854784 · Email: smpia6@almuhajirien.sch.id',
      kepalaSekolah: 'Moch. Nur Rochman, S.Pd',
      nipKepalaSekolah: 'NIY. 107000905',
      bendaharaBosp: 'Ratna Sari, S.E, M.MSi',
      ketuaKomite: 'Ruli Septilinah, S.E',
      tahunAnggaran: 'TA 2027',
      jumlahSiswaCutoff: 202,
      tarifSatuanSiswa: 1240000,
      paguBospReguler: 250480000,
      perwakilanYwam: 'Prof. Dr. Ahmad Zain Sarnoto, M.Pd',
      jabatanPerwakilanYwam:
        'Ketua Bidang Pendidikan dan Kemasjidan Yayasan Waqaf Al Muhajirien (YWAM) Jaka Permai',
    },
    staff: [
      {
        id: 'st-1',
        nama: 'Moch. Nur Rochman, S.Pd',
        jabatan: 'Kepala Sekolah',
        unsur: 'Kepala Sekolah',
        isBendahara: false,
      },
      {
        id: 'st-2',
        nama: 'Ratna Sari, S.E, M.MSi',
        jabatan: 'Bendahara BOSP / Staf Keuangan',
        unsur: 'Bendahara BOSP',
        isBendahara: true,
      },
      {
        id: 'st-3',
        nama: 'Nani Suryani, S.Pd',
        jabatan: 'Koordinator Bidang Kurikulum / Guru (Notulis Rapat)',
        unsur: 'Guru',
        isBendahara: false,
      },
      {
        id: 'st-4',
        nama: 'Agus Jemat, S.Pd',
        jabatan: 'Wakil Kepala Sekolah / Bidang Kesiswaan & Adiwiyata',
        unsur: 'Guru',
        isBendahara: false,
      },
      {
        id: 'st-5',
        nama: 'Ali Sadikin, S.Kom',
        jabatan: 'Guru Informatika & Koding AI',
        unsur: 'Guru',
        isBendahara: false,
      },
      {
        id: 'st-6',
        nama: 'Fitiani Ida Makhmudah, M.Si',
        jabatan: 'Guru Matematika / Koordinator Literasi-Numerasi',
        unsur: 'Guru',
        isBendahara: false,
      },
      {
        id: 'st-7',
        nama: 'Abdul Hamid, S.S',
        jabatan: 'Guru Pendidikan Agama Islam & Pembina Adab Al Azhar',
        unsur: 'Guru',
        isBendahara: false,
      },
      {
        id: 'st-8',
        nama: 'Muhammad Hatta, M.Pd',
        jabatan: 'Guru Bimbingan Konseling (BK) & Inklusivitas',
        unsur: 'Guru',
        isBendahara: false,
      },
    ],
    meeting: {
      nomorUndangan: '042/SMPIA6/BOSP/XII/2026',
      tanggalUndangan: '2026-12-14',
      lampiranUndangan: '1 (Satu) Berkas Draf RKAS 2027',
      perihalUndangan:
        'Undangan Rapat Evaluasi Rapor Pendidikan 2026, Penetapan Penerima BOSP Perdana & Pengesahan RKAS BOSP TA 2027',
      nomorBeritaAcara: '045/BA-RKAS/SMPIA6/XII/2026',
      hariTanggalRapat: '2026-12-18',
      waktuMulai: '09.00',
      waktuSelesai: '12.00',
      tempatRapat: 'Ruang Rapat SMP Islam Al Azhar 6 Bekasi',
      pimpinanRapat: 'Moch. Nur Rochman, S.Pd',
      notulisId: 'st-3',
      notulisNama: 'Nani Suryani, S.Pd',
      catatanPembukaanUndangan:
        'Dalam rangka persiapan sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0), pemenuhan tata kelola perencanaan berbasis data (PBD), dan penginputan ARKAS 4 sebelum Januari 2027 sesuai ketentuan Dinas Pendidikan Kota Bekasi.',
    },
    participants: [
      {
        id: 'p-1',
        nama: 'Moch. Nur Rochman, S.Pd',
        jabatan: 'Kepala Sekolah (Penanggung Jawab BOSP)',
        unsur: 'Kepala Sekolah',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-2',
        nama: 'Ruli Septilinah, S.E',
        jabatan: "Ketua Jam'iyyah / Komite SMP Islam Al Azhar 6 Bekasi",
        unsur: 'Ketua Komite Sekolah',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-3',
        nama: 'Prof. Dr. Ahmad Zain Sarnoto, M.Pd',
        jabatan:
          'Ketua Bidang Pendidikan dan Kemasjidan Yayasan Waqaf Al Muhajirien (YWAM) Jaka Permai',
        unsur: 'Perwakilan Yayasan',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-4',
        nama: 'Ratna Sari, S.E, M.MSi',
        jabatan: 'Bendahara BOSP / Staf Keuangan',
        unsur: 'Bendahara BOSP',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-5',
        nama: 'Nani Suryani, S.Pd',
        jabatan: 'Koordinator Kurikulum / Notulis Rapat (Unsur Guru)',
        unsur: 'Perwakilan Guru',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-6',
        nama: 'Agus Jemat, S.Pd',
        jabatan: 'Wakil Kepala Sekolah / Koordinator Adiwiyata',
        unsur: 'Perwakilan Guru',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-7',
        nama: 'Fitiani Ida Makhmudah, M.Si',
        jabatan: 'Perwakilan Guru (Koordinator Numerasi & TKA)',
        unsur: 'Perwakilan Guru',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-8',
        nama: 'Ali Sadikin, S.Kom',
        jabatan: 'Perwakilan Guru Informatika & Infrastruktur Digital',
        unsur: 'Perwakilan Guru',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-9',
        nama: 'Abdul Hamid, S.S',
        jabatan: 'Perwakilan Guru PAI & Penguatan Karakter 7 KAIH',
        unsur: 'Perwakilan Guru',
        hadir: true,
        ditandatangani: true,
      },
      {
        id: 'p-10',
        nama: 'Muhammad Hatta, M.Pd',
        jabatan: 'Perwakilan Guru BK & Layanan Inklusif',
        unsur: 'Tendik',
        hadir: true,
        ditandatangani: true,
      },
    ],
    raporPendidikan: [
      {
        id: 'rp-1',
        kode: 'A.1',
        indikator: 'Literasi',
        skor2026: 93.39,
        capaianLabel: 'Baik',
        akarMasalah:
          'Capaian sangat baik (100% tuntas, Top 1-20% Nasional), perlu penguatan teks informasi kompleks (HOTS) & koleksi buku pengayaan.',
        prioritasPBD:
          'Pengadaan Buku Teks Pendamping & Buku Pengayaan Non-Teks Perpustakaan (SIPLah) sebesar Rp 26.600.000 (Kode 02.02.01 / 5.1.02.03.05.0001).',
      },
      {
        id: 'rp-2',
        kode: 'A.2',
        indikator: 'Numerasi',
        skor2026: 79.83,
        capaianLabel: 'Baik',
        akarMasalah:
          'Ketuntasan 91,11%; perlu peningkatan penguasaan aljabar/data dan kesiapan perangkat asesmen Tes Kemampuan Akademik (TKA).',
        prioritasPBD:
          'Pengadaan 8 unit Laptop Core i7, 16Gb, GPU 4GB, 512Gb SSD (6 unit pada 05.09.01 & 2 unit pada 05.09.02) untuk pembelajaran, administrasi & asesmen digital.',
      },
      {
        id: 'rp-3',
        kode: 'A.3',
        indikator: 'Karakter',
        skor2026: 64.97,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu penguatan minat bakat, seni musik, dan sarana kegiatan belajar mengajar/rapat sekolah.',
        prioritasPBD:
          'Pengadaan 7 unit Gitar Klasik untuk pembelajaran & ekstrakurikuler seni musik serta 2 unit Speaker Audio 15 Inch untuk kegiatan sekolah.',
      },
      {
        id: 'rp-4',
        kode: 'D.1',
        indikator: 'Kualitas Pembelajaran',
        skor2026: 67.52,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu dukungan perangkat cetak/pindai ijazah & TKA, sarana audio ruang/lapangan, serta keberlanjutan tenaga pendidik & kependidikan.',
        prioritasPBD:
          'Pengadaan Printer Ijazah & TKA, Mesin Scanner Ijazah & Dokumen, Mebel Kursi Guru, serta dukungan Honorarium 3 Guru dan 2 Petugas Kebersihan.',
      },
      {
        id: 'rp-5',
        kode: 'D.4',
        indikator: 'Iklim Keamanan',
        skor2026: 76.88,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu penguatan kebersihan lingkungan harian dan dukungan perlengkapan administrasi resmi sekolah.',
        prioritasPBD:
          'Honorarium 2 Petugas Kebersihan (Akmal Rizal Firdaus & Muhammad Ihsan Romadhon) serta pengadaan Bea Materai 10000.',
      },
      {
        id: 'rp-6',
        kode: 'D.8',
        indikator: 'Iklim Kebinekaan',
        skor2026: 78,
        capaianLabel: 'Baik',
        akarMasalah:
          'Penguatan ekspresi seni, kolaborasi murid, dan keterbukaan akses sumber bacaan beragam.',
        prioritasPBD:
          'Perluasan koleksi buku pengayaan perpustakaan (SIPLah) dan sarana praktik seni musik (Gitar Klasik).',
      },
    ],
    sisaDana2026: {
      sisaPaguRekening: 0,
      bungaJasaGiro: 0,
      keteranganPelaporanDisdik:
        'Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0). Sekolah menyiapkan Rekening Giro Satuan Pendidikan atas nama SMP Islam Al Azhar 6 Bekasi untuk penyaluran BOSP perdana TA 2027 sesuai ketentuan Dinas Pendidikan Kota Bekasi.',
      sudahDibahasDalamRapat: true,
    },
    rkasItems: [
      {
        id: 'rk-pdf-buku',
        program: 'Kegiatan Pemberdayaan Perpustakaan Terutama untuk Pengembangan Minat Baca Peserta Didik',
        uraian:
          'Pengadaan Buku Teks Pendamping & Buku Pengayaan Non-Teks Perpustakaan (SIPLah)',
        indikatorPBD: 'Literasi',
        snpCode: 'SNP-2',
        komponenBOSPId: 2,
        kategoriBelanja: 'Buku Teks/Nonteks',
        volume: 1,
        satuan: 'Unit',
        hargaSatuan: 26600000,
        pengusul: 'Nani Suryani, S.Pd',
        kodeKegiatan:
          '02.02.01. Kegiatan Pemberdayaan Perpustakaan Terutama untuk Pengembangan Minat Baca Peserta Didik',
        kodeRekening:
          '5.1.02.03.05.0001 Belanja Pemeliharaan Bahan Perpustakaan-Bahan Perpustakaan Tercetak-Buku Umum',
        catatan:
          'Jadwal: Mar (Tahap 1 / TW1). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Operasi, 10,62% pagu >= 10%). Catatan audit: gunakan kode 5.2.05 jika dibukukan sebagai Belanja Modal Buku.',
        arkasSchedule: { mode: 'tahap1', tahap1Month: 3 },
      },
      {
        id: 'rk-pdf-gitar',
        program: 'Pengadaan Perlengkapan Sekolah di Luar Komponen Penyediaan Alat Multimedia Pembelajaran',
        uraian:
          'Pengadaan Gitar Klasik untuk Pembelajaran & Ekstrakurikuler Seni Musik',
        indikatorPBD: 'Karakter',
        snpCode: 'SNP-5',
        komponenBOSPId: 8,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 7,
        satuan: 'Unit',
        hargaSatuan: 1000000,
        pengusul: 'Abdul Hamid, S.S',
        kodeKegiatan:
          '05.08.04. Pengadaan Perlengkapan Sekolah di Luar Komponen Penyediaan Alat Multimedia Pembelajaran',
        kodeRekening:
          '5.1.02.03.05.0028 Belanja Pemeliharaan Barang Bercorak Kesenian/Kebudayaan/Olahraga-Barang Bercorak Kesenian-Alat Musik',
        catatan:
          'Jadwal: Mar & Jul (T1/TW1: 3 Unit, T2/TW3: 4 Unit). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Operasi, 7 unit @ Rp 1.000.000). Catatan audit: harga satuan = Rp 1.000.000; tinjau kapitalisasi ke Belanja Modal 5.2.02.',
        arkasSchedule: {
          mode: 'split',
          tahap1Month: 3,
          tahap2Month: 7,
          tahap1Qty: 3,
        },
      },
      {
        id: 'rk-pdf-speaker',
        program: 'Pengadaan Perlengkapan Sekolah di Luar Komponen Penyediaan Alat Multimedia Pembelajaran',
        uraian:
          'Peralatan Studio Audio-Speaker ( 15 Inch)/ 15 Inch Woofer, 15 Inch Titanium Driver 400W (200+200), 5 Input Stereo, Bluetooth, Usb Dan Mmc, Karakter Mid-Hi, Tinggi Max 120M',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 8,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 2,
        satuan: 'Unit',
        hargaSatuan: 5600000,
        pengusul: 'Agus Jemat, S.Pd',
        kodeKegiatan:
          '05.08.04. Pengadaan Perlengkapan Sekolah di Luar Komponen Penyediaan Alat Multimedia Pembelajaran',
        kodeRekening: '5.2.02.06.01.0001 Belanja Modal Peralatan Studio Audio',
        catatan:
          'Jadwal: Mar & Jul (T1/TW1: 1 Unit, T2/TW3: 1 Unit). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Modal 5.2.02.06.01.0001).',
        arkasSchedule: {
          mode: 'split',
          tahap1Month: 3,
          tahap2Month: 7,
          tahap1Qty: 1,
        },
      },
      {
        id: 'rk-pdf-kursi',
        program: 'Pemeliharaan Perlengkapan Sekolah',
        uraian:
          'Mebel-Kursi Guru/ Dimensi kursi : 42x56x90cm Dudukan dan sandaran spons Tebal pipa : 1mm Pipa kotak : 20x20mm',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 8,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 5,
        satuan: 'Unit',
        hargaSatuan: 1715000,
        pengusul: 'Agus Jemat, S.Pd',
        kodeKegiatan: '05.08.05. Pemeliharaan Perlengkapan Sekolah',
        kodeRekening: '5.2.02.05.02.0001 Belanja Modal Mebel',
        catatan:
          'Jadwal: Mar & Jul (T1/TW1: 2 Unit, T2/TW3: 3 Unit). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Modal Mebel 5.2.02.05.02.0001, total Rp 8.575.000).',
        arkasSchedule: {
          mode: 'split',
          tahap1Month: 3,
          tahap2Month: 7,
          tahap1Qty: 2,
        },
      },
      {
        id: 'rk-pdf-laptop-1',
        program: 'Pengadaan Komputer Desktop/Work-Station untuk Pembelajaran, Administrasi dan Perpustakaan',
        uraian:
          'Komputer Jaringan-Laptop Core i7, 16Gb, GPU 4GB, 512Gb SSD.',
        indikatorPBD: 'Numerasi',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 6,
        satuan: 'Unit',
        hargaSatuan: 9150000,
        pengusul: 'Ali Sadikin, S.Kom',
        kodeKegiatan:
          '05.09.01. Pengadaan Komputer Desktop/Work-Station untuk Pembelajaran, Administrasi dan Perpustakaan',
        kodeRekening: '5.2.02.10.01.0001 Belanja Modal Komputer Jaringan',
        catatan:
          'Jadwal: Mar & Jul (T1/TW1: 3 Unit, T2/TW3: 3 Unit). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Modal 5.2.02.10.01.0001, total Rp 54.900.000).',
        arkasSchedule: {
          mode: 'split',
          tahap1Month: 3,
          tahap2Month: 7,
          tahap1Qty: 3,
        },
      },
      {
        id: 'rk-pdf-laptop-2',
        program: 'Pengadaan Komputer Laptop, Notebook untuk Pembelajaran, Administrasi dan Perpustakaan',
        uraian:
          'Komputer Jaringan-Laptop Core i7, 16Gb, GPU 4GB, 512Gb SSD.',
        indikatorPBD: 'Numerasi',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 2,
        satuan: 'Unit',
        hargaSatuan: 9150000,
        pengusul: 'Ali Sadikin, S.Kom',
        kodeKegiatan:
          '05.09.02. Pengadaan Komputer Laptop, Notebook untuk Pembelajaran, Administrasi dan Perpustakaan',
        kodeRekening: '5.2.02.10.01.0001 Belanja Modal Komputer Jaringan',
        catatan:
          'Jadwal: Mar (Tahap 1 / TW1). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Modal 5.2.02.10.01.0001, total Rp 18.300.000).',
        arkasSchedule: { mode: 'tahap1', tahap1Month: 3 },
      },
      {
        id: 'rk-pdf-printer',
        program: 'Pengadaan Printer, Printer+Scanner, dan Scanner',
        uraian: 'Pengadaan Printer Ijazah dan TKA',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 1,
        satuan: 'Unit',
        hargaSatuan: 3750000,
        pengusul: 'Ali Sadikin, S.Kom',
        kodeKegiatan:
          '05.09.04. Pengadaan Printer, Printer+Scanner, dan Scanner',
        kodeRekening:
          '5.1.02.03.02.0115 Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat-Alat Reproduksi (Penggandaan) / Pemeliharaan Printer',
        catatan:
          'Jadwal: Mar (Tahap 1 / TW1). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Operasi). Catatan audit: harga >= Rp 1 jt; tinjau kapitalisasi ke Belanja Modal 5.2.02.10.02.0003.',
        arkasSchedule: { mode: 'tahap1', tahap1Month: 3 },
      },
      {
        id: 'rk-pdf-scanner',
        program: 'Pengadaan Printer, Printer+Scanner, dan Scanner',
        uraian: 'Pengadaan 1 unit Mesin Scanner Ijazah & Dokumen',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 1,
        satuan: 'Unit',
        hargaSatuan: 9300000,
        pengusul: 'Ali Sadikin, S.Kom',
        kodeKegiatan:
          '05.09.04. Pengadaan Printer, Printer+Scanner, dan Scanner',
        kodeRekening:
          '5.1.02.03.02.0115 Belanja Pemeliharaan Alat Kantor dan Rumah Tangga-Alat-Alat Reproduksi (Penggandaan) / Pemeliharaan Printer',
        catatan:
          'Jadwal: Mar (Tahap 1 / TW1). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Operasi). Catatan audit: harga >= Rp 1 jt; tinjau kapitalisasi ke Belanja Modal 5.2.02.10.02.0003.',
        arkasSchedule: { mode: 'tahap1', tahap1Month: 3 },
      },
      {
        id: 'rk-pdf-materai',
        program: 'Bea Materai, Administrasi Bank',
        uraian: 'Benda Pos-Materai 10000',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-7',
        komponenBOSPId: 5,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 120,
        satuan: 'Lembar',
        hargaSatuan: 10000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan: '07.05.01. Bea Materai, Administrasi Bank',
        kodeRekening:
          '5.1.02.01.01.0027 Belanja Alat/Bahan untuk Kegiatan Kantor-Benda Pos',
        catatan:
          'Jadwal: Jan & Jul (T1/TW1: 60 Lembar, T2/TW3: 60 Lembar). Sesuai PDF Kertas Kerja RKAS TA 2027 (Belanja Operasi).',
        arkasSchedule: {
          mode: 'split',
          tahap1Month: 1,
          tahap2Month: 7,
          tahap1Qty: 60,
        },
      },
      {
        id: 'rk-pdf-honor-g1',
        program: 'Pembayaran Honor Guru/Pendidik',
        uraian: 'M. Najich (0751767668130072)',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Orang',
        hargaSatuan: 2100000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan: '07.12.01. Pembayaran Honor Guru/Pendidik',
        kodeRekening:
          '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
        catatan:
          'Jadwal: Jan–Des. Sesuai PDF Kertas Kerja RKAS TA 2027 (NUPTK 0751767668130072, TW1–TW4 @ Rp 6.300.000, Belanja Operasi).',
        arkasSchedule: { mode: 'auto', lockMonthly: true },
      },
      {
        id: 'rk-pdf-honor-g2',
        program: 'Pembayaran Honor Guru/Pendidik',
        uraian: 'ABDUL HAMID (7156766667210073)',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Orang',
        hargaSatuan: 2100000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan: '07.12.01. Pembayaran Honor Guru/Pendidik',
        kodeRekening:
          '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
        catatan:
          'Jadwal: Jan–Des. Sesuai PDF Kertas Kerja RKAS TA 2027 (NUPTK 7156766667210073, TW1–TW4 @ Rp 6.300.000, Belanja Operasi).',
        arkasSchedule: { mode: 'auto', lockMonthly: true },
      },
      {
        id: 'rk-pdf-honor-g3',
        program: 'Pembayaran Honor Guru/Pendidik',
        uraian: 'Fara Fadilla Amalia (6462778679230052)',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Orang',
        hargaSatuan: 2100000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan: '07.12.01. Pembayaran Honor Guru/Pendidik',
        kodeRekening:
          '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
        catatan:
          'Jadwal: Jan–Des. Sesuai PDF Kertas Kerja RKAS TA 2027 (NUPTK 6462778679230052, TW1–TW4 @ Rp 6.300.000, Belanja Operasi).',
        arkasSchedule: { mode: 'auto', lockMonthly: true },
      },
      {
        id: 'rk-pdf-honor-t1',
        program: 'Pembayaran Honor Tenaga Kependidikan (selain Pendidik)',
        uraian: 'Honorarium Petugas Kebersihan Akmal Rizal Firdaus',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Orang',
        hargaSatuan: 1000000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan:
          '07.12.02. Pembayaran Honor Tenaga Kependidikan (selain Pendidik)',
        kodeRekening:
          '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
        catatan:
          'Jadwal: Jan–Des. Sesuai PDF Kertas Kerja RKAS TA 2027 (Honorarium Tendik Kebersihan, TW1–TW4 @ Rp 3.000.000, Belanja Operasi).',
        arkasSchedule: { mode: 'auto', lockMonthly: true },
      },
      {
        id: 'rk-pdf-honor-t2',
        program: 'Pembayaran Honor Tenaga Kependidikan (selain Pendidik)',
        uraian: 'Honorarium Petugas Kebersihan Muhammad Ihsan Romadhon',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Orang',
        hargaSatuan: 1000000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        kodeKegiatan:
          '07.12.02. Pembayaran Honor Tenaga Kependidikan (selain Pendidik)',
        kodeRekening:
          '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Honorarium Guru',
        catatan:
          'Jadwal: Jan–Des. Sesuai PDF Kertas Kerja RKAS TA 2027 (Honorarium Tendik Kebersihan, TW1–TW4 @ Rp 3.000.000, Belanja Operasi).',
        arkasSchedule: { mode: 'auto', lockMonthly: true },
      },
    ],
    notulenAgendas: [
      {
        id: 'ag-1',
        nomorAgenda: 1,
        judulAgenda: 'Pembukaan dan Evaluasi Capaian Rapor Pendidikan 2026 (PBD)',
        penanggungJawab: 'Moch. Nur Rochman, S.Pd & Nani Suryani, S.Pd',
        dataBlock:
          'Capaian Rapor Pendidikan 2026 SMP Islam Al Azhar 6 Bekasi menunjukkan Literasi 93,39 (100% tuntas, Baik), Numerasi 79,83 (91,11% tuntas, Baik), Karakter 64,97 (Baik), Kualitas Pembelajaran 67,52 (Baik), Iklim Keamanan/Lingkungan 76,88 (Baik), dan Iklim Kebinekaan 78,00 (Baik).',
        usulanBlock:
          'Peserta rapat mengusulkan pembaruan draf belanja BOSP TA 2027 sesuai 3 dokumen Kertas Kerja RKAS (Tahapan, Tahunan, Triwulan tertanggal 30 Desember 2026) pada 3 standar: (1) Standar Isi (02.02.01 Pengadaan Buku Teks Pendamping & Pengayaan Non-Teks SIPLah), (2) Standar Sarana dan Prasarana (05.08.04 7 Gitar Klasik & 2 Speaker Audio 15 Inch, 05.08.05 5 Mebel Kursi Guru, 05.09.01 6 Laptop Core i7 & 05.09.02 2 Laptop Core i7, 05.09.04 Printer Ijazah & TKA serta Scanner Ijazah & Dokumen), dan (3) Standar Pembiayaan (07.05.01 120 Materai 10000, 07.12.01 Honor 3 Guru/Pendidik, 07.12.02 Honor 2 Petugas Kebersihan).',
        keputusanBlock:
          'Forum mencatat pemetaan 14 rincian belanja BOSP TA 2027 sebesar Rp 240.425.000 (Belanja Operasi Rp 147.450.000 dan Belanja Modal Rp 92.975.000) dari pagu penerimaan Rp 250.480.000 (sisa pagu Rp 10.055.000 belum teralokasi) untuk penelaahan akhir kepatuhan Juknis sebelum pengesahan.',
      },
      {
        id: 'ag-2',
        nomorAgenda: 2,
        judulAgenda:
          'Penetapan Status Penerima BOSP Pertama Kali TA 2027 & Nihil Sisa Dana BOSP TA 2026',
        penanggungJawab: 'Moch. Nur Rochman, S.Pd & Ratna Sari, S.E, M.MSi',
        dataBlock:
          'SMP Islam Al Azhar 6 Bekasi berstatus sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0 dan Jasa Giro: Rp 0). Rekening Giro Satuan Pendidikan atas nama SMP Islam Al Azhar 6 Bekasi disiapkan untuk penyaluran BOSP perdana melalui Dinas Pendidikan Kota Bekasi.',
        usulanBlock:
          'Tim Manajemen BOSP mengusulkan agar status Penerima BOSP Perdana (Sisa Dana 2026 Nihil / Rp 0) dicantumkan secara resmi dalam Berita Acara Penetapan dan kelengkapan Rekening Giro Satuan Pendidikan segera disinkronkan.',
        keputusanBlock:
          'Rapat mengesahkan status SMP Islam Al Azhar 6 Bekasi sebagai Penerima BOSP Pertama Kali TA 2027 dengan Sisa Dana BOSP TA 2026: Nihil / Rp 0, sehingga total sumber dana RKAS BOSP TA 2027 murni berasal dari Pagu BOSP Reguler TA 2027.',
      },
      {
        id: 'ag-3',
        nomorAgenda: 3,
        judulAgenda:
          'Pembahasan Rincian Program, Catatan Audit Juknis, dan Penjadwalan RKAS BOSP TA 2027',
        penanggungJawab:
          'Kepala Sekolah, Ketua Komite Sekolah & Perwakilan Pengurus YWAM',
        dataBlock:
          'Berdasarkan Kertas Kerja RKAS TA 2027 (Tahapan, Tahunan, Triwulan tertanggal 30 Desember 2026), total penerimaan BOSP Reguler ditetapkan Rp 250.480.000,00 dengan total belanja Rp 240.425.000,00 (sisa pagu Rp 10.055.000,00): (1) 02. Standar Isi Rp 26.600.000,00 (Operasi); (2) 05. Standar Sarana dan Prasarana Rp 113.025.000,00 (Operasi Rp 20.050.000,00 + Modal Rp 92.975.000,00); serta (3) 07. Standar Pembiayaan Rp 100.800.000,00 (Operasi). Total Belanja Operasi Rp 147.450.000,00 + Belanja Modal Rp 92.975.000,00 = Rp 240.425.000,00.',
        usulanBlock:
          'Peserta rapat mencatat penjadwalan Tahap 1 Rp 147.830.000,00 (TW1 Rp 122.930.000, TW2 Rp 24.900.000) dan Tahap 2 Rp 92.595.000,00 (TW3 Rp 67.695.000, TW4 Rp 24.900.000). Porsi Buku K-02 Rp 26.600.000 (10,62%, lulus >= 10%) dan Honorarium K-12 Rp 99.600.000 (39,76%, lulus <= 40% swasta). Tim mencatat 3 hal sebelum pengesahan Dinas: (a) sisa pagu Rp 10.055.000 belum teralokasi; (b) Tahap 1 melebihi batas 50% (Rp 125.240.000) sebesar Rp 22.590.000; (c) tinjauan kode rekening operasi 5.1.02.* pada Buku (5.1.02.03.05.0001), Gitar Klasik (Rp 1 jt/unit pada 5.1.02.03.05.0028), serta Printer & Scanner (5.1.02.03.02.0115).',
        keputusanBlock:
          'Rapat mencatat draf Kertas Kerja RKAS TA 2027 sebesar Rp 240.425.000,00 (dari pagu Rp 250.480.000,00) untuk diselaraskan sisa pagu, pembagian Tahap 1/Tahap 2, serta kode rekening Permendikdasmen Nomor 8 Tahun 2026 sebelum pengesahan resmi di aplikasi ARKAS 4.3.0.',
      },
    ],
    calendarMilestones: [
      {
        id: 'cal-1',
        tahap: 'Tahap 1',
        periode: '1 – 7 Desember 2026',
        judul: 'Sinkronisasi Dapodik Cut-Off & Rekening Giro BOSP Perdana',
        deskripsi:
          'Verifikasi 202 siswa pada Dapodik sebelum cut-off, aktivasi Rekening Giro Satuan Pendidikan, dan penerbitan SK Tim BOSP TA 2027 (Sisa Dana 2026: Nihil / Rp 0).',
        penanggungJawab: 'Bendahara BOSP & Kepala TU',
        status: 'selesai',
      },
      {
        id: 'cal-2',
        tahap: 'Tahap 2',
        periode: '8 – 12 Desember 2026',
        judul: 'Bedah Rapor Pendidikan & Pemetaan PBD',
        deskripsi:
          'Identifikasi akar masalah 6 indikator Rapor Pendidikan dan usulan kegiatan guru per mapel.',
        penanggungJawab: 'Wakasek Kurikulum & Tim Guru',
        status: 'selesai',
      },
      {
        id: 'cal-3',
        tahap: 'Tahap 3',
        periode: '13 – 16 Desember 2026',
        judul: 'Penyusunan Draf RKAS & Undangan Rapat',
        deskripsi:
          'Validasi batas honorarium, buku, sarpras, pembagian Tahap 1 & Tahap 2, serta penerbitan Surat Undangan resmi H-4.',
        penanggungJawab: 'Kepala Sekolah & Operator ARKAS',
        status: 'berjalan',
      },
      {
        id: 'cal-4',
        tahap: 'Tahap 4',
        periode: '18 Desember 2026',
        judul: 'Rapat Penetapan RKAS Perdana Bersama Komite & YWAM',
        deskripsi:
          'Pengisian Daftar Hadir zig-zag, pencatatan Notulen oleh Guru, dan penandatanganan Berita Acara serta Draf RKAS BOSP TA 2027.',
        penanggungJawab: 'Kepala Sekolah, Notulis Guru, Komite & YWAM',
        status: 'berjalan',
      },
      {
        id: 'cal-5',
        tahap: 'Tahap 5',
        periode: '19 – 28 Desember 2026',
        judul: 'Input & Pengesahan Kertas Kerja ARKAS 4',
        deskripsi:
          'Sinkronisasi rincian final ke aplikasi ARKAS 4 dan pengajuan pengesahan ke Dinas Pendidikan Kota Bekasi.',
        penanggungJawab: 'Operator ARKAS & Bendahara BOSP',
        status: 'belum',
      },
    ],
    manualChecklist: {
      daftarHadirDitandatanganiFisik: true,
      lampiranArkas4Dicek: true,
      arsipFisikDisiapkan: false,
      dapodikSinkronCutoff: true,
      rekeningGiroAktif: true,
      skTimBospTerbit: true,
      rapatPerdanaYwamTerlaksana: true,
      akunSiplahArkasCoretaxAktif: false,
      cmsGiroSpesimenAktif: false,
      baPemisahanDanaYwam: false,
      labelKibStempelMeteraiSiap: false,
      papanTransparansiLabTkaSiap: false,
    },
    strategicPlan: createDefaultStrategicPlan(),
    realisasiReport: {
      nomorSptjmTahap1: '051/SPTJM-BOSP/SMPIA6/VII/2027',
      nomorSptjmTahap2: '012/SPTJM-BOSP/SMPIA6/I/2028',
      tanggalSptjmTahap1: '2027-07-15',
      tanggalSptjmTahap2: '2028-01-15',
      danaDiterimaTahap1: 125240000,
      danaDiterimaTahap2: 125240000,
      bungaJasaGiroBerjalan: 0,
      pajakJasaGiroSetor: 0,
      entries: [],
      checklistDoneIds: [],
    },
    lastUpdated: new Date().toISOString(),
  };
}
