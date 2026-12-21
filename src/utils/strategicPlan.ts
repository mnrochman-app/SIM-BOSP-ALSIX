import { SNP_STANDARDS } from '../constants/bosp';
import { createDefaultStrategicPlan } from '../data/defaultData';
import {
  AppState,
  NonBospProgramItem,
  RkjmSnpRoadmapItem,
  StrategicPlanProfile,
} from '../types';
import { buildArkasMonthlyWorksheet } from './arkasWorksheet';
import { getItemTotal } from './calculations';

export interface RktSnpRow {
  snpCode: string;
  snpName: string;
  roadmap: RkjmSnpRoadmapItem;
  bospCount: number;
  bosp2027: number;
  bospTahap1: number;
  bospTahap2: number;
  nonBospCount: number;
  nonBosp2027: number;
  nonBospSources: string[];
  total2027: number;
  bospUraianSummary: string[];
  nonBospPrograms: NonBospProgramItem[];
}

export interface RktMatrixResult {
  rows: RktSnpRow[];
  totalBosp2027: number;
  totalBospTahap1: number;
  totalBospTahap2: number;
  totalNonBosp2027: number;
  grandTotal2027: number;
  totalBospActivities: number;
  totalNonBospPrograms: number;
}

export interface RkjmSnpProjectionRow {
  snpCode: string;
  snpName: string;
  roadmap: RkjmSnpRoadmapItem;
  bosp2027: number;
  bosp2028: number;
  bosp2029: number;
  bosp2030: number;
  nonBosp2027: number;
  nonBosp2028: number;
  nonBosp2029: number;
  nonBosp2030: number;
  total2027: number;
  total2028: number;
  total2029: number;
  total2030: number;
  totalBosp4Tahun: number;
  totalNonBosp4Tahun: number;
  total4Tahun: number;
}

export interface RkjmProjectionResult {
  rows: RkjmSnpProjectionRow[];
  bospByYear: [number, number, number, number];
  nonBospByYear: [number, number, number, number];
  combinedByYear: [number, number, number, number];
  totalBosp4Tahun: number;
  totalNonBosp4Tahun: number;
  grandTotal4Tahun: number;
}

export interface StrategicPlanReadiness {
  isReady: boolean;
  missingFields: string[];
  roadmapSnpCount: number;
  nonBospProgramCount: number;
}

