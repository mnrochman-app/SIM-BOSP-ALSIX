import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultAppState } from '../data/defaultData';
import {
  ALL_SECTION_IDS,
  assembleStateFromSections,
  diffRealisasiEntries,
  getDirtySectionIds,
  hashEmailSha256,
  sanitizeRealisasiEntryForFirestore,
  splitStateIntoSections,
  validateInviteEmailInput,
} from './cloudSync';
import { RealisasiEntry } from '../types';

test('splitStateIntoSections and assembleStateFromSections round-trip 13 RKAS items cleanly', () => {
  const state = createDefaultAppState();
  const { sections, realisasiEntries } = splitStateIntoSections(state);

  assert.deepEqual(Object.keys(sections).sort(), [...ALL_SECTION_IDS].sort());
  const rkasItems = sections.rkas.items as unknown[];
  assert.equal(rkasItems.length, 13);

  const rebuilt = assembleStateFromSections(createDefaultAppState(), sections, realisasiEntries);
  assert.equal(rebuilt.rkasItems.length, 13);
  assert.equal(rebuilt.school.namaSekolah, state.school.namaSekolah);
  assert.equal(rebuilt.school.paguBospReguler, 250480000);
  assert.equal(rebuilt.realisasiReport?.entries.length, realisasiEntries.length);
});

test('getDirtySectionIds detects only changed sections and skips no-op writes', () => {
  const state = createDefaultAppState();
  const { sections } = splitStateIntoSections(state);

  const first = getDirtySectionIds(sections, {});
  assert.equal(first.dirty.length, ALL_SECTION_IDS.length);

  // Identical state -> zero dirty sections
  const noop = getDirtySectionIds(sections, first.nextFingerprints);
  assert.deepEqual(noop.dirty, []);

  // Modify school name only -> only 'profile' is dirty
  const edited = createDefaultAppState();
  edited.school = { ...edited.school, namaSekolah: 'SMP Islam Al Azhar 6 Jakapermai' };
  const editedSections = splitStateIntoSections(edited).sections;
  const diff = getDirtySectionIds(editedSections, first.nextFingerprints);
  assert.deepEqual(diff.dirty, ['profile']);
});

test('sanitizeRealisasiEntryForFirestore omits undefined optional keys and enforces schema bounds', () => {
  const badEntry: RealisasiEntry = {
    id: 'bad/id with spaces!',
    rkasItemId: undefined,
    komponenBOSPId: 99,
    snpCode: 'SNP-1',
    kodeRekening: '5.1.02.01',
    tanggal: '2027-03-10',
    bulan: 15,
    tahap: 1,
    uraian: 'A'.repeat(500),
    rekanan: 'Vendor Test',
    nomorBukti: 'BKU-01',
    jumlahRealisasi: -500,
    ppnDipungut: 0,
    pphDipungut: 0,
    statusPajak: 'Bebas Pajak / SIPLah PMK 58',
    ntpn: undefined,
    kelengkapanSpj: true,
    status: 'terealisasi',
  };

  const sanitized = sanitizeRealisasiEntryForFirestore(badEntry);
  assert.match(sanitized.id as string, /^[a-zA-Z0-9_-]+$/);
  assert.equal('rkasItemId' in sanitized, false);
  assert.equal('ntpn' in sanitized, false);
  assert.equal(sanitized.komponenBOSPId, 12);
  assert.equal(sanitized.bulan, 12);
  assert.equal(sanitized.tahap, 2);
  assert.equal((sanitized.uraian as string).length, 400);
  assert.equal(sanitized.jumlahRealisasi, 0);
});

test('diffRealisasiEntries detects upserts and deletes accurately', () => {
  const e1: RealisasiEntry = {
    id: 'rel-1',
    komponenBOSPId: 2,
    snpCode: 'SNP-3',
    kodeRekening: '5.2.05.01',
    tanggal: '2027-02-10',
    bulan: 2,
    tahap: 1,
    uraian: 'Pengadaan Buku',
    rekanan: 'SIPLah',
    nomorBukti: 'INV-1',
    jumlahRealisasi: 10000000,
    ppnDipungut: 0,
    pphDipungut: 0,
    statusPajak: 'Bebas Pajak / SIPLah PMK 58',
    kelengkapanSpj: true,
    status: 'terealisasi',
  };

  const first = diffRealisasiEntries([e1], new Map());
  assert.equal(first.upserts.length, 1);
  assert.equal(first.deletes.length, 0);

  const noop = diffRealisasiEntries([e1], first.nextFingerprints);
  assert.equal(noop.upserts.length, 0);
  assert.equal(noop.deletes.length, 0);

  const deleted = diffRealisasiEntries([], first.nextFingerprints);
  assert.equal(deleted.upserts.length, 0);
  assert.deepEqual(deleted.deletes, ['rel-1']);
});

test('hashEmailSha256 produces deterministic 64-char lowercase hex and validates emails', async () => {
  const h1 = await hashEmailSha256('  Guru.Alsix@Gmail.com ');
  const h2 = await hashEmailSha256('guru.alsix@gmail.com');
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.match(h1, /^[a-f0-9]{64}$/);

  assert.equal(validateInviteEmailInput('bad-email').valid, false);
  assert.equal(validateInviteEmailInput('').valid, false);
  assert.equal(validateInviteEmailInput('  Bendahara@Alsix.sch.id ').valid, true);
});
