import {
  BOSP_COMPONENTS,
  BUKU_MIN_PERCENT,
  INDIKATOR_PBD_LIST,
  PEMELIHARAAN_MAX_PERCENT,
  PROHIBITED_JUKNIS_KEYWORDS,
  SNP_STANDARDS,
  SWASTA_HONORARIUM_MAX_PERCENT,
} from '../constants/bosp';
import {
  AppState,
  AuditCheckItem,
  ChecklistManualConfirmation,
  DocumentStatusInfo,
  IndikatorPBD,
  RkasItem,
  ValidationAlert,
} from '../types';
import {
  computeRkjmProjection,
  computeRktMatrix,
  validateStrategicPlanReadiness,
} from './strategicPlan';

export interface PerdanaChecklistItem {
  key: keyof ChecklistManualConfirmation;
  label: string;
  detail: string;
}

export interface RkasSummary {
  totalPaguReguler: number;
  totalSisaDana2026: number;
  totalDanaTersedia: number;
  totalBelanjaRkas: number;
  selisihAnggaran: number;
  honorariumTotal: number;
  honorariumPercent: number;
  bukuTotal: number;
  bukuPercent: number;
  pemeliharaanTotal: number;
  pemeliharaanPercent: number;
  sarprasAsesmenTotal: number;
  operasionalTotal: number;
  componentBreakdown: Array<{
    id: number;
    code: string;
    name: string;
    shortName: string;
    total: number;
    percentOfTotal: number;
  }>;
  snpBreakdown: Array<{
    code: string;
    name: string;
    total: number;
  }>;
  pbdBreakdown: Array<{
    indikator: IndikatorPBD;
    total: number;
    count: number;
  }>;
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
}

const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalIndonesia(
  isoDate: string,
  includeDay = false
): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  const formatted = `${day} ${BULAN_ID[dateObj.getMonth()]} ${year}`;
  if (!includeDay) return formatted;
  return `${HARI_ID[dateObj.getDay()]}, ${formatted}`;
}

export function getItemTotal(item: Pick<RkasItem, 'volume' | 'hargaSatuan'>): number {
  const vol = Number.isFinite(item.volume) ? Math.max(0, item.volume) : 0;
  const price = Number.isFinite(item.hargaSatuan) ? Math.max(0, item.hargaSatuan) : 0;
  return Math.round(vol * price);
}

export function getItemStageSplit(
  item: Pick<RkasItem, 'volume' | 'hargaSatuan'>
): { total: number; tahap1: number; tahap2: number } {
  const total = getItemTotal(item);
  const tahap1 = Math.round(total / 2);
  const tahap2 = total - tahap1;
  return { total, tahap1, tahap2 };
}

export function isStudentBookPrintingItem(
  item: Pick<RkasItem, 'program' | 'uraian'>
): boolean {
  const text = `${item.program} ${item.uraian}`.toLowerCase();
  return (
    text.includes('karya murid') ||
    text.includes('karya tulis') ||
    text.includes('antologi') ||
    text.includes('workshop menulis') ||
    (text.includes('cetak buku') &&
      !text.includes('siplah') &&
      !text.includes('perpustakaan')) ||
    (text.includes('pencetakan') && text.includes('buku'))
  );
}

export function isBottlePressItem(
  item: Pick<RkasItem, 'program' | 'uraian'>
): boolean {
  const text = `${item.program} ${item.uraian}`.toLowerCase();
  return text.includes('pengepres') || text.includes('bottle press');
}

export function isStaffBendahara(state: AppState, staffId: string): boolean {
  const staff = state.staff.find((s) => s.id === staffId);
  if (!staff) return false;
  return (
    staff.isBendahara ||
    staff.unsur === 'Bendahara BOSP' ||
    staff.jabatan.toLowerCase().includes('bendahara')
  );
}

