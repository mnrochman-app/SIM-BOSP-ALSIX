import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileArchive,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { createDefaultAppState } from '../data/defaultData';
import {
  AppState,
  ArkasScheduleConfig,
  DocumentTabId,
  NotulenAgenda,
  RkasItem,
  UserRole,
} from '../types';
import {
  ARKAS_MONTHS,
  buildArkasMonthlyWorksheet,
  getArkasStageSplitMap,
  syncItemCatatanSchedule,
} from '../utils/arkasWorksheet';
import {
  applyAuditBottlePressAndBookAdjustment,
  hasEpsonScannerItem,
  needsBottlePressOrBookAuditFix,
} from '../utils/rkasUpdates';
import {
  computeDocumentStatuses,
  computeRkasSummary,
  formatRupiah,
  formatTanggalIndonesia,
} from '../utils/calculations';
import { evaluateJuknisCompliance } from '../utils/juknisAudit';
import {
  exportBundleDocumentsWord,
  exportSingleDocumentWord,
} from '../utils/docxExport';
import { exportRkasArkasXlsx } from '../utils/xlsxExport';
import { SchoolCrest } from './SchoolCrest';
import {
  Rkjm20272030Document,
  Rkt2027Document,
} from './StrategicDocumentsView';

interface Module3DocumentsProps {
  state: AppState;
  userRole?: UserRole;
  activeTab: DocumentTabId;
  onChangeTab: (tab: DocumentTabId) => void;
  onUpdateAgendas: (agendas: NotulenAgenda[]) => void;
  onUpdateRkasItems?: (items: RkasItem[]) => void;
  onOpenAiForNotulen: (agendaId: string) => void;
}

const DOC_TABS: Array<{ id: DocumentTabId; label: string; pj: string }> = [
  { id: 'undangan', label: '1. Surat Undangan', pj: 'Kepala Sekolah' },
  { id: 'daftar-hadir', label: '2. Daftar Hadir', pj: 'Bendahara / TU' },
  { id: 'notulen', label: '3. Notulen Rapat', pj: 'Notulis (Guru)' },
  {
    id: 'berita-acara',
    label: '4. Berita Acara',
    pj: 'Kepala Sekolah & Komite',
  },
  {
    id: 'rkas-2027',
    label: '5. Draf RKAS 2027',
    pj: 'Tim BOSP, Komite & YWAM',
  },
  {
    id: 'kertas-kerja-arkas',
    label: '6. Kertas Kerja ARKAS',
    pj: 'Operator ARKAS & Bendahara',
  },
  {
    id: 'rkt-2027',
    label: '7. RKT 2027',
    pj: 'Kepala Sekolah & Tim Pengembang',
  },
  {
    id: 'rkjm-2027-2030',
    label: '8. RKJM 2027–2030',
    pj: 'Kepala Sekolah, YWAM & YPI',
  },
];

