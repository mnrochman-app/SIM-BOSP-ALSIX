import React, { useState } from 'react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { BOSP_COMPONENTS } from '../constants/bosp';
import {
  AppState,
  IndikatorPBD,
  KategoriBelanja,
  NotulenAgenda,
  RkasItem,
} from '../types';
import { computeRkasSummary, formatRupiah } from '../utils/calculations';

interface Module4AiAssistantProps {
  state: AppState;
  initialMode: 'notulen' | 'rkas' | 'audit';
  initialAgendaId?: string;
  initialRkasIdea?: string;
  onApplyNotulenResult: (
    agendaId: string,
    blocks: { dataBlock: string; usulanBlock: string; keputusanBlock: string }
  ) => void;
  onAddRkasItemFromAi: (item: RkasItem) => void;
}

interface NotulenAiDraft {
  dataBlock: string;
  usulanBlock: string;
  keputusanBlock: string;
}

interface RkasAiDraft {
  program: string;
  uraian: string;
  indikatorPBD: IndikatorPBD;
  snpCode: string;
  komponenBOSPId: number;
  kategoriBelanja: KategoriBelanja;
  satuan: string;
  catatanJuknis: string;
}

interface AuditAiReport {
  ringkasanEksekutif: string;
  kekuatanPBD: string[];
  potensiTemuan: string[];
  rekomendasiTindakan: string[];
}

