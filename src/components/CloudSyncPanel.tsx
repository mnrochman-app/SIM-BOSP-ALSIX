import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { FIREBASE_PROJECT_ID, getQuotaUpgradeUrl, WORKSPACE_ID } from '../firebase';
import {
  createWorkspaceInvite,
  deleteWorkspaceInvite,
  listMembersAndInvites,
  removeWorkspaceMember,
  updateWorkspaceMemberRole,
  WorkspaceInviteDoc,
  WorkspaceMemberDoc,
} from '../services/firestoreService';
import { UserRole } from '../types';
import { validateInviteEmailInput } from '../utils/cloudSync';

export type CloudSyncStatus =
  | 'disconnected'
  | 'connecting'
  | 'synced'
  | 'saving'
  | 'needs-seed'
  | 'unauthorized'
  | 'quota-exceeded'
  | 'error';

interface CloudSyncPanelProps {
  firebaseUser: User | null;
  cloudStatus: CloudSyncStatus;
  cloudRole: UserRole | null;
  isGlobalAdmin: boolean;
  lastSyncedAt: string | null;
  cloudError: string | null;
  rkasItemCount: number;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onSeedWorkspace: () => Promise<void>;
  onForcePushLocal: () => Promise<void>;
  onRetryAccess: () => Promise<void>;
}

