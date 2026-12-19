import { BOSP_COMPONENTS, SNP_STANDARDS } from '../constants/bosp';
import { createDefaultAppState } from '../data/defaultData';
import {
  AppState,
  ArkasScheduleConfig,
  IndikatorPBD,
  KategoriBelanja,
  MeetingMetadata,
  MeetingParticipant,
  NotulenAgenda,
  RaporPendidikanIndicator,
  RkasItem,
  SchoolProfile,
  SisaDanaBOSP2026,
  StaffMember,
  StrategicPlanProfile,
  UnsurPeserta,
} from '../types';
import { computeRkasSummary, formatRupiah } from './calculations';
import { mergeRealisasiReport } from './realisasiReporting';
import { mergeStrategicPlan } from './strategicPlan';

type AnyRecord = Record<string, unknown>;

const MONTH_MAP: Record<string, string> = {
  januari: '01',
  jan: '01',
  january: '01',
  februari: '02',
  feb: '02',
  february: '02',
  maret: '03',
  mar: '03',
  march: '03',
  april: '04',
  apr: '04',
  mei: '05',
  may: '05',
  juni: '06',
  jun: '06',
  june: '06',
  juli: '07',
  jul: '07',
  july: '07',
  agustus: '08',
  agu: '08',
  ags: '08',
  aug: '08',
  august: '08',
  september: '09',
  sep: '09',
  sept: '09',
  oktober: '10',
  okt: '10',
  oct: '10',
  october: '10',
  november: '11',
  nov: '11',
  desember: '12',
  des: '12',
  dec: '12',
  december: '12',
};

function isRecord(value: unknown): value is AnyRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function pickFirst(obj: AnyRecord, keys: string[]): unknown {
  for (const key of keys) {
    if (key in obj && obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }
  return undefined;
}

function pickString(obj: AnyRecord, keys: string[], fallback = ''): string {
  const value = pickFirst(obj, keys);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return fallback;
}

function pickBoolean(
  obj: AnyRecord,
  keys: string[],
  fallback: boolean
): boolean {
  const value = pickFirst(obj, keys);
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase();
    if (['true', 'ya', 'yes', '1', 'hadir', 'sudah'].includes(lower)) return true;
    if (['false', 'tidak', 'no', '0', 'belum'].includes(lower)) return false;
  }
  if (typeof value === 'number') return value !== 0;
  return fallback;
}

export function parseNumericValue(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/rp/gi, '').replace(/%/g, '').trim();
  if (!cleaned) return fallback;

  // Handle Indonesian formatted numbers e.g. "250.480.000,00" or "84,6" or "250.480.000"
  let normalized = cleaned.replace(/\s+/g, '');
  if (normalized.includes(',') && normalized.includes('.')) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (normalized.includes(',')) {
    if (/,\d{1,2}$/.test(normalized)) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (normalized.includes('.')) {
    // Multiple dots or dot followed by exactly 3 digits -> Indonesian thousands separator
    if ((normalized.match(/\./g) ?? []).length > 1 || /\.\d{3}$/.test(normalized)) {
      normalized = normalized.replace(/\./g, '');
    }
  }

  const num = Number.parseFloat(normalized.replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) ? num : fallback;
}

export function parseDateToIso(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const trimmed = value.trim();

  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }

  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    return `${dmyMatch[3]}-${month}-${day}`;
  }

  const idMatch = trimmed.match(/(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);
  if (idMatch) {
    const monthCode = MONTH_MAP[idMatch[2].toLowerCase()];
    if (monthCode) {
      const day = idMatch[1].padStart(2, '0');
      return `${idMatch[3]}-${monthCode}-${day}`;
    }
  }

  return fallback;
}

function parseTimeRange(
  waktuRaw: unknown,
  mulaiFallback: string,
  selesaiFallback: string
): { waktuMulai: string; waktuSelesai: string } {
  if (typeof waktuRaw !== 'string' || !waktuRaw.trim()) {
    return { waktuMulai: mulaiFallback, waktuSelesai: selesaiFallback };
  }
  const matches = waktuRaw.match(/\d{1,2}[:.]\d{2}/g);
  if (!matches || matches.length === 0) {
    return { waktuMulai: mulaiFallback, waktuSelesai: selesaiFallback };
  }
  const normalizeTime = (t: string) => t.replace(':', '.').padStart(5, '0');
  return {
    waktuMulai: normalizeTime(matches[0]),
    waktuSelesai: matches[1] ? normalizeTime(matches[1]) : selesaiFallback,
  };
}

export function normalizeIndikatorPBD(value: unknown): IndikatorPBD {
  const lower = String(value ?? '').toLowerCase();
  if (lower.includes('literasi')) return 'Literasi';
  if (lower.includes('numerasi')) return 'Numerasi';
  if (lower.includes('karakter')) return 'Karakter';
  if (lower.includes('keamanan')) return 'Iklim Keamanan';
  if (lower.includes('kebinekaan') || lower.includes('kebhinekaan')) {
    return 'Iklim Kebinekaan';
  }
  if (lower.includes('kualitas') || lower.includes('pembelajaran')) {
    return 'Kualitas Pembelajaran';
  }
  return 'Kualitas Pembelajaran';
}

export function normalizeSnpCode(value: unknown, hint = ''): string {
  const checkText = (input: string): string | null => {
    const upper = input.toUpperCase();
    const explicit = upper.match(/SNP[-\s]?([1-8])/);
    if (explicit) return `SNP-${explicit[1]}`;

    const trimmed = input.trim();
    if (/^[1-8]$/.test(trimmed)) return `SNP-${trimmed}`;

    const lower = input.toLowerCase();
    const matchedStandard = SNP_STANDARDS.find((s) =>
      lower.includes(s.name.toLowerCase())
    );
    if (matchedStandard) return matchedStandard.code;

    if (lower.includes('kompetensi lulusan') || lower.includes('skl')) return 'SNP-1';
    if (lower.includes('standar isi')) return 'SNP-2';
    if (lower.includes('standar proses')) return 'SNP-3';
    if (lower.includes('penilaian') || lower.includes('asesmen')) return 'SNP-8';
    if (
      /\bpendidik\b/.test(lower) ||
      lower.includes('tenaga kependidikan') ||
      lower.includes('ptk')
    ) {
      return 'SNP-4';
    }
    if (lower.includes('sarana') || lower.includes('prasarana') || lower.includes('sarpras')) {
      return 'SNP-5';
    }
    if (lower.includes('pengelolaan')) return 'SNP-6';
    if (lower.includes('pembiayaan')) return 'SNP-7';
    return null;
  };

  return checkText(String(value ?? '')) ?? checkText(hint) ?? 'SNP-3';
}

