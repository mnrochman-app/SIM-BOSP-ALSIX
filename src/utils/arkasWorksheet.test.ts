import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState } from '../data/defaultData';
import { getItemTotal } from './calculations';
import {
  ARKAS_MONTHS,
  buildArkasMonthlyWorksheet,
  getArkasMapping,
  parseScheduledMonths,
} from './arkasWorksheet';

test('parseScheduledMonths accurately parses single, paired, and range schedules', () => {
  const base = createDefaultAppState().rkasItems[0];
  assert.deepEqual(parseScheduledMonths({ ...base, volume: 350, catatan: 'Jadwal: Apr.' }), [4]);
  assert.deepEqual(parseScheduledMonths({ ...base, volume: 10, catatan: 'Jadwal: Mar & Jul.' }), [3, 7]);
  assert.deepEqual(
    parseScheduledMonths({ ...base, volume: 12, catatan: 'Jadwal: Jan–Des. Rutin' }),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  );
  // 2 pembina * 10 bulan across Jan-Nov excludes June break
  assert.deepEqual(
    parseScheduledMonths({ ...base, volume: 20, catatan: 'Jadwal: Jan–Nov.' }),
    [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]
  );
  // 10 bulan across Jan-Des excludes June & December
  assert.deepEqual(
    parseScheduledMonths({ ...base, volume: 10, catatan: 'Jadwal: Jan–Des.' }),
    [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]
  );
});