export function computeRkasSummary(state: AppState): RkasSummary {
  const totalPaguReguler = Math.max(0, state.school.paguBospReguler || 0);
  const totalSisaDana2026 =
    Math.max(0, state.sisaDana2026.sisaPaguRekening || 0) +
    Math.max(0, state.sisaDana2026.bungaJasaGiro || 0);
  const totalDanaTersedia = totalPaguReguler + totalSisaDana2026;

  let totalBelanjaRkas = 0;
  let honorariumTotal = 0;
  let bukuTotal = 0;
  let pemeliharaanTotal = 0;
  let sarprasAsesmenTotal = 0;
  let operasionalTotal = 0;

  const compTotals = new Map<number, number>();
  const snpTotals = new Map<string, number>();
  const pbdTotals = new Map<IndikatorPBD, { total: number; count: number }>();

  for (const item of state.rkasItems) {
    const subtotal = getItemTotal(item);
    totalBelanjaRkas += subtotal;

    if (item.komponenBOSPId === 8) {
      pemeliharaanTotal += subtotal;
    }

    if (item.kategoriBelanja === 'Honorarium Non-ASN' || item.komponenBOSPId === 12) {
      honorariumTotal += subtotal;
    } else if (
      !isStudentBookPrintingItem(item) &&
      (item.kategoriBelanja === 'Buku Teks/Nonteks' || item.komponenBOSPId === 2)
    ) {
      bukuTotal += subtotal;
    } else if (
      item.kategoriBelanja === 'Pemeliharaan Sarpras & Asesmen' ||
      item.komponenBOSPId === 4 ||
      item.komponenBOSPId === 8 ||
      item.komponenBOSPId === 9
    ) {
      sarprasAsesmenTotal += subtotal;
    } else {
      operasionalTotal += subtotal;
    }

    compTotals.set(
      item.komponenBOSPId,
      (compTotals.get(item.komponenBOSPId) ?? 0) + subtotal
    );
    snpTotals.set(item.snpCode, (snpTotals.get(item.snpCode) ?? 0) + subtotal);
    const prevPbd = pbdTotals.get(item.indikatorPBD) ?? { total: 0, count: 0 };
    pbdTotals.set(item.indikatorPBD, {
      total: prevPbd.total + subtotal,
      count: prevPbd.count + 1,
    });
  }

  const honorariumPercent =
    totalPaguReguler > 0 ? (honorariumTotal / totalPaguReguler) * 100 : 0;
  const bukuPercent =
    totalPaguReguler > 0 ? (bukuTotal / totalPaguReguler) * 100 : 0;
  const pemeliharaanPercent =
    totalPaguReguler > 0 ? (pemeliharaanTotal / totalPaguReguler) * 100 : 0;

  const componentBreakdown = BOSP_COMPONENTS.map((comp) => {
    const total = compTotals.get(comp.id) ?? 0;
    return {
      id: comp.id,
      code: comp.code,
      name: comp.name,
      shortName: comp.shortName,
      total,
      percentOfTotal: totalBelanjaRkas > 0 ? (total / totalBelanjaRkas) * 100 : 0,
    };
  });

  const snpBreakdown = SNP_STANDARDS.map((snp) => ({
    code: snp.code,
    name: snp.name,
    total: snpTotals.get(snp.code) ?? 0,
  }));

  const pbdBreakdown = INDIKATOR_PBD_LIST.map((indikator) => {
    const entry = pbdTotals.get(indikator) ?? { total: 0, count: 0 };
    return {
      indikator,
      total: entry.total,
      count: entry.count,
    };
  });

  return {
    totalPaguReguler,
    totalSisaDana2026,
    totalDanaTersedia,
    totalBelanjaRkas,
    selisihAnggaran: totalDanaTersedia - totalBelanjaRkas,
    honorariumTotal,
    honorariumPercent,
    bukuTotal,
    bukuPercent,
    pemeliharaanTotal,
    pemeliharaanPercent,
    sarprasAsesmenTotal,
    operasionalTotal,
    componentBreakdown,
    snpBreakdown,
    pbdBreakdown,
  };
}

