import { BUKU_MIN_PERCENT, KAPITALISASI_PERALATAN_MIN_RP } from '../constants/bosp';
import { RkasItem } from '../types';
import {
  getItemTotal,
  isBottlePressItem,
  isStudentBookPrintingItem,
} from './calculations';

export const EPSON_DS1730_ITEM: RkasItem = {
  id: 'rk-27',
  program: 'Penyediaan Mesin Scanner Ijazah Digital',
  uraian:
    'Pengadaan 1 unit Mesin Scanner Ijazah & Dokumen Epson DS-1730 (ADF/Flatbed)',
  indikatorPBD: 'Kualitas Pembelajaran',
  snpCode: 'SNP-5',
  komponenBOSPId: 9,
  kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
  volume: 1,
  satuan: 'Unit',
  hargaSatuan: 9300000,
  pengusul: 'Fitiani Ida Makhmudah, M.Si',
  catatan:
    'Jadwal: Jul. 1 unit Mesin Scanner Ijazah Epson DS-1730 untuk digitalisasi ijazah, SKL & arsip TKA (Tahap 2).',
};

export function hasEpsonScannerItem(items: RkasItem[]): boolean {
  return items.some((item) => {
    const text = `${item.program} ${item.uraian}`.toLowerCase();
    return text.includes('ds-1730') || (text.includes('scanner') && text.includes('ijazah'));
  });
}

export function hasStudentBookPrinting(items: RkasItem[]): boolean {
  return items.some((item) => isStudentBookPrintingItem(item));
}

export function hasOverpricedBottlePress(items: RkasItem[]): boolean {
  return items.some(
    (item) =>
      isBottlePressItem(item) &&
      item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
  );
}

export function needsBottlePressOrBookAuditFix(
  items: RkasItem[],
  paguReguler = 250480000
): boolean {
  if (items.length === 0) return false;
  if (hasOverpricedBottlePress(items)) return true;
  if (
    items.some((item) => isBottlePressItem(item)) &&
    !hasStudentBookPrinting(items)
  ) {
    return true;
  }

  const bukuTotal = items
    .filter(
      (it) =>
        !isStudentBookPrintingItem(it) &&
        (it.kategoriBelanja === 'Buku Teks/Nonteks' || it.komponenBOSPId === 2)
    )
    .reduce((acc, it) => acc + getItemTotal(it), 0);
  const minBukuRp = Math.ceil((paguReguler * BUKU_MIN_PERCENT) / 100);
  if (paguReguler > 0 && bukuTotal < minBukuRp) return true;

  return items.some((item) => {
    const text = `${item.program} ${item.uraian}`.toLowerCase();
    const isIct =
      text.includes('komputer all-in-one') ||
      text.includes('pc all-in-one') ||
      text.includes('pc aio');
    return isIct && item.komponenBOSPId !== 9;
  });
}

export function isUnmodifiedLegacy26(items: RkasItem[]): boolean {
  return (
    items.length === 26 &&
    !items.some((item) => item.id === 'rk-27') &&
    items.some(
      (item) =>
        item.id === 'rk-4' && item.volume === 20 && item.hargaSatuan === 400000
    ) &&
    items.some((item) => item.id === 'rk-25' && item.hargaSatuan === 7500000)
  );
}

export function isUnmodifiedDefault27WithPackagePress(items: RkasItem[]): boolean {
  return (
    items.length === 27 &&
    hasEpsonScannerItem(items) &&
    items.some(
      (item) =>
        item.id === 'rk-3' && item.volume === 202 && item.hargaSatuan === 65000
    ) &&
    items.some(
      (item) =>
        item.id === 'rk-9' &&
        item.volume === 1 &&
        item.satuan === 'Paket' &&
        item.hargaSatuan === 8500000
    )
  );
}

export function isUnmodifiedBackup9(items: RkasItem[]): boolean {
  return (
    items.length === 9 &&
    !hasEpsonScannerItem(items) &&
    items.some(
      (item) =>
        item.id === 'rk-1' && item.volume === 20 && item.hargaSatuan === 6600000
    ) &&
    items.some(
      (item) =>
        item.id === 'rk-7' && item.volume === 12 && item.hargaSatuan === 1500000
    ) &&
    items.some(
      (item) =>
        item.id === 'rk-9' && item.volume === 4 && item.hargaSatuan === 3250000
    )
  );
}

