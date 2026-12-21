import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Calculator,
  CheckCircle2,
  Eye,
  FileJson,
  FileSpreadsheet,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BOSP_COMPONENTS,
  BUKU_MIN_PERCENT,
  KATEGORI_BELANJA_LIST,
  SNP_STANDARDS,
  SWASTA_HONORARIUM_MAX_PERCENT,
} from '../constants/bosp';
import {
  AppState,
  IndikatorPBD,
  KategoriBelanja,
  MeetingMetadata,
  MeetingParticipant,
  RaporPendidikanIndicator,
  RkasItem,
  SisaDanaBOSP2026,
  StrategicPlanProfile,
  UnsurPeserta,
  UserRole,
} from '../types';
import {
  computeRkasSummary,
  formatRupiah,
  isInvitationDateValid,
  isStaffBendahara,
  validateRkasCompliance,
} from '../utils/calculations';
import {
  buildArkasMonthlyWorksheet,
  getArkasStageSplitMap,
  syncItemCatatanSchedule,
} from '../utils/arkasWorksheet';
import { parseRaporWorkbook } from '../utils/raporImport';
import { validateImportedJson } from '../utils/storage';
import { createDefaultAppState } from '../data/defaultData';
import { StrategicPlanEditor } from './StrategicPlanEditor';

interface Module2MasterDataProps {
  state: AppState;
  userRole?: UserRole;
  onImportState: (nextState: AppState) => void;
  onUpdateMeeting: (patch: Partial<MeetingMetadata>) => void;
  onUpdateParticipants: (participants: MeetingParticipant[]) => void;
  onUpdateRapor: (rapor: RaporPendidikanIndicator[]) => void;
  onUpdateSisaDana: (patch: Partial<SisaDanaBOSP2026>) => void;
  onUpdateSchoolBudget: (siswa: number, tarif: number, pagu: number) => void;
  onUpdateRkasItems: (items: RkasItem[]) => void;
  onUpdateStrategicPlan: (plan: StrategicPlanProfile) => void;
  onOpenAiForRkas: (draftIdea: string) => void;
}

type MasterSubTab = 'rapat' | 'rapor-sisa' | 'rkas' | 'strategi';

const UNSUR_OPTIONS: UnsurPeserta[] = [
  'Kepala Sekolah',
  'Ketua Komite Sekolah',
  'Bendahara BOSP',
  'Perwakilan Guru',
  'Tendik',
  'Perwakilan Yayasan',
];

