import {
  BOSP_COMPONENTS,
  KAPITALISASI_PERALATAN_MIN_RP,
  SNP_STANDARDS,
} from '../constants/bosp';
import { AppState, IndikatorPBD, RkasItem } from '../types';
import {
  computeRkasSummary,
  getItemTotal,
  isBottlePressItem,
  isStudentBookPrintingItem,
} from './calculations';

export interface ArkasMonthMeta {
  index: number; // 1..12
  name: string;
  short: string;
  tahap: 1 | 2;
}

export const ARKAS_MONTHS: ArkasMonthMeta[] = [
  { index: 1, name: 'Januari', short: 'Jan', tahap: 1 },
  { index: 2, name: 'Februari', short: 'Feb', tahap: 1 },
  { index: 3, name: 'Maret', short: 'Mar', tahap: 1 },
  { index: 4, name: 'April', short: 'Apr', tahap: 1 },
  { index: 5, name: 'Mei', short: 'Mei', tahap: 1 },
  { index: 6, name: 'Juni', short: 'Jun', tahap: 1 },
  { index: 7, name: 'Juli', short: 'Jul', tahap: 2 },
  { index: 8, name: 'Agustus', short: 'Agu', tahap: 2 },
  { index: 9, name: 'September', short: 'Sep', tahap: 2 },
  { index: 10, name: 'Oktober', short: 'Okt', tahap: 2 },
  { index: 11, name: 'November', short: 'Nov', tahap: 2 },
  { index: 12, name: 'Desember', short: 'Des', tahap: 2 },
];

export interface ArkasMappingInfo {
  programKegiatan: string;
  kegiatan: string;
  rekeningBelanja: string;
}

export interface ArkasMonthlyRow {
  itemId: string;
  monthIndex: number;
  monthName: string;
  tahap: 1 | 2;
  programKegiatan: string;
  kegiatan: string;
  rekeningBelanja: string;
  uraian: string;
  jumlah: number;
  satuan: string;
  hargaSatuan: number;
  total: number;
  indikatorPBD: IndikatorPBD;
  snpCode: string;
  komponenBOSPId: number;
}

export interface ArkasItemMatrixRow {
  item: RkasItem;
  mapping: ArkasMappingInfo;
  monthlyQuantities: number[]; // length 12, index 0 = Jan
  monthlyAmounts: number[]; // length 12, index 0 = Jan
  tahap1Total: number;
  tahap2Total: number;
  grandTotal: number;
}

export interface ArkasWorksheetSummary {
  rows: ArkasMonthlyRow[];
  byMonth: Record<number, ArkasMonthlyRow[]>;
  monthTotals: number[]; // length 12
  cumulativeTotals: number[]; // length 12
  itemMatrix: ArkasItemMatrixRow[];
  totalPagu: number;
  totalDanaTersedia: number;
  totalSudahDianggarkan: number;
  totalBelumDianggarkan: number;
  tahap1Total: number;
  tahap2Total: number;
  tahap1Cap: number;
  isTahap1Compliant: boolean;
}

const SNP_ARKAS_PROGRAM_MAP: Record<string, string> = {
  'SNP-1': '01. Pengembangan Standar Kompetensi Lulusan',
  'SNP-2': '02. Pengembangan Standar Isi',
  'SNP-3': '03. Pengembangan Standar Proses',
  'SNP-4': '04. Pengembangan pendidik dan tenaga kependidikan',
  'SNP-5': '05. Pengembangan sarana dan prasarana sekolah',
  'SNP-6': '06. Pengembangan standar pengelolaan',
  'SNP-7': '07. Pengembangan standar pembiayaan',
  'SNP-8': '08. Pengembangan dan implementasi sistem penilaian',
};

const MONTH_TOKEN_MAP: Record<string, number> = {
  januari: 1,
  jan: 1,
  februari: 2,
  feb: 2,
  maret: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  jun: 6,
  juli: 7,
  jul: 7,
  agustus: 8,
  agu: 8,
  ags: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  oktober: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nov: 11,
  desember: 12,
  des: 12,
  dec: 12,
};