export function isUnmodifiedBackup11Dec18(items: RkasItem[]): boolean {
  return (
    items.length === 11 &&
    hasEpsonScannerItem(items) &&
    items.some(
      (item) =>
        item.id === 'rk-1' && item.volume === 20 && item.hargaSatuan === 6600000
    ) &&
    items.some(
      (item) =>
        item.id === 'rk-4' && item.volume === 2 && item.hargaSatuan === 500000
    ) &&
    items.some(
      (item) =>
        item.id === 'rk-28' && item.volume === 20 && item.hargaSatuan === 125000
    )
  );
}

export function applyEpsonAndEffectiveEkskulToBackup9(
  items: RkasItem[]
): RkasItem[] {
  const updated: RkasItem[] = items.map((item) => {
    if (item.id === 'rk-7') {
      return {
        ...item,
        volume: 6,
        uraian:
          'Operasional Pembinaan Karakter 7 KAIH, 8 Muatan Adab Al Azhar & Ekstrakurikuler Literasi-Numerasi (6 bulan efektif belajar)',
        catatan:
          'Jadwal: Jan, Apr, Agu, Sep, Okt, Nov. Hapus honor/operasional ekskul pada bulan tidak efektif belajar (Feb-Mar puasa/Idulfitri, Mei ujian, Jun-Jul libur/MPLS, Des ujian/libur).',
        arkasSchedule: { mode: 'auto' },
      };
    }
    if (item.id === 'rk-9') {
      return {
        ...item,
        hargaSatuan: 3190000,
        catatan:
          'Peningkatan kompetensi pedagogik dan pembelajaran aktif guru (efisiensi konsumsi/bahan Rp 240.000 untuk penyeimbangan pagu scanner ijazah).',
      };
    }
    return item;
  });

  if (!hasEpsonScannerItem(updated)) {
    const pengusulIt = items.find((i) => i.id === 'rk-1')?.pengusul ?? 'Tim IT & Operator ARKAS';
    updated.push({
      ...EPSON_DS1730_ITEM,
      pengusul: pengusulIt,
    });
  }

  return updated;
}

/**
 * Applies the audit adjustments requested for:
 * 1) Alat Pengepres Botol scaled to ~Rp 500.000/unit (< Rp 1jt -> 5.1.02.*),
 * 2) Komputer All-in-One grouped cleanly under K-09 (Multimedia Pembelajaran),
 * 3) Ensuring mandatory SIPLah Library Books (5.2.05) reach >= 10% of Pagu, and
 * 4) Adding/updating Cetak Buku Hasil Karya Murid @ Rp 125.000/eks (5.1.02.01.01.0026)
 * while preserving total budget balance (delta = 0).
 */