export function getPerdanaChecklistItems(
  state: AppState
): PerdanaChecklistItem[] {
  return [
    {
      key: 'dapodikSinkronCutoff',
      label: `Data peserta didik pada Dapodik telah sinkron sebelum batas cut-off (${state.school.jumlahSiswaCutoff} siswa).`,
      detail: `Estimasi dasar pagu BOSP Reguler TA 2027: ${state.school.jumlahSiswaCutoff} siswa × ${formatRupiah(
        state.school.tarifSatuanSiswa
      )}.`,
    },
    {
      key: 'rekeningGiroAktif',
      label: `Rekening Giro Satuan Pendidikan atas nama ${state.school.namaSekolah} telah aktif dan terdaftar di Dinas Pendidikan Kota Bekasi.`,
      detail: 'Wajib aktif sebelum penyaluran BOSP Tahap 1 TA 2027.',
    },
    {
      key: 'skTimBospTerbit',
      label: `SK Kepala Sekolah tentang Tim Manajemen BOSP Sekolah ${state.school.tahunAnggaran} telah diterbitkan.`,
      detail: `Memuat Penanggung Jawab (${state.school.kepalaSekolah}), Bendahara BOSP (${state.school.bendaharaBosp}), dan Operator ARKAS.`,
    },
    {
      key: 'rapatPerdanaYwamTerlaksana',
      label:
        'Rapat Penetapan RKAS Perdana bersama Komite Sekolah dan Yayasan Waqaf Al Muhajirien Jakapermai (YWAM) telah dilaksanakan.',
      detail:
        'Dibuktikan melalui Undangan, Daftar Hadir, Notulen, Berita Acara, dan Draf RKAS TA 2027.',
    },
    {
      key: 'akunSiplahArkasCoretaxAktif',
      label:
        'Akun SIPLah Kemendikdasmen, ARKAS 4.3.0, dan Coretax/NPWP Sekolah sudah aktif serta terverifikasi.',
      detail:
        'Wajib untuk pengadaan barang/jasa lewat mitra resmi SIPLah (PMK 58) dan penerbitan kode billing PPh/PPN pajak belanja.',
    },
    {
      key: 'cmsGiroSpesimenAktif',
      label:
        'Aktivasi CMS / Internet Banking Rekening Giro BOSP dan spesimen tanda tangan ganda (Kepala Sekolah + Bendahara) telah tuntas.',
      detail:
        'Memungkinkan pembayaran non-tunai langsung dari rekening sekolah sebelum pencairan BOSP Tahap 1.',
    },
    {
      key: 'baPemisahanDanaYwam',
      label:
        'Berita Acara pemisahan sumber dana BOSP Reguler vs Yayasan (YWAM) & Jammiyah (anti-double funding) telah ditandatangani.',
      detail:
        'Menegaskan pos non-BOSP terpisah pembukuan, kuitansi, dan rekeningnya dari pagu BOSP Reguler TA 2027.',
    },
    {
      key: 'labelKibStempelMeteraiSiap',
      label:
        'Perlengkapan administrasi BOSP siap: stiker label inventaris KIB B/E, cap perpustakaan, stempel ber-NPSN, ordner SPJ, dan stok meterai Rp 10.000.',
      detail:
        'Untuk penandaan aset modal (PC AIO, Scanner DS-1730, Alat Pengepres Botol), buku SIPLah, serta kuitansi bernilai di atas Rp 5 juta.',
    },
    {
      key: 'papanTransparansiLabTkaSiap',
      label:
        'Papan Transparansi Publik BOSP (RKAS/K7) terpasang dan kesiapan teknis Lab Komputer TKA/ANBK telah dicek.',
      detail:
        'Meliputi papan informasi publik sekolah serta pengecekan kestabilan daya listrik/UPS, jaringan LAN, dan tata ruang Lab.',
    },
  ];
}

