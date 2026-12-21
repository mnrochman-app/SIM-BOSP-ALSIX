/**
 * Security Rules Test Specification (Dirty Dozen) for SIM-BOSP ALSIX.
 *
 * Run against Firebase Emulator Suite when @firebase/rules-unit-testing is available:
 *   firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');

test('firestore.rules enforces Eight Pillars structural invariants for Dirty Dozen', () => {
  const rules = fs.readFileSync(RULES_PATH, 'utf8');

  // Pillar 1 & Global Safety Net
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  // Dirty Dozen #2: Email spoofing guard requires email_verified == true
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // Dirty Dozen #3: Zero self-escalation on /admins/{uid}
  assert.match(rules, /match \/admins\/\{uid\}/);
  assert.match(rules, /allow create: if isAdmin\(\)/);

  // Dirty Dozen #4: Strict hasAll & hasOnly keys in validators
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);

  // Dirty Dozen #5 & #6: Identity + server timestamp checks
  assert.match(rules, /data\.updatedByUid == request\.auth\.uid/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);

  // Dirty Dozen #7: PII isolation on /users/{uid}/private/info
  assert.match(rules, /match \/private\/info/);
  assert.match(rules, /allow list: if false;/);

  // Dirty Dozen #8: No blanket list on invites
  assert.match(rules, /match \/invites\/\{inviteKey\}/);
  assert.match(rules, /allow list: if isAdmin\(\);/);

  // Dirty Dozen #10: Path ID hardening
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /function isValidInviteKey\(key\)/);

  // Dirty Dozen #12: Terminal state lock on invite status & atomicity
  assert.match(rules, /existing\(\)\.status == 'pending'/);
  assert.match(rules, /getAfter\(/);
});
