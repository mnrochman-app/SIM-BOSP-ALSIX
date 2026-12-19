import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  AppState,
  ChecklistManualConfirmation,
  ModuleId,
  RkasItem,
  UserRole,
} from '../types';
import {
  computeAuditReadiness,
  getPerdanaChecklistItems,
} from '../utils/calculations';
import { evaluateJuknisCompliance } from '../utils/juknisAudit';
import {
  applyAuditBottlePressAndBookAdjustment,
  needsBottlePressOrBookAuditFix,
} from '../utils/rkasUpdates';

interface Module5AuditChecklistProps {
  state: AppState;
  userRole?: UserRole;
  onUpdateRkasItems?: (items: RkasItem[]) => void;
  onUpdateManualChecklist: (patch: Partial<ChecklistManualConfirmation>) => void;
  onNavigateModule: (module: ModuleId) => void;
}

export const Module5AuditChecklist: React.FC<Module5AuditChecklistProps> = ({
  state,
  userRole = 'admin',
  onUpdateRkasItems,
  onUpdateManualChecklist,
  onNavigateModule,
}) => {
  const { score, checks, syncWarnings } = computeAuditReadiness(state);
  const juknisReport = evaluateJuknisCompliance(state);
  const showAuditAdjustButton =
    userRole === 'admin' &&
    Boolean(onUpdateRkasItems) &&
    needsBottlePressOrBookAuditFix(
      state.rkasItems,
      state.school.paguBospReguler
    );
  const passedCount = checks.filter((c) => c.passed).length;
  const perdanaItems = getPerdanaChecklistItems(state);
  const perdanaCheckedCount = perdanaItems.filter(
    (item) => state.manualChecklist[item.key]
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#065F46]">
            Pra-Penutupan Rapat & Pra-Pemeriksaan Pengawas Sekolah / Dinas Pendidikan
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
            Checklist Verifikasi Mandiri & Kesiapan Audit
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Validasi kesiapan Penerima BOSP Perdana TA 2027, konsistensi antar-dokumen (Undangan, Daftar Hadir, Notulen, Berita Acara, Draf RKAS &amp; Kertas Kerja Bulanan ARKAS), dan pemisahan tugas BOSP.
          </p>
        </div>
      </div>

      {/* Readiness Score Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#065F46]" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Skor Kesiapan Administrasi RKAS 2027
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            {passedCount} dari {checks.length} kriteria audit telah terpenuhi.{' '}
            {score === 100
              ? 'Seluruh dokumen sinkron, patuh Juknis, dan siap disahkan dalam rapat serta diinput ke ARKAS 4.'
              : 'Selesaikan item yang belum terpenuhi sebelum menutup rapat penetapan dan mencetak berkas arsip pengawas.'}
          </p>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                score >= 85
                  ? 'bg-[#065F46]'
                  : score >= 60
                    ? 'bg-amber-600'
                    : 'bg-red-600'
              }`}
              style={{ width: `${score}%` }}
            />
          </div>
        </div>

        <div className="shrink-0 text-left md:text-right">
          <p className="text-xs font-medium text-slate-500">Skor Kesiapan</p>
          <p
            className={`font-mono tabular-nums text-4xl font-bold mt-1 ${
              score >= 85
                ? 'text-[#065F46]'
                : score >= 60
                  ? 'text-amber-700'
                  : 'text-red-700'
            }`}
          >
            {score}%
          </p>
        </div>
      </section>

      {/* Cross-Document Sync Warnings */}
      {syncWarnings.length > 0 && (
        <section
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-2"
        >
          <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Peringatan Sinkronisasi Antar-Dokumen</span>
          </div>
          <ul className="list-disc pl-5 text-xs text-amber-900 space-y-1">
            {syncWarnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Uji Kepatuhan Draf RKAS & Kertas Kerja ARKAS 4.3.0 */}
      <section
        aria-label="Uji Kepatuhan Juknis Permendikdasmen 8/2026"
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#065F46] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Uji Kepatuhan Kertas Kerja ARKAS &amp; Draf RKAS (Permendikdasmen No. 8/2026)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Audit otomatis 8 parameter wajib terhadap Draf RKAS (Dokumen 5) dan Kertas Kerja Bulanan ARKAS 4.3.0 (Dokumen 6).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${
                juknisReport.overallCompliant
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {juknisReport.overallCompliant
                ? `Patuh Juknis (${juknisReport.passCount}/${juknisReport.totalChecks})`
                : `${juknisReport.failCount} Tidak Patuh`}
            </span>
            {juknisReport.warnCount > 0 && (
              <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                {juknisReport.warnCount} Perlu Atensi
              </span>
            )}
          </div>
        </div>

        {showAuditAdjustButton && onUpdateRkasItems && (
          <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
            <div>
              <p className="font-bold">
                Rekomendasi Penyesuaian Audit (Pengepres Botol ~Rp 500rb &amp; Cetak Buku Karya Murid Rp 125rb)
              </p>
              <p className="text-amber-900 mt-0.5">
                Menyesuaikan harga satuan Alat Pengepres Botol ke Rp 500.000 (non-kapitalisasi 5.1.02.*), memindahkan PC All-in-One ke K-09, memastikan kuota Buku SIPLah (5.2.05) &ge; 10%, dan mengalokasikan sisa dana ke Cetak Buku Karya Murid @ Rp 125.000 (5.1.02.01.01.0026) tanpa mengubah total pagu.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateRkasItems(
                  applyAuditBottlePressAndBookAdjustment(
                    state.rkasItems,
                    state.school.paguBospReguler
                  )
                )
              }
              className="shrink-0 rounded-lg bg-[#065F46] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
            >
              Terapkan Penyesuaian Audit
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-2.5 text-left font-semibold min-w-[210px]">
                  Aspek &amp; Dasar Hukum
                </th>
                <th className="px-4 py-2.5 text-left font-semibold min-w-[180px]">
                  Nilai Aktual
                </th>
                <th className="px-4 py-2.5 text-left font-semibold min-w-[170px]">
                  Ambang Batas Juknis
                </th>
                <th className="px-4 py-2.5 text-center font-semibold w-28">
                  Status
                </th>
                <th className="px-4 py-2.5 text-left font-semibold min-w-[240px]">
                  Catatan Audit
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {juknisReport.checks.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 align-top">
                    <p className="font-semibold text-slate-900">{item.aspek}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{item.pasal}</p>
                  </td>
                  <td className="px-4 py-3 align-top font-mono tabular-nums text-slate-800">
                    {item.nilaiAktual}
                  </td>
                  <td className="px-4 py-3 align-top text-slate-700">
                    {item.ambangBatas}
                  </td>
                  <td className="px-4 py-3 align-top text-center">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold whitespace-nowrap ${
                        item.status === 'pass'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : item.status === 'warn'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-red-50 text-red-800 border-red-200'
                      }`}
                    >
                      {item.status === 'pass' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : item.status === 'warn' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {item.status === 'pass'
                        ? 'Patuh'
                        : item.status === 'warn'
                          ? 'Perlu Atensi'
                          : 'Tidak Patuh'}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-slate-600 leading-relaxed">
                    {item.catatan}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Checklist Verifikasi */}
      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {checks.map((chk) => (
          <div
            key={chk.id}
            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              {chk.passed ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {chk.label}
                  </h3>
                  <span className="text-xs text-slate-500">
                    · {chk.isAuto ? 'Validasi Otomatis' : 'Konfirmasi Fisik'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1">{chk.description}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
              <span
                className={`text-xs font-semibold whitespace-nowrap ${
                  chk.passed ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {chk.passed ? 'Terpenuhi' : 'Belum Terpenuhi'}
              </span>
              {!chk.passed && (
                <button
                  type="button"
                  onClick={() => onNavigateModule(chk.fixModule)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  Perbaiki
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Daftar Periksa Kesiapan Penerima BOSP Perdana TA 2027 */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide">
              Status Sekolah: Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)
            </p>
            <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
              Daftar Periksa Kesiapan Penerima BOSP Perdana ({perdanaCheckedCount}/{perdanaItems.length})
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Sinkron dengan Dashboard (Modul 1)
          </span>
        </div>
        <div className="space-y-3 text-sm text-slate-800">
          {perdanaItems.map((item) => (
            <label key={item.key} className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(state.manualChecklist[item.key])}
                onChange={(e) =>
                  onUpdateManualChecklist({ [item.key]: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded accent-[#065F46]"
              />
              <div>
                <span className="font-medium text-slate-900 block">
                  {item.label}
                </span>
                <span className="text-xs text-slate-500 block mt-0.5">
                  {item.detail}
                </span>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Manual Confirmation Controls */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900">
          Konfirmasi Kelengkapan Berkas Fisik Saat Rapat
        </h2>
        <div className="space-y-3 text-sm text-slate-800">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={state.manualChecklist.daftarHadirDitandatanganiFisik}
              onChange={(e) =>
                onUpdateManualChecklist({
                  daftarHadirDitandatanganiFisik: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 rounded accent-[#065F46]"
            />
            <span>
              <strong>Daftar Hadir Fisik:</strong> Seluruh peserta hadir telah
              membubuhkan tanda tangan basah pada kolom zig-zag Dokumen 2 saat
              rapat berlangsung.
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={state.manualChecklist.lampiranArkas4Dicek}
              onChange={(e) =>
                onUpdateManualChecklist({
                  lampiranArkas4Dicek: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 rounded accent-[#065F46]"
            />
            <span>
              <strong>Verifikasi Angka Lampiran:</strong> Total pagu pada
              Berita Acara telah dicocokkan dengan Draf RKAS BOSP 2027 (Dokumen 5)
              dan Notulen Rapat.
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={state.manualChecklist.arsipFisikDisiapkan}
              onChange={(e) =>
                onUpdateManualChecklist({
                  arsipFisikDisiapkan: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 rounded accent-[#065F46]"
            />
            <span>
              <strong>Bundel Arsip Pengawas:</strong> Keenam dokumen cetak
              (Undangan, Daftar Hadir, Notulen, Berita Acara, Draf RKAS BOSP 2027,
              &amp; Kertas Kerja Bulanan ARKAS 4.3.0) beserta stempel sekolah, Komite &amp; YWAM siap diarsipkan.
            </span>
          </label>
        </div>
      </section>
    </div>
  );
};