export function validateRkasCompliance(state: AppState): ValidationAlert[] {
  const alerts: ValidationAlert[] = [];
  const summary = computeRkasSummary(state);

  // 1. Segregation of duties: Notulis cannot be Bendahara BOSP
  if (
    !state.meeting.notulisId ||
    isStaffBendahara(state, state.meeting.notulisId) ||
    state.meeting.notulisNama.toLowerCase() ===
      state.school.bendaharaBosp.toLowerCase()
  ) {
    alerts.push({
      id: 'segregation-notulis',
      severity: 'error',
      title: 'Pelanggaran Pemisahan Tugas (Notulis Rapat)',
      message:
        'Notulis Rapat RKAS wajib berasal dari unsur Guru yang ditunjuk dan dilarang dijabat oleh Bendahara BOSP demi objektivitas audit pengawas.',
      targetModule: 'master',
    });
  }

  // 2. Honorarium limit for Private School (max 40% of Pagu BOSP Reguler per Permendikdasmen 8/2026)
  if (summary.honorariumPercent > SWASTA_HONORARIUM_MAX_PERCENT) {
    alerts.push({
      id: 'honorarium-over',
      severity: 'error',
      title: `Honorarium Non-ASN Melebihi Batas Maksimal Juknis (${SWASTA_HONORARIUM_MAX_PERCENT}%)`,
      message: `Total honorarium Non-ASN saat ini ${summary.honorariumPercent.toFixed(
        2
      )}% (${formatRupiah(
        summary.honorariumTotal
      )}) dari pagu BOSP Reguler. Sesuai Permendikdasmen No. 8 Tahun 2026 untuk sekolah swasta, maksimal ${SWASTA_HONORARIUM_MAX_PERCENT}%.`,
      targetModule: 'master',
    });
  } else if (summary.honorariumPercent > 35) {
    alerts.push({
      id: 'honorarium-near',
      severity: 'warning',
      title: `Proporsi Honorarium Non-ASN Mendekati Batas ${SWASTA_HONORARIUM_MAX_PERCENT}%`,
      message: `Alokasi honorarium berada di angka ${summary.honorariumPercent.toFixed(
        2
      )}%. Pastikan seluruh penerima tercatat di Dapodik dan memiliki SK Yayasan.`,
      targetModule: 'master',
    });
  }

  // 3. Mandatory Book / Library allocation (min 10% per Permendikdasmen 8/2026)
  const minBukuRupiah = Math.ceil((summary.totalPaguReguler * BUKU_MIN_PERCENT) / 100);
  if (summary.bukuTotal <= 0) {
    alerts.push({
      id: 'buku-missing',
      severity: 'error',
      title: `Belum Ada Alokasi Buku Perpustakaan (Wajib Minimal ${BUKU_MIN_PERCENT}%)`,
      message: `Permendikdasmen No. 8 Tahun 2026 mewajibkan alokasi pengembangan perpustakaan/buku paling sedikit ${BUKU_MIN_PERCENT}% dari pagu reguler (${formatRupiah(
        minBukuRupiah
      )}).`,
      targetModule: 'master',
    });
  } else if (summary.totalPaguReguler > 0 && summary.bukuPercent < BUKU_MIN_PERCENT) {
    const kekurangan = Math.max(0, minBukuRupiah - summary.bukuTotal);
    alerts.push({
      id: 'buku-under-10',
      severity: 'error',
      title: `Alokasi Buku (K-02) di Bawah Batas Wajib Minimal ${BUKU_MIN_PERCENT}%`,
      message: `Alokasi buku saat ini ${summary.bukuPercent.toFixed(
        2
      )}% (${formatRupiah(summary.bukuTotal)}), kurang ${formatRupiah(
        kekurangan
      )} dari batas wajib minimal ${BUKU_MIN_PERCENT}% (${formatRupiah(
        minBukuRupiah
      )}) sesuai Permendikdasmen No. 8 Tahun 2026.`,
      targetModule: 'master',
    });
  }

  // 4. Maintenance Sarpras (K-08 max 20% per Permendikdasmen 8/2026) & Assessment check
  const maxPemeliharaanRupiah = Math.floor(
    (summary.totalPaguReguler * PEMELIHARAAN_MAX_PERCENT) / 100
  );
  if (
    summary.totalPaguReguler > 0 &&
    summary.pemeliharaanPercent > PEMELIHARAAN_MAX_PERCENT
  ) {
    alerts.push({
      id: 'pemeliharaan-over-20',
      severity: 'error',
      title: `Pemeliharaan Sarpras (K-08) Melebihi Batas Maksimal ${PEMELIHARAAN_MAX_PERCENT}%`,
      message: `Total Komponen 8 saat ini ${summary.pemeliharaanPercent.toFixed(
        2
      )}% (${formatRupiah(summary.pemeliharaanTotal)}), melampaui batas maksimal ${PEMELIHARAAN_MAX_PERCENT}% (${formatRupiah(
        maxPemeliharaanRupiah
      )}) sesuai Permendikdasmen No. 8 Tahun 2026.`,
      targetModule: 'master',
    });
  } else if (summary.pemeliharaanPercent > 19) {
    alerts.push({
      id: 'pemeliharaan-near-20',
      severity: 'info',
      title: `Porsi Pemeliharaan Sarpras (K-08) ${summary.pemeliharaanPercent.toFixed(
        2
      )}% Mendekati Plafon ${PEMELIHARAAN_MAX_PERCENT}%`,
      message: `Saat ini ${formatRupiah(
        summary.pemeliharaanTotal
      )} dari batas maksimal ${formatRupiah(
        maxPemeliharaanRupiah
      )}. Pastikan seluruh rincian merupakan pemeliharaan ringan non-struktural.`,
      targetModule: 'master',
    });
  }

  if (summary.sarprasAsesmenTotal <= 0) {
    alerts.push({
      id: 'sarpras-missing',
      severity: 'warning',
      title: 'Belum Ada Alokasi Pemeliharaan Sarpras / Perangkat Asesmen',
      message:
        'Anggarkan komponen pemeliharaan sarpras atau asesmen (ANBK/Sumatif) agar operasional pembelajaran dan mutu asesmen terjaga.',
      targetModule: 'master',
    });
  }

  // 5. Deficit or unallocated budget
  if (summary.selisihAnggaran < 0) {
    alerts.push({
      id: 'budget-deficit',
      severity: 'error',
      title: 'Total Belanja RKAS Melebihi Dana Tersedia',
      message: `Total rencana belanja (${formatRupiah(
        summary.totalBelanjaRkas
      )}) melampaui Pagu BOSP 2027 + Sisa Dana 2026 sebesar ${formatRupiah(
        Math.abs(summary.selisihAnggaran)
      )}.`,
      targetModule: 'master',
    });
  } else if (summary.selisihAnggaran > 0) {
    alerts.push({
      id: 'budget-surplus',
      severity: 'info',
      title: 'Masih Ada Sisa Anggaran Belum Teralokasi',
      message: `Terdapat selisih ${formatRupiah(
        summary.selisihAnggaran
      )} antara Dana Tersedia dan Rincian RKAS. Sesuaikan rincian agar neraca berimbang (Rp 0) sebelum input ARKAS 4.`,
      targetModule: 'master',
    });
  }

  // 6. Prohibited keywords & ARKAS component alignment check
  for (const item of state.rkasItems) {
    const combined = `${item.program} ${item.uraian} ${item.catatan}`.toLowerCase();
    for (const rule of PROHIBITED_JUKNIS_KEYWORDS) {
      if (combined.includes(rule.keyword)) {
        alerts.push({
          id: `prohibited-${item.id}-${rule.keyword}`,
          severity: 'error',
          title: `Indikasi Belanja Terlarang Juknis ("${rule.keyword}")`,
          message: `Pada kegiatan "${item.program}": ${rule.reason}`,
          targetModule: 'master',
        });
      }
    }

    const progUraian = `${item.program} ${item.uraian}`.toLowerCase();
    const isMultimediaHardware =
      progUraian.includes('komputer all-in-one') ||
      progUraian.includes('pc all-in-one') ||
      progUraian.includes('pc aio') ||
      progUraian.includes('laptop') ||
      progUraian.includes('printer') ||
      (progUraian.includes('scanner') && !progUraian.includes('digitalisasi scanner'));
    if (isMultimediaHardware && item.komponenBOSPId !== 9) {
      alerts.push({
        id: `multimedia-component-${item.id}`,
        severity: 'warning',
        title: `Saran Penyesuaian Komponen BOSP ke K-09 ("${item.program}")`,
        message: `Pengadaan perangkat keras TIK/Multimedia (PC/Laptop/Printer/Scanner) sebaiknya dikelompokkan pada Komponen K-09 (Penyediaan Alat Multimedia Pembelajaran) agar selaras dengan kode aktivitas ARKAS 4.`,
        targetModule: 'master',
      });
    }
  }

  // 7. Sisa Dana 2026 / Status Penerima Perdana discussion
  if (!state.sisaDana2026.sudahDibahasDalamRapat) {
    alerts.push({
      id: 'sisa-dana-unconfirmed',
      severity: 'warning',
      title: 'Status Sisa Dana TA 2026 / Penerima Perdana Belum Ditandai Dibahas',
      message:
        'Sesuai ketentuan Dinas Pendidikan Kota Bekasi, status Penerima BOSP Pertama Kali TA 2027 (Sisa Dana 2026: Nihil / Rp 0) atau saldo sisa dana wajib dibahas dan disahkan dalam rapat RKAS.',
      targetModule: 'master',
    });
  }

  return alerts;
}