test('buildArkasMonthlyWorksheet matches all 14 items across 3 PDFs (Tahapan, Tahunan, Triwulan) verbatim', () => {
  const state = createDefaultAppState();
  const ws = buildArkasMonthlyWorksheet(state);

  assert.equal(state.rkasItems.length, 14);
  assert.equal(ws.totalPagu, 250480000);
  assert.equal(ws.totalSudahDianggarkan, 240425000);
  assert.equal(ws.totalBelumDianggarkan, 10055000);
  assert.equal(ws.tahap1Cap, 125240000);
  assert.equal(ws.tahap1Total, 147830000);
  assert.equal(ws.tahap2Total, 92595000);
  assert.equal(ws.isTahap1Compliant, false); // Tahap 1 PDF exceeds 50% cap by Rp 22.590.000
  assert.equal(ws.tahap1Total + ws.tahap2Total, 240425000);
  assert.equal(ws.cumulativeTotals[11], 240425000);

  // Exact Triwulan 1–4 totals from BOSP___TRIWULAN_rapbs-all-output PDF
  const tw1 = ws.monthTotals.slice(0, 3).reduce((a, b) => a + b, 0);
  const tw2 = ws.monthTotals.slice(3, 6).reduce((a, b) => a + b, 0);
  const tw3 = ws.monthTotals.slice(6, 9).reduce((a, b) => a + b, 0);
  const tw4 = ws.monthTotals.slice(9, 12).reduce((a, b) => a + b, 0);
  assert.equal(tw1, 122930000);
  assert.equal(tw2, 24900000);
  assert.equal(tw3, 67695000);
  assert.equal(tw4, 24900000);

  // Exact Operasi vs Modal totals from BOSP___TAHUNAN_rapbs-all-output PDF
  const operasiTotal = ws.itemMatrix
    .filter((r) => r.mapping.rekeningBelanja.startsWith('5.1.'))
    .reduce((sum, r) => sum + r.grandTotal, 0);
  const modalTotal = ws.itemMatrix
    .filter((r) => r.mapping.rekeningBelanja.startsWith('5.2.'))
    .reduce((sum, r) => sum + r.grandTotal, 0);
  assert.equal(operasiTotal, 147450000);
  assert.equal(modalTotal, 92975000);

  // Every item matrix row must sum back to exact RKAS item volume and total
  assert.equal(ws.itemMatrix.length, state.rkasItems.length);
  for (const row of ws.itemMatrix) {
    const qtySum = row.monthlyQuantities.reduce((a, b) => a + b, 0);
    const amtSum = row.monthlyAmounts.reduce((a, b) => a + b, 0);
    assert.equal(qtySum, row.item.volume, `Qty mismatch on ${row.item.id}`);
    assert.equal(amtSum, getItemTotal(row.item), `Total mismatch on ${row.item.id}`);
    assert.equal(row.tahap1Total + row.tahap2Total, row.grandTotal);
  }

  // Every monthly row must have integer jumlah > 0 and accurate ARKAS mapping
  for (const m of ARKAS_MONTHS) {
    const monthRows = ws.byMonth[m.index];
    const sumMonth = monthRows.reduce((acc, r) => acc + r.total, 0);
    assert.equal(sumMonth, ws.monthTotals[m.index - 1]);
    for (const r of monthRows) {
      assert.ok(Number.isInteger(r.jumlah) && r.jumlah > 0);
      assert.equal(r.total, r.jumlah * r.hargaSatuan);
      assert.ok(r.programKegiatan.length > 5);
      assert.ok(r.kegiatan.length > 5);
      assert.ok(/^\d+\.\d+\.\d+/.test(r.rekeningBelanja));
    }
  }

  // Verify Buku SIPLah (rk-pdf-buku) = Rp 26.600.000 in Maret (TW1 / Tahap 1)
  const bookMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-buku');
  assert.ok(bookMatrix);
  assert.equal(bookMatrix.grandTotal, 26600000);
  assert.equal(bookMatrix.monthlyQuantities[2], 1); // Maret
  assert.match(bookMatrix.mapping.rekeningBelanja, /^5\.1\.02\.03\.05\.0001/);

  // Verify Laptop 05.09.01 (6 unit = Rp 54.900.000) splits 3 in Mar, 3 in Jul
  const laptop1 = ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-laptop-1');
  assert.ok(laptop1);
  assert.equal(laptop1.grandTotal, 54900000);
  assert.equal(laptop1.monthlyQuantities[2], 3); // Maret
  assert.equal(laptop1.monthlyQuantities[6], 3); // Juli

  // Verify Scanner Ijazah (rk-pdf-scanner) = Rp 9.300.000 in Maret (TW1 / Tahap 1)
  const scannerMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-scanner');
  assert.ok(scannerMatrix);
  assert.equal(scannerMatrix.grandTotal, 9300000);
  assert.equal(scannerMatrix.monthlyQuantities[2], 1); // Maret
  assert.match(scannerMatrix.mapping.kegiatan, /^05\.09\.04\./);
  assert.match(scannerMatrix.mapping.rekeningBelanja, /^5\.1\.02\.03\.02\.0115/);

  // Verify Gitar (7), Speaker (2), Kursi (5), Laptop 2 (2), Printer (1), Materai (120)
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-gitar')?.grandTotal, 7000000);
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-speaker')?.grandTotal, 11200000);
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-kursi')?.grandTotal, 8575000);
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-laptop-2')?.grandTotal, 18300000);
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-printer')?.grandTotal, 3750000);
  assert.equal(ws.itemMatrix.find((r) => r.item.id === 'rk-pdf-materai')?.grandTotal, 1200000);

  // Verify all 5 Honorarium items appear in all 12 months (sum = Rp 99.600.000)
  const honorIds = [
    'rk-pdf-honor-g1',
    'rk-pdf-honor-g2',
    'rk-pdf-honor-g3',
    'rk-pdf-honor-t1',
    'rk-pdf-honor-t2',
  ];
  let honorGrand = 0;
  for (const id of honorIds) {
    const honMatrix = ws.itemMatrix.find((r) => r.item.id === id);
    assert.ok(honMatrix);
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      assert.equal(honMatrix.monthlyQuantities[mIdx], 1);
    }
    honorGrand += honMatrix.grandTotal;
  }
  assert.equal(honorGrand, 99600000);
});

