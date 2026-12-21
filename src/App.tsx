import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Eye,
  FileText,
  Loader2,
  LogOut,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { CloudSyncPanel, CloudSyncStatus } from './components/CloudSyncPanel';
import { LoginPage } from './components/LoginPage';
import { Module1Dashboard } from './components/Module1Dashboard';
import { Module2MasterData } from './components/Module2MasterData';
import { Module3Documents } from './components/Module3Documents';
import { Module4AiAssistant } from './components/Module4AiAssistant';
import { Module5AuditChecklist } from './components/Module5AuditChecklist';
import { Module6SettingsBackup } from './components/Module6SettingsBackup';
import { Module7Reporting } from './components/Module7Reporting';
import { Sidebar } from './components/Sidebar';
import {
  auth,
  getQuotaUpgradeUrl,
  googleProvider,
  isQuotaExceededError,
} from './firebase';
import {
  fetchWorkspaceMeta,
  pushDirtyChanges,
  resolveWorkspaceAccess,
  seedOrOverwriteWorkspace,
  subscribeWorkspaceCloud,
  syncUserProfile,
} from './services/firestoreService';
import {
  AppState,
  DocumentTabId,
  ModuleId,
  RealisasiEntry,
  UserRole,
  UserSession,
} from './types';
import {
  createSessionForRole,
  getStoredSession,
  removeStoredSession,
  setStoredSession,
} from './utils/auth';
import {
  computeAuditReadiness,
  validateRkasCompliance,
} from './utils/calculations';
import {
  assembleStateFromSections,
  diffRealisasiEntries,
  getDirtySectionIds,
  SectionId,
  splitStateIntoSections,
} from './utils/cloudSync';
import {
  exportStateAsJson,
  loadAppState,
  resetAppStateStorage,
  saveAppState,
  validateImportedJson,
} from './utils/storage';

const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Dashboard & Kalender Indikatif',
  master: 'Data Master & Kalkulator RKAS',
  documents: 'Generator 8 Dokumen Rapat, RKAS, ARKAS, RKT & RKJM',
  'ai-assistant': 'Asisten AI Perumus & Validasi Juknis',
  audit: 'Verifikasi Mandiri & Audit Pengawas',
  reporting: 'Pelaporan Realisasi BOSP, K7 & SPTJM',
  settings: 'Pengaturan Sekolah & Backup Data',
};

