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

test('buildArkasMonthlyWorksheet balances all 13 focused + Adiwiyata items across 12 months with zero discrepancy and Tahap 1 <= 50%', () => {
  const state = createDefaultAppState();
  const ws = buildArkasMonthlyWorksheet(state);

  assert.equal(state.rkasItems.length, 13);
  assert.equal(ws.totalPagu, 250480000);
  assert.equal(ws.totalSudahDianggarkan, 250480000);
  assert.equal(ws.totalBelumDianggarkan, 0);
  assert.equal(ws.tahap1Cap, 125240000);
  assert.equal(ws.isTahap1Compliant, true);
  assert.ok(ws.tahap1Total <= ws.tahap1Cap);
  assert.ok(ws.tahap1Total >= 62620000);
  assert.equal(ws.tahap1Total + ws.tahap2Total, 250480000);
  assert.equal(ws.cumulativeTotals[11], 250480000);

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

  // Verify Buku SIPLah (rk-buku-1) = Rp 25.380.000 in April
  const bookMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-buku-1');
  assert.ok(bookMatrix);
  assert.equal(bookMatrix.grandTotal, 25380000);
  assert.equal(bookMatrix.monthlyQuantities[3], 1); // April
  assert.match(bookMatrix.mapping.rekeningBelanja, /^5\.2\.05\.01\.01\.0001/);

  // Verify 15 PC AIO (rk-sarpras-pc) splits cleanly across Maret (Tahap 1) and Juli (Tahap 2)
  const pcMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-pc');
  assert.ok(pcMatrix);
  assert.equal(pcMatrix.grandTotal, 96000000);
  assert.ok(pcMatrix.monthlyQuantities[2] > 0); // Maret
  assert.ok(pcMatrix.monthlyQuantities[6] > 0); // Juli

  // Verify Epson DS-1730 scanner (rk-sarpras-scanner) maps cleanly at Rp 9.300.000 in Juli (Tahap 2)
  const scannerMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-scanner');
  assert.ok(scannerMatrix);
  assert.equal(scannerMatrix.grandTotal, 9300000);
  assert.equal(scannerMatrix.monthlyQuantities[6], 1); // Juli
  assert.match(scannerMatrix.mapping.kegiatan, /Scanner Ijazah/i);
  assert.match(scannerMatrix.mapping.rekeningBelanja, /5\.2\.02\.10\.02\.0003/);

  // Verify 3 Laptop, 2 Printer HP, 3 Sound Portable 15", 20 Gitar Klasik, 20 Matras, 18 Set Tempat Sampah Terpilah
  const laptopMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-laptop');
  assert.equal(laptopMatrix?.grandTotal, 25500000);
  const printerMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-printer');
  assert.equal(printerMatrix?.grandTotal, 7500000);
  const soundMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-sound');
  assert.equal(soundMatrix?.grandTotal, 12300000);
  assert.match(soundMatrix?.mapping.rekeningBelanja ?? '', /^5\.2\.02\.06\.01\.0002/);
  const gitarMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-gitar');
  assert.equal(gitarMatrix?.item.volume, 20);
  assert.equal(gitarMatrix?.grandTotal, 19000000);
  const matrasMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-sarpras-matras');
  assert.equal(matrasMatrix?.item.volume, 20);
  assert.equal(matrasMatrix?.grandTotal, 11000000);
  const sampahMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-adiwiyata-sampah');
  assert.ok(sampahMatrix);
  assert.equal(sampahMatrix.item.volume, 18);
  assert.equal(sampahMatrix.item.hargaSatuan, 450000);
  assert.equal(sampahMatrix.grandTotal, 8100000);
  assert.match(sampahMatrix.mapping.rekeningBelanja, /^5\.1\.02\.01\.01\.0030/);

  // Verify Honorarium (rk-honor-1) appears in all 12 months at 2.500.000/month
  const honMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-honor-1');
  assert.ok(honMatrix);
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    assert.equal(honMatrix.monthlyQuantities[mIdx], 1);
    assert.equal(honMatrix.monthlyAmounts[mIdx], 2500000);
  }
});

