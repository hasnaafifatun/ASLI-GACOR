export type PageId =
  | 'pengawasan-reguler'
  | 'audit-kinerja'
  | 'ppg-pustaka'
  | 'ppg-risiko'
  | 'ppg-dashboard'
  | 'ppg-evaluasi'
  | 'ppg-monev'
  | 'ppg-laporan';

export type UserRole =
  | 'Evaluator (UPG Tingkat 2)'
  | 'Evaluator (UPG Pusat)'
  | 'Evaluatan (satker)';

export type UpgLevel = 'UPG Tingkat 1' | 'UPG Tingkat 2' | 'UPG Tingkat 3';

export type ProsesBisnisCategory =
  | 'Administrasi Umum'
  | 'Administrasi Perkara'
  | 'Manajemen Peradilan'
  | 'Pengawasan';

export interface NonMandatoryControlOption {
  nama: string;
  buktiDukung: string;
}

export interface UnifiedRiskItem {
  kodeRisiko: string; // e.g. 'R.01' .. 'R.58'
  prosesBisnis: ProsesBisnisCategory;
  subproses: string;
  lingkupSatker: string; // e.g. 'Semua Satker', 'Pidana/Militer', 'TUN', 'Niaga'
  peristiwaRisiko: string;
  deskripsi: string;
  penyebabUtama: string;
  dampakPotensial: string;
  nonMandatoryControls: NonMandatoryControlOption[]; // 3 specific options
  isActive: boolean;
}

export interface MasterSatker {
  uniqueId: string; // e.g. "UPG Tingkat 1::1"
  upgLevel: UpgLevel;
  kodeSatker: number;
  namaSatker: string;
  wilayah?: string;
  parentSatkerId?: string;
}

export interface RiskLibraryItem {
  kodeRisiko: string;
  pernyataanRisiko: string;
  klasifikasiRisiko: string;
  prosesSubproses: string;
  faktorPenyebab: string;
  penyebabRisiko: string[];
  dampakRisiko: string[];
  mandatoryControls: string[];
}

export type ControlEffectivenessClaim =
  | 'Belum Dinilai'
  | 'Tidak Efektif'
  | 'Sebagian Efektif'
  | 'Efektif';

export type QuarterPeriod =
  | 'Triwulan I'
  | 'Triwulan II'
  | 'Triwulan III'
  | 'Triwulan IV';

export type RiskActivityMode = 'Monitoring' | 'Evaluasi';

export interface ControlAssessmentEntry {
  controlCode?: string;
  controlName: string;
  weight?: number;
  klaimEfektivitas: ControlEffectivenessClaim;
  buktiKlaim: string;
  catatanKlaim: string;
  tahun: string;
  periode: QuarterPeriod;
}

export interface NonMandatorySelectionEntry {
  id?: string;
  nama: string;
  buktiDukung: string;
  checked: boolean;
  tautanBukti: string;
  catatan?: string;
  klaimEfektivitas?: ControlEffectivenessClaim;
  periode?: QuarterPeriod;
  tahun?: string;
  isCustom?: boolean;
}

export type RiskLevelCategory =
  | 'Sangat Rendah'
  | 'Rendah'
  | 'Moderat'
  | 'Tinggi'
  | 'Ekstrim/Sangat Tinggi';

// 5 probability levels (1..5) x 5 impact levels (1..5)
export type RiskMatrixGrid = Record<string, RiskLevelCategory>;

export interface RiskMatrixConfig {
  updatedAt: string;
  note: string;
  isLocked?: boolean;
  minRequiredRisks?: number;
  grid: RiskMatrixGrid; // key: `${prob}-${impact}`
}

export type RiskVerificationStatus = 'Belum Dinilai' | 'Acc' | 'Ditolak';

export interface RiskTreatmentPlan {
  hasTreatment: boolean;
  treatmentPlan: string;
  treatmentReason: string;
  treatmentPic: string;
  treatmentTimeline: string;
  targetProb: number | '';
  targetImpact: number | '';
}

