import {
  BUKU_MIN_PERCENT,
  KAPITALISASI_PERALATAN_MIN_RP,
  PEMELIHARAAN_MAX_PERCENT,
  SWASTA_HONORARIUM_MAX_PERCENT,
  TAHAP1_DISBURSEMENT_MAX_PERCENT,
  TAHAP1_MIN_REALIZATION_PERCENT,
} from '../constants/bosp';
import { AppState } from '../types';
import { buildArkasMonthlyWorksheet } from './arkasWorksheet';
import {
  computeRkasSummary,
  formatRupiah,
  isBottlePressItem,
  isStaffBendahara,
  isStudentBookPrintingItem,
  validateRkasCompliance,
} from './calculations';

export type JuknisCheckStatus = 'pass' | 'warn' | 'fail';

export interface JuknisAuditCheck {
  id: string;
  pasal: string;
  aspek: string;
  status: JuknisCheckStatus;
  nilaiAktual: string;
  ambangBatas: string;
  catatan: string;
}

export interface JuknisComplianceReport {
  regulasi: string;
  overallCompliant: boolean;
  passCount: number;
  warnCount: number;
  failCount: number;
  totalChecks: number;
  tahap1Percent: number;
  tahap2Percent: number;
  tahap1MinRealizationTarget: number;
  checks: JuknisAuditCheck[];
}

