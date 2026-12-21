import { createDefaultAppState } from '../data/defaultData';
import {
  AppState,
  RealisasiEntry,
  RealisasiReportState,
  RealisasiTaxStatus,
} from '../types';
import { mergeRealisasiReport } from './realisasiReporting';
import { mergeStrategicPlan } from './strategicPlan';

export type SectionId =
  | 'profile'
  | 'meeting'
  | 'reference'
  | 'rkas'
  | 'strategic'
  | 'realisasiMeta';

export const ALL_SECTION_IDS: SectionId[] = [
  'profile',
  'meeting',
  'reference',
  'rkas',
  'strategic',
  'realisasiMeta',
];

const VALID_TAX_STATUSES: RealisasiTaxStatus[] = [
  'Lunas Setor (NTPN)',
  'Wajib Setor',
  'Bebas Pajak / SIPLah PMK 58',
];

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record)
    .filter((k) => record[k] !== undefined)
    .sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`)
    .join(',')}}`;
}

export function splitStateIntoSections(state: AppState): {
  sections: Record<SectionId, Record<string, unknown>>;
  realisasiEntries: RealisasiEntry[];
} {
  const realisasi = state.realisasiReport ?? mergeRealisasiReport(undefined, {
    school: state.school,
    sisaDana2026: state.sisaDana2026,
  });

  const sections: Record<SectionId, Record<string, unknown>> = {
    profile: stripUndefinedDeep({
      school: state.school,
      sisaDana2026: state.sisaDana2026,
      manualChecklist: state.manualChecklist,
    }),
    meeting: stripUndefinedDeep({
      meeting: state.meeting,
      participants: state.participants.slice(0, 150),
      notulenAgendas: state.notulenAgendas.slice(0, 100),
      calendarMilestones: state.calendarMilestones.slice(0, 100),
    }),
    reference: stripUndefinedDeep({
      staff: state.staff.slice(0, 200),
      raporPendidikan: state.raporPendidikan.slice(0, 50),
    }),
    rkas: stripUndefinedDeep({
      items: state.rkasItems.slice(0, 300),
    }),
    strategic: stripUndefinedDeep({
      strategicPlan: mergeStrategicPlan(state.strategicPlan),
    }),
    realisasiMeta: stripUndefinedDeep({
      nomorSptjmTahap1: String(realisasi.nomorSptjmTahap1 || '').slice(0, 120),
      nomorSptjmTahap2: String(realisasi.nomorSptjmTahap2 || '').slice(0, 120),
      tanggalSptjmTahap1: String(realisasi.tanggalSptjmTahap1 || '').slice(0, 20),
      tanggalSptjmTahap2: String(realisasi.tanggalSptjmTahap2 || '').slice(0, 20),
      danaDiterimaTahap1: Number(realisasi.danaDiterimaTahap1) || 0,
      danaDiterimaTahap2: Number(realisasi.danaDiterimaTahap2) || 0,
      bungaJasaGiroBerjalan: Number(realisasi.bungaJasaGiroBerjalan) || 0,
      pajakJasaGiroSetor: Number(realisasi.pajakJasaGiroSetor) || 0,
      checklistDoneIds: Array.isArray(realisasi.checklistDoneIds)
        ? realisasi.checklistDoneIds.slice(0, 200).map((id) => String(id))
        : [],
    }),
  };

  return {
    sections,
    realisasiEntries: Array.isArray(realisasi.entries) ? realisasi.entries : [],
  };
}

export function assembleStateFromSections(
  baseState: AppState,
  sections: Partial<Record<SectionId, Record<string, unknown>>>,
  realisasiEntries?: RealisasiEntry[]
): AppState {
  const defaults = createDefaultAppState();
  const profile = sections.profile as
    | {
        school?: AppState['school'];
        sisaDana2026?: AppState['sisaDana2026'];
        manualChecklist?: AppState['manualChecklist'];
      }
    | undefined;
  const meeting = sections.meeting as
    | {
        meeting?: AppState['meeting'];
        participants?: AppState['participants'];
        notulenAgendas?: AppState['notulenAgendas'];
        calendarMilestones?: AppState['calendarMilestones'];
      }
    | undefined;
  const reference = sections.reference as
    | {
        staff?: AppState['staff'];
        raporPendidikan?: AppState['raporPendidikan'];
      }
    | undefined;
  const rkas = sections.rkas as { items?: AppState['rkasItems'] } | undefined;
  const strategic = sections.strategic as
    | { strategicPlan?: AppState['strategicPlan'] }
    | undefined;
  const realisasiMeta = sections.realisasiMeta as
    | Partial<Omit<RealisasiReportState, 'entries'>>
    | undefined;

  const school = profile?.school
    ? { ...defaults.school, ...profile.school }
    : baseState.school;
  const sisaDana2026 = profile?.sisaDana2026
    ? { ...defaults.sisaDana2026, ...profile.sisaDana2026 }
    : baseState.sisaDana2026;
  const manualChecklist = profile?.manualChecklist
    ? { ...defaults.manualChecklist, ...profile.manualChecklist }
    : baseState.manualChecklist;

  const baseRealisasi = mergeRealisasiReport(baseState.realisasiReport, {
    school,
    sisaDana2026,
  });

  const nextRealisasi: RealisasiReportState = {
    ...baseRealisasi,
    ...(realisasiMeta ?? {}),
    entries:
      realisasiEntries !== undefined ? realisasiEntries : baseRealisasi.entries,
    checklistDoneIds: Array.isArray(realisasiMeta?.checklistDoneIds)
      ? realisasiMeta.checklistDoneIds
      : baseRealisasi.checklistDoneIds,
  };

  return {
    ...baseState,
    school,
    sisaDana2026,
    manualChecklist,
    meeting: meeting?.meeting
      ? { ...defaults.meeting, ...meeting.meeting }
      : baseState.meeting,
    participants: Array.isArray(meeting?.participants)
      ? meeting.participants
      : baseState.participants,
    notulenAgendas: Array.isArray(meeting?.notulenAgendas)
      ? meeting.notulenAgendas
      : baseState.notulenAgendas,
    calendarMilestones: Array.isArray(meeting?.calendarMilestones)
      ? meeting.calendarMilestones
      : baseState.calendarMilestones,
    staff: Array.isArray(reference?.staff) ? reference.staff : baseState.staff,
    raporPendidikan: Array.isArray(reference?.raporPendidikan)
      ? reference.raporPendidikan
      : baseState.raporPendidikan,
    rkasItems: Array.isArray(rkas?.items) ? rkas.items : baseState.rkasItems,
    strategicPlan: strategic?.strategicPlan
      ? mergeStrategicPlan(strategic.strategicPlan)
      : baseState.strategicPlan,
    realisasiReport: nextRealisasi,
    lastUpdated: new Date().toISOString(),
  };
}

