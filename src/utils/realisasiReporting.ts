import { BOSP_COMPONENTS, KAPITALISASI_PERALATAN_MIN_RP } from '../constants/bosp';
import {
  AppState,
  RealisasiEntry,
  RealisasiReportState,
  RealisasiTaxStatus,
  RkasItem,
} from '../types';
import { ARKAS_MONTHS, buildArkasMonthlyWorksheet } from './arkasWorksheet';
import {
  computeRkasSummary,
  getItemTotal,
  isBottlePressItem,
  isStudentBookPrintingItem,
} from './calculations';

export type PreparationPhase =
  | 'bku-bank-pajak'
  | 'bukti-spj-siplah'
  | 'aset-kib-modal'
  | 'sptjm-batas-waktu';

export interface PreparationChecklistItem {
  id: string;
  phase: PreparationPhase;
  phaseLabel: string;
  title: string;
  detail: string;
  deadlineHint: string;
  pic: string;
}

export const PREPARATION_PHASES: Array<{
  id: PreparationPhase;
  label: string;
  badge: string;
}> = [
  {
    id: 'bku-bank-pajak',
    label: '1. Penutupan BKU, Rekening Koran & Pajak',
    badge: 'Wajib Bulanan',
  },
  {
    id: 'bukti-spj-siplah',
    label: '2. Kelengkapan Bukti Belanja (SPJ), Meterai & SIPLah',
    badge: 'Audit BPK / Inspektorat',
  },
  {
    id: 'aset-kib-modal',
    label: '3. Pencatatan Inventaris & Aset Modal (KIB)',
    badge: '5.2.02 & 5.2.05',
  },
  {
    id: 'sptjm-batas-waktu',
    label: '4. Pengesahan SPTJM, K7 & Batas Waktu Unggah ARKAS',
    badge: '31 Jul & 31 Jan',
  },
];

