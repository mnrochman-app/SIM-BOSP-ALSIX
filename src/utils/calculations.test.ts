import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState } from '../data/defaultData';
import {
  computeAuditReadiness,
  computeDocumentStatuses,
  computeRkasSummary,
  getItemStageSplit,
  getPerdanaChecklistItems,
  isInvitationDateValid,
  validateRkasCompliance,
} from './calculations';

test('default seed data sets Penerima BOSP Perdana TA 2027 (Sisa Dana 2026 Nihil / Rp 0) and reflects 3 PDF draft totals', () => {
  const state = createDefaultAppState();
  const summary = computeRkasSummary(state);
  assert.equal(summary.totalPaguReguler, 250480000);
  assert.equal(summary.totalSisaDana2026, 0);
  assert.equal(summary.totalDanaTersedia, 250480000);
  assert.equal(summary.totalBelanjaRkas, 240425000);
  assert.equal(summary.selisihAnggaran, 10055000);
  assert.equal(summary.honorariumTotal, 99600000); // 39.76% <= 40%
  assert.equal(summary.bukuTotal, 26600000); // 10.62% >= 10%
  assert.ok(summary.pemeliharaanPercent <= 20);
});

test('getItemStageSplit splits odd and even totals cleanly across Tahap 1 and Tahap 2', () => {
  const even = getItemStageSplit({ volume: 2, hargaSatuan: 500000 });
  assert.equal(even.total, 1000000);
  assert.equal(even.tahap1, 500000);
  assert.equal(even.tahap2, 500000);

  const odd = getItemStageSplit({ volume: 1, hargaSatuan: 1000001 });
  assert.equal(odd.total, 1000001);
  assert.equal(odd.tahap1 + odd.tahap2, odd.total);
  assert.equal(odd.tahap1, 500001);
  assert.equal(odd.tahap2, 500000);
});

test('getPerdanaChecklistItems returns 9 readiness items synced to manualChecklist keys', () => {
  const state = createDefaultAppState();
  const items = getPerdanaChecklistItems(state);
  assert.equal(items.length, 9);
  assert.deepEqual(
    items.map((item) => item.key),
    [
      'dapodikSinkronCutoff',
      'rekeningGiroAktif',
      'skTimBospTerbit',
      'rapatPerdanaYwamTerlaksana',
      'akunSiplahArkasCoretaxAktif',
      'cmsGiroSpesimenAktif',
      'baPemisahanDanaYwam',
      'labelKibStempelMeteraiSiap',
      'papanTransparansiLabTkaSiap',
    ]
  );
  assert.ok(items[0].label.includes(String(state.school.jumlahSiswaCutoff)));
  assert.ok(items[1].label.includes(state.school.namaSekolah));
});

test('segregation of duties flags Bendahara assigned as Notulis', () => {
  const state = createDefaultAppState();
  state.meeting.notulisId = 'st-2'; // Ratna Sari (Bendahara)
  state.meeting.notulisNama = 'Ratna Sari, S.E, M.MSi';
  const alerts = validateRkasCompliance(state);
  assert.ok(alerts.some((a) => a.id === 'segregation-notulis'));
  const audit = computeAuditReadiness(state);
  const notulisCheck = audit.checks.find((c) => c.id === 'chk-notulis-guru');
  assert.equal(notulisCheck?.passed, false);
});

test('honorarium exceeding 40% swasta cap triggers Juknis error alert', () => {
  const state = createDefaultAppState();
  const honItem = state.rkasItems.find((i) => i.komponenBOSPId === 12);
  assert.ok(honItem);
  honItem.hargaSatuan = 8800000; // 12 * 8.8jt = 105.6jt (42.16% > 40% swasta limit of 250.48jt)
  const alerts = validateRkasCompliance(state);
  assert.ok(alerts.some((a) => a.id === 'honorarium-over'));
});

test('buku K-02 under 10% and pemeliharaan K-08 over 20% trigger Juknis error alerts', () => {
  const state = createDefaultAppState();
  state.rkasItems = state.rkasItems.map((it) => {
    if (it.komponenBOSPId === 2) {
      return { ...it, volume: 1, hargaSatuan: 10000000 }; // < 10%
    }
    return it;
  });
  state.rkasItems.push({
    id: 'rk-test-k08',
    program: 'Pemeliharaan Ringan',
    uraian: 'Pengecatan ruang kelas',
    indikatorPBD: 'Iklim Keamanan',
    snpCode: 'SNP-5',
    komponenBOSPId: 8,
    kategoriBelanja: 'Pemeliharaan Sarpras & Asesmen',
    volume: 1,
    satuan: 'Paket',
    hargaSatuan: 55000000, // > 20% of 250.48jt
    pengusul: 'Sarpras',
    catatan: '',
  });
  const alerts = validateRkasCompliance(state);
  assert.ok(alerts.some((a) => a.id === 'buku-under-10'));
  assert.ok(alerts.some((a) => a.id === 'pemeliharaan-over-20'));
});

test('prohibited Juknis keyword triggers error alert', () => {
  const state = createDefaultAppState();
  state.rkasItems.push({
    id: 'rk-bad',
    program: 'Study Tour Kelas IX',
    uraian: 'Perjalanan wisata edukasi siswa',
    indikatorPBD: 'Karakter',
    snpCode: 'SNP-1',
    komponenBOSPId: 3,
    kategoriBelanja: 'Operasional & Pembelajaran',
    volume: 1,
    satuan: 'Kegiatan',
    hargaSatuan: 5000000,
    pengusul: 'Guru',
    catatan: '',
  });
  const alerts = validateRkasCompliance(state);
  assert.ok(alerts.some((a) => a.id.startsWith('prohibited-rk-bad')));
});

test('invitation date chronology validation requires invitation before meeting', () => {
  assert.equal(isInvitationDateValid('2026-12-14', '2026-12-18'), true);
  assert.equal(isInvitationDateValid('2026-12-18', '2026-12-18'), false);
  assert.equal(isInvitationDateValid('2026-12-20', '2026-12-18'), false);
});

test('document statuses compute Sinkron & Siap Cetak for all 8 documents when balanced, and Draf on raw PDF draft with Rp 10.055.000 gap', () => {
  const rawState = createDefaultAppState();
  const rawStatuses = computeDocumentStatuses(rawState);
  assert.equal(rawStatuses.length, 8);
  assert.equal(rawStatuses[4].status, 'Draf'); // sisa pagu Rp 10.055.000

  // Allocate exact Rp 10.055.000 remaining pagu to Speaker to verify balanced transition
  const state = createDefaultAppState();
  state.rkasItems = state.rkasItems.map((it) => {
    if (it.id === 'rk-pdf-speaker') {
      return { ...it, volume: 1, hargaSatuan: 21255000 }; // +10.055.000 -> total 250.480.000
    }
    return it;
  });
  const statuses = computeDocumentStatuses(state);
  assert.equal(statuses[4].id, 'rkas-2027');
  assert.equal(statuses[5].id, 'kertas-kerja-arkas');
  assert.equal(statuses[6].id, 'rkt-2027');
  assert.equal(statuses[7].id, 'rkjm-2027-2030');
  for (const s of statuses) {
    assert.equal(s.status, 'Sinkron & Siap Cetak');
  }
});
