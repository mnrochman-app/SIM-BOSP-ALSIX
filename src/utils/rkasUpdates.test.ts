import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createDefaultAppState } from '../data/defaultData';
import { AppState, RkasItem } from '../types';
import { buildArkasMonthlyWorksheet } from './arkasWorksheet';
import { computeRkasSummary } from './calculations';
import { evaluateJuknisCompliance } from './juknisAudit';
import {
  applyAuditBottlePressAndBookAdjustment,
  hasEpsonScannerItem,
  hasStudentBookPrinting,
  isUnmodifiedBackup11Dec18,
  isUnmodifiedBackup9,
  isUnmodifiedDefault27WithPackagePress,
  upgradeCachedRkasIfLegacy,
} from './rkasUpdates';

function makeMock27OfficialDefaults(): RkasItem[] {
  const baseItem = createDefaultAppState().rkasItems[0];
  return Array.from({ length: 27 }, (_, idx) => {
    const id = `rk-${idx + 1}`;
    if (id === 'rk-3') {
      return { ...baseItem, id, volume: 202, satuan: 'Eks', hargaSatuan: 125000 };
    }
    if (id === 'rk-9') {
      return { ...baseItem, id, volume: 10, satuan: 'Unit', hargaSatuan: 500000 };
    }
    if (id === 'rk-27') {
      return {
        ...baseItem,
        id,
        program: 'Penyediaan Mesin Scanner Ijazah Digital',
        uraian: 'Pengadaan 1 unit Mesin Scanner Ijazah & Dokumen Epson DS-1730',
      };
    }
    return { ...baseItem, id };
  });
}

test('upgradeCachedRkasIfLegacy auto-upgrades the Dec 18 11-item backup JSON to 220 eks student book printing & 10 unit bottle press with 8/8 Juknis compliance', () => {
  const backupPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/backup-sim-bosp-alsix-2026-12-18_67497461.json'
  );
  const parsed = JSON.parse(fs.readFileSync(backupPath, 'utf8')) as AppState;
  const defaults = createDefaultAppState();

  assert.equal(isUnmodifiedBackup11Dec18(parsed.rkasItems), true);

  const upgradedItems = upgradeCachedRkasIfLegacy(
    parsed.rkasItems,
    defaults.rkasItems
  );
  assert.equal(upgradedItems.length, 11);
  assert.equal(upgradedItems.find((i) => i.id === 'rk-1')?.volume, 15);
  assert.equal(upgradedItems.find((i) => i.id === 'rk-4')?.volume, 10);
  assert.equal(upgradedItems.find((i) => i.id === 'rk-4')?.hargaSatuan, 500000);
  assert.equal(upgradedItems.find((i) => i.id === 'rk-28')?.volume, 220);
  assert.equal(upgradedItems.find((i) => i.id === 'rk-28')?.hargaSatuan, 125000);

  const upgradedState: AppState = {
    ...defaults,
    ...parsed,
    rkasItems: upgradedItems,
  };

  const summary = computeRkasSummary(upgradedState);
  assert.equal(summary.totalBelanjaRkas, 250480000);
  assert.equal(summary.selisihAnggaran, 0);
  assert.ok(summary.bukuPercent >= 10);

  const worksheet = buildArkasMonthlyWorksheet(upgradedState);
  assert.equal(worksheet.totalSudahDianggarkan, 250480000);
  assert.equal(worksheet.totalBelumDianggarkan, 0);
  assert.equal(worksheet.isTahap1Compliant, true);

  const report = evaluateJuknisCompliance(upgradedState);
  assert.equal(report.overallCompliant, true);
  assert.equal(report.failCount, 0);
  assert.equal(report.warnCount, 0);
  assert.equal(report.passCount, 8);
});

test('upgradeCachedRkasIfLegacy auto-upgrades the 9-item backup JSON with Epson DS-1730 & 6-month ekskul', () => {
  const backupPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/backup-sim-bosp-alsix-2026-12-16__1__b6626216.json'
  );
  const parsed = JSON.parse(fs.readFileSync(backupPath, 'utf8')) as AppState;
  const defaults = createDefaultAppState();

  assert.equal(isUnmodifiedBackup9(parsed.rkasItems), true);
  assert.equal(hasEpsonScannerItem(parsed.rkasItems), false);

  const upgradedItems = upgradeCachedRkasIfLegacy(
    parsed.rkasItems,
    defaults.rkasItems
  );
  assert.equal(upgradedItems.length, 10);
  assert.equal(hasEpsonScannerItem(upgradedItems), true);

  const upgradedState: AppState = {
    ...defaults,
    ...parsed,
    rkasItems: upgradedItems,
  };

  const summary = computeRkasSummary(upgradedState);
  assert.equal(summary.totalBelanjaRkas, 250480000);
  assert.equal(summary.selisihAnggaran, 0);

  const worksheet = buildArkasMonthlyWorksheet(upgradedState);
  assert.equal(worksheet.totalSudahDianggarkan, 250480000);
  assert.equal(worksheet.totalBelumDianggarkan, 0);
  assert.equal(worksheet.isTahap1Compliant, true);

  const ekskulMatrix = worksheet.itemMatrix.find((r) => r.item.id === 'rk-7');
  assert.ok(ekskulMatrix);
  assert.deepEqual(
    ekskulMatrix.monthlyQuantities,
    [1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0]
  );
  assert.equal(ekskulMatrix.grandTotal, 9000000);

  const scannerRow = worksheet.byMonth[7].find((r) => r.itemId === 'rk-27');
  assert.ok(scannerRow);
  assert.equal(scannerRow.total, 9300000);
});

