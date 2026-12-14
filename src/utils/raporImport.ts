import * as XLSX from 'xlsx';
import { createDefaultAppState } from '../data/defaultData';
import { IndikatorPBD, RaporPendidikanIndicator } from '../types';
import { normalizeIndikatorPBD, parseNumericValue } from './jsonImport';

const CANONICAL_ORDER: IndikatorPBD[] = [
  'Literasi',
  'Numerasi',
  'Karakter',
  'Kualitas Pembelajaran',
  'Iklim Keamanan',
  'Iklim Kebinekaan',
];

const DEFAULT_CODES: Record<IndikatorPBD, string> = {
  Literasi: 'A.1',
  Numerasi: 'A.2',
  Karakter: 'A.3',
  'Kualitas Pembelajaran': 'D.1',
  'Iklim Keamanan': 'D.4',
  'Iklim Kebinekaan': 'D.8',
};

function detectIndicatorFromCodeOrText(
  codeRaw: string,
  textRaw: string
): { kode: string; indikator: IndikatorPBD } | null {
  const combined = `${codeRaw} ${textRaw}`.trim();
  const upperCode = codeRaw.trim().toUpperCase();
  const codeMatch = combined.toUpperCase().match(/\b([AD]\.(?:1|2|3|4|8))\b/);
  const detectedCode = codeMatch?.[1] ?? '';

  if (detectedCode === 'A.1' || upperCode === 'A1') {
    return { kode: 'A.1', indikator: 'Literasi' };
  }
  if (detectedCode === 'A.2' || upperCode === 'A2') {
    return { kode: 'A.2', indikator: 'Numerasi' };
  }
  if (detectedCode === 'A.3' || upperCode === 'A3') {
    return { kode: 'A.3', indikator: 'Karakter' };
  }
  if (detectedCode === 'D.1' || upperCode === 'D1') {
    return { kode: 'D.1', indikator: 'Kualitas Pembelajaran' };
  }
  if (detectedCode === 'D.4' || upperCode === 'D4') {
    return { kode: 'D.4', indikator: 'Iklim Keamanan' };
  }
  if (detectedCode === 'D.8' || upperCode === 'D8') {
    return { kode: 'D.8', indikator: 'Iklim Kebinekaan' };
  }

  const lower = combined.toLowerCase();
  if (lower.includes('literasi')) return { kode: 'A.1', indikator: 'Literasi' };
  if (lower.includes('numerasi')) return { kode: 'A.2', indikator: 'Numerasi' };
  if (lower.includes('karakter')) return { kode: 'A.3', indikator: 'Karakter' };
  if (lower.includes('kualitas pembelajaran')) {
    return { kode: 'D.1', indikator: 'Kualitas Pembelajaran' };
  }
  if (lower.includes('keamanan')) {
    return { kode: 'D.4', indikator: 'Iklim Keamanan' };
  }
  if (lower.includes('kebinekaan') || lower.includes('kebhinekaan')) {
    return { kode: 'D.8', indikator: 'Iklim Kebinekaan' };
  }

  return null;
}

function deriveCapaianLabel(
  labelRaw: string,
  skor: number
): 'Baik' | 'Sedang' | 'Kurang' {
  const lower = labelRaw.toLowerCase();
  if (lower.includes('kurang') || lower.includes('perlu intervensi')) {
    return 'Kurang';
  }
  if (lower.includes('sedang') || lower.includes('cukup')) {
    return 'Sedang';
  }
  if (lower.includes('baik') || lower.includes('di atas')) {
    return 'Baik';
  }
  if (skor >= 80) return 'Baik';
  if (skor >= 65) return 'Sedang';
  return 'Kurang';
}

interface ColumnMap {
  kodeIdx: number;
  indikatorIdx: number;
  skorIdx: number;
  capaianIdx: number;
  akarIdx: number;
  rekomendasiIdx: number;
}

function findHeaderColumns(rows: unknown[][]): {
  headerRowIdx: number;
  columns: ColumnMap;
} | null {
  for (let r = 0; r < Math.min(rows.length, 25); r++) {
    const row = rows[r];
    if (!Array.isArray(row)) continue;

    const cells = row.map((c) => String(c ?? '').trim().toLowerCase());
    let kodeIdx = -1;
    let indikatorIdx = -1;
    let skorIdx = -1;
    let capaianIdx = -1;
    let akarIdx = -1;
    let rekomendasiIdx = -1;

    cells.forEach((cell, idx) => {
      if (!cell) return;
      if (
        kodeIdx === -1 &&
        (cell === 'kode' ||
          cell.includes('kode indikator') ||
          cell.includes('id indikator') ||
          cell === 'code')
      ) {
        kodeIdx = idx;
      } else if (
        indikatorIdx === -1 &&
        (cell.includes('indikator') ||
          cell.includes('dimensi') ||
          cell.includes('aspek'))
      ) {
        indikatorIdx = idx;
      } else if (
        skorIdx === -1 &&
        (cell.includes('skor') ||
          cell.includes('nilai') ||
          cell.includes('indeks'))
      ) {
        skorIdx = idx;
      } else if (
        capaianIdx === -1 &&
        (cell.includes('capaian') ||
          cell.includes('predikat') ||
          cell.includes('kategori') ||
          cell.includes('label'))
      ) {
        capaianIdx = idx;
      } else if (
        akarIdx === -1 &&
        (cell.includes('akar masalah') ||
          cell.includes('deskripsi') ||
          cell.includes('masalah'))
      ) {
        akarIdx = idx;
      } else if (
        rekomendasiIdx === -1 &&
        (cell.includes('rekomendasi') ||
          cell.includes('benahi') ||
          cell.includes('prioritas') ||
          cell.includes('pbd'))
      ) {
        rekomendasiIdx = idx;
      }
    });

    const matchedCount = [
      kodeIdx >= 0,
      indikatorIdx >= 0,
      skorIdx >= 0,
      akarIdx >= 0 || rekomendasiIdx >= 0,
    ].filter(Boolean).length;

    if (matchedCount >= 2 && (indikatorIdx >= 0 || kodeIdx >= 0)) {
      return {
        headerRowIdx: r,
        columns: {
          kodeIdx,
          indikatorIdx,
          skorIdx,
          capaianIdx,
          akarIdx,
          rekomendasiIdx,
        },
      };
    }
  }
  return null;
}