export function getArkasMapping(item: RkasItem): ArkasMappingInfo {
  const snpFallback =
    SNP_STANDARDS.find((s) => s.code === item.snpCode)?.name ??
    'Pengembangan Standar Proses';
  const programKegiatan =
    SNP_ARKAS_PROGRAM_MAP[item.snpCode] ?? `${item.snpCode}. ${snpFallback}`;

  const text = `${item.program} ${item.uraian}`.toLowerCase();
  const comp = BOSP_COMPONENTS.find((c) => c.id === item.komponenBOSPId);

  let kegiatan = item.kodeKegiatan?.trim() || `${comp?.code ?? 'K-03'} · ${item.program}`;
  let rekeningBelanja =
    item.kodeRekening?.trim() || '5.1.02.01.01.0012 Belanja Bahan-Bahan Lainnya';

  if (item.kodeKegiatan?.trim() && item.kodeRekening?.trim()) {
    return { programKegiatan, kegiatan, rekeningBelanja };
  }

  switch (item.komponenBOSPId) {
    case 1:
      kegiatan = '03.01.01. Pelaksanaan Pendaftaran Peserta Didik Baru (SPMB/PPDB)';
      rekeningBelanja =
        '5.1.02.01.01.0026 Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Cetak';
      break;
    case 2:
      if (isStudentBookPrintingItem(item) || text.includes('minat baca')) {
        kegiatan =
          '02.02.02. Penguatan Minat Baca, Workshop Menulis & Cetak Buku Karya Murid';
        rekeningBelanja =
          '5.1.02.01.01.0026 Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Cetak (Cetak Buku Karya Murid)';
      } else {
        kegiatan = '02.02.01. Pengembangan Perpustakaan & Penyediaan Buku Teks/Nonteks';
        rekeningBelanja =
          '5.2.05.01.01.0001 Belanja Modal Buku Umum / Koleksi Perpustakaan';
      }
      break;
    case 3:
      if (isStudentBookPrintingItem(item)) {
        kegiatan =
          '03.03.16. Program Literasi, Workshop Menulis & Cetak Buku Hasil Karya Murid';
        rekeningBelanja =
          '5.1.02.01.01.0026 Belanja Alat/Bahan untuk Kegiatan Kantor-Bahan Cetak (Cetak Buku Karya Murid)';
      } else if (text.includes('gitar') || text.includes('musik') || text.includes('seni')) {
        kegiatan = '03.03.11. Penyediaan Alat Praktik Pembelajaran & Ekskul Seni Musik';
        rekeningBelanja =
          item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
            ? '5.2.02.05.02.0001 Belanja Modal Alat Musik / Kesenian'
            : '5.1.02.01.01.0012 Belanja Alat/Bahan Praktik Seni Musik (< Rp 1 Juta)';
      } else if (text.includes('matras') || text.includes('beladiri') || text.includes('silat')) {
        kegiatan = '03.03.13. Penyediaan Peralatan Ekstrakurikuler Beladiri & PJOK';
        rekeningBelanja =
          item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
            ? '5.2.02.05.02.0001 Belanja Modal Alat Olahraga / Ekstrakurikuler'
            : '5.1.02.01.01.0012 Belanja Alat Praktik Ekskul Beladiri (< Rp 1 Juta)';
      } else if (
        text.includes('net ') ||
        text.includes('voli') ||
        text.includes('bulu tangkis') ||
        text.includes('bola') ||
        text.includes('olahraga') ||
        text.includes('pjok')
      ) {
        kegiatan = '03.03.12. Penyediaan Sarana & Alat Praktik Olahraga / PJOK';
        rekeningBelanja =
          item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
            ? '5.2.02.05.02.0001 Belanja Modal Alat Olahraga Sekolah'
            : '5.1.02.01.01.0012 Belanja Alat/Bahan Praktik Olahraga (< Rp 1 Juta)';
      } else if (text.includes('pramuka') || text.includes('ekstrakurikuler')) {
        kegiatan = '03.03.07. Pelaksanaan Ekstrakurikuler Kepramukaan';
        rekeningBelanja =
          '5.1.02.02.01.0003 Belanja Jasa Tenaga Pendidikan / Pembina Ekstrakurikuler';
      } else if (text.includes('lms') || text.includes('platform') || text.includes('digital')) {
        kegiatan = '03.03.14. Pembelajaran Berbasis Teknologi Digital (LMS & Koding/AI)';
        rekeningBelanja =
          '5.1.02.02.01.0063 Belanja Kawat/Faksimili/Internet/Platform Digital';
      } else if (text.includes('ldkm') || text.includes('perkemahan')) {
        kegiatan = '01.03.02. Penguatan Pendidikan Karakter & 7 KAIH (LDKM)';
        rekeningBelanja =
          '5.1.02.01.01.0052 Belanja Makanan, Minuman & Perlengkapan Kegiatan';
      } else if (text.includes('tppk') || text.includes('kekerasan') || text.includes('roots')) {
        kegiatan = '03.03.18. Pencegahan Kekerasan (TPPK/Roots) & Penguatan Kebinekaan';
        rekeningBelanja =
          '5.1.02.01.01.0012 Belanja Bahan-Bahan & Jasa Narasumber Kegiatan';
      } else if (text.includes('bencana')) {
        kegiatan = '03.03.22. Pelatihan & Simulasi Kesiapsiagaan Tanggap Bencana';
        rekeningBelanja =
          '5.1.02.02.01.0003 Honorarium Narasumber / Praktisi & Bahan Simulasi';
      } else if (text.includes('proyek') || text.includes('botol') || text.includes('lingkungan') || isBottlePressItem(item)) {
        kegiatan = '03.03.25. Pembelajaran Berbasis Proyek Lingkungan';
        rekeningBelanja =
          (isBottlePressItem(item) || text.includes('mesin')) &&
          item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
            ? '5.2.02.05.01.0005 Belanja Modal Alat Pengolahan Sampah / Mesin Proyek Lingkungan'
            : '5.1.02.01.01.0012 Belanja Bahan-Bahan / Peralatan Praktik Proyek (< Rp 1 Juta)';
      } else {
        kegiatan = `03.03.01. ${item.program}`;
      }
      break;
    case 4:
      kegiatan = '08.04.01. Pelaksanaan Asesmen Diagnostik, Sumatif, AKM & TKA';
      rekeningBelanja =
        '5.1.02.01.01.0026 Belanja Alat/Bahan untuk Kegiatan Kantor-Penggandaan & Instrumen Evaluasi';
      break;
    case 5:
      if (text.includes('komputer') || text.includes('all-in-one') || text.includes('pc aio')) {
        kegiatan = '05.09.01. Pengadaan PC All-in-One Lab Komputer & Asesmen AKM/TKA';
        rekeningBelanja =
          '5.2.02.10.01.0002 Belanja Modal Personal Computer (PC All-in-One)';
      } else if (text.includes('scanner') || text.includes('ds-1730') || text.includes('adf')) {
        kegiatan = '05.09.04. Penyediaan Mesin Scanner Ijazah & Dokumen (ADF)';
        rekeningBelanja =
          '5.2.02.10.02.0003 Belanja Modal Peralatan Personal Computer (Scanner Dokumen/Ijazah)';
      } else if (text.includes('atk') || text.includes('perkantoran') || text.includes('ijazah')) {
        kegiatan = '07.05.03. Operasional Administrasi Rutin & Pengelolaan Ijazah/TKA';
        rekeningBelanja =
          '5.1.02.01.01.0024 Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor';
      } else if (text.includes('parenting') || text.includes('kemitraan')) {
        kegiatan = '06.05.02. Penyelenggaraan Kemitraan Orang Tua & Parenting 7 KAIH';
        rekeningBelanja =
          '5.1.02.01.01.0052 Belanja Makanan dan Minuman Pertemuan Kemitraan';
      } else {
        kegiatan = '06.05.01. Penyusunan KSP, RKT, RKAS & Penguatan Tata Kelola';
        rekeningBelanja =
          '5.1.02.01.01.0052 Belanja Makanan, Minuman & Bahan Lokakarya Tata Kelola';
      }
      break;
    case 6:
      if (text.includes('kombel') || text.includes('mgmp') || text.includes('mkks')) {
        kegiatan = '04.06.03. Partisipasi Komunitas Belajar (Kombel) & MGMP/MKKS';
        rekeningBelanja =
          '5.1.02.01.01.0052 Belanja Makanan dan Minuman / Operasional Kombel PTK';
      } else if (text.includes('inklusi') || text.includes('pdbk')) {
        kegiatan = '04.06.04. Pengembangan Kompetensi Guru Layanan Inklusi & PDBK';
        rekeningBelanja =
          '5.1.02.02.01.0003 Honorarium Narasumber / Pelatihan Layanan PDBK';
      } else if (text.includes('numerasi')) {
        kegiatan = '04.06.02. Workshop Asesmen Holistik & Penalaran Numerasi L3';
        rekeningBelanja =
          '5.1.02.02.01.0003 Honorarium Narasumber / Pelatihan Asesmen Guru';
      } else {
        kegiatan = '04.06.01. IHT Manajemen Kelas, Deep Learning, Koding & AI (AMICA)';
        rekeningBelanja =
          '5.1.02.02.01.0003 Honorarium Narasumber / IHT Peningkatan Kompetensi Guru';
      }
      break;
    case 7:
      kegiatan = '07.07.01. Pembayaran Langganan Daya dan Jasa (Listrik, Air & Internet)';
      rekeningBelanja =
        '5.1.02.02.01.0061 Belanja Tagihan Listrik, Air & Langganan Internet';
      break;
    case 8:
      if (text.includes('meubelair') || text.includes('meja') || text.includes('kursi')) {
        kegiatan = '05.08.02. Perbaikan Meubelair & Penggantian Meja/Kursi Rusak';
        rekeningBelanja =
          '5.1.02.03.02.0117 Belanja Pemeliharaan Alat Rumah Tangga-Meubelair';
      } else if (
        (isBottlePressItem(item) || text.includes('mesin')) &&
        item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
      ) {
        kegiatan = '05.08.03. Penyediaan Peralatan Pengolahan Sampah Sekolah (Modal)';
        rekeningBelanja =
          '5.2.02.05.01.0005 Belanja Modal Peralatan dan Mesin Pengolahan Sampah';
      } else if (
        isBottlePressItem(item) ||
        text.includes('botol') ||
        text.includes('sampah') ||
        text.includes('uks') ||
        text.includes('kebersihan')
      ) {
        kegiatan = '05.08.03. Penyediaan Sarana Kebersihan, Bak Sampah Terpilah, Alat Proyek & UKS';
        rekeningBelanja =
          '5.1.02.01.01.0030 Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Kebersihan & UKS (< Rp 1 Juta)';
      } else if (text.includes('apar') || text.includes('keselamatan') || text.includes('aksesibilitas')) {
        kegiatan = '05.08.04. Peralatan Keselamatan Bencana & Aksesibilitas PDBK';
        rekeningBelanja =
          '5.1.02.01.01.0036 Belanja Bahan/Alat Keselamatan Kerja & Fasilitas Inklusi';
      } else {
        kegiatan = '05.08.01. Pemeliharaan Ringan Ruang Kelas, Sanitasi & Servis AC';
        rekeningBelanja =
          '5.1.02.03.03.0001 Belanja Pemeliharaan Bangunan Gedung Tempat Pendidikan';
      }
      break;
    case 9:
      if (text.includes('scanner') || text.includes('adf') || text.includes('ds-1730')) {
        kegiatan = '05.09.04. Penyediaan Mesin Scanner Ijazah & Dokumen (ADF)';
        rekeningBelanja =
          '5.2.02.10.02.0003 Belanja Modal Peralatan Personal Computer (Scanner Dokumen/Ijazah)';
      } else if (text.includes('printer')) {
        kegiatan = '05.09.03. Penyediaan Perangkat Printer Operasional Sekolah';
        rekeningBelanja =
          '5.2.02.10.02.0003 Belanja Modal Peralatan Personal Computer (Printer)';
      } else if (text.includes('laptop')) {
        kegiatan = '05.09.02. Penyediaan Laptop Produksi Media Digital & Proctor Asesmen';
        rekeningBelanja =
          '5.2.02.10.01.0002 Belanja Modal Personal Computer (Laptop Pembelajaran)';
      } else if (text.includes('sound') || text.includes('speaker') || text.includes('micro')) {
        kegiatan = '05.09.05. Penyediaan Sound System Portable & Audio Pembelajaran';
        rekeningBelanja =
          item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
            ? '5.2.02.06.01.0002 Belanja Modal Alat Studio, Audio & Sound System'
            : '5.1.02.01.01.0012 Belanja Alat Audio Pendukung (< Rp 1 Juta)';
      } else {
        kegiatan = '05.09.01. Pengadaan PC All-in-One Lab Komputer & Asesmen AKM/TKA';
        rekeningBelanja =
          '5.2.02.10.01.0002 Belanja Modal Personal Computer (PC All-in-One)';
      }
      break;
    case 12:
      kegiatan = '07.12.01. Pembayaran Honorarium Bulanan GTY/PTY Non-ASN';
      rekeningBelanja =
        '5.1.02.02.01.0013 Belanja Jasa Tenaga Pendidikan / Tenaga Kependidikan Non-ASN';
      break;
    default:
      kegiatan = `${comp?.code ?? 'K-00'}. ${item.program}`;
      break;
  }

  return { programKegiatan, kegiatan, rekeningBelanja };
}

