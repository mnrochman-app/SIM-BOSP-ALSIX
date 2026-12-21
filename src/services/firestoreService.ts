import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  WORKSPACE_ID,
} from '../firebase';
import { AppState, RealisasiEntry, UserRole } from '../types';
import {
  ALL_SECTION_IDS,
  hashEmailSha256,
  normalizeEmail,
  sanitizeRealisasiEntryForFirestore,
  SectionId,
  splitStateIntoSections,
} from '../utils/cloudSync';

export interface WorkspaceMetaDoc {
  name: string;
  tahunAnggaran: string;
  npsn: string;
  ownerId: string;
  seeded: boolean;
  revision: number;
  updatedByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkspaceMemberDoc {
  uid: string;
  displayName: string;
  role: UserRole;
  addedByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkspaceInviteDoc {
  inviteKey: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'pending' | 'claimed' | 'revoked';
  claimedByUid?: string;
  createdByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkspaceAccessResult {
  authorized: boolean;
  role: UserRole;
  isGlobalAdmin: boolean;
  claimedInvite?: boolean;
  reason?: 'unverified' | 'not-member';
}

function getSafeDisplayName(user: User): string {
  const name = (user.displayName || user.email?.split('@')[0] || 'Pengguna ALSIX').trim();
  return name.slice(0, 120) || 'Pengguna ALSIX';
}

function getAvatarLetter(name: string): string {
  const letter = name.trim().charAt(0).toUpperCase();
  return letter || 'U';
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const uid = user.uid;
  const displayName = getSafeDisplayName(user);
  const avatarLetter = getAvatarLetter(displayName);
  const normalizedEmail = normalizeEmail(user.email);

  const publicPath = `users/${uid}`;
  const publicRef = doc(db, 'users', uid);
  try {
    const snap = await getDoc(publicRef);
    if (!snap.exists()) {
      await setDoc(publicRef, {
        uid,
        displayName,
        avatarLetter,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      if (existing.displayName !== displayName || existing.avatarLetter !== avatarLetter) {
        await updateDoc(publicRef, {
          displayName,
          avatarLetter,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }

  const privatePath = `users/${uid}/private/info`;
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const snap = await getDoc(privateRef);
    if (!snap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: normalizedEmail,
        updatedAt: serverTimestamp(),
      });
    } else if (snap.data().email !== normalizedEmail) {
      await updateDoc(privateRef, {
        email: normalizedEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function resolveWorkspaceAccess(user: User): Promise<WorkspaceAccessResult> {
  if (!user.emailVerified || !user.email) {
    return {
      authorized: false,
      role: 'viewer',
      isGlobalAdmin: false,
      reason: 'unverified',
    };
  }

  const email = normalizeEmail(user.email);
  if (email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return {
      authorized: true,
      role: 'admin',
      isGlobalAdmin: true,
    };
  }

  // Check /admins/{uid}
  const adminRef = doc(db, 'admins', user.uid);
  try {
    const adminSnap = await getDoc(adminRef);
    if (adminSnap.exists()) {
      return {
        authorized: true,
        role: 'admin',
        isGlobalAdmin: true,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
  }

  // Check /workspaces/{workspaceId}/members/{uid}
  const memberRef = doc(db, 'workspaces', WORKSPACE_ID, 'members', user.uid);
  try {
    const memberSnap = await getDoc(memberRef);
    if (memberSnap.exists()) {
      const data = memberSnap.data() as WorkspaceMemberDoc;
      return {
        authorized: true,
        role: data.role === 'admin' ? 'admin' : 'viewer',
        isGlobalAdmin: false,
      };
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `workspaces/${WORKSPACE_ID}/members/${user.uid}`
    );
  }

  // Probe own SHA-256 invite document (if non-existent, rule denies resource.data read cleanly)
  const inviteKey = await hashEmailSha256(email);
  const inviteRef = doc(db, 'workspaces', WORKSPACE_ID, 'invites', inviteKey);
  try {
    const inviteSnap = await getDoc(inviteRef);
    if (inviteSnap.exists()) {
      const invite = inviteSnap.data() as WorkspaceInviteDoc;
      if (invite.status === 'pending' && normalizeEmail(invite.email) === email) {
        const displayName = getSafeDisplayName(user);
        const batch = writeBatch(db);
        batch.set(memberRef, {
          uid: user.uid,
          displayName,
          role: invite.role,
          addedByUid: invite.createdByUid,
          inviteKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.update(inviteRef, {
          status: 'claimed',
          claimedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return {
          authorized: true,
          role: invite.role,
          isGlobalAdmin: false,
          claimedInvite: true,
        };
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes('permission')) {
      handleFirestoreError(
        err,
        OperationType.GET,
        `workspaces/${WORKSPACE_ID}/invites/${inviteKey}`
      );
    }
  }

  return {
    authorized: false,
    role: 'viewer',
    isGlobalAdmin: false,
    reason: 'not-member',
  };
}

export async function fetchWorkspaceMeta(): Promise<WorkspaceMetaDoc | null> {
  const path = `workspaces/${WORKSPACE_ID}`;
  try {
    const snap = await getDoc(doc(db, 'workspaces', WORKSPACE_ID));
    return snap.exists() ? (snap.data() as WorkspaceMetaDoc) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeWorkspaceCloud(handlers: {
  onMeta: (meta: WorkspaceMetaDoc | null) => void;
  onSections: (
    sections: Partial<Record<SectionId, Record<string, unknown>>>,
    existingIds: Set<SectionId>
  ) => void;
  onRealisasiEntries: (entries: RealisasiEntry[], existingIds: Set<string>) => void;
  onError: (error: unknown, operationType: OperationType, path: string) => void;
}): () => void {
  const workspacePath = `workspaces/${WORKSPACE_ID}`;
  const unsubMeta = onSnapshot(
    doc(db, 'workspaces', WORKSPACE_ID),
    (snap) => {
      handlers.onMeta(snap.exists() ? (snap.data() as WorkspaceMetaDoc) : null);
    },
    (error) => handlers.onError(error, OperationType.GET, workspacePath)
  );

  const sectionsPath = `workspaces/${WORKSPACE_ID}/sections`;
  const unsubSections = onSnapshot(
    query(collection(db, 'workspaces', WORKSPACE_ID, 'sections'), limit(20)),
    (snapshot) => {
      const nextSections: Partial<Record<SectionId, Record<string, unknown>>> = {};
      const existingIds = new Set<SectionId>();
      snapshot.forEach((d) => {
        const id = d.id as SectionId;
        if (ALL_SECTION_IDS.includes(id)) {
          existingIds.add(id);
          const data = d.data() as { payload?: Record<string, unknown> };
          if (data?.payload && typeof data.payload === 'object') {
            nextSections[id] = data.payload;
          }
        }
      });
      handlers.onSections(nextSections, existingIds);
    },
    (error) => handlers.onError(error, OperationType.LIST, sectionsPath)
  );

  const entriesPath = `workspaces/${WORKSPACE_ID}/realisasiEntries`;
  const unsubEntries = onSnapshot(
    query(collection(db, 'workspaces', WORKSPACE_ID, 'realisasiEntries'), limit(500)),
    (snapshot) => {
      const entries: RealisasiEntry[] = [];
      const existingIds = new Set<string>();
      snapshot.forEach((d) => {
        existingIds.add(d.id);
        const data = d.data() as Record<string, unknown>;
        entries.push({
          id: String(data.id || d.id),
          rkasItemId: typeof data.rkasItemId === 'string' ? data.rkasItemId : undefined,
          komponenBOSPId: Number(data.komponenBOSPId) || 1,
          snpCode: String(data.snpCode || 'SNP-6'),
          kodeRekening: String(data.kodeRekening || '5.1.02'),
          tanggal: String(data.tanggal || '2027-01-15'),
          bulan: Number(data.bulan) || 1,
          tahap: Number(data.tahap) === 2 ? 2 : 1,
          uraian: String(data.uraian || ''),
          rekanan: String(data.rekanan || ''),
          nomorBukti: String(data.nomorBukti || ''),
          jumlahRealisasi: Number(data.jumlahRealisasi) || 0,
          ppnDipungut: Number(data.ppnDipungut) || 0,
          pphDipungut: Number(data.pphDipungut) || 0,
          statusPajak: (data.statusPajak as RealisasiEntry['statusPajak']) || 'Bebas Pajak / SIPLah PMK 58',
          ntpn: typeof data.ntpn === 'string' ? data.ntpn : undefined,
          kelengkapanSpj: Boolean(data.kelengkapanSpj),
          status: data.status === 'proses' ? 'proses' : 'terealisasi',
        });
      });
      entries.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.id.localeCompare(b.id));
      handlers.onRealisasiEntries(entries, existingIds);
    },
    (error) => handlers.onError(error, OperationType.LIST, entriesPath)
  );

  return () => {
    unsubMeta();
    unsubSections();
    unsubEntries();
  };
}

export async function seedOrOverwriteWorkspace(
  user: User,
  state: AppState,
  workspaceAlreadyExists: boolean,
  existingSectionIds: Set<SectionId>,
  existingEntryIds: Set<string>
): Promise<void> {
  const { sections, realisasiEntries } = splitStateIntoSections(state);
  const path = `workspaces/${WORKSPACE_ID}`;
  try {
    const batch = writeBatch(db);
    const workspaceRef = doc(db, 'workspaces', WORKSPACE_ID);
    const safeName = (state.school.namaSekolah || 'SMP Islam Al Azhar 6').slice(0, 160);
    const safeTahun = (state.school.tahunAnggaran || '2027').slice(0, 12);
    const safeNpsn = (state.school.npsn || '00000000').slice(0, 32);

    if (!workspaceAlreadyExists) {
      batch.set(workspaceRef, {
        name: safeName,
        tahunAnggaran: safeTahun,
        npsn: safeNpsn,
        ownerId: user.uid,
        seeded: true,
        revision: 1,
        updatedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(workspaceRef, {
        name: safeName,
        tahunAnggaran: safeTahun,
        npsn: safeNpsn,
        seeded: true,
        revision: increment(1),
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
    }

    for (const id of ALL_SECTION_IDS) {
      const sRef = doc(db, 'workspaces', WORKSPACE_ID, 'sections', id);
      if (existingSectionIds.has(id)) {
        batch.update(sRef, {
          payload: sections[id],
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(sRef, {
          sectionId: id,
          payload: sections[id],
          updatedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const nextIds = new Set<string>();
    for (const entry of realisasiEntries.slice(0, 400)) {
      const sanitized = sanitizeRealisasiEntryForFirestore(entry);
      const id = sanitized.id as string;
      nextIds.add(id);
      const eRef = doc(db, 'workspaces', WORKSPACE_ID, 'realisasiEntries', id);
      if (existingEntryIds.has(id)) {
        const { id: _ignore, ...updateFields } = sanitized;
        void _ignore;
        batch.update(eRef, {
          ...updateFields,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(eRef, {
          ...sanitized,
          updatedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const oldId of existingEntryIds) {
      if (!nextIds.has(oldId)) {
        batch.delete(doc(db, 'workspaces', WORKSPACE_ID, 'realisasiEntries', oldId));
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushDirtyChanges(
  user: User,
  dirtySections: Array<{ id: SectionId; payload: Record<string, unknown> }>,
  existingSectionIds: Set<SectionId>,
  realisasiUpserts: Array<{ id: string; data: Record<string, unknown> }>,
  realisasiDeletes: string[],
  existingEntryIds: Set<string>
): Promise<void> {
  if (
    dirtySections.length === 0 &&
    realisasiUpserts.length === 0 &&
    realisasiDeletes.length === 0
  ) {
    return;
  }

  const path = `workspaces/${WORKSPACE_ID}/sections`;
  try {
    const batch = writeBatch(db);

    for (const sec of dirtySections) {
      const sRef = doc(db, 'workspaces', WORKSPACE_ID, 'sections', sec.id);
      if (existingSectionIds.has(sec.id)) {
        batch.update(sRef, {
          payload: sec.payload,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(sRef, {
          sectionId: sec.id,
          payload: sec.payload,
          updatedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const item of realisasiUpserts) {
      const eRef = doc(db, 'workspaces', WORKSPACE_ID, 'realisasiEntries', item.id);
      if (existingEntryIds.has(item.id)) {
        const { id: _ignore, ...updateFields } = item.data;
        void _ignore;
        batch.update(eRef, {
          ...updateFields,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(eRef, {
          ...item.data,
          updatedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const delId of realisasiDeletes) {
      batch.delete(doc(db, 'workspaces', WORKSPACE_ID, 'realisasiEntries', delId));
    }

    batch.update(doc(db, 'workspaces', WORKSPACE_ID), {
      revision: increment(1),
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listMembersAndInvites(): Promise<{
  members: WorkspaceMemberDoc[];
  invites: WorkspaceInviteDoc[];
}> {
  const membersPath = `workspaces/${WORKSPACE_ID}/members`;
  const invitesPath = `workspaces/${WORKSPACE_ID}/invites`;

  let members: WorkspaceMemberDoc[] = [];
  let invites: WorkspaceInviteDoc[] = [];

  try {
    const mSnap = await getDocs(
      query(collection(db, 'workspaces', WORKSPACE_ID, 'members'), limit(100))
    );
    members = mSnap.docs.map((d) => d.data() as WorkspaceMemberDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, membersPath);
  }

  try {
    const iSnap = await getDocs(
      query(collection(db, 'workspaces', WORKSPACE_ID, 'invites'), limit(100))
    );
    invites = iSnap.docs.map((d) => d.data() as WorkspaceInviteDoc);
  } catch (error) {
    // Workspace-level non-global admin may not list invites
    const msg = error instanceof Error ? error.message : String(error);
    if (!msg.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.LIST, invitesPath);
    }
  }

  return { members, invites };
}

export async function createWorkspaceInvite(
  adminUser: User,
  rawEmail: string,
  displayName: string,
  role: UserRole
): Promise<WorkspaceInviteDoc> {
  const email = normalizeEmail(rawEmail);
  const inviteKey = await hashEmailSha256(email);
  const path = `workspaces/${WORKSPACE_ID}/invites/${inviteKey}`;
  const safeDisplayName = (displayName.trim() || email.split('@')[0]).slice(0, 120);

  try {
    const ref = doc(db, 'workspaces', WORKSPACE_ID, 'invites', inviteKey);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        role,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        inviteKey,
        email,
        displayName: safeDisplayName,
        role,
        status: 'pending',
        createdByUid: adminUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      inviteKey,
      email,
      displayName: safeDisplayName,
      role,
      status: 'pending',
      createdByUid: adminUser.uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWorkspaceInvite(inviteKey: string): Promise<void> {
  const path = `workspaces/${WORKSPACE_ID}/invites/${inviteKey}`;
  try {
    await deleteDoc(doc(db, 'workspaces', WORKSPACE_ID, 'invites', inviteKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateWorkspaceMemberRole(
  memberUid: string,
  displayName: string,
  role: UserRole
): Promise<void> {
  const path = `workspaces/${WORKSPACE_ID}/members/${memberUid}`;
  try {
    await updateDoc(doc(db, 'workspaces', WORKSPACE_ID, 'members', memberUid), {
      displayName: displayName.slice(0, 120),
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeWorkspaceMember(memberUid: string): Promise<void> {
  const path = `workspaces/${WORKSPACE_ID}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'workspaces', WORKSPACE_ID, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
