import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState } from '../data/defaultData';
import { getItemTotal } from './calculations';
import {
  ARKAS_MONTHS,
  buildArkasMonthlyWorksheet,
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

test('buildArkasMonthlyWorksheet balances all 26 items across 12 months with zero discrepancy and Tahap 1 <= 50%', () => {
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

  // Verify 10 PC AIO (rk-23) is cleanly split across Maret (Tahap 1) and Juli (Tahap 2)
  const pcMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-23');
  assert.ok(pcMatrix);
  assert.equal(pcMatrix.monthlyQuantities[2], 4); // Maret: 4 unit = 26jt
  assert.equal(pcMatrix.monthlyQuantities[6], 6); // Juli: 6 unit = 39jt

  // Verify Honorarium (rk-26) appears in all 12 months at 900.000/month
  const honMatrix = ws.itemMatrix.find((r) => r.item.id === 'rk-26');
  assert.ok(honMatrix);
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    assert.equal(honMatrix.monthlyQuantities[mIdx], 1);
    assert.equal(honMatrix.monthlyAmounts[mIdx], 900000);
  }
});

test('arkasSchedule allows moving Komputer All-in-One to Tahap 1 or custom split and flags if Tahap 1 exceeds 50%', () => {
  const state = createDefaultAppState();
  const pcItem = state.rkasItems.find((i) => i.id === 'rk-23');
  const laptopItem = state.rkasItems.find((i) => i.id === 'rk-24');
  assert.ok(pcItem);
  assert.ok(laptopItem);

  // 1. Move all 10 PC AIO (65jt) to Maret (Tahap 1) -> rebalancer shifts other unlocked items so Tahap 1 stays <= 50%!
  pcItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 3 };
  const movedT1 = buildArkasMonthlyWorksheet(state);
  const pcMoved = movedT1.itemMatrix.find((r) => r.item.id === 'rk-23');
  assert.ok(pcMoved);
  assert.equal(pcMoved.monthlyQuantities[2], 10); // All 10 in Maret
  assert.equal(pcMoved.monthlyQuantities[6], 0);
  assert.equal(pcMoved.tahap1Total, 65000000);
  assert.equal(movedT1.isTahap1Compliant, true);

  // 2. Also lock Laptop (12jt) and other large items into Tahap 1 so total > 125.240.000 -> flags non-compliant
  laptopItem.arkasSchedule = { mode: 'tahap1', tahap1Month: 4 };
  for (const id of ['rk-10', 'rk-20', 'rk-22']) {
    const it = state.rkasItems.find((i) => i.id === id);
    if (it) it.arkasSchedule = { mode: 'tahap1', tahap1Month: 5 };
  }
  const overT1 = buildArkasMonthlyWorksheet(state);
  assert.equal(overT1.isTahap1Compliant, false);
  assert.ok(overT1.tahap1Total > overT1.tahap1Cap);

  // 3. Explicit custom split: 4 in April, 6 in Agustus (reset others back to auto)
  for (const it of state.rkasItems) delete it.arkasSchedule;
  pcItem.arkasSchedule = {
    mode: 'split',
    tahap1Month: 4,
    tahap2Month: 8,
    tahap1Qty: 4,
  };
  const splitWs = buildArkasMonthlyWorksheet(state);
  const pcSplit = splitWs.itemMatrix.find((r) => r.item.id === 'rk-23');
  assert.ok(pcSplit);
  assert.equal(pcSplit.monthlyQuantities[3], 4); // April
  assert.equal(pcSplit.monthlyQuantities[7], 6); // Agustus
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
