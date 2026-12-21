import React, { useRef, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, Download, Eye, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { AppState, ModuleId, SchoolProfile, StaffMember, UserRole } from '../types';
import { exportStateAsJson, validateImportedJson } from '../utils/storage';

interface Module6SettingsBackupProps {
  state: AppState;
  userRole?: UserRole;
  cloudSyncNode?: React.ReactNode;
  onUpdateSchool: (patch: Partial<SchoolProfile>) => void;
  onUpdateStaff: (staff: StaffMember[]) => void;
  onImportState: (nextState: AppState) => void;
  onResetDefault: () => void;
  onNavigateModule?: (module: ModuleId) => void;
}

export const Module6SettingsBackup: React.FC<Module6SettingsBackupProps> = ({
  state,
  userRole = 'admin',
  cloudSyncNode,
  onUpdateSchool,
  onUpdateStaff,
  onImportState,
  onResetDefault,
  onNavigateModule,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Add staff form
  const [staffNama, setStaffNama] = useState('');
  const [staffJabatan, setStaffJabatan] = useState('');
  const [staffUnsur, setStaffUnsur] = useState<StaffMember['unsur']>('Guru');

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = validateImportedJson(text);
      onImportState(imported);
      setFeedback({
        type: 'success',
        message: `Data "${file.name}" (${imported.school.namaSekolah}, ${imported.participants.length} peserta, ${imported.rkasItems.length} item RKAS) berhasil dimuat ke Modul 2 dan menyinkronkan 8 dokumen di Modul 3.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal membaca file JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffNama.trim() || !staffJabatan.trim()) return;
    const next: StaffMember = {
      id: `st-${Date.now()}`,
      nama: staffNama.trim(),
      jabatan: staffJabatan.trim(),
      unsur: staffUnsur,
      isBendahara: staffUnsur === 'Bendahara BOSP',
    };
    onUpdateStaff([...state.staff, next]);
    setStaffNama('');
    setStaffJabatan('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#065F46]">
            Identitas Kop Surat, Daftar PTK/Notulis & Backup LocalStorage
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
            Pengaturan Profil Satuan Pendidikan & Backup Data
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sesuaikan identitas sekolah untuk Kop Surat 8 dokumen serta kelola ekspor/impor cadangan data JSON.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          {feedback.type === 'success' && onNavigateModule && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateModule('master')}
                className="rounded-lg bg-white border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap"
              >
                Lihat Modul 2
              </button>
              <button
                type="button"
                onClick={() => onNavigateModule('documents')}
                className="rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
              >
                Lihat 8 Dokumen (Modul 3)
              </button>
            </div>
          )}
        </div>
      )}

      {cloudSyncNode}

      {/* Profil Satuan Pendidikan */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-[#065F46]" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Profil Satuan Pendidikan (Kop Surat & Penanda Tangan)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="namaSekolah"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Nama Satuan Pendidikan
            </label>
            <input
              id="namaSekolah"
              type="text"
              value={state.school.namaSekolah}
              onChange={(e) => onUpdateSchool({ namaSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="npsn"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              NPSN / Status Sekolah
            </label>
            <input
              id="npsn"
              type="text"
              value={state.school.npsn}
              onChange={(e) => onUpdateSchool({ npsn: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="naunganYayasan"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Naungan Yayasan
            </label>
            <input
              id="naunganYayasan"
              type="text"
              value={state.school.naunganYayasan}
              onChange={(e) =>
                onUpdateSchool({ naunganYayasan: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="alamatSekolah"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Alamat Sekolah
            </label>
            <input
              id="alamatSekolah"
              type="text"
              value={state.school.alamatSekolah}
              onChange={(e) =>
                onUpdateSchool({ alamatSekolah: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="kepalaSekolah"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Kepala Sekolah (Penanggung Jawab BOSP)
            </label>
            <input
              id="kepalaSekolah"
              type="text"
              value={state.school.kepalaSekolah}
              onChange={(e) =>
                onUpdateSchool({ kepalaSekolah: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="nipKepalaSekolah"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              NIY / NIP Kepala Sekolah
            </label>
            <input
              id="nipKepalaSekolah"
              type="text"
              value={state.school.nipKepalaSekolah}
              onChange={(e) =>
                onUpdateSchool({ nipKepalaSekolah: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="bendaharaBosp"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Bendahara BOSP
            </label>
            <input
              id="bendaharaBosp"
              type="text"
              value={state.school.bendaharaBosp}
              onChange={(e) =>
                onUpdateSchool({ bendaharaBosp: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="ketuaKomite"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Ketua Komite Sekolah
            </label>
            <input
              id="ketuaKomite"
              type="text"
              value={state.school.ketuaKomite}
              onChange={(e) => onUpdateSchool({ ketuaKomite: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="teleponEmail"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Kontak Kop Surat (Telepon & Email)
            </label>
            <input
              id="teleponEmail"
              type="text"
              value={state.school.teleponEmail}
              onChange={(e) => onUpdateSchool({ teleponEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="tahunAnggaran"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Tahun Anggaran Perencanaan
            </label>
            <input
              id="tahunAnggaran"
              type="text"
              value={state.school.tahunAnggaran}
              onChange={(e) =>
                onUpdateSchool({ tahunAnggaran: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Daftar Guru & Tendik (Sumber Pilihan Notulis) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Daftar Guru & Staf (Referensi Pemilihan Notulis)
          </h2>
          <p className="text-xs text-slate-500">
            Pegawai yang ditandai sebagai Bendahara BOSP otomatis ditolak saat dipilih sebagai Notulis pada Modul 2.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">Nama PTK</th>
                <th className="px-3 py-2.5">Jabatan</th>
                <th className="px-3 py-2.5">Unsur</th>
                <th className="px-3 py-2.5 w-16 text-center">Hapus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.staff.map((st) => (
                <tr key={st.id}>
                  <td className="px-3 py-2.5 font-medium text-slate-900">
                    {st.nama}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{st.jabatan}</td>
                  <td className="px-3 py-2.5 text-xs">
                    <span
                      className={
                        st.isBendahara
                          ? 'font-semibold text-amber-800'
                          : 'text-slate-700'
                      }
                    >
                      {st.unsur}
                      {st.isBendahara ? ' (Dilarang jadi Notulis)' : ''}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateStaff(state.staff.filter((x) => x.id !== st.id))
                      }
                      aria-label={`Hapus ${st.nama}`}
                      className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAddStaff}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-4">
            <label
              htmlFor="staffNama"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Nama Guru / Staf
            </label>
            <input
              id="staffNama"
              type="text"
              placeholder="Contoh: Ahmad Syarif, S.Pd"
              value={staffNama}
              onChange={(e) => setStaffNama(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-4">
            <label
              htmlFor="staffJabatan"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Jabatan
            </label>
            <input
              id="staffJabatan"
              type="text"
              placeholder="Contoh: Guru IPA / Wali Kelas"
              value={staffJabatan}
              onChange={(e) => setStaffJabatan(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="staffUnsur"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Unsur
            </label>
            <select
              id="staffUnsur"
              value={staffUnsur}
              onChange={(e) =>
                setStaffUnsur(e.target.value as StaffMember['unsur'])
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Guru">Guru</option>
              <option value="Tendik">Tendik</option>
              <option value="Kepala Sekolah">Kepala Sekolah</option>
              <option value="Bendahara BOSP">Bendahara BOSP</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </button>
          </div>
        </form>
      </section>

      {/* Backup & Restore JSON */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Cadangan Data (LocalStorage & Ekspor / Impor JSON)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Mendukung file Backup JSON internal maupun skema JSON terstruktur (<span className="font-mono">profil_sekolah</span>, <span className="font-mono">data_rapat_rkas</span>, <span className="font-mono">rapor_pendidikan</span>, <span className="font-mono">pemetaan_rkas_bosp_2027</span>). Mengisi Modul 2 &amp; memperbarui 8 dokumen di Modul 3 secara otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              exportStateAsJson(state);
              setFeedback({
                type: 'success',
                message: 'File backup JSON berhasil diunduh.',
              });
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Ekspor Backup JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            aria-label="Upload file JSON backup atau skema RKAS"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={userRole === 'viewer'}
            title={userRole === 'viewer' ? 'Impor dinonaktifkan dalam mode Viewer' : undefined}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="w-4 h-4" />
            Impor / Upload JSON
          </button>

          {!confirmReset ? (
            <button
              type="button"
              disabled={userRole === 'viewer'}
              title={userRole === 'viewer' ? 'Reset data dinonaktifkan dalam mode Viewer' : undefined}
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" />
              Reset ke Data Default
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  setConfirmReset(false);
                  setFeedback({
                    type: 'success',
                    message:
                      'Seluruh data dikembalikan ke profil default SMP Islam Al Azhar 6 Bekasi.',
                  });
                }}
                className="rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Ya, Konfirmasi Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