function parseMonthToken(token: string): number | null {
  const clean = token.trim().toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return null;
  if (MONTH_TOKEN_MAP[clean]) return MONTH_TOKEN_MAP[clean];
  const prefix = clean.slice(0, 3);
  return MONTH_TOKEN_MAP[prefix] ?? null;
}

export function parseScheduledMonths(item: RkasItem): number[] {
  const catatan = item.catatan ?? '';
  const match = catatan.match(/jadwal\s*:\s*([^.;\n]+)/i);
  const parsed: number[] = [];

  if (match) {
    const rawSegment = match[1]
      .replace(/[–—]/g, '-')
      .replace(/\bs\.?d\.?\b/gi, '-')
      .replace(/\bs\/d\b/gi, '-')
      .trim();

    const parts = rawSegment.split(/[,&]|\bdan\b/i);
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (trimmed.includes('-')) {
        const [leftRaw, rightRaw] = trimmed.split('-');
        const start = parseMonthToken(leftRaw);
        const end = parseMonthToken(rightRaw);
        if (start && end) {
          if (start <= end) {
            for (let m = start; m <= end; m++) {
              if (!parsed.includes(m)) parsed.push(m);
            }
          } else {
            for (let m = start; m <= 12; m++) {
              if (!parsed.includes(m)) parsed.push(m);
            }
            for (let m = 1; m <= end; m++) {
              if (!parsed.includes(m)) parsed.push(m);
            }
          }
          continue;
        }
      }
      const single = parseMonthToken(trimmed);
      if (single && !parsed.includes(single)) {
        parsed.push(single);
      }
    }
  }

  if (parsed.length > 0) {
    parsed.sort((a, b) => a - b);
    // School calendar refinement:
    // - 10-month recurring activities (e.g. Jan-Nov Pramuka 2x10, or Jan-Des 10 bln Pemeliharaan)
    //   exclude June (semester break) and December (if volume === 10).
    if (
      item.volume === 20 &&
      parsed.length === 11 &&
      parsed[0] === 1 &&
      parsed[parsed.length - 1] === 11
    ) {
      return parsed.filter((m) => m !== 6);
    }
    if (item.volume === 10 && parsed.length === 12) {
      return parsed.filter((m) => m !== 6 && m !== 12);
    }
    return parsed;
  }

  // Fallback when no Jadwal tag exists in custom items
  if (item.volume === 12) {
    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }
  if (item.volume >= 2 && item.volume <= 4) {
    return [3, 9];
  }
  const lowerHint = `${item.program} ${item.uraian}`.toLowerCase();
  if (
    item.volume >= 2 &&
    (item.komponenBOSPId === 9 ||
      lowerHint.includes('komputer') ||
      lowerHint.includes('all-in-one') ||
      lowerHint.includes('laptop') ||
      lowerHint.includes('sound') ||
      lowerHint.includes('sampah') ||
      lowerHint.includes('asesmen'))
  ) {
    return [3, 7];
  }
  return item.komponenBOSPId === 1 || item.komponenBOSPId === 2 ? [4] : [8];
}

