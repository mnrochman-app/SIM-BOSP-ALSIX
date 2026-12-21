import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  HeightRule,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  SectionType,
  Table,
  TableBorders,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlignTable,
  WidthType,
} from 'docx';
import type { ISectionOptions } from 'docx';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { AppState, DocumentTabId } from '../types';
import {
  ARKAS_MONTHS,
  buildArkasMonthlyWorksheet,
  getArkasStageSplitMap,
} from './arkasWorksheet';
import {
  computeRkasSummary,
  formatRupiah,
  formatTanggalIndonesia,
} from './calculations';
import {
  computeRkjmProjection,
  computeRktMatrix,
  resolveStrategicPlan,
} from './strategicPlan';

// ============================================================================
// KONSTANTA KERTAS A4 & GEOMETRI TABEL (DXA / TWIPS)
// A4 Portrait = 210mm x 297mm = 11906 x 16838 twips
// Margin: Atas 15mm, Bawah 15mm, Kiri 20mm, Kanan 15mm
// Lebar area isi = 11906 - 1134 - 850 = 9922 twips
// ============================================================================
export const A4_WIDTH_DXA = convertMillimetersToTwip(210); // 11906
export const A4_HEIGHT_DXA = convertMillimetersToTwip(297); // 16838
export const MARGIN_TOP_DXA = convertMillimetersToTwip(15); // 850
export const MARGIN_BOTTOM_DXA = convertMillimetersToTwip(15); // 850
export const MARGIN_LEFT_DXA = convertMillimetersToTwip(20); // 1134
export const MARGIN_RIGHT_DXA = convertMillimetersToTwip(15); // 850
export const CONTENT_WIDTH_DXA =
  A4_WIDTH_DXA - MARGIN_LEFT_DXA - MARGIN_RIGHT_DXA; // 9922

export const A4_LANDSCAPE_WIDTH_DXA = A4_HEIGHT_DXA; // 16838
export const A4_LANDSCAPE_HEIGHT_DXA = A4_WIDTH_DXA; // 11906
export const LANDSCAPE_MARGIN_TOP_DXA = convertMillimetersToTwip(12); // 680
export const LANDSCAPE_MARGIN_BOTTOM_DXA = convertMillimetersToTwip(12); // 680
export const LANDSCAPE_MARGIN_LEFT_DXA = convertMillimetersToTwip(14); // 794
export const LANDSCAPE_CONTENT_WIDTH_DXA = 15250;
export const LANDSCAPE_MARGIN_RIGHT_DXA =
  A4_LANDSCAPE_WIDTH_DXA - LANDSCAPE_MARGIN_LEFT_DXA - LANDSCAPE_CONTENT_WIDTH_DXA; // ~794

const FONT_NAME = 'Times New Roman';
const BODY_SIZE = 22; // 11pt (half-points)
const SMALL_SIZE = 20; // 10pt
const TINY_SIZE = 18; // 9pt

const NONE_BORDER = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
} as const;

const GRID_BORDER = {
  style: BorderStyle.SINGLE,
  size: 4, // 0.5pt crisp grid
  color: '1E293B',
} as const;

const KOP_DOUBLE_BORDER = {
  style: BorderStyle.DOUBLE,
  size: 6, // 0.75pt double line (Word standard official Kop Surat)
  color: '000000',
} as const;

const SCHOOL_LOGO_URL = '/assets/aistudio/Logo-YPIA-2481px_19d894c5.png';

async function renderSchoolCrestPng(): Promise<Uint8Array | undefined> {
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return undefined;
  }

  try {
    const response = await fetch(SCHOOL_LOGO_URL);
    if (!response.ok) return undefined;
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return undefined;
  }
}

function textRun(
  text: string,
  opts: {
    bold?: boolean;
    italic?: boolean;
    size?: number;
    underline?: boolean;
    color?: string;
  } = {}
): TextRun {
  return new TextRun({
    text,
    font: FONT_NAME,
    size: opts.size ?? BODY_SIZE,
    bold: opts.bold,
    italics: opts.italic,
    color: opts.color ?? '111827',
    underline: opts.underline ? {} : undefined,
  });
}

function p(
  text: string | TextRun[],
  opts: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    size?: number;
    color?: string;
    keepNext?: boolean;
    indentLeft?: number;
    indentRight?: number;
    hanging?: number;
  } = {}
): Paragraph {
  const children =
    typeof text === 'string'
      ? [
          textRun(text, {
            bold: opts.bold,
            italic: opts.italic,
            underline: opts.underline,
            size: opts.size,
            color: opts.color,
          }),
        ]
      : text;

  const indent =
    opts.indentLeft !== undefined ||
    opts.indentRight !== undefined ||
    opts.hanging !== undefined
      ? {
          left: opts.indentLeft,
          right: opts.indentRight,
          hanging: opts.hanging,
        }
      : undefined;

  return new Paragraph({
    alignment: opts.align ?? AlignmentType.LEFT,
    spacing: {
      before: opts.spaceBefore ?? 0,
      after: opts.spaceAfter ?? 60,
      line: opts.line ?? 264, // 1.1x comfortable official spacing
    },
    indent,
    keepNext: opts.keepNext,
    children,
  });
}

function dxaCell(
  content: Paragraph | Paragraph[],
  opts: {
    widthDxa: number;
    borders?: boolean;
    bottomDoubleBorder?: boolean;
    shading?: string;
    columnSpan?: number;
    verticalAlign?: (typeof VerticalAlignTable)[keyof typeof VerticalAlignTable];
    margins?: { top?: number; bottom?: number; left?: number; right?: number };
  }
): TableCell {
  const defaultBorder = opts.borders ? GRID_BORDER : NONE_BORDER;

  return new TableCell({
    width: { size: opts.widthDxa, type: WidthType.DXA },
    columnSpan: opts.columnSpan,
    verticalAlign: opts.verticalAlign ?? VerticalAlignTable.TOP,
    borders: {
      top: defaultBorder,
      bottom: opts.bottomDoubleBorder ? KOP_DOUBLE_BORDER : defaultBorder,
      left: defaultBorder,
      right: defaultBorder,
    },
    shading: opts.shading ? { fill: opts.shading } : undefined,
    margins: {
      top: opts.margins?.top ?? (opts.borders ? 80 : 30),
      bottom: opts.margins?.bottom ?? (opts.borders ? 80 : 30),
      left: opts.margins?.left ?? (opts.borders ? 110 : 40),
      right: opts.margins?.right ?? (opts.borders ? 110 : 40),
    },
    children: Array.isArray(content) ? content : [content],
  });
}

function fixedTable(
  columnWidths: number[],
  rows: TableRow[],
  opts: { bordered?: boolean } = {}
): Table {
  const totalWidth = columnWidths.reduce((acc, w) => acc + w, 0);
  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    columnWidths,
    alignment: AlignmentType.CENTER,
    borders: opts.bordered
      ? {
          top: GRID_BORDER,
          bottom: GRID_BORDER,
          left: GRID_BORDER,
          right: GRID_BORDER,
          insideHorizontal: GRID_BORDER,
          insideVertical: GRID_BORDER,
        }
      : TableBorders.NONE,
    rows,
  });
}

// ============================================================================
// KOP SURAT RESMI DENGAN LAMBANG & GARIS GANDA (DOUBLE BORDER)
// ============================================================================
function buildKopSurat(
  state: AppState,
  logoPng?: Uint8Array,
  targetWidthDxa = CONTENT_WIDTH_DXA
): Array<Paragraph | Table> {
  const headerParagraphs = [
    p(state.school.naunganYayasan.toUpperCase(), {
      align: AlignmentType.CENTER,
      bold: true,
      size: 21, // 10.5pt
      spaceAfter: 15,
      line: 240,
    }),
    p(state.school.namaSekolah.toUpperCase(), {
      align: AlignmentType.CENTER,
      bold: true,
      size: 28, // 14pt
      spaceAfter: 20,
      line: 240,
    }),
    p(`NPSN / Status: ${state.school.npsn}`, {
      align: AlignmentType.CENTER,
      size: 18, // 9pt
      spaceAfter: 15,
      line: 230,
    }),
    p(state.school.alamatSekolah, {
      align: AlignmentType.CENTER,
      size: 18, // 9pt
      spaceAfter: 15,
      line: 230,
    }),
    p(state.school.teleponEmail, {
      align: AlignmentType.CENTER,
      size: 17, // 8.5pt
      color: '374151',
      spaceAfter: 40,
      line: 230,
    }),
  ];

  // 3 kolom agar teks kop surat tepat berada di tengah halaman A4
  const kopTable = logoPng
    ? fixedTable(
        [1150, targetWidthDxa - 2300, 1150],
        [
          new TableRow({
            cantSplit: true,
            children: [
              dxaCell(
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0 },
                  children: [
                    new ImageRun({
                      type: 'png',
                      data: logoPng,
                      transformation: { width: 62, height: 62 },
                    }),
                  ],
                }),
                {
                  widthDxa: 1150,
                  bottomDoubleBorder: true,
                  verticalAlign: VerticalAlignTable.CENTER,
                  margins: { top: 20, bottom: 110, left: 20, right: 40 },
                }
              ),
              dxaCell(headerParagraphs, {
                widthDxa: targetWidthDxa - 2300,
                bottomDoubleBorder: true,
                verticalAlign: VerticalAlignTable.CENTER,
                margins: { top: 20, bottom: 110, left: 40, right: 40 },
              }),
              dxaCell(p('', { spaceAfter: 0 }), {
                widthDxa: 1150,
                bottomDoubleBorder: true,
                verticalAlign: VerticalAlignTable.CENTER,
                margins: { top: 20, bottom: 110, left: 40, right: 20 },
              }),
            ],
          }),
        ]
      )
    : fixedTable(
        [targetWidthDxa],
        [
          new TableRow({
            cantSplit: true,
            children: [
              dxaCell(headerParagraphs, {
                widthDxa: targetWidthDxa,
                bottomDoubleBorder: true,
                verticalAlign: VerticalAlignTable.CENTER,
                margins: { top: 20, bottom: 110, left: 40, right: 40 },
              }),
            ],
          }),
        ]
      );

  return [
    kopTable,
    p('', { size: TINY_SIZE, spaceBefore: 0, spaceAfter: 120, line: 180 }),
  ];
}

