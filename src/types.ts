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
  | 'settings';

export type DocumentTabId =
  | 'undangan'
  | 'daftar-hadir'
  | 'notulen'
  | 'berita-acara'
  | 'rkas-2027'
  | 'kertas-kerja-arkas';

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
