import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState } from '../data/defaultData';
import { computeRkasSummary } from './calculations';
import {
  parseAndNormalizeImportedJson,
  parseDateToIso,
  parseNumericValue,
} from './jsonImport';

test('parseNumericValue handles Indonesian currency and decimal formats', () => {
  assert.equal(parseNumericValue('Rp 250.480.000,00'), 250480000);
  assert.equal(parseNumericValue('Rp 1.240.000'), 1240000);
  assert.equal(parseNumericValue('84,6'), 84.6);
  assert.equal(parseNumericValue('76.2'), 76.2);
  assert.equal(parseNumericValue(125000), 125000);
});

test('parseDateToIso parses ISO, DD/MM/YYYY, and Indonesian date strings', () => {
  assert.equal(parseDateToIso('2026-12-18', '2026-01-01'), '2026-12-18');
  assert.equal(parseDateToIso('18/12/2026', '2026-01-01'), '2026-12-18');
  assert.equal(
    parseDateToIso('Jumat, 18 Desember 2026', '2026-01-01'),
    '2026-12-18'
  );
  assert.equal(parseDateToIso('14 Des 2026', '2026-01-01'), '2026-12-14');
});

test('imports internal AppState backup JSON cleanly', () => {
  const baseline = createDefaultAppState();
  baseline.school.namaSekolah = 'SMP Islam Al Azhar 6 Bekasi Test';
  const imported = parseAndNormalizeImportedJson(JSON.stringify(baseline));

  assert.equal(imported.school.namaSekolah, 'SMP Islam Al Azhar 6 Bekasi Test');
  assert.equal(imported.rkasItems.length, baseline.rkasItems.length);
  assert.equal(imported.participants.length, baseline.participants.length);
});

