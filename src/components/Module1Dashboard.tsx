import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileCheck2,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { SWASTA_HONORARIUM_MAX_PERCENT } from '../constants/bosp';
import {
  AppState,
  CalendarMilestone,
  ChecklistManualConfirmation,
  DocumentTabId,
  ModuleId,
} from '../types';
import {
  computeDocumentStatuses,
  computeRkasSummary,
  formatRupiah,
  formatTanggalIndonesia,
  getPerdanaChecklistItems,
  validateRkasCompliance,
} from '../utils/calculations';

interface Module1DashboardProps {
  state: AppState;
  onNavigateModule: (module: ModuleId) => void;
  onOpenDocument: (docId: DocumentTabId) => void;
  onUpdateMilestoneStatus: (
    id: string,
    status: CalendarMilestone['status']
  ) => void;
  onUpdateManualChecklist: (patch: Partial<ChecklistManualConfirmation>) => void;
}

const WORKFLOW_ROLES = [
  {
    role: 'Kepala Sekolah',
    personKey: 'kepalaSekolah',
    tasks:
      'Memimpin rapat penetapan RKAS, menandatangani Surat Undangan (H-4), mengesahkan Notulen & Berita Acara sebagai Penanggung Jawab BOSP.',
  },
  {
    role: 'Bendahara BOSP',
    personKey: 'bendaharaBosp',
    tasks:
      'Memastikan status Penerima BOSP Pertama Kali TA 2027 (Sisa Dana 2026: Nihil / Rp 0), aktivasi Rekening Giro Sekolah, mengelola Daftar Hadir, dan verifikasi ARKAS 4.',
  },
  {
    role: 'Notulis (Unsur Guru)',
    personKey: 'notulis',
    tasks:
      'Wajib bukan Bendahara. Mencatat angka Rapor Pendidikan [DATA], usulan forum [USULAN], dan kesepakatan prioritas [KEPUTUSAN] di setiap agenda.',
  },
  {
    role: 'Kepala TU / Operator ARKAS',
    personKey: 'tu',
    tasks:
      'Membantu distribusi undangan, menyiapkan format Daftar Hadir zig-zag, serta melakukan input final RKAS yang telah disahkan ke aplikasi ARKAS 4.',
  },
  {
    role: 'Ketua Komite & Yayasan',
    personKey: 'komite',
    tasks:
      'Memberi masukan pemenuhan mutu sekolah, menyetujui prioritas RKAS PBD, dan menandatangani Berita Acara Penetapan bersama Kepala Sekolah.',
  },
];