function clampMonth(raw: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

export function buildArkasMonthlyWorksheet(state: AppState): ArkasWorksheetSummary {
  const summary = computeRkasSummary(state);
  const totalPagu = summary.totalPaguReguler;
  const totalDanaTersedia = summary.totalDanaTersedia;
  const tahap1Cap = Math.floor(totalDanaTersedia / 2);

  // Build initial integer monthly quantities per item
  const allocations = state.rkasItems.map((item) => {
    const candidateMonths = parseScheduledMonths(item);
    const vol = Number.isFinite(item.volume) ? Math.max(0, Math.round(item.volume)) : 0;
    const harga = Number.isFinite(item.hargaSatuan)
      ? Math.max(0, Math.round(item.hargaSatuan))
      : 0;
    const qtyByMonth = Array<number>(12).fill(0);
    let locked = false;

    if (vol === 0) {
      return { item, candidateMonths, qtyByMonth, harga, locked };
    }

    const sched = item.arkasSchedule;
    if (sched?.lockMonthly) {
      locked = true;
    }
    if (sched && sched.mode !== 'auto') {
      locked = true;
      const m1 = clampMonth(sched.tahap1Month, 1, 6, 3);
      const m2 = clampMonth(sched.tahap2Month, 7, 12, 7);

      if (sched.mode === 'tahap1') {
        qtyByMonth[m1 - 1] = vol;
        return { item, candidateMonths: [m1], qtyByMonth, harga, locked };
      }
      if (sched.mode === 'tahap2') {
        qtyByMonth[m2 - 1] = vol;
        return { item, candidateMonths: [m2], qtyByMonth, harga, locked };
      }
      if (sched.mode === 'split') {
        const q1 = Math.min(
          vol,
          Math.max(0, Math.round(sched.tahap1Qty ?? Math.floor(vol / 2)))
        );
        const q2 = vol - q1;
        qtyByMonth[m1 - 1] = q1;
        qtyByMonth[m2 - 1] = q2;
        return { item, candidateMonths: [m1, m2], qtyByMonth, harga, locked };
      }
    }

    if (candidateMonths.length === 0) {
      return { item, candidateMonths, qtyByMonth, harga, locked };
    }

    if (vol === 1) {
      qtyByMonth[candidateMonths[0] - 1] = 1;
    } else if (vol < candidateMonths.length) {
      // Pick spread subset of candidate months
      const step = candidateMonths.length / vol;
      for (let k = 0; k < vol; k++) {
        const idx = Math.min(
          candidateMonths.length - 1,
          Math.floor(k * step)
        );
        qtyByMonth[candidateMonths[idx] - 1] += 1;
      }
    } else {
      const base = Math.floor(vol / candidateMonths.length);
      let remainder = vol % candidateMonths.length;
      for (const m of candidateMonths) {
        qtyByMonth[m - 1] = base;
      }
      // Assign remainder prioritizing Tahap 2 months first so Tahap 1 stays within 50% cap
      const tahap2First = [
        ...candidateMonths.filter((m) => m >= 7),
        ...candidateMonths.filter((m) => m <= 6),
      ];
      let ptr = 0;
      while (remainder > 0 && tahap2First.length > 0) {
        const m = tahap2First[ptr % tahap2First.length];
        qtyByMonth[m - 1] += 1;
        remainder -= 1;
        ptr += 1;
      }
    }

    return { item, candidateMonths, qtyByMonth, harga, locked };
  });

  // Rebalance multi-stage automatic items if Tahap 1 (Jan-Jun) exceeds 50% Tahap 1 cap
  const calcTahap1Total = () =>
    allocations.reduce((sum, entry) => {
      let itemT1 = 0;
      for (let mIdx = 0; mIdx < 6; mIdx++) {
        itemT1 += entry.qtyByMonth[mIdx] * entry.harga;
      }
      return sum + itemT1;
    }, 0);

  let guard = 0;
  while (tahap1Cap > 0 && calcTahap1Total() > tahap1Cap && guard < 200) {
    guard += 1;
    // Find best splittable unlocked candidate (has active qty in Jan-Jun AND candidate month in Jul-Des)
    let shifted = false;
    // Sort candidates by highest hargaSatuan so minimal moves balance cash flow cleanly
    const sorted = [...allocations]
      .filter((entry) => !entry.locked)
      .sort((a, b) => b.harga - a.harga);
    for (const entry of sorted) {
      if (entry.harga <= 0) continue;
      const t2Candidates = entry.candidateMonths.filter((m) => m >= 7);
      if (t2Candidates.length === 0) continue;

      const t1MonthWithQty = entry.candidateMonths
        .filter((m) => m <= 6 && entry.qtyByMonth[m - 1] > 0)
        .sort((a, b) => b - a)[0];

      if (!t1MonthWithQty) continue;

      // Pick Tahap 2 month with smallest current qty
      const targetT2 = [...t2Candidates].sort(
        (a, b) => entry.qtyByMonth[a - 1] - entry.qtyByMonth[b - 1]
      )[0];

      entry.qtyByMonth[t1MonthWithQty - 1] -= 1;
      entry.qtyByMonth[targetT2 - 1] += 1;
      shifted = true;
      break;
    }
    if (!shifted) break;
  }

  const byMonth: Record<number, ArkasMonthlyRow[]> = {};
  for (let m = 1; m <= 12; m++) {
    byMonth[m] = [];
  }
  const rows: ArkasMonthlyRow[] = [];
  const monthTotals = Array<number>(12).fill(0);
  const itemMatrix: ArkasItemMatrixRow[] = [];

  for (const entry of allocations) {
    const mapping = getArkasMapping(entry.item);
    const monthlyAmounts = Array<number>(12).fill(0);
    let itemT1 = 0;
    let itemT2 = 0;

    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const qty = entry.qtyByMonth[mIdx];
      const amount = qty * entry.harga;
      monthlyAmounts[mIdx] = amount;
      if (mIdx < 6) {
        itemT1 += amount;
      } else {
        itemT2 += amount;
      }

      if (qty > 0) {
        const monthMeta = ARKAS_MONTHS[mIdx];
        monthTotals[mIdx] += amount;
        const row: ArkasMonthlyRow = {
          itemId: entry.item.id,
          monthIndex: monthMeta.index,
          monthName: monthMeta.name,
          tahap: monthMeta.tahap,
          programKegiatan: mapping.programKegiatan,
          kegiatan: mapping.kegiatan,
          rekeningBelanja: mapping.rekeningBelanja,
          uraian: entry.item.uraian,
          jumlah: qty,
          satuan: entry.item.satuan,
          hargaSatuan: entry.harga,
          total: amount,
          indikatorPBD: entry.item.indikatorPBD,
          snpCode: entry.item.snpCode,
          komponenBOSPId: entry.item.komponenBOSPId,
        };
        byMonth[monthMeta.index].push(row);
        rows.push(row);
      }
    }

    itemMatrix.push({
      item: entry.item,
      mapping,
      monthlyQuantities: entry.qtyByMonth,
      monthlyAmounts,
      tahap1Total: itemT1,
      tahap2Total: itemT2,
      grandTotal: getItemTotal(entry.item),
    });
  }

  const cumulativeTotals: number[] = [];
  let running = 0;
  for (let i = 0; i < 12; i++) {
    running += monthTotals[i];
    cumulativeTotals.push(running);
  }

  const tahap1Total = monthTotals.slice(0, 6).reduce((a, b) => a + b, 0);
  const tahap2Total = monthTotals.slice(6, 12).reduce((a, b) => a + b, 0);
  const totalSudahDianggarkan = tahap1Total + tahap2Total;
  const totalBelumDianggarkan = totalDanaTersedia - totalSudahDianggarkan;

  return {
    rows,
    byMonth,
    monthTotals,
    cumulativeTotals,
    itemMatrix,
    totalPagu,
    totalDanaTersedia,
    totalSudahDianggarkan,
    totalBelumDianggarkan,
    tahap1Total,
    tahap2Total,
    tahap1Cap,
    isTahap1Compliant: tahap1Total <= tahap1Cap,
  };
}