export function normalizeKomponenBOSPId(value: unknown, hint = ''): number {
  if (typeof value === 'number' && value >= 1 && value <= 12) {
    return Math.round(value);
  }
  const raw = String(value ?? '').trim();
  const codeMatch = raw.match(/K[-\s]?0?(\d{1,2})/i) ?? raw.match(/\b(1[0-2]|[1-9])\b/);
  if (codeMatch) {
    const id = Number.parseInt(codeMatch[1], 10);
    if (id >= 1 && id <= 12) return id;
  }

  const combined = `${raw} ${hint}`.toLowerCase();
  for (const comp of BOSP_COMPONENTS) {
    if (
      combined.includes(comp.name.toLowerCase()) ||
      combined.includes(comp.shortName.toLowerCase())
    ) {
      return comp.id;
    }
  }

  if (combined.includes('honor')) return 12;
  if (combined.includes('buku') || combined.includes('perpustakaan') || combined.includes('pojok baca')) {
    return 2;
  }
  if (combined.includes('multimedia') || combined.includes('proyektor') || combined.includes('laptop')) {
    return 9;
  }
  if (combined.includes('asesmen') || combined.includes('evaluasi') || combined.includes('anbk') || combined.includes('try out')) {
    return 4;
  }
  if (combined.includes('pemeliharaan') || combined.includes('sarpras') || combined.includes('servis') || combined.includes('perbaikan')) {
    return 8;
  }
  if (combined.includes('ppdb') || combined.includes('spmb') || combined.includes('mpls')) {
    return 1;
  }
  if (combined.includes('daya') || combined.includes('jasa') || combined.includes('listrik') || combined.includes('internet')) {
    return 7;
  }
  if (combined.includes('profesi') || combined.includes('iht') || combined.includes('mgmp') || combined.includes('pelatihan') || combined.includes('diklat')) {
    return 6;
  }
  if (combined.includes('administrasi') || combined.includes('atk') || combined.includes('uks') || combined.includes('arkas')) {
    return 5;
  }
  return 3;
}

export function normalizeKategoriBelanja(
  value: unknown,
  komponenId: number,
  hint = ''
): KategoriBelanja {
  const combined = `${String(value ?? '')} ${hint}`.toLowerCase();
  if (combined.includes('honor') || komponenId === 12) {
    return 'Honorarium Non-ASN';
  }
  if (combined.includes('buku') || komponenId === 2) {
    return 'Buku Teks/Nonteks';
  }
  if (
    combined.includes('sarpras') ||
    combined.includes('asesmen') ||
    combined.includes('multimedia') ||
    komponenId === 4 ||
    komponenId === 8 ||
    komponenId === 9
  ) {
    return 'Pemeliharaan Sarpras & Asesmen';
  }
  if (combined.includes('operasional') || combined.includes('pembelajaran')) {
    return 'Operasional & Pembelajaran';
  }
  return (
    BOSP_COMPONENTS.find((c) => c.id === komponenId)?.defaultKategori ??
    'Operasional & Pembelajaran'
  );
}

function normalizeUnsurPeserta(value: unknown, jabatan = ''): UnsurPeserta {
  const combined = `${String(value ?? '')} ${jabatan}`.toLowerCase();
  if (combined.includes('kepala sekolah')) return 'Kepala Sekolah';
  if (combined.includes('komite')) return 'Ketua Komite Sekolah';
  if (combined.includes('bendahara')) return 'Bendahara BOSP';
  if (combined.includes('yayasan')) return 'Perwakilan Yayasan';
  if (
    combined.includes('tendik') ||
    combined.includes('tata usaha') ||
    combined.includes('operator') ||
    /\btu\b/.test(combined)
  ) {
    return 'Tendik';
  }
  return 'Perwakilan Guru';
}

function normalizeSchoolProfile(
  raw: unknown,
  fallback: SchoolProfile
): SchoolProfile {
  if (!isRecord(raw)) return fallback;

  const namaSekolah = pickString(
    raw,
    ['nama_sekolah', 'namaSekolah', 'nama_satuan_pendidikan', 'nama'],
    fallback.namaSekolah
  );
  const statusSekolah = pickString(
    raw,
    ['status_sekolah', 'statusSekolah', 'status', 'akreditasi'],
    fallback.statusSekolah
  );
  const npsn = pickString(
    raw,
    ['npsn_status', 'npsnStatus', 'npsn'],
    fallback.npsn
  );
  const naunganYayasan = pickString(
    raw,
    ['naungan_yayasan', 'naunganYayasan', 'yayasan', 'penyelenggara'],
    fallback.naunganYayasan
  );
  const alamatSekolah = pickString(
    raw,
    ['alamat_sekolah', 'alamatSekolah', 'alamat'],
    fallback.alamatSekolah
  );
  const kotaProvinsi = pickString(
    raw,
    ['kota_provinsi', 'kotaProvinsi', 'kab_kota', 'daerah'],
    fallback.kotaProvinsi
  );
  const teleponEmail = pickString(
    raw,
    ['telepon_email', 'teleponEmail', 'kontak', 'email_telepon'],
    fallback.teleponEmail
  );

  // Nested or flat officials
  const pejabat = isRecord(raw.pejabat) ? raw.pejabat : raw;
  const kepalaSekolah = pickString(
    pejabat,
    ['kepala_sekolah', 'kepalaSekolah', 'penanggung_jawab', 'nama_kepala_sekolah'],
    fallback.kepalaSekolah
  );
  const nipKepalaSekolah = pickString(
    pejabat,
    ['nip_kepala_sekolah', 'niy_kepala_sekolah', 'nipKepalaSekolah', 'niy', 'nip'],
    fallback.nipKepalaSekolah
  );
  const bendaharaBosp = pickString(
    pejabat,
    ['bendahara_bosp', 'bendaharaBosp', 'bendahara'],
    fallback.bendaharaBosp
  );
  const ketuaKomite = pickString(
    pejabat,
    ['ketua_komite', 'ketuaKomite', 'komite_sekolah'],
    fallback.ketuaKomite
  );
  const tahunAnggaran = pickString(
    raw,
    ['tahun_anggaran', 'tahunAnggaran', 'tahun_perencanaan'],
    fallback.tahunAnggaran
  );

  const anggaranObj = isRecord(raw.anggaran_awal)
    ? raw.anggaran_awal
    : isRecord(raw.referensi_anggaran)
      ? raw.referensi_anggaran
      : raw;

  const siswaRaw = pickFirst(anggaranObj, [
    'jumlah_siswa_cutoff',
    'jumlah_siswa',
    'jumlahSiswaCutoff',
    'estimasi_siswa',
    'peserta_didik',
  ]);
  const tarifRaw = pickFirst(anggaranObj, [
    'tarif_satuan_siswa',
    'tarif_satuan',
    'satuan_biaya',
    'tarifSatuanSiswa',
  ]);
  const paguRaw = pickFirst(anggaranObj, [
    'pagu_bosp_reguler',
    'simulasi_pagu_bosp_reguler',
    'simulasi_pagu',
    'pagu_awal',
    'paguBospReguler',
    'pagu',
  ]);

  const jumlahSiswaCutoff =
    siswaRaw !== undefined
      ? Math.max(0, Math.round(parseNumericValue(siswaRaw, fallback.jumlahSiswaCutoff)))
      : fallback.jumlahSiswaCutoff;

  let tarifSatuanSiswa =
    tarifRaw !== undefined
      ? Math.max(0, Math.round(parseNumericValue(tarifRaw, fallback.tarifSatuanSiswa)))
      : fallback.tarifSatuanSiswa;

  let paguBospReguler =
    paguRaw !== undefined
      ? Math.max(0, Math.round(parseNumericValue(paguRaw, fallback.paguBospReguler)))
      : fallback.paguBospReguler;

  if (paguRaw === undefined && siswaRaw !== undefined) {
    paguBospReguler = jumlahSiswaCutoff * tarifSatuanSiswa;
  } else if (paguRaw !== undefined && tarifRaw === undefined && jumlahSiswaCutoff > 0) {
    tarifSatuanSiswa = Math.round(paguBospReguler / jumlahSiswaCutoff);
  }

  return {
    namaSekolah,
    npsn,
    statusSekolah,
    naunganYayasan,
    alamatSekolah,
    kotaProvinsi,
    teleponEmail,
    kepalaSekolah,
    nipKepalaSekolah,
    bendaharaBosp,
    ketuaKomite,
    tahunAnggaran,
    jumlahSiswaCutoff,
    tarifSatuanSiswa,
    paguBospReguler,
  };
}