// ============================================================================
// DOKUMEN 1: SURAT UNDANGAN RAPAT PENETAPAN RKAS
// ============================================================================
function buildUndanganChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const tanggalSurat = formatTanggalIndonesia(state.meeting.tanggalUndangan);
  const hariRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat, true);
  const summary = computeRkasSummary(state);

  // [1350, 5272, 3300] = 9922 DXA
  const infoTable = fixedTable(
    [1350, 5272, 3300],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Nomor', { spaceAfter: 15 }), {
            widthDxa: 1350,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(p(`: ${state.meeting.nomorUndangan}`, { spaceAfter: 15 }), {
            widthDxa: 5272,
            margins: { top: 15, bottom: 15, left: 20, right: 40 },
          }),
          dxaCell(
            p(`Bekasi, ${tanggalSurat}`, {
              align: AlignmentType.RIGHT,
              spaceAfter: 15,
            }),
            {
              widthDxa: 3300,
              margins: { top: 15, bottom: 15, left: 40, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Lampiran', { spaceAfter: 15 }), {
            widthDxa: 1350,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(`: ${state.meeting.lampiranUndangan}`, { spaceAfter: 15 }),
            {
              widthDxa: 5272,
              margins: { top: 15, bottom: 15, left: 20, right: 40 },
            }
          ),
          dxaCell(p('', { spaceAfter: 15 }), {
            widthDxa: 3300,
            margins: { top: 15, bottom: 15, left: 40, right: 0 },
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Perihal', { spaceAfter: 15 }), {
            widthDxa: 1350,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              [
                textRun(': '),
                textRun(state.meeting.perihalUndangan, { bold: true }),
              ],
              { spaceAfter: 15 }
            ),
            {
              widthDxa: 5272,
              margins: { top: 15, bottom: 15, left: 20, right: 40 },
            }
          ),
          dxaCell(p('', { spaceAfter: 15 }), {
            widthDxa: 3300,
            margins: { top: 15, bottom: 15, left: 40, right: 0 },
          }),
        ],
      }),
    ]
  );

  const participantList = state.participants.map((part, idx) =>
    p(
      [
        textRun(`${idx + 1}. ${part.nama} — `, { size: 21 }),
        textRun(part.jabatan, { italic: true, size: 21 }),
      ],
      {
        spaceAfter: 20,
        indentLeft: 560,
        hanging: 280,
      }
    )
  );

  // [420, 2100, 7402] = 9922 DXA
  const jadwalTable = fixedTable(
    [420, 2100, 7402],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('', { spaceAfter: 15 }), { widthDxa: 420 }),
          dxaCell(p('Hari / Tanggal', { spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 20, right: 40 },
          }),
          dxaCell(p(`: ${hariRapat}`, { bold: true, spaceAfter: 15 }), {
            widthDxa: 7402,
            margins: { top: 15, bottom: 15, left: 20, right: 20 },
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('', { spaceAfter: 15 }), { widthDxa: 420 }),
          dxaCell(p('Waktu', { spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 20, right: 40 },
          }),
          dxaCell(
            p(
              `: Pukul ${state.meeting.waktuMulai} – ${state.meeting.waktuSelesai} WIB`,
              { spaceAfter: 15 }
            ),
            {
              widthDxa: 7402,
              margins: { top: 15, bottom: 15, left: 20, right: 20 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('', { spaceAfter: 15 }), { widthDxa: 420 }),
          dxaCell(p('Tempat', { spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 20, right: 40 },
          }),
          dxaCell(p(`: ${state.meeting.tempatRapat}`, { spaceAfter: 15 }), {
            widthDxa: 7402,
            margins: { top: 15, bottom: 15, left: 20, right: 20 },
          }),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('', { spaceAfter: 15 }), { widthDxa: 420 }),
          dxaCell(p('Pimpinan Rapat', { spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 20, right: 40 },
          }),
          dxaCell(
            p(`: ${state.meeting.pimpinanRapat} (Kepala Sekolah)`, {
              spaceAfter: 15,
            }),
            {
              widthDxa: 7402,
              margins: { top: 15, bottom: 15, left: 20, right: 20 },
            }
          ),
        ],
      }),
    ]
  );

  // Blok tanda tangan kanan sejajar rapi: [5722, 4200] = 9922 DXA
  const sigTable = fixedTable(
    [5722, 4200],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('', { spaceAfter: 0 }), {
            widthDxa: 5722,
            margins: { top: 20, bottom: 20, left: 0, right: 40 },
          }),
          dxaCell(
            [
              p('Kepala Sekolah,', { spaceAfter: 10 }),
              p('Penanggung Jawab BOSP', { size: SMALL_SIZE, spaceAfter: 0 }),
              p(state.school.kepalaSekolah, {
                bold: true,
                underline: true,
                spaceBefore: 900,
                spaceAfter: 15,
              }),
              p(state.school.nipKepalaSekolah, {
                size: SMALL_SIZE,
                spaceAfter: 0,
              }),
            ],
            {
              widthDxa: 4200,
              margins: { top: 20, bottom: 20, left: 40, right: 0 },
            }
          ),
        ],
      }),
    ]
  );

  return [
    ...buildKopSurat(state, logoPng),
    infoTable,
    p('', { spaceAfter: 60 }),
    p('Kepada Yth.', { spaceAfter: 15 }),
    p('Bapak/Ibu Tim Manajemen BOSP, Komite Sekolah & Perwakilan Yayasan', {
      bold: true,
      spaceAfter: 30,
    }),
    ...participantList,
    p('di Tempat', { spaceAfter: 100 }),
    p('Assalamu’alaikum Warahmatullahi Wabarakatuh,', {
      italic: true,
      spaceAfter: 70,
    }),
    p(
      `Dengan hormat, ${state.meeting.catatanPembukaanUndangan} Kami mengundang Bapak/Ibu untuk menghadiri Rapat Penetapan Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana BOSP ${state.school.tahunAnggaran} yang insya Allah dilaksanakan pada:`,
      { align: AlignmentType.JUSTIFIED, spaceAfter: 70 }
    ),
    jadwalTable,
    p('', { spaceAfter: 40 }),
    p('Susunan Acara Wajib Rapat Penetapan:', {
      bold: true,
      spaceAfter: 30,
      keepNext: true,
    }),
    p(
      '1. Pembukaan dan Pengarahan Kepala Sekolah selaku Penanggung Jawab BOSP',
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p(
      '2. Pembahasan Evaluasi Capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data / PBD)',
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p(
      summary.totalSisaDana2026 === 0
        ? [
            textRun('3. Penetapan Status Penerima BOSP Pertama Kali TA 2027 (Sisa Dana TA 2026: '),
            textRun('Nihil / Rp 0', { bold: true }),
            textRun(') & Sinkronisasi Rekening Giro Sekolah'),
          ]
        : [
            textRun('3. Laporan Realisasi dan Pengesahan Sisa Dana BOSP TA 2026 sebesar '),
            textRun(formatRupiah(summary.totalSisaDana2026), { bold: true }),
            textRun(' (termasuk Jasa Giro)'),
          ],
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p(
      [
        textRun(
          `4. Pembahasan Rincian Usulan Belanja, Kepatuhan Juknis BOSP, dan Penetapan RKAS BOSP ${state.school.tahunAnggaran} sebesar `
        ),
        textRun(formatRupiah(summary.totalBelanjaRkas), { bold: true }),
        textRun(' untuk penginputan ARKAS 4'),
      ],
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p('5. Penandatanganan Berita Acara Penetapan dan Penutup', {
      spaceAfter: 90,
      indentLeft: 420,
      hanging: 260,
    }),
    p(
      'Mengingat pentingnya agenda penetapan ini sebelum batas penginputan ARKAS 4 Tahun Anggaran 2027, kehadiran Bapak/Ibu tepat pada waktunya sangat kami harapkan.',
      { align: AlignmentType.JUSTIFIED, spaceAfter: 70 }
    ),
    p('Wassalamu’alaikum Warahmatullahi Wabarakatuh.', {
      italic: true,
      spaceAfter: 160,
    }),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 2: DAFTAR HADIR RAPAT (TABEL ZIG-ZAG SIAP CETAK & TANDA TANGAN)
// ============================================================================
function buildDaftarHadirChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const hariRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat, true);

  // [2100, 7822] = 9922 DXA
  const metaTable = fixedTable(
    [2100, 7822],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Dasar Undangan', { size: 21, spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(`: Nomor ${state.meeting.nomorUndangan}`, {
              size: 21,
              spaceAfter: 15,
            }),
            {
              widthDxa: 7822,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Hari / Tanggal', { size: 21, spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(`: ${hariRapat}`, { bold: true, size: 21, spaceAfter: 15 }),
            {
              widthDxa: 7822,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Waktu / Tempat', { size: 21, spaceAfter: 15 }), {
            widthDxa: 2100,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              `: Pukul ${state.meeting.waktuMulai} – ${state.meeting.waktuSelesai} WIB · ${state.meeting.tempatRapat}`,
              { size: 21, spaceAfter: 15 }
            ),
            {
              widthDxa: 7822,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
    ]
  );

  // Lebar kolom Daftar Hadir: [620, 2750, 3252, 3300] = 9922 DXA
  const daftarCols = [620, 2750, 3252, 3300];
  const rows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      height: { value: 440, rule: HeightRule.ATLEAST },
      children: [
        dxaCell(
          p('No', {
            bold: true,
            align: AlignmentType.CENTER,
            size: SMALL_SIZE,
            spaceAfter: 0,
          }),
          {
            widthDxa: daftarCols[0],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Nama Peserta', {
            bold: true,
            size: SMALL_SIZE,
            spaceAfter: 0,
          }),
          {
            widthDxa: daftarCols[1],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Jabatan / Unsur', {
            bold: true,
            size: SMALL_SIZE,
            spaceAfter: 0,
          }),
          {
            widthDxa: daftarCols[2],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Tanda Tangan', {
            bold: true,
            align: AlignmentType.CENTER,
            size: SMALL_SIZE,
            spaceAfter: 0,
          }),
          {
            widthDxa: daftarCols[3],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
      ],
    }),
  ];

  state.participants.forEach((part, idx) => {
    const num = idx + 1;
    const isOdd = num % 2 === 1;
    const sigLine = part.ditandatangani
      ? '_________________'
      : '.................';

    rows.push(
      new TableRow({
        cantSplit: true,
        height: { value: 640, rule: HeightRule.ATLEAST },
        children: [
          dxaCell(
            p(`${num}.`, {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            {
              widthDxa: daftarCols[0],
              borders: true,
              verticalAlign: VerticalAlignTable.CENTER,
            }
          ),
          dxaCell(
            p(part.nama, {
              bold: true,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            {
              widthDxa: daftarCols[1],
              borders: true,
              verticalAlign: VerticalAlignTable.CENTER,
            }
          ),
          dxaCell(
            [
              p(part.jabatan, {
                size: SMALL_SIZE,
                spaceAfter: 15,
                line: 230,
              }),
              p(part.unsur, {
                size: TINY_SIZE,
                color: '4B5563',
                spaceAfter: 0,
                line: 220,
              }),
            ],
            {
              widthDxa: daftarCols[2],
              borders: true,
              verticalAlign: VerticalAlignTable.CENTER,
            }
          ),
          dxaCell(
            p(`${num}. ${sigLine}`, {
              align: isOdd ? AlignmentType.LEFT : AlignmentType.RIGHT,
              size: SMALL_SIZE,
              spaceAfter: 0,
              indentLeft: isOdd ? 60 : 0,
              indentRight: isOdd ? 0 : 60,
            }),
            {
              widthDxa: daftarCols[3],
              borders: true,
              verticalAlign: VerticalAlignTable.CENTER,
            }
          ),
        ],
      })
    );
  });

  // Blok tanda tangan 2 kolom sejajar persis: [4961, 4961] = 9922 DXA
  const sigTable = fixedTable(
    [4961, 4961],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            [
              p('Mengetahui,', { spaceAfter: 10 }),
              p('Kepala Sekolah,', { spaceAfter: 0 }),
              p(state.school.kepalaSekolah, {
                bold: true,
                underline: true,
                spaceBefore: 900,
                spaceAfter: 15,
              }),
              p(state.school.nipKepalaSekolah, {
                size: SMALL_SIZE,
                spaceAfter: 0,
              }),
            ],
            {
              widthDxa: 4961,
              margins: { top: 20, bottom: 20, left: 0, right: 200 },
            }
          ),
          dxaCell(
            [
              p(
                `Bekasi, ${formatTanggalIndonesia(state.meeting.hariTanggalRapat)}`,
                { spaceAfter: 10 }
              ),
              p('Bendahara BOSP / Tata Usaha,', { spaceAfter: 0 }),
              p(state.school.bendaharaBosp, {
                bold: true,
                underline: true,
                spaceBefore: 900,
                spaceAfter: 15,
              }),
              p('Penanggung Jawab Daftar Hadir', {
                size: SMALL_SIZE,
                spaceAfter: 0,
              }),
            ],
            {
              widthDxa: 4961,
              margins: { top: 20, bottom: 20, left: 600, right: 0 },
            }
          ),
        ],
      }),
    ]
  );

  return [
    ...buildKopSurat(state, logoPng),
    p(`DAFTAR HADIR RAPAT PENETAPAN RKAS BOSP ${state.school.tahunAnggaran}`, {
      align: AlignmentType.CENTER,
      bold: true,
      size: 25, // 12.5pt
      spaceAfter: 20,
    }),
    p(state.school.namaSekolah.toUpperCase(), {
      align: AlignmentType.CENTER,
      bold: true,
      size: 21,
      spaceAfter: 120,
    }),
    metaTable,
    p('', { size: TINY_SIZE, spaceAfter: 60, line: 160 }),
    fixedTable(daftarCols, rows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 140, line: 180 }),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 3: NOTULEN RAPAT PENETAPAN RKAS