export const Module3Documents: React.FC<Module3DocumentsProps> = ({
  state,
  userRole = 'admin',
  activeTab,
  onChangeTab,
  onUpdateAgendas,
  onUpdateRkasItems,
  onOpenAiForNotulen,
}) => {
  const [printAllMode, setPrintAllMode] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [editingAgendaId, setEditingAgendaId] = useState<string | null>(null);
  const [arkasViewMode, setArkasViewMode] = useState<'simulator' | 'print'>('simulator');
  const [selectedArkasMonth, setSelectedArkasMonth] = useState<number | 'all'>('all');
  const [arkasSearch, setArkasSearch] = useState('');
  const [copiedRowKey, setCopiedRowKey] = useState<string | null>(null);
  const [showArkasScheduleSettings, setShowArkasScheduleSettings] = useState(false);
  const [showJuknisAuditDrawer, setShowJuknisAuditDrawer] = useState(false);

  const summary = computeRkasSummary(state);
  const arkas = buildArkasMonthlyWorksheet(state);
  const juknisReport = evaluateJuknisCompliance(state);
  const docStatuses = computeDocumentStatuses(state);
  const activeStatus = docStatuses.find((d) => d.id === activeTab);

  const handleExportSingleWord = async () => {
    setExportError(null);
    setExportingWord(true);
    try {
      await exportSingleDocumentWord(state, activeTab);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat dokumen Word.'
      );
    } finally {
      setExportingWord(false);
    }
  };

  const handleExportBundleWord = async () => {
    setExportError(null);
    setExportingWord(true);
    try {
      await exportBundleDocumentsWord(state);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat bundel Word.'
      );
    } finally {
      setExportingWord(false);
    }
  };

  const handlePrint = (allDocs: boolean) => {
    setPrintAllMode(allDocs);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const renderKopSurat = () => (
    <div className="border-b-[3px] border-double border-slate-900 pb-3 mb-5">
      <div className="flex items-center gap-4">
        <SchoolCrest monochrome className="w-16 h-16 shrink-0" />
        <div className="flex-1 text-center leading-snug">
          <p className="text-[10.5pt] font-bold tracking-wide uppercase">
            {state.school.naunganYayasan}
          </p>
          <p className="text-[15pt] font-bold tracking-tight uppercase mt-0.5">
            {state.school.namaSekolah}
          </p>
          <p className="text-[9.5pt]">
            NPSN / Status: {state.school.npsn}
          </p>
          <p className="text-[9.5pt]">{state.school.alamatSekolah}</p>
          <p className="text-[9pt] text-slate-700">{state.school.teleponEmail}</p>
        </div>
      </div>
    </div>
  );

  const renderUndangan = () => (
    <article className="a4-sheet" aria-label="Dokumen 1 Surat Undangan">
      {renderKopSurat()}

      <div className="flex justify-between items-start gap-6 mb-5 text-[11pt]">
        <table className="w-auto! border-none">
          <tbody>
            <tr>
              <td className="pr-3 py-0.5">Nomor</td>
              <td className="py-0.5">: {state.meeting.nomorUndangan}</td>
            </tr>
            <tr>
              <td className="pr-3 py-0.5">Lampiran</td>
              <td className="py-0.5">: {state.meeting.lampiranUndangan}</td>
            </tr>
            <tr>
              <td className="pr-3 py-0.5">Perihal</td>
              <td className="py-0.5 font-bold">
                : {state.meeting.perihalUndangan}
              </td>
            </tr>
          </tbody>
        </table>
        <div className="text-right whitespace-nowrap shrink-0">
          Bekasi, {formatTanggalIndonesia(state.meeting.tanggalUndangan)}
        </div>
      </div>

      <div className="mb-4 text-[11pt]">
        <p>Kepada Yth.</p>
        <p className="font-bold">
          Bapak/Ibu Tim Manajemen BOSP, Komite Sekolah & Perwakilan Yayasan
        </p>
        <ol className="list-decimal pl-5 mt-1 space-y-0.5 text-[10.5pt]">
          {state.participants.map((p) => (
            <li key={p.id}>
              {p.nama} — <span className="italic">{p.jabatan}</span>
            </li>
          ))}
        </ol>
        <p className="mt-1">di Tempat</p>
      </div>

      <p className="italic mb-3">
        Assalamu’alaikum Warahmatullahi Wabarakatuh,
      </p>

      <p className="text-justify mb-3">
        Dengan hormat, {state.meeting.catatanPembukaanUndangan} Kami mengundang
        Bapak/Ibu untuk menghadiri Rapat Penetapan Rencana Kegiatan dan Anggaran
        Sekolah (RKAS) Dana BOSP {state.school.tahunAnggaran} yang insya Allah
        dilaksanakan pada:
      </p>

      <table className="mb-4 text-[11pt] ml-4 w-[92%]!">
        <tbody>
          <tr>
            <td className="w-40 py-0.5">Hari / Tanggal</td>
            <td className="py-0.5 font-bold">
              : {formatTanggalIndonesia(state.meeting.hariTanggalRapat, true)}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Waktu</td>
            <td className="py-0.5">
              : Pukul {state.meeting.waktuMulai} – {state.meeting.waktuSelesai}{' '}
              WIB
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Tempat</td>
            <td className="py-0.5">: {state.meeting.tempatRapat}</td>
          </tr>
          <tr>
            <td className="py-0.5">Pimpinan Rapat</td>
            <td className="py-0.5">
              : {state.meeting.pimpinanRapat} (Kepala Sekolah)
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mb-4">
        <p className="font-bold mb-1">Susunan Acara Wajib Rapat Penetapan:</p>
        <ol className="list-decimal pl-6 space-y-1">
          <li>Pembukaan dan Pengarahan Kepala Sekolah selaku Penanggung Jawab BOSP</li>
          <li>
            Pembahasan Evaluasi Capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data / PBD)
          </li>
          <li>
            {summary.totalSisaDana2026 === 0 ? (
              <>
                Penetapan Status Penerima BOSP Pertama Kali TA 2027 (Sisa Dana TA 2026:{' '}
                <span className="font-bold">Nihil / Rp 0</span>) &amp; Sinkronisasi Rekening Giro Sekolah
              </>
            ) : (
              <>
                Laporan Realisasi dan Pengesahan Sisa Dana BOSP TA 2026 sebesar{' '}
                <span className="font-bold">
                  {formatRupiah(summary.totalSisaDana2026)}
                </span>{' '}
                (termasuk Jasa Giro)
              </>
            )}
          </li>
          <li>
            Pembahasan Rincian Usulan Belanja, Kepatuhan Juknis BOSP, dan Penetapan RKAS BOSP{' '}
            {state.school.tahunAnggaran} sebesar{' '}
            <span className="font-bold">
              {formatRupiah(summary.totalBelanjaRkas)}
            </span>{' '}
            untuk penginputan ARKAS 4
          </li>
          <li>Penandatanganan Berita Acara Penetapan dan Penutup</li>
        </ol>
      </div>

      <p className="text-justify mb-3">
        Mengingat pentingnya agenda penetapan ini sebelum batas penginputan
        ARKAS 4 Tahun Anggaran 2027, kehadiran Bapak/Ibu tepat pada waktunya
        sangat kami harapkan.
      </p>

      <p className="italic mb-6">
        Wassalamu’alaikum Warahmatullahi Wabarakatuh.
      </p>

      <div className="avoid-break flex justify-end mt-6">
        <div className="w-64 text-left">
          <p>Kepala Sekolah,</p>
          <p className="text-[10pt]">Penanggung Jawab BOSP</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[10pt]">{state.school.nipKepalaSekolah}</p>
        </div>
      </div>
    </article>
  );

  const renderDaftarHadir = () => (
    <article className="a4-sheet" aria-label="Dokumen 2 Daftar Hadir">
      {renderKopSurat()}

      <div className="text-center mb-4">
        <h2 className="text-[13pt] font-bold uppercase tracking-wide">
          DAFTAR HADIR RAPAT PENETAPAN RKAS BOSP {state.school.tahunAnggaran}
        </h2>
        <p className="text-[10.5pt] font-bold uppercase">
          {state.school.namaSekolah}
        </p>
      </div>

      <table className="mb-4 text-[10.5pt]">
        <tbody>
          <tr>
            <td className="w-36 py-0.5">Dasar Undangan</td>
            <td className="py-0.5">: Nomor {state.meeting.nomorUndangan}</td>
          </tr>
          <tr>
            <td className="py-0.5">Hari / Tanggal</td>
            <td className="py-0.5">
              : {formatTanggalIndonesia(state.meeting.hariTanggalRapat, true)}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Waktu / Tempat</td>
            <td className="py-0.5">
              : Pukul {state.meeting.waktuMulai} – {state.meeting.waktuSelesai}{' '}
              WIB · {state.meeting.tempatRapat}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="border border-slate-900 text-[10.5pt] mb-6">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-2 py-2 w-10 text-center">
              No
            </th>
            <th className="border border-slate-900 px-3 py-2 text-left">
              Nama Peserta
            </th>
            <th className="border border-slate-900 px-3 py-2 text-left">
              Jabatan / Unsur
            </th>
            <th className="border border-slate-900 px-3 py-2 text-center w-52">
              Tanda Tangan
            </th>
          </tr>
        </thead>
        <tbody>
          {state.participants.map((part, idx) => {
            const num = idx + 1;
            const isOdd = num % 2 === 1;
            return (
              <tr key={part.id} className="avoid-break">
                <td className="border border-slate-900 px-2 py-3 text-center">
                  {num}.
                </td>
                <td className="border border-slate-900 px-3 py-3 font-semibold">
                  {part.nama}
                </td>
                <td className="border border-slate-900 px-3 py-3">
                  {part.jabatan}
                  <div className="text-[9pt] text-slate-600">{part.unsur}</div>
                </td>
                <td className="border border-slate-900 px-3 py-3">
                  <div
                    className={`flex ${
                      isOdd ? 'justify-start' : 'justify-end'
                    } text-[10pt] text-slate-700`}
                  >
                    <span>
                      {num}.{' '}
                      {part.ditandatangani
                        ? '___________________'
                        : '...................'}
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="avoid-break grid grid-cols-2 gap-8 mt-6 text-[11pt]">
        <div>
          <p>Mengetahui,</p>
          <p>Kepala Sekolah,</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[10pt]">{state.school.nipKepalaSekolah}</p>
        </div>
        <div>
          <p>Bekasi, {formatTanggalIndonesia(state.meeting.hariTanggalRapat)}</p>
          <p>Bendahara BOSP / Tata Usaha,</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.bendaharaBosp}</p>
          <p className="text-[10pt]">Penanggung Jawab Daftar Hadir</p>
        </div>
      </div>
    </article>
  );

  const renderNotulen = () => (
    <article className="a4-sheet" aria-label="Dokumen 3 Notulen Rapat">
      {renderKopSurat()}

      <div className="text-center mb-4">
        <h2 className="text-[13pt] font-bold uppercase tracking-wide">
          NOTULEN RAPAT PENETAPAN RKAS BOSP {state.school.tahunAnggaran}
        </h2>
        <p className="text-[10pt] italic">
          Disusun oleh Notulis (Unsur Guru) sesuai Prinsip Pemisahan Tugas
          Tata Kelola BOSP
        </p>
      </div>

      <table className="mb-4 text-[10.5pt]">
        <tbody>
          <tr>
            <td className="w-44 py-0.5">Nomor Undangan / BA</td>
            <td className="py-0.5">
              : {state.meeting.nomorUndangan} / {state.meeting.nomorBeritaAcara}
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Hari / Tanggal / Waktu</td>
            <td className="py-0.5">
              : {formatTanggalIndonesia(state.meeting.hariTanggalRapat, true)},
              Pukul {state.meeting.waktuMulai} – {state.meeting.waktuSelesai}{' '}
              WIB
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Tempat</td>
            <td className="py-0.5">: {state.meeting.tempatRapat}</td>
          </tr>
          <tr>
            <td className="py-0.5">Pimpinan Rapat</td>
            <td className="py-0.5">
              : {state.meeting.pimpinanRapat} (Kepala Sekolah)
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Notulis Rapat</td>
            <td className="py-0.5 font-bold">
              : {state.meeting.notulisNama} (Unsur Guru — Bukan Bendahara BOSP)
            </td>
          </tr>
          <tr>
            <td className="py-0.5">Jumlah Peserta Hadir</td>
            <td className="py-0.5">
              : {state.participants.filter((p) => p.hadir).length} dari{' '}
              {state.participants.length} undangan
            </td>
          </tr>
        </tbody>
      </table>

      <div className="space-y-4">
        {state.notulenAgendas.map((ag) => {
          const isEditing = editingAgendaId === ag.id;
          return (
            <div key={ag.id} className="avoid-break">
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-[11pt] font-bold">
                  Agenda {ag.nomorAgenda}: {ag.judulAgenda}
                </h3>
                <div className="no-print flex items-center gap-2 shrink-0 font-sans">
                  <button
                    type="button"
                    onClick={() => onOpenAiForNotulen(ag.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#0F3A60] px-2 py-0.5 text-[11px] font-semibold text-[#0F3A60] hover:bg-slate-50"
                  >
                    <Bot className="w-3 h-3" />
                    Bantu Rumuskan dengan AI
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingAgendaId(isEditing ? null : ag.id)
                    }
                    className="rounded border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {isEditing ? 'Selesai Edit' : 'Edit Manual'}
                  </button>
                </div>
              </div>

              {isEditing ? (
                <div className="no-print space-y-2 rounded-lg border border-emerald-300 bg-emerald-50/40 p-3 font-sans text-xs mb-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-0.5">
                      [DATA] Angka Capaian Rapor Pendidikan / Sisa Dana:
                    </label>
                    <textarea
                      rows={2}
                      value={ag.dataBlock}
                      onChange={(e) =>
                        onUpdateAgendas(
                          state.notulenAgendas.map((item) =>
                            item.id === ag.id
                              ? { ...item, dataBlock: e.target.value }
                              : item
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 bg-white p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-0.5">
                      [USULAN] Rincian Usulan Peserta Rapat:
                    </label>
                    <textarea
                      rows={2}
                      value={ag.usulanBlock}
                      onChange={(e) =>
                        onUpdateAgendas(
                          state.notulenAgendas.map((item) =>
                            item.id === ag.id
                              ? { ...item, usulanBlock: e.target.value }
                              : item
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 bg-white p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-0.5">
                      [KEPUTUSAN] Kalimat Keputusan Prioritas yang Disepakati:
                    </label>
                    <textarea
                      rows={2}
                      value={ag.keputusanBlock}
                      onChange={(e) =>
                        onUpdateAgendas(
                          state.notulenAgendas.map((item) =>
                            item.id === ag.id
                              ? { ...item, keputusanBlock: e.target.value }
                              : item
                          )
                        )
                      }
                      className="w-full rounded border border-slate-300 bg-white p-2 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <table className="border border-slate-900 text-[10.5pt]">
                  <tbody>
                    <tr>
                      <td className="border border-slate-900 px-2.5 py-2 w-28 font-bold bg-slate-50">
                        [DATA]
                      </td>
                      <td className="border border-slate-900 px-3 py-2 text-justify">
                        {ag.dataBlock}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 px-2.5 py-2 font-bold bg-slate-50">
                        [USULAN]
                      </td>
                      <td className="border border-slate-900 px-3 py-2 text-justify">
                        {ag.usulanBlock}
                      </td>
                    </tr>
                    <tr>
                      <td className="border border-slate-900 px-2.5 py-2 font-bold bg-slate-50">
                        [KEPUTUSAN]
                      </td>
                      <td className="border border-slate-900 px-3 py-2 font-bold text-justify">
                        {ag.keputusanBlock}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>

      <div className="avoid-break grid grid-cols-2 gap-8 mt-8 text-[11pt]">
        <div>
          <p>Mengetahui / Pimpinan Rapat,</p>
          <p>Kepala Sekolah,</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[10pt]">{state.school.nipKepalaSekolah}</p>
        </div>
        <div>
          <p>Bekasi, {formatTanggalIndonesia(state.meeting.hariTanggalRapat)}</p>
          <p>Notulis Rapat (Unsur Guru),</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.meeting.notulisNama}</p>
          <p className="text-[10pt]">Guru / Notulis Rapat RKAS</p>
        </div>
      </div>
    </article>
  );

  const renderBeritaAcara = () => {
    const activeComps = summary.componentBreakdown.filter((c) => c.total > 0);
    return (
      <article className="a4-sheet" aria-label="Dokumen 4 Berita Acara">
        {renderKopSurat()}

        <div className="text-center mb-4">
          <h2 className="text-[13pt] font-bold uppercase tracking-wide">
            BERITA ACARA PENETAPAN RKAS BOSP {state.school.tahunAnggaran}
          </h2>
          <p className="text-[11pt] font-bold">
            Nomor: {state.meeting.nomorBeritaAcara}
          </p>
        </div>

        <p className="text-justify mb-3">
          Pada hari ini,{' '}
          <span className="font-bold">
            {formatTanggalIndonesia(state.meeting.hariTanggalRapat, true)}
          </span>
          , bertempat di {state.meeting.tempatRapat}, telah dilaksanakan Rapat
          Penetapan Rencana Kegiatan dan Anggaran Sekolah (RKAS) Dana Bantuan
          Operasional Satuan Pendidikan (BOSP) {state.school.tahunAnggaran} pada{' '}
          <span className="font-bold">{state.school.namaSekolah}</span> yang
          dihadiri oleh Kepala Sekolah, Ketua Komite Sekolah, Perwakilan{' '}
          {state.school.naunganYayasan}, Bendahara BOSP, Perwakilan Guru, dan
          Tenaga Kependidikan sebagaimana tercantum dalam Daftar Hadir terlampir.
        </p>

        <p className="text-justify mb-3">
          {summary.totalSisaDana2026 === 0
            ? 'Berdasarkan evaluasi capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data), penetapan status satuan pendidikan sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0), serta verifikasi kepatuhan terhadap Petunjuk Teknis Pengelolaan Dana BOSP terbaru dan struktur ARKAS 4, forum rapat secara musyawarah mufakat menyepakati dan mengesahkan:'
            : 'Berdasarkan evaluasi capaian Rapor Pendidikan Tahun 2026 (Perencanaan Berbasis Data), laporan pertanggungjawaban Sisa Dana BOSP TA 2026, serta verifikasi kepatuhan terhadap Petunjuk Teknis Pengelolaan Dana BOSP terbaru dan struktur ARKAS 4, forum rapat secara musyawarah mufakat menyepakati dan mengesahkan:'}
        </p>

        <ol className="list-decimal pl-6 mb-4 space-y-1">
          <li>
            Simulasi Pagu Dana BOSP Reguler {state.school.tahunAnggaran} (cut-off{' '}
            {state.school.jumlahSiswaCutoff} siswa):{' '}
            <span className="font-bold">
              {formatRupiah(summary.totalPaguReguler)}
            </span>
          </li>
          <li>
            {summary.totalSisaDana2026 === 0 ? (
              <>
                Status Sisa Dana BOSP TA 2026:{' '}
                <span className="font-bold">
                  Nihil / Rp 0 (Penerima BOSP Pertama Kali TA 2027)
                </span>
              </>
            ) : (
              <>
                Sisa Dana BOSP TA 2026 (Sisa Rekening{' '}
                {formatRupiah(state.sisaDana2026.sisaPaguRekening)} + Jasa Giro{' '}
                {formatRupiah(state.sisaDana2026.bungaJasaGiro)}):{' '}
                <span className="font-bold">
                  {formatRupiah(summary.totalSisaDana2026)}
                </span>
              </>
            )}
          </li>
          <li>
            Total Pagu RKAS BOSP {state.school.tahunAnggaran} yang Disepakati &
            Disahkan:{' '}
            <span className="font-bold">
              {formatRupiah(summary.totalBelanjaRkas)}
            </span>{' '}
            (Alokasi Honorarium Non-ASN:{' '}
            {summary.honorariumPercent.toFixed(1)}% dari pagu reguler).
          </li>
        </ol>

        <p className="font-bold mb-1.5 text-[10.5pt]">
          Lampiran Ringkasan Alokasi per Komponen Penggunaan Dana BOSP:
        </p>

        <table className="border border-slate-900 text-[10pt] mb-4">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-2 py-1.5 w-14 text-center">
                Kode
              </th>
              <th className="border border-slate-900 px-2.5 py-1.5 text-left">
                Komponen Penggunaan Dana BOSP Reguler
              </th>
              <th className="border border-slate-900 px-2.5 py-1.5 text-right w-36">
                Alokasi (Rp)
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-16">
                Porsi
              </th>
            </tr>
          </thead>
          <tbody>
            {activeComps.map((c) => (
              <tr key={c.id} className="avoid-break">
                <td className="border border-slate-900 px-2 py-1.5 text-center">
                  {c.code}
                </td>
                <td className="border border-slate-900 px-2.5 py-1.5">
                  {c.name}
                </td>
                <td className="border border-slate-900 px-2.5 py-1.5 text-right">
                  {formatRupiah(c.total)}
                </td>
                <td className="border border-slate-900 px-2 py-1.5 text-right">
                  {c.percentOfTotal.toFixed(1)}%
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <td colSpan={2} className="border border-slate-900 px-2.5 py-2">
                TOTAL ANGGARAN RKAS BOSP {state.school.tahunAnggaran}
              </td>
              <td className="border border-slate-900 px-2.5 py-2 text-right">
                {formatRupiah(summary.totalBelanjaRkas)}
              </td>
              <td className="border border-slate-900 px-2 py-2 text-right">
                100%
              </td>
            </tr>
          </tfoot>
        </table>

        <p className="text-justify mb-6">
          Demikian Berita Acara Penetapan RKAS ini dibuat dengan sebenarnya untuk
          digunakan sebagai dasar penginputan resmi pada aplikasi ARKAS 4 dan
          pertanggungjawaban administrasi kepada Yayasan serta Dinas Pendidikan
          Kota Bekasi.
        </p>

        <div className="avoid-break grid grid-cols-3 gap-4 text-center text-[10.5pt] mt-6">
          <div>
            <p>Kepala Sekolah,</p>
            <p className="text-[9.5pt]">Penanggung Jawab BOSP</p>
            <div className="h-16" />
            <p className="font-bold underline">{state.school.kepalaSekolah}</p>
            <p className="text-[9.5pt]">{state.school.nipKepalaSekolah}</p>
          </div>
          <div>
            <p>Bendahara BOSP,</p>
            <p className="text-[9.5pt]">Pengelola Keuangan</p>
            <div className="h-16" />
            <p className="font-bold underline">{state.school.bendaharaBosp}</p>
            <p className="text-[9.5pt]">Staf Keuangan Sekolah</p>
          </div>
          <div>
            <p>Menyetujui,</p>
            <p className="text-[9.5pt]">Ketua Komite Sekolah</p>
            <div className="h-16" />
            <p className="font-bold underline">{state.school.ketuaKomite}</p>
            <p className="text-[9.5pt]">Perwakilan Orang Tua / Masyarakat</p>
          </div>
        </div>
      </article>
    );
  };

  const renderRkas2027 = () => {
    const raporByIndikator = new Map(
      state.raporPendidikan.map((r) => [r.indikator, r])
    );
    const snpMap = new Map(SNP_STANDARDS.map((s) => [s.code, s.name]));
    const activeComps = summary.componentBreakdown.filter((c) => c.total > 0);
    const activeSnps = summary.snpBreakdown.filter((s) => s.total > 0);

    const splitMap = getArkasStageSplitMap(arkas);
    let itemNumber = 1;
    const totalTahap1 = arkas.tahap1Total;
    const totalTahap2 = arkas.tahap2Total;
    const t1Pct =
      summary.totalBelanjaRkas > 0
        ? ((totalTahap1 / summary.totalBelanjaRkas) * 100).toFixed(1)
        : '0.0';
    const t2Pct =
      summary.totalBelanjaRkas > 0
        ? ((totalTahap2 / summary.totalBelanjaRkas) * 100).toFixed(1)
        : '0.0';

    return (
      <article
        className="a4-sheet-landscape"
        aria-label="Dokumen 5 Draf RKAS BOSP TA 2027"
      >
        {renderKopSurat()}

        <div className="text-center mb-4">
          <h2 className="text-[12pt] font-bold uppercase tracking-wide">
            RENCANA KEGIATAN DAN ANGGARAN SEKOLAH (RKAS) BOSP REGULER TAHUN ANGGARAN 2027 (PENERIMA PERDANA)
          </h2>
          <p className="text-[9.5pt] text-slate-700 mt-0.5">
            Disusun Berdasarkan Perencanaan Berbasis Data (Rapor Pendidikan 2026), 8 SNP, dan 12 Komponen Penggunaan BOSP Reguler
          </p>
        </div>

        {/* School & Status Metadata Strip */}
        <table className="border border-slate-900 text-[9pt] mb-4">
          <tbody>
            <tr>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-40 bg-slate-50">
                Satuan Pendidikan
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5">
                {state.school.namaSekolah} ({state.school.npsn})
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-44 bg-slate-50">
                Estimasi Cut-Off Dapodik
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 w-60">
                {state.school.jumlahSiswaCutoff} siswa ×{' '}
                {formatRupiah(state.school.tarifSatuanSiswa)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
                Status BOSP TA 2027
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5">
                {summary.totalSisaDana2026 === 0
                  ? 'Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0)'
                  : `Sisa Dana TA 2026: ${formatRupiah(summary.totalSisaDana2026)}`}
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
                Pagu &amp; Total Teranggarkan
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold">
                {formatRupiah(summary.totalPaguReguler)} /{' '}
                {formatRupiah(summary.totalBelanjaRkas)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
                Penyaluran Tahap 1 (Jan–Jun)
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold text-[#0F3A60]">
                {formatRupiah(totalTahap1)} ({t1Pct}% · Maks 50%){' '}
                {arkas.isTahap1Compliant ? '✓ Patuh' : '⚠ Melebihi Plafon'}
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
                Penyaluran Tahap 2 (Jul–Des)
              </td>
              <td className="border border-slate-900 px-2.5 py-1.5 font-bold text-[#0F3A60]">
                {formatRupiah(totalTahap2)} ({t2Pct}% · Sinkron Dok. 6)
              </td>
            </tr>
          </tbody>
        </table>

        {/* Summary Recap Tables (12 Komponen & 8 SNP side-by-side) */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="font-bold text-[9pt] mb-1">
              A. Rekapitulasi per 12 Komponen Penggunaan BOSP
            </p>
            <table className="border border-slate-900 text-[8.5pt]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-1.5 py-1 text-center w-12">
                    Kode
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Komponen BOSP
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-right w-28">
                    Anggaran
                  </th>
                  <th className="border border-slate-900 px-1.5 py-1 text-right w-12">
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeComps.map((c) => (
                  <tr key={c.id} className="avoid-break">
                    <td className="border border-slate-900 px-1.5 py-1 text-center">
                      {c.code}
                    </td>
                    <td className="border border-slate-900 px-2 py-1">
                      {c.shortName}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-right">
                      {formatRupiah(c.total)}
                    </td>
                    <td className="border border-slate-900 px-1.5 py-1 text-right">
                      {c.percentOfTotal.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <p className="font-bold text-[9pt] mb-1">
              B. Rekapitulasi per 8 Standar Nasional Pendidikan (SNP)
            </p>
            <table className="border border-slate-900 text-[8.5pt]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-900 px-1.5 py-1 text-center w-14">
                    SNP
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-left">
                    Standar Nasional Pendidikan
                  </th>
                  <th className="border border-slate-900 px-2 py-1 text-right w-28">
                    Anggaran
                  </th>
                  <th className="border border-slate-900 px-1.5 py-1 text-right w-12">
                    %
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeSnps.map((s) => {
                  const pct =
                    summary.totalBelanjaRkas > 0
                      ? (s.total / summary.totalBelanjaRkas) * 100
                      : 0;
                  return (
                    <tr key={s.code} className="avoid-break">
                      <td className="border border-slate-900 px-1.5 py-1 text-center">
                        {s.code}
                      </td>
                      <td className="border border-slate-900 px-2 py-1">
                        {s.name}
                      </td>
                      <td className="border border-slate-900 px-2 py-1 text-right">
                        {formatRupiah(s.total)}
                      </td>
                      <td className="border border-slate-900 px-1.5 py-1 text-right">
                        {pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* C. Detailed RKAS Table Grouped by 12 Komponen BOSP & 8 SNP */}
        <p className="font-bold text-[9.5pt] mb-1.5">
          C. Rincian Program dan Kegiatan RKAS BOSP TA 2027 (Pembagian Pencairan Tahap 1 &amp; Tahap 2)
        </p>
        <table className="border border-slate-900 text-[8.5pt] mb-5">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-8">
                No
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left w-28">
                Kode Rapor PBD
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left w-36">
                8 SNP
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left">
                Uraian Program &amp; Kegiatan Belanja
              </th>
              <th className="border border-slate-900 px-1.5 py-1.5 text-center w-10">
                Vol
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-left w-20">
                Satuan
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-24">
                Harga Satuan
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-28">
                Total Anggaran
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-28">
                Tahap 1 (Jan–Jun)
                <span className="block font-normal text-[7.5pt] text-slate-600">
                  {t1Pct}% · Maks 50%
                </span>
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-28">
                Tahap 2 (Jul–Des)
                <span className="block font-normal text-[7.5pt] text-slate-600">
                  {t2Pct}% · Sinkron ARKAS
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {BOSP_COMPONENTS.map((comp) => {
              const items = state.rkasItems.filter(
                (i) => i.komponenBOSPId === comp.id
              );
              if (items.length === 0) return null;

              let compTotal = 0;
              let compT1 = 0;
              let compT2 = 0;
              for (const it of items) {
                const sp = splitMap.get(it.id);
                compTotal += sp?.total ?? Math.round(it.volume * it.hargaSatuan);
                compT1 += sp?.tahap1 ?? 0;
                compT2 += sp?.tahap2 ?? 0;
              }

              return (
                <React.Fragment key={comp.id}>
                  <tr className="bg-slate-50 font-bold text-[#0F3A60]">
                    <td
                      colSpan={10}
                      className="border border-slate-900 px-2 py-1"
                    >
                      {comp.code} · {comp.name}
                    </td>
                  </tr>
                  {items.map((item) => {
                    const rapor = raporByIndikator.get(item.indikatorPBD);
                    const sp = splitMap.get(item.id);
                    const total = sp?.total ?? Math.round(item.volume * item.hargaSatuan);
                    const tahap1 = sp?.tahap1 ?? 0;
                    const tahap2 = sp?.tahap2 ?? 0;
                    const snpName = snpMap.get(item.snpCode) ?? item.snpCode;
                    const no = itemNumber++;
                    return (
                      <tr key={item.id} className="avoid-break">
                        <td className="border border-slate-900 px-1.5 py-1 text-center">
                          {no}
                        </td>
                        <td className="border border-slate-900 px-2 py-1">
                          {rapor?.kode ?? '-'} {item.indikatorPBD}
                        </td>
                        <td className="border border-slate-900 px-2 py-1">
                          {item.snpCode} ({snpName})
                        </td>
                        <td className="border border-slate-900 px-2 py-1">
                          <span className="font-bold">{item.program}</span>
                          <span className="block text-slate-700">
                            {item.uraian}
                          </span>
                        </td>
                        <td className="border border-slate-900 px-1.5 py-1 text-center">
                          {item.volume}
                        </td>
                        <td className="border border-slate-900 px-2 py-1">
                          {item.satuan}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-right">
                          {formatRupiah(item.hargaSatuan)}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-right font-bold">
                          {formatRupiah(total)}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-right">
                          {tahap1 > 0 ? (
                            <>
                              <span className="block">{formatRupiah(tahap1)}</span>
                              <span className="block text-[7pt] text-slate-600">
                                {sp?.t1Detail}
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-right">
                          {tahap2 > 0 ? (
                            <>
                              <span className="block">{formatRupiah(tahap2)}</span>
                              <span className="block text-[7pt] text-slate-600">
                                {sp?.t2Detail}
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50/70 font-semibold">
                    <td
                      colSpan={7}
                      className="border border-slate-900 px-2 py-1 text-right"
                    >
                      Subtotal {comp.code} ({comp.shortName})
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-right">
                      {formatRupiah(compTotal)}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-right">
                      {formatRupiah(compT1)}
                    </td>
                    <td className="border border-slate-900 px-2 py-1 text-right">
                      {formatRupiah(compT2)}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-emerald-50 font-bold text-[9pt]">
              <td
                colSpan={7}
                className="border border-slate-900 px-2 py-1.5 text-right"
              >
                TOTAL ANGGARAN RKAS BOSP {state.school.tahunAnggaran}
              </td>
              <td className="border border-slate-900 px-2 py-1.5 text-right">
                {formatRupiah(summary.totalBelanjaRkas)}
              </td>
              <td className="border border-slate-900 px-2 py-1.5 text-right">
                {formatRupiah(totalTahap1)}
              </td>
              <td className="border border-slate-900 px-2 py-1.5 text-right">
                {formatRupiah(totalTahap2)}
              </td>
            </tr>
          </tfoot>
        </table>

        {/* 4-Party Approval Signatures */}
        <div className="avoid-break grid grid-cols-4 gap-4 text-center text-[9pt] mt-4">
          <div>
            <p>Mengetahui,</p>
            <p className="text-[8.5pt]">
              Pengurus Yayasan Waqaf Al Muhajirien Jakapermai (YWAM)
            </p>
            <div className="h-14" />
            <p className="font-bold">( ........................................ )</p>
            <p className="text-[8pt]">Pembina / Pengurus Yayasan</p>
          </div>
          <div>
            <p>Menyetujui,</p>
            <p className="text-[8.5pt]">Ketua Komite Sekolah</p>
            <div className="h-14" />
            <p className="font-bold underline">{state.school.ketuaKomite}</p>
            <p className="text-[8pt]">Perwakilan Orang Tua / Masyarakat</p>
          </div>
          <div>
            <p>Menetapkan,</p>
            <p className="text-[8.5pt]">Kepala Sekolah / PJ BOSP</p>
            <div className="h-14" />
            <p className="font-bold underline">{state.school.kepalaSekolah}</p>
            <p className="text-[8pt]">{state.school.nipKepalaSekolah}</p>
          </div>
          <div>
            <p>Bekasi, {formatTanggalIndonesia(state.meeting.hariTanggalRapat)}</p>
            <p className="text-[8.5pt]">Bendahara BOSP Sekolah</p>
            <div className="h-14" />
            <p className="font-bold underline">{state.school.bendaharaBosp}</p>
            <p className="text-[8pt]">Pengelola Keuangan BOSP</p>
          </div>
        </div>
      </article>
    );
  };

  const handleCopyArkasRow = async (key: string, textToCopy: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(textToCopy);
        setCopiedRowKey(key);
        window.setTimeout(() => {
          setCopiedRowKey((curr) => (curr === key ? null : curr));
        }, 1600);
      }
    } catch {
      // Ignore clipboard denial in restricted iframe
    }
  };

  const renderKertasKerjaArkasPrintSheet = () => (
    <article
      className="a4-sheet-landscape"
      aria-label="Dokumen 6 Kertas Kerja Bulanan ARKAS 4.3.0"
    >
      {renderKopSurat()}

      <div className="text-center mb-4">
        <h2 className="text-[12pt] font-bold uppercase tracking-wide">
          KERTAS KERJA BULANAN RKAS BOSP REGULER TA {state.school.tahunAnggaran} — PANDUAN PENGISIAN ARKAS 4.3.0
        </h2>
        <p className="text-[9.5pt] text-slate-700 mt-0.5">
          Pemetaan Penyaluran Bulanan (Januari–Desember) Sesuai Batas Pencairan Tahap 1 (Maks 50%) &amp; Tahap 2 Permendikdasmen Nomor 8 Tahun 2026
        </p>
      </div>

      {/* Metadata Status Strip */}
      <table className="border border-slate-900 text-[9pt] mb-4">
        <tbody>
          <tr>
            <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-44 bg-slate-50">
              Satuan Pendidikan
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5">
              {state.school.namaSekolah} (NPSN {state.school.npsn})
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-48 bg-slate-50">
              Pagu &amp; Sudah Dianggarkan
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5 font-bold w-64">
              {formatRupiah(arkas.totalPagu)} / {formatRupiah(arkas.totalSudahDianggarkan)}
            </td>
          </tr>
          <tr>
            <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
              Penyaluran Tahap 1 (Jan–Jun)
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5">
              {formatRupiah(arkas.tahap1Total)} (Batas Maks 50%: {formatRupiah(arkas.tahap1Cap)} · {arkas.isTahap1Compliant ? 'Patuh' : 'Melebihi 50%'})
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5 font-bold bg-slate-50">
              Tahap 2 (Jul–Des) &amp; Belum Dianggarkan
            </td>
            <td className="border border-slate-900 px-2.5 py-1.5">
              {formatRupiah(arkas.tahap2Total)} / {formatRupiah(arkas.totalBelumDianggarkan)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Section A: Monthly Cashflow Summary */}
      <p className="font-bold text-[9.5pt] mb-1.5">
        A. Rekapitulasi Rencana Penyaluran &amp; Serapan Dana per Bulan (Januari–Desember 2027)
      </p>
      <table className="border border-slate-900 text-[8.5pt] mb-4">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-2 py-1 text-left">Bulan</th>
            <th className="border border-slate-900 px-2 py-1 text-center w-24">Tahap</th>
            <th className="border border-slate-900 px-2 py-1 text-center w-20">Entri Item</th>
            <th className="border border-slate-900 px-2 py-1 text-right w-36">Belanja Bulan Ini</th>
            <th className="border border-slate-900 px-2 py-1 text-right w-40">Akumulasi s.d. Bulan</th>
            <th className="border border-slate-900 px-2 py-1 text-right w-24">Porsi Pagu</th>
          </tr>
        </thead>
        <tbody>
          {ARKAS_MONTHS.map((m) => {
            const count = arkas.byMonth[m.index]?.length ?? 0;
            const totalM = arkas.monthTotals[m.index - 1];
            const cumM = arkas.cumulativeTotals[m.index - 1];
            const pct = arkas.totalDanaTersedia > 0 ? (totalM / arkas.totalDanaTersedia) * 100 : 0;
            return (
              <tr key={m.index} className="avoid-break">
                <td className="border border-slate-900 px-2 py-1 font-semibold">{m.name}</td>
                <td className="border border-slate-900 px-2 py-1 text-center">Tahap {m.tahap}</td>
                <td className="border border-slate-900 px-2 py-1 text-center">{count}</td>
                <td className="border border-slate-900 px-2 py-1 text-right">{formatRupiah(totalM)}</td>
                <td className="border border-slate-900 px-2 py-1 text-right">{formatRupiah(cumM)}</td>
                <td className="border border-slate-900 px-2 py-1 text-right">{pct.toFixed(1)}%</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-emerald-50 font-bold">
            <td colSpan={3} className="border border-slate-900 px-2 py-1.5 text-right">
              TOTAL PENYALURAN 12 BULAN (TAHAP 1: {formatRupiah(arkas.tahap1Total)} · TAHAP 2: {formatRupiah(arkas.tahap2Total)})
            </td>
            <td className="border border-slate-900 px-2 py-1.5 text-right">
              {formatRupiah(arkas.totalSudahDianggarkan)}
            </td>
            <td className="border border-slate-900 px-2 py-1.5 text-right">
              {formatRupiah(arkas.cumulativeTotals[11] ?? 0)}
            </td>
            <td className="border border-slate-900 px-2 py-1.5 text-right">100.0%</td>
          </tr>
        </tfoot>
      </table>

      {/* Section B: Detailed ARKAS 4.3.0 Monthly Entries */}
      <p className="font-bold text-[9.5pt] mb-1.5">
        B. Rincian Kertas Kerja Bulanan ARKAS 4.3.0 (Januari–Desember 2027)
      </p>
      <table className="border border-slate-900 text-[8pt] mb-5">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-900 px-1.5 py-1.5 text-center w-8">No</th>
            <th className="border border-slate-900 px-2 py-1.5 text-left w-36">Program Kegiatan</th>
            <th className="border border-slate-900 px-2 py-1.5 text-left w-44">Kegiatan</th>
            <th className="border border-slate-900 px-2 py-1.5 text-left w-44">Rekening Belanja</th>
            <th className="border border-slate-900 px-2 py-1.5 text-left">Uraian</th>
            <th className="border border-slate-900 px-1.5 py-1.5 text-center w-10">Jml</th>
            <th className="border border-slate-900 px-1.5 py-1.5 text-left w-16">Satuan</th>
            <th className="border border-slate-900 px-2 py-1.5 text-right w-24">Harga Satuan</th>
            <th className="border border-slate-900 px-2 py-1.5 text-right w-24">Total</th>
          </tr>
        </thead>
        <tbody>
          {ARKAS_MONTHS.map((m) => {
            const mRows = arkas.byMonth[m.index] ?? [];
            if (mRows.length === 0) return null;
            return (
              <React.Fragment key={m.index}>
                <tr className={m.tahap === 1 ? 'bg-sky-50 font-bold text-[#0F3A60]' : 'bg-emerald-50 font-bold text-[#065F46]'}>
                  <td colSpan={9} className="border border-slate-900 px-2 py-1">
                    BULAN {m.name.toUpperCase()} 2027 · TAHAP {m.tahap} ({mRows.length} kegiatan · Subtotal {formatRupiah(arkas.monthTotals[m.index - 1])})
                  </td>
                </tr>
                {mRows.map((row, idx) => (
                  <tr key={`${m.index}-${row.itemId}`} className="avoid-break">
                    <td className="border border-slate-900 px-1.5 py-1 text-center">{idx + 1}</td>
                    <td className="border border-slate-900 px-2 py-1">{row.programKegiatan}</td>
                    <td className="border border-slate-900 px-2 py-1">{row.kegiatan}</td>
                    <td className="border border-slate-900 px-2 py-1">{row.rekeningBelanja}</td>
                    <td className="border border-slate-900 px-2 py-1">{row.uraian}</td>
                    <td className="border border-slate-900 px-1.5 py-1 text-center">{row.jumlah}</td>
                    <td className="border border-slate-900 px-1.5 py-1">{row.satuan}</td>
                    <td className="border border-slate-900 px-2 py-1 text-right">{formatRupiah(row.hargaSatuan)}</td>
                    <td className="border border-slate-900 px-2 py-1 text-right font-bold">{formatRupiah(row.total)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold">
                  <td colSpan={8} className="border border-slate-900 px-2 py-1 text-right">
                    Subtotal Bulan {m.name} 2027
                  </td>
                  <td className="border border-slate-900 px-2 py-1 text-right">
                    {formatRupiah(arkas.monthTotals[m.index - 1])}
                  </td>
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-emerald-50 font-bold text-[8.5pt]">
            <td colSpan={8} className="border border-slate-900 px-2 py-1.5 text-right">
              TOTAL KERTAS KERJA BULANAN ARKAS TA 2027 (JANUARI–DESEMBER)
            </td>
            <td className="border border-slate-900 px-2 py-1.5 text-right">
              {formatRupiah(arkas.totalSudahDianggarkan)}
            </td>
          </tr>
        </tfoot>
      </table>

      {/* 4-Party Approval Signatures */}
      <div className="avoid-break grid grid-cols-4 gap-4 text-center text-[9pt] mt-4">
        <div>
          <p>Mengetahui,</p>
          <p className="text-[8.5pt]">
            Pengurus Yayasan Waqaf Al Muhajirien Jakapermai (YWAM)
          </p>
          <div className="h-14" />
          <p className="font-bold">( ........................................ )</p>
          <p className="text-[8pt]">Pembina / Pengurus Yayasan</p>
        </div>
        <div>
          <p>Menyetujui,</p>
          <p className="text-[8.5pt]">Ketua Komite Sekolah</p>
          <div className="h-14" />
          <p className="font-bold underline">{state.school.ketuaKomite}</p>
          <p className="text-[8pt]">Perwakilan Orang Tua / Masyarakat</p>
        </div>
        <div>
          <p>Menetapkan,</p>
          <p className="text-[8.5pt]">Kepala Sekolah / PJ BOSP</p>
          <div className="h-14" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[8pt]">{state.school.nipKepalaSekolah}</p>
        </div>
        <div>
          <p>Bekasi, {formatTanggalIndonesia(state.meeting.hariTanggalRapat)}</p>
          <p className="text-[8.5pt]">Bendahara BOSP / Operator ARKAS</p>
          <div className="h-14" />
          <p className="font-bold underline">{state.school.bendaharaBosp}</p>
          <p className="text-[8pt]">Penginput Aplikasi ARKAS 4.3.0</p>
        </div>
      </div>
    </article>
  );

  const handleUpdateItemSchedule = (
    itemId: string,
    nextSchedule: ArkasScheduleConfig | undefined
  ) => {
    if (!onUpdateRkasItems || userRole === 'viewer') return;
    const nextItems = state.rkasItems.map((it) => {
      if (it.id !== itemId) return it;
      if (!nextSchedule || nextSchedule.mode === 'auto') {
        const rest = { ...it };
        delete rest.arkasSchedule;
        return rest;
      }
      return {
        ...it,
        arkasSchedule: nextSchedule,
        catatan: syncItemCatatanSchedule(it, nextSchedule),
      };
    });

    if (!nextSchedule || nextSchedule.mode === 'auto') {
      const autoWs = buildArkasMonthlyWorksheet({ ...state, rkasItems: nextItems });
      const autoSplitMap = getArkasStageSplitMap(autoWs);
      onUpdateRkasItems(
        nextItems.map((it) =>
          it.id === itemId
            ? {
                ...it,
                catatan: syncItemCatatanSchedule(
                  it,
                  undefined,
                  autoSplitMap.get(itemId)?.shortScheduleLabel
                ),
              }
            : it
        )
      );
      return;
    }

    onUpdateRkasItems(nextItems);
  };

  const handleResetAllSchedules = () => {
    if (!onUpdateRkasItems || userRole === 'viewer') return;
    const cleared = state.rkasItems.map((it) => {
      if (!it.arkasSchedule) return it;
      const rest = { ...it };
      delete rest.arkasSchedule;
      return rest;
    });
    const autoWs = buildArkasMonthlyWorksheet({ ...state, rkasItems: cleared });
    const autoSplitMap = getArkasStageSplitMap(autoWs);
    onUpdateRkasItems(
      cleared.map((it) => ({
        ...it,
        catatan: syncItemCatatanSchedule(
          it,
          undefined,
          autoSplitMap.get(it.id)?.shortScheduleLabel
        ),
      }))
    );
  };

  const renderKertasKerjaArkasScreen = () => {
    const query = arkasSearch.trim().toLowerCase();
    const rawRows =
      selectedArkasMonth === 'all'
        ? arkas.rows
        : arkas.byMonth[selectedArkasMonth] ?? [];
    const filteredRows = query
      ? rawRows.filter(
          (r) =>
            r.programKegiatan.toLowerCase().includes(query) ||
            r.kegiatan.toLowerCase().includes(query) ||
            r.rekeningBelanja.toLowerCase().includes(query) ||
            r.uraian.toLowerCase().includes(query) ||
            r.monthName.toLowerCase().includes(query)
        )
      : rawRows;

    const activeMonthMeta =
      selectedArkasMonth === 'all'
        ? null
        : ARKAS_MONTHS.find((m) => m.index === selectedArkasMonth) ?? null;
    const activeSubtotal =
      selectedArkasMonth === 'all'
        ? arkas.totalSudahDianggarkan
        : arkas.monthTotals[selectedArkasMonth - 1] ?? 0;
    const customScheduleCount = state.rkasItems.filter(
      (i) => i.arkasSchedule && i.arkasSchedule.mode !== 'auto'
    ).length;
    const tahap1Headroom = arkas.tahap1Cap - arkas.tahap1Total;

    return (
      <div className="space-y-4">
        {/* Sub-view switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-200/80 p-1">
              <button
                type="button"
                onClick={() => setArkasViewMode('simulator')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  arkasViewMode === 'simulator'
                    ? 'bg-white text-[#0F3A60] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Simulasi Input ARKAS 4.3.0 (Per Bulan)
              </button>
              <button
                type="button"
                onClick={() => setArkasViewMode('print')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  arkasViewMode === 'print'
                    ? 'bg-white text-[#0F3A60] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Pratinjau Cetak A4 Landscape (Matriks 12 Bulan)
              </button>
            </div>

            {onUpdateRkasItems && (
              <button
                type="button"
                aria-expanded={showArkasScheduleSettings}
                onClick={() => setShowArkasScheduleSettings((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  showArkasScheduleSettings
                    ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Pengaturan Jadwal &amp; Tahap</span>
                {customScheduleCount > 0 && (
                  <span className="rounded-full bg-[#1D4ED8] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {customScheduleCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              aria-expanded={showJuknisAuditDrawer}
              onClick={() => setShowJuknisAuditDrawer((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                !juknisReport.overallCompliant
                  ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                  : juknisReport.warnCount > 0
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : showJuknisAuditDrawer
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                      : 'border-emerald-300 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                Uji Kepatuhan Juknis 8/2026:{' '}
                {juknisReport.overallCompliant
                  ? `${juknisReport.passCount}/${juknisReport.totalChecks} Patuh`
                  : `${juknisReport.failCount} Tidak Patuh`}
              </span>
              {showJuknisAuditDrawer ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold border ${
                arkas.isTahap1Compliant
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              Tahap 1 (Jan–Jun): {formatRupiah(arkas.tahap1Total)} / Maks 50% ({formatRupiah(arkas.tahap1Cap)})
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold bg-sky-50 text-sky-900 border border-sky-200">
              Tahap 2 (Jul–Des): {formatRupiah(arkas.tahap2Total)}
            </span>
          </div>
        </div>

        {/* Collapsible Juknis 8/2026 Audit Drawer */}
        {showJuknisAuditDrawer && (
          <section
            aria-label="Hasil Uji Kepatuhan Juknis Permendikdasmen 8/2026"
            className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Hasil Uji Kepatuhan RKAS &amp; Kertas Kerja ARKAS 4.3.0 ({juknisReport.regulasi})
                </h3>
                <p className="text-[11px] text-slate-600">
                  {juknisReport.passCount} Patuh · {juknisReport.warnCount} Perlu Atensi · {juknisReport.failCount} Tidak Patuh
                </p>
              </div>
              <div className="flex items-center gap-2">
                {userRole === 'admin' &&
                  onUpdateRkasItems &&
                  needsBottlePressOrBookAuditFix(
                    state.rkasItems,
                    state.school.paguBospReguler
                  ) && (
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
                      className="rounded-md bg-[#065F46] px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                    >
                      Sesuaikan Audit (Pengepres 500rb &amp; Buku 125rb)
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => setShowJuknisAuditDrawer(false)}
                  className="self-start sm:self-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Tutup Uji Kepatuhan
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold min-w-[200px]">Aspek &amp; Pasal</th>
                    <th className="px-4 py-2 text-left font-semibold min-w-[165px]">Nilai Aktual</th>
                    <th className="px-4 py-2 text-left font-semibold min-w-[165px]">Ambang Batas</th>
                    <th className="px-4 py-2 text-center font-semibold w-28">Status</th>
                    <th className="px-4 py-2 text-left font-semibold min-w-[220px]">Catatan Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {juknisReport.checks.map((chk) => (
                    <tr key={chk.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2.5 align-top">
                        <p className="font-semibold text-slate-900">{chk.aspek}</p>
                        <p className="text-[11px] text-slate-500">{chk.pasal}</p>
                      </td>
                      <td className="px-4 py-2.5 align-top font-mono tabular-nums text-slate-800">
                        {chk.nilaiAktual}
                      </td>
                      <td className="px-4 py-2.5 align-top text-slate-700">
                        {chk.ambangBatas}
                      </td>
                      <td className="px-4 py-2.5 align-top text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold whitespace-nowrap ${
                            chk.status === 'pass'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : chk.status === 'warn'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-red-50 text-red-800 border-red-200'
                          }`}
                        >
                          {chk.status === 'pass' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : chk.status === 'warn' ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {chk.status === 'pass'
                            ? 'Patuh'
                            : chk.status === 'warn'
                              ? 'Perlu Atensi'
                              : 'Tidak Patuh'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 align-top text-slate-600 leading-relaxed">
                        {chk.catatan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tahap 1 Compliance Warning Banner if user forces >50% into Tahap 1 */}
        {!arkas.isTahap1Compliant && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900 flex flex-col md:flex-row md:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-red-950">
                  Total Tahap 1 Melebihi Batas Pencairan Maksimal 50% (Permendikdasmen No. 8 Tahun 2026)
                </p>
                <p>
                  Alokasi Tahap 1 (Januari–Juni) saat ini sebesar{' '}
                  <span className="font-bold">{formatRupiah(arkas.tahap1Total)}</span>, melebihi plafon 50% (
                  <span className="font-bold">{formatRupiah(arkas.tahap1Cap)}</span>) sebesar{' '}
                  <span className="font-bold">
                    {formatRupiah(arkas.tahap1Total - arkas.tahap1Cap)}
                  </span>
                  . Gunakan mode <span className="font-semibold">Bagi Tahap 1 &amp; 2</span> untuk memecah unit ke Juli–Desember atau pindahkan item lain ke Tahap 2 agar penyaluran tetap patuh.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!showArkasScheduleSettings && onUpdateRkasItems && (
                <button
                  type="button"
                  onClick={() => setShowArkasScheduleSettings(true)}
                  className="rounded-lg border border-red-300 bg-white px-2.5 py-1.5 font-semibold text-red-900 hover:bg-red-100 whitespace-nowrap"
                >
                  Sesuaikan Jadwal
                </button>
              )}
              {customScheduleCount > 0 && userRole === 'admin' && (
                <button
                  type="button"
                  onClick={handleResetAllSchedules}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1.5 font-semibold text-white hover:bg-red-800 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Otomatis
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Schedule & Stage Configuration Panel */}
        {showArkasScheduleSettings && (
          <section
            aria-label="Pengaturan Jadwal Bulan dan Tahap Penyaluran ARKAS"
            className="bg-white border border-blue-200 rounded-xl shadow-xs overflow-hidden"
          >
            <div className="bg-blue-50/70 border-b border-blue-200 px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F3A60]">
                  Pengaturan Jadwal Bulan &amp; Tahap Penyaluran Kertas Kerja ARKAS
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Pindahkan item (seperti Laptop Core i7 6 Unit atau Bea Materai) ke Tahap 1 (Jan–Jun), Tahap 2 (Jul–Des), atau bagi jumlah unit di antara Tahap 1 &amp; Tahap 2.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`rounded-md px-2.5 py-1 font-mono tabular-nums font-semibold border ${
                    tahap1Headroom >= 0
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {tahap1Headroom >= 0
                    ? `Sisa Ruang Plafon Tahap 1: ${formatRupiah(tahap1Headroom)}`
                    : `Kelebihan Tahap 1: ${formatRupiah(Math.abs(tahap1Headroom))}`}
                </span>
                {customScheduleCount > 0 && userRole === 'admin' && (
                  <button
                    type="button"
                    onClick={handleResetAllSchedules}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Otomatis
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowArkasScheduleSettings(false)}
                  className="rounded-lg bg-[#0F3A60] px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
                >
                  Tutup Pengaturan
                </button>
              </div>
            </div>

            {userRole === 'viewer' && (
              <div className="px-5 py-2 bg-sky-50 border-b border-sky-200 text-xs text-sky-900">
                Mode Viewer hanya dapat melihat pemetaan jadwal. Beralih ke peran Admin BOSP untuk mengubah penjadwalan Tahap 1 / Tahap 2.
              </div>
            )}

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-10 text-slate-700">
                  <tr>
                    <th className="px-3 py-2 text-center w-10">No</th>
                    <th className="px-3 py-2 text-left min-w-[230px]">Kegiatan &amp; Anggaran</th>
                    <th className="px-3 py-2 text-left min-w-[195px]">Mode Penyaluran</th>
                    <th className="px-3 py-2 text-left min-w-[270px]">Pengaturan Bulan &amp; Volume</th>
                    <th className="px-3 py-2 text-right w-40">Hasil Tahap 1 &amp; 2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {arkas.itemMatrix.map((entry, idx) => {
                    const { item } = entry;
                    const sched = item.arkasSchedule;
                    const mode: ArkasScheduleConfig['mode'] = sched?.mode ?? 'auto';
                    const t1Month = sched?.tahap1Month ?? 3;
                    const t2Month = sched?.tahap2Month ?? 7;
                    const t1Qty =
                      sched?.tahap1Qty ??
                      entry.monthlyQuantities.slice(0, 6).reduce((a, b) => a + b, 0);
                    const activeSummaryChips = ARKAS_MONTHS.filter(
                      (m) => entry.monthlyQuantities[m.index - 1] > 0
                    )
                      .map((m) => `${m.short} (${entry.monthlyQuantities[m.index - 1]})`)
                      .join(', ');
                    const readOnly = userRole === 'viewer';

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-2.5 text-center font-mono text-slate-500 align-top">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <p className="font-semibold text-slate-900 leading-snug">
                            {item.uraian}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                            {item.volume} {item.satuan} × {formatRupiah(item.hargaSatuan)} ={' '}
                            <span className="font-semibold text-slate-700">
                              {formatRupiah(entry.grandTotal)}
                            </span>
                          </p>
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          <select
                            aria-label={`Mode penyaluran ${item.uraian}`}
                            disabled={readOnly}
                            value={mode}
                            onChange={(e) => {
                              const nextMode = e.target.value as ArkasScheduleConfig['mode'];
                              if (nextMode === 'auto') {
                                handleUpdateItemSchedule(item.id, undefined);
                              } else if (nextMode === 'tahap1') {
                                handleUpdateItemSchedule(item.id, {
                                  mode: 'tahap1',
                                  tahap1Month: t1Month,
                                });
                              } else if (nextMode === 'tahap2') {
                                handleUpdateItemSchedule(item.id, {
                                  mode: 'tahap2',
                                  tahap2Month: t2Month,
                                });
                              } else {
                                const defaultSplitQty =
                                  t1Qty > 0 && t1Qty < item.volume
                                    ? t1Qty
                                    : Math.max(1, Math.floor(item.volume / 2));
                                handleUpdateItemSchedule(item.id, {
                                  mode: 'split',
                                  tahap1Month: t1Month,
                                  tahap2Month: t2Month,
                                  tahap1Qty: Math.min(item.volume, defaultSplitQty),
                                });
                              }
                            }}
                            className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 disabled:bg-slate-100"
                          >
                            <option value="auto">Otomatis (Seimbang)</option>
                            <option value="tahap1">Tahap 1 (Jan–Jun)</option>
                            <option value="tahap2">Tahap 2 (Jul–Des)</option>
                            {item.volume > 1 && (
                              <option value="split">Bagi Tahap 1 &amp; 2</option>
                            )}
                          </select>
                        </td>
                        <td className="px-3 py-2.5 align-top">
                          {mode === 'auto' && (
                            <p className="text-[11px] text-slate-600 py-1">
                              Otomatis: <span className="font-medium text-slate-800">{activeSummaryChips || '-'}</span>
                            </p>
                          )}

                          {mode === 'tahap1' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="text-[11px] text-slate-600">
                                Bulan T1:
                              </label>
                              <select
                                aria-label={`Bulan Tahap 1 ${item.uraian}`}
                                disabled={readOnly}
                                value={t1Month}
                                onChange={(e) =>
                                  handleUpdateItemSchedule(item.id, {
                                    mode: 'tahap1',
                                    tahap1Month: Number(e.target.value),
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                              >
                                {ARKAS_MONTHS.filter((m) => m.tahap === 1).map((m) => (
                                  <option key={m.index} value={m.index}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                              <span className="text-[11px] text-sky-800 font-medium">
                                ({item.volume} {item.satuan})
                              </span>
                            </div>
                          )}

                          {mode === 'tahap2' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="text-[11px] text-slate-600">
                                Bulan T2:
                              </label>
                              <select
                                aria-label={`Bulan Tahap 2 ${item.uraian}`}
                                disabled={readOnly}
                                value={t2Month}
                                onChange={(e) =>
                                  handleUpdateItemSchedule(item.id, {
                                    mode: 'tahap2',
                                    tahap2Month: Number(e.target.value),
                                  })
                                }
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
                              >
                                {ARKAS_MONTHS.filter((m) => m.tahap === 2).map((m) => (
                                  <option key={m.index} value={m.index}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                              <span className="text-[11px] text-emerald-800 font-medium">
                                ({item.volume} {item.satuan})
                              </span>
                            </div>
                          )}

                          {mode === 'split' && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <select
                                aria-label={`Bulan Tahap 1 split ${item.uraian}`}
                                disabled={readOnly}
                                value={t1Month}
                                onChange={(e) =>
                                  handleUpdateItemSchedule(item.id, {
                                    mode: 'split',
                                    tahap1Month: Number(e.target.value),
                                    tahap2Month: t2Month,
                                    tahap1Qty: t1Qty,
                                  })
                                }
                                className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
                              >
                                {ARKAS_MONTHS.filter((m) => m.tahap === 1).map((m) => (
                                  <option key={m.index} value={m.index}>
                                    T1: {m.short}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                aria-label={`Jumlah Tahap 1 ${item.uraian}`}
                                disabled={readOnly}
                                min={0}
                                max={item.volume}
                                value={t1Qty}
                                onChange={(e) => {
                                  const nextQty = Math.min(
                                    item.volume,
                                    Math.max(0, Math.round(Number(e.target.value) || 0))
                                  );
                                  handleUpdateItemSchedule(item.id, {
                                    mode: 'split',
                                    tahap1Month: t1Month,
                                    tahap2Month: t2Month,
                                    tahap1Qty: nextQty,
                                  });
                                }}
                                className="w-14 rounded border border-slate-300 px-1.5 py-1 text-center font-mono tabular-nums font-bold"
                              />
                              <span className="text-slate-400">|</span>
                              <select
                                aria-label={`Bulan Tahap 2 split ${item.uraian}`}
                                disabled={readOnly}
                                value={t2Month}
                                onChange={(e) =>
                                  handleUpdateItemSchedule(item.id, {
                                    mode: 'split',
                                    tahap1Month: t1Month,
                                    tahap2Month: Number(e.target.value),
                                    tahap1Qty: t1Qty,
                                  })
                                }
                                className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
                              >
                                {ARKAS_MONTHS.filter((m) => m.tahap === 2).map((m) => (
                                  <option key={m.index} value={m.index}>
                                    T2: {m.short}
                                  </option>
                                ))}
                              </select>
                              <span className="font-mono font-semibold text-emerald-800">
                                {item.volume - t1Qty} {item.satuan}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums align-top text-[11px]">
                          <div className="text-sky-900 font-semibold">
                            T1: {formatRupiah(entry.tahap1Total)}
                          </div>
                          <div className="text-emerald-800">
                            T2: {formatRupiah(entry.tahap2Total)}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {arkasViewMode === 'print' ? (
          renderKertasKerjaArkasPrintSheet()
        ) : (
          <div
            aria-label="Simulasi Kertas Kerja ARKAS 4.3.0"
            className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
          >
            {/* Top ARKAS 4.3.0 Header */}
            <div className="border-b border-slate-200 px-5 py-4 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Panduan Pengisian Aplikasi ARKAS 4.3.0 · {state.school.namaSekolah}
                </p>
                <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                  Menyusun Kertas Kerja
                </h2>
                <p className="text-xs font-medium text-slate-600">
                  BOSP REGULER {state.school.tahunAnggaran} · Status Penerima Perdana (Sisa Dana 2026: Nihil / Rp 0)
                </p>

                <div className="mt-3 inline-flex items-center gap-4 rounded-lg border border-slate-300 bg-white px-3.5 py-2">
                  <span className="text-xs font-medium text-slate-600">
                    Pagu Dana BOSP Reguler
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                    {formatRupiah(arkas.totalPagu)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={arkasSearch}
                    onChange={(e) => setArkasSearch(e.target.value)}
                    placeholder="Cari program, rekening, uraian..."
                    aria-label="Cari kegiatan pada Kertas Kerja ARKAS"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Klik tab bulan di bawah untuk menyalin entri satu per satu ke layar ARKAS 4.3.0.
                </p>
              </div>
            </div>

            {/* Periode Anggaran & Sudah/Belum Dianggarkan Strip */}
            <div className="px-5 pt-5 pb-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Periode Anggaran {state.school.tahunAnggaran}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeMonthMeta
                    ? `Menampilkan bulan ${activeMonthMeta.name} (Tahap ${activeMonthMeta.tahap}) · ${filteredRows.length} entri · Subtotal ${formatRupiah(activeSubtotal)}`
                    : `Menampilkan seluruh 12 bulan (Januari–Desember) · ${filteredRows.length} entri · Total ${formatRupiah(activeSubtotal)}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-300 bg-white px-3.5 py-2 min-w-[220px]">
                  <span className="text-xs font-medium text-slate-600">
                    Sudah Dianggarkan
                  </span>
                  <span className="font-mono tabular-nums text-sm font-bold text-[#1D4ED8]">
                    {formatRupiah(arkas.totalSudahDianggarkan)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-300 bg-white px-3.5 py-2 min-w-[220px]">
                  <span className="text-xs font-medium text-slate-600">
                    Belum Dianggarkan
                  </span>
                  <span
                    className={`font-mono tabular-nums text-sm font-bold ${
                      arkas.totalBelumDianggarkan === 0
                        ? 'text-emerald-700'
                        : arkas.totalBelumDianggarkan > 0
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {formatRupiah(arkas.totalBelumDianggarkan)}
                  </span>
                </div>
              </div>
            </div>

            {/* 12 Month Tabs matching ARKAS 4.3.0 */}
            <div
              role="tablist"
              aria-label="Pilih Bulan Kertas Kerja ARKAS"
              className="px-4 border-b border-slate-200 flex flex-wrap items-center gap-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedArkasMonth === 'all'}
                onClick={() => setSelectedArkasMonth('all')}
                className={`px-2 py-2 text-[11px] whitespace-nowrap border-b-2 transition-colors ${
                  selectedArkasMonth === 'all'
                    ? 'border-[#1D4ED8] text-[#1D4ED8] font-bold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 font-medium'
                }`}
              >
                Semua ({arkas.rows.length})
              </button>
              {ARKAS_MONTHS.map((m) => {
                const count = arkas.byMonth[m.index]?.length ?? 0;
                const active = selectedArkasMonth === m.index;
                return (
                  <button
                    key={m.index}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedArkasMonth(m.index)}
                    className={`px-2 py-2 text-[11px] whitespace-nowrap border-b-2 transition-colors flex items-center gap-1 ${
                      active
                        ? 'border-[#1D4ED8] text-[#1D4ED8] font-bold'
                        : 'border-transparent text-slate-600 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <span>{m.name}</span>
                    <span
                      className={`text-[10px] font-mono tabular-nums px-1 rounded ${
                        active
                          ? 'bg-blue-100 text-[#1D4ED8]'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* ARKAS 4.3.0 Table with Subtle Pastel Column Coding */}
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] leading-snug border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-slate-800">
                    <th className="px-2 py-2.5 text-center font-bold w-8">No</th>
                    {selectedArkasMonth === 'all' && (
                      <th className="px-2 py-2.5 text-left font-bold w-20">Bulan</th>
                    )}
                    <th className="px-2 py-2.5 text-left font-bold bg-[#EEF2FF]/70">
                      Program Kegiatan
                    </th>
                    <th className="px-2 py-2.5 text-left font-bold bg-[#E0F2FE]/70">
                      Kegiatan
                    </th>
                    <th className="px-2 py-2.5 text-left font-bold bg-[#ECFDF5]/70">
                      Rekening Belanja
                    </th>
                    <th className="px-2 py-2.5 text-left font-bold bg-[#F7FEE7]/80">
                      Uraian
                    </th>
                    <th className="px-1.5 py-2.5 text-center font-bold w-10">Jml</th>
                    <th className="px-2 py-2.5 text-left font-bold w-14">Satuan</th>
                    <th className="px-2 py-2.5 text-right font-bold whitespace-nowrap w-24">Harga Satuan</th>
                    <th className="px-2 py-2.5 text-right font-bold whitespace-nowrap w-24">Total</th>
                    <th className="px-2 py-2.5 text-center font-bold w-16">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={selectedArkasMonth === 'all' ? 11 : 10}
                        className="px-4 py-10 text-center text-slate-500"
                      >
                        Tidak ada entri kegiatan pada bulan atau filter pencarian ini.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, idx) => {
                      const rowKey = `${row.monthIndex}-${row.itemId}`;
                      const isCopied = copiedRowKey === rowKey;
                      const copyPayload = `${row.monthName} | ${row.programKegiatan} | ${row.kegiatan} | ${row.rekeningBelanja} | ${row.uraian} | ${row.jumlah} ${row.satuan} x ${row.hargaSatuan}`;
                      return (
                        <tr key={rowKey} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-2 py-2 text-center font-mono tabular-nums text-slate-600 align-top">
                            {idx + 1}
                          </td>
                          {selectedArkasMonth === 'all' && (
                            <td className="px-2 py-2 font-semibold text-slate-800 whitespace-nowrap align-top">
                              {row.monthName}
                              <span className="block text-[10px] font-normal text-slate-500">
                                Tahap {row.tahap}
                              </span>
                            </td>
                          )}
                          <td className="px-2 py-2 bg-[#EEF2FF]/45 text-slate-800 align-top">
                            {row.programKegiatan}
                          </td>
                          <td className="px-2 py-2 bg-[#E0F2FE]/45 text-slate-800 align-top">
                            {row.kegiatan}
                          </td>
                          <td className="px-2 py-2 bg-[#ECFDF5]/45 text-slate-800 align-top">
                            {row.rekeningBelanja}
                          </td>
                          <td className="px-2 py-2 bg-[#F7FEE7]/55 text-slate-900 font-medium align-top">
                            {row.uraian}
                            <span className="block text-[10px] font-normal text-slate-500 mt-0.5">
                              PBD: {row.indikatorPBD} · {row.snpCode}
                            </span>
                          </td>
                          <td className="px-1.5 py-2 text-center font-mono tabular-nums font-semibold text-slate-900 align-top">
                            {row.jumlah}
                          </td>
                          <td className="px-2 py-2 text-slate-700 align-top whitespace-nowrap">
                            {row.satuan}
                          </td>
                          <td className="px-2 py-2 text-right font-mono tabular-nums text-slate-800 align-top whitespace-nowrap">
                            {formatRupiah(row.hargaSatuan)}
                          </td>
                          <td className="px-2 py-2 text-right font-mono tabular-nums font-bold text-slate-900 align-top whitespace-nowrap">
                            {formatRupiah(row.total)}
                          </td>
                          <td className="px-2 py-2 text-center align-top">
                            <button
                              type="button"
                              onClick={() => handleCopyArkasRow(rowKey, copyPayload)}
                              aria-label={`Salin entri ${row.uraian} bulan ${row.monthName}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-700" />
                                  <span className="text-emerald-700">Disalin</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Salin</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                    <td
                      colSpan={selectedArkasMonth === 'all' ? 9 : 8}
                      className="px-2 py-2.5 text-right"
                    >
                      {activeMonthMeta
                        ? `Subtotal Bulan ${activeMonthMeta.name} 2027 (Akumulasi s.d. ${activeMonthMeta.name}: ${formatRupiah(
                            arkas.cumulativeTotals[activeMonthMeta.index - 1] ?? 0
                          )})`
                        : 'TOTAL KESELURUHAN PENYALURAN 12 BULAN (JANUARI–DESEMBER 2027)'}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums whitespace-nowrap text-[#065F46]">
                      {formatRupiah(
                        query
                          ? filteredRows.reduce((s, r) => s + r.total, 0)
                          : activeSubtotal
                      )}
                    </td>
                    <td className="px-2 py-2.5" />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* 12-Month Distribution Overview Strip */}
            <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4">
              <p className="text-xs font-bold text-slate-800 mb-2.5">
                Ringkasan Distribusi Serapan per Bulan (Klik untuk Lompat ke Bulan)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {ARKAS_MONTHS.map((m) => {
                  const totalM = arkas.monthTotals[m.index - 1] ?? 0;
                  const active = selectedArkasMonth === m.index;
                  return (
                    <button
                      key={m.index}
                      type="button"
                      onClick={() => setSelectedArkasMonth(m.index)}
                      className={`text-left rounded-lg border px-2.5 py-2 transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-blue-50/80'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-900">{m.name}</span>
                        <span
                          className={`text-[10px] font-semibold px-1 rounded ${
                            m.tahap === 1
                              ? 'bg-sky-100 text-sky-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          T{m.tahap}
                        </span>
                      </div>
                      <p className="font-mono tabular-nums text-xs font-bold text-slate-800 mt-1">
                        {formatRupiah(totalM)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const isLandscapeDocument =
    activeTab === 'rkas-2027' ||
    activeTab === 'kertas-kerja-arkas' ||
    activeTab === 'rkjm-2027-2030';
  const isStrategicDocument =
    activeTab === 'rkt-2027' || activeTab === 'rkjm-2027-2030';

  return (
    <div className="space-y-6">
      {/* Control Header (Hidden during print) */}
      <div className="no-print space-y-4 border-b border-slate-200 pb-5">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-medium text-[#065F46]">
              Tata Naskah Dinas Pendidikan · Format Kertas A4 Portrait &amp; Landscape Sinkron
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1 text-balance">
              Generator 8 Dokumen Rapat, RKAS, ARKAS, RKT 2027 &amp; RKJM 2027–2030
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Pratinjau langsung siap cetak PDF maupun unduh berkas Word (.docx) dan Excel RKAS/ARKAS/RKT/RKJM (.xlsx).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLandscapeDocument || isStrategicDocument ? (
              <>
                <button
                  type="button"
                  onClick={() => handlePrint(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  {isLandscapeDocument
                    ? 'Cetak / Simpan PDF (A4 Landscape)'
                    : 'Cetak / Simpan PDF (A4 Portrait)'}
                </button>
                <button
                  type="button"
                  disabled={exportingWord}
                  onClick={handleExportSingleWord}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#0F3A60]" />
                  Unduh Word (.docx)
                </button>
                <button
                  type="button"
                  onClick={() => exportRkasArkasXlsx(state)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F3A60] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  {isStrategicDocument
                    ? 'Unduh Excel RKAS, RKT & RKJM (.xlsx)'
                    : 'Unduh Excel Kertas Kerja ARKAS (.xlsx)'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={exportingWord}
                  onClick={handleExportSingleWord}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#0F3A60]" />
                  Unduh Word (.docx)
                </button>
                <button
                  type="button"
                  disabled={exportingWord}
                  onClick={handleExportBundleWord}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F3A60] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <FileArchive className="w-4 h-4" />
                  Bundel 4 Dokumen (.docx)
                </button>
                <button
                  type="button"
                  onClick={() => handlePrint(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  Cetak / Simpan PDF
                </button>
                <button
                  type="button"
                  onClick={() => handlePrint(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#065F46] bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-[#065F46] hover:bg-emerald-100 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  Cetak Bundel 4 Dokumen
                </button>
              </>
            )}
          </div>
        </div>

        {exportError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-800">
            {exportError}
          </div>
        )}

        {/* 8 Document Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Pilih Dokumen Resmi RKAS, RKT & RKJM"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/75 p-1"
          >
            {DOC_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                onClick={() => {
                  setPrintAllMode(false);
                  onChangeTab(t.id);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeStatus && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-medium text-slate-900">
                PJ: {activeStatus.pic}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  activeStatus.status === 'Sinkron & Siap Cetak'
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                {activeStatus.status}
              </span>
            </div>
          )}
        </div>
      </div>

      {(activeTab === 'rkas-2027' || activeTab === 'kertas-kerja-arkas') &&
        !hasEpsonScannerItem(state.rkasItems) &&
        onUpdateRkasItems &&
        userRole === 'admin' && (
          <div
            role="status"
            className="no-print rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Data RKAS tersimpan di browser masih versi lama (belum memuat Scanner Ijazah Epson DS-1730)
                </p>
                <p className="text-amber-900 mt-0.5">
                  Klik tombol di samping untuk langsung memuat 27 rincian resmi terbaru dengan pengadaan Mesin Scanner Ijazah Epson DS-1730 (Rp 9.300.000) dan penghapusan honor ekskul pada bulan tidak efektif belajar.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateRkasItems(createDefaultAppState().rkasItems)}
              className="shrink-0 rounded-lg bg-[#065F46] px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
            >
              Muat Pembaruan Epson DS-1730
            </button>
          </div>
        )}

      {/* Screen Preview */}
      <div className="no-print overflow-x-auto pb-8">
        {activeTab === 'undangan' && renderUndangan()}
        {activeTab === 'daftar-hadir' && renderDaftarHadir()}
        {activeTab === 'notulen' && renderNotulen()}
        {activeTab === 'berita-acara' && renderBeritaAcara()}
        {activeTab === 'rkas-2027' && renderRkas2027()}
        {activeTab === 'kertas-kerja-arkas' && renderKertasKerjaArkasScreen()}
        {activeTab === 'rkt-2027' && <Rkt2027Document state={state} />}
        {activeTab === 'rkjm-2027-2030' && <Rkjm20272030Document state={state} />}
      </div>

      {/* Print Container */}
      <div className="hidden print-only-container">
        {printAllMode ? (
          <>
            {renderUndangan()}
            <div className="print-page-break" />
            {renderDaftarHadir()}
            <div className="print-page-break" />
            {renderNotulen()}
            <div className="print-page-break" />
            {renderBeritaAcara()}
          </>
        ) : (
          <>
            {activeTab === 'undangan' && renderUndangan()}
            {activeTab === 'daftar-hadir' && renderDaftarHadir()}
            {activeTab === 'notulen' && renderNotulen()}
            {activeTab === 'berita-acara' && renderBeritaAcara()}
            {activeTab === 'rkas-2027' && renderRkas2027()}
            {activeTab === 'kertas-kerja-arkas' && renderKertasKerjaArkasPrintSheet()}
            {activeTab === 'rkt-2027' && <Rkt2027Document state={state} />}
            {activeTab === 'rkjm-2027-2030' && <Rkjm20272030Document state={state} />}
          </>
        )}
      </div>
    </div>
  );
};