function normalizeRaporPendidikan(
  raw: unknown,
  fallback: RaporPendidikanIndicator[]
): RaporPendidikanIndicator[] {
  if (!raw) return fallback;

  let entries: unknown[] = [];
  if (Array.isArray(raw)) {
    entries = raw;
  } else if (isRecord(raw)) {
    const nested = pickFirst(raw, [
      'indikator',
      'indikator_akar_masalah',
      'indikator_rapor',
      'daftar_indikator',
      'items',
      'data',
    ]);
    if (Array.isArray(nested)) {
      entries = nested;
    } else {
      // Object keyed by indicator name e.g. { literasi: { skor: 84.6, ... }, numerasi: ... }
      entries = Object.entries(raw)
        .filter(([key, val]) => {
          const lowerKey = key.toLowerCase();
          const looksLikeIndicator =
            lowerKey.includes('literasi') ||
            lowerKey.includes('numerasi') ||
            lowerKey.includes('karakter') ||
            lowerKey.includes('keamanan') ||
            lowerKey.includes('kebinekaan') ||
            lowerKey.includes('kebhinekaan') ||
            lowerKey.includes('kualitas') ||
            lowerKey.includes('pembelajaran');
          if (!looksLikeIndicator) return false;
          return isRecord(val) || typeof val === 'number' || typeof val === 'string';
        })
        .map(([key, val]) =>
          isRecord(val) ? { indikator: key, ...val } : { indikator: key, skor: val }
        );
    }
  }

  if (entries.length === 0) return fallback;

  const defaultCodes: Record<IndikatorPBD, string> = {
    Literasi: 'A.1',
    Numerasi: 'A.2',
    Karakter: 'A.3',
    'Kualitas Pembelajaran': 'D.1',
    'Iklim Keamanan': 'D.4',
    'Iklim Kebinekaan': 'D.8',
  };

  const normalized: RaporPendidikanIndicator[] = [];
  entries.forEach((entry, idx) => {
    if (!isRecord(entry)) return;
    const rawIndikator = pickString(entry, [
      'indikator',
      'nama_indikator',
      'dimensi',
      'nama',
      'label',
    ]);
    const indikator = normalizeIndikatorPBD(rawIndikator || entry.kode);
    const skorRaw = pickFirst(entry, [
      'skor_2026',
      'skor2026',
      'skor',
      'nilai',
      'capaian_skor',
    ]);
    const skor2026 =
      skorRaw !== undefined ? parseNumericValue(skorRaw, 75) : 75;
    const rawCapaian = pickString(entry, [
      'capaian_label',
      'capaianLabel',
      'capaian',
      'kategori',
      'predikat',
    ]).toLowerCase();
    const capaianLabel: 'Baik' | 'Sedang' | 'Kurang' = rawCapaian.includes('kurang')
      ? 'Kurang'
      : rawCapaian.includes('sedang')
        ? 'Sedang'
        : rawCapaian.includes('baik')
          ? 'Baik'
          : skor2026 >= 80
            ? 'Baik'
            : skor2026 >= 65
              ? 'Sedang'
              : 'Kurang';

    const fallbackMatch = fallback.find((f) => f.indikator === indikator);
    normalized.push({
      id: pickString(entry, ['id'], `rp-imp-${idx + 1}`),
      kode: pickString(
        entry,
        ['kode', 'kode_indikator'],
        fallbackMatch?.kode ?? defaultCodes[indikator]
      ),
      indikator,
      skor2026,
      capaianLabel,
      akarMasalah: pickString(
        entry,
        ['akar_masalah', 'akarMasalah', 'deskripsi_masalah', 'masalah'],
        fallbackMatch?.akarMasalah ?? `Evaluasi indikator ${indikator}.`
      ),
      prioritasPBD: pickString(
        entry,
        ['prioritas_pbd', 'prioritasPBD', 'rekomendasi_pbd', 'rekomendasi', 'benahi'],
        fallbackMatch?.prioritasPBD ?? `Penguatan program ${indikator}.`
      ),
    });
  });

  return normalized.length > 0 ? normalized : fallback;
}

