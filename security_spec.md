# Security Specification — SIM-BOSP ALSIX Firestore Rules

## 1. Data Invariants
1. **Default Deny & Verified Identity**: Seluruh path yang tidak diizinkan secara eksplisit ditolak (`allow read, write: if false`). Semua operasi tulis mewajibkan `request.auth != null && request.auth.token.email_verified == true`.
2. **Bootstrapped Admin & Zero Self-Escalation**: Admin utama di-bootstrap melalui email terverifikasi `mnrochman@gmail.com` (`request.auth.token.email_verified == true`) atau keberadaan dokumen `/admins/{request.auth.uid}`. Pengguna biasa tidak dapat menulis `/admins/{uid}` maupun mengubah `role` sendiri di `/workspaces/{workspaceId}/members/{memberUid}`.
3. **Master Gate (Relational Sync)**: Akses ke subcollection `/sections/{sectionId}` dan `/realisasiEntries/{entryId}` selalu memverifikasi eksistensi `/workspaces/{workspaceId}` dan keanggotaan aktif pengguna (`isAdmin()` atau `exists(/workspaces/{workspaceId}/members/$(request.auth.uid))`). Pencabutan dokumen keanggotaan seketika mencabut seluruh akses sub-resource.
4. **PII Isolation (Split Collection)**: Alamat email disimpan terpisah di `/users/{uid}/private/info` dan hanya dapat dibaca oleh `isOwner(uid) || isAdmin()`. Dokumen `/users/{uid}` dan `/workspaces/{workspaceId}/members/{memberUid}` bebas PII email.
5. **Path Variable & Payload Hardening**: Seluruh path ID (`uid`, `workspaceId`, `memberUid`, `inviteKey`, `sectionId`, `entryId`) divalidasi dengan `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 karakter; `inviteKey` wajib 64 karakter hex SHA-256). Semua string wajib memiliki batas `.size()`.
6. **Temporal & Immutable Integrity**: `createdAt == request.time` pada `create` dan tetap immutable saat `update`. `updatedAt == request.time` pada setiap `create`/`update`. `ownerId`, `uid`, `sectionId`, dan `addedByUid` immutable setelah dibuat.
7. **Atomicity Guarantee on Invite Claim**: Saat anggota baru mengklaim undangan (`/workspaces/{workspaceId}/invites/{inviteKey}` -> `status: 'claimed'`), rules mewajibkan `existsAfter` / `getAfter` dokumen `/workspaces/{workspaceId}/members/{request.auth.uid}` dengan peran yang cocok secara atomik dalam satu batch.
8. **Secure List Queries**: Tidak ada `allow list: if isSignedIn();`. `invites` hanya dapat di-list oleh `isAdmin()`. `users/{uid}/private` menolak `list` sama sekali. `sections` dan `realisasiEntries` membatasi akses hanya bagi `isWorkspaceAdmin(workspaceId)` atau `isWorkspaceMember(workspaceId)`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Read/Write on Workspace**: Request tanpa `request.auth` membaca `/workspaces/alsix-2027/sections/rkas` → `PERMISSION_DENIED`.
2. **Email Spoofing Admin Bypass**: Token dengan `email: "mnrochman@gmail.com"` tetapi `email_verified: false` mencoba menulis `/workspaces/alsix-2027` → `PERMISSION_DENIED`.
3. **Self-Assigned Admin Escalation**: User non-admin mencoba membuat `/admins/{ownUid}` → `PERMISSION_DENIED`.
4. **Shadow Field Injection on Workspace Section**: User mencoba menyisipkan `{ sectionId: "rkas", payload: {}, updatedByUid: uid, createdAt, updatedAt, isApprovedBypass: true }` → `PERMISSION_DENIED` (`hasOnly`).
5. **Identity Spoofing on Section Update**: Admin/member mencoba menulis `updatedByUid: "someone-else"` → `PERMISSION_DENIED`.
6. **Fake Client Timestamp on Create**: Payload mengirim `createdAt: Timestamp(2020-01-01)` alih-alih `request.time` → `PERMISSION_DENIED`.
7. **PII Leak Attempt**: User A (non-admin) mencoba `get` `/users/{userB}/private/info` → `PERMISSION_DENIED`.
8. **Invite Scraping List Attack**: User non-admin mencoba `list` `/workspaces/alsix-2027/invites` → `PERMISSION_DENIED`.
9. **Role Self-Upgrade by Viewer**: Anggota dengan `role: 'viewer'` mencoba update `/workspaces/alsix-2027/members/{ownUid}` menjadi `role: 'admin'` → `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Create dokumen `/workspaces/alsix-2027/realisasiEntries/{'a'.repeat(500)}` atau mengandung karakter `$`/`/`/`!` → `PERMISSION_DENIED`.
11. **Value Poisoning on Realisasi Entry**: Update `jumlahRealisasi: -999999` atau `uraian: 12345` atau string > 400 karakter → `PERMISSION_DENIED`.
12. **Terminal State Bypass on Claimed Invite**: Non-admin mencoba mengubah status undangan yang sudah `claimed` atau `revoked` kembali ke `pending` → `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist
- Master Gate: PASS (all subcollections verify parent workspace existence + membership/admin).
- Validation Blueprints: PASS (`isValid*` helpers called first on both `create` and `update`; no `resource`/`diff()` inside validation helpers).
- Path Hardening: PASS (`isValidId` / `isValidInviteKey` on single-doc ops; omitted on `list`).
- Tiered Identity Logic: PASS (Bootstrapped/Registry Admin vs Workspace Admin vs Workspace Viewer vs Self-claimant).
- Total Array Guarding: PASS (`payload.items` on `rkas` bounded `<= 300`, `checklistDoneIds` bounded `<= 200` with element[0] check).
- PII Isolation: PASS (email confined to `/users/{uid}/private/info` and hash-keyed `/workspaces/{workspaceId}/invites/{inviteKey}`).
- Atomicity Guarantee: PASS (invite claim requires `getAfter()` on matching member doc in same batch).
- Secure List Queries: PASS (strict admin/member gating, zero blanket `isSignedIn()` list rules).