export const DEFAULT_PREPARATION_CHECKLIST: PreparationChecklistItem[] = [
  {
    id: 'prep-bku-tutup',
    phase: 'bku-bank-pajak',
    phaseLabel: '1. Penutupan BKU, Rekening Koran & Pajak',
    title: 'Tutup BKU Bulanan ARKAS 4.3.0 (Januari–Juni & Juli–Desember)',
    detail:
      'Setiap bulan pada aplikasi ARKAS wajib dilakukan tutup BKU berurutan hingga bulan terakhir periode laporan (Juni untuk Tahap 1, Desember untuk Tahap 2) agar sinkron dengan saldo kas.',
    deadlineHint: 'Akhir setiap bulan / maks. 31 Jul & 31 Jan',
    pic: 'Bendahara BOSP & Operator ARKAS',
  },
  {
    id: 'prep-rekening-koran',
    phase: 'bku-bank-pajak',
    phaseLabel: '1. Penutupan BKU, Rekening Koran & Pajak',
    title: 'Rekonsiliasi Rekening Koran Giro BOSP & Buku Pembantu Bank/Tunai',
    detail:
      'Cetak rekening koran bank penyalur (Jan–Jun atau Jan–Des), pastikan saldo BKU sama persis dengan saldo rekening bank ditambah kas tunai di brankas bendahara.',
    deadlineHint: 'Sebelum tutup BKU Tahap 1 & Akhir Tahun',
    pic: 'Bendahara BOSP',
  },
  {
    id: 'prep-bunga-giro',
    phase: 'bku-bank-pajak',
    phaseLabel: '1. Penutupan BKU, Rekening Koran & Pajak',
    title: 'Catat & Laporkan Bunga Bank / Jasa Giro serta Pajak Giro',
    detail:
      'Catat penerimaan bunga/jasa giro pada BKU sesuai petunjuk teknis Pemda/Yayasan, dan siapkan bukti setor/pemotongan administrasi bank.',
    deadlineHint: 'Tiap akhir tahap pelaporan',
    pic: 'Bendahara BOSP',
  },
  {
    id: 'prep-pajak-ntpn',
    phase: 'bku-bank-pajak',
    phaseLabel: '1. Penutupan BKU, Rekening Koran & Pajak',
    title: 'Bukti Pungut & Setor Pajak (NTPN / e-Billing PPh 21, 22, 23 & PPN)',
    detail:
      'Pastikan seluruh honorarium/narasumber (PPh 21), jasa/cetak non-SIPLah (PPh 23), serta transaksi di atas batas wajib pajak sudah disetor dan dilampiri NTPN resmi.',
    deadlineHint: 'Sebelum tutup BKU bulan transaksi',
    pic: 'Bendahara BOSP',
  },
  {
    id: 'prep-kwitansi-meterai',
    phase: 'bukti-spj-siplah',
    phaseLabel: '2. Kelengkapan Bukti Belanja (SPJ), Meterai & SIPLah',
    title: 'Kuitansi Resmi Bermeterai Rp 10.000 & Faktur/Nota Toko Sah',
    detail:
      'Lengkapi setiap transaksi dengan kuitansi bermaterai Rp 10.000 untuk nilai di atas Rp 5.000.000, ditandatangani penerima uang, Bendahara, dan disetujui Kepala Sekolah.',
    deadlineHint: 'Saat realisasi belanja berlangsung',
    pic: 'Bendahara BOSP & Kepala Sekolah',
  },
  {
    id: 'prep-siplah-bast',
    phase: 'bukti-spj-siplah',
    phaseLabel: '2. Kelengkapan Bukti Belanja (SPJ), Meterai & SIPLah',
    title: 'Invoice, BAST & Faktur Pajak PMK 58 SIPLah (Buku & Perangkat TIK/Audio)',
    detail:
      'Arsipkan e-Invoice, Berita Acara Serah Terima (BAST) digital, dan bukti transfer untuk Buku Perpustakaan SIPLah (Rp 26.600.000), 8 unit Laptop Core i7, Printer Ijazah & TKA, Scanner Ijazah & Dokumen, 2 unit Speaker Audio 15 Inch, & 5 unit Mebel Kursi Guru.',
    deadlineHint: 'Setelah barang diterima & diperiksa tim barang',
    pic: 'Tim Pengadaan / Sarpras & Operator',
  },
  {
    id: 'prep-honor-daftar-hadir',
    phase: 'bukti-spj-siplah',
    phaseLabel: '2. Kelengkapan Bukti Belanja (SPJ), Meterai & SIPLah',
    title: 'SK Tugas, Presensi Bulanan & Bukti Transfer Honor 3 Guru & 2 Petugas Kebersihan',
    detail:
      'Lampirkan SK Kepala Sekolah, daftar hadir/presensi bulanan, dan bukti transfer honorarium 3 Guru/Pendidik (Rp 75.600.000/thn) serta 2 Petugas Kebersihan (Rp 24.000.000/thn) pada komponen K-12 (total 39,76% <= 40%).',
    deadlineHint: 'Setiap bulan (Jan–Des)',
    pic: 'Kepala TU & Bendahara BOSP',
  },
  {
    id: 'prep-alat-seni-olahraga',
    phase: 'bukti-spj-siplah',
    phaseLabel: '2. Kelengkapan Bukti Belanja (SPJ), Meterai & SIPLah',
    title: 'SPJ Alat Seni Musik (Gitar Klasik) & Benda Pos Materai 10000',
    detail:
      'Arsipkan faktur rinci, kuitansi, BAST & foto barang untuk 7 unit Gitar Klasik (@ Rp 1.000.000, Kode 05.08.04) serta tanda terima stok 120 lembar Materai 10000 (Kode 07.05.01).',
    deadlineHint: 'Saat penerimaan Tahap 1 & Tahap 2',
    pic: 'Wakasek Sarpras / Seni Musik & Bendahara',
  },
  {
    id: 'prep-kib-modal',
    phase: 'aset-kib-modal',
    phaseLabel: '3. Pencatatan Inventaris & Aset Modal (KIB)',
    title: 'Catat Aset Tetap >= Rp 1.000.000 ke KIB B Sekolah (5.2.02)',
    detail:
      'Masukkan 8 unit Laptop Core i7 (05.09.01 & 05.09.02), 2 unit Speaker Audio 15 Inch (05.08.04), serta 5 unit Mebel Kursi Guru (05.08.05) ke KIB B lengkap dengan label inventaris, serial number & foto barang. Tinjau ulang klasifikasi modal Gitar Klasik (@ Rp 1 jt), Printer, Scanner & Buku SIPLah.',
    deadlineHint: 'Segera setelah BAST ditandatangani',
    pic: 'Wakasek Sarpras & Pengurus Barang',
  },
  {
    id: 'prep-non-kapitalisasi',
    phase: 'aset-kib-modal',
    phaseLabel: '3. Pencatatan Inventaris & Aset Modal (KIB)',
    title: 'Arsip Terpisah Barang Operasi < Rp 1 Jt (Materai 10000)',
    detail:
      'Pastikan 120 lembar Materai 10000 (@ Rp 10.000) tercatat pada Belanja Operasi 5.1.02.01.01.0027, bukan aset modal KIB; evaluasi juga 7 unit Gitar Klasik (@ Rp 1.000.000) yang saat ini di 5.1.02.03.05.0028.',
    deadlineHint: 'Saat verifikasi SPJ 05.08.04 & 07.05.01',
    pic: 'Wakasek Sarpras & Operator ARKAS',
  },
  {
    id: 'prep-tahap1-50persen',
    phase: 'sptjm-batas-waktu',
    phaseLabel: '4. Pengesahan SPTJM, K7 & Batas Waktu Unggah ARKAS',
    title: 'Penuhi Syarat Minimal 50% Realisasi Tahap 1 Sebelum 31 Juli',
    detail:
      'Laporan realisasi Tahap 1 (Jan–Jun) wajib menunjukkan realisasi minimal 50% dari dana Tahap 1 yang diterima dan dilaporkan paling lambat 31 Juli agar dana Tahap 2 dapat disalurkan.',
    deadlineHint: 'Paling lambat 31 Juli 2027',
    pic: 'Kepala Sekolah & Bendahara BOSP',
  },
  {
    id: 'prep-k7-sinkron',
    phase: 'sptjm-batas-waktu',
    phaseLabel: '4. Pengesahan SPTJM, K7 & Batas Waktu Unggah ARKAS',
    title: 'Validasi Rekapitulasi Penggunaan Dana (Format K7) & 12 Komponen',
    detail:
      'Cocokkan angka realisasi K-01 s.d. K-12 antara BKU ARKAS, Rekap K7, dan RKAS Penetapan. Pastikan batas Honorarium Swasta <= 40%, Buku SIPLah >= 10%, dan Pemeliharaan <= 20%.',
    deadlineHint: 'Sebelum cetak SPTJM',
    pic: 'Operator ARKAS & Bendahara',
  },
  {
    id: 'prep-sptjm-ba-kas',
    phase: 'sptjm-batas-waktu',
    phaseLabel: '4. Pengesahan SPTJM, K7 & Batas Waktu Unggah ARKAS',
    title: 'Tandatangani SPTJM Bermeterai Rp 10.000 & Berita Acara Pemeriksaan Kas',
    detail:
      'Cetak SPTJM Realisasi BOSP dan Berita Acara Pemeriksaan Kas dari ARKAS/SIM-BOSP, ditandatangani Kepala Sekolah bermeterai Rp 10.000 serta Bendahara BOSP.',
    deadlineHint: 'Maks. 31 Juli (T1) & 31 Januari 2028 (T2)',
    pic: 'Kepala Sekolah & Bendahara BOSP',
  },
  {
    id: 'prep-arsip-komite-ywam',
    phase: 'sptjm-batas-waktu',
    phaseLabel: '4. Pengesahan SPTJM, K7 & Batas Waktu Unggah ARKAS',
    title: 'Publikasi Transparansi Papan Sekolah & Arsip Komite / YWAM',
    detail:
      'Tempel ringkasan realisasi K7 pada papan informasi sekolah serta serahkan 1 bundel salinan laporan realisasi beserta SPTJM kepada Komite Sekolah dan Yayasan Waqaf Al Muhajirien (YWAM).',
    deadlineHint: 'Setelah pelaporan Tahap 1 & Akhir Tahun',
    pic: 'Kepala Sekolah & Tata Usaha',
  },
];