export interface ItemStageScheduleSummary {
  total: number;
  tahap1: number;
  tahap2: number;
  t1Qty: number;
  t2Qty: number;
  t1Months: number[];
  t2Months: number[];
  t1MonthsLabel: string;
  t2MonthsLabel: string;
  t1Detail: string;
  t2Detail: string;
  shortScheduleLabel: string;
}

export function formatMonthListShort(months: number[]): string {
  const unique = Array.from(new Set(months))
    .filter((m) => m >= 1 && m <= 12)
    .sort((a, b) => a - b);
  if (unique.length === 0) return '-';

  const ranges: string[] = [];
  let start = unique[0];
  let end = unique[0];

  const shortOf = (m: number) => ARKAS_MONTHS[m - 1]?.short ?? String(m);

  for (let i = 1; i < unique.length; i++) {
    const curr = unique[i];
    if (curr === end + 1) {
      end = curr;
    } else {
      ranges.push(
        start === end
          ? shortOf(start)
          : end - start === 1
            ? `${shortOf(start)} & ${shortOf(end)}`
            : `${shortOf(start)}–${shortOf(end)}`
      );
      start = curr;
      end = curr;
    }
  }
  ranges.push(
    start === end
      ? shortOf(start)
      : end - start === 1
        ? `${shortOf(start)} & ${shortOf(end)}`
        : `${shortOf(start)}–${shortOf(end)}`
  );

  if (ranges.length === 2 && !ranges[0].includes('&') && !ranges[1].includes('&')) {
    return `${ranges[0]} & ${ranges[1]}`;
  }
  return ranges.join(', ');
}

