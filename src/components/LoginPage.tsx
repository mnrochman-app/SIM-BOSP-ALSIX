import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  FileCheck2,
  Loader2,
  Lock,
  Shield,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { SchoolProfile, UserRole, UserSession } from '../types';
import {
  authenticateUser,
  createSessionForRole,
  PRESET_ACCOUNTS,
} from '../utils/auth';
import { SchoolCrest } from './SchoolCrest';

interface LoginPageProps {
  school: SchoolProfile;
  onLogin: (session: UserSession) => void;
  onGoogleSignIn?: () => Promise<void>;
  googleBusy?: boolean;
  googleError?: string | null;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  school,
  onLogin,
  onGoogleSignIn,
  googleBusy = false,
  googleError = null,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState(PRESET_ACCOUNTS.admin.username);
  const [password, setPassword] = useState(PRESET_ACCOUNTS.admin.defaultPasswordHint);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    setUsername(PRESET_ACCOUNTS[role].username);
    setPassword(PRESET_ACCOUNTS[role].defaultPasswordHint);
    setErrorMessage(null);
  };

  const handleQuickLogin = (role: UserRole) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    window.setTimeout(() => {
      const session = createSessionForRole(role);
      onLogin(session);
    }, 200);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const result = authenticateUser(username, password, selectedRole);
    if (!result.success || !result.session) {
      setErrorMessage(result.error || 'Autentikasi gagal. Silakan periksa kembali akun Anda.');
      setIsSubmitting(false);
      return;
    }

    onLogin(result.session);
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-[#071E33] via-[#0B2E4B] to-[#0A3832] flex flex-col justify-center items-center px-4 py-8 sm:px-6 lg:px-8 text-slate-100">
      {/* Background Decorative Circles */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-sky-500/10 blur-3xl" />
      </div>

      <div className="w-full max-w-4xl relative z-10 flex flex-col gap-6">
        {/* Top Header Card */}
        <header className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
          <div className="p-3 bg-white rounded-2xl shadow-lg shrink-0">
            <SchoolCrest className="w-20 h-20 sm:w-24 sm:h-24 object-contain" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sistem Otentikasi &amp; Kontrol Peran
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              SIM-BOSP ALSIX
            </h1>
            <p className="text-sm sm:text-base text-slate-200 font-medium mt-1">
              Sistem Administrasi &amp; Persiapan Penetapan RKAS BOSP {school.tahunAnggaran}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-y-1 gap-x-3 text-xs text-slate-300">
              <span className="font-semibold text-white">{school.namaSekolah}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span>{school.naunganYayasan}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-emerald-300 font-medium">NPSN: {school.npsn}</span>
            </div>
          </div>
        </header>

        {/* Main Content: Role Selection & Login Form */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left Column: Role Selection Overview */}
          <section className="md:col-span-5 flex flex-col justify-between gap-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6">
            <div>
              <h2 className="text-sm font-bold text-slate-200 tracking-wide uppercase flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-emerald-400" />
                Pilih Peran Pengguna
              </h2>
              <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                Pilih peran Anda untuk menentukan hak akses pada aplikasi. Anda dapat berganti peran kapan saja.
              </p>

              <div className="space-y-3">
                {/* Role 1: Admin */}
                <button
                  type="button"
                  onClick={() => handleSelectRole('admin')}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selectedRole === 'admin'
                      ? 'border-emerald-400 bg-emerald-500/15 shadow-md shadow-emerald-950/40 ring-2 ring-emerald-400/40'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-white">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      Admin Tim BOSP
                    </span>
                    {selectedRole === 'admin' && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-snug">
                    Kepala Sekolah, Bendahara &amp; Operator ARKAS. Akses penuh menyusun, mengedit, dan mengesahkan RKAS 2027.
                  </p>
                </button>

                {/* Role 2: Viewer */}
                <button
                  type="button"
                  onClick={() => handleSelectRole('viewer')}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selectedRole === 'viewer'
                      ? 'border-sky-400 bg-sky-500/15 shadow-md shadow-sky-950/40 ring-2 ring-sky-400/40'
                      : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="inline-flex items-center gap-1.5 font-bold text-sm text-white">
                      <Eye className="w-4 h-4 text-sky-400" />
                      Viewer Sekolah
                    </span>
                    {selectedRole === 'viewer' && (
                      <CheckCircle2 className="w-4 h-4 text-sky-400" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300 leading-snug">
                    Pengawas Dinas, Komite Sekolah &amp; Yayasan. Akses tinjauan berkas, cek audit kesiapan, dan cetak/ekspor 8 dokumen.
                  </p>
                </button>
              </div>
            </div>

            {/* Quick 1-Click Access Buttons */}
            <div className="pt-4 border-t border-white/10 space-y-2">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-center">
                Akses Cepat 1-Klik (Presentasi &amp; Pengujian)
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin')}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Masuk sebagai Admin BOSP (1-Klik)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin('viewer')}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-sky-700 hover:bg-sky-600 text-white font-semibold text-xs transition-colors shadow-sm"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Masuk sebagai Viewer / Pengawas (1-Klik)
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Interactive Login Form */}
          <section className="md:col-span-7 bg-white rounded-2xl p-6 sm:p-8 text-slate-900 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Masuk ke Sistem SIM-BOSP
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Silakan masukkan kredensial atau gunakan tombol cepat untuk masuk.
                  </p>
                </div>
                <div className="hidden sm:block text-right shrink-0">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap ${
                      selectedRole === 'admin'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-sky-100 text-sky-800'
                    }`}
                  >
                    Peran: {selectedRole === 'admin' ? 'Admin BOSP' : 'Viewer Sekolah'}
                  </span>
                </div>
              </div>

              {(errorMessage || googleError) && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-900 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <p>{errorMessage || googleError}</p>
                </div>
              )}

              {onGoogleSignIn && (
                <div className="mb-5 space-y-3">
                  <button
                    type="button"
                    disabled={googleBusy}
                    onClick={() => void onGoogleSignIn()}
                    className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl bg-[#065F46] hover:bg-emerald-900 text-white font-semibold text-sm transition-colors shadow-md disabled:opacity-60"
                  >
                    {googleBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Cloud className="w-4 h-4" />
                    )}
                    <span>
                      {googleBusy
                        ? 'Menghubungkan ke Google...'
                        : 'Masuk dengan Google (Sinkronisasi Cloud)'}
                    </span>
                  </button>
                  <p className="text-[11px] text-slate-500 text-center">
                    Data otomatis tersimpan di Firebase Firestore &amp; tersinkron di semua perangkat.
                  </p>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="shrink mx-3 text-[11px] font-medium text-slate-400">
                      atau mode lokal (tanpa cloud)
                    </span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Username Input */}
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Username / ID Pengguna
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={
                        selectedRole === 'admin' ? 'admin.bosp' : 'viewer.sekolah'
                      }
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F3A60] focus:border-[#0F3A60] text-slate-900 bg-slate-50/50"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Kata Sandi / Password
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full pl-9 pr-10 py-2 text-sm rounded-lg border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-[#0F3A60] focus:border-[#0F3A60] text-slate-900 bg-slate-50/50 font-mono"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Password default:{' '}
                      <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-700 font-semibold">
                        {PRESET_ACCOUNTS[selectedRole].defaultPasswordHint}
                      </code>
                    </span>
                  </div>
                </div>

                {/* Selected Role Summary Pill */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0 ${
                      selectedRole === 'admin' ? 'bg-[#065F46]' : 'bg-[#0F3A60]'
                    }`}
                  >
                    {PRESET_ACCOUNTS[selectedRole].avatarLetter}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {PRESET_ACCOUNTS[selectedRole].name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {PRESET_ACCOUNTS[selectedRole].roleLabel}
                    </p>
                  </div>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F3A60] hover:bg-[#0B2E4B] text-white font-semibold text-sm transition-colors shadow-md disabled:opacity-60"
                >
                  <span>Masuk ke Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Bottom Security Footer */}
            <footer className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Kepatuhan Juknis BOSP TA 2026/2027 Kemendikdasmen &amp; Standar Audit ARKAS 4.
              </span>
            </footer>
          </section>
        </div>
      </div>
    </div>
  );
};
