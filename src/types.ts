export type UserRole = 'admin' | 'viewer';

export interface UserSession {
  username: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  institution: string;
  avatarLetter: string;
  loggedInAt: string;
}

export type ModuleId =
  | 'dashboard'
  | 'master'
  | 'documents'
  | 'ai-assistant'
  | 'audit'
  | 'reporting'
  | 'settings';

export type DocumentTabId =
  | 'undangan'
  | 'daftar-hadir'
  | 'notulen'
  | 'berita-acara'
  | 'rkas-2027'
  | 'kertas-kerja-arkas'
  | 'rkt-2027'
  | 'rkjm-2027-2030';

export type IndikatorPBD =
  | 'Literasi'
  | 'Numerasi'
  | 'Karakter'
  | 'Iklim Keamanan'
  | 'Iklim Kebinekaan'
  | 'Kualitas Pembelajaran';

export type KategoriBelanja =
  | 'Honorarium Non-ASN'
  | 'Buku Teks/Nonteks'
  | 'Pemeliharaan Sarpras & Asesmen'
  | 'Operasional & Pembelajaran';

export type UnsurPeserta =
  | 'Kepala Sekolah'
  | 'Ketua Komite Sekolah'
  | 'Bendahara BOSP'
  | 'Perwakilan Guru'
  | 'Tendik'
  | 'Perwakilan Yayasan';

export interface SchoolProfile {
  namaSekolah: string;
  npsn: string;
  statusSekolah: string;
  naunganYayasan: string;
  alamatSekolah: string;
  kotaProvinsi: string;
  teleponEmail: string;
  kepalaSekolah: string;
  nipKepalaSekolah: string;
  bendaharaBosp: string;
  ketuaKomite: string;
  tahunAnggaran: string;
  jumlahSiswaCutoff: number;
  tarifSatuanSiswa: number;
  paguBospReguler: number;
  perwakilanYwam?: string;
  jabatanPerwakilanYwam?: string;
}

export interface StaffMember {
  id: string;
  nama: string;
  jabatan: string;
  unsur: 'Guru' | 'Tendik' | 'Kepala Sekolah' | 'Bendahara BOSP';
  isBendahara: boolean;
}

export interface MeetingParticipant {
  id: string;
  nama: string;
  jabatan: string;
  unsur: UnsurPeserta;
  hadir: boolean;
  ditandatangani: boolean;
}

export interface MeetingMetadata {
  nomorUndangan: string;
  tanggalUndangan: string; // YYYY-MM-DD
  lampiranUndangan: string;
  perihalUndangan: string;
  nomorBeritaAcara: string;
  hariTanggalRapat: string; // YYYY-MM-DD
  waktuMulai: string;
  waktuSelesai: string;
  tempatRapat: string;
  pimpinanRapat: string;
  notulisId: string;
  notulisNama: string;
  catatanPembukaanUndangan: string;
}

export interface RaporPendidikanIndicator {
  id: string;
  kode: string;
  indikator: IndikatorPBD;
  skor2026: number;
  capaianLabel: 'Baik' | 'Sedang' | 'Kurang';
  akarMasalah: string;
  prioritasPBD: string;
}

export interface SisaDanaBOSP2026 {
  sisaPaguRekening: number;
  bungaJasaGiro: number;
  keteranganPelaporanDisdik: string;
  sudahDibahasDalamRapat: boolean;
}

export interface ArkasScheduleConfig {
  mode: 'auto' | 'tahap1' | 'tahap2' | 'split';
  tahap1Month?: number; // 1..6 (Januari–Juni)
  tahap2Month?: number; // 7..12 (Juli–Desember)
  tahap1Qty?: number; // 0..volume when mode === 'split'
  lockMonthly?: boolean; // keep automatic monthly split locked against auto-rebalance
}

export interface RkasItem {
  id: string;
  program: string;
  uraian: string;
  indikatorPBD: IndikatorPBD;
  snpCode: string;
  komponenBOSPId: number;
  kategoriBelanja: KategoriBelanja;
  volume: number;
  satuan: string;
  hargaSatuan: number;
  pengusul: string;
  catatan: string;
  kodeKegiatan?: string;
  kodeRekening?: string;
  arkasSchedule?: ArkasScheduleConfig;
}

export interface NotulenAgenda {
  id: string;
  nomorAgenda: number;
  judulAgenda: string;
  penanggungJawab: string;
  dataBlock: string;
  usulanBlock: string;
  keputusanBlock: string;
}

export interface CalendarMilestone {
  id: string;
  tahap: string;
  periode: string;
  judul: string;
  deskripsi: string;
  penanggungJawab: string;
  status: 'selesai' | 'berjalan' | 'belum';
}