function nonEmptyStrings(arr: unknown, fallback: string[]): string[] {
  if (!Array.isArray(arr)) return fallback;
  const cleaned = arr
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function mergeStrategicPlan(
  raw?: Partial<StrategicPlanProfile> | null
): StrategicPlanProfile {
  const defaults = createDefaultStrategicPlan();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const roadmapByCode = new Map<string, Partial<RkjmSnpRoadmapItem>>();
  if (Array.isArray(raw.roadmapSnp)) {
    for (const entry of raw.roadmapSnp) {
      if (entry && typeof entry.snpCode === 'string') {
        roadmapByCode.set(entry.snpCode, entry);
      }
    }
  }

  const mergedRoadmap: RkjmSnpRoadmapItem[] = defaults.roadmapSnp.map((defItem) => {
    const incoming = roadmapByCode.get(defItem.snpCode);
    if (!incoming) return defItem;
    return {
      ...defItem,
      ...incoming,
      snpCode: defItem.snpCode,
      snpName:
        typeof incoming.snpName === 'string' && incoming.snpName.trim()
          ? incoming.snpName.trim()
          : defItem.snpName,
      proyeksiBosp2028: Number.isFinite(incoming.proyeksiBosp2028)
        ? Math.max(0, Math.round(Number(incoming.proyeksiBosp2028)))
        : defItem.proyeksiBosp2028,
      proyeksiBosp2029: Number.isFinite(incoming.proyeksiBosp2029)
        ? Math.max(0, Math.round(Number(incoming.proyeksiBosp2029)))
        : defItem.proyeksiBosp2029,
      proyeksiBosp2030: Number.isFinite(incoming.proyeksiBosp2030)
        ? Math.max(0, Math.round(Number(incoming.proyeksiBosp2030)))
        : defItem.proyeksiBosp2030,
    };
  });

  const validNonBosp: NonBospProgramItem[] =
    Array.isArray(raw.nonBospPrograms) && raw.nonBospPrograms.length > 0
      ? raw.nonBospPrograms
          .filter((item) => item && typeof item.namaProgram === 'string')
          .map((item, idx) => ({
            id:
              typeof item.id === 'string' && item.id.trim()
                ? item.id.trim()
                : `nb-${idx + 1}`,
            namaProgram: item.namaProgram.trim(),
            snpCode:
              typeof item.snpCode === 'string' && item.snpCode.trim()
                ? item.snpCode.trim()
                : 'SNP-1',
            sumberDana:
              item.sumberDana === 'Jammiyah / Komite' ||
              item.sumberDana === 'Partisipasi Orang Tua / Mandiri'
                ? item.sumberDana
                : 'YWAM (Yayasan)',
            sasaran:
              typeof item.sasaran === 'string' ? item.sasaran.trim() : '-',
            anggaran2027: Math.max(0, Math.round(Number(item.anggaran2027) || 0)),
            anggaran2028: Math.max(0, Math.round(Number(item.anggaran2028) || 0)),
            anggaran2029: Math.max(0, Math.round(Number(item.anggaran2029) || 0)),
            anggaran2030: Math.max(0, Math.round(Number(item.anggaran2030) || 0)),
            alasanNonBosp:
              typeof item.alasanNonBosp === 'string'
                ? item.alasanNonBosp.trim()
                : '',
          }))
      : Array.isArray(raw.nonBospPrograms)
        ? []
        : defaults.nonBospPrograms;

  return {
    ...defaults,
    ...raw,
    misiYpi: nonEmptyStrings(raw.misiYpi, defaults.misiYpi),
    misiSekolah: nonEmptyStrings(raw.misiSekolah, defaults.misiSekolah),
    tujuanJangkaPendek: nonEmptyStrings(
      raw.tujuanJangkaPendek,
      defaults.tujuanJangkaPendek
    ),
    tujuanJangkaPanjang: nonEmptyStrings(
      raw.tujuanJangkaPanjang,
      defaults.tujuanJangkaPanjang
    ),
    maknaSigap:
      Array.isArray(raw.maknaSigap) && raw.maknaSigap.length >= 5
        ? raw.maknaSigap
        : defaults.maknaSigap,
    profilKspRingkas: {
      ...defaults.profilKspRingkas,
      ...(raw.profilKspRingkas || {}),
    },
    swot: {
      strengths: nonEmptyStrings(raw.swot?.strengths, defaults.swot.strengths),
      weaknesses: nonEmptyStrings(
        raw.swot?.weaknesses,
        defaults.swot.weaknesses
      ),
      opportunities: nonEmptyStrings(
        raw.swot?.opportunities,
        defaults.swot.opportunities
      ),
      threats: nonEmptyStrings(raw.swot?.threats, defaults.swot.threats),
    },
    kemitraanStrategis:
      Array.isArray(raw.kemitraanStrategis) && raw.kemitraanStrategis.length > 0
        ? raw.kemitraanStrategis
        : defaults.kemitraanStrategis,
    roadmapSnp: mergedRoadmap,
    nonBospPrograms: validNonBosp,
  };
}

export function resolveStrategicPlan(state: AppState): StrategicPlanProfile {
  return mergeStrategicPlan(state.strategicPlan);
}

export function computeRktMatrix(state: AppState): RktMatrixResult {
  const plan = resolveStrategicPlan(state);
  const roadmapMap = new Map(plan.roadmapSnp.map((r) => [r.snpCode, r]));

  let totalBosp2027 = 0;
  let totalBospTahap1 = 0;
  let totalBospTahap2 = 0;
  let totalNonBosp2027 = 0;

  const arkas = buildArkasMonthlyWorksheet(state);
  const arkasByItem = new Map(arkas.itemMatrix.map((row) => [row.item.id, row]));

  const rows: RktSnpRow[] = SNP_STANDARDS.map((snp) => {
    const roadmap = roadmapMap.get(snp.code) ?? {
      snpCode: snp.code,
      snpName: snp.name,
      baseline2026: '-',
      target2027: '-',
      target2028: '-',
      target2029: '-',
      target2030: '-',
      penanggungJawab: state.school.kepalaSekolah,
      proyeksiBosp2028: 0,
      proyeksiBosp2029: 0,
      proyeksiBosp2030: 0,
    };

    const snpBospItems = state.rkasItems.filter((item) => item.snpCode === snp.code);
    let bosp2027 = 0;
    let bospTahap1 = 0;
    let bospTahap2 = 0;
    const bospUraianSummary: string[] = [];

    for (const item of snpBospItems) {
      const arkasRow = arkasByItem.get(item.id);
      const itemTotal = getItemTotal(item);
      bosp2027 += itemTotal;
      bospTahap1 += arkasRow ? arkasRow.tahap1Total : itemTotal;
      bospTahap2 += arkasRow ? arkasRow.tahap2Total : 0;
      bospUraianSummary.push(item.program);
    }

    const snpNonBosp = plan.nonBospPrograms.filter(
      (prog) => prog.snpCode === snp.code
    );
    const nonBosp2027 = snpNonBosp.reduce(
      (sum, prog) => sum + Math.max(0, prog.anggaran2027 || 0),
      0
    );
    const nonBospSources = Array.from(
      new Set(snpNonBosp.map((prog) => prog.sumberDana))
    );

    totalBosp2027 += bosp2027;
    totalBospTahap1 += bospTahap1;
    totalBospTahap2 += bospTahap2;
    totalNonBosp2027 += nonBosp2027;

    return {
      snpCode: snp.code,
      snpName: snp.name,
      roadmap,
      bospCount: snpBospItems.length,
      bosp2027,
      bospTahap1,
      bospTahap2,
      nonBospCount: snpNonBosp.length,
      nonBosp2027,
      nonBospSources,
      total2027: bosp2027 + nonBosp2027,
      bospUraianSummary: Array.from(new Set(bospUraianSummary)),
      nonBospPrograms: snpNonBosp,
    };
  });

  return {
    rows,
    totalBosp2027,
    totalBospTahap1,
    totalBospTahap2,
    totalNonBosp2027,
    grandTotal2027: totalBosp2027 + totalNonBosp2027,
    totalBospActivities: state.rkasItems.length,
    totalNonBospPrograms: plan.nonBospPrograms.length,
  };
}

export function computeRkjmProjection(state: AppState): RkjmProjectionResult {
  const plan = resolveStrategicPlan(state);
  const rkt = computeRktMatrix(state);

  let b2027 = 0;
  let b2028 = 0;
  let b2029 = 0;
  let b2030 = 0;
  let nb2027 = 0;
  let nb2028 = 0;
  let nb2029 = 0;
  let nb2030 = 0;

  const rows: RkjmSnpProjectionRow[] = rkt.rows.map((rktRow) => {
    const bosp2027 = rktRow.bosp2027;
    const bosp2028 = Math.max(0, rktRow.roadmap.proyeksiBosp2028 || 0);
    const bosp2029 = Math.max(0, rktRow.roadmap.proyeksiBosp2029 || 0);
    const bosp2030 = Math.max(0, rktRow.roadmap.proyeksiBosp2030 || 0);

    const snpNonBosp = plan.nonBospPrograms.filter(
      (prog) => prog.snpCode === rktRow.snpCode
    );
    const nonBosp2027 = snpNonBosp.reduce(
      (s, p) => s + Math.max(0, p.anggaran2027 || 0),
      0
    );
    const nonBosp2028 = snpNonBosp.reduce(
      (s, p) => s + Math.max(0, p.anggaran2028 || 0),
      0
    );
    const nonBosp2029 = snpNonBosp.reduce(
      (s, p) => s + Math.max(0, p.anggaran2029 || 0),
      0
    );
    const nonBosp2030 = snpNonBosp.reduce(
      (s, p) => s + Math.max(0, p.anggaran2030 || 0),
      0
    );

    b2027 += bosp2027;
    b2028 += bosp2028;
    b2029 += bosp2029;
    b2030 += bosp2030;
    nb2027 += nonBosp2027;
    nb2028 += nonBosp2028;
    nb2029 += nonBosp2029;
    nb2030 += nonBosp2030;

    const totalBosp4Tahun = bosp2027 + bosp2028 + bosp2029 + bosp2030;
    const totalNonBosp4Tahun =
      nonBosp2027 + nonBosp2028 + nonBosp2029 + nonBosp2030;

    return {
      snpCode: rktRow.snpCode,
      snpName: rktRow.snpName,
      roadmap: rktRow.roadmap,
      bosp2027,
      bosp2028,
      bosp2029,
      bosp2030,
      nonBosp2027,
      nonBosp2028,
      nonBosp2029,
      nonBosp2030,
      total2027: bosp2027 + nonBosp2027,
      total2028: bosp2028 + nonBosp2028,
      total2029: bosp2029 + nonBosp2029,
      total2030: bosp2030 + nonBosp2030,
      totalBosp4Tahun,
      totalNonBosp4Tahun,
      total4Tahun: totalBosp4Tahun + totalNonBosp4Tahun,
    };
  });

  const totalBosp4Tahun = b2027 + b2028 + b2029 + b2030;
  const totalNonBosp4Tahun = nb2027 + nb2028 + nb2029 + nb2030;

  return {
    rows,
    bospByYear: [b2027, b2028, b2029, b2030],
    nonBospByYear: [nb2027, nb2028, nb2029, nb2030],
    combinedByYear: [
      b2027 + nb2027,
      b2028 + nb2028,
      b2029 + nb2029,
      b2030 + nb2030,
    ],
    totalBosp4Tahun,
    totalNonBosp4Tahun,
    grandTotal4Tahun: totalBosp4Tahun + totalNonBosp4Tahun,
  };
}

export function validateStrategicPlanReadiness(
  state: AppState
): StrategicPlanReadiness {
  const plan = resolveStrategicPlan(state);
  const missingFields: string[] = [];

  if (!plan.visiSekolah.trim()) missingFields.push('Visi Sekolah');
  if (plan.misiSekolah.length === 0) missingFields.push('Misi Sekolah');
  if (plan.tujuanJangkaPendek.length === 0)
    missingFields.push('Tujuan Jangka Pendek');
  if (plan.tujuanJangkaPanjang.length === 0)
    missingFields.push('Tujuan Jangka Panjang');
  if (plan.roadmapSnp.length < 8)
    missingFields.push('Peta Jalan 8 SNP Lengkap');
  if (!plan.nomorSkRkt.trim()) missingFields.push('Nomor SK RKT');
  if (!plan.nomorSkRkjm.trim()) missingFields.push('Nomor SK RKJM');

  return {
    isReady: missingFields.length === 0,
    missingFields,
    roadmapSnpCount: plan.roadmapSnp.length,
    nonBospProgramCount: plan.nonBospPrograms.length,
  };
}