export function createDefaultRealisasiReportState(
  state?: Pick<AppState, 'school' | 'sisaDana2026'>
): RealisasiReportState {
  const pagu =
    state?.school?.paguBospReguler && state.school.paguBospReguler > 0
      ? state.school.paguBospReguler
      : 250480000;
  const tahap1 = Math.floor(pagu / 2);
  const tahap2 = pagu - tahap1;

  return {
    nomorSptjmTahap1: '051/SPTJM-BOSP/SMPIA6/VII/2027',
    nomorSptjmTahap2: '012/SPTJM-BOSP/SMPIA6/I/2028',
    tanggalSptjmTahap1: '2027-07-15',
    tanggalSptjmTahap2: '2028-01-15',
    danaDiterimaTahap1: tahap1,
    danaDiterimaTahap2: tahap2,
    bungaJasaGiroBerjalan: 0,
    pajakJasaGiroSetor: 0,
    entries: [],
    checklistDoneIds: [],
  };
}

export function mergeRealisasiReport(
  raw: Partial<RealisasiReportState> | undefined | null,
  state?: Pick<AppState, 'school' | 'sisaDana2026'>
): RealisasiReportState {
  const defaults = createDefaultRealisasiReportState(state);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const validEntries: RealisasiEntry[] = Array.isArray(raw.entries)
    ? raw.entries
        .filter((e) => e && typeof e === 'object' && typeof e.uraian === 'string')
        .map((e, idx) => {
          const bulan = Math.min(12, Math.max(1, Math.round(Number(e.bulan) || 1)));
          const tahap: 1 | 2 = bulan <= 6 ? 1 : 2;
          const statusPajak: RealisasiTaxStatus =
            e.statusPajak === 'Lunas Setor (NTPN)' ||
            e.statusPajak === 'Wajib Setor' ||
            e.statusPajak === 'Bebas Pajak / SIPLah PMK 58'
              ? e.statusPajak
              : 'Lunas Setor (NTPN)';
          return {
            id:
              typeof e.id === 'string' && e.id.trim()
                ? e.id.trim()
                : `real-${idx + 1}`,
            rkasItemId:
              typeof e.rkasItemId === 'string' ? e.rkasItemId : undefined,
            komponenBOSPId: Math.min(
              12,
              Math.max(1, Math.round(Number(e.komponenBOSPId) || 1))
            ),
            snpCode:
              typeof e.snpCode === 'string' && e.snpCode.trim()
                ? e.snpCode.trim()
                : 'SNP-5',
            kodeRekening:
              typeof e.kodeRekening === 'string' && e.kodeRekening.trim()
                ? e.kodeRekening.trim()
                : '5.1.02.01.01.0030',
            tanggal:
              typeof e.tanggal === 'string' && e.tanggal.trim()
                ? e.tanggal.trim()
                : `2027-${String(bulan).padStart(2, '0')}-15`,
            bulan,
            tahap,
            uraian: e.uraian.trim(),
            rekanan:
              typeof e.rekanan === 'string' && e.rekanan.trim()
                ? e.rekanan.trim()
                : 'Penyedia Terverifikasi',
            nomorBukti:
              typeof e.nomorBukti === 'string' && e.nomorBukti.trim()
                ? e.nomorBukti.trim()
                : `BKU-${String(bulan).padStart(2, '0')}/${String(idx + 1).padStart(3, '0')}`,
            jumlahRealisasi: Math.max(0, Math.round(Number(e.jumlahRealisasi) || 0)),
            ppnDipungut: Math.max(0, Math.round(Number(e.ppnDipungut) || 0)),
            pphDipungut: Math.max(0, Math.round(Number(e.pphDipungut) || 0)),
            statusPajak,
            ntpn: typeof e.ntpn === 'string' ? e.ntpn.trim() : '',
            kelengkapanSpj: Boolean(e.kelengkapanSpj),
            status: e.status === 'proses' ? 'proses' : 'terealisasi',
          };
        })
    : defaults.entries;

  const validChecklistIds = Array.isArray(raw.checklistDoneIds)
    ? Array.from(
        new Set(
          raw.checklistDoneIds.filter((id): id is string => typeof id === 'string')
        )
      )
    : defaults.checklistDoneIds;

  return {
    nomorSptjmTahap1:
      typeof raw.nomorSptjmTahap1 === 'string' && raw.nomorSptjmTahap1.trim()
        ? raw.nomorSptjmTahap1.trim()
        : defaults.nomorSptjmTahap1,
    nomorSptjmTahap2:
      typeof raw.nomorSptjmTahap2 === 'string' && raw.nomorSptjmTahap2.trim()
        ? raw.nomorSptjmTahap2.trim()
        : defaults.nomorSptjmTahap2,
    tanggalSptjmTahap1:
      typeof raw.tanggalSptjmTahap1 === 'string' && raw.tanggalSptjmTahap1.trim()
        ? raw.tanggalSptjmTahap1.trim()
        : defaults.tanggalSptjmTahap1,
    tanggalSptjmTahap2:
      typeof raw.tanggalSptjmTahap2 === 'string' && raw.tanggalSptjmTahap2.trim()
        ? raw.tanggalSptjmTahap2.trim()
        : defaults.tanggalSptjmTahap2,
    danaDiterimaTahap1: Number.isFinite(raw.danaDiterimaTahap1)
      ? Math.max(0, Math.round(Number(raw.danaDiterimaTahap1)))
      : defaults.danaDiterimaTahap1,
    danaDiterimaTahap2: Number.isFinite(raw.danaDiterimaTahap2)
      ? Math.max(0, Math.round(Number(raw.danaDiterimaTahap2)))
      : defaults.danaDiterimaTahap2,
    bungaJasaGiroBerjalan: Number.isFinite(raw.bungaJasaGiroBerjalan)
      ? Math.max(0, Math.round(Number(raw.bungaJasaGiroBerjalan)))
      : defaults.bungaJasaGiroBerjalan,
    pajakJasaGiroSetor: Number.isFinite(raw.pajakJasaGiroSetor)
      ? Math.max(0, Math.round(Number(raw.pajakJasaGiroSetor)))
      : defaults.pajakJasaGiroSetor,
    entries: validEntries,
    checklistDoneIds: validChecklistIds,
  };
}