test('arkasSchedule allows rebalancing PDF items between Tahap 1 and Tahap 2 to satisfy 50% cap', () => {
  const state = createDefaultAppState();
  // Default PDF draft has Tahap 1 > 50% cap
  const rawWs = buildArkasMonthlyWorksheet(state);
  assert.equal(rawWs.isTahap1Compliant, false);
  assert.ok(rawWs.tahap1Total > rawWs.tahap1Cap);

  // Shift Laptop 05.09.02 (18.3jt) & Scanner (9.3jt) to Tahap 2 -> saves 27.6jt, brings T1 to 120.23jt <= 125.24jt
  const laptop1 = state.rkasItems.find((i) => i.id === 'rk-pdf-laptop-1')!;
  const laptop2 = state.rkasItems.find((i) => i.id === 'rk-pdf-laptop-2')!;
  const scanner = state.rkasItems.find((i) => i.id === 'rk-pdf-scanner')!;
  laptop1.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 3,
  };
  laptop2.arkasSchedule = { mode: 'tahap2', tahap2Month: 7 };
  scanner.arkasSchedule = { mode: 'tahap2', tahap2Month: 7 };

  const balancedWs = buildArkasMonthlyWorksheet(state);
  const laptopSplit = balancedWs.itemMatrix.find((r) => r.item.id === 'rk-pdf-laptop-1');
  assert.ok(laptopSplit);
  assert.equal(laptopSplit.monthlyQuantities[3], 3); // April
  assert.equal(laptopSplit.monthlyQuantities[7], 3); // Agustus
  assert.equal(balancedWs.tahap1Total, 120230000);
  assert.equal(balancedWs.isTahap1Compliant, true);
});

test('Komputer All-in-One without Jadwal tag (backup JSON pattern) maps to PC AIO and splits within 50% Tahap 1 cap', () => {
  const state = createDefaultAppState();
  state.rkasItems = [
    {
      id: 'rk-1',
      program: 'Sarana Pendukung Asesmen Digital & TKA',
      uraian: 'Pengadaan Komputer All-in-One untuk Pelaksanaan Tes Kemampuan Akademik (TKA) & Asesmen Digital',
      indikatorPBD: 'Numerasi',
      snpCode: 'SNP-5',
      komponenBOSPId: 5,
      kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
      volume: 20,
      satuan: 'Unit',
      hargaSatuan: 6600000,
      pengusul: 'Fitiani Ida Makhmudah, M.Si',
      catatan: 'Klasifikasi sarana pendukung asesmen TKA.',
    },
    {
      id: 'rk-2',
      program: 'Pengembangan Perpustakaan & Literasi',
      uraian: 'Pengadaan Buku Teks Pendamping & Buku Pengayaan Non-Teks Perpustakaan',
      indikatorPBD: 'Literasi',
      snpCode: 'SNP-2',
      komponenBOSPId: 2,
      kategoriBelanja: 'Buku Teks/Nonteks',
      volume: 1,
      satuan: 'Paket',
      hargaSatuan: 25000000,
      pengusul: 'Nani Suryani, S.Pd',
      catatan: '',
    },
    {
      id: 'rk-11',
      program: 'Honorarium Tenaga Kependidikan Non-ASN',
      uraian: 'Honorarium Tenaga Kependidikan Non-ASN',
      indikatorPBD: 'Literasi',
      snpCode: 'SNP-7',
      komponenBOSPId: 12,
      kategoriBelanja: 'Honorarium Non-ASN',
      volume: 12,
      satuan: 'Bulan',
      hargaSatuan: 2500000,
      pengusul: 'Ratna Sari, S.E, M.MSi',
      catatan: '',
    },
  ];

  const ws = buildArkasMonthlyWorksheet(state);
  const pcRow = ws.itemMatrix.find((r) => r.item.id === 'rk-1');
  assert.ok(pcRow);
  assert.match(pcRow.mapping.rekeningBelanja, /Personal Computer/);
  assert.equal(ws.isTahap1Compliant, true);
  assert.ok(pcRow.tahap1Total > 0, 'Expected Komputer All-in-One to allocate units in Tahap 1');
  assert.ok(ws.tahap1Total <= ws.tahap1Cap);
});