export function parseRaporWorkbook(
  data: ArrayBuffer | Uint8Array | string,
  fileName = ''
): RaporPendidikanIndicator[] {
  let workbook: XLSX.WorkBook;

  if (typeof data === 'string') {
    workbook = XLSX.read(data, { type: 'string' });
  } else if (fileName.toLowerCase().endsWith('.csv')) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const text = new TextDecoder('utf-8').decode(bytes);
    workbook = XLSX.read(text, { type: 'string' });
  } else {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    workbook = XLSX.read(bytes, { type: 'array' });
  }

  const defaultIndicators = createDefaultAppState().raporPendidikan;
  const parsedMap = new Map<IndikatorPBD, RaporPendidikanIndicator>();

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: '',
    });
    if (rows.length === 0) continue;

    const headerInfo = findHeaderColumns(rows);
    const startRow = headerInfo ? headerInfo.headerRowIdx + 1 : 0;

    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      const strRow = row.map((c) => String(c ?? '').trim());
      if (strRow.every((c) => !c)) continue;

      let kodeRaw = '';
      let nameRaw = '';
      let skorRaw: unknown = undefined;
      let capaianRaw = '';
      let akarRaw = '';
      let rekomendasiRaw = '';

      if (headerInfo) {
        const {
          kodeIdx,
          indikatorIdx,
          skorIdx,
          capaianIdx,
          akarIdx,
          rekomendasiIdx,
        } = headerInfo.columns;
        kodeRaw = kodeIdx >= 0 ? strRow[kodeIdx] ?? '' : '';
        nameRaw = indikatorIdx >= 0 ? strRow[indikatorIdx] ?? '' : '';
        skorRaw = skorIdx >= 0 ? row[skorIdx] : undefined;
        capaianRaw = capaianIdx >= 0 ? strRow[capaianIdx] ?? '' : '';
        akarRaw = akarIdx >= 0 ? strRow[akarIdx] ?? '' : '';
        rekomendasiRaw = rekomendasiIdx >= 0 ? strRow[rekomendasiIdx] ?? '' : '';
      } else {
        // Fallback heuristic without explicit headers
        kodeRaw = strRow[0] ?? '';
        nameRaw = strRow[1] ?? strRow[0] ?? '';
        skorRaw = strRow.find((c) => /^\d{1,3}([.,]\d{1,2})?$/.test(c));
        akarRaw = strRow[3] ?? '';
        rekomendasiRaw = strRow[4] ?? '';
      }

      const detected = detectIndicatorFromCodeOrText(kodeRaw, nameRaw);
      if (!detected) continue;

      const defaultMatch = defaultIndicators.find(
        (d) => d.indikator === detected.indikator
      );
      const parsedScore =
        skorRaw !== undefined && String(skorRaw).trim() !== ''
          ? parseNumericValue(skorRaw, defaultMatch?.skor2026 ?? 75)
          : (defaultMatch?.skor2026 ?? 75);
      const boundedScore = Math.max(
        0,
        Math.min(100, Math.round(parsedScore * 10) / 10)
      );

      const indikator = normalizeIndikatorPBD(detected.indikator);
      const item: RaporPendidikanIndicator = {
        id: `rp-xls-${detected.kode.toLowerCase().replace('.', '')}`,
        kode: detected.kode || DEFAULT_CODES[indikator],
        indikator,
        skor2026: boundedScore,
        capaianLabel: deriveCapaianLabel(capaianRaw, boundedScore),
        akarMasalah:
          akarRaw ||
          defaultMatch?.akarMasalah ||
          `Evaluasi indikator ${indikator} berdasarkan unggahan Rapor Pendidikan.`,
        prioritasPBD:
          rekomendasiRaw ||
          defaultMatch?.prioritasPBD ||
          `Program penguatan ${indikator} pada RKAS TA 2027.`,
      };

      const existing = parsedMap.get(indikator);
      if (
        !existing ||
        (akarRaw && !existing.akarMasalah) ||
        (rekomendasiRaw && !existing.prioritasPBD)
      ) {
        parsedMap.set(indikator, item);
      }
    }
  }

  if (parsedMap.size === 0) {
    throw new Error(
      'Tidak ditemukan indikator Rapor Pendidikan (A.1 Literasi, A.2 Numerasi, A.3 Karakter, D.1 Kualitas Pembelajaran, D.4 Iklim Keamanan, D.8 Iklim Kebinekaan) pada file yang diunggah.'
    );
  }

  // Return all 6 canonical indicators, prioritizing uploaded values and retaining defaults for any unmentioned ones
  return CANONICAL_ORDER.map((ind) => {
    const uploaded = parsedMap.get(ind);
    if (uploaded) return uploaded;
    const fallback = defaultIndicators.find((d) => d.indikator === ind)!;
    return { ...fallback };
  });
}