function extractRekeningCode(rekeningBelanja: string): string {
  const match = rekeningBelanja.match(/\b(5\.\d+(?:\.\d+)+)\b/);
  return match ? match[1] : '5.1.02.01.01.0030';
}

function inferDefaultTaxMeta(
  rekeningKode: string,
  komponenId: number,
  amount: number
): {
  rekanan: string;
  ppnDipungut: number;
  pphDipungut: number;
  statusPajak: RealisasiTaxStatus;
} {
  if (rekeningKode.startsWith('5.2.05') || rekeningKode.startsWith('5.2.02')) {
    return {
      rekanan: 'Mitra SIPLah Kemendikdasmen',
      ppnDipungut: 0,
      pphDipungut: 0,
      statusPajak: 'Bebas Pajak / SIPLah PMK 58',
    };
  }
  if (komponenId === 12 || komponenId === 3) {
    const pph = Math.round(amount * 0.05);
    return {
      rekanan: 'Tenaga Kependidikan / Pembina Ekskul',
      ppnDipungut: 0,
      pphDipungut: pph,
      statusPajak: 'Lunas Setor (NTPN)',
    };
  }
  if (komponenId === 6) {
    return {
      rekanan: 'Narasumber & Penyedia Konsumsi Workshop',
      ppnDipungut: 0,
      pphDipungut: Math.round(amount * 0.02),
      statusPajak: 'Lunas Setor (NTPN)',
    };
  }
  return {
    rekanan: 'Penyedia Terdaftar',
    ppnDipungut: 0,
    pphDipungut: 0,
    statusPajak: 'Lunas Setor (NTPN)',
  };
}

/**
 * Generates realisasi entries from scheduled monthly ARKAS 4.3.0 rows without
 * duplicating existing entries synced for the same (rkasItemId, bulan) slot.
 */