test('imports structured Indonesian JSON with profil_sekolah, data_rapat_rkas, rapor_pendidikan, and pemetaan_rkas_bosp_2027', () => {
  const payload = {
    profil_sekolah: {
      nama_sekolah: 'SMP Islam Al Azhar Nusantara Bekasi',
      npsn: '20229988 · Swasta (Terakreditasi A)',
      naungan_yayasan: 'Yayasan Waqaf Al Muhajirien Jakapermai',
      alamat_sekolah: 'Jl. Kemakmuran No. 99 Bekasi Barat',
      kepala_sekolah: 'Dr. H. Rahmat Hidayat, M.Pd',
      nip_kepala_sekolah: 'NIY. 201509001',
      bendahara_bosp: 'Nadia Kusuma, S.E',
      ketua_komite: 'H. Bambang Sutrisno',
      tahun_anggaran: 'TA 2027',
      jumlah_siswa_cutoff: 250,
      tarif_satuan_siswa: 'Rp 1.240.000',
      pagu_bosp_reguler: 'Rp 310.000.000,00',
    },
    data_rapat_rkas: {
      nomor_undangan: '108/SMPIA/XII/2026',
      tanggal_undangan: '12 Desember 2026',
      nomor_berita_acara: '112/BA-RKAS/XII/2026',
      hari_tanggal_rapat: 'Sabtu, 19 Desember 2026',
      waktu_rapat: '08.30 - 11.30 WIB',
      tempat_rapat: 'Aula Utama Lantai 2',
      pimpinan_rapat: 'Dr. H. Rahmat Hidayat, M.Pd',
      notulis: 'Ustadzah Maryam, M.Pd',
      daftar_peserta: [
        {
          nama: 'Dr. H. Rahmat Hidayat, M.Pd',
          jabatan: 'Kepala Sekolah',
          unsur: 'Kepala Sekolah',
        },
        {
          nama: 'H. Bambang Sutrisno',
          jabatan: 'Ketua Komite Sekolah',
          unsur: 'Ketua Komite Sekolah',
        },
        {
          nama: 'Nadia Kusuma, S.E',
          jabatan: 'Bendahara BOSP',
          unsur: 'Bendahara BOSP',
        },
        {
          nama: 'Ustadzah Maryam, M.Pd',
          jabatan: 'Guru Bahasa Arab / Notulis',
          unsur: 'Perwakilan Guru',
        },
      ],
      sisa_dana_2026: {
        sisa_pagu_rekening: 3500000,
        bunga_jasa_giro: 250000,
      },
    },
    rapor_pendidikan: [
      {
        kode: 'A.1',
        indikator: 'Literasi',
        skor_2026: '86,5',
        akar_masalah: 'Pengayaan teks sastra masih perlu ditambah.',
        prioritas_pbd: 'Pengadaan buku nonteks kelas VII-IX.',
      },
      {
        kode: 'A.2',
        indikator: 'Numerasi',
        skor_2026: 71.4,
        akar_masalah: 'Penalaran aljabar dan geometri masih sedang.',
        prioritas_pbd: 'Klinik numerasi & simulasi ANBK.',
      },
    ],
    pemetaan_rkas_bosp_2027: {
      rincian_rkas: [
        {
          program: 'Pengadaan Buku Perpustakaan',
          uraian: 'Pembelian buku pengayaan literasi & teks pendamping',
          indikator_pbd: 'Literasi',
          snp_code: 'SNP-2',
          komponen_bosp: 'K-02',
          volume: 1,
          satuan: 'Paket',
          harga_satuan: 35000000,
        },
        {
          program: 'Asesmen Numerasi & ANBK',
          uraian: 'Simulasi ANBK dan evaluasi numerasi',
          indikator_pbd: 'Numerasi',
          snp_code: 'Standar Penilaian Pendidikan',
          komponen_bosp: 4,
          volume: 2,
          satuan: 'Semester',
          harga_satuan: 25000000,
        },
        {
          program: 'Honorarium Guru Non-ASN',
          uraian: 'Honorarium GTT Yayasan terdaftar Dapodik',
          indikator_pbd: 'Kualitas Pembelajaran',
          snp_code: 'SNP-4',
          komponen_bosp: 'K-12',
          volume: 12,
          satuan: 'Bulan',
          harga_satuan: 10000000,
        },
      ],
    },
  };

  const imported = parseAndNormalizeImportedJson(JSON.stringify(payload));

  assert.equal(imported.school.namaSekolah, 'SMP Islam Al Azhar Nusantara Bekasi');
  assert.equal(imported.school.jumlahSiswaCutoff, 250);
  assert.equal(imported.school.paguBospReguler, 310000000);
  assert.equal(imported.meeting.nomorUndangan, '108/SMPIA/XII/2026');
  assert.equal(imported.meeting.tanggalUndangan, '2026-12-12');
  assert.equal(imported.meeting.hariTanggalRapat, '2026-12-19');
  assert.equal(imported.meeting.waktuMulai, '08.30');
  assert.equal(imported.meeting.waktuSelesai, '11.30');
  assert.equal(imported.meeting.tempatRapat, 'Aula Utama Lantai 2');
  assert.equal(imported.meeting.notulisNama, 'Ustadzah Maryam, M.Pd');

  // Notulis exists in staff list & is NOT flagged as Bendahara
  const notulisStaff = imported.staff.find(
    (s) => s.id === imported.meeting.notulisId
  );
  assert.ok(notulisStaff);
  assert.equal(notulisStaff.nama, 'Ustadzah Maryam, M.Pd');
  assert.equal(notulisStaff.isBendahara, false);

  assert.equal(imported.participants.length, 4);
  assert.equal(imported.sisaDana2026.sisaPaguRekening, 3500000);
  assert.equal(imported.sisaDana2026.bungaJasaGiro, 250000);

  assert.equal(imported.raporPendidikan.length, 2);
  assert.equal(imported.raporPendidikan[0].skor2026, 86.5);
  assert.equal(imported.raporPendidikan[0].capaianLabel, 'Baik');
  assert.equal(imported.raporPendidikan[1].capaianLabel, 'Sedang');

  assert.equal(imported.rkasItems.length, 3);
  assert.equal(imported.rkasItems[0].komponenBOSPId, 2);
  assert.equal(imported.rkasItems[0].kategoriBelanja, 'Buku Teks/Nonteks');
  assert.equal(imported.rkasItems[1].snpCode, 'SNP-8');
  assert.equal(imported.rkasItems[2].kategoriBelanja, 'Honorarium Non-ASN');

  const summary = computeRkasSummary(imported);
  assert.equal(summary.totalBelanjaRkas, 205000000);
  assert.equal(summary.totalSisaDana2026, 3750000);

  // Notulen agendas were dynamically synthesized using imported school and totals
  assert.equal(imported.notulenAgendas.length, 3);
  assert.ok(
    imported.notulenAgendas[0].dataBlock.includes(
      'SMP Islam Al Azhar Nusantara Bekasi'
    )
  );
  assert.ok(imported.notulenAgendas[1].dataBlock.includes('3.750.000'));
  assert.ok(imported.notulenAgendas[2].keputusanBlock.includes('205.000.000'));
});