export function getItemStageScheduleSummary(
  row: ArkasItemMatrixRow
): ItemStageScheduleSummary {
  const t1Months: number[] = [];
  const t2Months: number[] = [];
  let t1Qty = 0;
  let t2Qty = 0;

  for (let i = 0; i < 12; i++) {
    const q = row.monthlyQuantities[i] ?? 0;
    if (q <= 0) continue;
    if (i < 6) {
      t1Months.push(i + 1);
      t1Qty += q;
    } else {
      t2Months.push(i + 1);
      t2Qty += q;
    }
  }

  const t1MonthsLabel = t1Months.length > 0 ? formatMonthListShort(t1Months) : '';
  const t2MonthsLabel = t2Months.length > 0 ? formatMonthListShort(t2Months) : '';
  const unit = row.item.satuan || 'Unit';
  const t1Detail =
    t1Qty > 0 ? `${t1Qty} ${unit} · ${t1MonthsLabel}` : '—';
  const t2Detail =
    t2Qty > 0 ? `${t2Qty} ${unit} · ${t2MonthsLabel}` : '—';

  const allMonths = [...t1Months, ...t2Months];
  const shortScheduleLabel =
    allMonths.length > 0 ? formatMonthListShort(allMonths) : 'Belum dijadwal';

  return {
    total: row.grandTotal,
    tahap1: row.tahap1Total,
    tahap2: row.tahap2Total,
    t1Qty,
    t2Qty,
    t1Months,
    t2Months,
    t1MonthsLabel,
    t2MonthsLabel,
    t1Detail,
    t2Detail,
    shortScheduleLabel,
  };
}

