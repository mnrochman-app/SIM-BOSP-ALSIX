import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultAppState } from '../data/defaultData';
import { upgradeCachedRkasIfLegacy } from './rkasUpdates';
import { evaluateJuknisCompliance } from './juknisAudit';

test('evaluateJuknisCompliance honestly reflects the 3 uploaded PDFs (Tahapan, Tahunan, Triwulan)', () => {
  const state = createDefaultAppState();
  const report = evaluateJuknisCompliance(state);

  assert.equal(report.totalChecks, 8);
  assert.equal(report.overallCompliant, false);
  assert.equal(report.failCount, 3); // neraca-berimbang, tahap1-plafon-50, rekening-klasifikasi-arkas
  assert.equal(report.warnCount, 1); // honorarium 39.76% (> 35% warn, <= 40% cap)
  assert.equal(report.passCount, 4);
  assert.equal(report.checks.find((c) => c.id === 'neraca-berimbang')?.status, 'fail');
  assert.equal(report.checks.find((c) => c.id === 'tahap1-plafon-50')?.status, 'fail');
  assert.equal(report.checks.find((c) => c.id === 'honorarium-max-40')?.status, 'warn');
  assert.equal(report.checks.find((c) => c.id === 'buku-min-10')?.status, 'pass');
  assert.equal(report.checks.find((c) => c.id === 'rekening-klasifikasi-arkas')?.status, 'fail');
  assert.match(
    report.checks.find((c) => c.id === 'rekening-klasifikasi-arkas')?.catatan ?? '',
    /Gitar Klasik|Printer|Scanner/i
  );
  assert.ok(report.tahap1Percent > 50); // Rp 147.830.000 / Rp 250.480.000 = 59.02%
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
  for (const id of ['rk-pdf-laptop-1', 'rk-pdf-laptop-2', 'rk-pdf-scanner', 'rk-pdf-speaker']) {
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

test('evaluateJuknisCompliance flags Buku K-02 shortfall below 10% and misplaced ICT component', () => {
  const state = createDefaultAppState();
  const libBook = state.rkasItems.find((i) => i.id === 'rk-pdf-buku');
  const laptop = state.rkasItems.find((i) => i.id === 'rk-pdf-laptop-2');
  assert.ok(libBook);
  assert.ok(laptop);

  libBook.volume = 1;
  libBook.hargaSatuan = 22500000; // 22.5jt (8.98% < 10%)
  laptop.komponenBOSPId = 5; // misplaced ICT outside K-09

  const report = evaluateJuknisCompliance(state);
  assert.equal(report.checks.find((c) => c.id === 'buku-min-10')?.status, 'fail');
  assert.equal(
    report.checks.find((c) => c.id === 'rekening-klasifikasi-arkas')?.status,
    'fail'
  );
});
