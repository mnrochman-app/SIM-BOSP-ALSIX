import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import {
  AppState,
  RealisasiEntry,
  RealisasiReportState,
  RealisasiTaxStatus,
  UserRole,
} from '../types';
import { formatRupiah, formatTanggalIndonesia } from '../utils/calculations';
import {
  exportRealisasiXlsx,
  exportSptjmRealisasiDocx,
} from '../utils/realisasiExport';
import {
  computeRealisasiSummary,
  DEFAULT_PREPARATION_CHECKLIST,
  generateRealisasiFromArkas,
  getSpjDocumentationGuide,
  mergeRealisasiReport,
  PREPARATION_PHASES,
} from '../utils/realisasiReporting';
import { SchoolCrest } from './SchoolCrest';

interface Module7ReportingProps {
  state: AppState;
  userRole?: UserRole;
  onUpdateRealisasi: (nextReport: RealisasiReportState) => void;
}

type ReportingTabId = 'input' | 'k7-bku' | 'sptjm' | 'persiapan';

const REPORTING_TABS: Array<{
  id: ReportingTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'input', label: '1. Input & Tarik Realisasi', icon: RefreshCw },
  { id: 'k7-bku', label: '2. Rekap K7 & BKU 12 Bulan', icon: Layers },
  { id: 'sptjm', label: '3. SPTJM & Pemeriksaan Kas', icon: FileText },
  { id: 'persiapan', label: '4. Persiapan & Checklist SPJ', icon: ClipboardCheck },
];

