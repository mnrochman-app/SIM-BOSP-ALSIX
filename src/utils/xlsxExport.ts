import * as XLSX from 'xlsx';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { AppState } from '../types';
import {
  computeRkasSummary,
  formatTanggalIndonesia,
  getItemStageSplit,
} from './calculations';

export function buildRkasXlsxWorkbook(state: AppState): XLSX.WorkBook {
  const wb = XLSX.utils.book_new();
  const summary = computeRkasSummary(state);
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
      'Tahap 1 Jan-Jun 50% (Rp)',
      'Tahap 2 Jul-Des 50% (Rp)',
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
      const { total, tahap1, tahap2 } = getItemStageSplit(item);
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
        item.pengusul,
      ]);
    }
  }

  // Handle any item with unknown component ID safely
  for (const item of state.rkasItems) {
    if (compMap.has(item.komponenBOSPId)) continue;
    const rapor = raporByIndikator.get(item.indikatorPBD);
    const { total, tahap1, tahap2 } = getItemStageSplit(item);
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
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Kertas Kerja RKAS 2027');

  // Sheet 2: Rekap 12 Komponen & 8 SNP
  const sheet2Rows: Array<Array<string | number>> = [
    ['REKAPITULASI PER 12 KOMPONEN PENGGUNAAN DANA BOSP REGULER TA 2027'],
    [
      'Kode',
      'Nama Komponen Penggunaan BOSP',
      'Jumlah Anggaran (Rp)',
      'Tahap 1 50% (Rp)',
      'Tahap 2 50% (Rp)',
      'Porsi (%)',
    ],
  ];

  for (const comp of summary.componentBreakdown) {
    const t1 = Math.round(comp.total / 2);
    const t2 = comp.total - t1;
    sheet2Rows.push([
      comp.code,
      comp.name,
      comp.total,
      t1,
      t2,
      Number(comp.percentOfTotal.toFixed(1)),
    ]);
  }
  sheet2Rows.push([
    'TOTAL',
    'Total Belanja 12 Komponen BOSP',
    summary.totalBelanjaRkas,
    Math.round(summary.totalBelanjaRkas / 2),
    summary.totalBelanjaRkas - Math.round(summary.totalBelanjaRkas / 2),
    100,
  ]);

  sheet2Rows.push([]);
  sheet2Rows.push(['REKAPITULASI PER 8 STANDAR NASIONAL PENDIDIKAN (SNP)']);
  sheet2Rows.push([
    'Kode SNP',
    'Standar Nasional Pendidikan',
    'Jumlah Anggaran (Rp)',
    'Tahap 1 50% (Rp)',
    'Tahap 2 50% (Rp)',
    'Porsi (%)',
  ]);

  for (const snp of summary.snpBreakdown) {
    const t1 = Math.round(snp.total / 2);
    const t2 = snp.total - t1;
    const pct =
      summary.totalBelanjaRkas > 0
        ? (snp.total / summary.totalBelanjaRkas) * 100
        : 0;
    sheet2Rows.push([
      snp.code,
      snp.name,
      snp.total,
      t1,
      t2,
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