export const App: React.FC = () => {
  const [session, setSession] = useState<UserSession | null>(() => getStoredSession());
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [activeDocTab, setActiveDocTab] = useState<DocumentTabId>('undangan');
  const [mobileOpen, setMobileOpen] = useState(false);
  const topImportInputRef = useRef<HTMLInputElement | null>(null);
  const [importBanner, setImportBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // AI handoff context
  const [aiMode, setAiMode] = useState<'notulen' | 'rkas' | 'audit'>('notulen');
  const [aiAgendaId, setAiAgendaId] = useState<string | undefined>(undefined);
  const [aiRkasIdea, setAiRkasIdea] = useState<string | undefined>(undefined);

  // Firebase Auth & Firestore real-time cloud sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('disconnected');
  const [cloudRole, setCloudRole] = useState<UserRole | null>(null);
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const stateRef = useRef<AppState>(state);
  const unsubCloudRef = useRef<(() => void) | null>(null);
  const remoteSectionsRef = useRef<Partial<Record<SectionId, Record<string, unknown>>>>({});
  const remoteEntriesRef = useRef<RealisasiEntry[] | undefined>(undefined);
  const existingSectionIdsRef = useRef<Set<SectionId>>(new Set());
  const existingEntryIdsRef = useRef<Set<string>>(new Set());
  const workspaceExistsRef = useRef<boolean>(false);
  const sectionFingerprintsRef = useRef<Partial<Record<SectionId, string>>>({});
  const entryFingerprintsRef = useRef<Map<string, string>>(new Map());
  const cloudHydratedRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stateRef.current = state;
    saveAppState(state);
  }, [state]);

  const stopCloudSubscription = useCallback(() => {
    if (unsubCloudRef.current) {
      unsubCloudRef.current();
      unsubCloudRef.current = null;
    }
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    cloudHydratedRef.current = false;
  }, []);

  const connectWorkspaceForUser = useCallback(
    async (user: User) => {
      stopCloudSubscription();
      setCloudStatus('connecting');
      setCloudError(null);

      try {
        await syncUserProfile(user);
        const access = await resolveWorkspaceAccess(user);

        if (!access.authorized) {
          setCloudRole(null);
          setIsGlobalAdmin(false);
          setCloudStatus('unauthorized');
          setCloudError(
            access.reason === 'unverified'
              ? 'Email Google Anda belum terverifikasi.'
              : 'Akun Google ini belum terdaftar sebagai anggota workspace.'
          );
          return;
        }

        setCloudRole(access.role);
        setIsGlobalAdmin(access.isGlobalAdmin);

        // Reflect verified cloud role into active session if missing or mismatched
        const googleSession: UserSession = {
          username: user.email || user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'Pengguna Google',
          role: access.role,
          roleLabel:
            access.role === 'admin'
              ? 'Admin Tim BOSP (Cloud)'
              : 'Viewer Sekolah (Cloud)',
          institution: stateRef.current.school.namaSekolah,
          avatarLetter: (user.displayName || user.email || 'U')
            .trim()
            .charAt(0)
            .toUpperCase(),
          loggedInAt: new Date().toISOString(),
        };
        setStoredSession(googleSession);
        setSession(googleSession);

        const meta = await fetchWorkspaceMeta();
        workspaceExistsRef.current = Boolean(meta);

        if (!meta || !meta.seeded) {
          setCloudStatus('needs-seed');
          return;
        }

        let gotSections = false;
        let gotEntries = false;

        const applyRemoteSnapshot = () => {
          if (!gotSections) return;
          const assembled = assembleStateFromSections(
            stateRef.current,
            remoteSectionsRef.current,
            gotEntries ? remoteEntriesRef.current : undefined
          );
          const { sections, realisasiEntries } = splitStateIntoSections(assembled);
          sectionFingerprintsRef.current = getDirtySectionIds(
            sections,
            {}
          ).nextFingerprints;
          entryFingerprintsRef.current = diffRealisasiEntries(
            realisasiEntries,
            new Map()
          ).nextFingerprints;
          cloudHydratedRef.current = true;
          setState(assembled);
          setLastSyncedAt(new Date().toISOString());
          setCloudStatus('synced');
        };

        unsubCloudRef.current = subscribeWorkspaceCloud({
          onMeta: (nextMeta) => {
            workspaceExistsRef.current = Boolean(nextMeta);
            if (!nextMeta || !nextMeta.seeded) {
              cloudHydratedRef.current = false;
              setCloudStatus('needs-seed');
            }
          },
          onSections: (nextSections, existingIds) => {
            remoteSectionsRef.current = nextSections;
            existingSectionIdsRef.current = existingIds;
            gotSections = true;
            applyRemoteSnapshot();
          },
          onRealisasiEntries: (entries, existingIds) => {
            remoteEntriesRef.current = entries;
            existingEntryIdsRef.current = existingIds;
            gotEntries = true;
            applyRemoteSnapshot();
          },
          onError: (err, op, path) => {
            if (isQuotaExceededError(err)) {
              setCloudStatus('quota-exceeded');
              setCloudError(
                `Kuota harian Firestore tercapai saat ${op} (${path}). Buka ${getQuotaUpgradeUrl()}`
              );
            } else {
              const msg = err instanceof Error ? err.message : String(err);
              setCloudStatus('error');
              setCloudError(`Sinkronisasi Firestore gagal (${op} ${path}): ${msg}`);
            }
          },
        });
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setCloudStatus('quota-exceeded');
          setCloudError('Kuota harian Firestore telah tercapai.');
        } else {
          const msg = err instanceof Error ? err.message : String(err);
          setCloudStatus('error');
          setCloudError(msg);
        }
      }
    },
    [stopCloudSubscription]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void connectWorkspaceForUser(user);
      } else {
        stopCloudSubscription();
        setCloudStatus('disconnected');
        setCloudRole(null);
        setIsGlobalAdmin(false);
        setCloudError(null);
      }
    });
    return () => {
      unsub();
      stopCloudSubscription();
    };
  }, [connectWorkspaceForUser, stopCloudSubscription]);

  // Debounced (>= 1.5s) dirty-only writes to Firestore; skips no-ops & remote echoes
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      cloudRole !== 'admin' ||
      !cloudHydratedRef.current ||
      (cloudStatus !== 'synced' && cloudStatus !== 'saving')
    ) {
      return;
    }

    const { sections, realisasiEntries } = splitStateIntoSections(state);
    const sectionDiff = getDirtySectionIds(sections, sectionFingerprintsRef.current);
    const entryDiff = diffRealisasiEntries(
      realisasiEntries,
      entryFingerprintsRef.current
    );

    if (
      sectionDiff.dirty.length === 0 &&
      entryDiff.upserts.length === 0 &&
      entryDiff.deletes.length === 0
    ) {
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    setCloudStatus('saving');
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const dirtyPayloads = sectionDiff.dirty.map((id) => ({
        id,
        payload: sections[id],
      }));
      void pushDirtyChanges(
        firebaseUser,
        dirtyPayloads,
        existingSectionIdsRef.current,
        entryDiff.upserts,
        entryDiff.deletes,
        existingEntryIdsRef.current
      )
        .then(() => {
          sectionFingerprintsRef.current = sectionDiff.nextFingerprints;
          entryFingerprintsRef.current = entryDiff.nextFingerprints;
          dirtyPayloads.forEach((d) => existingSectionIdsRef.current.add(d.id));
          entryDiff.upserts.forEach((u) => existingEntryIdsRef.current.add(u.id));
          entryDiff.deletes.forEach((id) => existingEntryIdsRef.current.delete(id));
          setLastSyncedAt(new Date().toISOString());
          setCloudStatus('synced');
          setCloudError(null);
        })
        .catch((err) => {
          if (isQuotaExceededError(err)) {
            setCloudStatus('quota-exceeded');
            setCloudError('Kuota harian Firestore tercapai saat menyimpan perubahan.');
          } else {
            const msg = err instanceof Error ? err.message : String(err);
            setCloudStatus('error');
            setCloudError(msg);
          }
        });
    }, 1500);
  }, [state, authReady, firebaseUser, cloudRole, cloudStatus]);

  const handleGoogleSignIn = async () => {
    setGoogleBusy(true);
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setCloudError(`Gagal masuk dengan Google: ${msg}`);
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    stopCloudSubscription();
    await signOut(auth);
    setCloudStatus('disconnected');
    setCloudRole(null);
    setIsGlobalAdmin(false);
    setCloudError(null);
  };

  const handleSeedOrForcePush = async () => {
    if (!firebaseUser) return;
    setCloudStatus('saving');
    setCloudError(null);
    try {
      await seedOrOverwriteWorkspace(
        firebaseUser,
        stateRef.current,
        workspaceExistsRef.current,
        existingSectionIdsRef.current,
        existingEntryIdsRef.current
      );
      workspaceExistsRef.current = true;
      await connectWorkspaceForUser(firebaseUser);
      setImportBanner({
        type: 'success',
        message: `Data (${stateRef.current.rkasItems.length} kegiatan RKAS, jadwal ARKAS, RKT, RKJM & laporan) berhasil disinkronkan ke Firebase Firestore.`,
      });
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setCloudStatus('quota-exceeded');
        setCloudError('Kuota harian Firestore tercapai saat inisialisasi data.');
      } else {
        setCloudStatus('error');
        setCloudError(err instanceof Error ? err.message : String(err));
      }
    }
  };

  const handleLogout = () => {
    if (firebaseUser) {
      void handleGoogleSignOut();
    }
    removeStoredSession();
    setSession(null);
  };

  const handleSwitchRole = () => {
    if (!session) return;
    if (firebaseUser && cloudRole === 'viewer') {
      return;
    }
    const nextRole = session.role === 'admin' ? 'viewer' : 'admin';
    const nextSession = createSessionForRole(nextRole);
    setStoredSession(nextSession);
    setSession(nextSession);
  };

  const updateState = (updater: (prev: AppState) => AppState) => {
    setState((prev) => ({
      ...updater(prev),
      lastUpdated: new Date().toISOString(),
    }));
  };

  const applyImportedState = (nextState: AppState) => {
    saveAppState(nextState);
    setState(nextState);
  };

  const handleTopImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = validateImportedJson(text);
      applyImportedState(imported);
      setImportBanner({
        type: 'success',
        message: `Impor "${file.name}" berhasil (${imported.school.namaSekolah}, ${imported.participants.length} peserta, ${imported.rkasItems.length} kegiatan RKAS). Modul 2 & 8 Dokumen Modul 3 telah disinkronkan.`,
      });
    } catch (err) {
      setImportBanner({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal membaca file JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const alerts = validateRkasCompliance(state);
  const { score: auditScore } = computeAuditReadiness(state);

  if (!session) {
    return (
      <LoginPage
        school={state.school}
        onLogin={(newSession) => {
          setStoredSession(newSession);
          setSession(newSession);
        }}
        onGoogleSignIn={handleGoogleSignIn}
        googleBusy={googleBusy}
        googleError={cloudError}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F8F9] text-slate-900">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={(mod) => setActiveModule(mod)}
        school={state.school}
        alertCount={alerts.filter((a) => a.severity === 'error').length}
        auditScore={auditScore}
        mobileOpen={mobileOpen}
        onToggleMobile={() => setMobileOpen((prev) => !prev)}
        userSession={session}
        onLogout={handleLogout}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Context Bar */}
        <header className="no-print bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0 flex-1">
            <span className="hidden 2xl:inline font-semibold text-[#0F3A60] whitespace-nowrap shrink-0">
              {state.school.namaSekolah}
            </span>
            <span className="hidden 2xl:inline text-slate-400 shrink-0" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-[#0F3A60] truncate">
              {MODULE_LABELS[activeModule]}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Cloud Sync Status Button */}
            <button
              type="button"
              onClick={() => setActiveModule('settings')}
              title="Kelola Sinkronisasi Cloud Firebase Firestore"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                cloudStatus === 'synced'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                  : cloudStatus === 'saving' || cloudStatus === 'connecting'
                    ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                    : cloudStatus === 'needs-seed'
                      ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                      : cloudStatus === 'error' ||
                          cloudStatus === 'unauthorized' ||
                          cloudStatus === 'quota-exceeded'
                        ? 'bg-red-50 border-red-200 text-red-800 hover:bg-red-100'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cloudStatus === 'saving' || cloudStatus === 'connecting' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : cloudStatus === 'synced' || cloudStatus === 'needs-seed' ? (
                <Cloud className="w-3.5 h-3.5" />
              ) : (
                <CloudOff className="w-3.5 h-3.5" />
              )}
              <span>
                {cloudStatus === 'synced'
                  ? 'Cloud Aktif'
                  : cloudStatus === 'saving'
                    ? 'Menyimpan...'
                    : cloudStatus === 'connecting'
                      ? 'Menghubungkan...'
                      : cloudStatus === 'needs-seed'
                        ? 'Inisialisasi Cloud'
                        : cloudStatus === 'unauthorized'
                          ? 'Menunggu Akses'
                          : cloudStatus === 'quota-exceeded'
                            ? 'Kuota Habis'
                            : cloudStatus === 'error'
                              ? 'Cloud Bermasalah'
                              : 'Mode Lokal'}
              </span>
            </button>

            {/* User Session Badge & Switcher */}
            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] text-white shrink-0 ${
                  session.role === 'admin' ? 'bg-[#065F46]' : 'bg-[#0F3A60]'
                }`}
              >
                {session.avatarLetter}
              </div>
              <span className="font-semibold text-slate-800 max-w-[130px] truncate">
                {session.name.split(',')[0]}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  session.role === 'admin'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {session.role === 'admin' ? 'Admin BOSP' : 'Viewer Sekolah'}
              </span>
              {(!firebaseUser || cloudRole !== 'viewer') && (
                <button
                  type="button"
                  onClick={handleSwitchRole}
                  title={
                    session.role === 'admin'
                      ? 'Beralih ke mode Viewer'
                      : 'Beralih ke mode Admin'
                  }
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline decoration-dotted ml-1"
                >
                  Ganti Peran
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar dari akun"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>

            <input
              ref={topImportInputRef}
              type="file"
              aria-label="Impor JSON RKAS dari header"
              accept="application/json,.json"
              onChange={handleTopImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => topImportInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Impor JSON
            </button>
            <button
              type="button"
              onClick={() => exportStateAsJson(state)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveModule('documents');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5" />
              8 Dokumen Cetak
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {session.role === 'viewer' && (
            <div
              role="status"
              className="no-print mb-5 rounded-xl border border-sky-300 bg-sky-50 px-4 py-3 text-xs sm:text-sm text-sky-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
            >
              <div className="flex items-start sm:items-center gap-2.5">
                <Eye className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-0" />
                <div>
                  <p className="font-semibold text-sky-900">
                    Mode Viewer Sekolah Aktif (Pengawas Pembina / Komite YWAM)
                  </p>
                  <p className="text-sky-800 text-xs mt-0.5">
                    Anda sedang meninjau persiapan RKAS 2027, RKT &amp; RKJM. Fitur modifikasi data master dan reset dinonaktifkan, namun seluruh pratinjau dan ekspor 8 dokumen (PDF, Word, Excel) tetap dapat diakses penuh.
                  </p>
                </div>
              </div>
              {(!firebaseUser || cloudRole !== 'viewer') && (
                <button
                  type="button"
                  onClick={handleSwitchRole}
                  className="self-start sm:self-center shrink-0 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-semibold px-3 py-1.5 text-xs transition-colors shadow-xs"
                >
                  Beralih ke Admin BOSP
                </button>
              )}
            </div>
          )}

          {cloudStatus === 'needs-seed' && (cloudRole === 'admin' || isGlobalAdmin) && (
            <div
              role="status"
              className="no-print mb-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start sm:items-center gap-2.5">
                <Cloud className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  Firebase Firestore sudah terhubung, tetapi workspace cloud masih kosong. Klik tombol untuk mengunggah data saat ini ({state.rkasItems.length} kegiatan RKAS) ke cloud.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleSeedOrForcePush()}
                className="self-start sm:self-center shrink-0 rounded-lg bg-[#065F46] hover:bg-emerald-900 text-white font-semibold px-3.5 py-1.5 text-xs"
              >
                Inisialisasi Cloud Sekarang
              </button>
            </div>
          )}

          {importBanner && (
            <div
              role={importBanner.type === 'error' ? 'alert' : 'status'}
              className={`no-print mb-5 rounded-xl border px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                importBanner.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-start sm:items-center gap-2">
                {importBanner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
                )}
                <span>{importBanner.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {importBanner.type === 'success' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveModule('master')}
                      className="rounded-lg bg-white border border-emerald-300 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
                    >
                      Lihat Modul 2
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveModule('documents')}
                      className="rounded-lg bg-[#065F46] px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                    >
                      Lihat Modul 3
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setImportBanner(null)}
                  aria-label="Tutup notifikasi impor JSON"
                  className="p-1 rounded hover:bg-black/5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
          {activeModule === 'dashboard' && (
            <Module1Dashboard
              state={state}
              onNavigateModule={setActiveModule}
              onOpenDocument={(docId) => {
                setActiveDocTab(docId);
                setActiveModule('documents');
              }}
              onUpdateMilestoneStatus={(id, status) =>
                updateState((prev) => ({
                  ...prev,
                  calendarMilestones: prev.calendarMilestones.map((m) =>
                    m.id === id ? { ...m, status } : m
                  ),
                }))
              }
              onUpdateManualChecklist={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  manualChecklist: { ...prev.manualChecklist, ...patch },
                }))
              }
            />
          )}

          {activeModule === 'master' && (
            <Module2MasterData
              state={state}
              userRole={session.role}
              onImportState={applyImportedState}
              onUpdateMeeting={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  meeting: { ...prev.meeting, ...patch },
                }))
              }
              onUpdateParticipants={(participants) =>
                updateState((prev) => ({ ...prev, participants }))
              }
              onUpdateRapor={(raporPendidikan) =>
                updateState((prev) => ({ ...prev, raporPendidikan }))
              }
              onUpdateSisaDana={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  sisaDana2026: { ...prev.sisaDana2026, ...patch },
                }))
              }
              onUpdateSchoolBudget={(
                jumlahSiswaCutoff,
                tarifSatuanSiswa,
                paguBospReguler
              ) =>
                updateState((prev) => ({
                  ...prev,
                  school: {
                    ...prev.school,
                    jumlahSiswaCutoff,
                    tarifSatuanSiswa,
                    paguBospReguler,
                  },
                }))
              }
              onUpdateRkasItems={(rkasItems) =>
                updateState((prev) => ({ ...prev, rkasItems }))
              }
              onUpdateStrategicPlan={(strategicPlan) =>
                updateState((prev) => ({ ...prev, strategicPlan }))
              }
              onOpenAiForRkas={(draftIdea) => {
                setAiMode('rkas');
                setAiRkasIdea(draftIdea);
                setActiveModule('ai-assistant');
              }}
            />
          )}

          {activeModule === 'documents' && (
            <Module3Documents
              state={state}
              userRole={session.role}
              activeTab={activeDocTab}
              onChangeTab={setActiveDocTab}
              onUpdateAgendas={(notulenAgendas) =>
                updateState((prev) => ({ ...prev, notulenAgendas }))
              }
              onUpdateRkasItems={(rkasItems) =>
                updateState((prev) => ({ ...prev, rkasItems }))
              }
              onOpenAiForNotulen={(agendaId) => {
                setAiMode('notulen');
                setAiAgendaId(agendaId);
                setActiveModule('ai-assistant');
              }}
            />
          )}

          {activeModule === 'ai-assistant' && (
            <Module4AiAssistant
              key={`${aiMode}-${aiAgendaId ?? ''}-${aiRkasIdea ?? ''}`}
              state={state}
              initialMode={aiMode}
              initialAgendaId={aiAgendaId}
              initialRkasIdea={aiRkasIdea}
              onApplyNotulenResult={(agendaId, blocks) => {
                updateState((prev) => ({
                  ...prev,
                  notulenAgendas: prev.notulenAgendas.map((a) =>
                    a.id === agendaId ? { ...a, ...blocks } : a
                  ),
                }));
              }}
              onAddRkasItemFromAi={(item) => {
                updateState((prev) => ({
                  ...prev,
                  rkasItems: [...prev.rkasItems, item],
                }));
              }}
            />
          )}

          {activeModule === 'audit' && (
            <Module5AuditChecklist
              state={state}
              userRole={session.role}
              onUpdateRkasItems={(rkasItems) =>
                updateState((prev) => ({ ...prev, rkasItems }))
              }
              onUpdateManualChecklist={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  manualChecklist: { ...prev.manualChecklist, ...patch },
                }))
              }
              onNavigateModule={setActiveModule}
            />
          )}

          {activeModule === 'reporting' && (
            <Module7Reporting
              state={state}
              userRole={session.role}
              onUpdateRealisasi={(realisasiReport) =>
                updateState((prev) => ({ ...prev, realisasiReport }))
              }
            />
          )}

          {activeModule === 'settings' && (
            <Module6SettingsBackup
              state={state}
              userRole={session.role}
              cloudSyncNode={
                <CloudSyncPanel
                  firebaseUser={firebaseUser}
                  cloudStatus={cloudStatus}
                  cloudRole={cloudRole}
                  isGlobalAdmin={isGlobalAdmin}
                  lastSyncedAt={lastSyncedAt}
                  cloudError={cloudError}
                  rkasItemCount={state.rkasItems.length}
                  onGoogleSignIn={handleGoogleSignIn}
                  onGoogleSignOut={handleGoogleSignOut}
                  onSeedWorkspace={handleSeedOrForcePush}
                  onForcePushLocal={handleSeedOrForcePush}
                  onRetryAccess={async () => {
                    if (firebaseUser) await connectWorkspaceForUser(firebaseUser);
                  }}
                />
              }
              onUpdateSchool={(patch) =>
                updateState((prev) => ({
                  ...prev,
                  school: { ...prev.school, ...patch },
                }))
              }
              onUpdateStaff={(staff) =>
                updateState((prev) => ({ ...prev, staff }))
              }
              onImportState={applyImportedState}
              onResetDefault={() => setState(resetAppStateStorage())}
              onNavigateModule={setActiveModule}
            />
          )}
        </main>
      </div>
    </div>
  );
};
