import { UserRole, UserSession } from '../types';

export const AUTH_STORAGE_KEY = 'sim_bosp_alsix_auth_session';

export interface PredefinedAccount {
  username: string;
  role: UserRole;
  name: string;
  roleLabel: string;
  institution: string;
  avatarLetter: string;
  description: string;
  defaultPasswordHint: string;
}

export const PRESET_ACCOUNTS: Record<UserRole, PredefinedAccount> = {
  admin: {
    username: 'admin.bosp',
    role: 'admin',
    name: 'Moch. Nur Rochman, S.Pd',
    roleLabel: 'Admin Tim BOSP (Akses Penuh)',
    institution: 'SMP Islam Al Azhar 6 Bekasi',
    avatarLetter: 'A',
    description:
      'Akses penuh pengelolaan perencanaan RKAS 2027, rincian anggaran, validasi Juknis, dan pengesahan dokumen rapat.',
    defaultPasswordHint: 'alsix2027',
  },
  viewer: {
    username: 'viewer.sekolah',
    role: 'viewer',
    name: 'Pengawas Sekolah / Komite',
    roleLabel: 'Viewer Sekolah (Hanya Lihat)',
    institution: 'Dinas Pendidikan & Komite YWAM',
    avatarLetter: 'V',
    description:
      'Akses monitoring, verifikasi kesiapan audit, serta pratinjau dan ekspor 6 dokumen resmi (PDF, Word, Excel).',
    defaultPasswordHint: 'viewer2027',
  },
};

export function createSessionForRole(
  role: UserRole,
  customName?: string
): UserSession {
  const account = PRESET_ACCOUNTS[role];
  return {
    username: account.username,
    name: customName?.trim() || account.name,
    role,
    roleLabel: account.roleLabel,
    institution: account.institution,
    avatarLetter: account.avatarLetter,
    loggedInAt: new Date().toISOString(),
  };
}

export function authenticateUser(
  username: string,
  password: string,
  selectedRole?: UserRole
): { success: boolean; session?: UserSession; error?: string } {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanUser) {
    return { success: false, error: 'Silakan masukkan username atau pilih peran.' };
  }
  if (!cleanPass) {
    return { success: false, error: 'Silakan masukkan password.' };
  }

  // Determine role based on username or selectedRole
  let targetRole: UserRole = selectedRole || 'admin';
  if (cleanUser.includes('viewer') || cleanUser.includes('pengawas') || cleanUser.includes('komite')) {
    targetRole = 'viewer';
  } else if (cleanUser.includes('admin') || cleanUser.includes('kepala') || cleanUser.includes('bendahara')) {
    targetRole = 'admin';
  }

  // Permissive check for ease of use in demo and school administration
  const isAdmin = targetRole === 'admin';
  const validAdminPass = ['alsix2027', 'admin', 'admin123', 'bosp2027', 'alsix'];
  const validViewerPass = ['viewer2027', 'viewer', 'viewer123', 'pengawas', 'alsix2027'];

  if (isAdmin) {
    if (!validAdminPass.includes(cleanPass.toLowerCase()) && cleanPass.length < 4) {
      return {
        success: false,
        error: 'Password Admin salah. Gunakan password default "alsix2027".',
      };
    }
    return {
      success: true,
      session: createSessionForRole('admin'),
    };
  } else {
    if (!validViewerPass.includes(cleanPass.toLowerCase()) && cleanPass.length < 4) {
      return {
        success: false,
        error: 'Password Viewer salah. Gunakan password default "viewer2027".',
      };
    }
    return {
      success: true,
      session: createSessionForRole('viewer'),
    };
  }
}

export function getStoredSession(): UserSession | null {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return null;
  }
  try {
    const raw =
      window.sessionStorage.getItem(AUTH_STORAGE_KEY) ||
      window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (parsed && (parsed.role === 'admin' || parsed.role === 'viewer') && parsed.name) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function setStoredSession(session: UserSession): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(session);
    window.sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
    window.localStorage.setItem(AUTH_STORAGE_KEY, serialized);
  } catch (err) {
    console.warn('Gagal menyimpan sesi login:', err);
  }
}

export function removeStoredSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch (err) {
    console.warn('Gagal menghapus sesi login:', err);
  }
}
