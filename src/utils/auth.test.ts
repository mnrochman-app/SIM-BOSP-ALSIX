import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUser,
  createSessionForRole,
  PRESET_ACCOUNTS,
} from './auth';

test('createSessionForRole creates valid admin and viewer sessions with correct defaults', () => {
  const admin = createSessionForRole('admin');
  assert.equal(admin.role, 'admin');
  assert.equal(admin.username, 'admin.bosp');
  assert.equal(admin.name, PRESET_ACCOUNTS.admin.name);
  assert.ok(admin.loggedInAt);

  const viewer = createSessionForRole('viewer', 'Bpk. H. Rahmat (Pengawas)');
  assert.equal(viewer.role, 'viewer');
  assert.equal(viewer.username, 'viewer.sekolah');
  assert.equal(viewer.name, 'Bpk. H. Rahmat (Pengawas)');
  assert.ok(viewer.loggedInAt);
});

test('authenticateUser logs in Admin with valid credentials or preset username', () => {
  const res1 = authenticateUser('admin.bosp', 'alsix2027');
  assert.equal(res1.success, true);
  assert.equal(res1.session?.role, 'admin');

  const res2 = authenticateUser('admin', 'admin123', 'admin');
  assert.equal(res2.success, true);
  assert.equal(res2.session?.role, 'admin');
});

test('authenticateUser logs in Viewer with valid credentials or preset username', () => {
  const res1 = authenticateUser('viewer.sekolah', 'viewer2027');
  assert.equal(res1.success, true);
  assert.equal(res1.session?.role, 'viewer');

  const res2 = authenticateUser('pengawas', 'alsix2027', 'viewer');
  assert.equal(res2.success, true);
  assert.equal(res2.session?.role, 'viewer');
});

test('authenticateUser rejects empty username or empty password', () => {
  const emptyUser = authenticateUser('', 'alsix2027');
  assert.equal(emptyUser.success, false);
  assert.ok(emptyUser.error?.includes('masukkan username'));

  const emptyPass = authenticateUser('admin', '');
  assert.equal(emptyPass.success, false);
  assert.ok(emptyPass.error?.includes('masukkan password'));
});