export function generateRealisasiFromArkas(
  state: AppState,
  tahapFilter: 'all' | 1 | 2 = 'all',
  markAsTerealisasi = true
): RealisasiEntry[] {
  const report = mergeRealisasiReport(state.realisasiReport, state);
  const arkas = buildArkasMonthlyWorksheet(state);
  const existingKeys = new Set(
    report.entries
      .filter((e) => e.rkasItemId)
      .map((e) => `${e.rkasItemId}::${e.bulan}`)
  );

  const appended: RealisasiEntry[] = [];
  let seq = report.entries.length + 1;

  for (const row of arkas.rows) {
    if (tahapFilter !== 'all' && row.tahap !== tahapFilter) continue;
    const syncKey = `${row.itemId}::${row.monthIndex}`;
    if (existingKeys.has(syncKey)) continue;

    const kodeRekening = extractRekeningCode(row.rekeningBelanja);
    const taxMeta = inferDefaultTaxMeta(
      kodeRekening,
      row.komponenBOSPId,
      row.total
    );
    const monthStr = String(row.monthIndex).padStart(2, '0');
    const dayStr = row.monthIndex === 12 ? '18' : '20';

    appended.push({
      id: `real-arkas-${row.itemId}-m${monthStr}`,
      rkasItemId: row.itemId,
      komponenBOSPId: row.komponenBOSPId,
      snpCode: row.snpCode,
      kodeRekening,
      tanggal: `2027-${monthStr}-${dayStr}`,
      bulan: row.monthIndex,
      tahap: row.tahap,
      uraian: `${row.uraian} (${row.jumlah} ${row.satuan})`,
      rekanan: taxMeta.rekanan,
      nomorBukti: `BKU-${monthStr}/${String(seq++).padStart(3, '0')}`,
      jumlahRealisasi: row.total,
      ppnDipungut: taxMeta.ppnDipungut,
      pphDipungut: taxMeta.pphDipungut,
      statusPajak: taxMeta.statusPajak,
      ntpn: taxMeta.pphDipungut > 0 ? `NTPN-2027${monthStr}${String(seq).padStart(4, '0')}` : '',
      kelengkapanSpj: markAsTerealisasi,
      status: markAsTerealisasi ? 'terealisasi' : 'proses',
    });
  }

  return [...report.entries, ...appended].sort((a, b) =>
    a.bulan !== b.bulan ? a.bulan - b.bulan : a.tanggal.localeCompare(b.tanggal)
  );
}

export interface RealisasiComponentRow {
  komponenId: number;
  kode: string;
  nama: string;
  anggaran: number;
  realisasiTahap1: number;
  realisasiTahap2: number;
  totalRealisasi: number;
  sisaAnggaran: number;
  persenSerapan: number;
}

export interface RealisasiMonthRow {
  monthIndex: number;
  monthName: string;
  tahap: 1 | 2;
  rencanaArkas: number;
  realisasi: number;
  selisihRencana: number;
  ppn: number;
  pph: number;
  entryCount: number;
  spjIncompleteCount: number;
  saldoKasBerjalan: number;
  statusBku: 'Siap Tutup BKU' | 'Perlu Lengkapi SPJ' | 'Belum Ada Realisasi';
}

export interface RealisasiSummary {
  totalPagu: number;
  danaDiterimaTahap1: number;
  danaDiterimaTahap2: number;
  totalDanaDiterima: number;
  bungaJasaGiroBerjalan: number;
  pajakJasaGiroSetor: number;
  realisasiTahap1: number;
  realisasiTahap2: number;
  totalRealisasi: number;
  realisasiBelanjaOperasi: number; // 5.1.02.*
  realisasiBelanjaModalPeralatan: number; // 5.2.02.*
  realisasiBelanjaModalBuku: number; // 5.2.05.*
  realisasiBelanjaModalTotal: number;
  sisaKasAkhir: number;
  sisaPaguAnggaran: number;
  persenSerapanTotal: number;
  persenSerapanTahap1DariDiterima: number;
  minimalTahap1Wajib50Persen: number;
  syaratCairTahap2Terpenuhi: boolean;
  totalPpn: number;
  totalPph: number;
  pajakBelumSetorCount: number;
  totalEntries: number;
  spjLengkapCount: number;
  persenSpjLengkap: number;
  byComponent: RealisasiComponentRow[];
  byMonth: RealisasiMonthRow[];
  checklistTotal: number;
  checklistDone: number;
  checklistPercent: number;
}