export function evaluateJuknisCompliance(
  state: AppState
): JuknisComplianceReport {
  const summary = computeRkasSummary(state);
  const worksheet = buildArkasMonthlyWorksheet(state);
  const alerts = validateRkasCompliance(state);

  const pagu = summary.totalPaguReguler;
  const danaTersedia = summary.totalDanaTersedia;

  const minBukuRp = Math.ceil((pagu * BUKU_MIN_PERCENT) / 100);
  const maxPemeliharaanRp = Math.floor((pagu * PEMELIHARAAN_MAX_PERCENT) / 100);
  const maxHonorRp = Math.floor((pagu * SWASTA_HONORARIUM_MAX_PERCENT) / 100);

  const tahap1Percent =
    danaTersedia > 0 ? (worksheet.tahap1Total / danaTersedia) * 100 : 0;
  const tahap2Percent =
    danaTersedia > 0 ? (worksheet.tahap2Total / danaTersedia) * 100 : 0;

  // Pasal 58 ayat 2: syarat salur Tahap 2 minimal realisasi 50% dari penyaluran Tahap 1
  const tahap1MinRealizationTarget = Math.ceil(
    (worksheet.tahap1Cap * TAHAP1_MIN_REALIZATION_PERCENT) / 100
  );
  const tahap1RealizationRatio =
    worksheet.tahap1Cap > 0
      ? (worksheet.tahap1Total / worksheet.tahap1Cap) * 100
      : 0;

  // Cek ketepatan kode rekening belanja modal (>= Rp 1 jt), barang (< Rp 1 jt), cetak buku karya murid & K-09
  const modalMisclassified: string[] = [];
  const overCapitalized: string[] = [];
  const studentBookMisclassified: string[] = [];
  const componentMisclassified: string[] = [];
  const bundledPressWarnings: string[] = [];
  for (const row of worksheet.itemMatrix) {
    const text = `${row.item.program} ${row.item.uraian}`.toLowerCase();
    const isDurableEquipment =
      row.item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP &&
      (text.includes('komputer') ||
        text.includes('all-in-one') ||
        text.includes('laptop') ||
        text.includes('printer') ||
        (text.includes('scanner') && !text.includes('digitalisasi scanner')) ||
        text.includes('pencacah') ||
        text.includes('shredder') ||
        text.includes('sound') ||
        text.includes('gitar') ||
        text.includes('matras') ||
        isBottlePressItem(row.item));

    if (isDurableEquipment && !row.mapping.rekeningBelanja.startsWith('5.2.02.')) {
      modalMisclassified.push(row.item.program);
    }

    if (
      row.item.hargaSatuan > 0 &&
      row.item.hargaSatuan < KAPITALISASI_PERALATAN_MIN_RP &&
      row.mapping.rekeningBelanja.startsWith('5.2.02.')
    ) {
      overCapitalized.push(row.item.program);
    }

    if (
      isStudentBookPrintingItem(row.item) &&
      row.mapping.rekeningBelanja.startsWith('5.2.05.')
    ) {
      studentBookMisclassified.push(row.item.program);
    }

    if (
      isBottlePressItem(row.item) &&
      row.item.satuan.trim().toLowerCase() === 'paket' &&
      row.item.hargaSatuan >= KAPITALISASI_PERALATAN_MIN_RP
    ) {
      bundledPressWarnings.push(
        `${row.item.program} (satuan "Paket" >= Rp 1 jt; rinci per unit ~Rp 500.000 ke 5.1.02.*)`
      );
    }

    const isMultimediaIct =
      text.includes('komputer all-in-one') ||
      text.includes('pc all-in-one') ||
      text.includes('pc aio') ||
      text.includes('laptop') ||
      text.includes('printer') ||
      (text.includes('scanner') && !text.includes('digitalisasi scanner'));
    if (isMultimediaIct && row.item.komponenBOSPId !== 9) {
      componentMisclassified.push(row.item.program);
    }
  }

  const prohibitedAlerts = alerts.filter((a) =>
    a.id.startsWith('prohibited-')
  );
  const notulisValid =
    Boolean(state.meeting.notulisId) &&
    !isStaffBendahara(state, state.meeting.notulisId);

  const checks: JuknisAuditCheck[] = [
    {
      id: 'neraca-berimbang',
      pasal: 'Kertas Kerja ARKAS 4.3.0',
      aspek: 'Keseimbangan Pagu RKAS & Pemetaan 12 Bulan',
      status:
        summary.selisihAnggaran === 0 && worksheet.totalBelumDianggarkan === 0
          ? 'pass'
          : 'fail',
      nilaiAktual: `RKAS ${formatRupiah(summary.totalBelanjaRkas)} · ARKAS ${formatRupiah(
        worksheet.totalSudahDianggarkan
      )} (Selisih ${formatRupiah(summary.selisihAnggaran)})`,
      ambangBatas: `Sama persis dengan Dana Tersedia (${formatRupiah(
        danaTersedia
      )})`,
      catatan:
        summary.selisihAnggaran === 0 && worksheet.totalBelumDianggarkan === 0
          ? '100% anggaran RKAS berimbang dengan Pagu dan seluruh volume terdistribusi bersih ke bulan Januari–Desember.'
          : 'Terdapat selisih anggaran atau item RKAS belum terpetakan ke bulan ARKAS.',
    },
    {
      id: 'honorarium-max-40',
      pasal: 'Permendikdasmen 8/2026 (Honorarium Swasta)',
      aspek: 'Batas Maksimal Honorarium PTK Non-ASN (K-12)',
      status:
        summary.honorariumPercent > SWASTA_HONORARIUM_MAX_PERCENT
          ? 'fail'
          : summary.honorariumPercent > 35
            ? 'warn'
            : 'pass',
      nilaiAktual: `${summary.honorariumPercent.toFixed(2)}% (${formatRupiah(
        summary.honorariumTotal
      )})`,
      ambangBatas: `Maksimal ${SWASTA_HONORARIUM_MAX_PERCENT}% (${formatRupiah(
        maxHonorRp
      )})`,
      catatan:
        summary.honorariumPercent <= SWASTA_HONORARIUM_MAX_PERCENT
          ? 'Patuh batas maksimal 40% sekolah swasta (jasa pembina ekskul K-03 & narasumber K-06 dihitung terpisah sesuai ketentuan).'
          : 'Melebihi batas maksimal 40% untuk sekolah swasta; kurangi beban honorarium K-12 ke dana Yayasan.',
    },
    {
      id: 'buku-min-10',
      pasal: 'Permendikdasmen 8/2026 (Pengembangan Perpustakaan)',
      aspek: 'Kewajiban Minimal Buku Teks/Nonteks (K-02)',
      status:
        pagu > 0 && summary.bukuPercent < BUKU_MIN_PERCENT ? 'fail' : 'pass',
      nilaiAktual: `${summary.bukuPercent.toFixed(2)}% (${formatRupiah(
        summary.bukuTotal
      )})`,
      ambangBatas: `Minimal ${BUKU_MIN_PERCENT}% (${formatRupiah(minBukuRp)})`,
      catatan:
        pagu > 0 && summary.bukuPercent < BUKU_MIN_PERCENT
          ? `Kurang ${formatRupiah(
              Math.max(0, minBukuRp - summary.bukuTotal)
            )} dari ambang wajib minimal 10% pengadaan buku teks/nonteks (5.2.05).`
          : 'Memenuhi kewajiban minimal 10% Belanja Modal Buku Perpustakaan (5.2.05) melalui katalog resmi Kemendikdasmen/SIPLah (cetak buku karya murid 5.1.02.01.01.0026 dihitung terpisah).',
    },
    {
      id: 'pemeliharaan-max-20',
      pasal: 'Permendikdasmen 8/2026 (Pemeliharaan Sarpras)',
      aspek: 'Batas Maksimal Pemeliharaan Sarpras (K-08)',
      status:
        pagu > 0 && summary.pemeliharaanPercent > PEMELIHARAAN_MAX_PERCENT
          ? 'fail'
          : summary.pemeliharaanPercent > 19
            ? 'warn'
            : 'pass',
      nilaiAktual: `${summary.pemeliharaanPercent.toFixed(2)}% (${formatRupiah(
        summary.pemeliharaanTotal
      )})`,
      ambangBatas: `Maksimal ${PEMELIHARAAN_MAX_PERCENT}% (${formatRupiah(
        maxPemeliharaanRp
      )})`,
      catatan:
        summary.pemeliharaanPercent <= PEMELIHARAAN_MAX_PERCENT
          ? 'Di bawah plafon 20%; pastikan seluruh pekerjaan hanya pemeliharaan ringan non-struktural (rehab sedang/berat dilarang).'
          : 'Melebihi batas maksimal 20% pemeliharaan sarpras.',
    },
    {
      id: 'tahap1-plafon-50',
      pasal: 'Pasal 56 & Penyaluran Tahap 1',
      aspek: 'Plafon Penganggaran Kertas Kerja Tahap 1 (Jan–Jun)',
      status: worksheet.isTahap1Compliant ? 'pass' : 'fail',
      nilaiAktual: `${tahap1Percent.toFixed(2)}% (${formatRupiah(
        worksheet.tahap1Total
      )}) · Tahap 2: ${tahap2Percent.toFixed(2)}%`,
      ambangBatas: `Maksimal ${TAHAP1_DISBURSEMENT_MAX_PERCENT}% (${formatRupiah(
        worksheet.tahap1Cap
      )})`,
      catatan: worksheet.isTahap1Compliant
        ? 'Rencana belanja Jan–Jun tidak melampaui plafon kas masuk Tahap 1 (50%).'
        : `Melebihi plafon Tahap 1 sebesar ${formatRupiah(
            worksheet.tahap1Total - worksheet.tahap1Cap
          )}; pindahkan sebagian item ke Jul–Des.`,
    },
    {
      id: 'tahap1-realisasi-min-50',
      pasal: 'Pasal 58 ayat (2) Permendikdasmen 8/2026',
      aspek: 'Syarat Penyaluran Tahap 2 (Min. 50% Realisasi Tahap 1)',
      status:
        worksheet.tahap1Total >= tahap1MinRealizationTarget ? 'pass' : 'warn',
      nilaiAktual: `${tahap1RealizationRatio.toFixed(
        1
      )}% dari dana Tahap 1 (${formatRupiah(worksheet.tahap1Total)})`,
      ambangBatas: `Minimal ${TAHAP1_MIN_REALIZATION_PERCENT}% dana Tahap 1 (${formatRupiah(
        tahap1MinRealizationTarget
      )}) s.d. 31 Juli`,
      catatan:
        worksheet.tahap1Total >= tahap1MinRealizationTarget
          ? 'Porsi belanja Jan–Jun memadai untuk memenuhi syarat realisasi >= 50% dana Tahap 1 sebelum batas lapor 31 Juli.'
          : 'Rencana belanja Jan–Jun kurang dari 50% plafon Tahap 1; berisiko menghambat syarat salur Tahap 2.',
    },
    {
      id: 'rekening-klasifikasi-arkas',
      pasal: 'ARKAS 4.3.0 & Kebijakan Kapitalisasi BMD',
      aspek: 'Ketepatan Kode Rekening Belanja Modal (5.2.02), Bahan (< Rp 1 Jt) & K-09',
      status:
        modalMisclassified.length > 0 ||
        overCapitalized.length > 0 ||
        studentBookMisclassified.length > 0
          ? 'fail'
          : componentMisclassified.length > 0 || bundledPressWarnings.length > 0
            ? 'warn'
            : 'pass',
      nilaiAktual:
        modalMisclassified.length === 0 &&
        overCapitalized.length === 0 &&
        studentBookMisclassified.length === 0 &&
        componentMisclassified.length === 0 &&
        bundledPressWarnings.length === 0
          ? 'Aset >= Rp 1 jt pada 5.2.02.*, Alat < Rp 1 jt pada 5.1.02.*, ICT/Audio K-09'
          : `${modalMisclassified.length + overCapitalized.length + studentBookMisclassified.length} kesalahan rekening & ${
              componentMisclassified.length + bundledPressWarnings.length
            } komponen/rincian perlu penyesuaian`,
      ambangBatas: 'Aset >= Rp 1 jt wajib 5.2.02.*; Alat < Rp 1 jt pada 5.1.02.*; ICT K-09',
      catatan:
        modalMisclassified.length === 0 &&
        overCapitalized.length === 0 &&
        studentBookMisclassified.length === 0 &&
        componentMisclassified.length === 0 &&
        bundledPressWarnings.length === 0
          ? 'Klasifikasi Belanja Modal Peralatan/Mesin/Audio >= Rp 1 jt (5.2.02), Buku SIPLah (5.2.05), dan Alat Praktik/Olahraga/Seni < Rp 1 jt (5.1.02) sudah patuh.'
          : `Periksa item: ${[
              ...modalMisclassified,
              ...overCapitalized,
              ...studentBookMisclassified,
              ...componentMisclassified,
              ...bundledPressWarnings,
            ].join(', ')}.`,
    },
    {
      id: 'larangan-dan-tata-kelola',
      pasal: 'Pasal 66 & Tata Kelola PBD',
      aspek: 'Bebas Belanja Terlarang, Pemisahan Tugas & Status Sisa Dana',
      status:
        prohibitedAlerts.length > 0 || !notulisValid
          ? 'fail'
          : !state.sisaDana2026.sudahDibahasDalamRapat
            ? 'warn'
            : 'pass',
      nilaiAktual: `${prohibitedAlerts.length} larangan · Notulis ${
        notulisValid ? 'Guru (Sah)' : 'Tidak Valid'
      }`,
      ambangBatas: '0 larangan Juknis, Notulis bukan Bendahara, Sisa Dana dibahas',
      catatan:
        prohibitedAlerts.length === 0 &&
        notulisValid &&
        state.sisaDana2026.sudahDibahasDalamRapat
          ? 'Bebas belanja terlarang (wisata/bangun baru/rehab berat/THR), segregasi notulis sah, dan status Penerima Perdana Nihil Rp 0 telah disahkan.'
          : 'Terdapat catatan pada larangan belanja, penunjukan notulis, atau konfirmasi sisa dana.',
    },
  ];

  const passCount = checks.filter((c) => c.status === 'pass').length;
  const warnCount = checks.filter((c) => c.status === 'warn').length;
  const failCount = checks.filter((c) => c.status === 'fail').length;

  return {
    regulasi: 'Permendikdasmen Nomor 8 Tahun 2026 & ARKAS 4.3.0',
    overallCompliant: failCount === 0,
    passCount,
    warnCount,
    failCount,
    totalChecks: checks.length,
    tahap1Percent,
    tahap2Percent,
    tahap1MinRealizationTarget,
    checks,
  };
}
