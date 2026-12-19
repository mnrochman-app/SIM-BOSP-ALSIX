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

test('buildArkasMonthlyWorksheet balances all 11 items across 12 months with zero discrepancy and Tahap 1 <= 50%', () => {
  const state = createDefaultAppState();
  const ws = buildArkasMonthlyWorksheet(state);

  assert.equal(ws.totalPagu, 250480000);
  assert.equal(ws.totalSudahDianggarkan, 250480000);
  assert.equal(ws.totalBelumDianggarkan, 0);
  assert.equal(ws.tahap1Cap, 125240000);
  assert.equal(ws.isTahap1Compliant, true);
  assert.ok(ws.tahap1Total <= ws.tahap1Cap);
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

  // Verify Karakter 7 KAIH & Ekskul (rk-7) runs in 6 effective months
  const ekskulMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-7');
  assert.ok(ekskulMatrix);
  assert.deepEqual(ekskulMatrix.monthlyQuantities, [1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0]);
  assert.equal(ekskulMatrix.grandTotal, 9000000);

  // Verify Epson DS-1730 scanner (rk-27) maps cleanly at Rp 9.300.000 in Juli (Tahap 2)
  const scannerMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-27');
  assert.ok(scannerMatrix);
  assert.equal(scannerMatrix.grandTotal, 9300000);
  assert.equal(scannerMatrix.monthlyQuantities[6], 1); // Juli
  assert.match(scannerMatrix.mapping.kegiatan, /Scanner Ijazah/i);
  assert.match(scannerMatrix.mapping.rekeningBelanja, /5\.2\.02\.10\.02\.0003/);

  // Verify 15 PC AIO (rk-1) splits cleanly across Maret (Tahap 1) and Juli (Tahap 2)
  const pcMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-1');
  assert.ok(pcMatrix);
  assert.equal(pcMatrix.grandTotal, 99000000);
  assert.ok(pcMatrix.monthlyQuantities[2] > 0); // Maret
  assert.ok(pcMatrix.monthlyQuantities[6] > 0); // Juli

  // Verify 10 unit Bottle Press (rk-4) = Rp 5.000.000
  const pressMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-4');
  assert.ok(pressMatrix);
  assert.equal(pressMatrix.item.volume, 10);
  assert.equal(pressMatrix.grandTotal, 5000000);

  // Verify 220 eks Cetak Buku Karya Murid (rk-28) = Rp 27.500.000 in November
  const bookPrintMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-28');
  assert.ok(bookPrintMatrix);
  assert.equal(bookPrintMatrix.item.volume, 220);
  assert.equal(bookPrintMatrix.monthlyQuantities[10], 220);
  assert.equal(bookPrintMatrix.grandTotal, 27500000);

  // Verify Honorarium (rk-11) appears in all 12 months at 2.500.000/month
  const honMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-11');
  assert.ok(honMatrix);
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    assert.equal(honMatrix.monthlyQuantities[mIdx], 1);
    assert.equal(honMatrix.monthlyAmounts[mIdx], 2500000);
  }
});

test('arkasSchedule allows moving Komputer All-in-One to Tahap 1 or custom split and flags if Tahap 1 exceeds 50%', () => {
  const state = createDefaultAppState();
  const pcItem = state.rkasItems.find((i) => i.id === 'rk-1');
  const scannerItem = state.rkasItems.find((i) => i.id === 'rk-27');
  assert.ok(pcItem);
  assert.ok(scannerItem);

  // 1. Move all 15 PC AIO (99jt) to Maret (Tahap 1) -> rebalancer keeps unlocked items in Tahap 2, check exceeding behavior
  pcItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 3 };
  const movedT1 = buildArkasMonthlyWorksheet(state);
  const pcMoved = movedT1.itemMatrix.find((r) => r.item.id === 'rk-1');
  assert.ok(pcMoved);
  assert.equal(pcMoved.monthlyQuantities[2], 15); // All 15 in Maret
  assert.equal(pcMoved.monthlyQuantities[6], 0);
  assert.equal(pcMoved.tahap1Total, 99000000);

  // 2. Also lock Buku SIPLah (28.96jt) and Scanner (9.3jt) into Tahap 1 so total > 125.240.000 -> flags non-compliant
  scannerItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 4 };
  const libBook = state.rkasItems.find((i) => i.id === 'rk-2');
  if (libBook) libBook.arkasSchedule = { mode: 'tahap1', tahap1Month: 4 };
  const overT1 = buildArkasMonthlyWorksheet(state);
  assert.equal(overT1.isTahap1Compliant, false);
  assert.ok(overT1.tahap1Total > overT1.tahap1Cap);

  // 3. Explicit custom split: 6 in April, 9 in Agustus (reset others back to auto)
  for (const it of state.rkasItems) delete it.arkasSchedule;
  pcItem.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 6,
  };
  const splitWs = buildArkasMonthlyWorksheet(state);
  const pcSplit = splitWs.itemMatrix.find((r) => r.item.id === 'rk-1');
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

test('getArkasMapping maps bottle press < Rp 1jt to 5.1.02, student book printing @ 125rb to 5.1.02.01.01.0026, and machines >= Rp 1jt to 5.2.02', () => {
  const defaults = createDefaultAppState();

  const pressItem = defaults.rkasItems.find((i) => i.id === 'rk-4');
  assert.ok(pressItem);
  assert.equal(pressItem.volume, 10);
  assert.equal(pressItem.hargaSatuan, 500000);
  const pressMap = getArkasMapping(pressItem);
  assert.match(pressMap.rekeningBelanja, /^5\.1\.02\.01\.01\.0030/);

  const shredderItem = defaults.rkasItems.find((i) => i.id === 'rk-5');
  assert.ok(shredderItem);
  const shredderMap = getArkasMapping(shredderItem);
  assert.match(shredderMap.rekeningBelanja, /^5\.2\.02\.05\.01\.0005/);

  const studentBookItem = defaults.rkasItems.find((i) => i.id === 'rk-28');
  assert.ok(studentBookItem);
  assert.equal(studentBookItem.volume, 220);
  assert.equal(studentBookItem.hargaSatuan, 125000);
  const studentBookMap = getArkasMapping(studentBookItem);
  assert.match(studentBookMap.rekeningBelanja, /^5\.1\.02\.01\.01\.0026/);

  const siplahBookItem = defaults.rkasItems.find((i) => i.id === 'rk-2');
  assert.ok(siplahBookItem);
  const siplahBookMap = getArkasMapping(siplahBookItem);
  assert.match(siplahBookMap.rekeningBelanja, /^5\.2\.05\.01\.01\.0001/);

  const binItem = defaults.rkasItems.find((i) => i.id === 'rk-3');
  assert.ok(binItem);
  const binMap = getArkasMapping(binItem);
  assert.match(binMap.rekeningBelanja, /^5\.1\.02\.01\.01\.0030/);
});