function normalizeSisaDana(
  root: AnyRecord,
  rapatRaw: AnyRecord | undefined,
  pemetaanRaw: AnyRecord | undefined,
  fallback: SisaDanaBOSP2026
): SisaDanaBOSP2026 {
  const candidates = [
    pickFirst(root, ['sisa_dana_2026', 'sisa_dana_bosp_2026', 'sisaDana2026']),
    rapatRaw
      ? pickFirst(rapatRaw, ['sisa_dana_2026', 'sisa_dana_bosp_2026', 'sisaDana2026'])
      : undefined,
    pemetaanRaw
      ? pickFirst(pemetaanRaw, ['sisa_dana_2026', 'sisa_dana_bosp_2026', 'sisaDana2026'])
      : undefined,
  ].filter(isRecord);

  const source: AnyRecord = candidates[0] ?? {};
  // Also allow flat keys on rapatRaw or pemetaanRaw
  const mergedSource: AnyRecord = {
    ...(pemetaanRaw ?? {}),
    ...(rapatRaw ?? {}),
    ...root,
    ...source,
  };

  const sisaRaw = pickFirst(mergedSource, [
    'sisa_pagu_rekening',
    'sisaPaguRekening',
    'sisa_pagu_2026',
    'sisa_pagu',
    'sisa_dana',
    'silpa',
  ]);
  const bungaRaw = pickFirst(mergedSource, [
    'bunga_jasa_giro',
    'bungaJasaGiro',
    'jasa_giro',
    'bunga_bank',
  ]);

  const sisaPaguRekening =
    sisaRaw !== undefined
      ? Math.max(0, Math.round(parseNumericValue(sisaRaw, fallback.sisaPaguRekening)))
      : fallback.sisaPaguRekening;
  const bungaJasaGiro =
    bungaRaw !== undefined
      ? Math.max(0, Math.round(parseNumericValue(bungaRaw, fallback.bungaJasaGiro)))
      : fallback.bungaJasaGiro;

  const keteranganPelaporanDisdik = pickString(
    mergedSource,
    [
      'keterangan_pelaporan_disdik',
      'keteranganPelaporanDisdik',
      'keterangan_pelaporan',
      'keterangan_sisa_dana',
      'catatan_sisa_dana',
    ],
    sisaRaw !== undefined || bungaRaw !== undefined
      ? `Sisa pagu BOSP TA 2026 sebesar ${formatRupiah(
          sisaPaguRekening
        )} dan bunga/jasa giro bank sebesar ${formatRupiah(
          bungaJasaGiro
        )} dilaporkan ke Dinas Pendidikan Kota Bekasi dan diperhitungkan dalam RKAS BOSP TA 2027.`
      : fallback.keteranganPelaporanDisdik
  );

  const sudahDibahasDalamRapat = pickBoolean(
    mergedSource,
    ['sudah_dibahas_dalam_rapat', 'sudahDibahasDalamRapat', 'sudah_dibahas', 'disahkan'],
    true
  );

  return {
    sisaPaguRekening,
    bungaJasaGiro,
    keteranganPelaporanDisdik,
    sudahDibahasDalamRapat,
  };
}

function flattenRkasGroups(entries: unknown[]): unknown[] {
  const flat: unknown[] = [];
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    const childList = pickFirst(entry, [
      'kegiatan',
      'rincian',
      'items',
      'sub_kegiatan',
      'daftar_kegiatan',
    ]);
    if (Array.isArray(childList)) {
      const parentProgram = pickString(entry, ['program', 'nama_program', 'judul'], '');
      const parentSnp = pickFirst(entry, ['snp_code', 'snpCode', 'snp']);
      const parentKomponen = pickFirst(entry, ['komponen_bosp_id', 'komponen_bosp', 'komponen']);
      const parentIndikator = pickFirst(entry, ['indikator_pbd', 'indikatorPBD']);
      for (const child of childList) {
        if (isRecord(child)) {
          flat.push({
            ...(parentProgram && !child.program ? { program: parentProgram } : {}),
            ...(parentSnp && !child.snp_code && !child.snp ? { snp_code: parentSnp } : {}),
            ...(parentKomponen && !child.komponen_bosp_id && !child.komponen_bosp
              ? { komponen_bosp: parentKomponen }
              : {}),
            ...(parentIndikator && !child.indikator_pbd && !child.indikatorPBD
              ? { indikator_pbd: parentIndikator }
              : {}),
            ...child,
          });
        }
      }
    } else {
      flat.push(entry);
    }
  }
  return flat;
}