export const Module1Dashboard: React.FC<Module1DashboardProps> = ({
  state,
  onNavigateModule,
  onOpenDocument,
  onUpdateMilestoneStatus,
  onUpdateManualChecklist,
}) => {
  const summary = computeRkasSummary(state);
  const docStatuses = computeDocumentStatuses(state);
  const alerts = validateRkasCompliance(state);
  const criticalCount = alerts.filter((a) => a.severity === 'error').length;
  const perdanaItems = getPerdanaChecklistItems(state);
  const perdanaCheckedCount = perdanaItems.filter(
    (item) => state.manualChecklist[item.key]
  ).length;

  return (
    <div className="space-y-8">
      {/* Page Header & Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-emerald-800 tracking-wide">
            {state.school.naunganYayasan} · {state.school.tahunAnggaran}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
            Dashboard & Kalender Indikatif RKAS 2027
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pemantauan kesiapan Penerima BOSP Perdana TA 2027, 8 dokumen resmi (Rapat, RKAS, ARKAS 4.3.0, RKT 2027 &amp; RKJM 2027–2030), serta kalender kerja sebelum Januari 2027.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateModule('master')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0"
          >
            Kelola Data Master
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Strip (4 columns) */}
      <section aria-label="Ringkasan Anggaran BOSP 2027">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Simulasi Pagu BOSP Reguler 2027
            </p>
            <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-2">
              {formatRupiah(summary.totalPaguReguler)}
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Cut-off {state.school.jumlahSiswaCutoff} siswa ·{' '}
              {formatRupiah(state.school.tarifSatuanSiswa)}/siswa
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Status Penerima BOSP Perdana 2027
            </p>
            <p className="font-mono tabular-nums text-xl font-bold text-[#0F3A60] mt-2">
              {summary.totalSisaDana2026 === 0
                ? 'Nihil / Rp 0'
                : formatRupiah(summary.totalSisaDana2026)}
            </p>
            <p className="text-xs text-slate-500 mt-2">
              {summary.totalSisaDana2026 === 0
                ? 'Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)'
                : `Sisa pagu ${formatRupiah(state.sisaDana2026.sisaPaguRekening)} · Jasa giro ${formatRupiah(state.sisaDana2026.bungaJasaGiro)}`}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Rencana Belanja RKAS 2027
            </p>
            <p className="font-mono tabular-nums text-xl font-bold text-emerald-800 mt-2">
              {formatRupiah(summary.totalBelanjaRkas)}
            </p>
            <p className="text-xs text-slate-600 mt-2 tabular-nums">
              {summary.selisihAnggaran === 0
                ? 'Neraca berimbang (Rp 0 selisih)'
                : `Selisih: ${formatRupiah(summary.selisihAnggaran)}`}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Proporsi Honorarium Non-ASN
            </p>
            <p
              className={`font-mono tabular-nums text-xl font-bold mt-2 ${
                summary.honorariumPercent > SWASTA_HONORARIUM_MAX_PERCENT
                  ? 'text-red-700'
                  : 'text-slate-900'
              }`}
            >
              {summary.honorariumPercent.toFixed(1)}%
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Batas maksimal Juknis swasta {SWASTA_HONORARIUM_MAX_PERCENT}% ·{' '}
              {criticalCount > 0
                ? `${criticalCount} peringatan kritis`
                : 'Memenuhi Juknis'}
            </p>
          </div>
        </div>
      </section>

      {/* Daftar Periksa Kesiapan Penerima BOSP Perdana TA 2027 */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
              Status: Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
              Daftar Periksa Kesiapan Penerima BOSP Perdana ({perdanaCheckedCount}/{perdanaItems.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('audit')}
            className="text-xs font-semibold text-[#0F3A60] hover:underline whitespace-nowrap shrink-0"
          >
            Buka Modul Checklist Audit
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {perdanaItems.map((item) => {
            const checked = Boolean(state.manualChecklist[item.key]);
            return (
              <label
                key={item.key}
                className={`flex items-start gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                  checked
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) =>
                    onUpdateManualChecklist({ [item.key]: e.target.checked })
                  }
                  className="mt-1 h-4 w-4 rounded accent-[#065F46]"
                />
                <div className="space-y-1">
                  <span className="text-xs sm:text-sm font-medium text-slate-900 leading-snug block">
                    {item.label}
                  </span>
                  <span className="text-xs text-slate-500 block">
                    {item.detail}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Progres Kesiapan 8 Dokumen Rapat, RKAS, ARKAS, RKT & RKJM */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Progres Kesiapan 8 Dokumen Resmi (Rapat, RKAS, ARKAS 4, RKT 2027 &amp; RKJM 2027–2030)
            </h2>
            <p className="text-sm text-slate-600">
              Semua dokumen tersinkronisasi otomatis dari Data Master (Modul 2) dan dapat langsung dicetak, diunduh sebagai Word (.docx), atau Excel ARKAS/RKT/RKJM (.xlsx).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDocument('rkas-2027')}
              className="text-sm font-medium text-[#065F46] hover:underline whitespace-nowrap"
            >
              Draf RKAS 2027
            </button>
            <button
              type="button"
              onClick={() => onOpenDocument('kertas-kerja-arkas')}
              className="text-sm font-medium text-[#0F3A60] hover:underline whitespace-nowrap"
            >
              Kertas Kerja ARKAS
            </button>
            <button
              type="button"
              onClick={() => onOpenDocument('rkt-2027')}
              className="text-sm font-medium text-[#065F46] hover:underline whitespace-nowrap"
            >
              RKT 2027
            </button>
            <button
              type="button"
              onClick={() => onOpenDocument('rkjm-2027-2030')}
              className="text-sm font-medium text-[#0F3A60] hover:underline whitespace-nowrap"
            >
              RKJM 2027–2030
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {docStatuses.map((doc) => {
            const isReady = doc.status === 'Sinkron & Siap Cetak';
            const isDraft = doc.status === 'Draf';
            return (
              <div
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Penanggung Jawab: {doc.pic}
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isReady
                        ? 'text-emerald-700'
                        : isDraft
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {isReady ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : isDraft ? (
                      <Clock className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{doc.status}</span>
                  </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {doc.detail}
                </p>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    Jadwal Rapat: {formatTanggalIndonesia(state.meeting.hariTanggalRapat)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3A60] hover:text-emerald-800 whitespace-nowrap"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Pratinjau & Ekspor
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Alerts Preview if any */}
      {alerts.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <h2 className="font-display text-base font-bold">
                Catatan Validasi Juknis & Sinkronisasi ({alerts.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('audit')}
              className="text-xs font-semibold text-[#065F46] hover:underline whitespace-nowrap"
            >
              Lihat Checklist Audit
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="text-sm">
                  <span
                    className={`font-semibold mr-2 ${
                      alert.severity === 'error'
                        ? 'text-red-700'
                        : alert.severity === 'warning'
                          ? 'text-amber-700'
                          : 'text-[#0F3A60]'
                    }`}
                  >
                    [
                    {alert.severity === 'error'
                      ? 'Wajib Diperbaiki'
                      : alert.severity === 'warning'
                        ? 'Perhatian'
                        : 'Info'}
                    ]
                  </span>
                  <span className="font-medium text-slate-900">{alert.title}:</span>{' '}
                  <span className="text-slate-600">{alert.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule(alert.targetModule)}
                  className="text-xs font-semibold text-[#065F46] hover:underline whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Tindak Lanjuti
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Kalender Indikatif Persiapan RKAS 2027 & Peta Alur Kerja */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Kalender Indikatif */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-[#065F46]" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Kalender Indikatif Persiapan RKAS 2027
              </h2>
              <p className="text-xs text-slate-500">
                Target penetapan sebelum akhir Desember 2026 & pengesahan ARKAS 4 sebelum Januari 2027
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {state.calendarMilestones.map((ms) => (
              <div
                key={ms.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0F3A60]">
                      {ms.tahap}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ms.periode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ms.penanggungJawab}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {ms.judul}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {ms.deskripsi}
                  </p>
                </div>

                <div className="shrink-0">
                  <label className="sr-only" htmlFor={`status-${ms.id}`}>
                    Status {ms.judul}
                  </label>
                  <select
                    id={`status-${ms.id}`}
                    value={ms.status}
                    onChange={(e) =>
                      onUpdateMilestoneStatus(
                        ms.id,
                        e.target.value as CalendarMilestone['status']
                      )
                    }
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                      ms.status === 'selesai'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : ms.status === 'berjalan'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <option value="belum">Belum Mulai</option>
                    <option value="berjalan">Sedang Berjalan</option>
                    <option value="selesai">Selesai</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Peta Alur Kerja (Workflow) */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0F3A60]" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Peta Alur Kerja Tim BOSP
              </h2>
              <p className="text-xs text-slate-500">
                Pembagian tugas paralel anti-bottleneck dengan prinsip Pemisahan Tugas
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {WORKFLOW_ROLES.map((wf, index) => {
              let personName = '';
              if (wf.personKey === 'kepalaSekolah') {
                personName = state.school.kepalaSekolah;
              } else if (wf.personKey === 'bendaharaBosp') {
                personName = state.school.bendaharaBosp;
              } else if (wf.personKey === 'notulis') {
                personName = state.meeting.notulisNama || 'Pilih Guru';
              } else if (wf.personKey === 'komite') {
                personName = state.school.ketuaKomite;
              } else {
                personName = 'Operator ARKAS / TU';
              }
              return (
                <div key={wf.role} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      0{index + 1}. {wf.role}
                    </span>
                    <span className="text-xs text-[#065F46] font-medium truncate max-w-[170px]">
                      {personName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {wf.tasks}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
