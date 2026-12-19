import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import * as XLSX from 'xlsx';
import { AppState } from '../types';
import {
  formatRupiah,
  formatTanggalIndonesia,
} from './calculations';
import {
  computeRealisasiSummary,
  mergeRealisasiReport,
} from './realisasiReporting';

export function buildRealisasiXlsxWorkbook(state: AppState): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const summary = computeRealisasiSummary(state);
  const report = mergeRealisasiReport(state.realisasiReport, state);

  // Sheet 1: Rekap K7 per 12 Komponen
  const k7Rows: Array<Array<string | number>> = [
    [state.school.naunganYayasan.toUpperCase()],
    [state.school.namaSekolah.toUpperCase()],
    [
      `LAPORAN REALISASI PENGGUNAAN DANA BOSP REGULER (FORMAT K7) - ${state.school.tahunAnggaran}`,
    ],
    [
      `NPSN: ${state.school.npsn}`,
      '',
      `Kepala Sekolah: ${state.school.kepalaSekolah}`,
      '',
      `Bendahara BOSP: ${state.school.bendaharaBosp}`,
    ],
    [],
    [
      'No',
      'Kode',
      'Komponen Penggunaan Dana BOSP Reguler (12 Komponen)',
      'Anggaran RKAS (Rp)',
      'Realisasi Tahap 1 Jan-Jun (Rp)',
      'Realisasi Tahap 2 Jul-Des (Rp)',
      'Total Realisasi (Rp)',
      'Sisa Anggaran (Rp)',
      'Serapan (%)',
    ],
  ];

  summary.byComponent.forEach((row, idx) => {
    k7Rows.push([
      idx + 1,
      row.kode,
      row.nama,
      row.anggaran,
      row.realisasiTahap1,
      row.realisasiTahap2,
      row.totalRealisasi,
      row.sisaAnggaran,
      `${row.persenSerapan.toFixed(1)}%`,
    ]);
  });

  k7Rows.push([
    '',
    '',
    'TOTAL KESELURUHAN (12 KOMPONEN)',
    summary.totalPagu,
    summary.realisasiTahap1,
    summary.realisasiTahap2,
    summary.totalRealisasi,
    summary.sisaPaguAnggaran,
    `${summary.persenSerapanTotal.toFixed(1)}%`,
  ]);

  const wsK7 = XLSX.utils.aoa_to_sheet(k7Rows);
  wsK7['!cols'] = [
    { wch: 5 },
    { wch: 8 },
    { wch: 46 },
    { wch: 20 },
    { wch: 22 },
    { wch: 22 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsK7, 'Rekap K7 Realisasi');

  // Sheet 2: Rekon BKU 12 Bulan
  const bkuRows: Array<Array<string | number>> = [
    [`REKONSILIASI BUKU KAS UMUM (BKU) 12 BULAN - ${state.school.namaSekolah}`],
    [
      `Dana Diterima Tahap 1: Rp ${summary.danaDiterimaTahap1.toLocaleString('id-ID')}`,
      '',
      `Dana Diterima Tahap 2: Rp ${summary.danaDiterimaTahap2.toLocaleString('id-ID')}`,
      '',
      `Bunga Jasa Giro: Rp ${summary.bungaJasaGiroBerjalan.toLocaleString('id-ID')}`,
    ],
    [],
    [
      'Bulan',
      'Tahap',
      'Rencana ARKAS (Rp)',
      'Realisasi BKU (Rp)',
      'Selisih Rencana (Rp)',
      'PPN Dipungut (Rp)',
      'PPh Dipungut (Rp)',
      'Jumlah Transaksi',
      'Saldo Kas Berjalan (Rp)',
      'Status Tutup BKU',
    ],
  ];

  summary.byMonth.forEach((m) => {
    bkuRows.push([
      m.monthName,
      `Tahap ${m.tahap}`,
      m.rencanaArkas,
      m.realisasi,
      m.selisihRencana,
      m.ppn,
      m.pph,
      m.entryCount,
      m.saldoKasBerjalan,
      m.statusBku,
    ]);
  });

  const wsBku = XLSX.utils.aoa_to_sheet(bkuRows);
  wsBku['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsBku, 'Rekon BKU 12 Bulan');

  // Sheet 3: Rincian Transaksi SPJ & Pajak
  const trxRows: Array<Array<string | number>> = [
    [`RINCIAN BUKU KAS & SPJ REALISASI BOSP - ${state.school.namaSekolah}`],
    [],
    [
      'No',
      'Tanggal',
      'Bulan',
      'Tahap',
      'No. Bukti BKU',
      'Komponen',
      'Kode Rekening',
      'Uraian Realisasi',
      'Rekanan / Penerima',
      'Nilai Realisasi (Rp)',
      'PPN (Rp)',
      'PPh (Rp)',
      'Status Pajak',
      'NTPN',
      'SPJ Lengkap',
    ],
  ];

  report.entries.forEach((e, idx) => {
    trxRows.push([
      idx + 1,
      e.tanggal,
      e.bulan,
      `Tahap ${e.tahap}`,
      e.nomorBukti,
      `K-${String(e.komponenBOSPId).padStart(2, '0')}`,
      e.kodeRekening,
      e.uraian,
      e.rekanan,
      e.jumlahRealisasi,
      e.ppnDipungut,
      e.pphDipungut,
      e.statusPajak,
      e.ntpn || '-',
      e.kelengkapanSpj ? 'Lengkap' : 'Belum Lengkap',
    ]);
  });

  const wsTrx = XLSX.utils.aoa_to_sheet(trxRows);
  wsTrx['!cols'] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 8 },
    { wch: 10 },
    { wch: 16 },
    { wch: 10 },
    { wch: 20 },
    { wch: 44 },
    { wch: 28 },
    { wch: 18 },
    { wch: 14 },
    { wch: 14 },
    { wch: 24 },
    { wch: 18 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTrx, 'Rincian SPJ & Pajak');

  return wb;
}