function normalizeRkasItems(
  raw: unknown,
  defaultProposer: string,
  fallback: RkasItem[]
): RkasItem[] {
  if (!raw) return fallback;

  let rows: unknown[] = [];
  if (Array.isArray(raw)) {
    rows = flattenRkasGroups(raw);
  } else if (isRecord(raw)) {
    const nested = pickFirst(raw, [
      'rincian_rkas',
      'rincian_kegiatan',
      'daftar_kegiatan',
      'daftar_belanja',
      'daftar_program',
      'program_belanja',
      'alokasi_belanja',
      'rincian_program',
      'kegiatan_rkas',
      'rincian',
      'items',
      'kegiatan',
      'data',
    ]);
    if (Array.isArray(nested)) {
      rows = flattenRkasGroups(nested);
    } else {
      // Check if keyed by categories/groups of arrays
      for (const val of Object.values(raw)) {
        if (Array.isArray(val)) rows.push(...flattenRkasGroups(val));
      }
    }
  }

  if (rows.length === 0) return fallback;

  const items: RkasItem[] = [];
  rows.forEach((row, idx) => {
    if (!isRecord(row)) return;
    const program = pickString(
      row,
      ['program', 'nama_program', 'kegiatan_utama', 'sub_kegiatan'],
      ''
    );
    const uraian = pickString(
      row,
      ['uraian', 'uraian_kegiatan', 'kegiatan', 'deskripsi', 'belanja', 'nama_barang'],
      program
    );
    if (!program && !uraian) return;

    const hint = `${program} ${uraian}`;
    const indikatorRaw = pickFirst(row, [
      'indikator_pbd',
      'indikatorPBD',
      'akar_masalah',
      'dimensi_pbd',
      'indikator_rapor',
    ]);
    const snpRaw = pickFirst(row, ['snp_code', 'snpCode', 'snp', 'standar_nasional']);
    const komponenRaw = pickFirst(row, [
      'komponen_bosp_id',
      'komponenBOSPId',
      'komponen_bosp',
      'kode_komponen',
      'komponen',
    ]);
    const kategoriRaw = pickFirst(row, [
      'kategori_belanja',
      'kategoriBelanja',
      'kategori',
      'jenis_belanja',
    ]);

    const komponenBOSPId = normalizeKomponenBOSPId(komponenRaw, hint);
    const kategoriBelanja = normalizeKategoriBelanja(
      kategoriRaw,
      komponenBOSPId,
      hint
    );

    const volRaw = pickFirst(row, ['volume', 'qty', 'jumlah', 'vol']);
    const volume = Math.max(1, parseNumericValue(volRaw, 1));
    const hargaRaw = pickFirst(row, [
      'harga_satuan',
      'hargaSatuan',
      'harga',
      'tarif',
      'biaya_satuan',
    ]);
    const totalRaw = pickFirst(row, ['total', 'jumlah_harga', 'pagu', 'subtotal', 'anggaran']);

    let hargaSatuan =
      hargaRaw !== undefined ? Math.max(0, Math.round(parseNumericValue(hargaRaw, 0))) : 0;
    if (hargaRaw === undefined && totalRaw !== undefined) {
      const totalVal = Math.max(0, parseNumericValue(totalRaw, 0));
      hargaSatuan = Math.round(totalVal / volume);
    }

    const arkasSchedRaw = isRecord(row.arkasSchedule)
      ? row.arkasSchedule
      : isRecord(row.arkas_schedule)
        ? row.arkas_schedule
        : undefined;
    const rawMode = arkasSchedRaw ? pickString(arkasSchedRaw, ['mode'], '') : '';
    const arkasSchedule: ArkasScheduleConfig | undefined =
      rawMode === 'tahap1' ||
      rawMode === 'tahap2' ||
      rawMode === 'split' ||
      rawMode === 'auto'
        ? {
            mode: rawMode as ArkasScheduleConfig['mode'],
            ...(arkasSchedRaw?.tahap1Month !== undefined
              ? { tahap1Month: Number(arkasSchedRaw.tahap1Month) || 3 }
              : {}),
            ...(arkasSchedRaw?.tahap2Month !== undefined
              ? { tahap2Month: Number(arkasSchedRaw.tahap2Month) || 7 }
              : {}),
            ...(arkasSchedRaw?.tahap1Qty !== undefined
              ? { tahap1Qty: Math.max(0, Math.round(Number(arkasSchedRaw.tahap1Qty) || 0)) }
              : {}),
          }
        : undefined;

    items.push({
      id: pickString(row, ['id'], `rk-imp-${idx + 1}`),
      program: program || uraian,
      uraian: uraian || program,
      indikatorPBD: normalizeIndikatorPBD(indikatorRaw ?? hint),
      snpCode: normalizeSnpCode(snpRaw, hint),
      komponenBOSPId,
      kategoriBelanja,
      volume,
      satuan: pickString(row, ['satuan', 'unit'], 'Paket'),
      hargaSatuan,
      pengusul: pickString(row, ['pengusul', 'penanggung_jawab', 'pic'], defaultProposer),
      catatan: pickString(row, ['catatan', 'keterangan', 'justifikasi'], ''),
      ...(arkasSchedule ? { arkasSchedule } : {}),
    });
  });

  return items.length > 0 ? items : fallback;
}

function normalizeParticipantsAndStaff(
  rapatRaw: AnyRecord | undefined,
  school: SchoolProfile,
  notulisNama: string,
  fallbackParticipants: MeetingParticipant[],
  fallbackStaff: StaffMember[]
): {
  participants: MeetingParticipant[];
  staff: StaffMember[];
  notulisId: string;
  notulisNama: string;
} {
  let participants = fallbackParticipants;
  const rawParticipants = rapatRaw
    ? pickFirst(rapatRaw, [
        'daftar_peserta',
        'peserta_rapat',
        'peserta',
        'daftar_hadir',
        'participants',
      ])
    : undefined;

  if (Array.isArray(rawParticipants) && rawParticipants.length > 0) {
    const parsed: MeetingParticipant[] = [];
    rawParticipants.forEach((entry, idx) => {
      if (typeof entry === 'string' && entry.trim()) {
        const nama = entry.trim();
        parsed.push({
          id: `p-imp-${idx + 1}`,
          nama,
          jabatan: 'Peserta Rapat RKAS',
          unsur: normalizeUnsurPeserta('', nama),
          hadir: true,
          ditandatangani: true,
        });
        return;
      }
      if (!isRecord(entry)) return;
      const nama = pickString(entry, ['nama', 'nama_lengkap', 'name']);
      if (!nama) return;
      const jabatan = pickString(entry, ['jabatan', 'peran', 'role'], 'Peserta Rapat');
      const unsur = normalizeUnsurPeserta(
        pickFirst(entry, ['unsur', 'kategori']),
        jabatan
      );
      parsed.push({
        id: pickString(entry, ['id'], `p-imp-${idx + 1}`),
        nama,
        jabatan,
        unsur,
        hadir: pickBoolean(entry, ['hadir', 'kehadiran'], true),
        ditandatangani: pickBoolean(entry, ['ditandatangani', 'ttd'], true),
      });
    });
    if (parsed.length > 0) {
      participants = parsed;
    }
  }

  // Build / synchronize staff list so Notulis dropdown always contains imported Notulis & school officials
  const staffMap = new Map<string, StaffMember>();
  const addStaffIfMissing = (member: StaffMember) => {
    const key = member.nama.trim().toLowerCase();
    if (!key) return;
    if (!staffMap.has(key)) {
      staffMap.set(key, member);
    }
  };

  addStaffIfMissing({
    id: 'st-kepsek',
    nama: school.kepalaSekolah,
    jabatan: 'Kepala Sekolah',
    unsur: 'Kepala Sekolah',
    isBendahara: false,
  });

  addStaffIfMissing({
    id: 'st-bendahara',
    nama: school.bendaharaBosp,
    jabatan: 'Bendahara BOSP',
    unsur: 'Bendahara BOSP',
    isBendahara: true,
  });

  // Add participants who represent Guru/Tendik/Kepala Sekolah/Bendahara
  participants.forEach((p, idx) => {
    if (p.unsur === 'Ketua Komite Sekolah' || p.unsur === 'Perwakilan Yayasan') {
      return;
    }
    const staffUnsur: StaffMember['unsur'] =
      p.unsur === 'Kepala Sekolah'
        ? 'Kepala Sekolah'
        : p.unsur === 'Bendahara BOSP'
          ? 'Bendahara BOSP'
          : p.unsur === 'Tendik'
            ? 'Tendik'
            : 'Guru';
    addStaffIfMissing({
      id: `st-part-${idx + 1}`,
      nama: p.nama,
      jabatan: p.jabatan,
      unsur: staffUnsur,
      isBendahara: staffUnsur === 'Bendahara BOSP',
    });
  });

  // Ensure imported Notulis is present in staff list
  const cleanedNotulisName = notulisNama.trim();
  let resolvedNotulisId = 'st-notulis';
  let resolvedNotulisName = cleanedNotulisName;

  if (cleanedNotulisName) {
    const existingKey = cleanedNotulisName.toLowerCase();
    const existing = staffMap.get(existingKey);
    if (existing) {
      resolvedNotulisId = existing.id;
      resolvedNotulisName = existing.nama;
    } else {
      const isBendaharaName =
        cleanedNotulisName.toLowerCase() === school.bendaharaBosp.toLowerCase();
      const member: StaffMember = {
        id: 'st-notulis',
        nama: cleanedNotulisName,
        jabatan: isBendaharaName ? 'Bendahara BOSP' : 'Guru / Notulis Rapat RKAS',
        unsur: isBendaharaName ? 'Bendahara BOSP' : 'Guru',
        isBendahara: isBendaharaName,
      };
      staffMap.set(existingKey, member);
      resolvedNotulisId = member.id;
    }
  } else {
    // Fallback to first Guru in participants or fallbackStaff
    const firstGuru =
      Array.from(staffMap.values()).find((s) => s.unsur === 'Guru' && !s.isBendahara) ??
      fallbackStaff.find((s) => s.unsur === 'Guru' && !s.isBendahara);
    if (firstGuru) {
      addStaffIfMissing(firstGuru);
      resolvedNotulisId = firstGuru.id;
      resolvedNotulisName = firstGuru.nama;
    }
  }

  // Keep remaining default staff if needed so dropdown always has rich options
  for (const s of fallbackStaff) {
    if (s.unsur === 'Guru' || s.unsur === 'Tendik') {
      addStaffIfMissing(s);
    }
  }

  return {
    participants,
    staff: Array.from(staffMap.values()),
    notulisId: resolvedNotulisId,
    notulisNama: resolvedNotulisName,
  };
}

