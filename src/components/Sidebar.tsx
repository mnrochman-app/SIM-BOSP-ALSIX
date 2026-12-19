import React from 'react';
import {
  Bot,
  CalendarDays,
  CheckSquare,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  LogOut,
  Menu,
  Settings,
  Shield,
  User,
  X,
} from 'lucide-react';
import { ModuleId, SchoolProfile, UserSession } from '../types';
import { SchoolCrest } from './SchoolCrest';

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  school: SchoolProfile;
  alertCount: number;
  auditScore: number;
  mobileOpen: boolean;
  onToggleMobile: () => void;
  userSession?: UserSession | null;
  onLogout?: () => void;
}

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard & Kalender',
    sublabel: 'Kesiapan & Alur RKAS 2027',
    icon: CalendarDays,
  },
  {
    id: 'master',
    label: 'Data Master & Kalkulator',
    sublabel: 'Rapat, Rapor PBD & Belanja',
    icon: FileSpreadsheet,
  },
  {
    id: 'documents',
    label: 'Generator 8 Dokumen',
    sublabel: 'A4, Word, Excel, RKT & RKJM',
    icon: FileText,
  },
  {
    id: 'ai-assistant',
    label: 'Asisten AI Perumus',
    sublabel: 'Notulen & Validasi Juknis',
    icon: Bot,
  },
  {
    id: 'audit',
    label: 'Verifikasi & Audit',
    sublabel: 'Checklist Pengawas',
    icon: CheckSquare,
  },
  {
    id: 'reporting',
    label: 'Pelaporan Realisasi',
    sublabel: 'BKU, K7, SPTJM & SPJ',
    icon: ClipboardList,
  },
  {
    id: 'settings',
    label: 'Pengaturan & Backup',
    sublabel: 'Profil Sekolah & JSON',
    icon: Settings,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeModule,
  onSelectModule,
  school,
  alertCount,
  auditScore,
  mobileOpen,
  onToggleMobile,
  userSession,
  onLogout,
}) => {
  const handleSelect = (id: ModuleId) => {
    onSelectModule(id);
    if (mobileOpen) onToggleMobile();
  };

  return (
    <>
      {/* Mobile Compact Header */}
      <div className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between gap-4 bg-[#0F3A60] px-4 py-3 text-white border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <SchoolCrest className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight truncate">
              SIM-BOSP ALSIX
            </p>
            <p className="text-xs text-emerald-200 truncate">
              {school.namaSekolah}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {userSession && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar dari sesi"
              className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMobile}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="inline-flex items-center justify-center rounded-lg p-2 text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Backdrop for mobile drawer */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Tutup latar menu"
          onClick={onToggleMobile}
          className="no-print fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-[268px] shrink-0 bg-[#0B2E4B] text-slate-100 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="px-5 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <SchoolCrest className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-base font-bold tracking-tight text-white">
                SIM-BOSP ALSIX
              </div>
              <div className="text-xs text-emerald-300 font-medium truncate">
                Persiapan RKAS {school.tahunAnggaran}
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-300 space-y-0.5">
            <p className="font-medium text-white truncate">{school.namaSekolah}</p>
            <p className="text-slate-300 truncate">{school.kepalaSekolah}</p>
          </div>
        </div>

        {/* User Session Pill in Sidebar */}
        {userSession && (
          <div className="px-4 py-3 mx-3 my-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 text-white ${
                  userSession.role === 'admin'
                    ? 'bg-emerald-600 ring-2 ring-emerald-400/30'
                    : 'bg-sky-600 ring-2 ring-sky-400/30'
                }`}
              >
                {userSession.avatarLetter}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {userSession.name}
                </p>
                <span
                  className={`inline-block text-[10px] font-medium px-1.5 py-0.2 rounded ${
                    userSession.role === 'admin'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {userSession.role === 'admin' ? 'Admin BOSP' : 'Viewer Sekolah'}
                </span>
              </div>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Keluar dari akun"
                aria-label="Keluar dari akun"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Navigation Links */}
        <nav aria-label="Menu Utama Modul" className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-emerald-300 ${
                  active
                    ? 'bg-emerald-700 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-emerald-200' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      {item.label}
                    </span>
                    {item.id === 'master' && alertCount > 0 && (
                      <span className="text-[11px] font-mono tabular-nums text-amber-300 shrink-0">
                        {alertCount}
                      </span>
                    )}
                    {item.id === 'audit' && (
                      <span className="text-[11px] font-mono tabular-nums text-emerald-300 shrink-0">
                        {auditScore}%
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-[11px] truncate ${
                      active ? 'text-emerald-100' : 'text-slate-400'
                    }`}
                  >
                    {item.sublabel}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom School Governance Summary & Logout */}
        <div className="px-5 py-4 border-t border-white/10 text-xs text-slate-300 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Siswa Cut-Off</span>
            <span className="font-mono tabular-nums text-white font-medium">
              {school.jumlahSiswaCutoff} siswa
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Kesiapan Audit</span>
            <span className="font-mono tabular-nums text-emerald-300 font-semibold">
              {auditScore}%
            </span>
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-medium text-xs transition-colors border border-white/10"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Ganti Akun / Keluar</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