export const CloudSyncPanel: React.FC<CloudSyncPanelProps> = ({
  firebaseUser,
  cloudStatus,
  cloudRole,
  isGlobalAdmin,
  lastSyncedAt,
  cloudError,
  rkasItemCount,
  onGoogleSignIn,
  onGoogleSignOut,
  onSeedWorkspace,
  onForcePushLocal,
  onRetryAccess,
}) => {
  const [members, setMembers] = useState<WorkspaceMemberDoc[]>([]);
  const [invites, setInvites] = useState<WorkspaceInviteDoc[]>([]);
  const [loadingAccessList, setLoadingAccessList] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('viewer');
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const canManageMembers =
    Boolean(firebaseUser) &&
    (cloudStatus === 'synced' || cloudStatus === 'saving') &&
    (isGlobalAdmin || cloudRole === 'admin');

  const refreshAccessList = async () => {
    if (!canManageMembers) return;
    setLoadingAccessList(true);
    try {
      const res = await listMembersAndInvites();
      setMembers(res.members);
      setInvites(res.invites);
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat daftar anggota.',
      });
    } finally {
      setLoadingAccessList(false);
    }
  };

  useEffect(() => {
    if (canManageMembers) {
      void refreshAccessList();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManageMembers, firebaseUser?.uid]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const validation = validateInviteEmailInput(inviteEmail);
    if (!validation.valid) {
      setActionMsg({ type: 'err', text: validation.error || 'Email tidak valid.' });
      return;
    }
    setBusy(true);
    setActionMsg(null);
    try {
      await createWorkspaceInvite(firebaseUser, validation.normalized, inviteName, inviteRole);
      setInviteEmail('');
      setInviteName('');
      setActionMsg({
        type: 'ok',
        text: `Undangan ${validation.normalized} (${inviteRole === 'admin' ? 'Admin BOSP' : 'Viewer'}) berhasil disimpan. Saat pengguna masuk dengan Google, akses aktif otomatis.`,
      });
      await refreshAccessList();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan undangan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInvite = async (inviteKey: string, email: string) => {
    setBusy(true);
    setActionMsg(null);
    try {
      await deleteWorkspaceInvite(inviteKey);
      setActionMsg({ type: 'ok', text: `Undangan untuk ${email} telah dihapus.` });
      await refreshAccessList();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus undangan.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleChangeMemberRole = async (m: WorkspaceMemberDoc, nextRole: UserRole) => {
    setBusy(true);
    setActionMsg(null);
    try {
      await updateWorkspaceMemberRole(m.uid, m.displayName, nextRole);
      setActionMsg({
        type: 'ok',
        text: `Peran ${m.displayName} diperbarui ke ${nextRole === 'admin' ? 'Admin BOSP' : 'Viewer'}.`,
      });
      await refreshAccessList();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memperbarui peran.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (m: WorkspaceMemberDoc) => {
    setBusy(true);
    setActionMsg(null);
    try {
      await removeWorkspaceMember(m.uid);
      setActionMsg({ type: 'ok', text: `Akses ${m.displayName} telah dicabut.` });
      await refreshAccessList();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mencabut akses.',
      });
    } finally {
      setBusy(false);
    }
  };

  const statusMeta = (() => {
    switch (cloudStatus) {
      case 'synced':
        return {
          label: 'Tersinkron Real-Time Cloud',
          cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: <Cloud className="w-4 h-4 text-emerald-600" />,
        };
      case 'saving':
        return {
          label: 'Menyimpan Perubahan ke Cloud...',
          cls: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: <Loader2 className="w-4 h-4 text-amber-600 animate-spin" />,
        };
      case 'connecting':
        return {
          label: 'Menghubungkan ke Firestore...',
          cls: 'bg-sky-50 text-sky-800 border-sky-200',
          icon: <Loader2 className="w-4 h-4 text-sky-600 animate-spin" />,
        };
      case 'needs-seed':
        return {
          label: 'Workspace Cloud Kosong — Siap Inisialisasi',
          cls: 'bg-amber-50 text-amber-900 border-amber-300',
          icon: <Cloud className="w-4 h-4 text-amber-600" />,
        };
      case 'unauthorized':
        return {
          label: 'Menunggu Izin Admin Workspace',
          cls: 'bg-red-50 text-red-800 border-red-200',
          icon: <AlertCircle className="w-4 h-4 text-red-600" />,
        };
      case 'quota-exceeded':
        return {
          label: 'Kuota Harian Firestore Tercapai',
          cls: 'bg-red-50 text-red-800 border-red-200',
          icon: <AlertCircle className="w-4 h-4 text-red-600" />,
        };
      case 'error':
        return {
          label: 'Gangguan Sinkronisasi Cloud',
          cls: 'bg-red-50 text-red-800 border-red-200',
          icon: <CloudOff className="w-4 h-4 text-red-600" />,
        };
      default:
        return {
          label: 'Mode Lokal (Belum Terhubung Cloud)',
          cls: 'bg-slate-100 text-slate-700 border-slate-200',
          icon: <CloudOff className="w-4 h-4 text-slate-500" />,
        };
    }
  })();

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-[#065F46]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Sinkronisasi Cloud Firebase Firestore
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Hubungkan akun Google agar perubahan RKAS, Jadwal ARKAS, RKT, RKJM, dan Pelaporan Realisasi otomatis tersimpan online dan tersinkron di semua perangkat tim.
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shrink-0 ${statusMeta.cls}`}
        >
          {statusMeta.icon}
          <span>{statusMeta.label}</span>
        </span>
      </div>

      {/* Metadata strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
        <div>
          <p className="text-slate-500">Proyek Firebase / Workspace</p>
          <p className="font-mono font-semibold text-slate-800 mt-0.5 truncate">
            {FIREBASE_PROJECT_ID} / {WORKSPACE_ID}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Akun Google Aktif</p>
          <p className="font-semibold text-slate-800 mt-0.5 truncate">
            {firebaseUser
              ? `${firebaseUser.email ?? firebaseUser.displayName ?? 'Terhubung'} (${
                  cloudRole === 'admin' ? 'Admin' : cloudRole === 'viewer' ? 'Viewer' : 'Belum Terdaftar'
                })`
              : 'Belum Masuk Google'}
          </p>
        </div>
        <div>
          <p className="text-slate-500">Sinkronisasi Terakhir</p>
          <p className="font-mono text-slate-800 mt-0.5">
            {lastSyncedAt
              ? new Date(lastSyncedAt).toLocaleString('id-ID', {
                  dateStyle: 'short',
                  timeStyle: 'medium',
                })
              : '—'}
          </p>
        </div>
      </div>

      {cloudError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <p className="break-words">{cloudError}</p>
            {cloudStatus === 'quota-exceeded' && (
              <p className="text-red-800">
                Kuota gratis Firestore akan di-reset otomatis pukul 00.00 waktu Pacific. Detail:{' '}
                <a
                  href={getQuotaUpgradeUrl()}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-semibold"
                >
                  Buka halaman kuota Firebase Console
                </a>
                .
              </p>
            )}
          </div>
        </div>
      )}

      {cloudStatus === 'unauthorized' && firebaseUser && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-2">
          <p className="font-semibold">
            Akun Google Anda belum terdaftar sebagai anggota workspace {WORKSPACE_ID}.
          </p>
          <p>
            Minta Admin utama menambahkan email{' '}
            <span className="font-mono font-semibold">{firebaseUser.email}</span> pada daftar undangan di panel Pengaturan Cloud.
            UID Anda: <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">{firebaseUser.uid}</code>
          </p>
          <button
            type="button"
            onClick={() => void onRetryAccess()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Cek Ulang &amp; Klaim Undangan
          </button>
        </div>
      )}

      {cloudStatus === 'needs-seed' && (cloudRole === 'admin' || isGlobalAdmin) && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-emerald-900">
              Database Cloud sudah aktif dan siap diisi data awal.
            </p>
            <p className="mt-0.5 text-emerald-800">
              Unggah data lokal saat ini ({rkasItemCount} kegiatan RKAS, profil sekolah, jadwal ARKAS, RKT &amp; RKJM) ke Firestore agar langsung dapat diakses lintas perangkat.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onSeedWorkspace()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 shrink-0"
          >
            <Cloud className="w-4 h-4" />
            Inisialisasi Cloud Sekarang
          </button>
        </div>
      )}

      {/* Primary Cloud Actions */}
      <div className="flex flex-wrap items-center gap-3">
        {!firebaseUser ? (
          <button
            type="button"
            onClick={() => void onGoogleSignIn()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F3A60] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Cloud className="w-4 h-4" />
            Hubungkan Google &amp; Aktifkan Cloud
          </button>
        ) : (
          <>
            {(cloudStatus === 'synced' || cloudStatus === 'saving') &&
              (cloudRole === 'admin' || isGlobalAdmin) && (
                <>
                  {!confirmOverwrite ? (
                    <button
                      type="button"
                      onClick={() => setConfirmOverwrite(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Dorong Semua Data Lokal ke Cloud
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmOverwrite(false);
                          void onForcePushLocal();
                        }}
                        className="rounded-lg bg-[#065F46] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                      >
                        Ya, Timpa Data Cloud dengan Lokal
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmOverwrite(false)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-700"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </>
              )}
            <button
              type="button"
              onClick={() => void onGoogleSignOut()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Putuskan Akun Google
            </button>
          </>
        )}
      </div>

      {/* Admin Member & Invite Management */}
      {canManageMembers && (
        <div className="pt-5 border-t border-slate-200 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F3A60]" />
              <h3 className="text-sm font-bold text-slate-900">
                Akses Tim BOSP &amp; Undangan Email Google
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void refreshAccessList()}
              disabled={loadingAccessList}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAccessList ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
          </div>

          {actionMsg && (
            <div
              role={actionMsg.type === 'err' ? 'alert' : 'status'}
              className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${
                actionMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {actionMsg.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{actionMsg.text}</span>
            </div>
          )}

          {isGlobalAdmin && (
            <form onSubmit={(e) => void handleInviteSubmit(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label htmlFor="invite-email" className="block text-xs font-medium text-slate-700 mb-1">
                  Email Google Anggota
                </label>
                <input
                  id="invite-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="bendahara@gmail.com"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="invite-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Label
                </label>
                <input
                  id="invite-name"
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Bendahara BOSP"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="invite-role" className="block text-xs font-medium text-slate-700 mb-1">
                  Peran
                </label>
                <select
                  id="invite-role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as UserRole)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                >
                  <option value="viewer">Viewer</option>
                  <option value="admin">Admin BOSP</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Undang Anggota
                </button>
              </div>
            </form>
          )}

          {members.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="px-3 py-2">Anggota Aktif</th>
                    <th className="px-3 py-2">UID</th>
                    <th className="px-3 py-2">Peran</th>
                    <th className="px-3 py-2 w-16 text-center">Cabut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <tr key={m.uid}>
                      <td className="px-3 py-2 font-medium text-slate-900">{m.displayName}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500 max-w-[160px] truncate">
                        {m.uid}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Ubah peran ${m.displayName}`}
                          value={m.role}
                          disabled={busy}
                          onChange={(e) =>
                            void handleChangeMemberRole(m, e.target.value as UserRole)
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="viewer">Viewer</option>
                          <option value="admin">Admin BOSP</option>
                        </select>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRemoveMember(m)}
                          aria-label={`Cabut akses ${m.displayName}`}
                          className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {invites.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="px-3 py-2">Email Undangan</th>
                    <th className="px-3 py-2">Peran</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 w-16 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invites.map((inv) => (
                    <tr key={inv.inviteKey}>
                      <td className="px-3 py-2">
                        <div className="font-medium text-slate-900">{inv.email}</div>
                        <div className="text-[11px] text-slate-500">{inv.displayName}</div>
                      </td>
                      <td className="px-3 py-2">
                        {inv.role === 'admin' ? 'Admin BOSP' : 'Viewer'}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                            inv.status === 'claimed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : inv.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {inv.status === 'claimed'
                            ? 'Aktif'
                            : inv.status === 'pending'
                              ? 'Menunggu Login'
                              : 'Dicabut'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteInvite(inv.inviteKey, inv.email)}
                          aria-label={`Hapus undangan ${inv.email}`}
                          className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Humble security reminder */}
      <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <p>
          Data tetap dicadangkan di browser (<span className="font-mono">localStorage</span>) sebagai cache offline. Aturan keamanan (<span className="font-mono">firestore.rules</span>) telah disusun dengan verifikasi email Google, pembatasan anggota, dan validasi struktur data — Anda tetap disarankan meninjau dan memperketat aturan tersebut sebelum membagikan aplikasi secara luas.
        </p>
      </div>
    </section>
  );
};