function buildSynthesizedNotulenAgendas(state: AppState): NotulenAgenda[] {
  const summary = computeRkasSummary(state);
  const raporHighlights = state.raporPendidikan
    .map((r) => `${r.indikator} ${r.skor2026} (${r.capaianLabel})`)
    .join(', ');
  const focusIndicators = state.raporPendidikan
    .filter((r) => r.capaianLabel !== 'Baik' || r.skor2026 < 80)
    .map((r) => r.indikator);
  const focusText =
    focusIndicators.length > 0
      ? focusIndicators.join(' dan ')
      : state.raporPendidikan.slice(0, 2).map((r) => r.indikator).join(' dan ');

  const totalSisa =
    state.sisaDana2026.sisaPaguRekening + state.sisaDana2026.bungaJasaGiro;
  const isPerdanaNihil = totalSisa === 0;

  return [
    {
      id: 'ag-1',
      nomorAgenda: 1,
      judulAgenda: 'Pembukaan dan Evaluasi Capaian Rapor Pendidikan 2026 (PBD)',
      penanggungJawab: 'Kepala Sekolah & Perwakilan Guru',
      dataBlock: `Capaian Rapor Pendidikan ${state.school.namaSekolah} menunjukkan: ${raporHighlights || '6 indikator Rapor Pendidikan telah dievaluasi'}.`,
      usulanBlock: `Perwakilan Guru dan Wakasek Kurikulum mengusulkan penguatan program prioritas pada ${focusText || 'peningkatan mutu pembelajaran'} melalui rincian kegiatan RKAS ${state.school.tahunAnggaran}.`,
      keputusanBlock: `Forum menyepakati penetapan ${focusText || 'indikator prioritas PBD'} sebagai fokus utama Perencanaan Berbasis Data (PBD) dalam penyusunan RKAS BOSP ${state.school.tahunAnggaran}.`,
    },
    {
      id: 'ag-2',
      nomorAgenda: 2,
      judulAgenda: isPerdanaNihil
        ? 'Penetapan Status Penerima BOSP Pertama Kali TA 2027 & Nihil Sisa Dana BOSP TA 2026'
        : 'Laporan Realisasi dan Pengesahan Sisa Dana BOSP TA 2026 (Dinas Pendidikan)',
      penanggungJawab: 'Bendahara BOSP',
      dataBlock: isPerdanaNihil
        ? `${state.school.namaSekolah} berstatus sebagai Penerima BOSP Pertama Kali TA 2027 (Sisa Dana BOSP TA 2026: Nihil / Rp 0 dan Jasa Giro: Rp 0). Rekening Giro Satuan Pendidikan atas nama ${state.school.namaSekolah} didaftarkan ke Dinas Pendidikan Kota Bekasi.`
        : `Rekonsiliasi rekening BOSP mencatat sisa pagu TA 2026 sebesar ${formatRupiah(
            state.sisaDana2026.sisaPaguRekening
          )} dan bunga/jasa giro bank sebesar ${formatRupiah(
            state.sisaDana2026.bungaJasaGiro
          )} sehingga total Sisa Dana BOSP TA 2026 berjumlah ${formatRupiah(totalSisa)}.`,
      usulanBlock: isPerdanaNihil
        ? 'Bendahara BOSP dan Tata Usaha mengusulkan pencatatan resmi status Penerima BOSP Perdana TA 2027 (Nihil / Rp 0) dalam Berita Acara serta sinkronisasi Rekening Giro Satuan Pendidikan ke Dinas Pendidikan Kota Bekasi.'
        : 'Bendahara BOSP dan Tata Usaha mengusulkan agar seluruh sisa dana dan jasa giro tersebut dilaporkan ke Dinas Pendidikan Kota Bekasi dan diintegrasikan ke dalam ketersediaan anggaran RKAS BOSP TA 2027.',
      keputusanBlock: isPerdanaNihil
        ? `Rapat mengesahkan status ${state.school.namaSekolah} sebagai Penerima BOSP Pertama Kali TA 2027 dengan Sisa Dana BOSP TA 2026: Nihil / Rp 0, sehingga total sumber dana RKAS BOSP TA 2027 murni berasal dari Pagu BOSP Reguler TA 2027.`
        : `Rapat mengesahkan laporan Sisa Dana BOSP TA 2026 sebesar ${formatRupiah(
            totalSisa
          )} (termasuk jasa giro ${formatRupiah(
            state.sisaDana2026.bungaJasaGiro
          )}) untuk dilaporkan ke Dinas Pendidikan Kota Bekasi dan diperhitungkan dalam total dana RKAS TA 2027.`,
    },
    {
      id: 'ag-3',
      nomorAgenda: 3,
      judulAgenda:
        'Pembahasan Rincian Program, Kepatuhan Juknis, dan Penetapan Pagu RKAS BOSP TA 2027',
      penanggungJawab: 'Kepala Sekolah, Komite Sekolah & Yayasan',
      dataBlock: `Berdasarkan sinkronisasi Dapodik sebelum batas cut-off ${state.school.jumlahSiswaCutoff} peserta didik (satuan biaya ${formatRupiah(
        state.school.tarifSatuanSiswa
      )}/siswa), pagu BOSP Reguler ${state.school.tahunAnggaran} adalah ${formatRupiah(
        summary.totalPaguReguler
      )} (${
        isPerdanaNihil
          ? 'Penerima BOSP Pertama Kali TA 2027, Sisa Dana 2026: Nihil / Rp 0'
          : `Sisa Dana 2026: ${formatRupiah(summary.totalSisaDana2026)}`
      }) sehingga total dana tersedia ${formatRupiah(
        summary.totalDanaTersedia
      )}. Alokasi Honorarium Non-ASN tercatat ${formatRupiah(
        summary.honorariumTotal
      )} (${summary.honorariumPercent.toFixed(1)}% dari pagu reguler).`,
      usulanBlock: `Peserta rapat menelaah ${state.rkasItems.length} kegiatan RKAS meliputi buku teks/nonteks (${formatRupiah(
        summary.bukuTotal
      )}), pemeliharaan sarpras & asesmen (${formatRupiah(
        summary.sarprasAsesmenTotal
      )}), operasional pembelajaran (${formatRupiah(
        summary.operasionalTotal
      )}), serta honorarium Non-ASN (${formatRupiah(summary.honorariumTotal)}).`,
      keputusanBlock: `Rapat secara mufakat menetapkan RKAS BOSP ${state.school.tahunAnggaran} ${state.school.namaSekolah} sebesar ${formatRupiah(
        summary.totalBelanjaRkas
      )} telah sesuai Juknis BOSP terbaru dan disetujui untuk diinput ke aplikasi ARKAS 4 sebelum Januari 2027.`,
    },
  ];
}