export const Module2MasterData: React.FC<Module2MasterDataProps> = ({
  state,
  userRole = 'admin',
  onImportState,
  onUpdateMeeting,
  onUpdateParticipants,
  onUpdateRapor,
  onUpdateSisaDana,
  onUpdateSchoolBudget,
  onUpdateRkasItems,
  onUpdateStrategicPlan,
  onOpenAiForRkas,
}) => {
  const [activeTab, setActiveTab] = useState<MasterSubTab>('rapat');
  const [segregationError, setSegregationError] = useState<string | null>(null);
  const raporInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // New participant form state
  const [newPartNama, setNewPartNama] = useState('');
  const [newPartJabatan, setNewPartJabatan] = useState('');
  const [newPartUnsur, setNewPartUnsur] =
    useState<UnsurPeserta>('Perwakilan Guru');

  // New RKAS item form state
  const [newProgram, setNewProgram] = useState('');
  const [newUraian, setNewUraian] = useState('');
  const [newIndikatorPBD, setNewIndikatorPBD] =
    useState<IndikatorPBD>('Numerasi');
  const [newSnpCode, setNewSnpCode] = useState('SNP-3');
  const [newKomponenId, setNewKomponenId] = useState(3);
  const [newKategori, setNewKategori] = useState<KategoriBelanja>(
    'Operasional & Pembelajaran'
  );
  const [newVolume, setNewVolume] = useState(1);
  const [newSatuan, setNewSatuan] = useState('Paket');
  const [newHarga, setNewHarga] = useState(1500000);
  const [newPengusul, setNewPengusul] = useState(
    state.meeting.notulisNama || 'Perwakilan Guru'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const summary = computeRkasSummary(state);
  const alerts = validateRkasCompliance(state);
  const dateValid = isInvitationDateValid(
    state.meeting.tanggalUndangan,
    state.meeting.hariTanggalRapat
  );

  const handleUploadRaporFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const parsedIndicators = parseRaporWorkbook(buffer, file.name);
      onUpdateRapor(parsedIndicators);
      setActiveTab('rapor-sisa');
      setUploadStatus({
        type: 'success',
        message: `Rapor Pendidikan "${file.name}" berhasil diimpor (${parsedIndicators.length} indikator PBD). Tabel Rapor Pendidikan & dropdown indikator RKAS telah diperbarui.`,
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Gagal membaca file Rapor Pendidikan (.xlsx / .csv).',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadJsonFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = validateImportedJson(text);
      onImportState(imported);
      setUploadStatus({
        type: 'success',
        message: `Paket Data JSON "${file.name}" berhasil dimuat (${imported.school.namaSekolah}, ${imported.participants.length} peserta, ${imported.raporPendidikan.length} indikator Rapor, ${imported.rkasItems.length} baris RKAS).`,
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Gagal membaca file Paket JSON.',
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectNotulis = (staffId: string) => {
    const selected = state.staff.find((s) => s.id === staffId);
    if (!selected) return;

    if (isStaffBendahara(state, staffId)) {
      setSegregationError(
        `Ditolak oleh aturan Pemisahan Tugas: "${selected.nama}" adalah Bendahara BOSP sehingga tidak diperbolehkan menjabat sebagai Notulis Rapat RKAS. Pilih dari unsur Guru.`
      );
      return;
    }

    if (selected.unsur !== 'Guru') {
      setSegregationError(
        `Peringatan Tata Kelola: "${selected.nama}" bukan berstatus Guru (${selected.unsur}). Disarankan memilih Notulis dari unsur Guru untuk pemeriksaan pengawas.`
      );
    } else {
      setSegregationError(null);
    }

    onUpdateMeeting({
      notulisId: selected.id,
      notulisNama: selected.nama,
    });
  };

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartNama.trim() || !newPartJabatan.trim()) return;
    const next: MeetingParticipant = {
      id: `p-${Date.now()}`,
      nama: newPartNama.trim(),
      jabatan: newPartJabatan.trim(),
      unsur: newPartUnsur,
      hadir: true,
      ditandatangani: true,
    };
    onUpdateParticipants([...state.participants, next]);
    setNewPartNama('');
    setNewPartJabatan('');
  };

  const handleToggleParticipantFlag = (
    id: string,
    field: 'hadir' | 'ditandatangani'
  ) => {
    onUpdateParticipants(
      state.participants.map((p) =>
        p.id === id ? { ...p, [field]: !p[field] } : p
      )
    );
  };

  const handleRemoveParticipant = (id: string) => {
    onUpdateParticipants(state.participants.filter((p) => p.id !== id));
  };

  const handleAddRkasItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgram.trim() || !newUraian.trim()) {
      setFormError('Nama program dan uraian kegiatan belanja wajib diisi.');
      return;
    }
    if (newVolume <= 0 || newHarga < 0) {
      setFormError('Volume harus lebih dari 0 dan harga satuan tidak boleh negatif.');
      return;
    }
    setFormError(null);

    const item: RkasItem = {
      id: `rk-${Date.now()}`,
      program: newProgram.trim(),
      uraian: newUraian.trim(),
      indikatorPBD: newIndikatorPBD,
      snpCode: newSnpCode,
      komponenBOSPId: newKomponenId,
      kategoriBelanja: newKategori,
      volume: newVolume,
      satuan: newSatuan.trim() || 'Paket',
      hargaSatuan: newHarga,
      pengusul: newPengusul.trim() || 'Tim Guru',
      catatan: '',
    };
    onUpdateRkasItems([...state.rkasItems, item]);
    setNewProgram('');
    setNewUraian('');
  };

  const handleUpdateRkasRow = (id: string, patch: Partial<RkasItem>) => {
    onUpdateRkasItems(
      state.rkasItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      )
    );
  };

  const handleDeleteRkasRow = (id: string) => {
    onUpdateRkasItems(state.rkasItems.filter((item) => item.id !== id));
  };

  const handleReloadOfficialPdfRkas = () => {
    const defaults = createDefaultAppState();
    onUpdateRkasItems(defaults.rkasItems);
    setUploadStatus({
      type: 'success',
      message: `${defaults.rkasItems.length} rincian usulan belanja Draf RKAS 2027 (Buku SIPLah, Sarpras TIK/Audio/Seni/Olahraga/Beladiri, Adiwiyata Tempat Sampah 3 Kategori, & Honorarium Tendik Non-ASN) berhasil diterapkan.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Single Source of Truth Banner */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#065F46]">
            Single Source of Truth · Otomatis Menyinkronkan 8 Dokumen Rapat, RKAS, ARKAS, RKT 2027 &amp; RKJM 2027–2030
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
            Data Master Rapat, Impor Rapor 2026 & Kalkulator RKAS
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Unggah Rapor Pendidikan 2026 (.xlsx/.csv) atau Paket Data JSON, lalu sesuaikan rincian RKAS TA 2027 agar seluruh dokumen di Modul 3 tersinkron otomatis.
          </p>
        </div>

        {/* Viewer Mode Read-Only Notice */}
        {userRole === 'viewer' && (
          <div
            role="status"
            className="rounded-xl border border-sky-300 bg-sky-50 px-4 py-3 text-xs sm:text-sm text-sky-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <Eye className="w-4 h-4 text-sky-700 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <p className="font-semibold text-sky-900">
                  Mode Viewer Sekolah (Hanya Tinjauan &amp; Monitoring)
                </p>
                <p className="text-sky-800 text-xs mt-0.5">
                  Anda memiliki hak akses baca untuk memantau data rapat, rapor mutu PBD, dan belanja BOSP. Pengunggahan berkas serta perubahan data master dinonaktifkan.
                </p>
              </div>
            </div>
            <span className="self-start sm:self-center shrink-0 px-2.5 py-1 rounded-full bg-sky-200/90 text-sky-900 font-bold text-[11px] uppercase tracking-wider">
              Mode Tinjauan
            </span>
          </div>
        )}

        {/* Upload / Impor Data Perencanaan */}
        <section
          aria-label="Upload / Impor Data Perencanaan"
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Upload / Impor Data Perencanaan
              </h2>
              <p className="text-xs text-slate-500">
                Dukung 2 sumber data resmi: unduhan Rapor Pendidikan Kemendikdasmen (.xlsx / .csv) dan Paket Data JSON (.json).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <FileSpreadsheet className="w-5 h-5 text-[#065F46] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    1. Upload Rapor Pendidikan 2026 (.xlsx / .csv)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Membaca Kode/Nama Indikator (A.1–D.8), Skor Capaian, Akar Masalah, dan Rekomendasi PBD otomatis.
                  </p>
                </div>
              </div>
              <input
                ref={raporInputRef}
                type="file"
                aria-label="Upload file Rapor Pendidikan (.xlsx atau .csv)"
                accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={handleUploadRaporFile}
                className="hidden"
                disabled={userRole === 'viewer'}
              />
              <button
                type="button"
                disabled={userRole === 'viewer'}
                title={userRole === 'viewer' ? 'Fitur dinonaktifkan dalam mode Viewer' : undefined}
                onClick={() => raporInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Rapor
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <FileJson className="w-5 h-5 text-[#0F3A60] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    2. Upload Paket Data JSON (.json)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Mengisi otomatis profil sekolah, data rapat, rapor pendidikan, dan pemetaan RKAS BOSP 2027.
                  </p>
                </div>
              </div>
              <input
                ref={jsonInputRef}
                type="file"
                aria-label="Upload file Paket Data JSON (.json)"
                accept="application/json,.json"
                onChange={handleUploadJsonFile}
                className="hidden"
                disabled={userRole === 'viewer'}
              />
              <button
                type="button"
                disabled={userRole === 'viewer'}
                title={userRole === 'viewer' ? 'Fitur dinonaktifkan dalam mode Viewer' : undefined}
                onClick={() => jsonInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F3A60] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload JSON
              </button>
            </div>
          </div>

          {uploadStatus && (
            <div
              role={uploadStatus.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${
                uploadStatus.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {uploadStatus.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{uploadStatus.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setUploadStatus(null)}
                aria-label="Tutup status upload"
                className="p-0.5 rounded hover:bg-black/5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>

        {/* Sub-tab Segmented Control */}
        <div
          role="tablist"
          aria-label="Bagian Data Master"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/75 p-1 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rapat'}
            onClick={() => setActiveTab('rapat')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'rapat'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Rapat & Peserta
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rapor-sisa'}
            onClick={() => setActiveTab('rapor-sisa')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'rapor-sisa'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Rapor PBD & Status Perdana
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'rkas'}
            onClick={() => setActiveTab('rkas')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'rkas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3. Kalkulator RKAS ({state.rkasItems.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'strategi'}
            onClick={() => setActiveTab('strategi')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'strategi'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            4. Visi, Misi &amp; Strategi RKT/RKJM
          </button>
        </div>
      </div>

      {/* Live Validation Summary Bar */}
      {alerts.some((a) => a.severity === 'error') && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Ditemukan Peringatan Kepatuhan / Tata Kelola BOSP
            </p>
            <ul className="list-disc pl-5 mt-1 space-y-0.5 text-xs text-red-800">
              {alerts
                .filter((a) => a.severity === 'error')
                .map((a) => (
                  <li key={a.id}>
                    <strong>{a.title}:</strong> {a.message}
                  </li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 1: METADATA RAPAT & PESERTA */}
      {activeTab === 'rapat' && (
        <div className="space-y-6">
          {/* Metadata Rapat */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Metadata Surat Undangan, Rapat & Berita Acara
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pastikan tanggal surat undangan mendahului hari pelaksanaan rapat untuk validasi kronologi audit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="nomorUndangan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nomor Surat Undangan
                </label>
                <input
                  id="nomorUndangan"
                  type="text"
                  value={state.meeting.nomorUndangan}
                  onChange={(e) =>
                    onUpdateMeeting({ nomorUndangan: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="tanggalUndangan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Tanggal Surat Undangan
                </label>
                <input
                  id="tanggalUndangan"
                  type="date"
                  value={state.meeting.tanggalUndangan}
                  onChange={(e) =>
                    onUpdateMeeting({ tanggalUndangan: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="nomorBeritaAcara"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nomor Berita Acara Penetapan
                </label>
                <input
                  id="nomorBeritaAcara"
                  type="text"
                  value={state.meeting.nomorBeritaAcara}
                  onChange={(e) =>
                    onUpdateMeeting({ nomorBeritaAcara: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="hariTanggalRapat"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Hari / Tanggal Rapat
                </label>
                <input
                  id="hariTanggalRapat"
                  type="date"
                  value={state.meeting.hariTanggalRapat}
                  onChange={(e) =>
                    onUpdateMeeting({ hariTanggalRapat: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                />
                {!dateValid && (
                  <p className="text-xs text-red-700 mt-1">
                    Tanggal rapat harus setelah tanggal undangan.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="waktuMulai"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Waktu Mulai
                  </label>
                  <input
                    id="waktuMulai"
                    type="text"
                    value={state.meeting.waktuMulai}
                    onChange={(e) =>
                      onUpdateMeeting({ waktuMulai: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="waktuSelesai"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Waktu Selesai
                  </label>
                  <input
                    id="waktuSelesai"
                    type="text"
                    value={state.meeting.waktuSelesai}
                    onChange={(e) =>
                      onUpdateMeeting({ waktuSelesai: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="tempatRapat"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Tempat Rapat
                </label>
                <input
                  id="tempatRapat"
                  type="text"
                  value={state.meeting.tempatRapat}
                  onChange={(e) =>
                    onUpdateMeeting({ tempatRapat: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pimpinanRapat"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pimpinan Rapat (Kepala Sekolah)
                </label>
                <input
                  id="pimpinanRapat"
                  type="text"
                  value={state.meeting.pimpinanRapat}
                  onChange={(e) =>
                    onUpdateMeeting({ pimpinanRapat: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="notulisSelect"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Notulis Rapat (Wajib Unsur Guru — Sistem Menolak Bendahara BOSP)
                </label>
                <select
                  id="notulisSelect"
                  value={state.meeting.notulisId}
                  onChange={(e) => handleSelectNotulis(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                >
                  {state.staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nama} — {st.jabatan} ({st.unsur}
                      {st.isBendahara ? ' · DILARANG JADI NOTULIS' : ''})
                    </option>
                  ))}
                </select>

                {segregationError ? (
                  <div
                    role="alert"
                    className="mt-2 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-700 mt-0.5" />
                    <span>{segregationError}</span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs text-emerald-700 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    Pemisahan tugas valid: Notulis dijabat oleh{' '}
                    <strong>{state.meeting.notulisNama}</strong> (terpisah dari Bendahara BOSP).
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Daftar Peserta Rapat */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#0F3A60]" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Daftar Peserta Rapat Penetapan ({state.participants.length} Orang)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Mencakup Kepala Sekolah, Ketua Komite, Yayasan YWAM, Bendahara, Perwakilan Guru, dan Tendik.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 w-10 text-center">No</th>
                    <th className="px-3 py-2.5">Nama Lengkap</th>
                    <th className="px-3 py-2.5">Jabatan</th>
                    <th className="px-3 py-2.5">Unsur</th>
                    <th className="px-3 py-2.5 text-center">Hadir</th>
                    <th className="px-3 py-2.5 text-center">TTD</th>
                    <th className="px-3 py-2.5 w-14 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.participants.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 text-center font-mono tabular-nums text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {p.nama}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{p.jabatan}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        {p.unsur}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Kehadiran ${p.nama}`}
                          checked={p.hadir}
                          onChange={() =>
                            handleToggleParticipantFlag(p.id, 'hadir')
                          }
                          className="h-4 w-4 rounded accent-[#065F46]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Tanda tangan ${p.nama}`}
                          checked={p.ditandatangani}
                          onChange={() =>
                            handleToggleParticipantFlag(p.id, 'ditandatangani')
                          }
                          className="h-4 w-4 rounded accent-[#065F46]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(p.id)}
                          aria-label={`Hapus peserta ${p.nama}`}
                          className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Tambah Peserta */}
            <form
              onSubmit={handleAddParticipant}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 items-end"
            >
              <div className="sm:col-span-4">
                <label
                  htmlFor="newPartNama"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nama Peserta Baru
                </label>
                <input
                  id="newPartNama"
                  type="text"
                  placeholder="Contoh: Dra. Nurul Hidayah"
                  value={newPartNama}
                  onChange={(e) => setNewPartNama(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="newPartJabatan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Jabatan
                </label>
                <input
                  id="newPartJabatan"
                  type="text"
                  placeholder="Contoh: Guru IPA / Pustakawan"
                  value={newPartJabatan}
                  onChange={(e) => setNewPartJabatan(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="newPartUnsur"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Unsur
                </label>
                <select
                  id="newPartUnsur"
                  value={newPartUnsur}
                  onChange={(e) =>
                    setNewPartUnsur(e.target.value as UnsurPeserta)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
                >
                  {UNSUR_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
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
        </div>
      )}

      {/* TAB 2: RAPOR PENDIDIKAN & KALKULATOR SISA DANA 2026 */}
      {activeTab === 'rapor-sisa' && (
        <div className="space-y-6">
          {/* Simulasi Pagu 2027 + Kalkulator Sisa Dana 2026 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#065F46]" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Simulasi Pagu BOSP Reguler TA 2027
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="jumlahSiswaCutoff"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Jumlah Peserta Didik Cut-Off
                  </label>
                  <input
                    id="jumlahSiswaCutoff"
                    type="number"
                    min={1}
                    value={state.school.jumlahSiswaCutoff}
                    onChange={(e) => {
                      const siswa = Math.max(0, Number(e.target.value) || 0);
                      onUpdateSchoolBudget(
                        siswa,
                        state.school.tarifSatuanSiswa,
                        siswa * state.school.tarifSatuanSiswa
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tarifSatuanSiswa"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Tarif Satuan BOSP / Siswa (Rp)
                  </label>
                  <input
                    id="tarifSatuanSiswa"
                    type="number"
                    min={0}
                    step={10000}
                    value={state.school.tarifSatuanSiswa}
                    onChange={(e) => {
                      const tarif = Math.max(0, Number(e.target.value) || 0);
                      onUpdateSchoolBudget(
                        state.school.jumlahSiswaCutoff,
                        tarif,
                        state.school.jumlahSiswaCutoff * tarif
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="paguBospReguler"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Total Simulasi Pagu BOSP Reguler TA 2027 (Rp)
                </label>
                <input
                  id="paguBospReguler"
                  type="number"
                  min={0}
                  step={100000}
                  value={state.school.paguBospReguler}
                  onChange={(e) =>
                    onUpdateSchoolBudget(
                      state.school.jumlahSiswaCutoff,
                      state.school.tarifSatuanSiswa,
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums font-semibold focus:border-[#065F46] focus:outline-none"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Default Al Azhar 6 Bekasi: 202 siswa × Rp 1.240.000 = Rp 250.480.000
                </p>
              </div>
            </section>

            {/* Status Penerima BOSP Perdana TA 2027 (Sisa Dana TA 2026: Nihil / Rp 0) */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  SMP Islam Al Azhar 6 Bekasi ditetapkan sebagai penerima BOSP perdana TA 2027 sehingga saldo sisa dana tahun sebelumnya bernilai Rp 0 (dapat disesuaikan apabila terdapat saldo).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="sisaPagu2026"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Sisa Pagu / Rekening BOSP 2026 (Rp)
                  </label>
                  <input
                    id="sisaPagu2026"
                    type="number"
                    min={0}
                    step={50000}
                    value={state.sisaDana2026.sisaPaguRekening}
                    onChange={(e) =>
                      onUpdateSisaDana({
                        sisaPaguRekening: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="bungaJasaGiro"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    Bunga / Jasa Giro Bank 2026 (Rp)
                  </label>
                  <input
                    id="bungaJasaGiro"
                    type="number"
                    min={0}
                    step={5000}
                    value={state.sisaDana2026.bungaJasaGiro}
                    onChange={(e) =>
                      onUpdateSisaDana({
                        bungaJasaGiro: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-[#065F46] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">
                  Status Sisa Dana BOSP TA 2026
                </span>
                <span className="font-mono tabular-nums text-sm sm:text-base font-bold text-[#0F3A60]">
                  {summary.totalSisaDana2026 === 0
                    ? 'Nihil / Rp 0 (Perdana TA 2027)'
                    : formatRupiah(summary.totalSisaDana2026)}
                </span>
              </div>

              <div>
                <label
                  htmlFor="ketDisdik"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Catatan Pelaporan Dinas Pendidikan Kota Bekasi
                </label>
                <textarea
                  id="ketDisdik"
                  rows={2}
                  value={state.sisaDana2026.keteranganPelaporanDisdik}
                  onChange={(e) =>
                    onUpdateSisaDana({
                      keteranganPelaporanDisdik: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.sisaDana2026.sudahDibahasDalamRapat}
                  onChange={(e) =>
                    onUpdateSisaDana({
                      sudahDibahasDalamRapat: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded accent-[#065F46]"
                />
                <span>
                  Status Penerima Perdana / Sisa Dana TA 2026 sudah dibahas & disahkan dalam rapat RKAS 2027
                </span>
              </label>
            </section>
          </div>

          {/* 6 Indikator Rapor Pendidikan */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Capaian Rapor Pendidikan 2026 & Rekomendasi PBD
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Diisi otomatis dari unggahan Rapor Pendidikan (.xlsx/.csv) atau disunting manual. Terhubung ke dropdown akar masalah tabel RKAS dan blok [DATA] Notulen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => raporInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 whitespace-nowrap self-start sm:self-center"
              >
                <Upload className="w-3.5 h-3.5" />
                Impor Rapor (.xlsx / .csv)
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 w-16">Kode</th>
                    <th className="px-3 py-2.5 w-44">Indikator PBD</th>
                    <th className="px-3 py-2.5 w-24">Skor</th>
                    <th className="px-3 py-2.5 w-28">Capaian</th>
                    <th className="px-3 py-2.5 min-w-[220px]">Akar Masalah</th>
                    <th className="px-3 py-2.5 min-w-[220px]">Rekomendasi PBD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.raporPendidikan.map((rp) => (
                    <tr key={rp.id}>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-500">
                        {rp.kode}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {rp.indikator}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={100}
                          aria-label={`Skor ${rp.indikator}`}
                          value={rp.skor2026}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            onUpdateRapor(
                              state.raporPendidikan.map((item) =>
                                item.id === rp.id
                                  ? { ...item, skor2026: val }
                                  : item
                              )
                            );
                          }}
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-sm font-mono tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Kategori ${rp.indikator}`}
                          value={rp.capaianLabel}
                          onChange={(e) => {
                            const val = e.target
                              .value as RaporPendidikanIndicator['capaianLabel'];
                            onUpdateRapor(
                              state.raporPendidikan.map((item) =>
                                item.id === rp.id
                                  ? { ...item, capaianLabel: val }
                                  : item
                              )
                            );
                          }}
                          className="rounded border border-slate-300 px-2 py-1 text-xs font-medium"
                        >
                          <option value="Baik">Baik</option>
                          <option value="Sedang">Sedang</option>
                          <option value="Kurang">Kurang</option>
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          aria-label={`Akar masalah ${rp.indikator}`}
                          value={rp.akarMasalah}
                          onChange={(e) =>
                            onUpdateRapor(
                              state.raporPendidikan.map((item) =>
                                item.id === rp.id
                                  ? { ...item, akarMasalah: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="w-full rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          aria-label={`Rekomendasi PBD ${rp.indikator}`}
                          value={rp.prioritasPBD}
                          onChange={(e) =>
                            onUpdateRapor(
                              state.raporPendidikan.map((item) =>
                                item.id === rp.id
                                  ? { ...item, prioritasPBD: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="w-full rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: KALKULATOR RINCIAN USULAN PROGRAM/BELANJA RKAS 2027 */}
      {activeTab === 'rkas' && (
        <div className="space-y-6">
          {/* 5 Indikator Ringkasan Otomatis RKAS 2027 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">
                Total Pagu BOSP 2027
              </p>
              <p className="font-mono tabular-nums text-base font-bold text-slate-900 mt-1">
                {formatRupiah(summary.totalPaguReguler)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {state.school.jumlahSiswaCutoff} siswa · Sisa 2026:{' '}
                {summary.totalSisaDana2026 === 0
                  ? 'Nihil / Rp 0'
                  : formatRupiah(summary.totalSisaDana2026)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">
                Total Teranggarkan
              </p>
              <p className="font-mono tabular-nums text-base font-bold text-[#065F46] mt-1">
                {formatRupiah(summary.totalBelanjaRkas)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {state.rkasItems.length} program / kegiatan RKAS
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">
                Sisa Pagu Belum Terpetakan
              </p>
              <p
                className={`font-mono tabular-nums text-base font-bold mt-1 ${
                  summary.selisihAnggaran === 0
                    ? 'text-emerald-700'
                    : summary.selisihAnggaran < 0
                      ? 'text-red-700'
                      : 'text-amber-700'
                }`}
              >
                {summary.selisihAnggaran === 0
                  ? 'Rp 0 (Berimbang)'
                  : formatRupiah(summary.selisihAnggaran)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {summary.selisihAnggaran === 0
                  ? 'Siap cetak & input ARKAS 4'
                  : summary.selisihAnggaran < 0
                    ? 'Melebihi total pagu tersedia'
                    : 'Sesuaikan agar neraca Rp 0'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">
                Persentase Honorarium
              </p>
              <p
                className={`font-mono tabular-nums text-base font-bold mt-1 ${
                  summary.honorariumPercent > SWASTA_HONORARIUM_MAX_PERCENT
                    ? 'text-red-700'
                    : 'text-[#0F3A60]'
                }`}
              >
                {summary.honorariumPercent.toFixed(1)}%
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Maks {SWASTA_HONORARIUM_MAX_PERCENT}% Swasta · {formatRupiah(summary.honorariumTotal)}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500">
                Porsi Buku Perpustakaan
              </p>
              <p
                className={`font-mono tabular-nums text-base font-bold mt-1 ${
                  summary.totalPaguReguler > 0 && summary.bukuPercent < BUKU_MIN_PERCENT
                    ? 'text-red-700'
                    : 'text-[#0F3A60]'
                }`}
              >
                {summary.bukuPercent.toFixed(1)}%
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Min {BUKU_MIN_PERCENT}% Juknis · {formatRupiah(summary.bukuTotal)}
              </p>
            </div>
          </div>

          {/* Tambah Rincian Baru */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Tambah Usulan Program / Belanja RKAS 2027
                </h2>
                <p className="text-xs text-slate-500">
                  Wajib tertaut ke Indikator Rapor Pendidikan, 8 SNP, dan 12 Komponen Dana BOSP.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenAiForRkas(
                    `${newProgram ? newProgram + ': ' : ''}${
                      newUraian || 'Pengadaan buku pengayaan literasi atau klinik numerasi'
                    }`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F3A60] px-3 py-2 text-xs font-semibold text-[#0F3A60] hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Bot className="w-4 h-4" />
                Bantu Rumuskan dengan AI
              </button>
            </div>

            {formError && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form
              onSubmit={handleAddRkasItem}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
            >
              <div className="md:col-span-4">
                <label
                  htmlFor="newProgram"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Nama Program / Kegiatan
                </label>
                <input
                  id="newProgram"
                  type="text"
                  placeholder="Contoh: Klinik Numerasi Kelas VIII"
                  value={newProgram}
                  onChange={(e) => setNewProgram(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-5">
                <label
                  htmlFor="newUraian"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Uraian Belanja ARKAS 4
                </label>
                <input
                  id="newUraian"
                  type="text"
                  placeholder="Contoh: Penggandaan modul soal AKM & alat peraga"
                  value={newUraian}
                  onChange={(e) => setNewUraian(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-3">
                <label
                  htmlFor="newIndikatorPBD"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Indikator Rapor PBD
                </label>
                <select
                  id="newIndikatorPBD"
                  value={newIndikatorPBD}
                  onChange={(e) =>
                    setNewIndikatorPBD(e.target.value as IndikatorPBD)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {state.raporPendidikan.map((rp) => (
                    <option key={rp.id} value={rp.indikator}>
                      {rp.kode} {rp.indikator} ({rp.skor2026} · {rp.capaianLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="newSnpCode"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Standar Nasional (8 SNP)
                </label>
                <select
                  id="newSnpCode"
                  value={newSnpCode}
                  onChange={(e) => setNewSnpCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {SNP_STANDARDS.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="newKomponenId"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  12 Komponen Penggunaan BOSP
                </label>
                <select
                  id="newKomponenId"
                  value={newKomponenId}
                  onChange={(e) => {
                    const compId = Number(e.target.value);
                    setNewKomponenId(compId);
                    const found = BOSP_COMPONENTS.find((c) => c.id === compId);
                    if (found) setNewKategori(found.defaultKategori);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {BOSP_COMPONENTS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label
                  htmlFor="newKategori"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Kategori Validasi Juknis
                </label>
                <select
                  id="newKategori"
                  value={newKategori}
                  onChange={(e) =>
                    setNewKategori(e.target.value as KategoriBelanja)
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {KATEGORI_BELANJA_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="newPengusul"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Pengusul
                </label>
                <input
                  id="newPengusul"
                  type="text"
                  value={newPengusul}
                  onChange={(e) => setNewPengusul(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="newVolume"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Volume
                </label>
                <input
                  id="newVolume"
                  type="number"
                  min={1}
                  value={newVolume}
                  onChange={(e) =>
                    setNewVolume(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="newSatuan"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Satuan
                </label>
                <input
                  id="newSatuan"
                  type="text"
                  value={newSatuan}
                  onChange={(e) => setNewSatuan(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="md:col-span-4">
                <label
                  htmlFor="newHarga"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Harga Satuan (Rp)
                </label>
                <input
                  id="newHarga"
                  type="number"
                  min={0}
                  step={50000}
                  value={newHarga}
                  onChange={(e) =>
                    setNewHarga(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>

              <div className="md:col-span-4">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#065F46] px-4 py-2 text-sm font-medium text-white hover:bg-emerald-900 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Tambahkan ke RKAS ({formatRupiah(newVolume * newHarga)})
                </button>
              </div>
            </form>
          </section>

          {/* Tabel Rincian Usulan RKAS */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Daftar Rincian Usulan Belanja RKAS 2027 ({state.rkasItems.length} Baris)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#065F46] text-xs font-semibold">
                  Diselaraskan Permendikdasmen No. 8/2026 (Prioritas + Adiwiyata)
                </span>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                {userRole === 'admin' && (
                  <button
                    type="button"
                    onClick={handleReloadOfficialPdfRkas}
                    title="Muat ulang 13 rincian belanja Draf RKAS 2027 (termasuk Adiwiyata)"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    Muat 13 Rincian Fokus RKAS
                  </button>
                )}
                <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tersinkron Berita Acara &amp; Dokumen 5
                </span>
              </div>
            </div>

            {(() => {
              const arkasSync = buildArkasMonthlyWorksheet(state);
              const t1Pct =
                arkasSync.totalDanaTersedia > 0
                  ? (arkasSync.tahap1Total / arkasSync.totalDanaTersedia) * 100
                  : 0;
              const t2Pct =
                arkasSync.totalDanaTersedia > 0
                  ? (arkasSync.tahap2Total / arkasSync.totalDanaTersedia) * 100
                  : 0;
              return (
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs ${
                    arkasSync.isTahap1Compliant
                      ? 'border-blue-200 bg-blue-50/70 text-[#0F3A60]'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium">
                    <span>
                      <strong>Tahap 1 (Jan–Jun):</strong>{' '}
                      <span className="font-mono tabular-nums font-bold">
                        {formatRupiah(arkasSync.tahap1Total)}
                      </span>{' '}
                      ({t1Pct.toFixed(1)}% · Maks 50%)
                    </span>
                    <span>
                      <strong>Tahap 2 (Jul–Des):</strong>{' '}
                      <span className="font-mono tabular-nums font-bold">
                        {formatRupiah(arkasSync.tahap2Total)}
                      </span>{' '}
                      ({t2Pct.toFixed(1)}%)
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {arkasSync.isTahap1Compliant
                      ? 'Sinkron Penuh Draf RKAS & Kertas Kerja ARKAS'
                      : 'Tahap 1 Melebihi Plafon 50% — Atur di Dokumen 6'}
                  </span>
                </div>
              );
            })()}

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              {(() => {
                const arkasSync = buildArkasMonthlyWorksheet(state);
                const splitMap = getArkasStageSplitMap(arkasSync);
                const t1Pct =
                  arkasSync.totalDanaTersedia > 0
                    ? (arkasSync.tahap1Total / arkasSync.totalDanaTersedia) * 100
                    : 0;
                const t2Pct =
                  arkasSync.totalDanaTersedia > 0
                    ? (arkasSync.tahap2Total / arkasSync.totalDanaTersedia) * 100
                    : 0;
                return (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                  <tr>
                    <th className="px-2.5 py-2.5 w-8 text-center">No</th>
                    <th className="px-2.5 py-2.5 min-w-[165px]">
                      Indikator Akar Masalah Rapor Pendidikan
                    </th>
                    <th className="px-2.5 py-2.5 min-w-[140px]">8 SNP</th>
                    <th className="px-2.5 py-2.5 min-w-[165px]">
                      12 Komponen BOSP Reguler
                    </th>
                    <th className="px-2.5 py-2.5 min-w-[200px]">
                      Uraian Kegiatan / Belanja
                    </th>
                    <th className="px-2.5 py-2.5 w-16 text-right">Vol</th>
                    <th className="px-2.5 py-2.5 w-24">Satuan</th>
                    <th className="px-2.5 py-2.5 w-28 text-right">
                      Harga Satuan (Rp)
                    </th>
                    <th className="px-2.5 py-2.5 w-32 text-right">
                      Jumlah Anggaran (Rp)
                    </th>
                    <th className="px-2.5 py-2.5 w-32 text-right">
                      Tahap 1 (Jan–Jun)
                      <span className="block text-[10px] font-normal text-slate-500">
                        {t1Pct.toFixed(1)}% · Maks 50%
                      </span>
                    </th>
                    <th className="px-2.5 py-2.5 w-32 text-right">
                      Tahap 2 (Jul–Des)
                      <span className="block text-[10px] font-normal text-slate-500">
                        {t2Pct.toFixed(1)}% · Penyaluran
                      </span>
                    </th>
                    <th className="px-2.5 py-2.5 w-10 text-center">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.rkasItems.map((item, idx) => {
                    const sp = splitMap.get(item.id);
                    const total = sp?.total ?? Math.round(item.volume * item.hargaSatuan);
                    const tahap1 = sp?.tahap1 ?? 0;
                    const tahap2 = sp?.tahap2 ?? 0;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-2.5 py-2.5 text-center font-mono tabular-nums text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-2.5 py-2.5">
                          <select
                            aria-label={`Indikator PBD baris ${idx + 1}`}
                            value={item.indikatorPBD}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                indikatorPBD: e.target.value as IndikatorPBD,
                              })
                            }
                            className="w-full rounded border border-slate-200 px-1.5 py-1 text-xs"
                          >
                            {state.raporPendidikan.map((rp) => (
                              <option key={rp.id} value={rp.indikator}>
                                {rp.kode} {rp.indikator} ({rp.skor2026})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <select
                            aria-label={`SNP baris ${idx + 1}`}
                            value={item.snpCode}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                snpCode: e.target.value,
                              })
                            }
                            className="w-full rounded border border-slate-200 px-1.5 py-1 text-xs"
                          >
                            {SNP_STANDARDS.map((s) => (
                              <option key={s.code} value={s.code}>
                                {s.code} · {s.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <select
                            aria-label={`Komponen BOSP baris ${idx + 1}`}
                            value={item.komponenBOSPId}
                            onChange={(e) => {
                              const compId = Number(e.target.value);
                              const found = BOSP_COMPONENTS.find(
                                (c) => c.id === compId
                              );
                              handleUpdateRkasRow(item.id, {
                                komponenBOSPId: compId,
                                ...(found
                                  ? { kategoriBelanja: found.defaultKategori }
                                  : {}),
                              });
                            }}
                            className="w-full rounded border border-slate-200 px-1.5 py-1 text-xs"
                          >
                            {BOSP_COMPONENTS.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.code} · {c.shortName}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2.5 py-2.5">
                          <input
                            type="text"
                            aria-label={`Program ${idx + 1}`}
                            value={item.program}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                program: e.target.value,
                              })
                            }
                            className="w-full font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#065F46] focus:outline-none"
                          />
                          <input
                            type="text"
                            aria-label={`Uraian ${idx + 1}`}
                            value={item.uraian}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                uraian: e.target.value,
                              })
                            }
                            className="w-full text-slate-600 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#065F46] focus:outline-none mt-0.5"
                          />
                        </td>
                        <td className="px-2.5 py-2.5 text-right">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Volume baris ${idx + 1}`}
                            value={item.volume}
                            onChange={(e) => {
                              const nextVol = Math.max(1, Number(e.target.value) || 1);
                              if (item.arkasSchedule?.mode === 'split') {
                                const clampedQty = Math.min(
                                  nextVol,
                                  Math.max(0, item.arkasSchedule.tahap1Qty ?? Math.floor(nextVol / 2))
                                );
                                const nextSched = {
                                  ...item.arkasSchedule,
                                  tahap1Qty: clampedQty,
                                };
                                handleUpdateRkasRow(item.id, {
                                  volume: nextVol,
                                  arkasSchedule: nextSched,
                                  catatan: syncItemCatatanSchedule(
                                    { ...item, volume: nextVol },
                                    nextSched
                                  ),
                                });
                              } else {
                                handleUpdateRkasRow(item.id, {
                                  volume: nextVol,
                                });
                              }
                            }}
                            className="w-14 rounded border border-slate-200 px-1.5 py-1 text-right font-mono tabular-nums"
                          />
                        </td>
                        <td className="px-2.5 py-2.5">
                          <input
                            type="text"
                            aria-label={`Satuan baris ${idx + 1}`}
                            value={item.satuan}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                satuan: e.target.value,
                              })
                            }
                            className="w-20 rounded border border-slate-200 px-1.5 py-1 text-xs text-slate-700"
                          />
                        </td>
                        <td className="px-2.5 py-2.5 text-right">
                          <input
                            type="number"
                            min={0}
                            step={50000}
                            aria-label={`Harga satuan baris ${idx + 1}`}
                            value={item.hargaSatuan}
                            onChange={(e) =>
                              handleUpdateRkasRow(item.id, {
                                hargaSatuan: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="w-26 rounded border border-slate-200 px-1.5 py-1 text-right font-mono tabular-nums"
                          />
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(total)}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                          {tahap1 > 0 ? (
                            <>
                              <div>{formatRupiah(tahap1)}</div>
                              <div className="text-[10px] font-sans text-slate-500 whitespace-nowrap">
                                {sp?.t1Detail}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                          {tahap2 > 0 ? (
                            <>
                              <div>{formatRupiah(tahap2)}</div>
                              <div className="text-[10px] font-sans text-slate-500 whitespace-nowrap">
                                {sp?.t2Detail}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-2.5 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRkasRow(item.id)}
                            aria-label={`Hapus item ${item.program}`}
                            className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                  <tr>
                    <td colSpan={8} className="px-3 py-3 text-right">
                      TOTAL RINCIAN RKAS BOSP TA 2027 (SINKRON ARKAS)
                    </td>
                    <td className="px-2.5 py-3 text-right font-mono tabular-nums text-sm text-[#065F46]">
                      {formatRupiah(summary.totalBelanjaRkas)}
                    </td>
                    <td className="px-2.5 py-3 text-right font-mono tabular-nums text-xs text-[#0F3A60]">
                      <div>{formatRupiah(arkasSync.tahap1Total)}</div>
                      <div className="text-[10px] font-sans font-normal text-slate-500">
                        {t1Pct.toFixed(1)}%
                      </div>
                    </td>
                    <td className="px-2.5 py-3 text-right font-mono tabular-nums text-xs text-[#0F3A60]">
                      <div>{formatRupiah(arkasSync.tahap2Total)}</div>
                      <div className="text-[10px] font-sans font-normal text-slate-500">
                        {t2Pct.toFixed(1)}%
                      </div>
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
                );
              })()}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'strategi' && (
        <StrategicPlanEditor
          state={state}
          userRole={userRole}
          onUpdateStrategicPlan={onUpdateStrategicPlan}
          onNotify={(message) =>
            setUploadStatus({
              type: 'success',
              message,
            })
          }
        />
      )}
    </div>
  );
};