export const Module7Reporting: React.FC<Module7ReportingProps> = ({
  state,
  userRole = 'admin',
  onUpdateRealisasi,
}) => {
  const isViewer = userRole === 'viewer';
  const [activeTab, setActiveTab] = useState<ReportingTabId>('input');
  const [tahapFilter, setTahapFilter] = useState<'all' | 1 | 2>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sptjmPeriode, setSptjmPeriode] = useState<'tahap1' | 'tahunan'>('tahunan');
  const [exportingWord, setExportingWord] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual form state
  const [newTanggal, setNewTanggal] = useState('2027-04-15');
  const [newKomponenId, setNewKomponenId] = useState<number>(2);
  const [newSnpCode, setNewSnpCode] = useState<string>('SNP-2');
  const [newKodeRekening, setNewKodeRekening] = useState('5.1.02.01.01.0026');
  const [newUraian, setNewUraian] = useState('');
  const [newRekanan, setNewRekanan] = useState('');
  const [newNomorBukti, setNewNomorBukti] = useState('');
  const [newJumlah, setNewJumlah] = useState<number>(0);
  const [newPpn, setNewPpn] = useState<number>(0);
  const [newPph, setNewPph] = useState<number>(0);
  const [newStatusPajak, setNewStatusPajak] =
    useState<RealisasiTaxStatus>('Lunas Setor (NTPN)');
  const [newNtpn, setNewNtpn] = useState('');
  const [newSpjLengkap, setNewSpjLengkap] = useState(true);

  const report = useMemo(
    () => mergeRealisasiReport(state.realisasiReport, state),
    [state]
  );
  const summary = useMemo(() => computeRealisasiSummary(state), [state]);

  const compNameMap = useMemo(
    () => new Map(BOSP_COMPONENTS.map((c) => [c.id, `${c.code} · ${c.shortName}`])),
    []
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return report.entries.filter((entry) => {
      if (tahapFilter !== 'all' && entry.tahap !== tahapFilter) return false;
      if (!q) return true;
      return (
        entry.uraian.toLowerCase().includes(q) ||
        entry.rekanan.toLowerCase().includes(q) ||
        entry.nomorBukti.toLowerCase().includes(q) ||
        entry.kodeRekening.toLowerCase().includes(q)
      );
    });
  }, [report.entries, searchQuery, tahapFilter]);

  const updateReportPatch = (patch: Partial<RealisasiReportState>) => {
    if (isViewer) return;
    onUpdateRealisasi({
      ...report,
      ...patch,
    });
  };

  const handleSyncFromArkas = (mode: 'all' | 1 | 2) => {
    if (isViewer) return;
    const synced = generateRealisasiFromArkas(state, mode, true);
    updateReportPatch({ entries: synced });
  };

  const handleClearEntries = () => {
    if (isViewer) return;
    updateReportPatch({ entries: [] });
  };

  const handleToggleEntrySpj = (id: string) => {
    if (isViewer) return;
    updateReportPatch({
      entries: report.entries.map((e) =>
        e.id === id
          ? {
              ...e,
              kelengkapanSpj: !e.kelengkapanSpj,
              status: !e.kelengkapanSpj ? 'terealisasi' : 'proses',
            }
          : e
      ),
    });
  };

  const handleDeleteEntry = (id: string) => {
    if (isViewer) return;
    updateReportPatch({
      entries: report.entries.filter((e) => e.id !== id),
    });
  };

  const handleMarkAllSpjComplete = () => {
    if (isViewer) return;
    updateReportPatch({
      entries: report.entries.map((e) => ({
        ...e,
        kelengkapanSpj: true,
        status: 'terealisasi',
      })),
    });
  };

  const handleAddManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer || !newUraian.trim() || newJumlah <= 0) return;

    const parsedDate = new Date(newTanggal);
    const bulan = Number.isNaN(parsedDate.getTime())
      ? 1
      : parsedDate.getMonth() + 1;
    const tahap: 1 | 2 = bulan <= 6 ? 1 : 2;
    const monthStr = String(bulan).padStart(2, '0');

    const entry: RealisasiEntry = {
      id: `real-man-${Date.now()}`,
      komponenBOSPId: newKomponenId,
      snpCode: newSnpCode,
      kodeRekening: newKodeRekening.trim() || '5.1.02.01.01.0030',
      tanggal: newTanggal,
      bulan,
      tahap,
      uraian: newUraian.trim(),
      rekanan: newRekanan.trim() || 'Penyedia Terdaftar',
      nomorBukti:
        newNomorBukti.trim() ||
        `BKU-${monthStr}/${String(report.entries.length + 1).padStart(3, '0')}`,
      jumlahRealisasi: Math.round(newJumlah),
      ppnDipungut: Math.max(0, Math.round(newPpn)),
      pphDipungut: Math.max(0, Math.round(newPph)),
      statusPajak: newStatusPajak,
      ntpn: newNtpn.trim(),
      kelengkapanSpj: newSpjLengkap,
      status: newSpjLengkap ? 'terealisasi' : 'proses',
    };

    updateReportPatch({
      entries: [...report.entries, entry].sort((a, b) =>
        a.bulan !== b.bulan ? a.bulan - b.bulan : a.tanggal.localeCompare(b.tanggal)
      ),
    });
    setNewUraian('');
    setNewNomorBukti('');
    setNewJumlah(0);
    setNewPpn(0);
    setNewPph(0);
    setNewNtpn('');
    setShowAddForm(false);
  };

  const handleToggleChecklist = (id: string) => {
    if (isViewer) return;
    const exists = report.checklistDoneIds.includes(id);
    const nextIds = exists
      ? report.checklistDoneIds.filter((x) => x !== id)
      : [...report.checklistDoneIds, id];
    updateReportPatch({ checklistDoneIds: nextIds });
  };

  const handleExportSptjmWord = async () => {
    setExportingWord(true);
    try {
      await exportSptjmRealisasiDocx(state, sptjmPeriode);
    } finally {
      setExportingWord(false);
    }
  };

  const isTahap1Preview = sptjmPeriode === 'tahap1';
  const sptjmPenerimaan = isTahap1Preview
    ? summary.danaDiterimaTahap1
    : summary.totalDanaDiterima;
  const sptjmBelanja = isTahap1Preview
    ? summary.realisasiTahap1
    : summary.totalRealisasi;
  const sptjmOperasi = isTahap1Preview
    ? report.entries
        .filter((e) => e.tahap === 1 && !e.kodeRekening.startsWith('5.2'))
        .reduce((acc, e) => acc + e.jumlahRealisasi, 0)
    : summary.realisasiBelanjaOperasi;
  const sptjmModal = isTahap1Preview
    ? report.entries
        .filter((e) => e.tahap === 1 && e.kodeRekening.startsWith('5.2'))
        .reduce((acc, e) => acc + e.jumlahRealisasi, 0)
    : summary.realisasiBelanjaModalTotal;
  const sptjmSisa = sptjmPenerimaan - sptjmBelanja;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#065F46]">
            Permendikdasmen No. 8 Tahun 2026 &amp; ARKAS 4.3.0 · Tahap 1 (Batas 31 Juli) · Tahap 2 (Batas 31 Januari)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
            Pelaporan Realisasi BOSP, Rekap K7 &amp; SPTJM
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pencatatan realisasi BKU bulanan, rekonsiliasi saldo rekening giro &amp; pajak, cetak SPTJM bermeterai, serta panduan persiapan berkas SPJ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportRealisasiXlsx(state)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3A60] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Unduh Excel K7 &amp; BKU (.xlsx)
          </button>
          <button
            type="button"
            onClick={handleExportSptjmWord}
            disabled={exportingWord}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#0F3A60]" />
            Unduh Word SPTJM (.docx)
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Pagu &amp; Dana Diterima {state.school.tahunAnggaran}
          </p>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {formatRupiah(summary.totalDanaDiterima)}
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            T1: {formatRupiah(summary.danaDiterimaTahap1)} · T2: {formatRupiah(summary.danaDiterimaTahap2)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Total Realisasi BKU Tercatat
            </p>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                summary.syaratCairTahap2Terpenuhi
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              T1: {summary.persenSerapanTahap1DariDiterima.toFixed(1)}%
            </span>
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-[#065F46] mt-1">
            {formatRupiah(summary.totalRealisasi)}
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            Serapan total {summary.persenSerapanTotal.toFixed(1)}% ·{' '}
            {summary.syaratCairTahap2Terpenuhi
              ? 'Syarat >= 50% Tahap 1 terpenuhi'
              : `Minimal T1 cair T2: ${formatRupiah(summary.minimalTahap1Wajib50Persen)}`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Sisa Saldo Kas (Rekening + Tunai)
          </p>
          <p
            className={`font-mono tabular-nums text-xl font-bold mt-1 ${
              summary.sisaKasAkhir < 0 ? 'text-red-700' : 'text-[#0F3A60]'
            }`}
          >
            {formatRupiah(summary.sisaKasAkhir)}
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            Operasi: {formatRupiah(summary.realisasiBelanjaOperasi)} · Modal: {formatRupiah(summary.realisasiBelanjaModalTotal)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              Kesiapan Berkas &amp; SPJ
            </p>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
              {summary.checklistDone}/{summary.checklistTotal} syarat
            </span>
          </div>
          <p className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {summary.checklistPercent}% Siap Lapor
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            SPJ lengkap: {summary.spjLengkapCount}/{summary.totalEntries} entri · PPh/PPN: {formatRupiah(summary.totalPpn + summary.totalPph)}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Submenu Pelaporan Realisasi BOSP"
        className="no-print flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {REPORTING_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#065F46] text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INPUT & TARIK REALISASI */}
      {activeTab === 'input' && (
        <div className="space-y-5">
          {/* Penerimaan Kas & Jasa Giro Strip */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Penerimaan Dana BOSP, Bunga Jasa Giro &amp; Sinkronisasi ARKAS 4.3.0
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tarik jadwal belanja dari Kertas Kerja ARKAS 4.3.0 untuk mempercepat pencatatan BKU realisasi, lalu verifikasi bukti kuitansi, BAST SIPLah, dan pajak NTPN.
                </p>
              </div>
              {!isViewer && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSyncFromArkas(1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tarik Tahap 1 (Jan–Jun)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSyncFromArkas('all')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tarik Semua 12 Bulan ARKAS
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Dana Diterima Tahap 1 (Rp)
                </span>
                <input
                  type="number"
                  min={0}
                  disabled={isViewer}
                  value={report.danaDiterimaTahap1}
                  onChange={(e) =>
                    updateReportPatch({
                      danaDiterimaTahap1: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Dana Diterima Tahap 2 (Rp)
                </span>
                <input
                  type="number"
                  min={0}
                  disabled={isViewer}
                  value={report.danaDiterimaTahap2}
                  onChange={(e) =>
                    updateReportPatch({
                      danaDiterimaTahap2: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Bunga Bank / Jasa Giro (Rp)
                </span>
                <input
                  type="number"
                  min={0}
                  disabled={isViewer}
                  value={report.bungaJasaGiroBerjalan}
                  onChange={(e) =>
                    updateReportPatch({
                      bungaJasaGiroBerjalan: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Pajak / Admin Jasa Giro (Rp)
                </span>
                <input
                  type="number"
                  min={0}
                  disabled={isViewer}
                  value={report.pajakJasaGiroSetor}
                  onChange={(e) =>
                    updateReportPatch({
                      pajakJasaGiroSetor: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 disabled:bg-slate-50"
                />
              </label>
            </div>
          </section>

          {/* Toolbar Filter & Add Form */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari uraian, bukti BKU, rekanan..."
                    aria-label="Cari transaksi realisasi BOSP"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-800"
                  />
                </div>
                <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs">
                  {(
                    [
                      ['all', 'Semua'],
                      [1, 'Tahap 1'],
                      [2, 'Tahap 2'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => setTahapFilter(val)}
                      className={`rounded-md px-2.5 py-1 font-medium ${
                        tahapFilter === val
                          ? 'bg-[#0F3A60] text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {!isViewer && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#065F46] bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#065F46] hover:bg-emerald-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Transaksi SPJ
                  </button>
                  {report.entries.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleMarkAllSpjComplete}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        Tandai Semua SPJ Lengkap
                      </button>
                      <button
                        type="button"
                        onClick={handleClearEntries}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Kosongkan
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {showAddForm && !isViewer && (
              <form
                onSubmit={handleAddManualEntry}
                className="p-4 border-b border-slate-200 bg-emerald-50/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
              >
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Tanggal Transaksi
                  </span>
                  <input
                    type="date"
                    required
                    value={newTanggal}
                    onChange={(e) => setNewTanggal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Komponen BOSP
                  </span>
                  <select
                    value={newKomponenId}
                    onChange={(e) => setNewKomponenId(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {BOSP_COMPONENTS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    8 SNP Terkait
                  </span>
                  <select
                    value={newSnpCode}
                    onChange={(e) => setNewSnpCode(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {SNP_STANDARDS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} · {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Kode Rekening Belanja
                  </span>
                  <input
                    type="text"
                    required
                    value={newKodeRekening}
                    onChange={(e) => setNewKodeRekening(e.target.value)}
                    placeholder="5.1.02.01.01.0026"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Uraian Realisasi Belanja
                  </span>
                  <input
                    type="text"
                    required
                    value={newUraian}
                    onChange={(e) => setNewUraian(e.target.value)}
                    placeholder="Contoh: Cetak 220 eks buku karya murid..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Rekanan / Penerima
                  </span>
                  <input
                    type="text"
                    value={newRekanan}
                    onChange={(e) => setNewRekanan(e.target.value)}
                    placeholder="Nama toko / penyedia SIPLah / penerima"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    No. Bukti BKU / Kuitansi
                  </span>
                  <input
                    type="text"
                    value={newNomorBukti}
                    onChange={(e) => setNewNomorBukti(e.target.value)}
                    placeholder="BKU-04/001"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Nilai Realisasi Bruto (Rp)
                  </span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newJumlah || ''}
                    onChange={(e) => setNewJumlah(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    PPN / PPh Dipungut (Rp)
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      placeholder="PPN"
                      aria-label="PPN Dipungut"
                      value={newPpn || ''}
                      onChange={(e) => setNewPpn(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="PPh"
                      aria-label="PPh Dipungut"
                      value={newPph || ''}
                      onChange={(e) => setNewPph(Number(e.target.value) || 0)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-mono"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-700">
                    Status Pajak &amp; NTPN
                  </span>
                  <select
                    value={newStatusPajak}
                    onChange={(e) =>
                      setNewStatusPajak(e.target.value as RealisasiTaxStatus)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="Lunas Setor (NTPN)">Lunas Setor (NTPN)</option>
                    <option value="Bebas Pajak / SIPLah PMK 58">
                      Bebas Pajak / SIPLah PMK 58
                    </option>
                    <option value="Wajib Setor">Wajib Setor</option>
                  </select>
                </label>

                <div className="flex items-end justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 pb-1.5">
                    <input
                      type="checkbox"
                      checked={newSpjLengkap}
                      onChange={(e) => setNewSpjLengkap(e.target.checked)}
                      className="rounded border-slate-300 text-[#065F46]"
                    />
                    SPJ Lengkap
                  </label>
                  <button
                    type="submit"
                    className="rounded-lg bg-[#065F46] px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    Simpan Entri
                  </button>
                </div>
              </form>
            )}

            {/* Table of Realisasi Entries */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-3 py-2.5 text-left font-semibold">Tanggal &amp; Bukti</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Komponen &amp; Rekening</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Uraian Realisasi &amp; Rekanan</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Realisasi (Rp)</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Pajak &amp; Status</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Berkas SPJ</th>
                    {!isViewer && <th className="px-3 py-2.5 text-center font-semibold">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={isViewer ? 6 : 7}
                        className="px-6 py-10 text-center text-slate-500"
                      >
                        <p className="font-semibold text-slate-700">
                          Belum ada transaksi realisasi yang dicatat.
                        </p>
                        <p className="text-xs mt-1">
                          Klik tombol <strong>Tarik Tahap 1 (Jan–Jun)</strong> atau{' '}
                          <strong>Tarik Semua 12 Bulan ARKAS</strong> di atas untuk langsung memetakan realisasi dari Kertas Kerja ARKAS 4.3.0, atau tambahkan transaksi SPJ secara manual.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 align-top whitespace-nowrap">
                          <span className="font-semibold text-slate-900 block">
                            {formatTanggalIndonesia(entry.tanggal)}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {entry.nomorBukti} · T{entry.tahap}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <span className="font-medium text-slate-800 block">
                            {compNameMap.get(entry.komponenBOSPId) ?? `K-${entry.komponenBOSPId}`}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {entry.kodeRekening} · {entry.snpCode}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 align-top max-w-md">
                          <span className="font-medium text-slate-900 block">
                            {entry.uraian}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Rekanan: {entry.rekanan}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                          {formatRupiah(entry.jumlahRealisasi)}
                        </td>
                        <td className="px-3 py-2.5 align-top whitespace-nowrap">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[10.5px] font-semibold ${
                              entry.statusPajak === 'Wajib Setor'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {entry.statusPajak}
                          </span>
                          {(entry.ppnDipungut > 0 || entry.pphDipungut > 0) && (
                            <span className="block text-[10.5px] font-mono text-slate-600 mt-0.5">
                              PPN {formatRupiah(entry.ppnDipungut)} · PPh {formatRupiah(entry.pphDipungut)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 align-top text-center">
                          <button
                            type="button"
                            disabled={isViewer}
                            onClick={() => handleToggleEntrySpj(entry.id)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              entry.kelengkapanSpj
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {entry.kelengkapanSpj ? 'SPJ Lengkap' : 'Proses SPJ'}
                          </button>
                        </td>
                        {!isViewer && (
                          <td className="px-3 py-2.5 align-top text-center">
                            <button
                              type="button"
                              aria-label={`Hapus realisasi ${entry.uraian}`}
                              onClick={() => handleDeleteEntry(entry.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: REKAP K7 & BKU 12 BULAN */}
      {activeTab === 'k7-bku' && (
        <div className="space-y-6">
          {/* Format K7: 12 Komponen */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Rekapitulasi Realisasi Penggunaan Dana BOSP (Format K7 · 12 Komponen)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pembandingan langsung pagu RKAS Penetapan dengan realisasi Tahap 1 &amp; Tahap 2 per komponen Permendikdasmen 8/2026.
                </p>
              </div>
              <button
                type="button"
                onClick={() => exportRealisasiXlsx(state)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Ekspor Excel K7
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-3 py-2.5 text-left font-semibold">Kode</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Komponen Penggunaan BOSP</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Anggaran RKAS</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Realisasi T1</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Realisasi T2</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Total Realisasi</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Sisa Pagu</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Serapan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {summary.byComponent.map((row) => (
                    <tr key={row.komponenId} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-mono font-bold text-[#0F3A60]">
                        {row.kode}
                      </td>
                      <td className="px-3 py-2 text-slate-800">{row.nama}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">
                        {formatRupiah(row.anggaran)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                        {formatRupiah(row.realisasiTahap1)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-800">
                        {formatRupiah(row.realisasiTahap2)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-bold text-[#065F46]">
                        {formatRupiah(row.totalRealisasi)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-mono tabular-nums ${
                          row.sisaAnggaran < 0 ? 'text-red-700 font-bold' : 'text-slate-600'
                        }`}
                      >
                        {formatRupiah(row.sisaAnggaran)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold">
                        {row.persenSerapan.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 bg-slate-100 font-bold text-slate-900">
                    <td colSpan={2} className="px-3 py-2.5 text-right">
                      TOTAL KESELURUHAN K7
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatRupiah(summary.totalPagu)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatRupiah(summary.realisasiTahap1)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatRupiah(summary.realisasiTahap2)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#065F46]">
                      {formatRupiah(summary.totalRealisasi)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {formatRupiah(summary.sisaPaguAnggaran)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      {summary.persenSerapanTotal.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Rekon BKU 12 Bulan */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
              <h2 className="font-display text-base font-bold text-slate-900">
                Rekonsiliasi Buku Kas Umum (BKU) Bulanan Januari–Desember {state.school.tahunAnggaran}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Pantauan penutupan BKU tiap bulan pada ARKAS 4.3.0, perbandingan rencana vs realisasi, pungutan pajak, dan saldo kas berjalan.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-3 py-2.5 text-left font-semibold">Bulan</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Tahap</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Rencana ARKAS</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Realisasi BKU</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Pajak (PPN+PPh)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Saldo Kas Berjalan</th>
                    <th className="px-3 py-2.5 text-center font-semibold">Status Tutup BKU</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {summary.byMonth.map((m) => (
                    <tr key={m.monthIndex} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 font-semibold text-slate-900">
                        {m.monthName}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            m.tahap === 1
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          Tahap {m.tahap}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-700">
                        {formatRupiah(m.rencanaArkas)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatRupiah(m.realisasi)}
                      </td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-600">
                        {formatRupiah(m.ppn + m.pph)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-mono tabular-nums font-semibold ${
                          m.saldoKasBerjalan < 0 ? 'text-red-700' : 'text-[#0F3A60]'
                        }`}
                      >
                        {formatRupiah(m.saldoKasBerjalan)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                            m.statusBku === 'Siap Tutup BKU'
                              ? 'bg-emerald-100 text-emerald-800'
                              : m.statusBku === 'Perlu Lengkapi SPJ'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {m.statusBku}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: SPTJM & PEMERIKSAAN KAS */}
      {activeTab === 'sptjm' && (
        <div className="space-y-5">
          <div className="no-print rounded-xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Periode SPTJM
                </span>
                <select
                  value={sptjmPeriode}
                  onChange={(e) =>
                    setSptjmPeriode(e.target.value as 'tahap1' | 'tahunan')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
                >
                  <option value="tahap1">Tahap 1 (Jan–Jun 2027)</option>
                  <option value="tahunan">Tahap 2 / Tahunan (Jan–Des 2027)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Nomor Surat SPTJM
                </span>
                <input
                  type="text"
                  disabled={isViewer}
                  value={
                    isTahap1Preview
                      ? report.nomorSptjmTahap1
                      : report.nomorSptjmTahap2
                  }
                  onChange={(e) =>
                    updateReportPatch(
                      isTahap1Preview
                        ? { nomorSptjmTahap1: e.target.value }
                        : { nomorSptjmTahap2: e.target.value }
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Tanggal Pengesahan SPTJM
                </span>
                <input
                  type="date"
                  disabled={isViewer}
                  value={
                    isTahap1Preview
                      ? report.tanggalSptjmTahap1
                      : report.tanggalSptjmTahap2
                  }
                  onChange={(e) =>
                    updateReportPatch(
                      isTahap1Preview
                        ? { tanggalSptjmTahap1: e.target.value }
                        : { tanggalSptjmTahap2: e.target.value }
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs disabled:bg-slate-50"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                Cetak / Simpan PDF SPTJM
              </button>
              <button
                type="button"
                onClick={handleExportSptjmWord}
                disabled={exportingWord}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#0F3A60]" />
                Unduh Word (.docx)
              </button>
            </div>
          </div>

          <article
            aria-label="Pratinjau Dokumen SPTJM Realisasi BOSP"
            className="a4-sheet bg-white border border-slate-300 shadow-sm mx-auto p-8 sm:p-12 text-slate-900"
          >
            {/* Kop Surat */}
            <div className="flex items-center gap-4 border-b-4 border-double border-slate-900 pb-3 mb-6">
              <SchoolCrest className="w-16 h-16 shrink-0" />
              <div className="flex-1 text-center">
                <p className="text-xs font-bold uppercase tracking-wide">
                  {state.school.naunganYayasan}
                </p>
                <h2 className="font-serif text-lg sm:text-xl font-bold uppercase tracking-wide mt-0.5">
                  {state.school.namaSekolah}
                </h2>
                <p className="text-[11px] text-slate-700 mt-0.5">
                  {state.school.alamatSekolah
                    .toLowerCase()
                    .includes(state.school.kotaProvinsi.toLowerCase())
                    ? state.school.alamatSekolah
                    : `${state.school.alamatSekolah}, ${state.school.kotaProvinsi}`}
                </p>
                <p className="text-[11px] text-slate-700">
                  {state.school.teleponEmail}
                </p>
              </div>
            </div>

            <div className="text-center mb-6">
              <h3 className="font-serif text-base font-bold uppercase underline underline-offset-4">
                SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK (SPTJM)
              </h3>
              <p className="font-serif text-sm font-bold uppercase mt-1">
                LAPORAN REALISASI PENGGUNAAN DANA BOSP REGULER
              </p>
              <p className="text-xs mt-1">
                Nomor:{' '}
                <span className="font-semibold">
                  {isTahap1Preview
                    ? report.nomorSptjmTahap1
                    : report.nomorSptjmTahap2}
                </span>
              </p>
            </div>

            <div className="font-serif text-xs sm:text-[13px] leading-relaxed space-y-3">
              <p>Yang bertanda tangan di bawah ini:</p>
              <table className="w-full text-xs sm:text-[13px]">
                <tbody>
                  <tr>
                    <td className="w-44 py-0.5">Nama Kepala Sekolah</td>
                    <td className="w-4">:</td>
                    <td className="font-semibold">
                      {state.school.kepalaSekolah} ({state.school.nipKepalaSekolah})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Satuan Pendidikan</td>
                    <td>:</td>
                    <td className="font-semibold">{state.school.namaSekolah}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">NPSN / Status</td>
                    <td>:</td>
                    <td>{state.school.npsn}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Periode Pelaporan</td>
                    <td>:</td>
                    <td className="font-semibold">
                      {isTahap1Preview
                        ? 'Tahap I (Januari s.d. Juni 2027)'
                        : 'Tahap I & II / Akhir Tahun (Januari s.d. Desember 2027)'}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-justify pt-2">
                Menyatakan dengan sesungguhnya bahwa saya bertanggung jawab penuh secara materiil dan formil atas Laporan Realisasi Penggunaan Dana Bantuan Operasional Satuan Pendidikan (BOSP) Reguler {state.school.tahunAnggaran} dengan ikhtisar saldo dan realisasi sebagai berikut:
              </p>

              <table className="w-full border border-slate-800 border-collapse text-xs my-3">
                <tbody>
                  <tr className="border-b border-slate-800">
                    <td className="p-2">Sisa Dana BOSP Tahun Sebelumnya (TA 2026)</td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(state.sisaDana2026.sisaPaguRekening)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-800">
                    <td className="p-2">
                      Penerimaan Dana BOSP Reguler (termasuk Bunga Jasa Giro bersih)
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(sptjmPenerimaan)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-800">
                    <td className="p-2">
                      Realisasi Belanja Operasi (Kode Rekening 5.1.02.*)
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(sptjmOperasi)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-800">
                    <td className="p-2">
                      Realisasi Belanja Modal Peralatan/Mesin &amp; Buku (5.2.02 &amp; 5.2.05)
                    </td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(sptjmModal)}
                    </td>
                  </tr>
                  <tr className="border-b border-slate-800 bg-slate-50 font-bold">
                    <td className="p-2">Total Realisasi Penggunaan Dana BOSP</td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(sptjmBelanja)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="p-2">Sisa Dana Kas BOSP (Rekening Giro &amp; Tunai)</td>
                    <td className="p-2 text-right font-mono tabular-nums">
                      {formatRupiah(sptjmSisa)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-justify">
                Seluruh bukti pengeluaran yang sah (kuitansi bermeterai, faktur/invoice SIPLah, Berita Acara Serah Terima barang, daftar hadir &amp; tanda terima honorarium/narasumber, bukti setor pajak NTPN, serta pencatatan KIB inventaris aset modal) telah kami simpan secara tertib dan lengkap sesuai ketentuan Permendikdasmen Nomor 8 Tahun 2026 untuk keperluan pemeriksaan pengawas fungsional maupun audit eksternal.
              </p>

              <div className="grid grid-cols-2 gap-8 pt-8 text-xs">
                <div>
                  <p>Mengetahui / Memverifikasi,</p>
                  <p className="font-bold">Bendahara BOSP Sekolah</p>
                  <div className="h-16" />
                  <p className="font-bold underline">{state.school.bendaharaBosp}</p>
                </div>
                <div>
                  <p>
                    {state.school.kotaProvinsi.split(',')[0]},{' '}
                    {formatTanggalIndonesia(
                      isTahap1Preview
                        ? report.tanggalSptjmTahap1
                        : report.tanggalSptjmTahap2
                    )}
                  </p>
                  <p className="font-bold">Kepala Sekolah (Penanggung Jawab BOSP)</p>
                  <div className="h-16 flex items-center">
                    <span className="border border-dashed border-slate-400 px-2 py-1 text-[10px] text-slate-500">
                      Meterai Rp 10.000
                    </span>
                  </div>
                  <p className="font-bold underline">{state.school.kepalaSekolah}</p>
                  <p>{state.school.nipKepalaSekolah}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 4: PERSIAPAN & CHECKLIST SPJ */}
      {activeTab === 'persiapan' && (
        <div className="space-y-5">
          {/* Deadline & Core Rules Banner */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <BookOpenCheck className="w-5 h-5 text-[#065F46] shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-950 space-y-1">
                <p className="font-bold text-sm text-[#065F46]">
                  Panduan Wajib Persiapan Pelaporan Realisasi BOSP (Permendikdasmen No. 8/2026 &amp; ARKAS 4.3.0)
                </p>
                <p>
                  Pelaporan realisasi dilakukan <strong>2 kali</strong> dalam satu tahun anggaran: <strong>Tahap 1 (Jan–Jun)</strong> paling lambat <strong>31 Juli 2027</strong> dengan syarat minimal realisasi <strong>50%</strong> dana Tahap 1 agar Tahap 2 cair, dan <strong>Tahap 2 / Akhir Tahun (Jan–Des)</strong> paling lambat <strong>31 Januari 2028</strong>.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-white border border-emerald-200 px-4 py-2.5 shrink-0 text-right">
              <span className="text-[11px] font-medium text-slate-500 block">
                Kelengkapan Persiapan
              </span>
              <span className="font-mono tabular-nums text-lg font-bold text-[#065F46]">
                {summary.checklistDone}/{summary.checklistTotal} ({summary.checklistPercent}%)
              </span>
            </div>
          </div>

          {!summary.syaratCairTahap2Terpenuhi && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Catatan Simulasi Tahap 1: Belum Mencapai 50% Pencatatan Realisasi di SIM-BOSP
                </p>
                <p className="mt-0.5 text-amber-900">
                  Agar pelaporan Tahap 1 siap meloloskan pencairan Tahap 2, pastikan realisasi Tahap 1 minimal{' '}
                  <strong>{formatRupiah(summary.minimalTahap1Wajib50Persen)}</strong> telah tercatat &amp; tutup BKU di ARKAS sebelum 31 Juli 2027. Anda dapat menarik data rencana Tahap 1 pada tab 1.
                </p>
              </div>
            </div>
          )}

          {/* 4-Phase Preparation Checklists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {PREPARATION_PHASES.map((phase) => {
              const items = DEFAULT_PREPARATION_CHECKLIST.filter(
                (i) => i.phase === phase.id
              );
              const doneInPhase = items.filter((i) =>
                report.checklistDoneIds.includes(i.id)
              ).length;

              return (
                <section
                  key={phase.id}
                  className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col"
                >
                  <div className="px-4 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {phase.label}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#065F46] mt-0.5">
                        <CalendarClock className="w-3 h-3" />
                        {phase.badge}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-bold px-2 py-0.5 rounded bg-slate-200/70 text-slate-800">
                      {doneInPhase}/{items.length}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 p-2">
                    {items.map((item) => {
                      const checked = report.checklistDoneIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-3 rounded-lg p-2.5 cursor-pointer transition-colors ${
                            checked ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={isViewer}
                            checked={checked}
                            onChange={() => handleToggleChecklist(item.id)}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-[#065F46] focus:ring-[#065F46]"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-semibold ${
                                checked ? 'text-[#065F46]' : 'text-slate-900'
                              }`}
                            >
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                              {item.detail}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10.5px] text-slate-500">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                                PIC: {item.pic}
                              </span>
                              <span>Batas: {item.deadlineHint}</span>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Item-by-Item SPJ Documentation & Evidence Matrix */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
              <h2 className="font-display text-base font-bold text-slate-900">
                Matriks Dokumentasi &amp; Bukti Wajib SPJ per Kegiatan RKAS ({state.rkasItems.length} Item)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Panduan teknis bukti dokumen fisik/digital, foto dokumentasi, meterai Rp 10.000 (&gt; Rp 5 juta), dan pajak yang wajib diarsipkan untuk setiap belanja sekolah Anda.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <th className="px-3 py-2.5 text-left font-semibold min-w-[200px]">
                      Kegiatan RKAS &amp; Nilai
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold min-w-[260px]">
                      Dokumen Bukti Wajib (Berkas SPJ)
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold min-w-[200px]">
                      Dokumentasi Foto / Fisik
                    </th>
                    <th className="px-3 py-2.5 text-left font-semibold min-w-[220px]">
                      Ketentuan Pajak &amp; Meterai
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {state.rkasItems.map((item) => {
                    const guide = getSpjDocumentationGuide(item);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                        <td className="px-3 py-3">
                          <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#0F3A60] mb-1">
                            {guide.kategoriSpj}
                          </span>
                          <p className="font-semibold text-slate-900">{item.program}</p>
                          <p className="font-mono tabular-nums text-[11px] font-bold text-[#065F46] mt-0.5">
                            {formatRupiah(guide.totalAnggaran)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
                            {guide.dokumenWajib.map((dok, idx) => (
                              <li key={idx}>{dok}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="px-3 py-3 text-[11px] text-slate-700 leading-relaxed">
                          {guide.dokumentasiFoto}
                        </td>
                        <td className="px-3 py-3 text-[11px] text-slate-700 leading-relaxed">
                          {guide.pajakDanMeterai}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