export function exportRealisasiXlsx(state: AppState): void {
  const wb = buildRealisasiXlsxWorkbook(state);
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Laporan_Realisasi_BOSP_K7_BKU_${stamp}.xlsx`);
}

const FONT = 'Times New Roman';
const A4_W = convertMillimetersToTwip(210);
const A4_H = convertMillimetersToTwip(297);
const M_TOP = convertMillimetersToTwip(15);
const M_BOTTOM = convertMillimetersToTwip(15);
const M_LEFT = convertMillimetersToTwip(20);
const M_RIGHT = convertMillimetersToTwip(15);
const CONTENT_W = A4_W - M_LEFT - M_RIGHT;

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' } as const;
const THIN_BORDER = { style: BorderStyle.SINGLE, size: 4, color: '1E293B' } as const;

function makeP(
  text: string,
  opts: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    after?: number;
    before?: number;
  } = {}
): Paragraph {
  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: { before: opts.before ?? 0, after: opts.after ?? 80, line: 276 },
    children: [
      new TextRun({
        text,
        font: FONT,
        bold: opts.bold ?? false,
        italics: opts.italic ?? false,
        size: opts.size ?? 22,
      }),
    ],
  });
}

export function buildSptjmRealisasiDocx(
  state: AppState,
  periode: 'tahap1' | 'tahunan' = 'tahunan'
): Document {
  const summary = computeRealisasiSummary(state);
  const report = mergeRealisasiReport(state.realisasiReport, state);

  const isTahap1 = periode === 'tahap1';
  const nomorSptjm = isTahap1
    ? report.nomorSptjmTahap1
    : report.nomorSptjmTahap2;
  const tanggalSptjm = isTahap1
    ? report.tanggalSptjmTahap1
    : report.tanggalSptjmTahap2;
  const periodeText = isTahap1
    ? 'Tahap I (Periode Januari s.d. Juni 2027)'
    : 'Tahap I & II / Akhir Tahun (Periode Januari s.d. Desember 2027)';

  const penerimaanPeriode = isTahap1
    ? summary.danaDiterimaTahap1
    : summary.totalDanaDiterima;
  const realisasiPeriode = isTahap1
    ? summary.realisasiTahap1
    : summary.totalRealisasi;
  const sisaPeriode = penerimaanPeriode - realisasiPeriode;

  const kopTable = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
      bottom: { style: BorderStyle.DOUBLE, size: 6, color: '000000' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_W, type: WidthType.DXA },
            children: [
              makeP(state.school.naunganYayasan.toUpperCase(), {
                bold: true,
                size: 22,
                align: AlignmentType.CENTER,
                after: 20,
              }),
              makeP(state.school.namaSekolah.toUpperCase(), {
                bold: true,
                size: 28,
                align: AlignmentType.CENTER,
                after: 20,
              }),
              makeP(
                state.school.alamatSekolah
                  .toLowerCase()
                  .includes(state.school.kotaProvinsi.toLowerCase())
                  ? state.school.alamatSekolah
                  : `${state.school.alamatSekolah}, ${state.school.kotaProvinsi}`,
                {
                  size: 18,
                  align: AlignmentType.CENTER,
                  after: 20,
                }
              ),
              makeP(state.school.teleponEmail, {
                size: 18,
                align: AlignmentType.CENTER,
                after: 80,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const colLeft = 3600;
  const colRight = CONTENT_W - colLeft;

  const summaryTable = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: THIN_BORDER,
      bottom: THIN_BORDER,
      left: THIN_BORDER,
      right: THIN_BORDER,
      insideHorizontal: THIN_BORDER,
      insideVertical: THIN_BORDER,
    },
    rows: [
      [
        'Sisa Dana BOSP Tahun Sebelumnya (TA 2026)',
        formatRupiah(state.sisaDana2026.sisaPaguRekening),
      ],
      [
        `Penerimaan Dana BOSP Reguler (${periodeText})`,
        formatRupiah(penerimaanPeriode),
      ],
      [
        'Realisasi Belanja Operasi (Kode Rekening 5.1.02.*)',
        formatRupiah(
          isTahap1
            ? report.entries
                .filter((e) => e.tahap === 1 && !e.kodeRekening.startsWith('5.2'))
                .reduce((a, b) => a + b.jumlahRealisasi, 0)
            : summary.realisasiBelanjaOperasi
        ),
      ],
      [
        'Realisasi Belanja Modal Peralatan/Mesin & Buku (5.2.02 & 5.2.05)',
        formatRupiah(
          isTahap1
            ? report.entries
                .filter((e) => e.tahap === 1 && e.kodeRekening.startsWith('5.2'))
                .reduce((a, b) => a + b.jumlahRealisasi, 0)
            : summary.realisasiBelanjaModalTotal
        ),
      ],
      ['Total Realisasi Penggunaan Dana', formatRupiah(realisasiPeriode)],
      ['Sisa Saldo Kas BOSP (Rekening Giro + Tunai)', formatRupiah(sisaPeriode)],
    ].map(
      ([label, val], idx) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: colLeft + 2600, type: WidthType.DXA },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [
                makeP(label, { bold: idx >= 4, size: 20, after: 0 }),
              ],
            }),
            new TableCell({
              width: { size: colRight - 2600, type: WidthType.DXA },
              margins: { top: 80, bottom: 80, left: 120, right: 120 },
              children: [
                makeP(val, {
                  bold: idx >= 4,
                  size: 20,
                  align: AlignmentType.RIGHT,
                  after: 0,
                }),
              ],
            }),
          ],
        })
    ),
  });

  const signW = Math.floor(CONTENT_W / 2);
  const signTable = new Table({
    width: { size: CONTENT_W, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: {
      top: NO_BORDER,
      bottom: NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: signW, type: WidthType.DXA },
            children: [
              makeP('Mengetahui / Memverifikasi,', { size: 20, after: 20 }),
              makeP('Bendahara BOSP Sekolah', { bold: true, size: 20, after: 480 }),
              makeP('(Tanda Tangan)', { italic: true, size: 18, after: 480 }),
              makeP(state.school.bendaharaBosp, { bold: true, size: 20, after: 0 }),
            ],
          }),
          new TableCell({
            width: { size: CONTENT_W - signW, type: WidthType.DXA },
            children: [
              makeP(
                `${state.school.kotaProvinsi.split(',')[0]}, ${formatTanggalIndonesia(
                  tanggalSptjm
                )}`,
                { size: 20, after: 20 }
              ),
              makeP('Kepala Sekolah (Penanggung Jawab BOSP)', {
                bold: true,
                size: 20,
                after: 280,
              }),
              makeP('Meterai Rp 10.000', {
                italic: true,
                size: 18,
                after: 420,
              }),
              makeP(state.school.kepalaSekolah, { bold: true, size: 20, after: 20 }),
              makeP(state.school.nipKepalaSekolah, { size: 18, after: 0 }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: A4_W, height: A4_H },
            margin: {
              top: M_TOP,
              bottom: M_BOTTOM,
              left: M_LEFT,
              right: M_RIGHT,
            },
          },
        },
        children: [
          kopTable,
          makeP('SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)', {
            bold: true,
            size: 26,
            align: AlignmentType.CENTER,
            before: 180,
            after: 20,
          }),
          makeP('LAPORAN REALISASI PENGGUNAAN DANA BOSP REGULER', {
            bold: true,
            size: 22,
            align: AlignmentType.CENTER,
            after: 20,
          }),
          makeP(`Nomor: ${nomorSptjm}`, {
            size: 20,
            align: AlignmentType.CENTER,
            after: 180,
          }),
          makeP('Yang bertanda tangan di bawah ini:', { size: 22, after: 60 }),
          makeP(`Nama Kepala Sekolah   : ${state.school.kepalaSekolah} (${state.school.nipKepalaSekolah})`, {
            size: 21,
            after: 40,
          }),
          makeP(`Satuan Pendidikan     : ${state.school.namaSekolah}`, {
            size: 21,
            after: 40,
          }),
          makeP(`NPSN                  : ${state.school.npsn}`, {
            size: 21,
            after: 40,
          }),
          makeP(`Periode Pelaporan     : ${periodeText}`, {
            size: 21,
            after: 140,
          }),
          makeP(
            `Menyatakan dengan sesungguhnya bahwa saya bertanggung jawab penuh atas kebenaran materiil dan formil Laporan Realisasi Penggunaan Dana BOSP Reguler ${state.school.tahunAnggaran} dengan rincian sebagai berikut:`,
            { size: 21, align: AlignmentType.JUSTIFIED, after: 140 }
          ),
          summaryTable,
          makeP(
            'Bukti-bukti transaksi pengeluaran dana BOSP (kuitansi bermeterai, faktur/invoice SIPLah, BAST, daftar hadir, bukti setor pajak NTPN, dan catatan KIB aset modal) telah kami simpan secara tertib dan lengkap sesuai ketentuan Permendikdasmen Nomor 8 Tahun 2026 serta siap diperiksa oleh aparat pengawas fungsional.',
            { size: 21, align: AlignmentType.JUSTIFIED, before: 160, after: 260 }
          ),
          signTable,
        ],
      },
    ],
  });
}

export async function exportSptjmRealisasiDocx(
  state: AppState,
  periode: 'tahap1' | 'tahunan' = 'tahunan'
): Promise<void> {
  const doc = buildSptjmRealisasiDocx(state, periode);
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `SPTJM_Realisasi_BOSP_${periode}_${stamp}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
