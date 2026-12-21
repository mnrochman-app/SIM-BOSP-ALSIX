import * as XLSX from 'xlsx';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { AppState } from '../types';
import {
  ARKAS_MONTHS,
  buildArkasMonthlyWorksheet,
  getArkasStageSplitMap,
} from './arkasWorksheet';
import {
  computeRkasSummary,
  formatTanggalIndonesia,
} from './calculations';
import {
  computeRkjmProjection,
  computeRktMatrix,
  resolveStrategicPlan,
} from './strategicPlan';

export function buildRkasXlsxWorkbook(state: AppState): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const summary = computeRkasSummary(state);
  const arkas = buildArkasMonthlyWorksheet(state);
  const splitMap = getArkasStageSplitMap(arkas);
  const raporByIndikator = new Map(
    state.raporPendidikan.map((r) => [r.indikator, r])
  );
  const snpMap = new Map(SNP_STANDARDS.map((s) => [s.code, s.name]));
  const compMap = new Map(BOSP_COMPONENTS.map((c) => [c.id, c]));

  const sheet1Rows: Array<Array<string | number>> = [
    [state.school.naunganYayasan.toUpperCase()],
    [state.school.namaSekolah.toUpperCase()],
    [`${state.school.alamatSekolah}, ${state.school.kotaProvinsi}`],
    [state.school.teleponEmail],
    [],
    [
      `RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS) BOSP REGULER ${state.school.tahunAnggaran}`,
    ],
    [
      summary.totalSisaDana2026 === 0
        ? 'Status Satuan Pendidikan: Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)'
        : `Status Sisa Dana BOSP TA 2026: Rp ${summary.totalSisaDana2026.toLocaleString('id-ID')}`,
    ],
    [
      'NPSN / Akreditasi',
      state.school.npsn,
      '',
      'Jumlah Siswa Cut-Off',
      `${state.school.jumlahSiswaCutoff} siswa`,
      '',
      'Pagu BOSP Reguler 2027',
      summary.totalPaguReguler,
    ],
    [
      'Kepala Sekolah',
      state.school.kepalaSekolah,
      '',
      'Bendahara BOSP',
      state.school.bendaharaBosp,
      '',
      'Total Anggaran RKAS',
      summary.totalBelanjaRkas,
    ],
    [],
    [
      'No',
      'Kode Rapor',
      'Indikator Akar Masalah PBD',
      'Kode SNP',
      'Standar Nasional Pendidikan (8 SNP)',
      'Kode Komponen',
      'Komponen Penggunaan BOSP Reguler',
      'Program & Uraian Kegiatan / Belanja',
      'Volume',
      'Satuan',
      'Harga Satuan (Rp)',
      'Total Anggaran (Rp)',
      'Tahap 1 Jan-Jun (Rp)',
      'Tahap 2 Jul-Des (Rp)',
      'Jadwal Bulan (T1 / T2)',
      'Pengusul / PIC',
    ],
  ];

  let totalTahap1 = 0;
  let totalTahap2 = 0;
  let rowNo = 1;

  for (const comp of BOSP_COMPONENTS) {
    const items = state.rkasItems.filter((i) => i.komponenBOSPId === comp.id);
    if (items.length === 0) continue;

    for (const item of items) {
      const rapor = raporByIndikator.get(item.indikatorPBD);
      const sp = splitMap.get(item.id);
      const total = sp?.total ?? Math.round(item.volume * item.hargaSatuan);
      const tahap1 = sp?.tahap1 ?? 0;
      const tahap2 = sp?.tahap2 ?? 0;
      const jadwalLabel = sp?.shortScheduleLabel ?? '-';
      totalTahap1 += tahap1;
      totalTahap2 += tahap2;
      const snpName = snpMap.get(item.snpCode) ?? item.snpCode;

      sheet1Rows.push([
        rowNo++,
        rapor?.kode ?? '-',
        item.indikatorPBD,
        item.snpCode,
        snpName,
        comp.code,
        comp.name,
        `${item.program} — ${item.uraian}`,
        item.volume,
        item.satuan,
        item.hargaSatuan,
        total,
        tahap1,
        tahap2,
        jadwalLabel,
        item.pengusul,
      ]);
    }
  }

  // Handle any item with unknown component ID safely
  for (const item of state.rkasItems) {
    if (compMap.has(item.komponenBOSPId)) continue;
    const rapor = raporByIndikator.get(item.indikatorPBD);
    const sp = splitMap.get(item.id);
    const total = sp?.total ?? Math.round(item.volume * item.hargaSatuan);
    const tahap1 = sp?.tahap1 ?? 0;
    const tahap2 = sp?.tahap2 ?? 0;
    const jadwalLabel = sp?.shortScheduleLabel ?? '-';
    totalTahap1 += tahap1;
    totalTahap2 += tahap2;
    sheet1Rows.push([
      rowNo++,
      rapor?.kode ?? '-',
      item.indikatorPBD,
      item.snpCode,
      snpMap.get(item.snpCode) ?? item.snpCode,
      `K-${item.komponenBOSPId}`,
      'Komponen Lainnya',
      `${item.program} — ${item.uraian}`,
      item.volume,
      item.satuan,
      item.hargaSatuan,
      total,
      tahap1,
      tahap2,
      jadwalLabel,
      item.pengusul,
    ]);
  }

  sheet1Rows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL KESELURUHAN RKAS BOSP TA 2027',
    '',
    '',
    '',
    summary.totalBelanjaRkas,
    totalTahap1,
    totalTahap2,
    arkas.isTahap1Compliant
      ? `Sinkron ARKAS (T1 ${arkas.totalDanaTersedia > 0 ? ((totalTahap1 / arkas.totalDanaTersedia) * 100).toFixed(1) : '0.0'}%)`
      : 'Melebihi Plafon T1 50%',
    '',
  ]);
  sheet1Rows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'SISA PAGU BELUM TERPETAKAN',
    '',
    '',
    '',
    summary.selisihAnggaran,
    '',
    '',
    '',
  ]);

  sheet1Rows.push([]);
  sheet1Rows.push([
    `Bekasi, ${formatTanggalIndonesia(state.meeting.hariTanggalRapat)}`,
  ]);
  sheet1Rows.push([
    'Mengetahui,',
    '',
    '',
    'Menyetujui,',
    '',
    '',
    'Kepala Sekolah,',
    '',
    '',
    'Disusun oleh,',
  ]);
  sheet1Rows.push([
    'Pengurus Yayasan Waqaf Al Muhajirien Jakapermai (YWAM)',
    '',
    '',
    'Ketua Komite Sekolah',
    '',
    '',
    'Penanggung Jawab BOSP',
    '',
    '',
    'Bendahara BOSP',
  ]);
  sheet1Rows.push([]);
  sheet1Rows.push([]);
  sheet1Rows.push([
    '( ........................................ )',
    '',
    '',
    state.school.ketuaKomite,
    '',
    '',
    state.school.kepalaSekolah,
    '',
    '',
    state.school.bendaharaBosp,
  ]);

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  ws1['!cols'] = [
    { wch: 5 },
    { wch: 11 },
    { wch: 22 },
    { wch: 10 },
    { wch: 30 },
    { wch: 13 },
    { wch: 34 },
    { wch: 46 },
    { wch: 9 },
    { wch: 11 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 24 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Kertas Kerja RKAS 2027');

  // Sheet 2: Rekap 12 Komponen & 8 SNP (tersinkron dengan Kertas Kerja Bulanan ARKAS)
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

  const sheet2Rows: Array<Array<string | number>> = [
    ['REKAPITULASI PER 12 KOMPONEN PENGGUNAAN DANA BOSP REGULER TA 2027 (SINKRON ARKAS)'],
    [
      'Kode',
      'Nama Komponen Penggunaan BOSP',
      'Jumlah Anggaran (Rp)',
      'Tahap 1 Jan-Jun (Rp)',
      'Tahap 2 Jul-Des (Rp)',
      'Porsi (%)',
    ],
  ];

  for (const comp of summary.componentBreakdown) {
    const st = compStageTotals.get(comp.id) ?? { t1: 0, t2: 0 };
    sheet2Rows.push([
      comp.code,
      comp.name,
      comp.total,
      st.t1,
      st.t2,
      Number(comp.percentOfTotal.toFixed(1)),
    ]);
  }
  sheet2Rows.push([
    'TOTAL',
    'Total Belanja 12 Komponen BOSP',
    summary.totalBelanjaRkas,
    arkas.tahap1Total,
    arkas.tahap2Total,
    100,
  ]);

  sheet2Rows.push([]);
  sheet2Rows.push(['REKAPITULASI PER 8 STANDAR NASIONAL PENDIDIKAN (SNP)']);
  sheet2Rows.push([
    'Kode SNP',
    'Standar Nasional Pendidikan',
    'Jumlah Anggaran (Rp)',
    'Tahap 1 Jan-Jun (Rp)',
    'Tahap 2 Jul-Des (Rp)',
    'Porsi (%)',
  ]);

  for (const snp of summary.snpBreakdown) {
    const st = snpStageTotals.get(snp.code) ?? { t1: 0, t2: 0 };
    const pct =
      summary.totalBelanjaRkas > 0
        ? (snp.total / summary.totalBelanjaRkas) * 100
        : 0;
    sheet2Rows.push([
      snp.code,
      snp.name,
      snp.total,
      st.t1,
      st.t2,
      Number(pct.toFixed(1)),
    ]);
  }

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  ws2['!cols'] = [
    { wch: 12 },
    { wch: 48 },
    { wch: 22 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'Rekap 12 Komponen & 8 SNP');

  // Sheet 3: Kertas Kerja Bulanan ARKAS 4.3.0 (Januari - Desember)
  const sheet3Rows: Array<Array<string | number>> = [
    ['KERTAS KERJA BULANAN ARKAS 4.3.0 — BOSP REGULER TA 2027'],
    [
      state.school.namaSekolah,
      '',
      '',
      'Pagu Dana BOSP Reguler:',
      arkas.totalPagu,
      '',
      'Sudah Dianggarkan:',
      arkas.totalSudahDianggarkan,
      '',
      'Belum Dianggarkan:',
      arkas.totalBelumDianggarkan,
    ],
    [
      'Penyaluran Tahap 1 (Jan–Jun):',
      arkas.tahap1Total,
      `Batas Maks 50%: Rp ${arkas.tahap1Cap.toLocaleString('id-ID')}`,
      'Penyaluran Tahap 2 (Jul–Des):',
      arkas.tahap2Total,
      '',
      'Status Kepatuhan Tahap 1:',
      arkas.isTahap1Compliant ? 'PATUH (<= 50%)' : 'MELEBIHI 50%',
    ],
    [],
    [
      'Bulan',
      'Tahap',
      'No',
      'Program Kegiatan',
      'Kegiatan',
      'Rekening Belanja',
      'Uraian',
      'Jumlah',
      'Satuan',
      'Harga Satuan (Rp)',
      'Total (Rp)',
      'Indikator PBD',
      'Kode SNP',
    ],
  ];

  for (const month of ARKAS_MONTHS) {
    const monthRows = arkas.byMonth[month.index] ?? [];
    if (monthRows.length === 0) continue;

    monthRows.forEach((row, idx) => {
      sheet3Rows.push([
        month.name,
        `Tahap ${month.tahap}`,
        idx + 1,
        row.programKegiatan,
        row.kegiatan,
        row.rekeningBelanja,
        row.uraian,
        row.jumlah,
        row.satuan,
        row.hargaSatuan,
        row.total,
        row.indikatorPBD,
        row.snpCode,
      ]);
    });

    sheet3Rows.push([
      month.name,
      `Tahap ${month.tahap}`,
      '',
      '',
      '',
      '',
      `SUBTOTAL BULAN ${month.name.toUpperCase()}`,
      '',
      '',
      '',
      arkas.monthTotals[month.index - 1],
      '',
      '',
    ]);
  }

  sheet3Rows.push([]);
  sheet3Rows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL PENYALURAN TAHAP 1 (JAN–JUN)',
    '',
    '',
    '',
    arkas.tahap1Total,
    '',
    '',
  ]);
  sheet3Rows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL PENYALURAN TAHAP 2 (JUL–DES)',
    '',
    '',
    '',
    arkas.tahap2Total,
    '',
    '',
  ]);
  sheet3Rows.push([
    '',
    '',
    '',
    '',
    '',
    '',
    'TOTAL KESELURUHAN PENYALURAN 12 BULAN',
    '',
    '',
    '',
    arkas.totalSudahDianggarkan,
    '',
    '',
  ]);

  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
  ws3['!cols'] = [
    { wch: 13 },
    { wch: 10 },
    { wch: 6 },
    { wch: 38 },
    { wch: 42 },
    { wch: 46 },
    { wch: 46 },
    { wch: 9 },
    { wch: 12 },
    { wch: 17 },
    { wch: 18 },
    { wch: 22 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, ws3, 'Kertas Kerja Bulanan ARKAS');

  // Sheet 4: Matriks Penyaluran 12 Bulan (26 Kegiatan x Jan-Des)
  const sheet4Rows: Array<Array<string | number>> = [
    ['MATRIKS DISTRIBUSI PENYALURAN BULANAN ARKAS 4.3.0 — TA 2027'],
    [
      'No',
      'Rekening Belanja',
      'Uraian Kegiatan / Belanja',
      ...ARKAS_MONTHS.map((m) => m.short),
      'Tahap 1 (Jan–Jun)',
      'Tahap 2 (Jul–Des)',
      'Total Anggaran (Rp)',
    ],
  ];

  arkas.itemMatrix.forEach((entry, idx) => {
    sheet4Rows.push([
      idx + 1,
      entry.mapping.rekeningBelanja,
      `${entry.item.program} — ${entry.item.uraian}`,
      ...entry.monthlyAmounts,
      entry.tahap1Total,
      entry.tahap2Total,
      entry.grandTotal,
    ]);
  });

  sheet4Rows.push([
    '',
    '',
    'TOTAL PENYALURAN PER BULAN (RP)',
    ...arkas.monthTotals,
    arkas.tahap1Total,
    arkas.tahap2Total,
    arkas.totalSudahDianggarkan,
  ]);
  sheet4Rows.push([
    '',
    '',
    'AKUMULASI SERAPAN S/D BULAN (RP)',
    ...arkas.cumulativeTotals,
    arkas.tahap1Total,
    arkas.tahap1Total + arkas.tahap2Total,
    arkas.totalSudahDianggarkan,
  ]);
  sheet4Rows.push([
    '',
    '',
    'BATAS MAKSIMAL TAHAP 1 (50% PAGU)',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    arkas.tahap1Cap,
    arkas.totalDanaTersedia - arkas.tahap1Cap,
    arkas.totalDanaTersedia,
  ]);

  const ws4 = XLSX.utils.aoa_to_sheet(sheet4Rows);
  ws4['!cols'] = [
    { wch: 5 },
    { wch: 42 },
    { wch: 44 },
    ...ARKAS_MONTHS.map(() => ({ wch: 14 })),
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws4, 'Matriks Penyaluran 12 Bulan');

  // Sheet 5: RKT TA 2027
  const plan = resolveStrategicPlan(state);
  const rkt = computeRktMatrix(state);
  const sheet5Rows: Array<Array<string | number>> = [
    [state.school.naunganYayasan.toUpperCase()],
    [state.school.namaSekolah.toUpperCase()],
    [`RENCANA KERJA TAHUNAN (RKT) TAHUN ANGGARAN 2027 — KURIKULUM GENERASI SIGAP`],
    [
      'Nomor SK Penetapan RKT',
      plan.nomorSkRkt,
      '',
      'Tanggal Penetapan',
      formatTanggalIndonesia(plan.tanggalPenetapanRkt),
    ],
    ['Visi Sekolah', plan.visiSekolah],
    ['Slogan & Tagline', `${plan.sloganSekolah} | ${plan.taglineSekolah}`],
    [],
    [
      'Kode SNP',
      'Standar Nasional Pendidikan (8 SNP)',
      'Target Kinerja RKT 2027',
      'Penanggung Jawab',
      'Program BOSP Reguler',
      'Program Non-BOSP (YWAM/Jammiyah)',
      'Sumber Dana',
      'BOSP 2027 (Rp)',
      'Non-BOSP 2027 (Rp)',
      'Total RKT 2027 (Rp)',
    ],
  ];

  for (const row of rkt.rows) {
    const sumberList: string[] = [];
    if (row.bosp2027 > 0) sumberList.push('BOSP Reguler');
    for (const s of row.nonBospSources) sumberList.push(s);

    sheet5Rows.push([
      row.snpCode,
      row.snpName,
      row.roadmap.target2027,
      row.roadmap.penanggungJawab,
      row.bospUraianSummary.join('; ') || '-',
      row.nonBospPrograms.map((p) => p.namaProgram).join('; ') || '-',
      sumberList.join(', ') || '-',
      row.bosp2027,
      row.nonBosp2027,
      row.total2027,
    ]);
  }

  sheet5Rows.push([
    'TOTAL',
    'TOTAL ANGGARAN TERPADU RKT TA 2027',
    '',
    '',
    `${rkt.totalBospActivities} Kegiatan BOSP`,
    `${rkt.totalNonBospPrograms} Program Non-BOSP`,
    'BOSP + YWAM/Jammiyah',
    rkt.totalBosp2027,
    rkt.totalNonBosp2027,
    rkt.grandTotal2027,
  ]);

  sheet5Rows.push([]);
  sheet5Rows.push(['MISI SEKOLAH (KSP GENERASI SIGAP)']);
  plan.misiSekolah.forEach((misi, idx) => {
    sheet5Rows.push([idx + 1, misi]);
  });
  sheet5Rows.push([]);
  sheet5Rows.push(['TUJUAN JANGKA PENDEK (RKT TA 2027)']);
  plan.tujuanJangkaPendek.forEach((tujuan, idx) => {
    sheet5Rows.push([idx + 1, tujuan]);
  });

  const ws5 = XLSX.utils.aoa_to_sheet(sheet5Rows);
  ws5['!cols'] = [
    { wch: 11 },
    { wch: 32 },
    { wch: 44 },
    { wch: 24 },
    { wch: 40 },
    { wch: 38 },
    { wch: 24 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, ws5, 'RKT TA 2027');

  // Sheet 6: RKJM 2027-2030
  const rkjm = computeRkjmProjection(state);
  const sheet6Rows: Array<Array<string | number>> = [
    [state.school.naunganYayasan.toUpperCase()],
    [state.school.namaSekolah.toUpperCase()],
    [`RENCANA KERJA JANGKA MENENGAH (RKJM) PERIODE ${plan.periodeRkjm}`],
    [
      'Nomor SK Penetapan RKJM',
      plan.nomorSkRkjm,
      '',
      'Penelaah YPI',
      plan.namaPenelaahYpi,
      '',
      'Kepala Dirdikdasmen YPI',
      plan.namaKepalaDirdikdasmenYpi,
    ],
    [],
    ['A. PETA JALAN STRATEGIS & PROYEKSI PEMBIAYAAN 8 SNP (2027–2030)'],
    [
      'Kode SNP',
      'Standar Nasional Pendidikan',
      'Baseline 2026',
      'Target 2027',
      'Target 2028',
      'Target 2029',
      'Target 2030',
      'BOSP 2027 (Rp)',
      'Est. BOSP 2028 (Rp)',
      'Est. BOSP 2029 (Rp)',
      'Est. BOSP 2030 (Rp)',
      'Non-BOSP 4 Thn (Rp)',
      'Total 4 Tahun (Rp)',
    ],
  ];

  for (const r of rkjm.rows) {
    sheet6Rows.push([
      r.snpCode,
      r.snpName,
      r.roadmap.baseline2026,
      r.roadmap.target2027,
      r.roadmap.target2028,
      r.roadmap.target2029,
      r.roadmap.target2030,
      r.bosp2027,
      r.bosp2028,
      r.bosp2029,
      r.bosp2030,
      r.totalNonBosp4Tahun,
      r.total4Tahun,
    ]);
  }

  sheet6Rows.push([
    'TOTAL',
    `TOTAL PROYEKSI RKJM ${plan.periodeRkjm}`,
    '',
    '',
    '',
    '',
    '',
    rkjm.bospByYear[0],
    rkjm.bospByYear[1],
    rkjm.bospByYear[2],
    rkjm.bospByYear[3],
    rkjm.totalNonBosp4Tahun,
    rkjm.grandTotal4Tahun,
  ]);

  sheet6Rows.push([]);
  sheet6Rows.push(['B. RINCIAN PROGRAM STRATEGIS NON-BOSP (YWAM / JAMMIYAH / MANDIRI)']);
  sheet6Rows.push([
    'No',
    'Kode SNP',
    'Nama Program Strategis Non-BOSP',
    'Sumber Dana',
    'Sasaran / Penerima',
    'Anggaran 2027 (Rp)',
    'Anggaran 2028 (Rp)',
    'Anggaran 2029 (Rp)',
    'Anggaran 2030 (Rp)',
    'Total 4 Tahun (Rp)',
    'Alasan Pemisahan Non-BOSP (Pasal 66)',
  ]);

  plan.nonBospPrograms.forEach((prog, idx) => {
    const totalProg =
      (prog.anggaran2027 || 0) +
      (prog.anggaran2028 || 0) +
      (prog.anggaran2029 || 0) +
      (prog.anggaran2030 || 0);
    sheet6Rows.push([
      idx + 1,
      prog.snpCode,
      prog.namaProgram,
      prog.sumberDana,
      prog.sasaran,
      prog.anggaran2027,
      prog.anggaran2028,
      prog.anggaran2029,
      prog.anggaran2030,
      totalProg,
      prog.alasanNonBosp,
    ]);
  });

  const ws6 = XLSX.utils.aoa_to_sheet(sheet6Rows);
  ws6['!cols'] = [
    { wch: 11 },
    { wch: 30 },
    { wch: 34 },
    { wch: 34 },
    { wch: 34 },
    { wch: 34 },
    { wch: 34 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 18 },
    { wch: 20 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws6, 'RKJM 2027-2030');

  return wb;
}

export function exportRkasArkasXlsx(state: AppState): void {
  const wb = buildRkasXlsxWorkbook(state);
  const bytes = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Kertas-Kerja-ARKAS-RKAS-BOSP-2027-${state.school.namaSekolah
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