test('supports object-map rapor_pendidikan (ignoring metadata keys) and grouped pemetaan_rkas_bosp_2027', () => {
  const payload = {
    profil_sekolah: {
      nama_sekolah: 'SMP Al Azhar Test Varian',
      jumlah_siswa_cutoff: 100,
      tarif_satuan_siswa: 1200000,
    },
    data_rapat_rkas: {
      notulen: [
        {
          judul: 'Agenda Khusus 1',
          penanggung_jawab: 'Kepala Sekolah',
          data: 'Skor literasi 88 dan numerasi 75.',
          usulan: 'Tambah kelas klinik numerasi.',
          keputusan: 'Disetujui bersama.',
        },
      ],
    },
    rapor_pendidikan: {
      tahun: 2026,
      literasi: { skor: '88,0', akar_masalah: 'Stabil baik' },
      numerasi: 74.5,
    },
    pemetaan_rkas_bosp_2027: [
      {
        program: 'Program Mutu Sarpras',
        snp: 'SNP-5',
        komponen_bosp: 'K-08',
        kegiatan: [
          {
            uraian: 'Pemeliharaan Komputer Lab ANBK',
            indikator_pbd: 'Iklim Keamanan',
            volume: 2,
            satuan: 'Paket',
            total: 12000000,
          },
        ],
      },
    ],
  };

  const imported = parseAndNormalizeImportedJson(JSON.stringify(payload));
  assert.equal(imported.school.paguBospReguler, 120000000);
  assert.equal(imported.raporPendidikan.length, 2);
  assert.equal(imported.raporPendidikan[0].indikator, 'Literasi');
  assert.equal(imported.raporPendidikan[0].skor2026, 88);
  assert.equal(imported.raporPendidikan[1].indikator, 'Numerasi');
  assert.equal(imported.raporPendidikan[1].skor2026, 74.5);

  assert.equal(imported.rkasItems.length, 1);
  assert.equal(imported.rkasItems[0].program, 'Program Mutu Sarpras');
  assert.equal(imported.rkasItems[0].hargaSatuan, 6000000);
  assert.equal(imported.notulenAgendas.length, 1);
  assert.equal(imported.notulenAgendas[0].judulAgenda, 'Agenda Khusus 1');
});

test('rejects invalid JSON or unrecognized objects with clear Indonesian errors', () => {
  assert.throws(() => parseAndNormalizeImportedJson('{not valid json'));
  assert.throws(
    () => parseAndNormalizeImportedJson(JSON.stringify({ hello: 'world' })),
    /Format file JSON tidak dikenali/
  );
});

test('hydrates Generasi SIGAP strategicPlan when importing legacy backup JSON without strategicPlan', () => {
  const legacyState = createDefaultAppState();
  delete legacyState.strategicPlan;
  const imported = parseAndNormalizeImportedJson(JSON.stringify(legacyState));
  assert.ok(imported.strategicPlan);
  assert.ok(imported.strategicPlan.visiSekolah.includes('Generasi SIGAP'));
  assert.equal(imported.strategicPlan.roadmapSnp.length, 8);
  assert.equal(imported.strategicPlan.nonBospPrograms.length, 5);
});

test('hydrates new perdana readiness checklist flags cleanly when importing legacy 7-key manualChecklist backup', () => {
  const legacyState = createDefaultAppState();
  const legacyJson = JSON.parse(JSON.stringify(legacyState));
  legacyJson.manualChecklist = {
    daftarHadirDitandatanganiFisik: true,
    lampiranArkas4Dicek: true,
    arsipFisikDisiapkan: false,
    dapodikSinkronCutoff: true,
    rekeningGiroAktif: true,
    skTimBospTerbit: false,
    rapatPerdanaYwamTerlaksana: false,
  };
  const imported = parseAndNormalizeImportedJson(JSON.stringify(legacyJson));
  assert.equal(imported.manualChecklist.rekeningGiroAktif, true);
  assert.equal(imported.manualChecklist.akunSiplahArkasCoretaxAktif, false);
  assert.equal(imported.manualChecklist.cmsGiroSpesimenAktif, false);
  assert.equal(imported.manualChecklist.baPemisahanDanaYwam, false);
  assert.equal(imported.manualChecklist.labelKibStempelMeteraiSiap, false);
  assert.equal(imported.manualChecklist.papanTransparansiLabTkaSiap, false);
});