export function isInvitationDateValid(
  tanggalUndangan: string,
  hariTanggalRapat: string
): boolean {
  if (!tanggalUndangan || !hariTanggalRapat) return false;
  return tanggalUndangan < hariTanggalRapat;
}

export function computeDocumentStatuses(state: AppState): DocumentStatusInfo[] {
  const alerts = validateRkasCompliance(state);
  const hasCriticalErrors = alerts.some((a) => a.severity === 'error');
  const dateChronologyOk = isInvitationDateValid(
    state.meeting.tanggalUndangan,
    state.meeting.hariTanggalRapat
  );
  const notulisOk =
    Boolean(state.meeting.notulisId) &&
    !isStaffBendahara(state, state.meeting.notulisId);

  // 1. Undangan
  const undanganComplete =
    Boolean(state.meeting.nomorUndangan.trim()) &&
    Boolean(state.meeting.tanggalUndangan) &&
    Boolean(state.meeting.hariTanggalRapat) &&
    Boolean(state.meeting.tempatRapat.trim()) &&
    state.participants.length > 0;
  const undanganStatus = !undanganComplete
    ? 'Belum Dibuat'
    : dateChronologyOk
      ? 'Sinkron & Siap Cetak'
      : 'Draf';

  // 2. Daftar Hadir
  const hasParticipants = state.participants.length >= 3;
  const allSigned =
    hasParticipants &&
    state.participants.every((p) => !p.hadir || p.ditandatangani);
  const daftarHadirStatus = !hasParticipants
    ? 'Belum Dibuat'
    : allSigned && state.manualChecklist.daftarHadirDitandatanganiFisik
      ? 'Sinkron & Siap Cetak'
      : 'Draf';

  // 3. Notulen
  const hasAgendas = state.notulenAgendas.length >= 2;
  const agendasComplete =
    hasAgendas &&
    state.notulenAgendas.every(
      (a) =>
        a.dataBlock.trim().length > 10 &&
        a.usulanBlock.trim().length > 10 &&
        a.keputusanBlock.trim().length > 10
    );
  const notulenStatus = !hasAgendas
    ? 'Belum Dibuat'
    : agendasComplete && notulisOk
      ? 'Sinkron & Siap Cetak'
      : 'Draf';

  // 4. Berita Acara
  const hasBaMeta =
    Boolean(state.meeting.nomorBeritaAcara.trim()) &&
    state.rkasItems.length > 0;
  const beritaAcaraStatus = !hasBaMeta
    ? 'Belum Dibuat'
    : !hasCriticalErrors && agendasComplete && dateChronologyOk
      ? 'Sinkron & Siap Cetak'
      : 'Draf';

  const rkasSummary = computeRkasSummary(state);

  // 5. Draf RKAS BOSP TA 2027 (Landscape)
  const rkasDraftStatus =
    state.rkasItems.length === 0
      ? 'Belum Dibuat'
      : !hasCriticalErrors && rkasSummary.selisihAnggaran === 0
        ? 'Sinkron & Siap Cetak'
        : 'Draf';

  // 6. Kertas Kerja Bulanan ARKAS 4.3.0 (Januari–Desember)
  const arkasWorksheetStatus =
    state.rkasItems.length === 0
      ? 'Belum Dibuat'
      : !hasCriticalErrors && rkasSummary.selisihAnggaran === 0
        ? 'Sinkron & Siap Cetak'
        : 'Draf';

  // 7. RKT TA 2027 & 8. RKJM 2027-2030 (Kurikulum Generasi SIGAP)
  const strategicReadiness = validateStrategicPlanReadiness(state);
  const rktMatrix = computeRktMatrix(state);
  const rkjmProjection = computeRkjmProjection(state);

  const rktStatus =
    state.rkasItems.length === 0
      ? 'Belum Dibuat'
      : strategicReadiness.isReady &&
          !hasCriticalErrors &&
          rkasSummary.selisihAnggaran === 0
        ? 'Sinkron & Siap Cetak'
        : 'Draf';

  const rkjmStatus =
    strategicReadiness.roadmapSnpCount === 0
      ? 'Belum Dibuat'
      : strategicReadiness.isReady &&
          !hasCriticalErrors &&
          rkasSummary.selisihAnggaran === 0
        ? 'Sinkron & Siap Cetak'
        : 'Draf';

  return [
    {
      id: 'undangan',
      title: '1. Surat Undangan Rapat',
      pic: 'Kepala Sekolah',
      status: undanganStatus,
      detail: dateChronologyOk
        ? `No. ${state.meeting.nomorUndangan} · H-${
            Math.max(
              1,
              Math.round(
                (new Date(state.meeting.hariTanggalRapat).getTime() -
                  new Date(state.meeting.tanggalUndangan).getTime()) /
                  86400000
              )
            ) || 1
          } sebelum rapat`
        : 'Tanggal undangan harus mendahului tanggal rapat.',
    },
    {
      id: 'daftar-hadir',
      title: '2. Daftar Hadir Rapat',
      pic: 'Bendahara / Tata Usaha',
      status: daftarHadirStatus,
      detail: `${state.participants.filter((p) => p.ditandatangani).length}/${
        state.participants.length
      } peserta ditandatangani (zig-zag siap cetak)`,
    },
    {
      id: 'notulen',
      title: '3. Notulen Rapat RKAS',
      pic: `Notulis Guru (${state.meeting.notulisNama || 'Belum dipilih'})`,
      status: notulenStatus,
      detail: notulisOk
        ? `${state.notulenAgendas.length} agenda lengkap dengan blok DATA, USULAN & KEPUTUSAN`
        : 'Notulis wajib dipilih dari unsur Guru (bukan Bendahara).',
    },
    {
      id: 'berita-acara',
      title: '4. Berita Acara Penetapan',
      pic: 'Kepala Sekolah & Ketua Komite',
      status: beritaAcaraStatus,
      detail: hasCriticalErrors
        ? 'Perbaiki peringatan Juknis/pagu sebelum pengesahan final.'
        : `Pagu disepakati sinkron: ${formatRupiah(
            rkasSummary.totalBelanjaRkas
          )}`,
    },
    {
      id: 'rkas-2027',
      title: '5. Draf RKAS BOSP 2027',
      pic: 'Tim BOSP, Komite & YWAM',
      status: rkasDraftStatus,
      detail:
        rkasSummary.selisihAnggaran === 0
          ? `${state.rkasItems.length} kegiatan (${formatRupiah(
              rkasSummary.totalBelanjaRkas
            )}) · Tahap 1 & 2 berimbang`
          : `Sisa belum terpetakan ${formatRupiah(rkasSummary.selisihAnggaran)}`,
    },
    {
      id: 'kertas-kerja-arkas',
      title: '6. Kertas Kerja Bulanan ARKAS',
      pic: 'Operator ARKAS & Bendahara BOSP',
      status: arkasWorksheetStatus,
      detail:
        rkasSummary.selisihAnggaran === 0
          ? `Terpetakan 12 bulan (Jan–Des) untuk input ARKAS 4.3.0 (${formatRupiah(
              rkasSummary.totalBelanjaRkas
            )})`
          : `Selesaikan pemetaan pagu (${formatRupiah(
              rkasSummary.selisihAnggaran
            )} belum terpetakan)`,
    },
    {
      id: 'rkt-2027',
      title: '7. RKT TA 2027 (SIGAP)',
      pic: 'Kepala Sekolah & Tim Pengembang',
      status: rktStatus,
      detail: `8 SNP · BOSP ${formatRupiah(
        rktMatrix.totalBosp2027
      )} + Non-BOSP ${formatRupiah(rktMatrix.totalNonBosp2027)}`,
    },
    {
      id: 'rkjm-2027-2030',
      title: '8. RKJM 2027–2030',
      pic: 'Kepala Sekolah, YWAM & YPI',
      status: rkjmStatus,
      detail: `4 Tahun (8 SNP + ${strategicReadiness.nonBospProgramCount} program YWAM) · Total ${formatRupiah(
        rkjmProjection.grandTotal4Tahun
      )}`,
    },
  ];
}

