import React, { useState } from 'react';
import {
  BookOpenCheck,
  Compass,
  Landmark,
  Layers,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SNP_STANDARDS } from '../constants/bosp';
import { createDefaultStrategicPlan } from '../data/defaultData';
import {
  AppState,
  NonBospProgramItem,
  RkjmSnpRoadmapItem,
  StrategicPlanProfile,
  UserRole,
} from '../types';
import { formatRupiah } from '../utils/calculations';
import {
  computeRkjmProjection,
  computeRktMatrix,
  resolveStrategicPlan,
} from '../utils/strategicPlan';

interface StrategicPlanEditorProps {
  state: AppState;
  userRole?: UserRole;
  onUpdateStrategicPlan: (next: StrategicPlanProfile) => void;
  onNotify?: (message: string) => void;
}

const NON_BOSP_SOURCES: NonBospProgramItem['sumberDana'][] = [
  'YWAM (Yayasan)',
  'Jammiyah / Komite',
  'Partisipasi Orang Tua / Mandiri',
];

function splitLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export const StrategicPlanEditor: React.FC<StrategicPlanEditorProps> = ({
  state,
  userRole = 'admin',
  onUpdateStrategicPlan,
  onNotify,
}) => {
  const isViewer = userRole === 'viewer';
  const plan = resolveStrategicPlan(state);
  const rktMatrix = computeRktMatrix(state);
  const rkjmProjection = computeRkjmProjection(state);

  const [newNbProgram, setNewNbProgram] = useState('');
  const [newNbSnp, setNewNbSnp] = useState('SNP-1');
  const [newNbSource, setNewNbSource] =
    useState<NonBospProgramItem['sumberDana']>('YWAM (Yayasan)');
  const [newNbSasaran, setNewNbSasaran] = useState('');
  const [newNb2027, setNewNb2027] = useState<number>(25000000);
  const [newNb2028, setNewNb2028] = useState<number>(27500000);
  const [newNb2029, setNewNb2029] = useState<number>(30000000);
  const [newNb2030, setNewNb2030] = useState<number>(32500000);
  const [newNbAlasan, setNewNbAlasan] = useState('');
  const [nbError, setNbError] = useState<string | null>(null);

  const patchPlan = (patch: Partial<StrategicPlanProfile>) => {
    if (isViewer) return;
    onUpdateStrategicPlan({
      ...plan,
      ...patch,
    });
  };

  const handleUpdateRoadmap = (
    snpCode: string,
    patch: Partial<RkjmSnpRoadmapItem>
  ) => {
    if (isViewer) return;
    onUpdateStrategicPlan({
      ...plan,
      roadmapSnp: plan.roadmapSnp.map((item) =>
        item.snpCode === snpCode ? { ...item, ...patch } : item
      ),
    });
  };

  const handleUpdateNonBosp = (
    id: string,
    patch: Partial<NonBospProgramItem>
  ) => {
    if (isViewer) return;
    onUpdateStrategicPlan({
      ...plan,
      nonBospPrograms: plan.nonBospPrograms.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const handleDeleteNonBosp = (id: string) => {
    if (isViewer) return;
    onUpdateStrategicPlan({
      ...plan,
      nonBospPrograms: plan.nonBospPrograms.filter((item) => item.id !== id),
    });
  };

  const handleAddNonBosp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;
    if (!newNbProgram.trim() || !newNbSasaran.trim()) {
      setNbError('Nama program dan sasaran wajib diisi.');
      return;
    }
    setNbError(null);
    const created: NonBospProgramItem = {
      id: `nb-${Date.now()}`,
      namaProgram: newNbProgram.trim(),
      snpCode: newNbSnp,
      sumberDana: newNbSource,
      sasaran: newNbSasaran.trim(),
      anggaran2027: Math.max(0, Math.round(newNb2027 || 0)),
      anggaran2028: Math.max(0, Math.round(newNb2028 || 0)),
      anggaran2029: Math.max(0, Math.round(newNb2029 || 0)),
      anggaran2030: Math.max(0, Math.round(newNb2030 || 0)),
      alasanNonBosp:
        newNbAlasan.trim() ||
        'Program unggulan/pengembangan yayasan di luar cakupan dana BOSP Reguler.',
    };
    onUpdateStrategicPlan({
      ...plan,
      nonBospPrograms: [...plan.nonBospPrograms, created],
    });
    setNewNbProgram('');
    setNewNbSasaran('');
    setNewNbAlasan('');
  };

  const handleReloadKspSigap = () => {
    if (isViewer) return;
    onUpdateStrategicPlan(createDefaultStrategicPlan());
    onNotify?.(
      'Profil strategis KSP Kurikulum Generasi SIGAP (Visi, Misi, SWOT, 8 SNP 2027–2030 & Program Non-BOSP YWAM) berhasil dimuat ulang.'
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI & Action Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46]">
            <Compass className="w-4 h-4" />
            <span>
              Integrasi Kurikulum Generasi SIGAP (TA 2026/2027) · RKT 2027 &amp; RKJM 2027–2030
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Visi, Misi, SWOT, Peta Jalan 8 SNP &amp; Pembiayaan Terpadu (BOSP + YWAM/Jammiyah)
          </h2>
          <p className="text-xs text-slate-600">
            Total belanja BOSP 2027 ({formatRupiah(rktMatrix.totalBosp2027)}) tersinkron otomatis dari Kalkulator RKAS. Anggaran Non-BOSP dipisahkan secara tegas sesuai Permendikdasmen No. 8 Tahun 2026.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs">
            <span className="text-emerald-800 block">Total RKT 2027 (Terpadu)</span>
            <span className="font-mono font-bold text-emerald-950 text-sm">
              {formatRupiah(rktMatrix.grandTotal2027)}
            </span>
          </div>
          <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs">
            <span className="text-sky-900 block">Proyeksi RKJM 4 Tahun</span>
            <span className="font-mono font-bold text-sky-950 text-sm">
              {formatRupiah(rkjmProjection.grandTotal4Tahun)}
            </span>
          </div>
          <button
            type="button"
            disabled={isViewer}
            onClick={handleReloadKspSigap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#065F46]" />
            Muat Ulang Profil KSP Generasi SIGAP
          </button>
        </div>
      </div>

      {/* 1. Metadata SK & Pejabat Pengesahan */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <ShieldCheck className="w-5 h-5 text-[#0F3A60]" />
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              1. Metadata SK Penetapan &amp; Pejabat Penelaah/Pengesahan (YPI, YWAM &amp; Dinas)
            </h3>
            <p className="text-xs text-slate-500">
              Data Kepala Sekolah &amp; Ketua Komite otomatis mengikuti Profil Sekolah di Modul 6.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="sp-sk-rkt" className="block text-xs font-medium text-slate-700 mb-1">
              Nomor SK RKT 2027
            </label>
            <input
              id="sp-sk-rkt"
              type="text"
              disabled={isViewer}
              value={plan.nomorSkRkt}
              onChange={(e) => patchPlan({ nomorSkRkt: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-sk-rkjm" className="block text-xs font-medium text-slate-700 mb-1">
              Nomor SK RKJM 2027–2030
            </label>
            <input
              id="sp-sk-rkjm"
              type="text"
              disabled={isViewer}
              value={plan.nomorSkRkjm}
              onChange={(e) => patchPlan({ nomorSkRkjm: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-tgl-rkt" className="block text-xs font-medium text-slate-700 mb-1">
              Tanggal Penetapan
            </label>
            <input
              id="sp-tgl-rkt"
              type="date"
              disabled={isViewer}
              value={plan.tanggalPenetapanRkt}
              onChange={(e) => patchPlan({ tanggalPenetapanRkt: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-periode-rkjm" className="block text-xs font-medium text-slate-700 mb-1">
              Periode RKJM
            </label>
            <input
              id="sp-periode-rkjm"
              type="text"
              disabled={isViewer}
              value={plan.periodeRkjm}
              onChange={(e) => patchPlan({ periodeRkjm: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-penelaah-ypi" className="block text-xs font-medium text-slate-700 mb-1">
              Penelaah YPI Al Azhar (Ka.Sie KP2)
            </label>
            <input
              id="sp-penelaah-ypi"
              type="text"
              disabled={isViewer}
              value={plan.namaPenelaahYpi}
              onChange={(e) => patchPlan({ namaPenelaahYpi: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-nip-penelaah" className="block text-xs font-medium text-slate-700 mb-1">
              NIP Penelaah YPI
            </label>
            <input
              id="sp-nip-penelaah"
              type="text"
              disabled={isViewer}
              value={plan.nipPenelaahYpi}
              onChange={(e) => patchPlan({ nipPenelaahYpi: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-dirdikdasmen" className="block text-xs font-medium text-slate-700 mb-1">
              Kepala Dirdikdasmen YPI Al Azhar
            </label>
            <input
              id="sp-dirdikdasmen"
              type="text"
              disabled={isViewer}
              value={plan.namaKepalaDirdikdasmenYpi}
              onChange={(e) =>
                patchPlan({ namaKepalaDirdikdasmenYpi: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-nip-dirdik" className="block text-xs font-medium text-slate-700 mb-1">
              NIP Dirdikdasmen YPI
            </label>
            <input
              id="sp-nip-dirdik"
              type="text"
              disabled={isViewer}
              value={plan.nipKepalaDirdikdasmenYpi}
              onChange={(e) =>
                patchPlan({ nipKepalaDirdikdasmenYpi: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="sp-ketua-yayasan" className="block text-xs font-medium text-slate-700 mb-1">
              Perwakilan / Pengurus YWAM (Yayasan Penyelenggara)
            </label>
            <input
              id="sp-ketua-yayasan"
              type="text"
              disabled={isViewer}
              value={plan.namaKetuaYayasan}
              onChange={(e) => patchPlan({ namaKetuaYayasan: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-pengawas" className="block text-xs font-medium text-slate-700 mb-1">
              Pengawas Pembina Disdik
            </label>
            <input
              id="sp-pengawas"
              type="text"
              disabled={isViewer}
              value={plan.namaPengawasPembina}
              onChange={(e) =>
                patchPlan({ namaPengawasPembina: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-nip-pengawas" className="block text-xs font-medium text-slate-700 mb-1">
              NIP Pengawas Pembina
            </label>
            <input
              id="sp-nip-pengawas"
              type="text"
              disabled={isViewer}
              value={plan.nipPengawasPembina}
              onChange={(e) =>
                patchPlan({ nipPengawasPembina: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
        </div>
      </section>

      {/* 2. Visi, Misi, Slogan SIGAP & Tujuan */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <BookOpenCheck className="w-5 h-5 text-[#065F46]" />
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              2. Visi, Misi, Pilar Generasi SIGAP &amp; Tujuan Jangka Pendek / Jangka Panjang
            </h3>
            <p className="text-xs text-slate-500">
              Mengacu pada Dokumen KSP Kurikulum Generasi SIGAP Tahun Ajaran 2026/2027 (satu poin per baris).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="lg:col-span-2">
            <label htmlFor="sp-visi-sekolah" className="block text-xs font-semibold text-slate-800 mb-1">
              Visi SMP Islam Al Azhar 6 Bekasi
            </label>
            <textarea
              id="sp-visi-sekolah"
              rows={2}
              disabled={isViewer}
              value={plan.visiSekolah}
              onChange={(e) => patchPlan({ visiSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-slogan" className="block text-xs font-medium text-slate-700 mb-1">
              Slogan Sekolah
            </label>
            <input
              id="sp-slogan"
              type="text"
              disabled={isViewer}
              value={plan.sloganSekolah}
              onChange={(e) => patchPlan({ sloganSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-tagline" className="block text-xs font-medium text-slate-700 mb-1">
              Tagline Branding
            </label>
            <input
              id="sp-tagline"
              type="text"
              disabled={isViewer}
              value={plan.taglineSekolah}
              onChange={(e) => patchPlan({ taglineSekolah: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="sp-visi-ypi" className="block text-xs font-medium text-slate-700 mb-1">
              Visi Pendidikan YPI Al Azhar Pusat
            </label>
            <textarea
              id="sp-visi-ypi"
              rows={2}
              disabled={isViewer}
              value={plan.visiYpi}
              onChange={(e) => patchPlan({ visiYpi: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-misi-sekolah" className="block text-xs font-semibold text-slate-800 mb-1">
              Misi Sekolah (7 Butir — Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-misi-sekolah"
              rows={7}
              disabled={isViewer}
              value={plan.misiSekolah.join('\n')}
              onChange={(e) =>
                patchPlan({ misiSekolah: splitLines(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-misi-ypi" className="block text-xs font-medium text-slate-700 mb-1">
              Misi Pendidikan YPI Al Azhar (5 Butir — Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-misi-ypi"
              rows={7}
              disabled={isViewer}
              value={plan.misiYpi.join('\n')}
              onChange={(e) => patchPlan({ misiYpi: splitLines(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-tujuan-pendek" className="block text-xs font-semibold text-[#065F46] mb-1">
              Tujuan Jangka Pendek (RKT 1 Tahun — Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-tujuan-pendek"
              rows={7}
              disabled={isViewer}
              value={plan.tujuanJangkaPendek.join('\n')}
              onChange={(e) =>
                patchPlan({ tujuanJangkaPendek: splitLines(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>

          <div>
            <label htmlFor="sp-tujuan-panjang" className="block text-xs font-semibold text-[#0F3A60] mb-1">
              Tujuan Jangka Panjang (RKJM 4 Tahun — Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-tujuan-panjang"
              rows={7}
              disabled={isViewer}
              value={plan.tujuanJangkaPanjang.join('\n')}
              onChange={(e) =>
                patchPlan({ tujuanJangkaPanjang: splitLines(e.target.value) })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>
        </div>

        {/* 5 Pilar SIGAP */}
        <div className="pt-2">
          <p className="text-xs font-semibold text-slate-800 mb-2">
            Penjabaran 5 Pilar Karakter &amp; Layanan Generasi SIGAP
          </p>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {plan.maknaSigap.map((pilar, idx) => (
              <div
                key={`${pilar.huruf}-${idx}`}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#065F46] text-white font-display font-bold text-xs flex items-center justify-center shrink-0">
                    {pilar.huruf}
                  </span>
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    {pilar.dimensi}
                  </span>
                </div>
                <textarea
                  rows={4}
                  aria-label={`Deskripsi pilar ${pilar.huruf}`}
                  disabled={isViewer}
                  value={pilar.deskripsi}
                  onChange={(e) => {
                    const next = plan.maknaSigap.map((m, i) =>
                      i === idx ? { ...m, deskripsi: e.target.value } : m
                    );
                    patchPlan({ maknaSigap: next });
                  }}
                  className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-[11px] leading-relaxed disabled:bg-slate-50"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Profil KSP & Analisis SWOT */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Layers className="w-5 h-5 text-[#0F3A60]" />
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              3. Profil Operasional KSP &amp; Analisis SWOT (SWOT + Kemitraan)
            </h3>
            <p className="text-xs text-slate-500">
              Ringkasan sumber daya riil sekolah (11 rombel, 25 guru S1/S2, lahan 7.000 m², wellbeing 78,97) sebagai pijakan RKJM.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div>
            <label htmlFor="sp-rombel" className="block text-[11px] font-medium text-slate-700 mb-1">
              Jumlah Rombel
            </label>
            <input
              id="sp-rombel"
              type="number"
              min={1}
              disabled={isViewer}
              value={plan.profilKspRingkas.jumlahRombel}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    jumlahRombel: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-gurus1" className="block text-[11px] font-medium text-slate-700 mb-1">
              Guru S1
            </label>
            <input
              id="sp-gurus1"
              type="number"
              min={0}
              disabled={isViewer}
              value={plan.profilKspRingkas.jumlahGuruS1}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    jumlahGuruS1: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-gurus2" className="block text-[11px] font-medium text-slate-700 mb-1">
              Guru S2
            </label>
            <input
              id="sp-gurus2"
              type="number"
              min={0}
              disabled={isViewer}
              value={plan.profilKspRingkas.jumlahGuruS2}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    jumlahGuruS2: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-tendik" className="block text-[11px] font-medium text-slate-700 mb-1">
              Tendik / TU
            </label>
            <input
              id="sp-tendik"
              type="number"
              min={0}
              disabled={isViewer}
              value={plan.profilKspRingkas.jumlahTendik}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    jumlahTendik: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-tanah" className="block text-[11px] font-medium text-slate-700 mb-1">
              Luas Tanah (m²)
            </label>
            <input
              id="sp-tanah"
              type="number"
              min={0}
              disabled={isViewer}
              value={plan.profilKspRingkas.luasTanahM2}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    luasTanahM2: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-wellbeing" className="block text-[11px] font-medium text-slate-700 mb-1">
              Skor Well-Being
            </label>
            <input
              id="sp-wellbeing"
              type="number"
              step="0.01"
              min={0}
              max={100}
              disabled={isViewer}
              value={plan.profilKspRingkas.wellbeingScore}
              onChange={(e) =>
                patchPlan({
                  profilKspRingkas: {
                    ...plan.profilKspRingkas,
                    wellbeingScore: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sp-swot-s" className="block text-xs font-semibold text-emerald-800 mb-1">
              Kekuatan / Strengths (Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-swot-s"
              rows={4}
              disabled={isViewer}
              value={plan.swot.strengths.join('\n')}
              onChange={(e) =>
                patchPlan({
                  swot: { ...plan.swot, strengths: splitLines(e.target.value) },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-swot-w" className="block text-xs font-semibold text-amber-800 mb-1">
              Kelemahan / Weaknesses (Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-swot-w"
              rows={4}
              disabled={isViewer}
              value={plan.swot.weaknesses.join('\n')}
              onChange={(e) =>
                patchPlan({
                  swot: { ...plan.swot, weaknesses: splitLines(e.target.value) },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-swot-o" className="block text-xs font-semibold text-sky-900 mb-1">
              Peluang / Opportunities (Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-swot-o"
              rows={4}
              disabled={isViewer}
              value={plan.swot.opportunities.join('\n')}
              onChange={(e) =>
                patchPlan({
                  swot: {
                    ...plan.swot,
                    opportunities: splitLines(e.target.value),
                  },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>
          <div>
            <label htmlFor="sp-swot-t" className="block text-xs font-semibold text-red-800 mb-1">
              Ancaman &amp; Mitigasi / Threats (Pisahkan Per Baris)
            </label>
            <textarea
              id="sp-swot-t"
              rows={4}
              disabled={isViewer}
              value={plan.swot.threats.join('\n')}
              onChange={(e) =>
                patchPlan({
                  swot: { ...plan.swot, threats: splitLines(e.target.value) },
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed disabled:bg-slate-50"
            />
          </div>
        </div>
      </section>

      {/* 4. Peta Jalan 8 SNP (2027-2030) & Proyeksi BOSP */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              4. Peta Jalan Strategis 8 Standar Nasional Pendidikan (2027–2030) &amp; Proyeksi BOSP
            </h3>
            <p className="text-xs text-slate-500">
              Kolom BOSP 2027 tersinkron langsung dari Tab 3 (Kalkulator RKAS). Atur target tahunan 2027–2030 dan estimasi pagu BOSP 2028–2030.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="px-3 py-2.5 w-36">Standar (8 SNP)</th>
                <th className="px-3 py-2.5 min-w-[160px]">Baseline 2026 &amp; Target 2027</th>
                <th className="px-3 py-2.5 min-w-[160px]">Target 2028 &amp; 2029</th>
                <th className="px-3 py-2.5 min-w-[140px]">Target 2030 &amp; PJ</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">BOSP 2027 (Live)</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Est. BOSP 2028</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Est. BOSP 2029</th>
                <th className="px-3 py-2.5 text-right whitespace-nowrap">Est. BOSP 2030</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rkjmProjection.rows.map((row) => (
                <tr key={row.snpCode} className="align-top hover:bg-slate-50/50">
                  <td className="px-3 py-3">
                    <span className="font-mono font-bold text-[#0F3A60] block">
                      {row.snpCode}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {row.snpName}
                    </span>
                  </td>
                  <td className="px-3 py-3 space-y-1.5">
                    <input
                      type="text"
                      aria-label={`Baseline 2026 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.baseline2026}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          baseline2026: e.target.value,
                        })
                      }
                      placeholder="Baseline 2026"
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 disabled:bg-slate-50"
                    />
                    <textarea
                      rows={2}
                      aria-label={`Target 2027 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.target2027}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          target2027: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-900 disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-3 py-3 space-y-1.5">
                    <input
                      type="text"
                      aria-label={`Target 2028 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.target2028}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          target2028: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] disabled:bg-slate-50"
                    />
                    <input
                      type="text"
                      aria-label={`Target 2029 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.target2029}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          target2029: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-3 py-3 space-y-1.5">
                    <input
                      type="text"
                      aria-label={`Target 2030 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.target2030}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          target2030: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-[11px] font-medium disabled:bg-slate-50"
                    />
                    <input
                      type="text"
                      aria-label={`Penanggung jawab ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.penanggungJawab}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          penanggungJawab: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-[#065F46] whitespace-nowrap">
                    {formatRupiah(row.bosp2027)}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Proyeksi BOSP 2028 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.proyeksiBosp2028}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          proyeksiBosp2028: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Proyeksi BOSP 2029 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.proyeksiBosp2029}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          proyeksiBosp2029: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-3 py-3 text-right">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Proyeksi BOSP 2030 ${row.snpCode}`}
                      disabled={isViewer}
                      value={row.roadmap.proyeksiBosp2030}
                      onChange={(e) =>
                        handleUpdateRoadmap(row.snpCode, {
                          proyeksiBosp2030: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                <td colSpan={4} className="px-3 py-2.5 text-right">
                  TOTAL PROYEKSI BOSP REGULER (2027–2030)
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#065F46]">
                  {formatRupiah(rkjmProjection.bospByYear[0])}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.bospByYear[1])}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.bospByYear[2])}
                </td>
                <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.bospByYear[3])}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 5. Program & Pembiayaan Non-BOSP (YWAM / Jammiyah) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start gap-2.5 border-b border-slate-100 pb-3">
          <Landmark className="w-5 h-5 text-[#065F46] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              5. Program Strategis &amp; Sumber Dana Non-BOSP (YWAM / Jammiyah / Mandiri)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Seluruh program kekhasan Al Azhar, Cambridge Bilingual, iPad 1:1, tunjangan yayasan, perjalanan lomba internasional, dan rehabilitasi berat/bangun baru ditempatkan di sini agar tetap terakomodasi dalam RKT/RKJM tanpa melanggar larangan BOSP (Permendikdasmen No. 8 Tahun 2026).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-semibold">
                <th className="px-2.5 py-2.5 min-w-[210px]">Program Strategis &amp; Dasar Pemisahan</th>
                <th className="px-2.5 py-2.5 w-28">SNP</th>
                <th className="px-2.5 py-2.5 w-44">Sumber Dana</th>
                <th className="px-2.5 py-2.5 text-right">2027 (Rp)</th>
                <th className="px-2.5 py-2.5 text-right">2028 (Rp)</th>
                <th className="px-2.5 py-2.5 text-right">2029 (Rp)</th>
                <th className="px-2.5 py-2.5 text-right">2030 (Rp)</th>
                <th className="px-2.5 py-2.5 text-center w-10">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {plan.nonBospPrograms.map((prog) => (
                <tr key={prog.id} className="align-top hover:bg-slate-50/50">
                  <td className="px-2.5 py-2.5 space-y-1">
                    <input
                      type="text"
                      aria-label={`Nama program ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.namaProgram}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          namaProgram: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-900 disabled:bg-slate-50"
                    />
                    <input
                      type="text"
                      aria-label={`Alasan pemisahan ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.alasanNonBosp}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          alasanNonBosp: e.target.value,
                        })
                      }
                      className="w-full rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-2.5 py-2.5">
                    <select
                      aria-label={`SNP program ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.snpCode}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, { snpCode: e.target.value })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-50"
                    >
                      {SNP_STANDARDS.map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.code}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2.5 py-2.5">
                    <select
                      aria-label={`Sumber dana ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.sumberDana}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          sumberDana: e.target
                            .value as NonBospProgramItem['sumberDana'],
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1 text-xs disabled:bg-slate-50"
                    >
                      {NON_BOSP_SOURCES.map((src) => (
                        <option key={src} value={src}>
                          {src}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2.5 py-2.5">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Anggaran 2027 ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.anggaran2027}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          anggaran2027: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-2.5 py-2.5">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Anggaran 2028 ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.anggaran2028}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          anggaran2028: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-2.5 py-2.5">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Anggaran 2029 ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.anggaran2029}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          anggaran2029: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-2.5 py-2.5">
                    <input
                      type="number"
                      step={1000}
                      min={0}
                      aria-label={`Anggaran 2030 ${prog.namaProgram}`}
                      disabled={isViewer}
                      value={prog.anggaran2030}
                      onChange={(e) =>
                        handleUpdateNonBosp(prog.id, {
                          anggaran2030: Number(e.target.value) || 0,
                        })
                      }
                      className="w-28 rounded border border-slate-300 px-2 py-1 text-right font-mono tabular-nums text-[11px] disabled:bg-slate-50"
                    />
                  </td>
                  <td className="px-2.5 py-2.5 text-center">
                    <button
                      type="button"
                      disabled={isViewer}
                      onClick={() => handleDeleteNonBosp(prog.id)}
                      aria-label={`Hapus program ${prog.namaProgram}`}
                      className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900">
                <td colSpan={3} className="px-2.5 py-2.5 text-right">
                  TOTAL PROGRAM NON-BOSP (YWAM / JAMMIYAH / MANDIRI)
                </td>
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.nonBospByYear[0])}
                </td>
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.nonBospByYear[1])}
                </td>
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.nonBospByYear[2])}
                </td>
                <td className="px-2.5 py-2.5 text-right font-mono tabular-nums text-[#0F3A60]">
                  {formatRupiah(rkjmProjection.nonBospByYear[3])}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Add Non-BOSP Form */}
        {!isViewer && (
          <form
            onSubmit={handleAddNonBosp}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3"
          >
            <p className="text-xs font-bold text-slate-800">
              Tambah Program Strategis Non-BOSP Baru (YWAM / Jammiyah)
            </p>
            {nbError && (
              <p className="text-xs text-red-700 font-medium">{nbError}</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-4">
                <input
                  type="text"
                  placeholder="Nama program (misal: English Camp & Overseas)"
                  value={newNbProgram}
                  onChange={(e) => setNewNbProgram(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <select
                  aria-label="Pilih SNP program baru"
                  value={newNbSnp}
                  onChange={(e) => setNewNbSnp(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  {SNP_STANDARDS.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <select
                  aria-label="Pilih sumber dana program baru"
                  value={newNbSource}
                  onChange={(e) =>
                    setNewNbSource(
                      e.target.value as NonBospProgramItem['sumberDana']
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  {NON_BOSP_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-3">
                <input
                  type="text"
                  placeholder="Sasaran (misal: Kelas VIII)"
                  value={newNbSasaran}
                  onChange={(e) => setNewNbSasaran(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Anggaran Non-BOSP 2027"
                  value={newNb2027}
                  onChange={(e) => setNewNb2027(Number(e.target.value) || 0)}
                  placeholder="2027"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Anggaran Non-BOSP 2028"
                  value={newNb2028}
                  onChange={(e) => setNewNb2028(Number(e.target.value) || 0)}
                  placeholder="2028"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Anggaran Non-BOSP 2029"
                  value={newNb2029}
                  onChange={(e) => setNewNb2029(Number(e.target.value) || 0)}
                  placeholder="2029"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  aria-label="Anggaran Non-BOSP 2030"
                  value={newNb2030}
                  onChange={(e) => setNewNb2030(Number(e.target.value) || 0)}
                  placeholder="2030"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="text"
                  placeholder="Catatan kepatuhan Juknis"
                  value={newNbAlasan}
                  onChange={(e) => setNewNbAlasan(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#065F46] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Program
                </button>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};