export interface RiskAssessmentRecord {
  id: string; // `${satkerUniqueId}::${kodeRisiko}`
  satkerUniqueId: string;
  upgLevel: UpgLevel;
  kodeSatker: number;
  namaSatker: string;
  kodeRisiko: string;
  pernyataanRisiko: string;
  slotNumber?: number; // 1-based sequential order
  controls: ControlAssessmentEntry[]; // Mandatory controls allocated by slot
  nonMandatoryControls?: NonMandatorySelectionEntry[]; // optional self-filled controls
  inherentProb: number | '';
  inherentImpact: number | '';
  residualProb: number | '';
  residualImpact: number | '';
  treatment?: RiskTreatmentPlan;
  verificationStatus?: RiskVerificationStatus;
  verificationNote?: string;
  updatedAt: string;
}

export type PpgCriteriaVerificationStatus = 'Belum Dinilai' | 'Acc' | 'Ditolak';

export type PpgMonitoringStatus =
  | 'Belum Dievaluasi'
  | 'Dalam Proses Evaluasi'
  | 'Perlu Perbaikan'
  | 'Selesai Monitoring';

export interface PpgCriteriaEvalEntry {
  code: string;
  status: PpgCriteriaVerificationStatus;
  evidence: string;
  note: string;
}

export interface PpgSatkerEvalRecord {
  key: string; // `${year}::${satkerUniqueId}`
  year: string;
  satkerUniqueId: string;
  entries: Record<string, PpgCriteriaEvalEntry>;
  monitoringStatus?: PpgMonitoringStatus;
  submittedAt?: string;
  updatedAt: string;
}

export type MonevQuarterStatus =
  | 'Belum Dimulai'
  | 'Dalam Proses'
  | 'Selesai'
  | 'Terkendala'
  | '—';

export type MonevQuarters = [
  MonevQuarterStatus,
  MonevQuarterStatus,
  MonevQuarterStatus,
  MonevQuarterStatus,
];

export interface MonevSatkerRecord {
  key: string; // `${year}::${satkerUniqueId}`
  year: string;
  satkerUniqueId: string;
  upgLevel: UpgLevel;
  kodeSatker: number;
  namaSatker: string;
  statuses: Record<string, MonevQuarters>; // activityCode -> [TW1, TW2, TW3, TW4]
  updatedAt: string;
}

export interface MonevActivityItem {
  code: string;
  name: string;
  weight?: number;
  parentGroup: string;
  subGroup?: string;
}

export interface MonevProgramGroup {
  code: string;
  name: string;
  weight: number;
  subGroup?: {
    code: string;
    name: string;
    weight: number;
    items: string[];
  };
  items: string[];
}

export type ApplicabilityStatus = 'Belum diisi' | 'Berlaku' | 'Tidak Berlaku';

export interface AnnualEvalEntry {
  score: number | '';
  valid: ApplicabilityStatus;
  evidence: string;
  note: string;
}

export type AnnualEvalMap = Record<string, AnnualEvalEntry>;

export interface AnnualEvalSatkerRecord {
  key: string; // `${year}::${satkerUniqueId}`
  year: string;
  satkerUniqueId: string;
  upgLevel: UpgLevel;
  kodeSatker: number;
  namaSatker: string;
  entries: AnnualEvalMap;
  updatedAt: string;
}

// Legacy / Existing modules: Pengawasan Reguler & Audit Kinerja
export interface PengawasanRegulerItem {
  id: string;
  namaObrik: string;
  tanggalPelaksanaanST: string;
  status: string;
  laporanPdf: string | null;
  monitoringZI: string;
  kendaliMutu: string;
  tanggapanAuditee: string;
  lhpBab2: string;
}

export interface AuditKinerjaItem {
  id: string;
  idTeam: string;
  namaObrik: string;
  tanggalPelaksanaan: string;
  status: string;
  lhePdf: string | null;
  kinerja: string;
  kendaliMutu: string;
  monitoringZI: string;
  hasil: string;
  notisi: string;
  laporan: string;
}

export type KupangSatkerStatus =
  | 'Selesai Evaluasi'
  | 'Proses Audit'
  | 'Belum Diperiksa';

export interface KupangWilayahSatker {
  no: string;
  uniqueId: string;
  kodeSatker: number;
  namaSatker: string;
  jenis: 'Tingkat II' | 'Tingkat I';
  upgLevel: UpgLevel;
  isParent?: boolean;
  defaultProgress: number;
  defaultStatus: KupangSatkerStatus;
}
