import React from 'react';
import { AppState } from '../types';
import {
  computeRkasSummary,
  formatRupiah,
  formatTanggalIndonesia,
} from '../utils/calculations';
import {
  computeRkjmProjection,
  computeRktMatrix,
  resolveStrategicPlan,
} from '../utils/strategicPlan';
import { SchoolCrest } from './SchoolCrest';

const KopSuratOfficial: React.FC<{ state: AppState }> = ({ state }) => (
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
        <p className="text-[9.5pt]">NPSN / Status: {state.school.npsn}</p>
        <p className="text-[9.5pt]">{state.school.alamatSekolah}</p>
        <p className="text-[9pt] text-slate-700">{state.school.teleponEmail}</p>
      </div>
    </div>
  </div>
);

export const Rkt2027Document: React.FC<{ state: AppState }> = ({ state }) => {
  const plan = resolveStrategicPlan(state);
  const rkt = computeRktMatrix(state);
  const summary = computeRkasSummary(state);

  return (
    <article className="a4-sheet" aria-label="Dokumen 7 Rencana Kerja Tahunan 2027">
      <KopSuratOfficial state={state} />

      <div className="text-center mb-4">
        <h2 className="text-[13pt] font-bold uppercase tracking-wide underline">
          RENCANA KERJA TAHUNAN (RKT) TAHUN ANGGARAN 2027
        </h2>
        <p className="text-[10.5pt] font-semibold mt-0.5">
          Kurikulum Operasional Satuan Pendidikan &ldquo;Generasi SIGAP&rdquo; · Sinkron Rapor Pendidikan &amp; RKAS BOSP TA 2027
        </p>
        <p className="text-[9.5pt] text-slate-700">
          Nomor SK Penetapan: {plan.nomorSkRkt} · Tanggal: {formatTanggalIndonesia(plan.tanggalPenetapanRkt)}
        </p>
      </div>

      {/* BAB I: Pendahuluan & Evaluasi PBD */}
      <section className="mb-4">
        <h3 className="text-[11pt] font-bold uppercase border-b border-slate-400 pb-0.5 mb-2">
          BAB I. PENDAHULUAN &amp; EVALUASI RAPOR PENDIDIKAN (PBD)
        </h3>
        <p className="text-[10pt] text-justify mb-2">
          Rencana Kerja Tahunan (RKT) Tahun Anggaran 2027 {state.school.namaSekolah} disusun berbasis data Rapor Pendidikan serta selaras dengan Dokumen Kurikulum Satuan Pendidikan (KSP) <strong>Generasi SIGAP</strong> (Spiritual, Inovatif, Global Mindset, Adaptif &amp; Kolaboratif, Peduli Lingkungan &amp; Berprestasi). Status satuan pendidikan sebagai <strong>Penerima BOSP Pertama Kali TA 2027 (Sisa Dana 2026: Nihil / Rp 0)</strong> memisahkan secara ketat pembiayaan BOSP Reguler (Permendikdasmen No. 8 Tahun 2026) dengan pembiayaan Yayasan (YWAM) dan Jammiyah/Komite.
        </p>
        <table className="border border-slate-800 text-[9pt] mb-2">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-2 py-1 text-left w-14">Kode</th>
              <th className="border border-slate-800 px-2 py-1 text-left w-36">Indikator Mutu</th>
              <th className="border border-slate-800 px-2 py-1 text-center w-16">Skor</th>
              <th className="border border-slate-800 px-2 py-1 text-center w-16">Label</th>
              <th className="border border-slate-800 px-2 py-1 text-left">Prioritas Tindak Lanjut RKT 2027</th>
            </tr>
          </thead>
          <tbody>
            {state.raporPendidikan.map((rp) => (
              <tr key={rp.id}>
                <td className="border border-slate-800 px-2 py-1 font-semibold">{rp.kode}</td>
                <td className="border border-slate-800 px-2 py-1 font-semibold">{rp.indikator}</td>
                <td className="border border-slate-800 px-2 py-1 text-center tabular-nums">{rp.skor2026}</td>
                <td className="border border-slate-800 px-2 py-1 text-center">{rp.capaianLabel}</td>
                <td className="border border-slate-800 px-2 py-1">{rp.prioritasPBD}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* BAB II: Visi, Misi, SIGAP & Tujuan Jangka Pendek */}
      <section className="mb-4">
        <h3 className="text-[11pt] font-bold uppercase border-b border-slate-400 pb-0.5 mb-2">
          BAB II. VISI, MISI &amp; TUJUAN JANGKA PENDEK (TAHUN 2027)
        </h3>
        <div className="border border-slate-800 bg-slate-50 px-3 py-2 mb-2 text-[10pt]">
          <p className="font-bold">Visi Satuan Pendidikan:</p>
          <p className="italic">&ldquo;{plan.visiSekolah}&rdquo;</p>
          <p className="text-[9pt] mt-1">
            <strong>Slogan:</strong> {plan.sloganSekolah} · <strong>Tagline:</strong> {plan.taglineSekolah}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-[9.5pt]">
          <div>
            <p className="font-bold mb-1">Misi Sekolah (7 Pilar Operasional):</p>
            <ol className="list-decimal pl-4 space-y-0.5">
              {plan.misiSekolah.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ol>
          </div>
          <div>
            <p className="font-bold mb-1">Tujuan Jangka Pendek (1 Tahun / RKT 2027):</p>
            <ol className="list-decimal pl-4 space-y-0.5">
              {plan.tujuanJangkaPendek.map((t, idx) => (
                <li key={idx}>{t}</li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* BAB III: Matriks Program RKT 2027 per 8 SNP */}
      <section className="mb-4">
        <h3 className="text-[11pt] font-bold uppercase border-b border-slate-400 pb-0.5 mb-2">
          BAB III. MATRIKS PROGRAM KERJA &amp; ANGGARAN RKT TA 2027 (8 SNP)
        </h3>
        <table className="border border-slate-800 text-[8.5pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-1.5 py-1 text-left w-28">Standar (8 SNP)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Target Kinerja RKT 2027 &amp; Program Kunci</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left w-24">Sumber Dana</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right w-24">BOSP 2027 (Rp)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right w-24">Non-BOSP (Rp)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right w-24">Total (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {rkt.rows.map((row) => (
              <tr key={row.snpCode}>
                <td className="border border-slate-800 px-1.5 py-1">
                  <span className="font-bold block">{row.snpCode}</span>
                  <span>{row.snpName}</span>
                </td>
                <td className="border border-slate-800 px-1.5 py-1">
                  <span className="font-semibold block">{row.roadmap.target2027}</span>
                  {row.bospUraianSummary.length > 0 && (
                    <span className="text-[8pt] text-slate-700 block mt-0.5">
                      BOSP ({row.bospCount} keg): {row.bospUraianSummary.slice(0, 3).join('; ')}
                      {row.bospUraianSummary.length > 3 ? '; dll.' : ''}
                    </span>
                  )}
                  {row.nonBospPrograms.length > 0 && (
                    <span className="text-[8pt] text-slate-700 block mt-0.5">
                      Non-BOSP: {row.nonBospPrograms.map((p) => p.namaProgram).join('; ')}
                    </span>
                  )}
                </td>
                <td className="border border-slate-800 px-1.5 py-1">
                  {row.bosp2027 > 0 && <span className="block">BOSP Reguler</span>}
                  {row.nonBospSources.map((src) => (
                    <span key={src} className="block text-[8pt]">
                      {src}
                    </span>
                  ))}
                </td>
                <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                  {formatRupiah(row.bosp2027)}
                </td>
                <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                  {formatRupiah(row.nonBosp2027)}
                </td>
                <td className="border border-slate-800 px-1.5 py-1 text-right font-bold tabular-nums">
                  {formatRupiah(row.total2027)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <td colSpan={3} className="border border-slate-800 px-1.5 py-1.5 text-right">
                TOTAL ANGGARAN TERPADU RKT TA 2027 ({rkt.totalBospActivities} Belanja BOSP + {rkt.totalNonBospPrograms} Program Yayasan/Jammiyah)
              </td>
              <td className="border border-slate-800 px-1.5 py-1.5 text-right tabular-nums">
                {formatRupiah(rkt.totalBosp2027)}
              </td>
              <td className="border border-slate-800 px-1.5 py-1.5 text-right tabular-nums">
                {formatRupiah(rkt.totalNonBosp2027)}
              </td>
              <td className="border border-slate-800 px-1.5 py-1.5 text-right tabular-nums">
                {formatRupiah(rkt.grandTotal2027)}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

      {/* BAB IV: Ringkasan Sumber Pembiayaan & Lembar Pengesahan */}
      <section className="mb-4 text-[9.5pt] avoid-break">
        <h3 className="text-[11pt] font-bold uppercase border-b border-slate-400 pb-0.5 mb-2">
          BAB IV. RINGKASAN PEMBIAYAAN &amp; PEMISAHAN DANA (PERMENDIKDASMEN 8/2026)
        </h3>
        <ul className="list-disc pl-5 space-y-0.5">
          <li>
            <strong>BOSP Reguler TA 2027:</strong> {formatRupiah(summary.totalBelanjaRkas)} ({state.school.jumlahSiswaCutoff} siswa × {formatRupiah(state.school.tarifSatuanSiswa)}, Sisa Dana 2026: Nihil). Penyaluran Tahap 1 ({formatRupiah(rkt.totalBospTahap1)}) dan Tahap 2 ({formatRupiah(rkt.totalBospTahap2)}).
          </li>
          <li>
            <strong>Proporsi Honorarium Non-ASN BOSP:</strong> {summary.honorariumPercent.toFixed(2)}% ({formatRupiah(summary.honorariumTotal)}), memenuhi batas maksimal 40% untuk sekolah swasta sesuai Permendikdasmen No. 8 Tahun 2026.
          </li>
          <li>
            <strong>Dana Yayasan (YWAM), Jammiyah &amp; Mandiri:</strong> {formatRupiah(rkt.totalNonBosp2027)} dialokasikan terpisah untuk Kurikulum Cambridge Bilingual, Ekosistem iPad 1:1, Tunjangan Kesejahteraan GTY/PTY, Kompetisi Internasional/MUN, dan Rehabilitasi Skala Sedang-Berat (Pasal 66).
          </li>
        </ul>
      </section>

      <div className="grid grid-cols-3 gap-4 text-[9.5pt] text-center mt-6 avoid-break">
        <div>
          <p>Menyetujui,</p>
          <p className="font-bold">Ketua Komite / Jammiyah</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.ketuaKomite}</p>
          <p className="text-[8.5pt]">Komite SMP Islam Al Azhar 6</p>
        </div>
        <div>
          <p>Mengetahui / Menyetujui,</p>
          <p className="font-bold">Pengurus Yayasan (YWAM)</p>
          <div className="h-16" />
          <p className="font-bold underline">{plan.namaKetuaYayasan}</p>
          <p className="text-[8.5pt]">Yayasan Waqaf Al Muhajirien</p>
        </div>
        <div>
          <p>Bekasi, {formatTanggalIndonesia(plan.tanggalPenetapanRkt)}</p>
          <p className="font-bold">Kepala Sekolah</p>
          <div className="h-16" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[8.5pt]">{state.school.nipKepalaSekolah}</p>
        </div>
      </div>
    </article>
  );
};

export const Rkjm20272030Document: React.FC<{ state: AppState }> = ({
  state,
}) => {
  const plan = resolveStrategicPlan(state);
  const rkjm = computeRkjmProjection(state);

  return (
    <article
      className="a4-sheet-landscape"
      aria-label="Dokumen 8 Rencana Kerja Jangka Menengah 2027-2030"
    >
      <KopSuratOfficial state={state} />

      <div className="text-center mb-3">
        <h2 className="text-[12.5pt] font-bold uppercase tracking-wide underline">
          RENCANA KERJA JANGKA MENENGAH (RKJM) PERIODE {plan.periodeRkjm}
        </h2>
        <p className="text-[9.5pt] font-semibold mt-0.5">
          Peta Jalan Strategis 4 Tahun Transformasi &ldquo;Generasi SIGAP&rdquo; · Sinkron KSP YPI Al Azhar, YWAM, Rapor Pendidikan &amp; BOSP
        </p>
        <p className="text-[9pt] text-slate-700">
          Nomor SK Penetapan: {plan.nomorSkRkjm} · Ditetapkan di Bekasi, {formatTanggalIndonesia(plan.tanggalPenetapanRkt)}
        </p>
      </div>

      {/* Section 1: Identitas & Profil Ringkas KSP */}
      <div className="grid grid-cols-12 gap-3 mb-3 text-[8.5pt]">
        <div className="col-span-5 border border-slate-800 p-2.5 bg-slate-50">
          <p className="font-bold uppercase text-[9pt] border-b border-slate-300 pb-0.5 mb-1.5">
            I. PROFIL KSP &amp; DAYA DUKUNG SUMBER DAYA
          </p>
          <p><strong>Kurikulum:</strong> {plan.profilKspRingkas.kurikulumIntegrasi}</p>
          <p>
            <strong>Rombel &amp; Siswa:</strong> {plan.profilKspRingkas.jumlahRombel} Rombel · {state.school.jumlahSiswaCutoff} Murid (Cut-Off TA 2027)
          </p>
          <p>
            <strong>SDM GTK:</strong> {plan.profilKspRingkas.jumlahGuruS1} Guru S1, {plan.profilKspRingkas.jumlahGuruS2} Guru S2 (100% linier), {plan.profilKspRingkas.jumlahTendik} Tendik/TU
          </p>
          <p>
            <strong>Sarpras &amp; Iklim:</strong> Tanah {plan.profilKspRingkas.luasTanahM2.toLocaleString('id-ID')} m², Bangunan {plan.profilKspRingkas.luasBangunanM2.toLocaleString('id-ID')} m², {plan.profilKspRingkas.rasioPerangkatDigital}, Skor Well-being {plan.profilKspRingkas.wellbeingScore}
          </p>
          <p className="mt-1"><strong>Rekam Mutu:</strong> {plan.profilKspRingkas.catatanPrestasi}</p>
        </div>

        <div className="col-span-7 border border-slate-800 p-2.5">
          <p className="font-bold uppercase text-[9pt] border-b border-slate-300 pb-0.5 mb-1.5">
            II. VISI &amp; TUJUAN JANGKA PANJANG 4 TAHUN ({plan.periodeRkjm})
          </p>
          <p className="mb-1">
            <strong>Visi SMPIA 6 Bekasi:</strong> &ldquo;{plan.visiSekolah}&rdquo;
          </p>
          <p className="text-[8pt] text-slate-700 mb-1.5">
            <strong>Visi YPI Al Azhar:</strong> &ldquo;{plan.visiYpi}&rdquo;
          </p>
          <ol className="list-decimal pl-4 space-y-0.5 text-[8.5pt]">
            {plan.tujuanJangkaPanjang.map((t, idx) => (
              <li key={idx}>{t}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Section 2: Analisis SWOT & Kemitraan */}
      <div className="mb-3">
        <p className="text-[9.5pt] font-bold uppercase mb-1">
          III. ANALISIS SWOT &amp; KEMITRAAN STRATEGIS
        </p>
        <table className="border border-slate-800 text-[8pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-2 py-1 text-left w-1/4">Kekuatan (Strengths)</th>
              <th className="border border-slate-800 px-2 py-1 text-left w-1/4">Kelemahan (Weaknesses)</th>
              <th className="border border-slate-800 px-2 py-1 text-left w-1/4">Peluang (Opportunities)</th>
              <th className="border border-slate-800 px-2 py-1 text-left w-1/4">Ancaman &amp; Mitigasi (Threats)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-800 px-2 py-1">
                <ul className="list-disc pl-3.5 space-y-0.5">
                  {plan.swot.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </td>
              <td className="border border-slate-800 px-2 py-1">
                <ul className="list-disc pl-3.5 space-y-0.5">
                  {plan.swot.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </td>
              <td className="border border-slate-800 px-2 py-1">
                <ul className="list-disc pl-3.5 space-y-0.5">
                  {plan.swot.opportunities.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </td>
              <td className="border border-slate-800 px-2 py-1">
                <ul className="list-disc pl-3.5 space-y-0.5">
                  {plan.swot.threats.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section 3: Peta Jalan 8 SNP 2027-2030 */}
      <div className="mb-3">
        <p className="text-[9.5pt] font-bold uppercase mb-1">
          IV. PETA JALAN STRATEGIS CAPAIAN 8 STANDAR NASIONAL PENDIDIKAN (2027–2030)
        </p>
        <table className="border border-slate-800 text-[7.8pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-1.5 py-1 text-left w-28">SNP</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Baseline 2026</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Target Tahun 1 (2027)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Target Tahun 2 (2028)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Target Tahun 3 (2029)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-left">Target Tahun 4 (2030)</th>
            </tr>
          </thead>
          <tbody>
            {rkjm.rows.map((r) => (
              <tr key={r.snpCode}>
                <td className="border border-slate-800 px-1.5 py-1 font-bold">
                  {r.snpCode} · {r.snpName}
                </td>
                <td className="border border-slate-800 px-1.5 py-1">{r.roadmap.baseline2026}</td>
                <td className="border border-slate-800 px-1.5 py-1">{r.roadmap.target2027}</td>
                <td className="border border-slate-800 px-1.5 py-1">{r.roadmap.target2028}</td>
                <td className="border border-slate-800 px-1.5 py-1">{r.roadmap.target2029}</td>
                <td className="border border-slate-800 px-1.5 py-1">{r.roadmap.target2030}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Section 4: Proyeksi Pendanaan 4 Tahun (BOSP + Non-BOSP) */}
      <div className="mb-4 avoid-break">
        <p className="text-[9.5pt] font-bold uppercase mb-1">
          V. PROYEKSI PEMBIAYAAN TERPADU 4 TAHUN (BOSP REGULER + NON-BOSP YWAM/JAMMIYAH)
        </p>
        <table className="border border-slate-800 text-[8pt]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-800 px-1.5 py-1 text-left">Standar (8 SNP)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">BOSP 2027</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">Est. BOSP 2028</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">Est. BOSP 2029</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">Est. BOSP 2030</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">Non-BOSP (4 Thn)</th>
              <th className="border border-slate-800 px-1.5 py-1 text-right">Total 4 Tahun</th>
            </tr>
          </thead>
          <tbody>
            {rkjm.rows.map((r) => (
              <tr key={r.snpCode}>
                <td className="border border-slate-800 px-1.5 py-0.5 font-semibold">
                  {r.snpCode} · {r.snpName}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right tabular-nums">
                  {formatRupiah(r.bosp2027)}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right tabular-nums">
                  {formatRupiah(r.bosp2028)}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right tabular-nums">
                  {formatRupiah(r.bosp2029)}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right tabular-nums">
                  {formatRupiah(r.bosp2030)}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right tabular-nums">
                  {formatRupiah(r.totalNonBosp4Tahun)}
                </td>
                <td className="border border-slate-800 px-1.5 py-0.5 text-right font-bold tabular-nums">
                  {formatRupiah(r.total4Tahun)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-100 font-bold">
              <td className="border border-slate-800 px-1.5 py-1 text-right">
                TOTAL PROYEKSI RKJM {plan.periodeRkjm}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.bospByYear[0])}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.bospByYear[1])}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.bospByYear[2])}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.bospByYear[3])}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.totalNonBosp4Tahun)}
              </td>
              <td className="border border-slate-800 px-1.5 py-1 text-right tabular-nums">
                {formatRupiah(rkjm.grandTotal4Tahun)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Lembar Pengesahan 4 Pihak */}
      <div className="grid grid-cols-4 gap-3 text-[8.5pt] text-center mt-4 avoid-break">
        <div>
          <p>Menelaah / Rekomendasi,</p>
          <p className="font-bold">Ka.Sie KP2 Dirdikdasmen YPI</p>
          <div className="h-14" />
          <p className="font-bold underline">{plan.namaPenelaahYpi}</p>
          <p className="text-[7.5pt]">{plan.nipPenelaahYpi}</p>
        </div>
        <div>
          <p>Mengesahkan,</p>
          <p className="font-bold">Kepala Dirdikdasmen YPI Al Azhar</p>
          <div className="h-14" />
          <p className="font-bold underline">{plan.namaKepalaDirdikdasmenYpi}</p>
          <p className="text-[7.5pt]">{plan.nipKepalaDirdikdasmenYpi}</p>
        </div>
        <div>
          <p>Menyetujui,</p>
          <p className="font-bold">Pengurus YWAM &amp; Komite</p>
          <div className="h-14" />
          <p className="font-bold underline">{plan.namaKetuaYayasan}</p>
          <p className="text-[7.5pt]">Ketua Komite: {state.school.ketuaKomite}</p>
        </div>
        <div>
          <p>Bekasi, {formatTanggalIndonesia(plan.tanggalPenetapanRkt)}</p>
          <p className="font-bold">Kepala {state.school.namaSekolah}</p>
          <div className="h-14" />
          <p className="font-bold underline">{state.school.kepalaSekolah}</p>
          <p className="text-[7.5pt]">{state.school.nipKepalaSekolah}</p>
        </div>
      </div>
    </article>
  );
};