export function applyAuditBottlePressAndBookAdjustment(
  items: RkasItem[],
  paguReguler = 250480000
): RkasItem[] {
  const beforeTotal = items.reduce((acc, it) => acc + getItemTotal(it), 0);

  // 1. Update bottle press items (>= 1jt) -> Rp 500.000/unit & move ICT All-in-One -> K-09
  const updated = items.map((item) => {
    const text = `${item.program} ${item.uraian}`.toLowerCase();
    const isIctAllInOne =
      text.includes('komputer all-in-one') ||
      text.includes('pc all-in-one') ||
      text.includes('pc aio');

    if (isIctAllInOne && item.komponenBOSPId !== 9) {
      return {
        ...item,
        komponenBOSPId: 9,
      };
    }

    if (
      isBottlePressItem(item) &&
      item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
    ) {
      const nextVol =
        item.satuan.trim().toLowerCase() === 'paket'
          ? Math.max(1, Math.min(5, Math.round(getItemTotal(item) / 500000)))
          : Math.max(1, item.volume);
      return {
        ...item,
        volume: nextVol,
        satuan: 'Unit',
        hargaSatuan: 500000,
        kategoriBelanja: 'Operasional & Pembelajaran' as const,
        uraian: `${item.uraian.replace(/\s*\(@.*?\)/g, '').trim()} (@ Rp 500.000, non-kapitalisasi < Rp 1 jt)`,
        catatan: `Penyesuaian audit: harga satuan alat pengepres botol Rp 500.000 (< Rp 1.000.000 -> Belanja Barang 5.1.02.*). ${
          item.catatan ? item.catatan : ''
        }`.trim(),
      };
    }

    return item;
  });

  // 2. Ensure Buku Perpustakaan SIPLah (5.2.05) >= 10%
  const minBukuRp = Math.ceil((paguReguler * BUKU_MIN_PERCENT) / 100);
  const currentBukuRp = updated
    .filter(
      (it) =>
        !isStudentBookPrintingItem(it) &&
        (it.kategoriBelanja === 'Buku Teks/Nonteks' || it.komponenBOSPId === 2)
    )
    .reduce((acc, it) => acc + getItemTotal(it), 0);

  if (paguReguler > 0 && currentBukuRp < minBukuRp) {
    const libraryBookIdx = updated.findIndex(
      (it) =>
        !isStudentBookPrintingItem(it) &&
        (it.kategoriBelanja === 'Buku Teks/Nonteks' || it.komponenBOSPId === 2)
    );
    if (libraryBookIdx >= 0) {
      const lib = updated[libraryBookIdx];
      const afterPressTotal = updated.reduce((acc, it) => acc + getItemTotal(it), 0);
      const freed = beforeTotal - afterPressTotal;
      const shortfall = minBukuRp - currentBukuRp;
      // Round up to clean Rp 200.000 if freed is enough, else exact shortfall
      const bump =
        freed >= 200000 && shortfall <= 200000
          ? 200000
          : shortfall;
      if (lib.volume === 1) {
        updated[libraryBookIdx] = {
          ...lib,
          hargaSatuan: lib.hargaSatuan + bump,
          catatan: `Penyesuaian audit: pemenuhan batas minimal 10% buku SIPLah (5.2.05). ${
            lib.catatan ? lib.catatan : ''
          }`.trim(),
        };
      }
    }
  }

  // 3. Reinvest remaining freed funds into Cetak Buku Hasil Karya Murid @ Rp 125.000
  const afterLibTotal = updated.reduce((acc, it) => acc + getItemTotal(it), 0);
  const remainingFreed = beforeTotal - afterLibTotal;

  if (!hasStudentBookPrinting(updated) && remainingFreed >= 125000) {
    const bookVol = Math.floor(remainingFreed / 125000);
    const remainder = remainingFreed - bookVol * 125000;
    const pengusulLiterasi =
      updated.find((i) => i.komponenBOSPId === 2)?.pengusul ??
      updated[0]?.pengusul ??
      'Tim Literasi Sekolah';

    // Allocate remainder cleanly to SIPLah library book if single paket exists
    if (remainder > 0) {
      const libIdx = updated.findIndex(
        (it) =>
          !isStudentBookPrintingItem(it) &&
          (it.kategoriBelanja === 'Buku Teks/Nonteks' || it.komponenBOSPId === 2) &&
          it.volume === 1
      );
      if (libIdx >= 0) {
        updated[libIdx] = {
          ...updated[libIdx],
          hargaSatuan: updated[libIdx].hargaSatuan + remainder,
        };
      }
    }

    updated.push({
      id: `rk-${updated.length + 18}`,
      program: 'Program Literasi & Cetak Buku Karya Murid',
      uraian:
        'Cetak buku hasil karya murid (hasil literasi & workshop menulis buku @ Rp 125.000)',
      indikatorPBD: 'Literasi',
      snpCode: 'SNP-2',
      komponenBOSPId: 2,
      kategoriBelanja: 'Operasional & Pembelajaran',
      volume: bookVol,
      satuan: 'Eks',
      hargaSatuan: 125000,
      pengusul: pengusulLiterasi,
      catatan:
        'Jadwal: Nov. Cetak buku karya murid hasil workshop menulis (5.1.02.01.01.0026 Bahan Cetak; tidak dihitung sebagai kuota wajib 10% buku SIPLah 5.2.05).',
    });
  } else if (hasStudentBookPrinting(updated) && remainingFreed !== 0) {
    const idx = updated.findIndex((it) => isStudentBookPrintingItem(it));
    if (idx >= 0) {
      const targetAmount = Math.max(125000, getItemTotal(updated[idx]) + remainingFreed);
      const nextVol = Math.max(1, Math.round(targetAmount / 125000));
      updated[idx] = {
        ...updated[idx],
        volume: nextVol,
        hargaSatuan: 125000,
        kategoriBelanja: 'Operasional & Pembelajaran',
        program: 'Pengembangan Literasi & Cetak Buku Karya Murid',
        uraian:
          'Cetak buku hasil karya murid (hasil literasi & workshop menulis buku @ Rp 125.000)',
      };
    }
  }

  return updated;
}