export function getDirtySectionIds(
  nextSections: Record<SectionId, Record<string, unknown>>,
  prevFingerprints: Partial<Record<SectionId, string>>
): { dirty: SectionId[]; nextFingerprints: Record<SectionId, string> } {
  const dirty: SectionId[] = [];
  const nextFingerprints = {} as Record<SectionId, string>;
  for (const id of ALL_SECTION_IDS) {
    const fp = stableStringify(nextSections[id]);
    nextFingerprints[id] = fp;
    if (prevFingerprints[id] !== fp) {
      dirty.push(id);
    }
  }
  return { dirty, nextFingerprints };
}

export function sanitizeRealisasiEntryId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  return (cleaned || `ent_${Date.now()}`).slice(0, 128);
}

export function sanitizeRealisasiEntryForFirestore(
  entry: RealisasiEntry
): Record<string, unknown> {
  const id = sanitizeRealisasiEntryId(entry.id);
  const komponenBOSPId = Math.min(12, Math.max(1, Math.round(Number(entry.komponenBOSPId) || 1)));
  const bulan = Math.min(12, Math.max(1, Math.round(Number(entry.bulan) || 1)));
  const tahap: 1 | 2 = entry.tahap === 2 || bulan >= 7 ? 2 : 1;
  const statusPajak: RealisasiTaxStatus = VALID_TAX_STATUSES.includes(entry.statusPajak)
    ? entry.statusPajak
    : 'Bebas Pajak / SIPLah PMK 58';
  const status = entry.status === 'proses' ? 'proses' : 'terealisasi';
  const tanggal = String(entry.tanggal || '2027-01-15').trim().slice(0, 16);
  const safeTanggal = tanggal.length >= 8 ? tanggal : '2027-01-15';

  const result: Record<string, unknown> = {
    id,
    komponenBOSPId,
    snpCode: (String(entry.snpCode || 'SNP-6').trim() || 'SNP-6').slice(0, 32),
    kodeRekening: (String(entry.kodeRekening || '5.1.02').trim() || '5.1.02').slice(0, 64),
    tanggal: safeTanggal,
    bulan,
    tahap,
    uraian: (String(entry.uraian || 'Belanja BOSP').trim() || 'Belanja BOSP').slice(0, 400),
    rekanan: String(entry.rekanan || '').trim().slice(0, 200),
    nomorBukti: String(entry.nomorBukti || '').trim().slice(0, 100),
    jumlahRealisasi: Math.min(10000000000, Math.max(0, Number(entry.jumlahRealisasi) || 0)),
    ppnDipungut: Math.min(1000000000, Math.max(0, Number(entry.ppnDipungut) || 0)),
    pphDipungut: Math.min(1000000000, Math.max(0, Number(entry.pphDipungut) || 0)),
    statusPajak,
    kelengkapanSpj: Boolean(entry.kelengkapanSpj),
    status,
  };

  if (entry.rkasItemId && entry.rkasItemId.trim().length > 0) {
    result.rkasItemId = entry.rkasItemId.trim().slice(0, 128);
  }
  if (entry.ntpn && entry.ntpn.trim().length > 0) {
    result.ntpn = entry.ntpn.trim().slice(0, 64);
  }
  return result;
}

export function diffRealisasiEntries(
  nextEntries: RealisasiEntry[],
  prevFingerprints: Map<string, string>
): {
  upserts: Array<{ id: string; data: Record<string, unknown> }>;
  deletes: string[];
  nextFingerprints: Map<string, string>;
} {
  const upserts: Array<{ id: string; data: Record<string, unknown> }> = [];
  const nextFingerprints = new Map<string, string>();
  const seenIds = new Set<string>();

  for (const entry of nextEntries) {
    const data = sanitizeRealisasiEntryForFirestore(entry);
    const id = data.id as string;
    seenIds.add(id);
    const fp = stableStringify(data);
    nextFingerprints.set(id, fp);
    if (prevFingerprints.get(id) !== fp) {
      upserts.push({ id, data });
    }
  }

  const deletes: string[] = [];
  for (const oldId of prevFingerprints.keys()) {
    if (!seenIds.has(oldId)) {
      deletes.push(oldId);
    }
  }

  return { upserts, deletes, nextFingerprints };
}

export function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function validateInviteEmailInput(email: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return { valid: false, normalized, error: 'Alamat email wajib diisi.' };
  }
  if (normalized.length < 5 || normalized.length > 254) {
    return { valid: false, normalized, error: 'Panjang email tidak valid (5–254 karakter).' };
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) {
    return { valid: false, normalized, error: 'Format email Google tidak valid.' };
  }
  return { valid: true, normalized };
}

export async function hashEmailSha256(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