export function computeRealisasiSummary(state: AppState): RealisasiSummary {
  const rkasSummary = computeRkasSummary(state);
  const arkas = buildArkasMonthlyWorksheet(state);
  const report = mergeRealisasiReport(state.realisasiReport, state);

  const totalPagu = rkasSummary.totalDanaTersedia;
  const danaDiterimaTahap1 = report.danaDiterimaTahap1;
  const danaDiterimaTahap2 = report.danaDiterimaTahap2;
  const totalDanaDiterima =
    danaDiterimaTahap1 + danaDiterimaTahap2 + report.bungaJasaGiroBerjalan - report.pajakJasaGiroSetor;

  const activeEntries = report.entries;

  let realisasiTahap1 = 0;
  let realisasiTahap2 = 0;
  let realisasiBelanjaOperasi = 0;
  let realisasiBelanjaModalPeralatan = 0;
  let realisasiBelanjaModalBuku = 0;
  let totalPpn = 0;
  let totalPph = 0;
  let pajakBelumSetorCount = 0;
  let spjLengkapCount = 0;

  for (const entry of activeEntries) {
    const val = Math.max(0, entry.jumlahRealisasi || 0);
    if (entry.tahap === 1) {
      realisasiTahap1 += val;
    } else {
      realisasiTahap2 += val;
    }

    if (entry.kodeRekening.startsWith('5.2.05')) {
      realisasiBelanjaModalBuku += val;
    } else if (entry.kodeRekening.startsWith('5.2')) {
      realisasiBelanjaModalPeralatan += val;
    } else {
      realisasiBelanjaOperasi += val;
    }

    totalPpn += Math.max(0, entry.ppnDipungut || 0);
    totalPph += Math.max(0, entry.pphDipungut || 0);
    if (entry.statusPajak === 'Wajib Setor') {
      pajakBelumSetorCount += 1;
    }
    if (entry.kelengkapanSpj) {
      spjLengkapCount += 1;
    }
  }

  const totalRealisasi = realisasiTahap1 + realisasiTahap2;
  const realisasiBelanjaModalTotal =
    realisasiBelanjaModalPeralatan + realisasiBelanjaModalBuku;
  const sisaKasAkhir = totalDanaDiterima - totalRealisasi;
  const sisaPaguAnggaran = totalPagu - totalRealisasi;
  const persenSerapanTotal =
    totalPagu > 0 ? Math.round((totalRealisasi / totalPagu) * 1000) / 10 : 0;
  const persenSerapanTahap1DariDiterima =
    danaDiterimaTahap1 > 0
      ? Math.round((realisasiTahap1 / danaDiterimaTahap1) * 1000) / 10
      : 0;
  const minimalTahap1Wajib50Persen = Math.ceil(danaDiterimaTahap1 * 0.5);
  const syaratCairTahap2Terpenuhi =
    danaDiterimaTahap1 > 0 && realisasiTahap1 >= minimalTahap1Wajib50Persen;

  const totalEntries = activeEntries.length;
  const persenSpjLengkap =
    totalEntries > 0 ? Math.round((spjLengkapCount / totalEntries) * 100) : 0;

  const byComponent: RealisasiComponentRow[] = BOSP_COMPONENTS.map((comp) => {
    const anggaran = state.rkasItems
      .filter((it) => it.komponenBOSPId === comp.id)
      .reduce((acc, it) => acc + getItemTotal(it), 0);
    const compEntries = activeEntries.filter((e) => e.komponenBOSPId === comp.id);
    const rT1 = compEntries
      .filter((e) => e.tahap === 1)
      .reduce((acc, e) => acc + e.jumlahRealisasi, 0);
    const rT2 = compEntries
      .filter((e) => e.tahap === 2)
      .reduce((acc, e) => acc + e.jumlahRealisasi, 0);
    const tot = rT1 + rT2;
    return {
      komponenId: comp.id,
      kode: comp.code,
      nama: comp.name,
      anggaran,
      realisasiTahap1: rT1,
      realisasiTahap2: rT2,
      totalRealisasi: tot,
      sisaAnggaran: anggaran - tot,
      persenSerapan:
        anggaran > 0 ? Math.round((tot / anggaran) * 1000) / 10 : 0,
    };
  });

  let runningBalance = 0;
  const byMonth: RealisasiMonthRow[] = ARKAS_MONTHS.map((m) => {
    if (m.index === 1) {
      runningBalance += danaDiterimaTahap1;
    }
    if (m.index === 7) {
      runningBalance += danaDiterimaTahap2;
    }
    if (m.index === 12) {
      runningBalance += report.bungaJasaGiroBerjalan - report.pajakJasaGiroSetor;
    }

    const monthEntries = activeEntries.filter((e) => e.bulan === m.index);
    const realisasi = monthEntries.reduce((acc, e) => acc + e.jumlahRealisasi, 0);
    const ppn = monthEntries.reduce((acc, e) => acc + e.ppnDipungut, 0);
    const pph = monthEntries.reduce((acc, e) => acc + e.pphDipungut, 0);
    const spjIncompleteCount = monthEntries.filter(
      (e) => !e.kelengkapanSpj || e.statusPajak === 'Wajib Setor'
    ).length;

    runningBalance -= realisasi;

    const rencanaArkas = arkas.monthTotals[m.index - 1] ?? 0;
    const statusBku: RealisasiMonthRow['statusBku'] =
      monthEntries.length === 0
        ? 'Belum Ada Realisasi'
        : spjIncompleteCount > 0
          ? 'Perlu Lengkapi SPJ'
          : 'Siap Tutup BKU';

    return {
      monthIndex: m.index,
      monthName: m.name,
      tahap: m.tahap,
      rencanaArkas,
      realisasi,
      selisihRencana: rencanaArkas - realisasi,
      ppn,
      pph,
      entryCount: monthEntries.length,
      spjIncompleteCount,
      saldoKasBerjalan: runningBalance,
      statusBku,
    };
  });

  const validDoneSet = new Set(
    report.checklistDoneIds.filter((id) =>
      DEFAULT_PREPARATION_CHECKLIST.some((c) => c.id === id)
    )
  );
  const checklistTotal = DEFAULT_PREPARATION_CHECKLIST.length;
  const checklistDone = validDoneSet.size;
  const checklistPercent =
    checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  return {
    totalPagu,
    danaDiterimaTahap1,
    danaDiterimaTahap2,
    totalDanaDiterima,
    bungaJasaGiroBerjalan: report.bungaJasaGiroBerjalan,
    pajakJasaGiroSetor: report.pajakJasaGiroSetor,
    realisasiTahap1,
    realisasiTahap2,
    totalRealisasi,
    realisasiBelanjaOperasi,
    realisasiBelanjaModalPeralatan,
    realisasiBelanjaModalBuku,
    realisasiBelanjaModalTotal,
    sisaKasAkhir,
    sisaPaguAnggaran,
    persenSerapanTotal,
    persenSerapanTahap1DariDiterima,
    minimalTahap1Wajib50Persen,
    syaratCairTahap2Terpenuhi,
    totalPpn,
    totalPph,
    pajakBelumSetorCount,
    totalEntries,
    spjLengkapCount,
    persenSpjLengkap,
    byComponent,
    byMonth,
    checklistTotal,
    checklistDone,
    checklistPercent,
  };
}