export function upgradeCachedRkasIfLegacy(
  items: RkasItem[],
  officialDefaults: RkasItem[]
): RkasItem[] {
  if (isUnmodifiedLegacy26(items)) {
    const scheduleById = new Map(
      items
        .filter((i) => i.arkasSchedule && i.arkasSchedule.mode !== 'auto')
        .map((i) => [i.id, i.arkasSchedule])
    );
    return officialDefaults.map((def) => {
      if (
        def.id === 'rk-3' ||
        def.id === 'rk-4' ||
        def.id === 'rk-9' ||
        def.id === 'rk-13' ||
        def.id === 'rk-25' ||
        def.id === 'rk-27'
      ) {
        return def;
      }
      const savedSched = scheduleById.get(def.id);
      return savedSched ? { ...def, arkasSchedule: savedSched } : def;
    });
  }

  if (isUnmodifiedDefault27WithPackagePress(items)) {
    const scheduleById = new Map(
      items
        .filter((i) => i.arkasSchedule && i.arkasSchedule.mode !== 'auto')
        .map((i) => [i.id, i.arkasSchedule])
    );
    return officialDefaults.map((def) => {
      if (def.id === 'rk-3' || def.id === 'rk-9') {
        return def;
      }
      const savedSched = scheduleById.get(def.id);
      return savedSched ? { ...def, arkasSchedule: savedSched } : def;
    });
  }

  if (isUnmodifiedBackup9(items)) {
    return applyEpsonAndEffectiveEkskulToBackup9(items);
  }

  if (isUnmodifiedBackup11Dec18(items)) {
    const scheduleById = new Map(
      items
        .filter((i) => i.arkasSchedule && i.arkasSchedule.mode !== 'auto')
        .map((i) => [i.id, i.arkasSchedule])
    );
    return items.map((item) => {
      const savedSched = scheduleById.get(item.id);
      if (item.id === 'rk-1') {
        const next: RkasItem = {
          ...item,
          volume: 15,
          uraian:
            'Pengadaan 15 unit Komputer All-in-One untuk Pelaksanaan Tes Kemampuan Akademik (TKA) & Asesmen Digital',
          catatan:
            'Klasifikasi sarana pendukung asesmen TKA & penguatan numerasi (15 unit @ Rp 6.600.000 = Rp 99.000.000 pada K-09 Multimedia Pembelajaran).',
        };
        return savedSched ? { ...next, arkasSchedule: savedSched } : next;
      }
      if (item.id === 'rk-2') {
        const next: RkasItem = {
          ...item,
          hargaSatuan: 28960000,
          catatan:
            'Pemenuhan wajib minimal 10% buku SIPLah 5.2.05 (Rp 28.960.000 / 11,56% dari pagu reguler) sebagai entri tersendiri sesuai ketentuan Permendikdasmen 8/2026.',
        };
        return savedSched ? { ...next, arkasSchedule: savedSched } : next;
      }
      if (item.id === 'rk-4') {
        const next: RkasItem = {
          ...item,
          volume: 10,
          uraian:
            'Pengadaan 10 unit Alat Pengepres Botol Plastik (Bottle Press) Program Adiwiyata (@ Rp 500.000, non-kapitalisasi < Rp 1 jt)',
          catatan:
            'Penyesuaian audit: 10 unit alat pengepres botol plastik @ Rp 500.000 (< Rp 1.000.000 -> Belanja Barang 5.1.02.*). Sarana pengolahan sampah botol plastik bank sampah sekolah.',
        };
        return savedSched ? { ...next, arkasSchedule: savedSched } : next;
      }
      if (item.id === 'rk-9') {
        const next: RkasItem = {
          ...item,
          hargaSatuan: 3250000,
          catatan:
            'Peningkatan kompetensi pedagogik dan pembelajaran aktif guru (4 kegiatan @ Rp 3.250.000 = Rp 13.000.000).',
        };
        return savedSched ? { ...next, arkasSchedule: savedSched } : next;
      }
      if (item.id === 'rk-28') {
        const next: RkasItem = {
          ...item,
          volume: 220,
          uraian:
            'Cetak buku hasil karya murid 220 eks (hasil literasi & workshop menulis buku @ Rp 125.000)',
          catatan:
            'Jadwal: Nov. Cetak 220 eks buku karya murid hasil workshop menulis (5.1.02.01.01.0026 Bahan Cetak; tidak dihitung sebagai kuota wajib 10% buku SIPLah 5.2.05).',
        };
        return savedSched ? { ...next, arkasSchedule: savedSched } : next;
      }
      return item;
    });
  }

  return items;
}