export interface ChecklistManualConfirmation {
  daftarHadirDitandatanganiFisik: boolean;
  lampiranArkas4Dicek: boolean;
  arsipFisikDisiapkan: boolean;
  dapodikSinkronCutoff: boolean;
  rekeningGiroAktif: boolean;
  skTimBospTerbit: boolean;
  rapatPerdanaYwamTerlaksana: boolean;
  akunSiplahArkasCoretaxAktif: boolean;
  cmsGiroSpesimenAktif: boolean;
  baPemisahanDanaYwam: boolean;
  labelKibStempelMeteraiSiap: boolean;
  papanTransparansiLabTkaSiap: boolean;
}

export interface SwotAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface RkjmSnpRoadmapItem {
  snpCode: string;
  snpName: string;
  baseline2026: string;
  target2027: string;
  target2028: string;
  target2029: string;
  target2030: string;
  penanggungJawab: string;
  proyeksiBosp2028: number;
  proyeksiBosp2029: number;
  proyeksiBosp2030: number;
}

export interface NonBospProgramItem {
  id: string;
  namaProgram: string;
  snpCode: string;
  sumberDana:
    | 'YWAM (Yayasan)'
    | 'Jammiyah / Komite'
    | 'Partisipasi Orang Tua / Mandiri';
  sasaran: string;
  anggaran2027: number;
  anggaran2028: number;
  anggaran2029: number;
  anggaran2030: number;
  alasanNonBosp: string;
}

export interface StrategicPlanProfile {
  nomorSkRkt: string;
  nomorSkRkjm: string;
  tanggalPenetapanRkt: string;
  periodeRkjm: string;
  namaPengawasPembina: string;
  nipPengawasPembina: string;
  namaPenelaahYpi: string;
  nipPenelaahYpi: string;
  namaKepalaDirdikdasmenYpi: string;
  nipKepalaDirdikdasmenYpi: string;
  namaKetuaYayasan: string;
  visiYpi: string;
  misiYpi: string[];
  visiSekolah: string;
  sloganSekolah: string;
  taglineSekolah: string;
  maknaSigap: Array<{
    huruf: string;
    dimensi: string;
    deskripsi: string;
  }>;
  misiSekolah: string[];
  tujuanJangkaPendek: string[];
  tujuanJangkaPanjang: string[];
  profilKspRingkas: {
    kurikulumIntegrasi: string;
    jumlahRombel: number;
    jumlahGuruS1: number;
    jumlahGuruS2: number;
    jumlahTendik: number;
    luasTanahM2: number;
    luasBangunanM2: number;
    wellbeingScore: number;
    rasioPerangkatDigital: string;
    catatanPrestasi: string;
  };
  swot: SwotAnalysis;
  kemitraanStrategis: Array<{
    mitra: string;
    peran: string;
  }>;
  roadmapSnp: RkjmSnpRoadmapItem[];
  nonBospPrograms: NonBospProgramItem[];
}

export type RealisasiTaxStatus =
  | 'Lunas Setor (NTPN)'
  | 'Wajib Setor'
  | 'Bebas Pajak / SIPLah PMK 58';

export interface RealisasiEntry {
  id: string;
  rkasItemId?: string;
  komponenBOSPId: number;
  snpCode: string;
  kodeRekening: string;
  tanggal: string; // YYYY-MM-DD
  bulan: number; // 1..12
  tahap: 1 | 2;
  uraian: string;
  rekanan: string;
  nomorBukti: string;
  jumlahRealisasi: number;
  ppnDipungut: number;
  pphDipungut: number;
  statusPajak: RealisasiTaxStatus;
  ntpn?: string;
  kelengkapanSpj: boolean;
  status: 'terealisasi' | 'proses';
}

export interface RealisasiReportState {
  nomorSptjmTahap1: string;
  nomorSptjmTahap2: string;
  tanggalSptjmTahap1: string;
  tanggalSptjmTahap2: string;
  danaDiterimaTahap1: number;
  danaDiterimaTahap2: number;
  bungaJasaGiroBerjalan: number;
  pajakJasaGiroSetor: number;
  entries: RealisasiEntry[];
  checklistDoneIds: string[];
}

export interface AppState {
  school: SchoolProfile;
  staff: StaffMember[];
  meeting: MeetingMetadata;
  participants: MeetingParticipant[];
  raporPendidikan: RaporPendidikanIndicator[];
  sisaDana2026: SisaDanaBOSP2026;
  rkasItems: RkasItem[];
  notulenAgendas: NotulenAgenda[];
  calendarMilestones: CalendarMilestone[];
  manualChecklist: ChecklistManualConfirmation;
  strategicPlan?: StrategicPlanProfile;
  realisasiReport?: RealisasiReportState;
  lastUpdated: string;
}

export interface ValidationAlert {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  targetModule: ModuleId;
}

export type DocumentReadinessStatus =
  | 'Belum Dibuat'
  | 'Draf'
  | 'Sinkron & Siap Cetak';

export interface DocumentStatusInfo {
  id: DocumentTabId;
  title: string;
  pic: string;
  status: DocumentReadinessStatus;
  detail: string;
}

export interface AuditCheckItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
  isAuto: boolean;
  fixModule: ModuleId;
}