export interface SpjDocumentationGuide {
  itemId: string;
  program: string;
  totalAnggaran: number;
  kategoriSpj: string;
  kodeRekeningHint: string;
  dokumenWajib: string[];
  dokumentasiFoto: string;
  pajakDanMeterai: string;
}

export function getSpjDocumentationGuide(
  item: RkasItem,
  rekeningFromWorksheet?: string
): SpjDocumentationGuide {
  const effectiveRekening = rekeningFromWorksheet || item.kodeRekening?.trim();
  const total = getItemTotal(item);
  const text = `${item.program} ${item.uraian}`.toLowerCase();
  const butuhMeterai = total > 5000000;
  const meteraiNote = butuhMeterai
    ? 'Wajib Kuitansi bermeterai Rp 10.000 (transaksi > Rp 5 juta)'
    : 'Kuitansi/Nota sah bertanda tangan penerima & Bendahara (bebas meterai <= Rp 5 juta)';

  if (item.komponenBOSPId === 12) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Honorarium Tendik Non-ASN (K-12)',
      kodeRekeningHint: effectiveRekening || '5.1.02.02.01.0013',
      dokumenWajib: [
        'SK Penetapan / Surat Tugas Kepala Sekolah sebagai Tendik Non-ASN & NUPTK/daftar kepegawaian',
        'Daftar hadir bulanan (presensi kerja) & bukti transfer bank / daftar penerimaan ditandatangani',
        'Kuitansi rekap bulanan (bermeterai Rp 10.000 jika total per pencairan > Rp 5 jt)',
        'Bukti setor PPh Pasal 21 (e-Billing & NTPN) bila penghasilan melewati PTKP',
      ],
      dokumentasiFoto:
        'Tidak wajib foto transaksi barang; arsipkan rekap presensi bulanan & slip/mutasi transfer rekening giro ke rekening penerima.',
      pajakDanMeterai: `${meteraiNote}; cek PPh Pasal 21 sesuai status PTKP pegawai.`,
    };
  }

  if (isStudentBookPrintingItem(item)) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Jasa Cetak & Literasi Murid (5.1.02)',
      kodeRekeningHint:
        effectiveRekening || '5.1.02.01.01.0026 Bahan Cetak',
      dokumenWajib: [
        'Surat Pesanan / SPK percetakan (rincian 220 eks x Rp 125.000, spesifikasi ukuran & kertas)',
        'Faktur/Nota percetakan, Kuitansi pembayaran, & Berita Acara Serah Terima (BAST) hasil cetak',
        'Sampel fisik 1 eksemplar buku karya murid & daftar tanda terima distribusi siswa/perpustakaan',
        'Laporan singkat kegiatan workshop menulis / literasi (daftar hadir peserta & surat tugas)',
      ],
      dokumentasiFoto:
        'Foto kegiatan workshop menulis, foto tumpukan 220 buku hasil cetak saat BAST, dan foto sampul/halaman ISBN/karya murid.',
      pajakDanMeterai: `${meteraiNote}; jika cetak melalui non-SIPLah > Rp 2 jt pungut PPN/PPh 22 atau PPh 23 jasa cetak (NPWP/non-NPWP) + NTPN, jika via SIPLah gunakan PMK 58.`,
    };
  }

  if (item.komponenBOSPId === 2) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Belanja Modal Buku SIPLah (5.2.05)',
      kodeRekeningHint: effectiveRekening || '5.2.05.01.01.0001',
      dokumenWajib: [
        'e-Invoice / Surat Pesanan resmi dari Mitra SIPLah Kemendikdasmen',
        'BAST digital SIPLah yang telah dikonfirmasi pemeriksaan tim barang sekolah & bukti transfer bank',
        'Daftar judul buku, jumlah eksemplar, harga satuan, serta pencatatan ke Buku Induk & KIB E Perpustakaan',
      ],
      dokumentasiFoto:
        'Foto paket buku saat dibuka (unboxing BAST), foto rak perpustakaan setelah diberi cap/label inventaris sekolah.',
      pajakDanMeterai:
        'Pajak dipungut & disetor langsung oleh Mitra SIPLah (PMK 58/2022) — arsipkan e-Faktur SIPLah; kuitansi/BAST > Rp 5 jt bermeterai/e-meterai Rp 10.000.',
    };
  }

  if (
    item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP ||
    text.includes('komputer') ||
    text.includes('scanner') ||
    text.includes('laptop') ||
    text.includes('printer') ||
    text.includes('sound') ||
    text.includes('pencacah')
  ) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Belanja Modal Peralatan/Mesin/Audio (5.2.02)',
      kodeRekeningHint: effectiveRekening || '5.2.02.10.01.0002',
      dokumenWajib: [
        'e-Invoice SIPLah / SPK penyedia resmi (wajib untuk barang modal >= Rp 1 jt per unit)',
        'BAST (Berita Acara Serah Terima) & Berita Acara Pemeriksaan Barang oleh Tim Pemeriksa Sekolah',
        'Kuitansi bermeterai Rp 10.000, bukti transfer non-tunai (Rekening Giro), & Kartu Garansi/Serial Number',
        'Pencatatan resmi ke Kartu Inventaris Barang (KIB B) & penempelan kode label inventaris sekolah',
      ],
      dokumentasiFoto:
        'Foto barang lengkap saat unboxing/serah terima dan setelah dipasang/digunakan (mis. Laptop Core i7, Speaker Audio 15 Inch, Kursi Guru, Printer Ijazah & TKA, atau Scanner Ijazah) serta foto close-up serial number & label KIB.',
      pajakDanMeterai: `${meteraiNote}; transaksi via SIPLah mengikuti PMK 58 (faktur pajak dari penyedia SIPLah), non-SIPLah > Rp 2 jt wajib pungut PPN & PPh 22 + lampirkan NTPN.`,
    };
  }

  if (
    text.includes('gitar') ||
    text.includes('net ') ||
    text.includes('bola') ||
    text.includes('matras') ||
    text.includes('olahraga')
  ) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Alat Praktik Seni/Olahraga/Ekskul < Rp 1 Jt (5.1.02)',
      kodeRekeningHint: effectiveRekening || '5.1.02.01.01.0012',
      dokumenWajib: [
        'e-Invoice SIPLah / Nota/Faktur toko rinci (mencantumkan harga satuan < Rp 1.000.000 & spesifikasi barang)',
        'Kuitansi resmi & BAST penerimaan barang oleh Wakasek Sarpras / Guru Mapel terkait',
        'Bukti transfer non-tunai (Rekening Giro) & daftar inventaris ruang seni/olahraga sekolah',
      ],
      dokumentasiFoto:
        'Foto barang diterima lengkap sesuai jumlah (mis. 7 unit Gitar Klasik) beserta foto pemanfaatan saat latihan/pembelajaran.',
      pajakDanMeterai: `${meteraiNote}; belanja via SIPLah mengikuti PMK 58, non-SIPLah > Rp 2 jt cek PPN/PPh 22 sesuai faktur toko.`,
    };
  }

  if (
    isBottlePressItem(item) ||
    text.includes('sampah') ||
    item.komponenBOSPId === 8
  ) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Barang Pakai Habis < Rp 1 Juta (5.1.02)',
      kodeRekeningHint: effectiveRekening || '5.1.02.01.01.0030',
      dokumenWajib: [
        'Nota/Faktur pembelian rinci (menunjukkan harga satuan < Rp 1.000.000 sehingga non-kapitalisasi)',
        'Kuitansi resmi & BAST penerimaan barang oleh Wakasek Sarpras',
        'Bukti transfer non-tunai atau kuitansi sah bertanda tangan toko berstempel',
      ],
      dokumentasiFoto:
        'Foto barang diterima lengkap sesuai jumlah serta foto penempatan di titik lokasi sekolah.',
      pajakDanMeterai: `${meteraiNote}; belanja barang via SIPLah gunakan PMK 58, non-SIPLah > Rp 2 jt cek PPN/PPh 22 sesuai ketentuan faktur toko.`,
    };
  }

  if (item.komponenBOSPId === 6 || item.komponenBOSPId === 3) {
    return {
      itemId: item.id,
      program: item.program,
      totalAnggaran: total,
      kategoriSpj: 'Kegiatan Pembelajaran / Ekskul / Workshop (5.1.02)',
      kodeRekeningHint: effectiveRekening || '5.1.02.02.01.0003',
      dokumenWajib: [
        'Surat Undangan/Jadwal kegiatan, SK/Surat Tugas Pembina atau Narasumber, & Daftar Hadir Peserta/Siswa',
        'Kuitansi & Tanda Terima honor narasumber/pembina (berikut CV/sertifikat narasumber jika workshop)',
        'Nota konsumsi/bahan kegiatan jika ada & Laporan Singkat Pelaksanaan Kegiatan (output/notulen)',
      ],
      dokumentasiFoto:
        'Foto pelaksanaan kegiatan (pembukaan, sesi materi/latihan ekskul, peserta & narasumber) lengkap dengan keterangan tanggal (timestamp).',
      pajakDanMeterai:
        'Honorarium/jasa narasumber atau pembina ekskul wajib pungut PPh Pasal 21 (tarif sesuai golongan/NPWP) dan dilampiri bukti setor NTPN; konsumsi rapat wajib cek PPh 23/Pajak Daerah sesuai aturan.',
    };
  }

  return {
    itemId: item.id,
    program: item.program,
    totalAnggaran: total,
    kategoriSpj: 'Asesmen / Operasional Pembelajaran (5.1.02)',
    kodeRekeningHint: effectiveRekening || '5.1.02.01.01.0026',
    dokumenWajib: [
      'Jadwal asesmen/TKA/ANBK & Surat Keputusan Panitia Pelaksana Asesmen',
      'Nota/Faktur kebutuhan bahan ujian/ATK/server & Kuitansi sah',
      'Daftar hadir peserta/pengawas & Berita Acara Pelaksanaan Asesmen/ANBK',
    ],
    dokumentasiFoto:
      'Foto pelaksanaan asesmen/simulasi di ruang ujian/lab komputer & bukti fisik kelengkapan administrasi panitia.',
    pajakDanMeterai: `${meteraiNote}; pajak belanja/jasa mengikuti nilai transaksi (> Rp 2 jt PPN/PPh 22 atau PPh 21 jika ada honor proktor/pengawas luar).`,
  };
}