// ============================================================================
function buildNotulenChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const hariRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat, true);
  const summary = computeRkasSummary(state);

  // [2400, 7522] = 9922 DXA
  const metaTable = fixedTable(
    [2400, 7522],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Nomor Undangan / BA', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              `: ${state.meeting.nomorUndangan} / ${state.meeting.nomorBeritaAcara}`,
              { size: SMALL_SIZE, spaceAfter: 15 }
            ),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Hari / Tanggal / Waktu', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              `: ${hariRapat}, Pukul ${state.meeting.waktuMulai} – ${state.meeting.waktuSelesai} WIB`,
              { size: SMALL_SIZE, spaceAfter: 15 }
            ),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Tempat', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(`: ${state.meeting.tempatRapat}`, {
              size: SMALL_SIZE,
              spaceAfter: 15,
            }),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Pimpinan Rapat', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(`: ${state.meeting.pimpinanRapat} (Kepala Sekolah)`, {
              size: SMALL_SIZE,
              spaceAfter: 15,
            }),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Notulis Rapat', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              `: ${state.meeting.notulisNama} (Unsur Guru — Bukan Bendahara BOSP)`,
              { bold: true, size: SMALL_SIZE, spaceAfter: 15 }
            ),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Jumlah Peserta Hadir', { size: SMALL_SIZE, spaceAfter: 15 }), {
            widthDxa: 2400,
            margins: { top: 15, bottom: 15, left: 0, right: 40 },
          }),
          dxaCell(
            p(
              `: ${state.participants.filter((x) => x.hadir).length} dari ${state.participants.length} undangan`,
              { size: SMALL_SIZE, spaceAfter: 15 }
            ),
            {
              widthDxa: 7522,
              margins: { top: 15, bottom: 15, left: 20, right: 0 },
            }
          ),
        ],
      }),
    ]
  );

  const agendaCols = [1750, 8172]; // = 9922 DXA
  const agendaParagraphs: Array<Paragraph | Table> = [];
  for (const ag of state.notulenAgendas) {
    agendaParagraphs.push(
      p(`Agenda ${ag.nomorAgenda}: ${ag.judulAgenda}`, {
        bold: true,
        spaceBefore: 120,
        spaceAfter: 40,
        keepNext: true,
      })
    );
    agendaParagraphs.push(
      fixedTable(
        agendaCols,
        [
          new TableRow({
            cantSplit: true,
            children: [
              dxaCell(p('[DATA]', { bold: true, size: SMALL_SIZE, spaceAfter: 0 }), {
                widthDxa: agendaCols[0],
                borders: true,
                shading: 'EEF7F2',
              }),
              dxaCell(
                p(ag.dataBlock, {
                  size: SMALL_SIZE,
                  align: AlignmentType.JUSTIFIED,
                  spaceAfter: 0,
                }),
                { widthDxa: agendaCols[1], borders: true }
              ),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              dxaCell(
                p('[USULAN]', { bold: true, size: SMALL_SIZE, spaceAfter: 0 }),
                {
                  widthDxa: agendaCols[0],
                  borders: true,
                  shading: 'EFF4FB',
                }
              ),
              dxaCell(
                p(ag.usulanBlock, {
                  size: SMALL_SIZE,
                  align: AlignmentType.JUSTIFIED,
                  spaceAfter: 0,
                }),
                { widthDxa: agendaCols[1], borders: true }
              ),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              dxaCell(
                p('[KEPUTUSAN]', {
                  bold: true,
                  size: SMALL_SIZE,
                  spaceAfter: 0,
                }),
                {
                  widthDxa: agendaCols[0],
                  borders: true,
                  shading: 'F4F6F8',
                }
              ),
              dxaCell(
                p(ag.keputusanBlock, {
                  bold: true,
                  size: SMALL_SIZE,
                  align: AlignmentType.JUSTIFIED,
                  spaceAfter: 0,
                }),
                { widthDxa: agendaCols[1], borders: true }
              ),
            ],
          }),
        ],
        { bordered: true }
      )
    );
  }

  // Blok tanda tangan 2 kolom sejajar persis: [4961, 4961] = 9922 DXA
  const sigTable = fixedTable(
    [4961, 4961],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            [
              p('Mengetahui / Pimpinan Rapat,', { spaceAfter: 10 }),
              p('Kepala Sekolah,', { spaceAfter: 0 }),
              p(state.school.kepalaSekolah, {
                bold: true,
                underline: true,
                spaceBefore: 900,
                spaceAfter: 15,
              }),
              p(state.school.nipKepalaSekolah, {
                size: SMALL_SIZE,
                spaceAfter: 0,
              }),
            ],
            {
              widthDxa: 4961,
              margins: { top: 20, bottom: 20, left: 0, right: 200 },
            }
          ),
          dxaCell(
            [
              p(
                `Bekasi, ${formatTanggalIndonesia(state.meeting.hariTanggalRapat)}`,
                { spaceAfter: 10 }
              ),
              p('Notulis Rapat (Unsur Guru),', { spaceAfter: 0 }),
              p(state.meeting.notulisNama, {
                bold: true,
                underline: true,
                spaceBefore: 900,
                spaceAfter: 15,
              }),
              p('Guru / Notulis Rapat RKAS', {
                size: SMALL_SIZE,
                spaceAfter: 0,
              }),
            ],
            {
              widthDxa: 4961,
              margins: { top: 20, bottom: 20, left: 600, right: 0 },
            }
          ),
        ],
      }),
    ]
  );

  return [
    ...buildKopSurat(state, logoPng),
    p(`NOTULEN RAPAT PENETAPAN RKAS BOSP ${state.school.tahunAnggaran}`, {
      align: AlignmentType.CENTER,
      bold: true,
      size: 25,
      spaceAfter: 20,
    }),
    p(
      `Disusun oleh Notulis (Unsur Guru) · Pagu Disepakati: ${formatRupiah(summary.totalBelanjaRkas)}`,
      {
        align: AlignmentType.CENTER,
        italic: true,
        size: SMALL_SIZE,
        spaceAfter: 110,
      }
    ),
    metaTable,
    ...agendaParagraphs,
    p('', { size: TINY_SIZE, spaceAfter: 140, line: 180 }),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 4: BERITA ACARA PENETAPAN RKAS BOSP
// ============================================================================
function buildBeritaAcaraChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const hariRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat, true);
  const summary = computeRkasSummary(state);

  const activeComponents = summary.componentBreakdown.filter((c) => c.total > 0);
  // Lebar kolom Berita Acara: [850, 5672, 2250, 1150] = 9922 DXA
  const baCols = [850, 5672, 2250, 1150];
  const compRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(
          p('Kode', {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.CENTER,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[0],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Komponen Penggunaan Dana BOSP Reguler', {
            bold: true,
            size: SMALL_SIZE,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[1],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Alokasi (Rp)', {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[2],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('Porsi', {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[3],
            borders: true,
            shading: 'E8F3EE',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
      ],
    }),
    ...activeComponents.map(
      (comp) =>
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(
              p(comp.code, {
                size: SMALL_SIZE,
                align: AlignmentType.CENTER,
                spaceAfter: 0,
              }),
              {
                widthDxa: baCols[0],
                borders: true,
                verticalAlign: VerticalAlignTable.CENTER,
              }
            ),
            dxaCell(
              p(comp.name, { size: SMALL_SIZE, spaceAfter: 0 }),
              {
                widthDxa: baCols[1],
                borders: true,
                verticalAlign: VerticalAlignTable.CENTER,
              }
            ),
            dxaCell(
              p(formatRupiah(comp.total), {
                size: SMALL_SIZE,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              {
                widthDxa: baCols[2],
                borders: true,
                verticalAlign: VerticalAlignTable.CENTER,
              }
            ),
            dxaCell(
              p(`${comp.percentOfTotal.toFixed(1)}%`, {
                size: SMALL_SIZE,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              {
                widthDxa: baCols[3],
                borders: true,
                verticalAlign: VerticalAlignTable.CENTER,
              }
            ),
          ],
        })
    ),
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p(`TOTAL ANGGARAN RKAS BOSP ${state.school.tahunAnggaran}`, {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.CENTER,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[0] + baCols[1],
            columnSpan: 2,
            borders: true,
            shading: 'F4F6F8',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p(formatRupiah(summary.totalBelanjaRkas), {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[2],
            borders: true,
            shading: 'F4F6F8',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
        dxaCell(
          p('100%', {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: baCols[3],
            borders: true,
            shading: 'F4F6F8',
            verticalAlign: VerticalAlignTable.CENTER,
          }
        ),
      ],
    }),
  ];

  // Blok tanda tangan 3 kolom sejajar rapi: [3307, 3307, 3308] = 9922 DXA
  const baSigCols = [3307, 3307, 3308];
  const sigTable = fixedTable(baSigCols, [
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          [
            p('Kepala Sekolah,', {
              align: AlignmentType.CENTER,
              spaceAfter: 10,
            }),
            p('Penanggung Jawab BOSP', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.kepalaSekolah, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              spaceBefore: 900,
              spaceAfter: 15,
            }),
            p(state.school.nipKepalaSekolah, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          {
            widthDxa: baSigCols[0],
            margins: { top: 20, bottom: 20, left: 60, right: 60 },
          }
        ),
        dxaCell(
          [
            p('Bendahara BOSP,', {
              align: AlignmentType.CENTER,
              spaceAfter: 10,
            }),
            p('Pengelola Keuangan', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.bendaharaBosp, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              spaceBefore: 900,
              spaceAfter: 15,
            }),
            p('Staf Keuangan Sekolah', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          {
            widthDxa: baSigCols[1],
            margins: { top: 20, bottom: 20, left: 60, right: 60 },
          }
        ),
        dxaCell(
          [
            p('Menyetujui,', {
              align: AlignmentType.CENTER,
              spaceAfter: 10,
            }),
            p('Ketua Komite Sekolah', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.ketuaKomite, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              spaceBefore: 900,
              spaceAfter: 15,
            }),
            p('Perwakilan Orang Tua / Masyarakat', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          {
            widthDxa: baSigCols[2],
            margins: { top: 20, bottom: 20, left: 60, right: 60 },
          }
        ),
      ],
    }),
  ]);

  return [
    ...buildKopSurat(state, logoPng),
    p(`BERITA ACARA PENETAPAN RKAS BOSP ${state.school.tahunAnggaran}`, {
      align: AlignmentType.CENTER,
      bold: true,
      size: 25,
      spaceAfter: 20,
    }),
    p(`Nomor: ${state.meeting.nomorBeritaAcara}`, {
      align: AlignmentType.CENTER,
      bold: true,
      size: 21,
      spaceAfter: 120,
    }),
    p(
      `Pada hari ini, ${hariRapat}, bertempat di ${state.meeting.tempatRapat}, telah dilaksanakan Rapat Penetapan Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana Bantuan Operasional Satuan Pendidikan (BOSP) ${state.school.tahunAnggaran} pada ${state.school.namaSekolah} yang dihadiri oleh Kepala Sekolah, Ketua Komite Sekolah, Perwakilan ${state.school.naunganYayasan}, Bendahara BOSP, Perwakilan Guru, dan Tenaga Kependidikan sebagaimana tercantum dalam Daftar Hadir terlampir.`,
      { align: AlignmentType.JUSTIFIED, spaceAfter: 70 }
    ),
    p(
      summary.totalSisaDana2026 === 0
        ? 'Berdasarkan evaluasi capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data), penetapan status satuan pendidikan sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0), serta verifikasi kepatuhan terhadap Petunjuk Teknis Pengelolaan Dana BOSP terbaru dan struktur ARKAS 4, forum rapat secara musyawarah mufakat menyepakati dan mengesahkan:'
        : 'Berdasarkan evaluasi capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data), laporan pertanggungjawaban Sisa Dana BOSP TA 2026, serta verifikasi kepatuhan terhadap Petunjuk Teknis Pengelolaan Dana BOSP terbaru dan struktur ARKAS 4, forum rapat secara musyawarah mufakat menyepakati dan mengesahkan:',
      { align: AlignmentType.JUSTIFIED, spaceAfter: 70 }
    ),
    p(
      [
        textRun(
          `1. Simulasi Pagu Dana BOSP Reguler ${state.school.tahunAnggaran} (cut-off ${state.school.jumlahSiswaCutoff} siswa): `
        ),
        textRun(formatRupiah(summary.totalPaguReguler), { bold: true }),
      ],
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p(
      summary.totalSisaDana2026 === 0
        ? [
            textRun('2. Status Sisa Dana BOSP TA 2026: '),
            textRun('Nihil / Rp 0 (Penerima BOSP Pertama Kali TA 2027)', { bold: true }),
          ]
        : [
            textRun(
              `2. Sisa Dana BOSP TA 2026 (Sisa Rekening ${formatRupiah(state.sisaDana2026.sisaPaguRekening)} + Jasa Giro ${formatRupiah(state.sisaDana2026.bungaJasaGiro)}): `
            ),
            textRun(formatRupiah(summary.totalSisaDana2026), { bold: true }),
          ],
      { spaceAfter: 25, indentLeft: 420, hanging: 260 }
    ),
    p(
      [
        textRun(
          `3. Total Pagu RKAS BOSP ${state.school.tahunAnggaran} yang Disepakati & Disahkan: `
        ),
        textRun(formatRupiah(summary.totalBelanjaRkas), { bold: true }),
        textRun(
          ` (Alokasi Honorarium Non-ASN: ${summary.honorariumPercent.toFixed(1)}% dari pagu reguler).`
        ),
      ],
      { spaceAfter: 90, indentLeft: 420, hanging: 260 }
    ),
    p('Lampiran Ringkasan Alokasi per Komponen Penggunaan Dana BOSP:', {
      bold: true,
      size: SMALL_SIZE,
      spaceAfter: 40,
      keepNext: true,
    }),
    fixedTable(baCols, compRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 160 }),
    p(
      'Demikian Berita Acara Penetapan RKAS ini dibuat dengan sebenarnya untuk digunakan sebagai dasar penginputan resmi pada aplikasi ARKAS 4 dan pertanggungjawaban administrasi kepada Yayasan serta Dinas Pendidikan Kota Bekasi.',
      { align: AlignmentType.JUSTIFIED, spaceAfter: 130 }
    ),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 5: DRAF LEMBAR KERJA RKAS BOSP TA 2027 (A4 LANDSCAPE)
// ============================================================================
function buildRkasDraftLandscapeChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const summary = computeRkasSummary(state);
  const arkas = buildArkasMonthlyWorksheet(state);
  const splitMap = getArkasStageSplitMap(arkas);
  const compStageTotals = new Map<number, { t1: number; t2: number }>();
  const snpStageTotals = new Map<string, { t1: number; t2: number }>();
  for (const row of arkas.itemMatrix) {
    const prevComp = compStageTotals.get(row.item.komponenBOSPId) ?? { t1: 0, t2: 0 };
    compStageTotals.set(row.item.komponenBOSPId, {
      t1: prevComp.t1 + row.tahap1Total,
      t2: prevComp.t2 + row.tahap2Total,
    });
    const prevSnp = snpStageTotals.get(row.item.snpCode) ?? { t1: 0, t2: 0 };
    snpStageTotals.set(row.item.snpCode, {
      t1: prevSnp.t1 + row.tahap1Total,
      t2: prevSnp.t2 + row.tahap2Total,
    });
  }
  const t1PctLabel =
    summary.totalBelanjaRkas > 0
      ? ((arkas.tahap1Total / summary.totalBelanjaRkas) * 100).toFixed(1)
      : '0.0';
  const t2PctLabel =
    summary.totalBelanjaRkas > 0
      ? ((arkas.tahap2Total / summary.totalBelanjaRkas) * 100).toFixed(1)
      : '0.0';
  const tanggalRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat);
  const raporByIndikator = new Map(
    state.raporPendidikan.map((r) => [r.indikator, r])
  );
  const snpMap = new Map(SNP_STANDARDS.map((s) => [s.code, s.name]));

  // Info metadata grid: [2600, 5025, 2600, 5025] = 15250 DXA
  const metaCols = [2600, 5025, 2600, 5025];
  const metaTable = fixedTable(
    metaCols,
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Satuan Pendidikan', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[0],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(`: ${state.school.namaSekolah} (${state.school.npsn})`, {
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: metaCols[1], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
          dxaCell(p('Estimasi Siswa Cut-Off', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[2],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              `: ${state.school.jumlahSiswaCutoff} siswa × ${formatRupiah(
                state.school.tarifSatuanSiswa
              )}`,
              { size: SMALL_SIZE, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[3], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Status BOSP TA 2027', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[0],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              summary.totalSisaDana2026 === 0
                ? ': Penerima BOSP Pertama Kali TA 2027 (Sisa Dana 2026: Nihil / Rp 0)'
                : `: Penerima BOSP (Sisa Dana 2026: ${formatRupiah(
                    summary.totalSisaDana2026
                  )})`,
              { size: SMALL_SIZE, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[1], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
          dxaCell(p('Pagu BOSP Reguler 2027', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[2],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              `: ${formatRupiah(summary.totalPaguReguler)} (Teranggarkan: ${formatRupiah(
                summary.totalBelanjaRkas
              )})`,
              { size: SMALL_SIZE, bold: true, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[3], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  // Recap 12 Komponen BOSP: [1000, 6250, 2200, 2100, 2100, 1600] = 15250 DXA
  const recapCompCols = [1000, 6250, 2200, 2100, 2100, 1600];
  const recapCompRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(p('Kode', { bold: true, size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
          widthDxa: recapCompCols[0],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('12 Komponen Penggunaan Dana BOSP Reguler', { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
          widthDxa: recapCompCols[1],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Total Anggaran', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[2],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Tahap 1 (Jan–Jun)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[3],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Tahap 2 (Jul–Des)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[4],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Porsi (%)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[5],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
      ],
    }),
  ];

  for (const comp of summary.componentBreakdown.filter((c) => c.total > 0)) {
    const st = compStageTotals.get(comp.id) ?? { t1: 0, t2: 0 };
    const t1 = st.t1;
    const t2 = st.t2;
    recapCompRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p(comp.code, { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
            widthDxa: recapCompCols[0],
          }),
          dxaCell(p(comp.name, { size: TINY_SIZE, spaceAfter: 0 }), {
            widthDxa: recapCompCols[1],
          }),
          dxaCell(p(formatRupiah(comp.total), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[2],
          }),
          dxaCell(p(formatRupiah(t1), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[3],
          }),
          dxaCell(p(formatRupiah(t2), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[4],
          }),
          dxaCell(
            p(`${comp.percentOfTotal.toFixed(1)}%`, { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
            { widthDxa: recapCompCols[5] }
          ),
        ],
      })
    );
  }

  // Recap 8 SNP: [1000, 6250, 2200, 2100, 2100, 1600] = 15250 DXA
  const recapSnpRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(p('SNP', { bold: true, size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
          widthDxa: recapCompCols[0],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('8 Standar Nasional Pendidikan (SNP)', { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
          widthDxa: recapCompCols[1],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Total Anggaran', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[2],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Tahap 1 (Jan–Jun)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[3],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Tahap 2 (Jul–Des)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[4],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Porsi (%)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: recapCompCols[5],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
      ],
    }),
  ];

  for (const snp of summary.snpBreakdown.filter((s) => s.total > 0)) {
    const st = snpStageTotals.get(snp.code) ?? { t1: 0, t2: 0 };
    const t1 = st.t1;
    const t2 = st.t2;
    const pct =
      summary.totalBelanjaRkas > 0
        ? (snp.total / summary.totalBelanjaRkas) * 100
        : 0;
    recapSnpRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p(snp.code, { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
            widthDxa: recapCompCols[0],
          }),
          dxaCell(p(snp.name, { size: TINY_SIZE, spaceAfter: 0 }), {
            widthDxa: recapCompCols[1],
          }),
          dxaCell(p(formatRupiah(snp.total), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[2],
          }),
          dxaCell(p(formatRupiah(t1), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[3],
          }),
          dxaCell(p(formatRupiah(t2), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[4],
          }),
          dxaCell(p(`${pct.toFixed(1)}%`, { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: recapCompCols[5],
          }),
        ],
      })
    );
  }

  // Detail Rincian Kegiatan RKAS: 10 columns summing to 15250 DXA
  const detailCols = [550, 950, 1550, 4400, 600, 950, 1550, 1650, 1525, 1525];
  const detailRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        'No',
        'Rapor',
        '8 SNP',
        'Uraian Kegiatan / Belanja',
        'Vol',
        'Satuan',
        'Harga Satuan',
        'Total Anggaran',
        `Tahap 1 (Jan–Jun ${t1PctLabel}%)`,
        `Tahap 2 (Jul–Des ${t2PctLabel}%)`,
      ].map((headerText, idx) =>
        dxaCell(
          p(headerText, {
            bold: true,
            size: TINY_SIZE,
            align:
              idx === 0 || idx === 4
                ? AlignmentType.CENTER
                : idx >= 6
                  ? AlignmentType.RIGHT
                  : AlignmentType.LEFT,
            spaceAfter: 0,
          }),
          {
            widthDxa: detailCols[idx],
            shading: 'F1F5F9',
            verticalAlign: VerticalAlignTable.CENTER,
            margins: { top: 45, bottom: 45, left: 55, right: 55 },
          }
        )
      ),
    }),
  ];

  let itemNo = 1;
  let grandTotalT1 = 0;
  let grandTotalT2 = 0;

  for (const comp of BOSP_COMPONENTS) {
    const items = state.rkasItems.filter((i) => i.komponenBOSPId === comp.id);
    if (items.length === 0) continue;

    detailRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            p(`${comp.code} · ${comp.name}`, {
              bold: true,
              size: TINY_SIZE,
              color: '0F3A60',
              spaceAfter: 0,
            }),
            {
              widthDxa: LANDSCAPE_CONTENT_WIDTH_DXA,
              columnSpan: 10,
              shading: 'EFF6FF',
              margins: { top: 40, bottom: 40, left: 65, right: 65 },
            }
          ),
        ],
      })
    );

    let compSum = 0;
    let compT1 = 0;
    let compT2 = 0;

    for (const item of items) {
      const rapor = raporByIndikator.get(item.indikatorPBD);
      const sp = splitMap.get(item.id);
      const total = sp?.total ?? Math.round(item.volume * item.hargaSatuan);
      const tahap1 = sp?.tahap1 ?? 0;
      const tahap2 = sp?.tahap2 ?? 0;
      compSum += total;
      compT1 += tahap1;
      compT2 += tahap2;
      grandTotalT1 += tahap1;
      grandTotalT2 += tahap2;

      const snpName = snpMap.get(item.snpCode) ?? item.snpCode;

      detailRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(p(String(itemNo++), { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
              widthDxa: detailCols[0],
            }),
            dxaCell(
              p(`${rapor?.kode ?? '-'} ${item.indikatorPBD}`, { size: TINY_SIZE, spaceAfter: 0 }),
              { widthDxa: detailCols[1] }
            ),
            dxaCell(p(`${item.snpCode} (${snpName})`, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: detailCols[2],
            }),
            dxaCell(
              [
                p(item.program, { bold: true, size: TINY_SIZE, spaceAfter: 10 }),
                p(item.uraian, { size: TINY_SIZE, color: '334155', spaceAfter: 0 }),
              ],
              { widthDxa: detailCols[3] }
            ),
            dxaCell(p(String(item.volume), { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
              widthDxa: detailCols[4],
            }),
            dxaCell(p(item.satuan, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: detailCols[5],
            }),
            dxaCell(
              p(formatRupiah(item.hargaSatuan), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: detailCols[6] }
            ),
            dxaCell(
              p(formatRupiah(total), { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: detailCols[7] }
            ),
            dxaCell(
              tahap1 > 0
                ? [
                    p(formatRupiah(tahap1), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 4 }),
                    p(sp?.t1Detail ?? '', { size: 12, color: '475569', align: AlignmentType.RIGHT, spaceAfter: 0 }),
                  ]
                : p('—', { size: TINY_SIZE, color: '94A3B8', align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: detailCols[8] }
            ),
            dxaCell(
              tahap2 > 0
                ? [
                    p(formatRupiah(tahap2), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 4 }),
                    p(sp?.t2Detail ?? '', { size: 12, color: '475569', align: AlignmentType.RIGHT, spaceAfter: 0 }),
                  ]
                : p('—', { size: TINY_SIZE, color: '94A3B8', align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: detailCols[9] }
            ),
          ],
        })
      );
    }

    detailRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            p(`Subtotal ${comp.code} (${comp.shortName})`, {
              bold: true,
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            {
              widthDxa: detailCols.slice(0, 7).reduce((a, b) => a + b, 0),
              columnSpan: 7,
              shading: 'F8FAFC',
            }
          ),
          dxaCell(
            p(formatRupiah(compSum), { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
            { widthDxa: detailCols[7], shading: 'F8FAFC' }
          ),
          dxaCell(
            p(formatRupiah(compT1), { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
            { widthDxa: detailCols[8], shading: 'F8FAFC' }
          ),
          dxaCell(
            p(formatRupiah(compT2), { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
            { widthDxa: detailCols[9], shading: 'F8FAFC' }
          ),
        ],
      })
    );
  }

  detailRows.push(
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p(`TOTAL ANGGARAN RKAS BOSP ${state.school.tahunAnggaran}`, {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: detailCols.slice(0, 7).reduce((a, b) => a + b, 0),
            columnSpan: 7,
            shading: 'ECFDF5',
          }
        ),
        dxaCell(
          p(formatRupiah(summary.totalBelanjaRkas), {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: detailCols[7], shading: 'ECFDF5' }
        ),
        dxaCell(
          p(formatRupiah(grandTotalT1), {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: detailCols[8], shading: 'ECFDF5' }
        ),
        dxaCell(
          p(formatRupiah(grandTotalT2), {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: detailCols[9], shading: 'ECFDF5' }
        ),
      ],
    })
  );

  // 4-party signature table: [3812, 3813, 3812, 3813] = 15250 DXA
  const sigCols = [3812, 3813, 3812, 3813];
  const sigTable = fixedTable(sigCols, [
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          [
            p('Mengetahui,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Pengurus Yayasan Waqaf Al Muhajirien Jakapermai (YWAM)', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p('( ......................................... )', {
              bold: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Pembina / Pengurus Yayasan', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[0], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Menyetujui,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Ketua Komite Sekolah', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.ketuaKomite, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Perwakilan Orang Tua / Masyarakat', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[1], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Menetapkan,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Kepala Sekolah / Penanggung Jawab BOSP', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.kepalaSekolah, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p(state.school.nipKepalaSekolah, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[2], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p(`Bekasi, ${tanggalRapat}`, {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Bendahara BOSP Sekolah', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.bendaharaBosp, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Pengelola Administrasi Keuangan BOSP', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[3], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
      ],
    }),
  ]);

  return [
    ...buildKopSurat(state, logoPng, LANDSCAPE_CONTENT_WIDTH_DXA),
    p(
      `RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS) BOSP REGULER TAHUN ANGGARAN 2027 (PENERIMA PERDANA)`,
      {
        align: AlignmentType.CENTER,
        bold: true,
        size: 24,
        spaceAfter: 80,
      }
    ),
    metaTable,
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('A. Rekapitulasi per 12 Komponen Penggunaan Dana BOSP Reguler:', {
      bold: true,
      size: SMALL_SIZE,
      spaceAfter: 35,
      keepNext: true,
    }),
    fixedTable(recapCompCols, recapCompRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('B. Rekapitulasi per 8 Standar Nasional Pendidikan (SNP):', {
      bold: true,
      size: SMALL_SIZE,
      spaceAfter: 35,
      keepNext: true,
    }),
    fixedTable(recapCompCols, recapSnpRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 90, line: 140 }),
    p(
      'C. Rincian Program dan Kegiatan RKAS BOSP TA 2027 (Pembagian Pencairan Tahap 1 & Tahap 2):',
      {
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 35,
        keepNext: true,
      }
    ),
    fixedTable(detailCols, detailRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 120, line: 160 }),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 6: KERTAS KERJA BULANAN ARKAS 4.3.0 (A4 LANDSCAPE)
// ============================================================================
function buildKertasKerjaArkasLandscapeChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const arkas = buildArkasMonthlyWorksheet(state);
  const tanggalRapat = formatTanggalIndonesia(state.meeting.hariTanggalRapat);

  // Meta grid: [2600, 5025, 2600, 5025] = 15250 DXA
  const metaCols = [2600, 5025, 2600, 5025];
  const metaTable = fixedTable(
    metaCols,
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Satuan Pendidikan', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[0],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(`: ${state.school.namaSekolah} (NPSN ${state.school.npsn})`, {
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: metaCols[1], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
          dxaCell(p('Pagu Dana BOSP Reguler', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[2],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              `: ${formatRupiah(arkas.totalPagu)} (Sudah Dianggarkan: ${formatRupiah(
                arkas.totalSudahDianggarkan
              )})`,
              { size: SMALL_SIZE, bold: true, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[3], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p('Penyaluran Tahap 1 (Jan–Jun)', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[0],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              `: ${formatRupiah(arkas.tahap1Total)} (Batas Maks 50%: ${formatRupiah(
                arkas.tahap1Cap
              )})`,
              { size: SMALL_SIZE, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[1], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
          dxaCell(p('Penyaluran Tahap 2 (Jul–Des)', { size: SMALL_SIZE, bold: true, spaceAfter: 0 }), {
            widthDxa: metaCols[2],
            margins: { top: 35, bottom: 35, left: 60, right: 60 },
          }),
          dxaCell(
            p(
              `: ${formatRupiah(arkas.tahap2Total)} (Belum Dianggarkan: ${formatRupiah(
                arkas.totalBelumDianggarkan
              )})`,
              { size: SMALL_SIZE, spaceAfter: 0 }
            ),
            { widthDxa: metaCols[3], margins: { top: 35, bottom: 35, left: 60, right: 60 } }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  // Recap 12 Bulan: [2000, 1500, 1600, 3450, 3700, 3000] = 15250 DXA
  const monthSummaryCols = [2000, 1500, 1600, 3450, 3700, 3000];
  const monthSummaryRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(p('Bulan', { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[0],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Tahap', { bold: true, size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[1],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Item Entri', { bold: true, size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[2],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Total Belanja Bulan', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[3],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Akumulasi s.d. Bulan', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[4],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
        dxaCell(p('Porsi Pagu (%)', { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
          widthDxa: monthSummaryCols[5],
          shading: 'F1F5F9',
          verticalAlign: VerticalAlignTable.CENTER,
        }),
      ],
    }),
  ];

  for (const m of ARKAS_MONTHS) {
    const mRows = arkas.byMonth[m.index] ?? [];
    const mTotal = arkas.monthTotals[m.index - 1];
    const mCum = arkas.cumulativeTotals[m.index - 1];
    const pct = arkas.totalDanaTersedia > 0 ? (mTotal / arkas.totalDanaTersedia) * 100 : 0;

    monthSummaryRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(p(m.name, { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[0],
          }),
          dxaCell(p(`Tahap ${m.tahap}`, { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[1],
          }),
          dxaCell(p(String(mRows.length), { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[2],
          }),
          dxaCell(p(formatRupiah(mTotal), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[3],
          }),
          dxaCell(p(formatRupiah(mCum), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[4],
          }),
          dxaCell(p(`${pct.toFixed(1)}%`, { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }), {
            widthDxa: monthSummaryCols[5],
          }),
        ],
      })
    );
  }

  monthSummaryRows.push(
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p('TOTAL PENYALURAN 12 BULAN (TAHAP 1 + TAHAP 2)', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: monthSummaryCols[0] + monthSummaryCols[1] + monthSummaryCols[2],
            columnSpan: 3,
            shading: 'ECFDF5',
          }
        ),
        dxaCell(
          p(formatRupiah(arkas.totalSudahDianggarkan), {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: monthSummaryCols[3], shading: 'ECFDF5' }
        ),
        dxaCell(
          p(formatRupiah(arkas.cumulativeTotals[11] ?? 0), {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: monthSummaryCols[4], shading: 'ECFDF5' }
        ),
        dxaCell(
          p('100.0%', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: monthSummaryCols[5], shading: 'ECFDF5' }
        ),
      ],
    })
  );

  // Detail Tabel ARKAS 4.3.0 per Bulan: 9 kolom = 15250 DXA
  // [500, 2200, 2500, 2650, 2900, 600, 900, 1450, 1550] = 15250
  const arkasCols = [500, 2200, 2500, 2650, 2900, 600, 900, 1450, 1550];
  const arkasDetailRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        'No',
        'Program Kegiatan',
        'Kegiatan',
        'Rekening Belanja',
        'Uraian',
        'Jml',
        'Satuan',
        'Harga Satuan',
        'Total',
      ].map((headerText, idx) =>
        dxaCell(
          p(headerText, {
            bold: true,
            size: TINY_SIZE,
            align:
              idx === 0 || idx === 5
                ? AlignmentType.CENTER
                : idx >= 7
                  ? AlignmentType.RIGHT
                  : AlignmentType.LEFT,
            spaceAfter: 0,
          }),
          {
            widthDxa: arkasCols[idx],
            shading: 'F1F5F9',
            verticalAlign: VerticalAlignTable.CENTER,
            margins: { top: 45, bottom: 45, left: 50, right: 50 },
          }
        )
      ),
    }),
  ];

  for (const month of ARKAS_MONTHS) {
    const mRows = arkas.byMonth[month.index] ?? [];
    if (mRows.length === 0) continue;

    arkasDetailRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            p(
              `BULAN ${month.name.toUpperCase()} 2027 · TAHAP ${month.tahap} (${mRows.length} kegiatan · Subtotal ${formatRupiah(
                arkas.monthTotals[month.index - 1]
              )})`,
              {
                bold: true,
                size: TINY_SIZE,
                color: '0F3A60',
                spaceAfter: 0,
              }
            ),
            {
              widthDxa: LANDSCAPE_CONTENT_WIDTH_DXA,
              columnSpan: 9,
              shading: month.tahap === 1 ? 'EFF6FF' : 'ECFDF5',
              margins: { top: 45, bottom: 45, left: 60, right: 60 },
            }
          ),
        ],
      })
    );

    mRows.forEach((row, idx) => {
      arkasDetailRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(p(String(idx + 1), { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
              widthDxa: arkasCols[0],
            }),
            dxaCell(p(row.programKegiatan, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: arkasCols[1],
            }),
            dxaCell(p(row.kegiatan, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: arkasCols[2],
            }),
            dxaCell(p(row.rekeningBelanja, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: arkasCols[3],
            }),
            dxaCell(p(row.uraian, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: arkasCols[4],
            }),
            dxaCell(p(String(row.jumlah), { size: TINY_SIZE, align: AlignmentType.CENTER, spaceAfter: 0 }), {
              widthDxa: arkasCols[5],
            }),
            dxaCell(p(row.satuan, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: arkasCols[6],
            }),
            dxaCell(
              p(formatRupiah(row.hargaSatuan), { size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: arkasCols[7] }
            ),
            dxaCell(
              p(formatRupiah(row.total), { bold: true, size: TINY_SIZE, align: AlignmentType.RIGHT, spaceAfter: 0 }),
              { widthDxa: arkasCols[8] }
            ),
          ],
        })
      );
    });

    arkasDetailRows.push(
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            p(`Subtotal Bulan ${month.name} 2027`, {
              bold: true,
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            {
              widthDxa: LANDSCAPE_CONTENT_WIDTH_DXA - arkasCols[8],
              columnSpan: 8,
              shading: 'F8FAFC',
            }
          ),
          dxaCell(
            p(formatRupiah(arkas.monthTotals[month.index - 1]), {
              bold: true,
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            { widthDxa: arkasCols[8], shading: 'F8FAFC' }
          ),
        ],
      })
    );
  }

  arkasDetailRows.push(
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p(`TOTAL KERTAS KERJA BULANAN ARKAS TA 2027 (JANUARI–DESEMBER)`, {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          {
            widthDxa: LANDSCAPE_CONTENT_WIDTH_DXA - arkasCols[8],
            columnSpan: 8,
            shading: 'ECFDF5',
          }
        ),
        dxaCell(
          p(formatRupiah(arkas.totalSudahDianggarkan), {
            bold: true,
            size: SMALL_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: arkasCols[8], shading: 'ECFDF5' }
        ),
      ],
    })
  );

  // 4-party signature table: [3812, 3813, 3812, 3813] = 15250 DXA
  const sigCols = [3812, 3813, 3812, 3813];
  const sigTable = fixedTable(sigCols, [
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          [
            p('Mengetahui,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Pengurus Yayasan Waqaf Al Muhajirien Jakapermai (YWAM)', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p('( ......................................... )', {
              bold: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Pembina / Pengurus Yayasan', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[0], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Menyetujui,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Ketua Komite Sekolah', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.ketuaKomite, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Perwakilan Orang Tua / Masyarakat', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[1], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Menetapkan,', { align: AlignmentType.CENTER, size: SMALL_SIZE, spaceAfter: 10 }),
            p('Kepala Sekolah / Penanggung Jawab BOSP', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.kepalaSekolah, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p(state.school.nipKepalaSekolah, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[2], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p(`Bekasi, ${tanggalRapat}`, {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Bendahara BOSP / Operator ARKAS', {
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.bendaharaBosp, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Penginput Aplikasi ARKAS 4.3.0', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[3], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
      ],
    }),
  ]);

  return [
    ...buildKopSurat(state, logoPng, LANDSCAPE_CONTENT_WIDTH_DXA),
    p(
      `KERTAS KERJA BULANAN RKAS BOSP REGULER TA 2027 — PANDUAN PENGISIAN ARKAS 4.3.0`,
      {
        align: AlignmentType.CENTER,
        bold: true,
        size: 24,
        spaceAfter: 80,
      }
    ),
    metaTable,
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('A. Rekapitulasi Rencana Penyaluran & Serapan Dana per Bulan (Januari–Desember 2027):', {
      bold: true,
      size: SMALL_SIZE,
      spaceAfter: 35,
      keepNext: true,
    }),
    fixedTable(monthSummaryCols, monthSummaryRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 90, line: 140 }),
    p(
      'B. Rincian Kertas Kerja Bulanan ARKAS 4.3.0 (Program Kegiatan, Kegiatan, Rekening Belanja, Uraian, Jumlah & Harga):',
      {
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 35,
        keepNext: true,
      }
    ),
    fixedTable(arkasCols, arkasDetailRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 120, line: 160 }),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 7: RENCANA KERJA TAHUNAN (RKT) TA 2027 (A4 PORTRAIT, 9922 DXA)
// ============================================================================
function buildRktPortraitChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const plan = resolveStrategicPlan(state);
  const rkt = computeRktMatrix(state);
  const summary = computeRkasSummary(state);
  const tanggalRkt = formatTanggalIndonesia(plan.tanggalPenetapanRkt);

  // BAB I: Rapor Pendidikan [750, 2100, 850, 950, 5272] = 9922 DXA
  const raporCols = [750, 2100, 850, 950, 5272];
  const raporRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(p('Kode', { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
          widthDxa: raporCols[0],
          borders: true,
          shading: 'F1F5F9',
        }),
        dxaCell(
          p('Indikator Mutu', { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
          { widthDxa: raporCols[1], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Skor', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.CENTER,
            spaceAfter: 0,
          }),
          { widthDxa: raporCols[2], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Label', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.CENTER,
            spaceAfter: 0,
          }),
          { widthDxa: raporCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Prioritas Tindak Lanjut RKT 2027', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: raporCols[4], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
    ...state.raporPendidikan.map(
      (rp) =>
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(p(rp.kode, { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: raporCols[0],
              borders: true,
            }),
            dxaCell(
              p(rp.indikator, { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
              { widthDxa: raporCols[1], borders: true }
            ),
            dxaCell(
              p(String(rp.skor2026), {
                size: TINY_SIZE,
                align: AlignmentType.CENTER,
                spaceAfter: 0,
              }),
              { widthDxa: raporCols[2], borders: true }
            ),
            dxaCell(
              p(rp.capaianLabel, {
                size: TINY_SIZE,
                align: AlignmentType.CENTER,
                spaceAfter: 0,
              }),
              { widthDxa: raporCols[3], borders: true }
            ),
            dxaCell(p(rp.prioritasPBD, { size: TINY_SIZE, spaceAfter: 0 }), {
              widthDxa: raporCols[4],
              borders: true,
            }),
          ],
        })
    ),
  ];

  // BAB II: Visi & Misi/Tujuan [9922] and [4961, 4961]
  const visiBox = fixedTable(
    [CONTENT_WIDTH_DXA],
    [
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            [
              p('Visi Satuan Pendidikan:', {
                bold: true,
                size: SMALL_SIZE,
                spaceAfter: 25,
              }),
              p(`"${plan.visiSekolah}"`, {
                italic: true,
                size: SMALL_SIZE,
                spaceAfter: 35,
              }),
              p(
                [
                  textRun('Slogan: ', { bold: true, size: TINY_SIZE }),
                  textRun(plan.sloganSekolah, { size: TINY_SIZE }),
                  textRun(' · Tagline: ', { bold: true, size: TINY_SIZE }),
                  textRun(plan.taglineSekolah, { size: TINY_SIZE }),
                ],
                { spaceAfter: 0 }
              ),
            ],
            {
              widthDxa: CONTENT_WIDTH_DXA,
              borders: true,
              shading: 'F8FAFC',
            }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  const misiTujuanTable = fixedTable(
    [4961, 4961],
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          dxaCell(
            p('Misi Sekolah (Pilar Operasional KSP)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: 4961, borders: true, shading: 'F1F5F9' }
          ),
          dxaCell(
            p('Tujuan Jangka Pendek (RKT TA 2027)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: 4961, borders: true, shading: 'F1F5F9' }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            plan.misiSekolah.map((m, idx) =>
              p(`${idx + 1}. ${m}`, {
                size: TINY_SIZE,
                spaceAfter: 25,
                line: 240,
              })
            ),
            { widthDxa: 4961, borders: true }
          ),
          dxaCell(
            plan.tujuanJangkaPendek.map((t, idx) =>
              p(`${idx + 1}. ${t}`, {
                size: TINY_SIZE,
                spaceAfter: 25,
                line: 240,
              })
            ),
            { widthDxa: 4961, borders: true }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  // BAB III: Matriks 8 SNP RKT 2027 [1450, 3122, 1300, 1350, 1350, 1350] = 9922 DXA
  const rktCols = [1450, 3122, 1300, 1350, 1350, 1350];
  const rktRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(
          p('Standar (8 SNP)', { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
          { widthDxa: rktCols[0], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Target Kinerja RKT 2027 & Program Kunci', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[1], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Sumber Dana', { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
          { widthDxa: rktCols[2], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('BOSP 2027 (Rp)', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Non-BOSP (Rp)', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[4], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Total (Rp)', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[5], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
    ...rkt.rows.map((row) => {
      const programLines: Paragraph[] = [
        p(row.roadmap.target2027, {
          bold: true,
          size: TINY_SIZE,
          spaceAfter: 20,
          line: 230,
        }),
      ];
      if (row.bospUraianSummary.length > 0) {
        programLines.push(
          p(
            `BOSP (${row.bospCount} keg): ${row.bospUraianSummary.slice(0, 3).join('; ')}${
              row.bospUraianSummary.length > 3 ? '; dll.' : ''
            }`,
            { size: 16, color: '334155', spaceAfter: 15, line: 220 }
          )
        );
      }
      if (row.nonBospPrograms.length > 0) {
        programLines.push(
          p(
            `Non-BOSP: ${row.nonBospPrograms.map((prog) => prog.namaProgram).join('; ')}`,
            { size: 16, color: '334155', spaceAfter: 0, line: 220 }
          )
        );
      }

      const sourceLines: string[] = [];
      if (row.bosp2027 > 0) sourceLines.push('BOSP Reguler');
      for (const src of row.nonBospSources) sourceLines.push(src);
      if (sourceLines.length === 0) sourceLines.push('-');

      return new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            [
              p(row.snpCode, { bold: true, size: TINY_SIZE, spaceAfter: 15 }),
              p(row.snpName, { size: 16, spaceAfter: 0, line: 220 }),
            ],
            { widthDxa: rktCols[0], borders: true }
          ),
          dxaCell(programLines, { widthDxa: rktCols[1], borders: true }),
          dxaCell(
            sourceLines.map((src, idx) =>
              p(src, {
                size: 16,
                spaceAfter: idx < sourceLines.length - 1 ? 15 : 0,
              })
            ),
            { widthDxa: rktCols[2], borders: true }
          ),
          dxaCell(
            p(formatRupiah(row.bosp2027), {
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            { widthDxa: rktCols[3], borders: true }
          ),
          dxaCell(
            p(formatRupiah(row.nonBosp2027), {
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            { widthDxa: rktCols[4], borders: true }
          ),
          dxaCell(
            p(formatRupiah(row.total2027), {
              bold: true,
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }),
            { widthDxa: rktCols[5], borders: true }
          ),
        ],
      });
    }),
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p(
            `TOTAL ANGGARAN TERPADU RKT TA 2027 (${rkt.totalBospActivities} Belanja BOSP + ${rkt.totalNonBospPrograms} Program Yayasan/Jammiyah)`,
            {
              bold: true,
              size: TINY_SIZE,
              align: AlignmentType.RIGHT,
              spaceAfter: 0,
            }
          ),
          {
            widthDxa: rktCols[0] + rktCols[1] + rktCols[2],
            columnSpan: 3,
            borders: true,
            shading: 'F1F5F9',
          }
        ),
        dxaCell(
          p(formatRupiah(rkt.totalBosp2027), {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkt.totalNonBosp2027), {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[4], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkt.grandTotal2027), {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: rktCols[5], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
  ];

  // 3-party signature block [3307, 3308, 3307] = 9922 DXA
  const sigCols = [3307, 3308, 3307];
  const sigTable = fixedTable(sigCols, [
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          [
            p('Menyetujui,', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Ketua Komite / Jammiyah', {
              bold: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.ketuaKomite, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Komite SMP Islam Al Azhar 6', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[0], margins: { top: 30, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Mengetahui / Menyetujui,', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Pengurus Yayasan (YWAM)', {
              bold: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(plan.namaKetuaYayasan, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p('Yayasan Waqaf Al Muhajirien', {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[1], margins: { top: 30, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p(`Bekasi, ${tanggalRkt}`, {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Kepala Sekolah', {
              bold: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.kepalaSekolah, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 850,
              spaceAfter: 10,
            }),
            p(state.school.nipKepalaSekolah, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sigCols[2], margins: { top: 30, bottom: 20, left: 40, right: 40 } }
        ),
      ],
    }),
  ]);

  return [
    ...buildKopSurat(state, logoPng, CONTENT_WIDTH_DXA),
    p('RENCANA KERJA TAHUNAN (RKT) TAHUN ANGGARAN 2027', {
      align: AlignmentType.CENTER,
      bold: true,
      underline: true,
      size: 26,
      spaceAfter: 30,
    }),
    p(
      'Kurikulum Operasional Satuan Pendidikan "Generasi SIGAP" · Sinkron Rapor Pendidikan & RKAS BOSP TA 2027',
      {
        align: AlignmentType.CENTER,
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 20,
      }
    ),
    p(
      `Nomor SK Penetapan: ${plan.nomorSkRkt} · Tanggal: ${tanggalRkt}`,
      {
        align: AlignmentType.CENTER,
        size: TINY_SIZE,
        color: '334155',
        spaceAfter: 100,
      }
    ),
    p('BAB I. PENDAHULUAN & EVALUASI RAPOR PENDIDIKAN (PBD)', {
      bold: true,
      size: BODY_SIZE,
      spaceAfter: 40,
      keepNext: true,
    }),
    p(
      `Rencana Kerja Tahunan (RKT) Tahun Anggaran 2027 ${state.school.namaSekolah} disusun berbasis data Rapor Pendidikan serta selaras dengan Dokumen Kurikulum Satuan Pendidikan (KSP) Generasi SIGAP (Spiritual, Inovatif, Global Mindset, Adaptif & Kolaboratif, Peduli Lingkungan & Berprestasi). Status satuan pendidikan sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana 2026: Nihil / Rp 0) memisahkan secara ketat pembiayaan BOSP Reguler (Permendikdasmen No. 8 Tahun 2026) dengan pembiayaan Yayasan (YWAM) dan Jammiyah/Komite.`,
      {
        align: AlignmentType.JUSTIFIED,
        size: SMALL_SIZE,
        spaceAfter: 60,
      }
    ),
    fixedTable(raporCols, raporRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('BAB II. VISI, MISI & TUJUAN JANGKA PENDEK (TAHUN 2027)', {
      bold: true,
      size: BODY_SIZE,
      spaceAfter: 40,
      keepNext: true,
    }),
    visiBox,
    p('', { size: TINY_SIZE, spaceAfter: 40, line: 120 }),
    misiTujuanTable,
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('BAB III. MATRIKS PROGRAM KERJA & ANGGARAN RKT TA 2027 (8 SNP)', {
      bold: true,
      size: BODY_SIZE,
      spaceAfter: 40,
      keepNext: true,
    }),
    fixedTable(rktCols, rktRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 80, line: 140 }),
    p('BAB IV. RINGKASAN PEMBIAYAAN & PEMISAHAN DANA (PERMENDIKDASMEN 8/2026)', {
      bold: true,
      size: BODY_SIZE,
      spaceAfter: 40,
      keepNext: true,
    }),
    p(
      `• BOSP Reguler TA 2027: ${formatRupiah(summary.totalBelanjaRkas)} (${state.school.jumlahSiswaCutoff} siswa × ${formatRupiah(state.school.tarifSatuanSiswa)}, Sisa Dana 2026: Nihil). Penyaluran Tahap 1 (${formatRupiah(rkt.totalBospTahap1)}) dan Tahap 2 (${formatRupiah(rkt.totalBospTahap2)}).`,
      { size: SMALL_SIZE, spaceAfter: 30, indentLeft: 240, hanging: 180 }
    ),
    p(
      `• Proporsi Honorarium Non-ASN BOSP: ${summary.honorariumPercent.toFixed(2)}% (${formatRupiah(summary.honorariumTotal)}), memenuhi batas maksimal 40% untuk sekolah swasta sesuai Permendikdasmen No. 8 Tahun 2026.`,
      { size: SMALL_SIZE, spaceAfter: 30, indentLeft: 240, hanging: 180 }
    ),
    p(
      `• Dana Yayasan (YWAM), Jammiyah & Mandiri: ${formatRupiah(rkt.totalNonBosp2027)} dialokasikan terpisah untuk Kurikulum Cambridge Bilingual, Ekosistem iPad 1:1, Tunjangan Kesejahteraan GTY/PTY, Kompetisi Internasional/MUN, dan Rehabilitasi Skala Sedang-Berat (Pasal 66).`,
      { size: SMALL_SIZE, spaceAfter: 100, indentLeft: 240, hanging: 180 }
    ),
    sigTable,
  ];
}

// ============================================================================
// DOKUMEN 8: RKJM 2027-2030 (A4 LANDSCAPE, 15250 DXA)
// ============================================================================
function buildRkjmLandscapeChildren(
  state: AppState,
  logoPng?: Uint8Array
): Array<Paragraph | Table> {
  const plan = resolveStrategicPlan(state);
  const rkjm = computeRkjmProjection(state);
  const tanggalRkt = formatTanggalIndonesia(plan.tanggalPenetapanRkt);

  // Section I & II side-by-side: [6100, 9150] = 15250 DXA
  const profilVisiTable = fixedTable(
    [6100, 9150],
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          dxaCell(
            p('I. PROFIL KSP & DAYA DUKUNG SUMBER DAYA', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: 6100, borders: true, shading: 'F1F5F9' }
          ),
          dxaCell(
            p(`II. VISI & TUJUAN JANGKA PANJANG 4 TAHUN (${plan.periodeRkjm})`, {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: 9150, borders: true, shading: 'F1F5F9' }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            [
              p(
                [
                  textRun('Kurikulum: ', { bold: true, size: TINY_SIZE }),
                  textRun(plan.profilKspRingkas.kurikulumIntegrasi, {
                    size: TINY_SIZE,
                  }),
                ],
                { spaceAfter: 25, line: 230 }
              ),
              p(
                [
                  textRun('Rombel & Siswa: ', { bold: true, size: TINY_SIZE }),
                  textRun(
                    `${plan.profilKspRingkas.jumlahRombel} Rombel · ${state.school.jumlahSiswaCutoff} Murid (Cut-Off TA 2027)`,
                    { size: TINY_SIZE }
                  ),
                ],
                { spaceAfter: 25, line: 230 }
              ),
              p(
                [
                  textRun('SDM GTK: ', { bold: true, size: TINY_SIZE }),
                  textRun(
                    `${plan.profilKspRingkas.jumlahGuruS1} Guru S1, ${plan.profilKspRingkas.jumlahGuruS2} Guru S2 (100% linier), ${plan.profilKspRingkas.jumlahTendik} Tendik/TU`,
                    { size: TINY_SIZE }
                  ),
                ],
                { spaceAfter: 25, line: 230 }
              ),
              p(
                [
                  textRun('Sarpras & Iklim: ', { bold: true, size: TINY_SIZE }),
                  textRun(
                    `Tanah ${plan.profilKspRingkas.luasTanahM2.toLocaleString('id-ID')} m², Bangunan ${plan.profilKspRingkas.luasBangunanM2.toLocaleString('id-ID')} m², ${plan.profilKspRingkas.rasioPerangkatDigital}, Skor Well-being ${plan.profilKspRingkas.wellbeingScore}`,
                    { size: TINY_SIZE }
                  ),
                ],
                { spaceAfter: 25, line: 230 }
              ),
              p(
                [
                  textRun('Rekam Mutu: ', { bold: true, size: TINY_SIZE }),
                  textRun(plan.profilKspRingkas.catatanPrestasi, {
                    size: TINY_SIZE,
                  }),
                ],
                { spaceAfter: 0, line: 230 }
              ),
            ],
            { widthDxa: 6100, borders: true, shading: 'F8FAFC' }
          ),
          dxaCell(
            [
              p(
                [
                  textRun('Visi SMPIA 6 Bekasi: ', {
                    bold: true,
                    size: TINY_SIZE,
                  }),
                  textRun(`"${plan.visiSekolah}"`, {
                    italic: true,
                    size: TINY_SIZE,
                  }),
                ],
                { spaceAfter: 25, line: 230 }
              ),
              p(
                [
                  textRun('Visi YPI Al Azhar: ', {
                    bold: true,
                    size: 16,
                    color: '334155',
                  }),
                  textRun(`"${plan.visiYpi}"`, {
                    italic: true,
                    size: 16,
                    color: '334155',
                  }),
                ],
                { spaceAfter: 35, line: 220 }
              ),
              ...plan.tujuanJangkaPanjang.map((t, idx) =>
                p(`${idx + 1}. ${t}`, {
                  size: TINY_SIZE,
                  spaceAfter: idx < plan.tujuanJangkaPanjang.length - 1 ? 20 : 0,
                  line: 230,
                })
              ),
            ],
            { widthDxa: 9150, borders: true }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  // Section III: Analisis SWOT [3812, 3813, 3812, 3813] = 15250 DXA
  const swotCols = [3812, 3813, 3812, 3813];
  const swotTable = fixedTable(
    swotCols,
    [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          dxaCell(
            p('Kekuatan (Strengths)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: swotCols[0], borders: true, shading: 'F1F5F9' }
          ),
          dxaCell(
            p('Kelemahan (Weaknesses)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: swotCols[1], borders: true, shading: 'F1F5F9' }
          ),
          dxaCell(
            p('Peluang (Opportunities)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: swotCols[2], borders: true, shading: 'F1F5F9' }
          ),
          dxaCell(
            p('Ancaman & Mitigasi (Threats)', {
              bold: true,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            { widthDxa: swotCols[3], borders: true, shading: 'F1F5F9' }
          ),
        ],
      }),
      new TableRow({
        cantSplit: true,
        children: [
          dxaCell(
            plan.swot.strengths.map((s) =>
              p(`• ${s}`, { size: 16, spaceAfter: 20, line: 220 })
            ),
            { widthDxa: swotCols[0], borders: true }
          ),
          dxaCell(
            plan.swot.weaknesses.map((w) =>
              p(`• ${w}`, { size: 16, spaceAfter: 20, line: 220 })
            ),
            { widthDxa: swotCols[1], borders: true }
          ),
          dxaCell(
            plan.swot.opportunities.map((o) =>
              p(`• ${o}`, { size: 16, spaceAfter: 20, line: 220 })
            ),
            { widthDxa: swotCols[2], borders: true }
          ),
          dxaCell(
            plan.swot.threats.map((t) =>
              p(`• ${t}`, { size: 16, spaceAfter: 20, line: 220 })
            ),
            { widthDxa: swotCols[3], borders: true }
          ),
        ],
      }),
    ],
    { bordered: true }
  );

  // Section IV: Peta Jalan 8 SNP (2027-2030) [1950, 2350, 2750, 2750, 2750, 2700] = 15250 DXA
  const roadmapCols = [1950, 2350, 2750, 2750, 2750, 2700];
  const roadmapRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(p('SNP', { bold: true, size: TINY_SIZE, spaceAfter: 0 }), {
          widthDxa: roadmapCols[0],
          borders: true,
          shading: 'F1F5F9',
        }),
        dxaCell(
          p('Baseline 2026', { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
          { widthDxa: roadmapCols[1], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Target Tahun 1 (2027)', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: roadmapCols[2], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Target Tahun 2 (2028)', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: roadmapCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Target Tahun 3 (2029)', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: roadmapCols[4], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Target Tahun 4 (2030)', {
            bold: true,
            size: TINY_SIZE,
            spaceAfter: 0,
          }),
          { widthDxa: roadmapCols[5], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
    ...rkjm.rows.map(
      (r) =>
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(
              p(`${r.snpCode} · ${r.snpName}`, {
                bold: true,
                size: 16,
                spaceAfter: 0,
                line: 220,
              }),
              { widthDxa: roadmapCols[0], borders: true }
            ),
            dxaCell(
              p(r.roadmap.baseline2026, {
                size: 16,
                spaceAfter: 0,
                line: 220,
              }),
              { widthDxa: roadmapCols[1], borders: true }
            ),
            dxaCell(
              p(r.roadmap.target2027, { size: 16, spaceAfter: 0, line: 220 }),
              { widthDxa: roadmapCols[2], borders: true }
            ),
            dxaCell(
              p(r.roadmap.target2028, { size: 16, spaceAfter: 0, line: 220 }),
              { widthDxa: roadmapCols[3], borders: true }
            ),
            dxaCell(
              p(r.roadmap.target2029, { size: 16, spaceAfter: 0, line: 220 }),
              { widthDxa: roadmapCols[4], borders: true }
            ),
            dxaCell(
              p(r.roadmap.target2030, { size: 16, spaceAfter: 0, line: 220 }),
              { widthDxa: roadmapCols[5], borders: true }
            ),
          ],
        })
    ),
  ];

  // Section V: Proyeksi Pembiayaan Terpadu 4 Tahun [3150, 1950, 1950, 1950, 1950, 2100, 2200] = 15250 DXA
  const financeCols = [3150, 1950, 1950, 1950, 1950, 2100, 2200];
  const financeRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      cantSplit: true,
      children: [
        dxaCell(
          p('Standar (8 SNP)', { bold: true, size: TINY_SIZE, spaceAfter: 0 }),
          { widthDxa: financeCols[0], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('BOSP 2027', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[1], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Est. BOSP 2028', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[2], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Est. BOSP 2029', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Est. BOSP 2030', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[4], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Non-BOSP (4 Thn)', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[5], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p('Total 4 Tahun', {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[6], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
    ...rkjm.rows.map(
      (r) =>
        new TableRow({
          cantSplit: true,
          children: [
            dxaCell(
              p(`${r.snpCode} · ${r.snpName}`, {
                bold: true,
                size: 16,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[0], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.bosp2027), {
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[1], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.bosp2028), {
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[2], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.bosp2029), {
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[3], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.bosp2030), {
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[4], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.totalNonBosp4Tahun), {
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[5], borders: true }
            ),
            dxaCell(
              p(formatRupiah(r.total4Tahun), {
                bold: true,
                size: 16,
                align: AlignmentType.RIGHT,
                spaceAfter: 0,
              }),
              { widthDxa: financeCols[6], borders: true }
            ),
          ],
        })
    ),
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          p(`TOTAL PROYEKSI RKJM ${plan.periodeRkjm}`, {
            bold: true,
            size: TINY_SIZE,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[0], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.bospByYear[0]), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[1], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.bospByYear[1]), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[2], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.bospByYear[2]), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[3], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.bospByYear[3]), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[4], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.totalNonBosp4Tahun), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[5], borders: true, shading: 'F1F5F9' }
        ),
        dxaCell(
          p(formatRupiah(rkjm.grandTotal4Tahun), {
            bold: true,
            size: 16,
            align: AlignmentType.RIGHT,
            spaceAfter: 0,
          }),
          { widthDxa: financeCols[6], borders: true, shading: 'F1F5F9' }
        ),
      ],
    }),
  ];

  // 4-party signature table [3812, 3813, 3812, 3813] = 15250 DXA
  const sig4Cols = [3812, 3813, 3812, 3813];
  const sig4Table = fixedTable(sig4Cols, [
    new TableRow({
      cantSplit: true,
      children: [
        dxaCell(
          [
            p('Menelaah / Rekomendasi,', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Ka.Sie KP2 Dirdikdasmen YPI', {
              bold: true,
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(plan.namaPenelaahYpi, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 750,
              spaceAfter: 10,
            }),
            p(plan.nipPenelaahYpi, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sig4Cols[0], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Mengesahkan,', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Kepala Dirdikdasmen YPI Al Azhar', {
              bold: true,
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(plan.namaKepalaDirdikdasmenYpi, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 750,
              spaceAfter: 10,
            }),
            p(plan.nipKepalaDirdikdasmenYpi, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sig4Cols[1], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p('Menyetujui,', {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p('Pengurus YWAM & Komite', {
              bold: true,
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(plan.namaKetuaYayasan, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 750,
              spaceAfter: 10,
            }),
            p(`Ketua Komite: ${state.school.ketuaKomite}`, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sig4Cols[2], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
        dxaCell(
          [
            p(`Bekasi, ${tanggalRkt}`, {
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceAfter: 10,
            }),
            p(`Kepala ${state.school.namaSekolah}`, {
              bold: true,
              align: AlignmentType.CENTER,
              size: TINY_SIZE,
              spaceAfter: 0,
            }),
            p(state.school.kepalaSekolah, {
              bold: true,
              underline: true,
              align: AlignmentType.CENTER,
              size: SMALL_SIZE,
              spaceBefore: 750,
              spaceAfter: 10,
            }),
            p(state.school.nipKepalaSekolah, {
              size: TINY_SIZE,
              align: AlignmentType.CENTER,
              spaceAfter: 0,
            }),
          ],
          { widthDxa: sig4Cols[3], margins: { top: 20, bottom: 20, left: 40, right: 40 } }
        ),
      ],
    }),
  ]);

  return [
    ...buildKopSurat(state, logoPng, LANDSCAPE_CONTENT_WIDTH_DXA),
    p(`RENCANA KERJA JANGKA MENENGAH (RKJM) PERIODE ${plan.periodeRkjm}`, {
      align: AlignmentType.CENTER,
      bold: true,
      underline: true,
      size: 25,
      spaceAfter: 25,
    }),
    p(
      'Peta Jalan Strategis 4 Tahun Transformasi "Generasi SIGAP" · Sinkron KSP YPI Al Azhar, YWAM, Rapor Pendidikan & BOSP',
      {
        align: AlignmentType.CENTER,
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 20,
      }
    ),
    p(
      `Nomor SK Penetapan: ${plan.nomorSkRkjm} · Ditetapkan di Bekasi, ${tanggalRkt}`,
      {
        align: AlignmentType.CENTER,
        size: TINY_SIZE,
        color: '334155',
        spaceAfter: 80,
      }
    ),
    profilVisiTable,
    p('', { size: TINY_SIZE, spaceAfter: 60, line: 120 }),
    p('III. ANALISIS SWOT & KEMITRAAN STRATEGIS', {
      bold: true,
      size: SMALL_SIZE,
      spaceAfter: 30,
      keepNext: true,
    }),
    swotTable,
    p('', { size: TINY_SIZE, spaceAfter: 70, line: 120 }),
    p(
      'IV. PETA JALAN STRATEGIS CAPAIAN 8 STANDAR NASIONAL PENDIDIKAN (2027–2030)',
      {
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 30,
        keepNext: true,
      }
    ),
    fixedTable(roadmapCols, roadmapRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 70, line: 120 }),
    p(
      'V. PROYEKSI PEMBIAYAAN TERPADU 4 TAHUN (BOSP REGULER + NON-BOSP YWAM/JAMMIYAH)',
      {
        bold: true,
        size: SMALL_SIZE,
        spaceAfter: 30,
        keepNext: true,
      }
    ),
    fixedTable(financeCols, financeRows, { bordered: true }),
    p('', { size: TINY_SIZE, spaceAfter: 100, line: 140 }),
    sig4Table,
  ];
}

// ============================================================================
// BUILDER SECTION A4 & DOCUMENT FACTORY (TESTABLE DI NODE & BROWSER)
// ============================================================================
function createA4Section(
  children: Array<Paragraph | Table>,
  isContinuation = false
): ISectionOptions {
  return {
    properties: {
      ...(isContinuation ? { type: SectionType.NEXT_PAGE } : {}),
      page: {
        size: {
          width: A4_WIDTH_DXA,
          height: A4_HEIGHT_DXA,
          orientation: PageOrientation.PORTRAIT,
        },
        margin: {
          top: MARGIN_TOP_DXA,
          bottom: MARGIN_BOTTOM_DXA,
          left: MARGIN_LEFT_DXA,
          right: MARGIN_RIGHT_DXA,
        },
      },
    },
    children,
  };
}

function createA4LandscapeSection(
  children: Array<Paragraph | Table>,
  isContinuation = false
): ISectionOptions {
  return {
    properties: {
      ...(isContinuation ? { type: SectionType.NEXT_PAGE } : {}),
      page: {
        size: {
          width: A4_WIDTH_DXA,
          height: A4_HEIGHT_DXA,
          orientation: PageOrientation.LANDSCAPE,
        },
        margin: {
          top: LANDSCAPE_MARGIN_TOP_DXA,
          bottom: LANDSCAPE_MARGIN_BOTTOM_DXA,
          left: LANDSCAPE_MARGIN_LEFT_DXA,
          right: LANDSCAPE_MARGIN_RIGHT_DXA,
        },
      },
    },
    children,
  };
}

const DEFAULT_DOC_STYLES = {
  default: {
    document: {
      run: {
        font: FONT_NAME,
        size: BODY_SIZE,
        color: '111827',
      },
    },
  },
};

export function buildSingleWordDocument(
  state: AppState,
  tab: DocumentTabId,
  logoPng?: Uint8Array
): Document {
  if (tab === 'rkas-2027') {
    return new Document({
      styles: DEFAULT_DOC_STYLES,
      sections: [
        createA4LandscapeSection(
          buildRkasDraftLandscapeChildren(state, logoPng),
          false
        ),
      ],
    });
  }

  if (tab === 'kertas-kerja-arkas') {
    return new Document({
      styles: DEFAULT_DOC_STYLES,
      sections: [
        createA4LandscapeSection(
          buildKertasKerjaArkasLandscapeChildren(state, logoPng),
          false
        ),
      ],
    });
  }

  if (tab === 'rkjm-2027-2030') {
    return new Document({
      styles: DEFAULT_DOC_STYLES,
      sections: [
        createA4LandscapeSection(
          buildRkjmLandscapeChildren(state, logoPng),
          false
        ),
      ],
    });
  }

  const childrenMap: Record<
    Exclude<
      DocumentTabId,
      'rkas-2027' | 'kertas-kerja-arkas' | 'rkjm-2027-2030'
    >,
    Array<Paragraph | Table>
  > = {
    undangan: buildUndanganChildren(state, logoPng),
    'daftar-hadir': buildDaftarHadirChildren(state, logoPng),
    notulen: buildNotulenChildren(state, logoPng),
    'berita-acara': buildBeritaAcaraChildren(state, logoPng),
    'rkt-2027': buildRktPortraitChildren(state, logoPng),
  };

  return new Document({
    styles: DEFAULT_DOC_STYLES,
    sections: [createA4Section(childrenMap[tab], false)],
  });
}

export function buildBundleWordDocument(
  state: AppState,
  logoPng?: Uint8Array
): Document {
  return new Document({
    styles: DEFAULT_DOC_STYLES,
    sections: [
      createA4Section(buildUndanganChildren(state, logoPng), false),
      createA4Section(buildDaftarHadirChildren(state, logoPng), true),
      createA4Section(buildNotulenChildren(state, logoPng), true),
      createA4Section(buildBeritaAcaraChildren(state, logoPng), true),
    ],
  });
}

async function downloadDocxBlob(doc: Document, filename: string): Promise<void> {
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportSingleDocumentWord(
  state: AppState,
  tab: DocumentTabId
): Promise<void> {
  const filenameMap: Record<DocumentTabId, string> = {
    undangan: '01-Surat-Undangan-RKAS-2027.docx',
    'daftar-hadir': '02-Daftar-Hadir-RKAS-2027.docx',
    notulen: '03-Notulen-Rapat-RKAS-2027.docx',
    'berita-acara': '04-Berita-Acara-Penetapan-RKAS-2027.docx',
    'rkas-2027': '05-Draf-RKAS-BOSP-2027-Penerima-Perdana.docx',
    'kertas-kerja-arkas': '06-Kertas-Kerja-Bulanan-ARKAS-2027.docx',
    'rkt-2027': '07-RKT-TA-2027-SMPIA6.docx',
    'rkjm-2027-2030': '08-RKJM-2027-2030-SMPIA6.docx',
  };

  const logoPng = await renderSchoolCrestPng();
  const doc = buildSingleWordDocument(state, tab, logoPng);
  await downloadDocxBlob(doc, filenameMap[tab]);
}

export async function exportBundleDocumentsWord(state: AppState): Promise<void> {
  const logoPng = await renderSchoolCrestPng();
  const doc = buildBundleWordDocument(state, logoPng);
  await downloadDocxBlob(
    doc,
    'Bundel-Lengkap-4-Dokumen-RKAS-BOSP-2027-ALSIX.docx'
  );
}
