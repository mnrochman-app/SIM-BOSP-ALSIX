import React, { useState } from 'react';
import {
  Bot,
  Download,
  FileArchive,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { AppState, DocumentTabId, NotulenAgenda } from '../types';
import {
  computeDocumentStatuses,
  computeRkasSummary,
  formatRupiah,
  formatTanggalIndonesia,
  getItemStageSplit,
} from '../utils/calculations';
import {
  exportBundleDocumentsWord,
  exportSingleDocumentWord,
} from '../utils/docxExport';
import { exportRkasArkasXlsx } from '../utils/xlsxExport';
import { SchoolCrest } from './SchoolCrest';

interface Module3DocumentsProps {
  state: AppState;
  activeTab: DocumentTabId;
  onChangeTab: (tab: DocumentTabId) => void;
  onUpdateAgendas: (agendas: NotulenAgenda[]) => void;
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
    label: 'Dokumen 5: Draf RKAS BOSP TA 2027',
    pj: 'Tim BOSP, Komite & YWAM',
  },
];

export const Module3Documents: React.FC<Module3DocumentsProps> = ({
  state,
  activeTab,
  onChangeTab,
  onUpdateAgendas,
  onOpenAiForNotulen,
}) => {
  const [printAllMode, setPrintAllMode] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [editingAgendaId, setEditingAgendaId] = useState<string | null>(null);

  const summary = computeRkasSummary(state);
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

    let itemNumber = 1;
    let totalTahap1 = 0;
    let totalTahap2 = 0;
    for (const item of state.rkasItems) {
      const { tahap1, tahap2 } = getItemStageSplit(item);
      totalTahap1 += tahap1;
      totalTahap2 += tahap2;
    }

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
              <th className="border border-slate-900 px-2 py-1.5 text-right w-24">
                Tahap 1 (50%)
              </th>
              <th className="border border-slate-900 px-2 py-1.5 text-right w-24">
                Tahap 2 (50%)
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
                const sp = getItemStageSplit(it);
                compTotal += sp.total;
                compT1 += sp.tahap1;
                compT2 += sp.tahap2;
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
                    const { total, tahap1, tahap2 } = getItemStageSplit(item);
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
                          {formatRupiah(tahap1)}
                        </td>
                        <td className="border border-slate-900 px-2 py-1 text-right">
                          {formatRupiah(tahap2)}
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
              Generator 5 Dokumen Rapat &amp; Draf RKAS BOSP 2027
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Pratinjau langsung siap cetak PDF maupun unduh berkas Word (.docx) dan Excel Kertas Kerja ARKAS (.xlsx).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'rkas-2027' ? (
              <>
                <button
                  type="button"
                  onClick={() => handlePrint(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#065F46] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" />
                  Cetak / Simpan PDF (A4 Landscape)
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
                  Unduh Excel Kertas Kerja ARKAS (.xlsx)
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

        {/* 5 Document Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Pilih Dokumen Resmi RKAS"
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

      {/* Screen Preview */}
      <div className="no-print overflow-x-auto pb-8">
        {activeTab === 'undangan' && renderUndangan()}
        {activeTab === 'daftar-hadir' && renderDaftarHadir()}
        {activeTab === 'notulen' && renderNotulen()}
        {activeTab === 'berita-acara' && renderBeritaAcara()}
        {activeTab === 'rkas-2027' && renderRkas2027()}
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
          </>
        )}
      </div>
    </div>
  );
};
