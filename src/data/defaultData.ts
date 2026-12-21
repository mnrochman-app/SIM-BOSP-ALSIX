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
          'Pengadaan 350 eks buku teks/nonteks katalog Kemendikdasmen, integrasi modul Koding & AI',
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
          'Pengadaan 15 unit PC All-in-One Lab TKA, 1 unit Scanner Ijazah Epson DS-1730, 3 unit Laptop, 2 unit Printer Ijazah HP tinta anti-luntur, 3 unit Sound Portable 15", 20 Gitar Klasik, Alat Olahraga (Net Voli, Net Bulu Tangkis, Bola), 20 Matras Beladiri & 18 set Tempat Sampah Terpilah 3 Kategori (Adiwiyata)',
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
          'Serapan BOSP 100% sesuai Juknis Permendikdasmen 8/2026; pemisahan tegas BOSP vs Dana Yayasan',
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
          'Pengadaan buku teks pendamping dan buku pengayaan non-teks perpustakaan melalui katalog resmi SIPLah (5.2.05) sebesar Rp 25.380.000.',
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
          'Penyediaan 15 unit Komputer All-in-One dan 3 unit Laptop proktor untuk laboratorium asesmen TKA serta pembelajaran digital.',
      },
      {
        id: 'rp-3',
        kode: 'A.3',
        indikator: 'Karakter',
        skor2026: 64.97,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu penguatan minat bakat, sportivitas, seni budaya, serta sarana latihan ekstrakurikuler murid.',
        prioritasPBD:
          'Pengadaan 20 buah Gitar Klasik, Alat Olahraga (Net Voli, Net Bulu Tangkis, Bola), 20 unit Matras ekskul Beladiri, dan 3 unit Sound Portable 15 inchi.',
      },
      {
        id: 'rp-4',
        kode: 'D.1',
        indikator: 'Kualitas Pembelajaran',
        skor2026: 67.52,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu dukungan perangkat pembelajaran audio-visual, pencetakan dokumen resmi ijazah anti-luntur, dan digitalisasi arsip.',
        prioritasPBD:
          'Pengadaan 1 unit Scanner Ijazah Epson DS-1730, 2 unit Printer Ijazah HP tinta pigment anti-luntur, dan dukungan Operator ARKAS/Dapodik.',
      },
      {
        id: 'rp-5',
        kode: 'D.4',
        indikator: 'Iklim Keamanan',
        skor2026: 76.88,
        capaianLabel: 'Baik',
        akarMasalah:
          'Perlu penguatan keselamatan aktivitas olahraga/beladiri, kebersihan lingkungan sekolah Adiwiyata, serta ketersediaan perangkat audio lapangan.',
        prioritasPBD:
          'Penyediaan 18 set tempat sampah terpilah 3 kategori (Organik, Anorganik, B3), 20 unit Matras pengaman ekskul beladiri, dan 3 unit Sound Portable 15 inchi.',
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
          'Perluasan koleksi buku pengayaan perpustakaan dan sarana praktik seni musik (20 buah Gitar Klasik).',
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
        id: 'rk-buku-1',
        program: 'Pengembangan Perpustakaan & Pembelian Buku',
        uraian:
          'Pengadaan Buku Teks Pendamping & Buku Pengayaan Non-Teks Perpustakaan (SIPLah)',
        indikatorPBD: 'Literasi',
        snpCode: 'SNP-2',
        komponenBOSPId: 2,
        kategoriBelanja: 'Buku Teks/Nonteks',
        volume: 1,
        satuan: 'Paket',
        hargaSatuan: 25380000,
        pengusul: 'Nani Suryani, S.Pd',
        catatan:
          'Jadwal: Apr. Pemenuhan wajib minimal 10% buku SIPLah 5.2.05 (Rp 25.380.000 / 10,13% dari pagu reguler) sesuai Permendikdasmen 8/2026.',
      },
      {
        id: 'rk-sarpras-pc',
        program: 'Sarpras Lab Komputer & Asesmen TKA',
        uraian:
          'Pengadaan 15 unit Komputer All-in-One untuk Lab Komputer & Asesmen Digital (TKA)',
        indikatorPBD: 'Numerasi',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 15,
        satuan: 'Unit',
        hargaSatuan: 6400000,
        pengusul: 'Fitiani Ida Makhmudah, M.Si',
        catatan:
          'Jadwal: Mar & Jul. 15 unit PC All-in-One @ Rp 6.400.000 (K-09 Multimedia Pembelajaran, Belanja Modal 5.2.02.10.01.0002).',
      },
      {
        id: 'rk-sarpras-scanner',
        program: 'Sarpras Mesin Scanner Ijazah Digital',
        uraian:
          'Pengadaan 1 unit Mesin Scanner Ijazah & Dokumen Epson DS-1730 (ADF/Flatbed)',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 1,
        satuan: 'Unit',
        hargaSatuan: 9300000,
        pengusul: 'Ali Sadikin, S.Kom',
        catatan:
          'Jadwal: Jul. 1 unit Scanner Ijazah Epson DS-1730 untuk digitalisasi ijazah, SKL & arsip TKA (Tahap 2, Belanja Modal 5.2.02.10.02.0003).',
      },
      {
        id: 'rk-sarpras-laptop',
        program: 'Sarpras Laptop Pembelajaran & Proktor',
        uraian:
          'Pengadaan 3 unit Laptop Operasional Pembelajaran & Proktor Asesmen Digital',
        indikatorPBD: 'Numerasi',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 3,
        satuan: 'Unit',
        hargaSatuan: 8500000,
        pengusul: 'Ali Sadikin, S.Kom',
        catatan:
          'Jadwal: Mar & Agu. 3 unit Laptop @ Rp 8.500.000 untuk guru, proktor TKA/ANBK & administrasi (Belanja Modal 5.2.02.10.01.0002).',
      },
      {
        id: 'rk-sarpras-printer',
        program: 'Sarpras Printer Ijazah Anti-Luntur',
        uraian:
          'Pengadaan 2 unit Printer Ijazah Merk HP Tinta Anti-Luntur (Pigment / Smart Tank)',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 2,
        satuan: 'Unit',
        hargaSatuan: 3750000,
        pengusul: 'Ali Sadikin, S.Kom',
        catatan:
          'Jadwal: Mei. 2 unit Printer Merk HP tinta anti-luntur khusus cetak ijazah, SKL & dokumen resmi (Tahap 1, Belanja Modal 5.2.02.10.02.0003).',
      },
      {
        id: 'rk-sarpras-sound',
        program: 'Sarpras Sound Portable 15 Inchi & Mic',
        uraian:
          'Pengadaan 3 unit Sound Portable 15 inchi lengkap dengan Microphone Wireless (Olahraga Lapangan, Seni Tari & Rapat)',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-5',
        komponenBOSPId: 9,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 3,
        satuan: 'Unit',
        hargaSatuan: 4100000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Mar & Agu. 3 unit Sound Portable 15 inchi + microphone wireless untuk kegiatan PJOK di lapangan, seni tari, & rapat sekolah (Belanja Modal 5.2.02.06.01.0002).',
      },
      {
        id: 'rk-sarpras-gitar',
        program: 'Sarpras Pembelajaran Seni Musik',
        uraian:
          'Pengadaan 20 buah Gitar Klasik untuk Pembelajaran & Ekstrakurikuler Seni Musik',
        indikatorPBD: 'Karakter',
        snpCode: 'SNP-5',
        komponenBOSPId: 3,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 20,
        satuan: 'Buah',
        hargaSatuan: 950000,
        pengusul: 'Abdul Hamid, S.S',
        catatan:
          'Jadwal: Agu. 20 buah Gitar Klasik @ Rp 950.000 (< Rp 1 jt -> Belanja Barang/Alat Praktik 5.1.02.01.01.0012, Tahap 2).',
      },
      {
        id: 'rk-sarpras-net-voli',
        program: 'Sarpras Alat Olahraga (Net Voli)',
        uraian:
          'Pengadaan Net Voli standar sekolah untuk Pembelajaran PJOK & Ekstrakurikuler Olahraga',
        indikatorPBD: 'Karakter',
        snpCode: 'SNP-5',
        komponenBOSPId: 3,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 2,
        satuan: 'Buah',
        hargaSatuan: 450000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Apr. 2 buah Net Voli @ Rp 450.000 (non-kapitalisasi < Rp 1 jt, 5.1.02.01.01.0012, Tahap 1).',
      },
      {
        id: 'rk-sarpras-net-bultang',
        program: 'Sarpras Alat Olahraga (Net Bulu Tangkis)',
        uraian:
          'Pengadaan Net Bulu Tangkis standar sekolah untuk Pembelajaran PJOK & Ekstrakurikuler Olahraga',
        indikatorPBD: 'Karakter',
        snpCode: 'SNP-5',
        komponenBOSPId: 3,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 2,
        satuan: 'Buah',
        hargaSatuan: 350000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Apr. 2 buah Net Bulu Tangkis @ Rp 350.000 (non-kapitalisasi < Rp 1 jt, 5.1.02.01.01.0012, Tahap 1).',
      },
      {
        id: 'rk-sarpras-bola',
        program: 'Sarpras Alat Olahraga (Bola)',
        uraian:
          'Pengadaan Bola Olahraga (4 Bola Voli, 4 Bola Basket & 4 Bola Futsal/Sepak Bola) untuk PJOK',
        indikatorPBD: 'Karakter',
        snpCode: 'SNP-5',
        komponenBOSPId: 3,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 12,
        satuan: 'Buah',
        hargaSatuan: 400000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Apr. 12 buah bola olahraga @ Rp 400.000 (non-kapitalisasi < Rp 1 jt, 5.1.02.01.01.0012, Tahap 1).',
      },
      {
        id: 'rk-sarpras-matras',
        program: 'Sarpras Ekstrakurikuler Beladiri',
        uraian:
          'Pengadaan 20 unit Matras pengaman untuk Ekstrakurikuler Beladiri & PJOK',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-5',
        komponenBOSPId: 3,
        kategoriBelanja: 'Operasional & Pembelajaran',
        volume: 20,
        satuan: 'Unit',
        hargaSatuan: 550000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Sep. 20 unit Matras ekskul beladiri @ Rp 550.000 (< Rp 1 jt -> Belanja Barang/Alat Praktik 5.1.02.01.01.0012, Tahap 2).',
      },
      {
        id: 'rk-adiwiyata-sampah',
        program: 'Program Sekolah Adiwiyata & Kebersihan Lingkungan',
        uraian:
          'Pengadaan Tempat Sampah Terpilah 3 Kategori (Organik, Anorganik, B3) Program Adiwiyata',
        indikatorPBD: 'Iklim Keamanan',
        snpCode: 'SNP-5',
        komponenBOSPId: 8,
        kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
        volume: 18,
        satuan: 'Set',
        hargaSatuan: 450000,
        pengusul: 'Agus Jemat, S.Pd',
        catatan:
          'Jadwal: Apr & Jul. 18 set tempat sampah terpilah 3 kategori (Organik, Anorganik, B3) @ Rp 450.000 (< Rp 1 jt -> Belanja Barang Kebersihan 5.1.02.01.01.0030).',
      },
      {
        id: 'rk-honor-1',
        program: 'Honorarium Tendik Non-ASN & Operator',
        uraian:
          'Honorarium Tenaga Kependidikan Non-ASN & Operator ARKAS/Dapodik',
        indikatorPBD: 'Kualitas Pembelajaran',
        snpCode: 'SNP-7',
        komponenBOSPId: 12,
        kategoriBelanja: 'Honorarium Non-ASN',
        volume: 12,
        satuan: 'Bulan',
        hargaSatuan: 2500000,
        pengusul: 'Ratna Sari, S.E, M.MSi',
        catatan:
          'Jadwal: Jan–Des. Proporsi 11,98% dari pagu reguler (patuh batas maksimal Juknis BOSP swasta 40%).',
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
          'Peserta rapat menyepakati fokus tahun perdana penerimaan BOSP TA 2027 diarahkan pada: (1) Pembelian Buku perpustakaan SIPLah, (2) Pembelian Sarana & Prasarana (15 Komputer All-in-One, 1 Scanner Ijazah Epson DS-1730, 3 Laptop, 2 Printer Ijazah HP tinta anti-luntur, 3 Sound Portable 15 inchi + microphone, 20 Gitar Klasik, Alat Olahraga Net Voli/Net Bulu Tangkis/Bola, 20 unit Matras ekskul Beladiri), (3) Program Sekolah Adiwiyata & Kebersihan Lingkungan (18 set Tempat Sampah Terpilah 3 Kategori: Organik, Anorganik, B3), serta (4) Honorarium Tendik Non-ASN / Operator ARKAS-Dapodik.',
        keputusanBlock:
          'Forum menyepakati seluruh anggaran BOSP TA 2027 terarah tajam pada penguatan Literasi, Sarpras TIK/Audio/Seni/Olahraga/Beladiri, kebersihan lingkungan sekolah Adiwiyata, dan dukungan Operator ARKAS/Dapodik.',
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
          'Pembahasan Rincian Program, Kepatuhan Juknis, dan Penetapan Pagu RKAS BOSP TA 2027',
        penanggungJawab:
          'Kepala Sekolah, Ketua Komite Sekolah & Perwakilan Pengurus YWAM',
        dataBlock:
          'Berdasarkan sinkronisasi Dapodik sebelum batas cut-off sebanyak 202 peserta didik (satuan biaya Rp 1.240.000/siswa), pagu BOSP Reguler TA 2027 ditetapkan sebesar Rp 250.480.000,00 (Penerima Perdana Nihil Sisa 2026). Alokasi meliputi: (1) Buku Perpustakaan SIPLah 5.2.05 sebesar Rp 25.380.000,00 (10,13%, patuh >= 10%); (2) Sarpras Multimedia/Audio K-09 Rp 150.600.000,00 & Seni/Olahraga/Beladiri K-03 Rp 36.400.000,00; (3) Adiwiyata & Kebersihan Lingkungan K-08 (18 set tempat sampah terpilah 3 kategori) sebesar Rp 8.100.000,00 (3,23%, patuh <= 20%); serta (4) Honorarium Tendik Non-ASN/Operator ARKAS-Dapodik K-12 sebesar Rp 30.000.000,00 (11,98%, patuh <= 40%).',
        usulanBlock:
          'Peserta rapat menyepakati 13 item kegiatan dengan distribusi Tahap 1 (Jan–Jun <= 50%) dan Tahap 2 (Jul–Des): Buku SIPLah (Rp 25.380.000), 15 Komputer AIO (Rp 96.000.000), 1 Scanner Epson DS-1730 (Rp 9.300.000), 3 Laptop (Rp 25.500.000), 2 Printer Ijazah HP tinta anti-luntur (Rp 7.500.000), 3 Sound Portable 15 inchi + Mic (Rp 12.300.000), 20 Gitar Klasik (Rp 19.000.000), 2 Net Voli (Rp 900.000), 2 Net Bulu Tangkis (Rp 700.000), 12 Bola Olahraga (Rp 4.800.000), 20 Matras Beladiri (Rp 11.000.000), 18 set Tempat Sampah Terpilah 3 Kategori Adiwiyata (Rp 8.100.000), dan Honorarium Tendik Non-ASN / Operator ARKAS-Dapodik 12 bulan (Rp 30.000.000).',
        keputusanBlock:
          'Rapat bersama Ketua Komite Sekolah (Ruli Septilinah, S.E) dan Ketua Bidang Pendidikan dan Kemasjidan Yayasan Waqaf Al Muhajirien (YWAM) Jaka Permai (Prof. Dr. Ahmad Zain Sarnoto, M.Pd) secara mufakat menetapkan RKAS BOSP TA 2027 SMP Islam Al Azhar 6 Bekasi sebesar Rp 250.480.000,00 telah memenuhi Permendikdasmen Nomor 8 Tahun 2026 dan disetujui untuk diinput ke aplikasi ARKAS 4.3.0.',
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