function normalizeNotulenAgendas(
  rapatRaw: AnyRecord | undefined,
  stateAfterRkas: AppState
): NotulenAgenda[] {
  const rawNotulen = rapatRaw
    ? pickFirst(rapatRaw, ['notulen', 'agenda_notulen', 'notulen_agendas', 'notulenAgendas'])
    : undefined;

  if (Array.isArray(rawNotulen) && rawNotulen.length > 0) {
    const mapped: NotulenAgenda[] = [];
    rawNotulen.forEach((entry, idx) => {
      if (!isRecord(entry)) return;
      const judulAgenda = pickString(
        entry,
        ['judul_agenda', 'judulAgenda', 'judul', 'agenda'],
        `Agenda ${idx + 1}`
      );
      mapped.push({
        id: pickString(entry, ['id'], `ag-imp-${idx + 1}`),
        nomorAgenda: Math.max(
          1,
          Math.round(
            parseNumericValue(
              pickFirst(entry, ['nomor_agenda', 'nomorAgenda', 'no']),
              idx + 1
            )
          )
        ),
        judulAgenda,
        penanggungJawab: pickString(
          entry,
          ['penanggung_jawab', 'penanggungJawab', 'pic'],
          'Pimpinan Rapat & Notulis'
        ),
        dataBlock: pickString(entry, ['data', 'data_block', 'dataBlock'], ''),
        usulanBlock: pickString(entry, ['usulan', 'usulan_block', 'usulanBlock'], ''),
        keputusanBlock: pickString(
          entry,
          ['keputusan', 'keputusan_block', 'keputusanBlock'],
          ''
        ),
      });
    });
    if (mapped.length > 0) return mapped;
  }

  return buildSynthesizedNotulenAgendas(stateAfterRkas);
}