export function getArkasStageSplitMap(
  ws: ArkasWorksheetSummary
): Map<string, ItemStageScheduleSummary> {
  const map = new Map<string, ItemStageScheduleSummary>();
  for (const row of ws.itemMatrix) {
    map.set(row.item.id, getItemStageScheduleSummary(row));
  }
  return map;
}

export function syncItemCatatanSchedule(
  item: RkasItem,
  nextSchedule: RkasItem['arkasSchedule'],
  autoMonthsLabel?: string
): string {
  const raw = (item.catatan ?? '').trim();
  const stripped = raw.replace(/^jadwal\s*:\s*[^.\n]+\.?\s*/i, '').trim();

  let newTag = '';
  const shortOf = (m: number) =>
    ARKAS_MONTHS[Math.min(11, Math.max(0, Math.round(m) - 1))]?.short ?? String(m);

  if (nextSchedule && nextSchedule.mode === 'tahap1') {
    const m1 = clampMonth(nextSchedule.tahap1Month, 1, 6, 3);
    newTag = `Jadwal: ${shortOf(m1)} (Tahap 1).`;
  } else if (nextSchedule && nextSchedule.mode === 'tahap2') {
    const m2 = clampMonth(nextSchedule.tahap2Month, 7, 12, 7);
    newTag = `Jadwal: ${shortOf(m2)} (Tahap 2).`;
  } else if (nextSchedule && nextSchedule.mode === 'split') {
    const m1 = clampMonth(nextSchedule.tahap1Month, 1, 6, 3);
    const m2 = clampMonth(nextSchedule.tahap2Month, 7, 12, 7);
    const vol = Math.max(0, Math.round(item.volume));
    const q1 = Math.min(vol, Math.max(0, Math.round(nextSchedule.tahap1Qty ?? Math.floor(vol / 2))));
    const q2 = vol - q1;
    const unit = item.satuan || 'Unit';
    if (q1 === 0) {
      newTag = `Jadwal: ${shortOf(m2)} (Tahap 2: ${q2} ${unit}).`;
    } else if (q2 === 0) {
      newTag = `Jadwal: ${shortOf(m1)} (Tahap 1: ${q1} ${unit}).`;
    } else {
      newTag = `Jadwal: ${shortOf(m1)} & ${shortOf(m2)} (T1: ${q1} ${unit}, T2: ${q2} ${unit}).`;
    }
  } else if (autoMonthsLabel && autoMonthsLabel !== '-') {
    newTag = `Jadwal: ${autoMonthsLabel}.`;
  } else if (raw.match(/^jadwal\s*:/i)) {
    return raw;
  }

  if (!newTag) return stripped;
  return stripped ? `${newTag} ${stripped}` : newTag;
}