export function computeAuditReadiness(state: AppState): {
  score: number;
  checks: AuditCheckItem[];
  syncWarnings: string[];
} {
  const summary = computeRkasSummary(state);
  const alerts = validateRkasCompliance(state);

  const allPresentSigned =
    state.participants.length > 0 &&
    state.participants.every((p) => !p.hadir || p.ditandatangani) &&
    state.manualChecklist.daftarHadirDitandatanganiFisik;

  const notulisNotBendahara =
    Boolean(state.meeting.notulisId) &&
    !isStaffBendahara(state, state.meeting.notulisId) &&
    state.meeting.notulisNama.toLowerCase() !==
      state.school.bendaharaBosp.toLowerCase();

  const notulenComplete =
    state.notulenAgendas.length >= 2 &&
    state.notulenAgendas.every(
      (a) =>
        a.dataBlock.trim().length > 10 &&
        a.usulanBlock.trim().length > 10 &&
        a.keputusanBlock.trim().length > 10
    ) &&
    state.notulenAgendas.some((a) => /\d/.test(a.dataBlock));

  // Verify Berita Acara pagu = totalBelanjaRkas = totalDanaTersedia (or balanced within RKAS)
  const baMatchesRkas =
    state.rkasItems.length > 0 &&
    summary.totalBelanjaRkas > 0 &&
    summary.selisihAnggaran === 0 &&
    state.manualChecklist.lampiranArkas4Dicek;

  const dateChronologyValid = isInvitationDateValid(
    state.meeting.tanggalUndangan,
    state.meeting.hariTanggalRapat
  );

  const juknisCompliant =
    !alerts.some((a) => a.severity === 'error') &&
    summary.honorariumPercent <= SWASTA_HONORARIUM_MAX_PERCENT &&
    summary.bukuPercent >= BUKU_MIN_PERCENT &&
    summary.pemeliharaanPercent <= PEMELIHARAAN_MAX_PERCENT &&
    state.sisaDana2026.sudahDibahasDalamRapat;

  const checks: AuditCheckItem[] = [
    {
      id: 'chk-daftar-hadir',
      label: 'Daftar hadir sudah ditandatangani seluruh peserta saat rapat berlangsung',
      description: `${
        state.participants.filter((p) => p.ditandatangani).length
      } dari ${state.participants.length} peserta terverifikasi hadir & tanda tangan.`,
      passed: allPresentSigned,
      isAuto: false,
      fixModule: 'master',
    },
    {
      id: 'chk-notulis-guru',
      label: 'Notulis bukan dijabat oleh Bendahara BOSP (Segregation of Duties)',
      description: notulisNotBendahara
        ? `Notulis dijabat oleh ${state.meeting.notulisNama} (Unsur Guru/Non-Bendahara).`
        : 'Notulis masih kosong atau terdeteksi dijabat Bendahara BOSP.',
      passed: notulisNotBendahara,
      isAuto: true,
      fixModule: 'master',
    },
    {
      id: 'chk-notulen-blocks',
      label:
        'Notulen memuat angka indikator Rapor Pendidikan ([DATA]), [USULAN], dan [KEPUTUSAN] di setiap agenda',
      description: `${state.notulenAgendas.length} agenda terdokumentasi lengkap dalam format terstruktur.`,
      passed: notulenComplete,
      isAuto: true,
      fixModule: 'documents',
    },
    {
      id: 'chk-ba-pagu',
      label:
        'Berita Acara memuat total pagu RKAS yang identik dengan lampiran rincian dan notulen',
      description:
        summary.selisihAnggaran === 0
          ? `Total rincian (${formatRupiah(
              summary.totalBelanjaRkas
            )}) berimbang tepat dengan Dana Tersedia (${formatRupiah(
              summary.totalDanaTersedia
            )}).`
          : `Terdapat selisih ${formatRupiah(
              summary.selisihAnggaran
            )} antara Dana Tersedia dan rincian RKAS.`,
      passed: baMatchesRkas,
      isAuto: true,
      fixModule: 'master',
    },
    {
      id: 'chk-date-order',
      label:
        'Tanggal Undangan mendahului tanggal Daftar Hadir, Notulen, dan Berita Acara',
      description: `Undangan: ${formatTanggalIndonesia(
        state.meeting.tanggalUndangan
      )} -> Rapat & BA: ${formatTanggalIndonesia(state.meeting.hariTanggalRapat)}.`,
      passed: dateChronologyValid,
      isAuto: true,
      fixModule: 'master',
    },
    {
      id: 'chk-juknis',
      label:
        'Kepatuhan Juknis BOSP 8/2026 (Honorarium <= 40%, Buku >= 10%, Pemeliharaan <= 20%, Bebas Larangan & Sisa Dana Dibahas)',
      description: `Honorarium Non-ASN: ${summary.honorariumPercent.toFixed(
        2
      )}% · Buku (K-02): ${summary.bukuPercent.toFixed(2)}% (${formatRupiah(
        summary.bukuTotal
      )}) · Pemeliharaan (K-08): ${summary.pemeliharaanPercent.toFixed(
        2
      )}% · Sisa 2026: ${
        summary.totalSisaDana2026 === 0
          ? 'Nihil / Rp 0 (Perdana)'
          : formatRupiah(summary.totalSisaDana2026)
      }.`,
      passed: juknisCompliant,
      isAuto: true,
      fixModule: 'master',
    },
    {
      id: 'chk-arsip-fisik',
      label:
        'Bundel cetak 8 dokumen resmi (Rapat, RKAS, ARKAS 4, RKT 2027 & RKJM 2027–2030) siap untuk verifikasi Pengawas & Yayasan',
      description: 'Konfirmasi kelengkapan berkas cetak dan pengesahan Komite, YWAM & YPI Al Azhar.',
      passed: state.manualChecklist.arsipFisikDisiapkan,
      isAuto: false,
      fixModule: 'documents',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);

  const syncWarnings: string[] = [];
  if (!notulisNotBendahara) {
    syncWarnings.push(
      'Notulis masih belum valid (wajib Guru, bukan Bendahara BOSP).'
    );
  }
  if (!dateChronologyValid) {
    syncWarnings.push(
      'Tanggal Surat Undangan tidak mendahului tanggal pelaksanaan rapat & Berita Acara.'
    );
  }
  if (summary.selisihAnggaran !== 0) {
    syncWarnings.push(
      `Total belanja RKAS (${formatRupiah(
        summary.totalBelanjaRkas
      )}) belum sama dengan total Pagu + Sisa Dana 2026 (${formatRupiah(
        summary.totalDanaTersedia
      )}).`
    );
  }
  for (const alert of alerts) {
    if (alert.severity === 'error') {
      syncWarnings.push(alert.title);
    }
  }

  return { score, checks, syncWarnings };
}