function importIndonesianSchema(parsed: AnyRecord): AppState {
  const defaults = createDefaultAppState();

  const school = normalizeSchoolProfile(parsed.profil_sekolah, defaults.school);
  const rapatRaw = isRecord(parsed.data_rapat_rkas)
    ? parsed.data_rapat_rkas
    : undefined;
  const pemetaanObj = isRecord(parsed.pemetaan_rkas_bosp_2027)
    ? parsed.pemetaan_rkas_bosp_2027
    : undefined;

  const rawNotulisField = rapatRaw
    ? pickFirst(rapatRaw, ['notulis', 'notulis_rapat', 'notulisNama'])
    : undefined;
  const notulisNamaRaw = isRecord(rawNotulisField)
    ? pickString(rawNotulisField, ['nama', 'name'], defaults.meeting.notulisNama)
    : typeof rawNotulisField === 'string' && rawNotulisField.trim()
      ? rawNotulisField.trim()
      : defaults.meeting.notulisNama;

  const {
    participants,
    staff,
    notulisId,
    notulisNama,
  } = normalizeParticipantsAndStaff(
    rapatRaw,
    school,
    notulisNamaRaw,
    defaults.participants,
    defaults.staff
  );

  const timeParsed = rapatRaw
    ? parseTimeRange(
        pickFirst(rapatRaw, ['waktu_rapat', 'waktu', 'jam']),
        defaults.meeting.waktuMulai,
        defaults.meeting.waktuSelesai
      )
    : {
        waktuMulai: defaults.meeting.waktuMulai,
        waktuSelesai: defaults.meeting.waktuSelesai,
      };

  const meeting: MeetingMetadata = rapatRaw
    ? {
        nomorUndangan: pickString(
          rapatRaw,
          ['nomor_undangan', 'nomor_surat_undangan', 'nomorUndangan'],
          defaults.meeting.nomorUndangan
        ),
        tanggalUndangan: parseDateToIso(
          pickFirst(rapatRaw, ['tanggal_undangan', 'tanggal_surat_undangan', 'tanggalUndangan']),
          defaults.meeting.tanggalUndangan
        ),
        lampiranUndangan: pickString(
          rapatRaw,
          ['lampiran_undangan', 'lampiran', 'lampiranUndangan'],
          defaults.meeting.lampiranUndangan
        ),
        perihalUndangan: pickString(
          rapatRaw,
          ['perihal_undangan', 'perihal', 'perihalUndangan'],
          defaults.meeting.perihalUndangan
        ),
        nomorBeritaAcara: pickString(
          rapatRaw,
          ['nomor_berita_acara', 'nomor_ba', 'nomorBeritaAcara'],
          defaults.meeting.nomorBeritaAcara
        ),
        hariTanggalRapat: parseDateToIso(
          pickFirst(rapatRaw, [
            'hari_tanggal_rapat',
            'tanggal_rapat',
            'tanggal_pelaksanaan',
            'hariTanggalRapat',
          ]),
          defaults.meeting.hariTanggalRapat
        ),
        waktuMulai: pickString(
          rapatRaw,
          ['waktu_mulai', 'jam_mulai', 'waktuMulai'],
          timeParsed.waktuMulai
        ),
        waktuSelesai: pickString(
          rapatRaw,
          ['waktu_selesai', 'jam_selesai', 'waktuSelesai'],
          timeParsed.waktuSelesai
        ),
        tempatRapat: pickString(
          rapatRaw,
          ['tempat_rapat', 'tempat', 'lokasi', 'tempatRapat'],
          `Ruang Rapat ${school.namaSekolah}`
        ),
        pimpinanRapat: pickString(
          rapatRaw,
          ['pimpinan_rapat', 'pimpinan', 'pimpinanRapat'],
          school.kepalaSekolah
        ),
        notulisId,
        notulisNama,
        catatanPembukaanUndangan: pickString(
          rapatRaw,
          ['catatan_pembukaan_undangan', 'catatan_pembukaan', 'catatanPembukaanUndangan'],
          defaults.meeting.catatanPembukaanUndangan
        ),
      }
    : {
        ...defaults.meeting,
        pimpinanRapat: school.kepalaSekolah,
        notulisId,
        notulisNama,
      };

  const raporPendidikan = normalizeRaporPendidikan(
    parsed.rapor_pendidikan,
    defaults.raporPendidikan
  );

  const sisaDana2026 = normalizeSisaDana(
    parsed,
    rapatRaw,
    pemetaanObj,
    defaults.sisaDana2026
  );

  const rkasItems = normalizeRkasItems(
    parsed.pemetaan_rkas_bosp_2027,
    notulisNama || school.kepalaSekolah,
    defaults.rkasItems
  );

  const rawStrategicPlan = pickFirst(parsed, [
    'strategicPlan',
    'strategic_plan',
    'rencana_strategis',
  ]);

  const nextState: AppState = {
    ...defaults,
    school,
    staff,
    meeting,
    participants,
    raporPendidikan,
    sisaDana2026,
    rkasItems,
    strategicPlan: mergeStrategicPlan(
      isRecord(rawStrategicPlan)
        ? (rawStrategicPlan as Partial<StrategicPlanProfile>)
        : undefined
    ),
    realisasiReport: mergeRealisasiReport(undefined, { school, sisaDana2026 }),
    lastUpdated: new Date().toISOString(),
  };

  nextState.notulenAgendas = normalizeNotulenAgendas(rapatRaw, nextState);
  return nextState;
}

export function isIndonesianRkasSchema(parsed: unknown): parsed is AnyRecord {
  if (!isRecord(parsed)) return false;
  return (
    'profil_sekolah' in parsed ||
    'data_rapat_rkas' in parsed ||
    'rapor_pendidikan' in parsed ||
    'pemetaan_rkas_bosp_2027' in parsed
  );
}

export function parseAndNormalizeImportedJson(rawText: string): AppState {
  const parsed = JSON.parse(rawText) as unknown;
  if (!isRecord(parsed)) {
    throw new Error(
      'Format file JSON tidak valid. Pastikan file berisi objek JSON.'
    );
  }

  // 1. Format Skema Terstruktur Indonesia ("profil_sekolah", "data_rapat_rkas", "rapor_pendidikan", "pemetaan_rkas_bosp_2027")
  if (isIndonesianRkasSchema(parsed)) {
    return importIndonesianSchema(parsed);
  }

  // 2. Format Backup Internal AppState SIM-BOSP ALSIX
  const appParsed = parsed as Partial<AppState>;
  if (
    !appParsed.school?.namaSekolah ||
    !Array.isArray(appParsed.rkasItems) ||
    !Array.isArray(appParsed.participants)
  ) {
    throw new Error(
      'Format file JSON tidak dikenali. Gunakan backup JSON SIM-BOSP ALSIX atau JSON terstruktur dengan kunci "profil_sekolah", "data_rapat_rkas", "rapor_pendidikan", dan "pemetaan_rkas_bosp_2027".'
    );
  }

  const defaults = createDefaultAppState();
  return {
    ...defaults,
    ...appParsed,
    school: { ...defaults.school, ...appParsed.school },
    meeting: { ...defaults.meeting, ...appParsed.meeting },
    sisaDana2026: { ...defaults.sisaDana2026, ...appParsed.sisaDana2026 },
    manualChecklist: {
      ...defaults.manualChecklist,
      ...appParsed.manualChecklist,
    },
    staff: Array.isArray(appParsed.staff) ? appParsed.staff : defaults.staff,
    raporPendidikan: Array.isArray(appParsed.raporPendidikan)
      ? appParsed.raporPendidikan
      : defaults.raporPendidikan,
    notulenAgendas: Array.isArray(appParsed.notulenAgendas)
      ? appParsed.notulenAgendas
      : defaults.notulenAgendas,
    calendarMilestones: Array.isArray(appParsed.calendarMilestones)
      ? appParsed.calendarMilestones
      : defaults.calendarMilestones,
    strategicPlan: mergeStrategicPlan(appParsed.strategicPlan),
    realisasiReport: mergeRealisasiReport(appParsed.realisasiReport, {
      school: { ...defaults.school, ...appParsed.school },
      sisaDana2026: { ...defaults.sisaDana2026, ...appParsed.sisaDana2026 },
    }),
    lastUpdated: new Date().toISOString(),
  };
}
