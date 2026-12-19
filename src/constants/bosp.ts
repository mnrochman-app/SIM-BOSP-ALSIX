import { IndikatorPBD, KategoriBelanja } from '../types';

export interface SnpStandard {
  code: string;
  name: string;
}

export interface BospComponent {
  id: number;
  code: string;
  name: string;
  shortName: string;
  defaultKategori: KategoriBelanja;
}

export const SNP_STANDARDS: SnpStandard[] = [
  { code: 'SNP-1', name: 'Standar Kompetensi Lulusan' },
  { code: 'SNP-2', name: 'Standar Isi' },
  { code: 'SNP-3', name: 'Standar Proses' },
  { code: 'SNP-4', name: 'Standar Pendidik dan Tenaga Kependidikan' },
  { code: 'SNP-5', name: 'Standar Sarana dan Prasarana' },
  { code: 'SNP-6', name: 'Standar Pengelolaan' },
  { code: 'SNP-7', name: 'Standar Pembiayaan' },
  { code: 'SNP-8', name: 'Standar Penilaian Pendidikan' },
];

export const BOSP_COMPONENTS: BospComponent[] = [
  {
    id: 1,
    code: 'K-01',
    name: 'Penerimaan Peserta Didik Baru (PPDB / SPMB)',
    shortName: 'PPDB / SPMB',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 2,
    code: 'K-02',
    name: 'Pengembangan Perpustakaan dan/atau Layanan Pojok Baca',
    shortName: 'Perpustakaan & Buku',
    defaultKategori: 'Buku Teks/Nonteks',
  },
  {
    id: 3,
    code: 'K-03',
    name: 'Pelaksanaan Kegiatan Pembelajaran dan Bermain',
    shortName: 'Pembelajaran & Ekskul',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 4,
    code: 'K-04',
    name: 'Pelaksanaan Kegiatan Evaluasi/Asesmen Pembelajaran',
    shortName: 'Asesmen & Evaluasi',
    defaultKategori: 'Pemeliharaan Sarpras & Asesmen',
  },
  {
    id: 5,
    code: 'K-05',
    name: 'Pelaksanaan Administrasi Kegiatan Satuan Pendidikan',
    shortName: 'Administrasi Sekolah',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 6,
    code: 'K-06',
    name: 'Pengembangan Profesi Pendidik dan Tenaga Kependidikan',
    shortName: 'Pengembangan PTK',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 7,
    code: 'K-07',
    name: 'Pembiayaan Langganan Daya dan Jasa',
    shortName: 'Daya & Jasa',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 8,
    code: 'K-08',
    name: 'Pemeliharaan Sarana dan Prasarana',
    shortName: 'Pemeliharaan Sarpras',
    defaultKategori: 'Pemeliharaan Sarpras & Asesmen',
  },
  {
    id: 9,
    code: 'K-09',
    name: 'Penyediaan Alat Multimedia Pembelajaran',
    shortName: 'Alat Multimedia',
    defaultKategori: 'Pemeliharaan Sarpras & Asesmen',
  },
  {
    id: 10,
    code: 'K-10',
    name: 'Penyelenggaraan Kegiatan Peningkatan Kompetensi Keahlian',
    shortName: 'Kompetensi Keahlian',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 11,
    code: 'K-11',
    name: 'Penyelenggaraan Kegiatan Mendukung Keterserapan Lulusan',
    shortName: 'Pendampingan Lulusan',
    defaultKategori: 'Operasional & Pembelajaran',
  },
  {
    id: 12,
    code: 'K-12',
    name: 'Pembayaran Honorarium',
    shortName: 'Honorarium Non-ASN',
    defaultKategori: 'Honorarium Non-ASN',
  },
];

export const INDIKATOR_PBD_LIST: IndikatorPBD[] = [
  'Literasi',
  'Numerasi',
  'Karakter',
  'Iklim Keamanan',
  'Iklim Kebinekaan',
  'Kualitas Pembelajaran',
];

export const KATEGORI_BELANJA_LIST: KategoriBelanja[] = [
  'Honorarium Non-ASN',
  'Buku Teks/Nonteks',
  'Pemeliharaan Sarpras & Asesmen',
  'Operasional & Pembelajaran',
];

// Permendikdasmen Nomor 8 Tahun 2026 (Petunjuk Teknis Pengelolaan Dana BOSP)
export const SWASTA_HONORARIUM_MAX_PERCENT = 40;
export const NEGERI_HONORARIUM_MAX_PERCENT = 20;
export const BUKU_MIN_PERCENT = 10;
export const PEMELIHARAAN_MAX_PERCENT = 20;
export const TAHAP1_DISBURSEMENT_MAX_PERCENT = 50;
export const TAHAP1_MIN_REALIZATION_PERCENT = 50;
export const KAPITALISASI_PERALATAN_MIN_RP = 1000000;

export const PROHIBITED_JUKNIS_KEYWORDS: Array<{
  keyword: string;
  reason: string;
}> = [
  {
    keyword: 'study tour',
    reason: 'Kegiatan wisata/study tour di luar pembelajaran intrakurikuler dilarang dibiayai Dana BOSP.',
  },
  {
    keyword: 'piknik',
    reason: 'Belanja rekreasi atau piknik tidak termasuk komponen penggunaan Dana BOSP.',
  },
  {
    keyword: 'rekreasi',
    reason: 'Kegiatan rekreasi tidak diperkenankan menggunakan Dana BOSP.',
  },
  {
    keyword: 'seragam pribadi',
    reason: 'Pembelian seragam pribadi siswa/guru (selain atribut khusus inventaris) dilarang dalam Juknis BOSP.',
  },
  {
    keyword: 'pembangunan gedung',
    reason: 'Pembangunan gedung baru atau rehabilitasi berat tidak boleh menggunakan BOSP Reguler.',
  },
  {
    keyword: 'renovasi berat',
    reason: 'Renovasi berat (rusak sedang/berat) dilarang dalam BOSP Reguler (hanya pemeliharaan ringan).',
  },
  {
    keyword: 'thr',
    reason: 'Pembayaran THR/tunjangan hari raya atau bonus di luar ketentuan honorarium Juknis BOSP dilarang.',
  },
  {
    keyword: 'bingkisan lebaran',
    reason: 'Pemberian bingkisan/parsel pribadi dilarang oleh Juknis BOSP.',
  },
  {
    keyword: 'iuran organisasi',
    reason: 'Iuran organisasi profesi/kemasyarakatan tidak dapat dibebankan pada Dana BOSP.',
  },
];