test('arkasSchedule allows moving Komputer All-in-One to Tahap 1 or custom split and flags if Tahap 1 exceeds 50%', () => {
  const state = createDefaultAppState();
  const pcItem = state.rkasItems.find((i) => i.id === 'rk-sarpras-pc');
  const scannerItem = state.rkasItems.find((i) => i.id === 'rk-sarpras-scanner');
  assert.ok(pcItem);
  assert.ok(scannerItem);

  // 1. Move all 15 PC AIO (96jt) to Maret (Tahap 1) -> exceeds cap with Buku (25.38jt) + Honor (15jt)
  pcItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 3 };
  scannerItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 4 };
  const overT1 = buildArkasMonthlyWorksheet(state);
  assert.equal(overT1.isTahap1Compliant, false);
  assert.ok(overT1.tahap1Total > overT1.tahap1Cap);

  // 2. Explicit custom split: 6 in April, 9 in Agustus (reset others back to auto)
  for (const it of state.rkasItems) delete it.arkasSchedule;
  pcItem.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 6,
  };
  const splitWs = buildArkasMonthlyWorksheet(state);
  const pcSplit = splitWs.itemMatrix.find((r) => r.item.id === 'rk-sarpras-pc');
  assert.ok(pcSplit);
  assert.equal(pcSplit.monthlyQuantities[3], 6); // April
  assert.equal(pcSplit.monthlyQuantities[7], 9); // Agustus
  assert.equal(splitWs.isTahap1Compliant, true);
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

test('getArkasMapping maps focused Sarpras modal items >= Rp 1jt to 5.2.02 and practice/sports items < Rp 1jt to 5.1.02', () => {
  const defaults = createDefaultAppState();

  const soundItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-sound');
  assert.ok(soundItem);
  assert.match(getArkasMapping(soundItem).rekeningBelanja, /^5\.2\.02\.06\.01\.0002/);

  const laptopItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-laptop');
  assert.ok(laptopItem);
  assert.match(getArkasMapping(laptopItem).rekeningBelanja, /^5\.2\.02\.10\.01\.0002/);

  const printerItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-printer');
  assert.ok(printerItem);
  assert.match(getArkasMapping(printerItem).rekeningBelanja, /^5\.2\.02\.10\.02\.0003/);

  const gitarItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-gitar');
  assert.ok(gitarItem);
  assert.match(getArkasMapping(gitarItem).rekeningBelanja, /^5\.1\.02\.01\.01\.0012/);

  const netVoliItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-net-voli');
  assert.ok(netVoliItem);
  assert.match(getArkasMapping(netVoliItem).rekeningBelanja, /^5\.1\.02\.01\.01\.0012/);

  const matrasItem = defaults.rkasItems.find((i) => i.id === 'rk-sarpras-matras');
  assert.ok(matrasItem);
  assert.match(getArkasMapping(matrasItem).rekeningBelanja, /^5\.1\.02\.01\.01\.0012/);

  const siplahBookItem = defaults.rkasItems.find((i) => i.id === 'rk-buku-1');
  assert.ok(siplahBookItem);
  assert.match(getArkasMapping(siplahBookItem).rekeningBelanja, /^5\.2\.05\.01\.01\.0001/);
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
  assert.equal(ws.tahap1Total, 115730000);
  assert.equal(ws.tahap2Total, 134750000);

  // Verify Buku SIPLah is 100% Tahap 1 (Apr), NOT flat 50/50
  const bukuSp = splitMap.get('rk-buku-1');
  assert.ok(bukuSp);
  assert.equal(bukuSp.tahap1, 25380000);
  assert.equal(bukuSp.tahap2, 0);
  assert.equal(bukuSp.t1Detail, '1 Paket · Apr');
  assert.equal(bukuSp.t2Detail, '—');

  // Verify 15 PC AIO splits cleanly as integer units across Mar (7) & Jul (8)
  const pcSp = splitMap.get('rk-sarpras-pc');
  assert.ok(pcSp);
  assert.equal(pcSp.t1Qty, 7);
  assert.equal(pcSp.t2Qty, 8);
  assert.equal(pcSp.tahap1, 44800000);
  assert.equal(pcSp.tahap2, 51200000);
  assert.equal(pcSp.t1Detail, '7 Unit · Mar');
  assert.equal(pcSp.t2Detail, '8 Unit · Jul');

  // Verify syncItemCatatanSchedule keeps catatan aligned when user edits schedule
  const pcItem = state.rkasItems.find((i) => i.id === 'rk-sarpras-pc')!;
  const updatedCatatan = syncItemCatatanSchedule(pcItem, {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 6,
  });
  assert.match(updatedCatatan, /^Jadwal: Apr & Agu \(T1: 6 Unit, T2: 9 Unit\)\./);
  assert.ok(updatedCatatan.includes('5.2.02.10.01.0002'));

  // Apply schedule override and confirm RKT 2027 updates in exact lockstep
  pcItem.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 6,
  };
  const nextWs = buildArkasMonthlyWorksheet(state);
  const nextRkt = computeRktMatrix(state);
  assert.equal(nextRkt.totalBospTahap1, nextWs.tahap1Total);
  assert.equal(nextRkt.totalBospTahap2, nextWs.tahap2Total);
});

