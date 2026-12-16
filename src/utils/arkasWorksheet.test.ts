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
