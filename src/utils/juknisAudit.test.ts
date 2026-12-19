import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultAppState } from '../data/defaultData';
import { upgradeCachedRkasIfLegacy } from './rkasUpdates';
import { evaluateJuknisCompliance } from './juknisAudit';

test('evaluateJuknisCompliance passes all 8 Permendikdasmen 8/2026 & ARKAS 4.3.0 checks on default 11-item state', () => {
  const state = createDefaultAppState();
  const report = evaluateJuknisCompliance(state);

  assert.equal(report.totalChecks, 8);
  assert.equal(report.overallCompliant, true);
  assert.equal(report.failCount, 0);
  assert.equal(report.warnCount, 0);
  assert.equal(report.passCount, 8);
  assert.ok(report.tahap1Percent <= 50);
  assert.ok(report.tahap1Percent >= 25);
});

test('evaluateJuknisCompliance audits the uploaded backup JSON and pinpoints Buku K-02 shortfall & PC AIO K-05 component mismatch', () => {
  const backupPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/backup-sim-bosp-alsix-2026-12-16__1__b6626216.json'
  );
  const raw = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  const state = createDefaultAppState();
  state.school = raw.school ?? state.school;
  state.meeting = raw.meeting ?? state.meeting;
  state.sisaDana2026 = raw.sisaDana2026 ?? state.sisaDana2026;
  state.rkasItems = upgradeCachedRkasIfLegacy(raw.rkasItems, state.rkasItems);

  const report = evaluateJuknisCompliance(state);

  assert.equal(report.totalChecks, 8);
  assert.equal(report.overallCompliant, false);
  assert.equal(report.failCount, 1);
  assert.equal(report.warnCount, 1);
  assert.equal(report.passCount, 6);

  const bukuCheck = report.checks.find((c) => c.id === 'buku-min-10');
  assert.equal(bukuCheck?.status, 'fail');
  assert.match(bukuCheck?.catatan ?? '', /48\.000/);

  const rekCheck = report.checks.find((c) => c.id === 'rekening-klasifikasi-arkas');
  assert.equal(rekCheck?.status, 'warn');
  assert.match(rekCheck?.catatan ?? '', /Asesmen Digital/i);

  const tahap1Check = report.checks.find((c) => c.id === 'tahap1-plafon-50');
  assert.equal(tahap1Check?.status, 'pass');
});

test('evaluateJuknisCompliance flags Tahap 1 disbursement cap breach when user forces > 50% into Jan–Jun', () => {
  const state = createDefaultAppState();
  for (const id of ['rk-1', 'rk-2', 'rk-27']) {
    const item = state.rkasItems.find((i) => i.id === id);
    if (item) {
      item.arkasSchedule = { mode: 'tahap1', tahap1Month: 3 };
    }
  }
  const report = evaluateJuknisCompliance(state);
  const tahap1Check = report.checks.find((c) => c.id === 'tahap1-plafon-50');
  assert.equal(tahap1Check?.status, 'fail');
  assert.equal(report.overallCompliant, false);
});

test('evaluateJuknisCompliance warns when bottle press uses bundled Paket >= Rp 1jt and isolates Cetak Buku Karya Murid from 10% SIPLah book quota', () => {
  const state = createDefaultAppState();
  // Downgrade SIPLah book slightly below 10% to prove student book printing (27.5jt) does NOT mask a library shortfall
  const libBook = state.rkasItems.find((i) => i.id === 'rk-2');
  const press = state.rkasItems.find((i) => i.id === 'rk-4');
  assert.ok(libBook);
  assert.ok(press);

  libBook.volume = 1;
  libBook.hargaSatuan = 22500000; // 22.5jt (8.98% < 10%)
  press.volume = 1;
  press.satuan = 'Paket';
  press.hargaSatuan = 8500000;

  const report = evaluateJuknisCompliance(state);
  assert.equal(report.checks.find((c) => c.id === 'buku-min-10')?.status, 'fail');
  assert.equal(
    report.checks.find((c) => c.id === 'rekening-klasifikasi-arkas')?.status,
    'warn'
  );
});