export const Module4AiAssistant: React.FC<Module4AiAssistantProps> = ({
  state,
  initialMode,
  initialAgendaId,
  initialRkasIdea,
  onApplyNotulenResult,
  onAddRkasItemFromAi,
}) => {
  const [tab, setTab] = useState<'notulen' | 'rkas' | 'audit'>(initialMode);

  // Tab 1: Notulen formulation
  const [selectedAgendaId, setSelectedAgendaId] = useState<string>(
    initialAgendaId || state.notulenAgendas[0]?.id || 'ag-1'
  );
  const [roughPoints, setRoughPoints] = useState(
    'Guru matematika mengusulkan klinik numerasi kelas 8 karena skor numerasi masih 76,2 (sedang). Guru bahasa Indonesia usul tambah buku bacaan pojok kelas. Dianggarkan di RKAS 2027 sebesar Rp 23 juta untuk asesmen dan Rp 20 juta untuk buku.'
  );
  const [notulenLoading, setNotulenLoading] = useState(false);
  const [notulenError, setNotulenError] = useState<string | null>(null);
  const [notulenResult, setNotulenResult] = useState<NotulenAiDraft | null>(
    null
  );
  const [notulenApplied, setNotulenApplied] = useState(false);

  // Tab 2: RKAS formulation
  const [roughRkasIdea, setRoughRkasIdea] = useState(
    initialRkasIdea ||
      'Pengadaan buku bacaan nonteks untuk pojok baca kelas dan pelatihan guru pembelajaran diferensiasi'
  );
  const [rkasVolume, setRkasVolume] = useState(1);
  const [rkasHarga, setRkasHarga] = useState(5000000);
  const [rkasLoading, setRkasLoading] = useState(false);
  const [rkasError, setRkasError] = useState<string | null>(null);
  const [rkasResult, setRkasResult] = useState<RkasAiDraft | null>(null);
  const [rkasAdded, setRkasAdded] = useState(false);

  // Tab 3: Juknis Audit
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditReport, setAuditReport] = useState<AuditAiReport | null>(null);

  const summary = computeRkasSummary(state);

  const handleGenerateNotulen = async () => {
    setNotulenLoading(true);
    setNotulenError(null);
    setNotulenApplied(false);
    try {
      const agenda: NotulenAgenda | undefined = state.notulenAgendas.find(
        (a) => a.id === selectedAgendaId
      );
      const raporContext = state.raporPendidikan
        .map(
          (r) =>
            `${r.indikator}: ${r.skor2026} (${r.capaianLabel}) - ${r.akarMasalah}`
        )
        .join('; ');
      const sisaDanaContext = `Sisa pagu TA 2026: ${formatRupiah(
        state.sisaDana2026.sisaPaguRekening
      )}, Jasa giro: ${formatRupiah(
        state.sisaDana2026.bungaJasaGiro
      )}, Total Sisa: ${formatRupiah(summary.totalSisaDana2026)}, Simulasi Pagu 2027: ${formatRupiah(
        summary.totalPaguReguler
      )}`;

      const res = await fetch('/api/gemini/formulate-notulen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agendaTitle: agenda?.judulAgenda,
          roughPoints,
          raporContext,
          sisaDanaContext,
          schoolName: state.school.namaSekolah,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal merumuskan notulen dengan Gemini.');
      }
      setNotulenResult(data as NotulenAiDraft);
    } catch (err) {
      setNotulenError(
        err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.'
      );
    } finally {
      setNotulenLoading(false);
    }
  };

  const handleGenerateRkas = async () => {
    setRkasLoading(true);
    setRkasError(null);
    setRkasAdded(false);
    try {
      const res = await fetch('/api/gemini/formulate-rkas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roughIdea: roughRkasIdea,
          schoolStatus: `${state.school.statusSekolah} - ${state.school.namaSekolah}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || 'Gagal merumuskan usulan RKAS dengan Gemini.'
        );
      }
      setRkasResult(data as RkasAiDraft);
    } catch (err) {
      setRkasError(
        err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.'
      );
    } finally {
      setRkasLoading(false);
    }
  };

  const handleRunAuditAi = async () => {
    setAuditLoading(true);
    setAuditError(null);
    try {
      const summaryText = `Sekolah: ${state.school.namaSekolah} (${state.school.statusSekolah})
Siswa Cut-off: ${state.school.jumlahSiswaCutoff}
Pagu Reguler 2027: ${formatRupiah(summary.totalPaguReguler)}
Sisa Dana BOSP 2026 + Jasa Giro: ${formatRupiah(summary.totalSisaDana2026)} (Dibahas di rapat: ${
        state.sisaDana2026.sudahDibahasDalamRapat ? 'Ya' : 'Belum'
      })
Total Belanja RKAS: ${formatRupiah(summary.totalBelanjaRkas)} (Selisih: ${formatRupiah(
        summary.selisihAnggaran
      )})
Honorarium Non-ASN: ${formatRupiah(
        summary.honorariumTotal
      )} (${summary.honorariumPercent.toFixed(1)}% dari pagu reguler)
Buku Teks/Nonteks: ${formatRupiah(summary.bukuTotal)}
Pemeliharaan Sarpras & Asesmen: ${formatRupiah(summary.sarprasAsesmenTotal)}
Notulis Rapat: ${state.meeting.notulisNama} (Terpisah dari Bendahara: ${state.school.bendaharaBosp})
Daftar Kegiatan RKAS:
${state.rkasItems
  .map(
    (item, i) =>
      `${i + 1}. ${item.program} | ${item.uraian} | PBD: ${
        item.indikatorPBD
      } | ${item.snpCode} | Komponen ${item.komponenBOSPId} | Total: ${formatRupiah(
        item.volume * item.hargaSatuan
      )}`
  )
  .join('\n')}`;

      const res = await fetch('/api/gemini/audit-juknis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ summaryText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menjalankan telaah Juknis AI.');
      }
      setAuditReport(data as AuditAiReport);
    } catch (err) {
      setAuditError(
        err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.'
      );
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-[#065F46]">
            Terintegrasi Gemini AI · Tata Naskah Dinas & Juknis BOSP 2026/2027
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Asisten AI Perumus Notulen & Validasi Juknis
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ubah poin singkat usulan guru menjadi kalimat keputusan rapat formal serta periksa kepatuhan Juknis BOSP sebelum penetapan ARKAS 4.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mode Asisten AI"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-200/75 p-1 self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'notulen'}
            onClick={() => setTab('notulen')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              tab === 'notulen'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Perumus Notulen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'rkas'}
            onClick={() => setTab('rkas')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              tab === 'rkas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Perumus Rincian RKAS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'audit'}
            onClick={() => setTab('audit')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
              tab === 'audit'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Telaah Juknis BOSP
          </button>
        </div>
      </div>

      {/* TAB 1: PERUMUS NOTULEN */}
      {tab === 'notulen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Poin Singkat Usulan Peserta Rapat
            </h2>
            <div>
              <label
                htmlFor="agendaSelect"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Target Agenda Notulen (Modul 3)
              </label>
              <select
                id="agendaSelect"
                value={selectedAgendaId}
                onChange={(e) => {
                  setSelectedAgendaId(e.target.value);
                  setNotulenApplied(false);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {state.notulenAgendas.map((a) => (
                  <option key={a.id} value={a.id}>
                    Agenda {a.nomorAgenda}: {a.judulAgenda}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="roughPoints"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Catatan Singkat / Poin Diskusi Forum
              </label>
              <textarea
                id="roughPoints"
                rows={6}
                value={roughPoints}
                onChange={(e) => setRoughPoints(e.target.value)}
                placeholder="Masukkan catatan singkat guru atau usulan kegiatan..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#065F46] focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={notulenLoading}
              onClick={handleGenerateNotulen}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {notulenLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              {notulenLoading
                ? 'Merumuskan Notulen Resmi...'
                : 'Bantu Rumuskan dengan AI'}
            </button>

            {notulenError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{notulenError}</span>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Hasil Rumusan 3 Blok Notulen ([DATA], [USULAN], [KEPUTUSAN])
              </h2>
              {notulenResult && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyNotulenResult(selectedAgendaId, notulenResult);
                    setNotulenApplied(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Terapkan ke Notulen Resmi
                </button>
              )}
            </div>

            {notulenApplied && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Rumusan berhasil diterapkan ke Dokumen 3 (Notulen Rapat) pada Modul 3.
                </span>
              </div>
            )}

            {notulenResult ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#065F46] mb-1">
                    [DATA] Capaian Rapor Pendidikan & Dasar Anggaran
                  </label>
                  <textarea
                    rows={3}
                    value={notulenResult.dataBlock}
                    onChange={(e) =>
                      setNotulenResult({
                        ...notulenResult,
                        dataBlock: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F3A60] mb-1">
                    [USULAN] Rincian Usulan Peserta Rapat
                  </label>
                  <textarea
                    rows={3}
                    value={notulenResult.usulanBlock}
                    onChange={(e) =>
                      setNotulenResult({
                        ...notulenResult,
                        usulanBlock: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1">
                    [KEPUTUSAN] Keputusan Prioritas yang Disepakati
                  </label>
                  <textarea
                    rows={3}
                    value={notulenResult.keputusanBlock}
                    onChange={(e) =>
                      setNotulenResult({
                        ...notulenResult,
                        keputusanBlock: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                Masukkan poin singkat di sebelah kiri lalu klik{' '}
                <strong>Bantu Rumuskan dengan AI</strong> untuk menyusun blok
                [DATA], [USULAN], dan [KEPUTUSAN] secara formal.
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PERUMUS RINCIAN RKAS */}
      {tab === 'rkas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Usulan Singkat Guru / Tendik
            </h2>
            <div>
              <label
                htmlFor="roughRkasIdea"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Deskripsi Kebutuhan Program / Barang / Jasa
              </label>
              <textarea
                id="roughRkasIdea"
                rows={4}
                value={roughRkasIdea}
                onChange={(e) => setRoughRkasIdea(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="aiVol"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Perkiraan Volume
                </label>
                <input
                  id="aiVol"
                  type="number"
                  min={1}
                  value={rkasVolume}
                  onChange={(e) =>
                    setRkasVolume(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor="aiHarga"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Harga Satuan (Rp)
                </label>
                <input
                  id="aiHarga"
                  type="number"
                  min={0}
                  step={50000}
                  value={rkasHarga}
                  onChange={(e) =>
                    setRkasHarga(Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={rkasLoading}
              onClick={handleGenerateRkas}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
            >
              {rkasLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              {rkasLoading
                ? 'Memetakan ke PBD & 12 Komponen...'
                : 'Bantu Rumuskan dengan AI'}
            </button>

            {rkasError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{rkasError}</span>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Pemetaan Otomatis ke Rapor PBD, 8 SNP & 12 Komponen BOSP
              </h2>
              {rkasResult && (
                <button
                  type="button"
                  onClick={() => {
                    onAddRkasItemFromAi({
                      id: `rk-ai-${Date.now()}`,
                      program: rkasResult.program,
                      uraian: rkasResult.uraian,
                      indikatorPBD: rkasResult.indikatorPBD,
                      snpCode: rkasResult.snpCode,
                      komponenBOSPId: rkasResult.komponenBOSPId,
                      kategoriBelanja: rkasResult.kategoriBelanja,
                      volume: rkasVolume,
                      satuan: rkasResult.satuan || 'Paket',
                      hargaSatuan: rkasHarga,
                      pengusul: state.meeting.notulisNama || 'Tim Guru',
                      catatan: rkasResult.catatanJuknis,
                    });
                    setRkasAdded(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3A60] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Masukkan ke Tabel RKAS
                </button>
              )}
            </div>

            {rkasAdded && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Usulan kegiatan berhasil ditambahkan ke Tabel RKAS (Modul 2).
                </span>
              </div>
            )}

            {rkasResult ? (
              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-xs text-slate-500">Program RKAS</span>
                    <p className="font-semibold text-slate-900">
                      {rkasResult.program}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">
                      Indikator Rapor PBD
                    </span>
                    <p className="font-semibold text-[#065F46]">
                      {rkasResult.indikatorPBD}
                    </p>
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">
                    Uraian Belanja ARKAS 4
                  </span>
                  <p className="text-slate-800">{rkasResult.uraian}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500">Standar (8 SNP):</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {rkasResult.snpCode}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Komponen BOSP:</span>
                    <p className="font-semibold text-slate-900">
                      K-{String(rkasResult.komponenBOSPId).padStart(2, '0')} ·{' '}
                      {
                        BOSP_COMPONENTS.find(
                          (c) => c.id === rkasResult.komponenBOSPId
                        )?.shortName
                      }
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Estimasi Total:</span>
                    <p className="font-mono tabular-nums font-bold text-[#065F46]">
                      {formatRupiah(rkasVolume * rkasHarga)}
                    </p>
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                  <strong>Catatan Kepatuhan Juknis:</strong>{' '}
                  {rkasResult.catatanJuknis}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                Tuliskan usulan singkat guru di sebelah kiri, lalu klik{' '}
                <strong>Bantu Rumuskan dengan AI</strong>.
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: TELAAH JUKNIS BOSP AI */}
      {tab === 'audit' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#065F46]" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Telaah Kepatuhan Juknis BOSP & Kesiapan ARKAS 4
                </h2>
                <p className="text-xs text-slate-500">
                  Menganalisis seluruh data RKAS aktif ({state.rkasItems.length}{' '}
                  baris), sisa dana 2026, honorarium Non-ASN, dan pemisahan tugas.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={auditLoading}
              onClick={handleRunAuditAi}
              className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {auditLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              {auditLoading
                ? 'Menelaah Draf RKAS...'
                : 'Jalankan Telaah Juknis AI'}
            </button>
          </div>

          {auditError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{auditError}</span>
            </div>
          )}

          {auditReport ? (
            <div className="space-y-5 pt-2 border-t border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Ringkasan Eksekutif
                </h3>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                  {auditReport.ringkasanEksekutif}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4">
                  <h4 className="text-xs font-bold text-emerald-900 mb-2">
                    Kekuatan Keselarasan PBD
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {auditReport.kekuatanPBD.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4">
                  <h4 className="text-xs font-bold text-amber-900 mb-2">
                    Potensi Catatan Pengawas
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {auditReport.potensiTemuan.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-xs font-bold text-[#0F3A60] mb-2">
                    Rekomendasi Tindak Lanjut
                  </h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                    {auditReport.rekomendasiTindakan.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              Klik <strong>Jalankan Telaah Juknis AI</strong> untuk mengevaluasi
              kesiapan administrasi RKAS 2027 Anda terhadap aturan Permendikdasmen BOSP terbaru.
            </div>
          )}
        </section>
      )}
    </div>
  );
};
