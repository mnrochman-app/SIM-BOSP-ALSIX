import test from 'node:test';
import assert from 'node:assert/strict';
import { Packer } from 'docx';
import { createDefaultAppState } from '../data/defaultData';
import {
  computeRealisasiSummary,
  DEFAULT_PREPARATION_CHECKLIST,
  generateRealisasiFromArkas,
  getSpjDocumentationGuide,
  mergeRealisasiReport,
} from './realisasiReporting';
import {
  buildRealisasiXlsxWorkbook,
  buildSptjmRealisasiDocx,
} from './realisasiExport';

test('generateRealisasiFromArkas syncs all 12 months cleanly without duplicates and reconciles to Rp 250.480.000', () => {
  const state = createDefaultAppState();
  const entries = generateRealisasiFromArkas(state, 'all', true);

  assert.ok(entries.length >= 25);
  state.realisasiReport = {
    ...mergeRealisasiReport(state.realisasiReport, state),
    entries,
  };

  const summary = computeRealisasiSummary(state);
  assert.equal(summary.totalRealisasi, 250480000);
  assert.equal(summary.sisaPaguAnggaran, 0);
  assert.equal(summary.persenSerapanTotal, 100);
  assert.equal(summary.syaratCairTahap2Terpenuhi, true);
  assert.equal(summary.sisaKasAkhir, 0);

  // Calling sync a second time must not duplicate already synced entries
  const secondPass = generateRealisasiFromArkas(state, 'all', true);
  assert.equal(secondPass.length, entries.length);
});

test('computeRealisasiSummary tracks Tahap 1 50% threshold and Belanja Operasi vs Modal breakdown', () => {
  const state = createDefaultAppState();
  const t1Only = generateRealisasiFromArkas(state, 1, true);
  state.realisasiReport = {
    ...mergeRealisasiReport(state.realisasiReport, state),
    entries: t1Only,
    checklistDoneIds: ['prep-bku-tutup', 'prep-rekening-koran'],
  };

  const summary = computeRealisasiSummary(state);
  assert.equal(summary.realisasiTahap2, 0);
  assert.ok(summary.realisasiTahap1 >= summary.minimalTahap1Wajib50Persen);
  assert.equal(summary.syaratCairTahap2Terpenuhi, true);
  assert.ok(summary.realisasiBelanjaModalBuku > 0);
  assert.ok(summary.realisasiBelanjaModalPeralatan > 0);
  assert.ok(summary.realisasiBelanjaOperasi > 0);
  assert.equal(summary.checklistTotal, DEFAULT_PREPARATION_CHECKLIST.length);
  assert.equal(summary.checklistDone, 2);

  const k02 = summary.byComponent.find((c) => c.komponenId === 2);
  assert.ok(k02);
  assert.equal(k02.kode, 'K-02');
  assert.ok(k02.nama.includes('Perpustakaan'));
  assert.equal(k02.realisasiTahap1, 25380000);
});

test('realisasi exports build valid XLSX workbook and SPTJM DOCX document', async () => {
  const state = createDefaultAppState();
  state.realisasiReport = {
    ...mergeRealisasiReport(state.realisasiReport, state),
    entries: generateRealisasiFromArkas(state, 'all', true),
  };

  const wb = buildRealisasiXlsxWorkbook(state);
  assert.deepEqual(wb.SheetNames, [
    'Rekap K7 Realisasi',
    'Rekon BKU 12 Bulan',
    'Rincian SPJ & Pajak',
  ]);

  const doc = buildSptjmRealisasiDocx(state, 'tahunan');
  const buf = await Packer.toBuffer(doc);
  assert.ok(buf.byteLength > 2000);
});

test('getSpjDocumentationGuide generates accurate SPJ requirements for SIPLah modal, audio, arts/sports < 1jt, and honorarium', () => {
  const state = createDefaultAppState();
  const guides = state.rkasItems.map((it) => getSpjDocumentationGuide(it));
  assert.equal(guides.length, 13);

  const pcGuide = guides.find((g) => g.itemId === 'rk-sarpras-pc');
  assert.ok(pcGuide);
  assert.ok(pcGuide.kategoriSpj.includes('5.2.02'));
  assert.ok(pcGuide.dokumenWajib.some((d) => d.includes('KIB B')));
  assert.ok(pcGuide.pajakDanMeterai.includes('10.000'));

  const gitarGuide = guides.find((g) => g.itemId === 'rk-sarpras-gitar');
  assert.ok(gitarGuide);
  assert.ok(gitarGuide.kategoriSpj.includes('< Rp 1 Jt'));

  const matrasGuide = guides.find((g) => g.itemId === 'rk-sarpras-matras');
  assert.ok(matrasGuide);
  assert.ok(matrasGuide.kategoriSpj.includes('< Rp 1 Jt'));

  const sampahGuide = guides.find((g) => g.itemId === 'rk-adiwiyata-sampah');
  assert.ok(sampahGuide);
  assert.ok(sampahGuide.kodeRekeningHint.startsWith('5.1.02.01.01.0030'));

  const honorGuide = guides.find((g) => g.itemId === 'rk-honor-1');
  assert.ok(honorGuide);
  assert.ok(honorGuide.kategoriSpj.includes('Honorarium'));
});
