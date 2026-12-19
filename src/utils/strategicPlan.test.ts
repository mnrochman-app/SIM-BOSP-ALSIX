import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState, createDefaultStrategicPlan } from '../data/defaultData';
import {
  computeRkjmProjection,
  computeRktMatrix,
  mergeStrategicPlan,
  validateStrategicPlanReadiness,
} from './strategicPlan';

test('default strategicPlan matches KSP Generasi SIGAP SMPIA 6 Bekasi profile', () => {
  const plan = createDefaultStrategicPlan();
  assert.ok(plan.visiSekolah.includes('Generasi SIGAP'));
  assert.equal(plan.misiSekolah.length, 7);
  assert.equal(plan.tujuanJangkaPendek.length, 7);
  assert.equal(plan.tujuanJangkaPanjang.length, 6);
  assert.equal(plan.maknaSigap.length, 5);
  assert.equal(plan.roadmapSnp.length, 8);
  assert.equal(plan.nonBospPrograms.length, 5);
  assert.equal(plan.namaPenelaahYpi, 'Husin Chalid, S.Pd');
  assert.equal(plan.namaKepalaDirdikdasmenYpi, 'Dra. Ai Kiki Rokibah');
});

test('computeRktMatrix reconciles live BOSP 2027 (250.480.000) and Non-BOSP YWAM/Jammiyah (460.000.000)', () => {
  const state = createDefaultAppState();
  const rkt = computeRktMatrix(state);

  assert.equal(rkt.rows.length, 8);
  assert.equal(rkt.totalBosp2027, 250480000);
  assert.equal(rkt.totalBospTahap1 + rkt.totalBospTahap2, 250480000);
  assert.equal(rkt.totalNonBosp2027, 460000000);
  assert.equal(rkt.grandTotal2027, 710480000);

  // Live reactivity: modifying an RKAS item immediately updates RKT matrix total
  const delta = state.rkasItems[0].volume * 1000000;
  state.rkasItems[0].hargaSatuan += 1000000;
  const updatedRkt = computeRktMatrix(state);
  assert.equal(updatedRkt.totalBosp2027, 250480000 + delta);
  assert.equal(updatedRkt.grandTotal2027, 710480000 + delta);
});

test('computeRkjmProjection calculates consistent 4-year BOSP + Non-BOSP totals across 8 SNP', () => {
  const state = createDefaultAppState();
  const rkjm = computeRkjmProjection(state);

  assert.equal(rkjm.rows.length, 8);
  assert.deepEqual(rkjm.bospByYear, [250480000, 243500000, 255000000, 267000000]);
  assert.deepEqual(rkjm.nonBospByYear, [460000000, 507000000, 545000000, 583000000]);
  assert.equal(rkjm.totalBosp4Tahun, 1015980000);
  assert.equal(rkjm.totalNonBosp4Tahun, 2095000000);
  assert.equal(rkjm.grandTotal4Tahun, 3110980000);

  for (const row of rkjm.rows) {
    assert.equal(
      row.totalBosp4Tahun,
      row.bosp2027 + row.bosp2028 + row.bosp2029 + row.bosp2030
    );
    assert.equal(
      row.totalNonBosp4Tahun,
      row.nonBosp2027 + row.nonBosp2028 + row.nonBosp2029 + row.nonBosp2030
    );
    assert.equal(row.total4Tahun, row.totalBosp4Tahun + row.totalNonBosp4Tahun);
  }
});

test('mergeStrategicPlan preserves custom edits while falling back cleanly for legacy/partial data', () => {
  const fromEmpty = mergeStrategicPlan(undefined);
  assert.equal(fromEmpty.roadmapSnp.length, 8);
  assert.equal(fromEmpty.nonBospPrograms.length, 5);

  const partial = mergeStrategicPlan({
    taglineSekolah: 'Custom Tagline SIGAP 2027',
    roadmapSnp: [
      {
        snpCode: 'SNP-5',
        snpName: 'Standar Sarana dan Prasarana',
        baseline2026: 'Baseline baru',
        target2027: 'Target 2027 baru',
        target2028: 'Target 2028 baru',
        target2029: 'Target 2029 baru',
        target2030: 'Target 2030 baru',
        penanggungJawab: 'Wakasek Sarpras',
        proyeksiBosp2028: 120000000,
        proyeksiBosp2029: 125000000,
        proyeksiBosp2030: 130000000,
      },
    ],
  });

  assert.equal(partial.taglineSekolah, 'Custom Tagline SIGAP 2027');
  assert.equal(partial.roadmapSnp.length, 8);
  const snp5 = partial.roadmapSnp.find((r) => r.snpCode === 'SNP-5');
  assert.equal(snp5?.proyeksiBosp2028, 120000000);
  assert.equal(partial.misiSekolah.length, 7);
});

test('validateStrategicPlanReadiness reports ready on default state and flags missing fields', () => {
  const state = createDefaultAppState();
  const ready = validateStrategicPlanReadiness(state);
  assert.equal(ready.isReady, true);
  assert.equal(ready.missingFields.length, 0);

  if (state.strategicPlan) {
    state.strategicPlan.visiSekolah = '   ';
    state.strategicPlan.nomorSkRkjm = '';
  }
  const notReady = validateStrategicPlanReadiness(state);
  assert.equal(notReady.isReady, false);
  assert.ok(notReady.missingFields.includes('Visi Sekolah'));
  assert.ok(notReady.missingFields.includes('Nomor SK RKJM'));
});