test('getArkasMapping honors exact verbatim PDF kodeKegiatan & kodeRekening codes', () => {
  const defaults = createDefaultAppState();

  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-buku')!).rekeningBelanja,
    /^5\.1\.02\.03\.05\.0001/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-gitar')!).rekeningBelanja,
    /^5\.1\.02\.03\.05\.0028/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-speaker')!).rekeningBelanja,
    /^5\.2\.02\.06\.01\.0001/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-kursi')!).rekeningBelanja,
    /^5\.2\.02\.05\.02\.0001/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-laptop-1')!).rekeningBelanja,
    /^5\.2\.02\.10\.01\.0001/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-laptop-2')!).rekeningBelanja,
    /^5\.2\.02\.10\.01\.0001/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-printer')!).rekeningBelanja,
    /^5\.1\.02\.03\.02\.0115/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-scanner')!).rekeningBelanja,
    /^5\.1\.02\.03\.02\.0115/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-materai')!).rekeningBelanja,
    /^5\.1\.02\.01\.01\.0027/
  );
  assert.match(
    getArkasMapping(defaults.rkasItems.find((i) => i.id === 'rk-pdf-honor-g1')!).rekeningBelanja,
    /^5\.1\.02\.02\.01\.0013/
  );
});

test('Draf RKAS split map, RKT 2027 matrix, and catatan Jadwal stay strictly synchronized with Kertas Kerja ARKAS', async () => {
  const { getArkasStageSplitMap, formatMonthListShort, syncItemCatatanSchedule } =
    await import('./arkasWorksheet');
  const { computeRktMatrix } = await import('./strategicPlan');

  const state = createDefaultAppState();
  const ws = buildArkasMonthlyWorksheet(state);
  const splitMap = getArkasStageSplitMap(ws);
  const rkt = computeRktMatrix(state);

  assert.equal(formatMonthListShort([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 'Jan–Des');
  assert.equal(formatMonthListShort([3, 7]), 'Mar & Jul');
  assert.equal(formatMonthListShort([4]), 'Apr');

  // Verify exact totals match across ARKAS Worksheet, splitMap sum, and RKT 2027
  let sumT1 = 0;
  let sumT2 = 0;
  for (const sp of splitMap.values()) {
    sumT1 += sp.tahap1;
    sumT2 += sp.tahap2;
    assert.equal(sp.tahap1 + sp.tahap2, sp.total);
  }
  assert.equal(sumT1, ws.tahap1Total);
  assert.equal(sumT2, ws.tahap2Total);
  assert.equal(rkt.totalBospTahap1, ws.tahap1Total);
  assert.equal(rkt.totalBospTahap2, ws.tahap2Total);
  assert.equal(ws.tahap1Total, 147830000);
  assert.equal(ws.tahap2Total, 92595000);

  // Verify Buku SIPLah is 100% Tahap 1 (Mar / TW1)
  const bukuSp = splitMap.get('rk-pdf-buku');
  assert.ok(bukuSp);
  assert.equal(bukuSp.tahap1, 26600000);
  assert.equal(bukuSp.tahap2, 0);
  assert.equal(bukuSp.t1Detail, '1 Unit · Mar');
  assert.equal(bukuSp.t2Detail, '—');

  // Verify Laptop 05.09.01 splits 3 Unit Mar & 3 Unit Jul
  const laptopSp = splitMap.get('rk-pdf-laptop-1');
  assert.ok(laptopSp);
  assert.equal(laptopSp.t1Qty, 3);
  assert.equal(laptopSp.t2Qty, 3);
  assert.equal(laptopSp.tahap1, 27450000);
  assert.equal(laptopSp.tahap2, 27450000);
  assert.equal(laptopSp.t1Detail, '3 Unit · Mar');
  assert.equal(laptopSp.t2Detail, '3 Unit · Jul');

  // Verify syncItemCatatanSchedule keeps catatan aligned when user edits schedule
  const laptopItem = state.rkasItems.find((i) => i.id === 'rk-pdf-laptop-1')!;
  const updatedCatatan = syncItemCatatanSchedule(laptopItem, {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 2,
  });
  assert.match(updatedCatatan, /^Jadwal: Apr & Agu \(T1: 2 Unit, T2: 4 Unit\)\./);
  assert.ok(updatedCatatan.includes('5.2.02.10.01.0001'));

  // Apply schedule override and confirm RKT 2027 updates in exact lockstep
  laptopItem.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 2,
  };
  const nextWs = buildArkasMonthlyWorksheet(state);
  const nextRkt = computeRktMatrix(state);
  assert.equal(nextRkt.totalBospTahap1, nextWs.tahap1Total);
  assert.equal(nextRkt.totalBospTahap2, nextWs.tahap2Total);
});

