import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { parseRaporWorkbook } from './raporImport';

test('parseRaporWorkbook parses .xlsx Kemendikdasmen Rapor Pendidikan format into all 6 indicators', () => {
  const wb = XLSX.utils.book_new();
  const rows = [
    ['LAPORAN RAPOR PENDIDIKAN SMP ISLAM AL AZHAR 6 BEKASI TAHUN 2026'],
    [
      'Kode Indikator',
      'Nama Indikator',
      'Skor Capaian',
      'Label Capaian',
      'Akar Masalah',
      'Rekomendasi Benahi PBD',
    ],
    [
      'A.1',
      'Kemampuan Literasi',
      '88,4',
      'Baik',
      'Kompetensi membaca teks sastra perlu pengayaan lanjutan.',
      'Pengadaan buku nonteks bermutu & pojok baca kelas.',
    ],
    [
      'A.2',
      'Kemampuan Numerasi',
      74.2,
      'Sedang',
      'Penalaran geometri dan aljabar masih di kategori sedang.',
      'Klinik numerasi & tryout ANBK berbasis soal AKM.',
    ],
    [
      'A.3',
      'Karakter',
      85.0,
      'Baik',
      'Kemandirian dan gotong royong peserta didik stabil.',
      'Penguatan kokurikuler adab Islami dan kepemimpinan.',
    ],
    [
      'D.1',
      'Kualitas Pembelajaran',
      77.5,
      'Sedang',
      'Diferensiasi pembelajaran aktif belum merata di semua mapel.',
      'IHT guru dan perangkat pembelajaran digital interaktif.',
    ],
    [
      'D.4',
      'Iklim Keamanan Satuan Pendidikan',
      82.1,
      'Baik',
      'Perawatan sarana keamanan & UKS perlu rutin dijaga.',
      'Pemeliharaan CCTV, APAR, dan layanan kesehatan sekolah.',
    ],
    [
      'D.8',
      'Iklim Kebinekaan',
      86.8,
      'Baik',
      'Toleransi dan budaya inklusif warga sekolah terjaga.',
      'Festival literasi budaya dan dialog moderasi.',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Rapor Pendidikan');
  const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  const result = parseRaporWorkbook(bytes, 'rapor-pendidikan-2026.xlsx');
  assert.equal(result.length, 6);
  assert.equal(result[0].kode, 'A.1');
  assert.equal(result[0].indikator, 'Literasi');
  assert.equal(result[0].skor2026, 88.4);
  assert.equal(result[0].capaianLabel, 'Baik');
  assert.ok(result[0].prioritasPBD.includes('pojok baca'));

  assert.equal(result[1].kode, 'A.2');
  assert.equal(result[1].indikator, 'Numerasi');
  assert.equal(result[1].skor2026, 74.2);
  assert.equal(result[1].capaianLabel, 'Sedang');

  assert.equal(result[5].kode, 'D.8');
  assert.equal(result[5].indikator, 'Iklim Kebinekaan');
  assert.equal(result[5].skor2026, 86.8);
});

test('parseRaporWorkbook parses .csv string and backfills unmentioned indicators cleanly', () => {
  const csv = [
    'Kode,Indikator,Skor,Rekomendasi PBD',
    'A.1,Literasi,91.5,"Tambah koleksi buku perpustakaan digital"',
    'A.2,Numerasi,63.0,"Intervensi intensif klinik numerasi"',
  ].join('\n');

  const result = parseRaporWorkbook(csv, 'rapor-2026.csv');
  assert.equal(result.length, 6);
  assert.equal(result[0].skor2026, 91.5);
  assert.equal(result[0].prioritasPBD, 'Tambah koleksi buku perpustakaan digital');
  assert.equal(result[1].skor2026, 63);
  assert.equal(result[1].capaianLabel, 'Kurang');
  assert.equal(result[2].indikator, 'Karakter');
});

test('parseRaporWorkbook rejects unrelated spreadsheet with clear Indonesian error', () => {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Kolom A', 'Kolom B'],
    ['Data Acak', 123],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

  assert.throws(
    () => parseRaporWorkbook(bytes, 'lainnya.xlsx'),
    /Tidak ditemukan indikator Rapor Pendidikan/
  );
});