test('upgradeCachedRkasIfLegacy preserves custom schedule while upgrading legacy 26-item defaults', () => {
  const official27 = makeMock27OfficialDefaults();
  const legacy26 = official27
    .filter((i) => i.id !== 'rk-27')
    .map((i) => {
      if (i.id === 'rk-4') return { ...i, volume: 20, hargaSatuan: 400000 };
      if (i.id === 'rk-25') return { ...i, hargaSatuan: 7500000 };
      if (i.id === 'rk-23') {
        return {
          ...i,
          arkasSchedule: { mode: 'tahap1' as const, tahap1Month: 4 },
        };
      }
      return i;
    });

  const upgraded = upgradeCachedRkasIfLegacy(legacy26, official27);
  assert.equal(upgraded.length, 27);
  assert.equal(hasEpsonScannerItem(upgraded), true);
  assert.equal(
    upgraded.find((i) => i.id === 'rk-23')?.arkasSchedule?.mode,
    'tahap1'
  );
  assert.equal(
    upgraded.find((i) => i.id === 'rk-23')?.arkasSchedule?.tahap1Month,
    4
  );
});

test('upgradeCachedRkasIfLegacy upgrades prior 27-item defaults with Paket bottle press & 65k antologi to Rp 500rb press & Rp 125rb cetak buku karya murid', () => {
  const official27 = makeMock27OfficialDefaults();
  const prev27 = official27.map((i) => {
    if (i.id === 'rk-3') return { ...i, hargaSatuan: 65000 };
    if (i.id === 'rk-9') return { ...i, volume: 1, satuan: 'Paket', hargaSatuan: 8500000 };
    if (i.id === 'rk-23') return { ...i, arkasSchedule: { mode: 'tahap1' as const, tahap1Month: 3 } };
    return i;
  });

  assert.equal(isUnmodifiedDefault27WithPackagePress(prev27), true);
  const upgraded = upgradeCachedRkasIfLegacy(prev27, official27);
  assert.equal(upgraded.find((i) => i.id === 'rk-3')?.hargaSatuan, 125000);
  assert.equal(upgraded.find((i) => i.id === 'rk-9')?.volume, 10);
  assert.equal(upgraded.find((i) => i.id === 'rk-9')?.hargaSatuan, 500000);
  assert.equal(upgraded.find((i) => i.id === 'rk-23')?.arkasSchedule?.mode, 'tahap1');
});

test('applyAuditBottlePressAndBookAdjustment brings Backup JSON to 8/8 Juknis compliance with Rp 500rb bottle press & Rp 125rb student book printing', () => {
  const backupPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/backup-sim-bosp-alsix-2026-12-16__1__b6626216.json'
  );
  const raw = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  const defaults = createDefaultAppState();
  const baseItems = upgradeCachedRkasIfLegacy(raw.rkasItems, defaults.rkasItems);

  const adjustedItems = applyAuditBottlePressAndBookAdjustment(
    baseItems,
    defaults.school.paguBospReguler
  );
  assert.equal(hasStudentBookPrinting(adjustedItems), true);

  const adjustedState: AppState = {
    ...defaults,
    ...raw,
    rkasItems: adjustedItems,
  };

  const summary = computeRkasSummary(adjustedState);
  assert.equal(summary.totalBelanjaRkas, 250480000);
  assert.equal(summary.selisihAnggaran, 0);
  assert.ok(summary.bukuPercent >= 10);

  const press = adjustedItems.find((i) => i.id === 'rk-4');
  assert.equal(press?.volume, 2);
  assert.equal(press?.hargaSatuan, 500000);

  const bookPrint = adjustedItems.find((i) => i.hargaSatuan === 125000);
  assert.ok(bookPrint);
  assert.equal(bookPrint.volume, 20);

  const report = evaluateJuknisCompliance(adjustedState);
  assert.equal(report.overallCompliant, true);
  assert.equal(report.failCount, 0);
  assert.equal(report.warnCount, 0);
  assert.equal(report.passCount, 8);
});
