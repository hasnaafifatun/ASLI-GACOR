import {
  AnnualEvalMap,
  AnnualEvalSatkerRecord,
  AuditKinerjaItem,
  KupangSatkerStatus,
  KupangWilayahSatker,
  MasterSatker,
  MonevActivityItem,
  MonevProgramGroup,
  MonevQuarterStatus,
  MonevQuarters,
  MonevSatkerRecord,
  PageId,
  PengawasanRegulerItem,
  RiskAssessmentRecord,
  RiskLevelCategory,
  RiskLibraryItem,
  RiskMatrixConfig,
  RiskMatrixGrid,
  UpgLevel,
} from '../types/upg';

export const PAGE_META: Record<
  PageId,
  { title: string; crumb: string; subtitle: string }
> = {
  'pengawasan-reguler': {
    title: 'Daftar Obrik > Pengawasan Reguler',
    crumb: 'Pengawasan Reguler',
    subtitle: 'Pengawasan Reguler Badan Pengawasan Mahkamah Agung RI',
  },
  'audit-kinerja': {
    title: 'Audit Kinerja / Daftar Obrik',
    crumb: 'Audit Kinerja',
    subtitle: 'Audit Kinerja Badan Pengawasan Mahkamah Agung RI',
  },
  'ppg-pustaka': {
    title: 'Pustaka & Pengaturan Risiko',
    crumb: 'PPG / Pustaka & Pengaturan Risiko',
    subtitle:
      'Pengelolaan Bank Data Risiko Gratifikasi, Matriks 5×5, dan Strategi Kontrol',
  },
  'ppg-risiko': {
    title: 'Penilaian Risiko Gratifikasi',
    crumb: 'PPG / Penilaian Risiko Gratifikasi',
    subtitle:
      'Formulir Penilaian Risiko Inherent, Kontrol Berjalan Otomatis, dan Risiko Residual',
  },
  'ppg-dashboard': {
    title: 'Dashboard PPG',
    crumb: 'PPG / Dashboard PPG',
    subtitle: 'Monitoring Kepatuhan Satker (Min. 10 Risiko) & Evaluasi PPG',
  },
  'ppg-evaluasi': {
    title: 'Evaluasi PPG',
    crumb: 'PPG / Evaluasi PPG',
    subtitle:
      'Verifikasi Risiko Pilihan Satker & Kalkulator Nilai Perolehan PPG (1.1 – 7.2)',
  },
  'ppg-monev': {
    title: 'Monitoring dan Evaluasi (Monev) PPG',
    crumb: 'PPG / Monev PPG',
    subtitle:
      'Monitoring dan Evaluasi Program Pengendalian Gratifikasi Wilayah Kerja',
  },
  'ppg-laporan': {
    title: 'Laporan Hasil PPG',
    crumb: 'PPG / Laporan Hasil PPG',
    subtitle:
      'Ringkasan Capaian & Hasil Verifikasi Program Pengendalian Gratifikasi Satker',
  },
};

export const UPG_LEVELS: UpgLevel[] = [
  'UPG Tingkat 1',
  'UPG Tingkat 2',
  'UPG Tingkat 3',
];

export function makeSatkerUniqueId(upgLevel: UpgLevel, kodeSatker: number): string {
  return `${upgLevel}::${kodeSatker}`;
}

export const MASTER_SATKER_LIST: MasterSatker[] = [
  // UPG TINGKAT 1 (Kode 1..6)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 1),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 1,
    namaSatker: 'Badan Pengawasan',
    wilayah: 'Tingkat Pusat',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 2),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 2,
    namaSatker:
      'Badan Strategi Kebijakan dan Pendidikan dan Pelatihan Hukum dan Peradilan',
    wilayah: 'Tingkat Pusat',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 3),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 3,
    namaSatker: 'Badan Urusan Administrasi',
    wilayah: 'Tingkat Pusat',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 4),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 4,
    namaSatker: 'Direktorat Jenderal Badan Peradilan Agama',
    wilayah: 'Tingkat Pusat',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 5),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 5,
    namaSatker:
      'Direktorat Jenderal Badan Peradilan Militer dan Peradilan Tata Usaha Negara',
    wilayah: 'Tingkat Pusat',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 1', 6),
    upgLevel: 'UPG Tingkat 1',
    kodeSatker: 6,
    namaSatker: 'Direktorat Jenderal Badan Peradilan Umum',
    wilayah: 'Tingkat Pusat',
  },

  // UPG TINGKAT 2 (Kode 1..8)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 7),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 7,
    namaSatker: 'Pengadilan Tinggi Kupang',
    wilayah: 'Wilayah Kupang / NTT',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 1),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 1,
    namaSatker: 'Pengadilan Tinggi Ambon',
    wilayah: 'Wilayah Ambon / Maluku',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 2),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 2,
    namaSatker: 'Pengadilan Tinggi Aceh',
    wilayah: 'Wilayah Aceh',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 3),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 3,
    namaSatker: 'Pengadilan Tinggi Jakarta',
    wilayah: 'Wilayah DKI Jakarta',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 4),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 4,
    namaSatker: 'Pengadilan Tinggi Jawa Tengah',
    wilayah: 'Wilayah Jawa Tengah',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 5),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 5,
    namaSatker: 'Pengadilan Tinggi Surabaya',
    wilayah: 'Wilayah Jawa Timur',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 6),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 6,
    namaSatker: 'Pengadilan Tinggi Yogyakarta',
    wilayah: 'Wilayah D.I. Yogyakarta',
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 2', 8),
    upgLevel: 'UPG Tingkat 2',
    kodeSatker: 8,
    namaSatker: 'Pengadilan Tinggi Bandung',
    wilayah: 'Wilayah Jawa Barat',
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Kupang (NTT)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 8),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 8,
    namaSatker: 'Pengadilan Negeri Kupang',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 9),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 9,
    namaSatker: 'Pengadilan Negeri Oelamasi',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 10),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 10,
    namaSatker: 'Pengadilan Agama Atambua',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 11),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 11,
    namaSatker: 'Pengadilan Negeri Atambua',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 12),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 12,
    namaSatker: 'Pengadilan Agama Kupang',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 13),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 13,
    namaSatker: 'Pengadilan Negeri Soe',
    wilayah: 'Wilayah Kupang / NTT',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 7),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Ambon (Maluku)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 14),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 14,
    namaSatker: 'Pengadilan Negeri Ambon',
    wilayah: 'Wilayah Ambon / Maluku',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 1),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 15),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 15,
    namaSatker: 'Pengadilan Agama Ambon',
    wilayah: 'Wilayah Ambon / Maluku',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 1),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 16),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 16,
    namaSatker: 'Pengadilan Negeri Tual',
    wilayah: 'Wilayah Ambon / Maluku',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 1),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 38),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 38,
    namaSatker: 'Pengadilan Negeri Masohi',
    wilayah: 'Wilayah Ambon / Maluku',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 1),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 39),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 39,
    namaSatker: 'Pengadilan Agama Tual',
    wilayah: 'Wilayah Ambon / Maluku',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 1),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Aceh
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 17),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 17,
    namaSatker: 'Pengadilan Negeri Banda Aceh',
    wilayah: 'Wilayah Aceh',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 2),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 18),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 18,
    namaSatker: "Mahkamah Syar'iyah Banda Aceh",
    wilayah: 'Wilayah Aceh',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 2),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 19),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 19,
    namaSatker: 'Pengadilan Negeri Sabang',
    wilayah: 'Wilayah Aceh',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 2),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 40),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 40,
    namaSatker: 'Pengadilan Negeri Lhokseumawe',
    wilayah: 'Wilayah Aceh',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 2),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 41),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 41,
    namaSatker: "Mahkamah Syar'iyah Lhokseumawe",
    wilayah: 'Wilayah Aceh',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 2),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Jakarta (DKI Jakarta)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 3),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 3,
    namaSatker: 'Pengadilan Negeri Jakarta Pusat',
    wilayah: 'Wilayah DKI Jakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 3),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 5),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 5,
    namaSatker: 'Pengadilan Agama Jakarta Pusat',
    wilayah: 'Wilayah DKI Jakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 3),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 20),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 20,
    namaSatker: 'Pengadilan Negeri Jakarta Selatan',
    wilayah: 'Wilayah DKI Jakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 3),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 30),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 30,
    namaSatker: 'Pengadilan Negeri Jakarta Barat',
    wilayah: 'Wilayah DKI Jakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 3),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 31),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 31,
    namaSatker: 'Pengadilan Agama Jakarta Selatan',
    wilayah: 'Wilayah DKI Jakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 3),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Jawa Tengah
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 4),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 4,
    namaSatker: 'Pengadilan Agama Semarang',
    wilayah: 'Wilayah Jawa Tengah',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 4),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 21),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 21,
    namaSatker: 'Pengadilan Negeri Semarang',
    wilayah: 'Wilayah Jawa Tengah',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 4),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 22),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 22,
    namaSatker: 'Pengadilan Negeri Surakarta',
    wilayah: 'Wilayah Jawa Tengah',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 4),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 34),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 34,
    namaSatker: 'Pengadilan Negeri Purwokerto',
    wilayah: 'Wilayah Jawa Tengah',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 4),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 35),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 35,
    namaSatker: 'Pengadilan Agama Surakarta',
    wilayah: 'Wilayah Jawa Tengah',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 4),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Surabaya (Jawa Timur)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 7),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 7,
    namaSatker: 'Pengadilan Militer III-10 Surabaya',
    wilayah: 'Wilayah Jawa Timur',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 5),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 23),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 23,
    namaSatker: 'Pengadilan Negeri Surabaya',
    wilayah: 'Wilayah Jawa Timur',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 5),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 24),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 24,
    namaSatker: 'Pengadilan Agama Surabaya',
    wilayah: 'Wilayah Jawa Timur',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 5),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 36),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 36,
    namaSatker: 'Pengadilan Negeri Malang',
    wilayah: 'Wilayah Jawa Timur',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 5),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 37),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 37,
    namaSatker: 'Pengadilan Agama Malang',
    wilayah: 'Wilayah Jawa Timur',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 5),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Yogyakarta (D.I. Yogyakarta)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 2),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 2,
    namaSatker: 'Pengadilan Negeri Bantul',
    wilayah: 'Wilayah D.I. Yogyakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 6),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 6),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 6,
    namaSatker: 'Pengadilan Tata Usaha Negara Yogyakarta',
    wilayah: 'Wilayah D.I. Yogyakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 6),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 25),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 25,
    namaSatker: 'Pengadilan Negeri Yogyakarta',
    wilayah: 'Wilayah D.I. Yogyakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 6),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 32),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 32,
    namaSatker: 'Pengadilan Negeri Sleman',
    wilayah: 'Wilayah D.I. Yogyakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 6),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 33),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 33,
    namaSatker: 'Pengadilan Agama Yogyakarta',
    wilayah: 'Wilayah D.I. Yogyakarta',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 6),
  },

  // UPG TINGKAT 3 — Wilayah Pengadilan Tinggi Bandung (Jawa Barat)
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 1),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 1,
    namaSatker: 'Pengadilan Negeri Bandung',
    wilayah: 'Wilayah Jawa Barat',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 8),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 26),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 26,
    namaSatker: 'Pengadilan Agama Bandung',
    wilayah: 'Wilayah Jawa Barat',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 8),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 27),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 27,
    namaSatker: 'Pengadilan Negeri Bekasi',
    wilayah: 'Wilayah Jawa Barat',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 8),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 28),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 28,
    namaSatker: 'Pengadilan Negeri Bogor',
    wilayah: 'Wilayah Jawa Barat',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 8),
  },
  {
    uniqueId: makeSatkerUniqueId('UPG Tingkat 3', 29),
    upgLevel: 'UPG Tingkat 3',
    kodeSatker: 29,
    namaSatker: 'Pengadilan Agama Cimahi',
    wilayah: 'Wilayah Jawa Barat',
    parentSatkerId: makeSatkerUniqueId('UPG Tingkat 2', 8),
  },
];

export const UPG_TINGKAT_2_LIST: MasterSatker[] = MASTER_SATKER_LIST.filter(
  (s) => s.upgLevel === 'UPG Tingkat 2'
);

export const DEFAULT_UPG2_SATKER_ID = makeSatkerUniqueId('UPG Tingkat 2', 7); // Pengadilan Tinggi Kupang

export function getParentUpg2Satker(
  satker: MasterSatker
): MasterSatker | undefined {
  if (!satker.parentSatkerId) return undefined;
  return MASTER_SATKER_LIST.find((s) => s.uniqueId === satker.parentSatkerId);
}

export function getChildSatkersByUpg2(upg2UniqueId: string): MasterSatker[] {
  return MASTER_SATKER_LIST.filter(
    (s) => s.upgLevel === 'UPG Tingkat 3' && s.parentSatkerId === upg2UniqueId
  );
}

const REGION_SEED_TEMPLATES: {
  progress: number;
  status: KupangSatkerStatus;
}[] = [
  { progress: 100, status: 'Selesai Evaluasi' },
  { progress: 80, status: 'Proses Audit' },
  { progress: 100, status: 'Selesai Evaluasi' },
  { progress: 60, status: 'Proses Audit' },
  { progress: 40, status: 'Belum Diperiksa' },
];

export function getWilayahSatkersForUpg2(
  upg2UniqueId: string
): KupangWilayahSatker[] {
  if (upg2UniqueId === DEFAULT_UPG2_SATKER_ID) {
    return KUPANG_WILAYAH_SATKERS;
  }

  const parentUpg2 =
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === upg2UniqueId) ??
    UPG_TINGKAT_2_LIST[0];
  const children = getChildSatkersByUpg2(parentUpg2.uniqueId);

  const childRows: KupangWilayahSatker[] = children.map((sat, idx) => {
    const tpl = REGION_SEED_TEMPLATES[idx % REGION_SEED_TEMPLATES.length];
    return {
      no: `1.${idx + 1}`,
      uniqueId: sat.uniqueId,
      kodeSatker: sat.kodeSatker,
      namaSatker: sat.namaSatker,
      jenis: 'Tingkat I',
      upgLevel: 'UPG Tingkat 3',
      defaultProgress: tpl.progress,
      defaultStatus: tpl.status,
    };
  });

  const avgProgress =
    childRows.length > 0
      ? Math.round(
          childRows.reduce((sum, r) => sum + r.defaultProgress, 0) /
            childRows.length
        )
      : 0;

  const parentRow: KupangWilayahSatker = {
    no: '1',
    uniqueId: parentUpg2.uniqueId,
    kodeSatker: parentUpg2.kodeSatker,
    namaSatker: parentUpg2.namaSatker,
    jenis: 'Tingkat II',
    upgLevel: 'UPG Tingkat 2',
    isParent: true,
    defaultProgress: avgProgress,
    defaultStatus: avgProgress >= 100 ? 'Selesai Evaluasi' : 'Proses Audit',
  };

  return [parentRow, ...childRows];
}

export function computeWilayahBaselineSummary(
  satkers: KupangWilayahSatker[],
  upg2UniqueId: string
) {
  if (upg2UniqueId === DEFAULT_UPG2_SATKER_ID) {
    return KUPANG_BASELINE_SUMMARY;
  }
  const totalSatker = satkers.length;
  const selesaiEvaluasi = satkers.filter(
    (s) => s.defaultStatus === 'Selesai Evaluasi'
  ).length;
  const prosesAudit = satkers.filter(
    (s) => s.defaultStatus === 'Proses Audit'
  ).length;
  const belumDiperiksa = satkers.filter(
    (s) => s.defaultStatus === 'Belum Diperiksa'
  ).length;
  const progresWilayah =
    totalSatker > 0 ? Math.round((selesaiEvaluasi / totalSatker) * 100) : 0;
  return {
    totalSatker,
    selesaiEvaluasi,
    prosesAudit,
    belumDiperiksa,
    progresWilayah,
  };
}

export const RISK_CONTROL_LIBRARY: RiskLibraryItem[] = [
  {
    kodeRisiko: 'PPG.RK.1',
    pernyataanRisiko:
      'Petugas menerima uang terima kasih atau fasilitas dari pengguna layanan untuk mempercepat layanan.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Pelayanan Publik',
    faktorPenyebab: 'Sistem',
    penyebabRisiko: [
      'Tarif resmi dan alur PTSP kurang terlihat.',
      'Interaksi di luar kanal resmi tidak tercatat.',
    ],
    dampakRisiko: [
      'Kesetaraan layanan, integritas aparatur, dan kepercayaan publik terganggu.',
    ],
    mandatoryControls: ['Pembentukan Tim UPG'],
  },
  {
    kodeRisiko: 'PPG.RK.2',
    pernyataanRisiko:
      'Pihak berperkara menitipkan bingkisan hari raya kepada hakim atau aparatur yang menangani perkara.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Penanganan Perkara',
    faktorPenyebab: 'Individu dan lingkungan kerja',
    penyebabRisiko: [
      'Adanya kedekatan atau hubungan personal antara pihak berperkara dengan hakim atau aparatur.',
      'Kurangnya pemahaman dan kepatuhan terhadap ketentuan gratifikasi.',
      'Belum optimalnya pelaporan dan pengendalian penerimaan bingkisan.',
    ],
    dampakRisiko: [
      'Independensi dan objektivitas penanganan perkara terganggu.',
      'Integritas hakim dan aparatur peradilan dipertanyakan.',
      'Menurunnya kepercayaan masyarakat terhadap lembaga peradilan.',
    ],
    mandatoryControls: [
      'Pembentukan Tim UPG',
      'Penyusunan Pedoman Internal dan SOP',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.3',
    pernyataanRisiko:
      'Aparatur menerima pemberian atau jamuan makan dari penyedia barang/jasa dalam proses pengadaan.',
    klasifikasiRisiko: 'Pengadaan Barang dan Jasa',
    prosesSubproses: 'Pemilihan dan Pelaksanaan Kontrak PBJ',
    faktorPenyebab: 'Sistem dan interaksi eksternal',
    penyebabRisiko: [
      'Interaksi informal antara PPK/Pokja dengan penyedia di luar forum resmi.',
      'Belum optimalnya penerapan pakta integritas pengadaan.',
    ],
    dampakRisiko: [
      'Objektivitas pemilihan penyedia dan kualitas hasil pengadaan terganggu.',
      'Berpotensi menimbulkan kerugian keuangan negara.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'Sosialisasi internal kepada seluruh pegawai',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.4',
    pernyataanRisiko:
      'Panitera atau jurusita menerima uang transport tambahan di luar ketentuan resmi saat pelaksanaan panggilan atau eksekusi.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Panggilan Sidang dan Eksekusi Putusan',
    faktorPenyebab: 'Individu dan lingkungan kerja',
    penyebabRisiko: [
      'Kurangnya transparansi informasi panjar biaya perkara kepada pihak berperkara.',
      'Minimnya pengawasan lapangan terhadap pelaksanaan tugas jurusita.',
    ],
    dampakRisiko: [
      'Timbulnya praktik pungutan liar dan pelanggaran kode etik aparatur.',
      'Menurunnya kepercayaan publik terhadap proses peradilan.',
    ],
    mandatoryControls: [
      'Briefing PTSP',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.5',
    pernyataanRisiko:
      'Hakim atau aparatur menerima fasilitas akomodasi, tiket perjalanan, atau hiburan dari pihak yang memiliki kepentingan perkara atau pekerjaan.',
    klasifikasiRisiko: 'Benturan Kepentingan',
    prosesSubproses: 'Penanganan Perkara dan Kedinasan',
    faktorPenyebab: 'Individu',
    penyebabRisiko: [
      'Kurangnya pemahaman batasan fasilitas yang dilarang dalam ketentuan gratifikasi.',
      'Tidak adanya mekanisme pelaporan segera atas tawaran fasilitas dari pihak luar.',
    ],
    dampakRisiko: [
      'Independensi hakim dan aparatur terancam.',
      'Reputasi lembaga peradilan tercemar.',
    ],
    mandatoryControls: [
      'E-learning Peningkatan Pemahaman Gratifikasi',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.6',
    pernyataanRisiko:
      'Petugas PTSP menerima imbalan dalam pengurusan salinan putusan, surat keterangan, atau legalisasi dokumen.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Pelayanan Terpadu Satu Pintu (PTSP)',
    faktorPenyebab: 'Sistem',
    penyebabRisiko: [
      'Informasi standar waktu layanan dan PNBP belum tersampaikan secara jelas.',
      'Pengawasan langsung atasan pada loket layanan belum rutin dilakukan.',
    ],
    dampakRisiko: [
      'Diskriminasi kecepatan layanan bagi pengguna layanan.',
      'Terganggunya integritas layanan publik peradilan.',
    ],
    mandatoryControls: ['Briefing PTSP', 'Pembentukan Tim UPG'],
  },
  {
    kodeRisiko: 'PPG.RK.7',
    pernyataanRisiko:
      'Pejabat atau pegawai menerima hadiah pada acara keluarga (pernikahan, khitanan, syukuran) dari pihak berperkara atau mitra kerja yang memiliki konflik kepentingan.',
    klasifikasiRisiko: 'Benturan Kepentingan',
    prosesSubproses: 'Relasi Sosial dan Kedinasan',
    faktorPenyebab: 'Budaya dan lingkungan kerja',
    penyebabRisiko: [
      'Anggapan bahwa pemberian dalam acara pribadi selalu diperbolehkan.',
      'Kurangnya pemahaman kewajiban pelaporan gratifikasi terkait jabatan.',
    ],
    dampakRisiko: [
      'Terjadinya konflik kepentingan dalam pengambilan keputusan kedinasan.',
      'Pelanggaran ketentuan pelaporan gratifikasi.',
    ],
    mandatoryControls: [
      'Sosialisasi internal kepada seluruh pegawai',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.8',
    pernyataanRisiko:
      'Aparatur menerima komisi, rabat, atau potongan harga khusus dari rekanan terkait pengelolaan anggaran atau perjalanan dinas.',
    klasifikasiRisiko: 'Pengelolaan Keuangan',
    prosesSubproses: 'Pelaksanaan Anggaran dan Perjalanan Dinas',
    faktorPenyebab: 'Sistem dan Individu',
    penyebabRisiko: [
      'Verifikasi bukti pertanggungjawaban keuangan belum ketat.',
      'Belum ada larangan tegas dan pemantauan terhadap pemberian cashback/komisi rekanan.',
    ],
    dampakRisiko: [
      'Pemborosan anggaran dan potensi temuan pemeriksaan.',
      'Menurunnya akuntabilitas pengelolaan keuangan satuan kerja.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.9',
    pernyataanRisiko:
      'Pejabat pengambil keputusan menerima pemberian dalam proses mutasi, promosi, atau rekrutmen pegawai/PPNPN.',
    klasifikasiRisiko: 'Manajemen SDM',
    prosesSubproses: 'Mutasi, Promosi, dan Rekrutmen',
    faktorPenyebab: 'Individu dan tata kelola',
    penyebabRisiko: [
      'Proses penilaian kinerja dan seleksi belum sepenuhnya transparan.',
      'Adanya upaya pendekatan personal dari kandidat kepada pejabat penilai.',
    ],
    dampakRisiko: [
      'Penempatan SDM tidak berbasis meritokrasi.',
      'Menurunnya moral dan kepercayaan internal pegawai.',
    ],
    mandatoryControls: [
      'Pembentukan Tim UPG',
      'Sosialisasi internal kepada seluruh pegawai',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.10',
    pernyataanRisiko:
      'Mediator atau petugas layanan mediasi menerima tanda terima kasih dari salah satu pihak yang bersengketa.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Pelaksanaan Mediasi Perkara',
    faktorPenyebab: 'Individu',
    penyebabRisiko: [
      'Interaksi intensif dalam ruang mediasi tertutup tanpa pengawasan memadai.',
      'Kurangnya edukasi kepada para pihak mengenai layanan mediasi bebas imbalan.',
    ],
    dampakRisiko: [
      'Netralitas dan objektivitas proses mediasi terganggu.',
      'Merusak citra layanan penyelesaian sengketa peradilan.',
    ],
    mandatoryControls: [
      'Sosialisasi internal kepada seluruh pegawai',
      'E-learning Peningkatan Pemahaman Gratifikasi',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.11',
    pernyataanRisiko:
      'Petugas pengelolaan barang bukti atau lelang menerima gratifikasi dari peserta lelang atau pihak terkait.',
    klasifikasiRisiko: 'Penanganan Perkara',
    prosesSubproses: 'Pengelolaan Barang Bukti dan Lelang Eksekusi',
    faktorPenyebab: 'Sistem dan Individu',
    penyebabRisiko: [
      'Akses informasi barang lelang atau barang bukti tidak sepenuhnya terkendali.',
      'Minimnya audit berkala atas administrasi barang bukti dan lelang.',
    ],
    dampakRisiko: [
      'Terjadinya keberpihakan dalam proses lelang atau pengelolaan barang bukti.',
      'Potensi pelanggaran hukum dan gugatan dari pihak yang dirugikan.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.12',
    pernyataanRisiko:
      'Aparatur menerima parsel, voucher belanja, atau uang elektronik dari instansi mitra atau kuasa hukum menjelang hari besar keagamaan.',
    klasifikasiRisiko: 'Benturan Kepentingan',
    prosesSubproses: 'Relasi Kelembagaan dan Advokat',
    faktorPenyebab: 'Budaya kerja',
    penyebabRisiko: [
      'Tradisi pemberian bingkisan hari raya masih dianggap wajar.',
      'Belum efektifnya himbauan penolakan gratifikasi menjelang hari besar.',
    ],
    dampakRisiko: [
      'Melemahkan budaya integritas aparatur peradilan.',
      'Menimbulkan persepsi publik adanya perlakuan khusus bagi pemberi.',
    ],
    mandatoryControls: [
      'Sosialisasi internal kepada seluruh pegawai',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.13',
    pernyataanRisiko:
      'Pejabat atau tim pemeriksa menerima fasilitas atau cenderamata bernilai ekonomis saat melaksanakan pengawasan atau pembinaan ke satuan kerja.',
    klasifikasiRisiko: 'Pengawasan Internal',
    prosesSubproses: 'Pengawasan Reguler dan Pembinaan',
    faktorPenyebab: 'Budaya dan lingkungan kerja',
    penyebabRisiko: [
      'Satuan kerja yang diperiksa memberikan jamuan atau oleh-oleh sebagai bentuk penghormatan.',
      'Kurangnya penegasan kode etik pengawasan sebelum penugasan.',
    ],
    dampakRisiko: [
      'Independensi dan objektivitas hasil pengawasan menurun.',
      'Temuan pengawasan berpotensi tidak dilaporkan secara akurat.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'E-learning Peningkatan Pemahaman Gratifikasi',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.14',
    pernyataanRisiko:
      'Petugas keamanan atau resepsionis menerima tips dari advokat atau pengunjung untuk mengatur akses pertemuan non-prosedural dengan hakim atau pejabat.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Keamanan dan Tata Kelola Akses Tamu',
    faktorPenyebab: 'Sistem dan pengawasan',
    penyebabRisiko: [
      'Prosedur buku tamu dan pengendalian akses area terbatas belum ditegakkan konsisten.',
      'Kurangnya pemahaman petugas garda depan mengenai larangan gratifikasi.',
    ],
    dampakRisiko: [
      'Terbukanya celah pertemuan tidak sah yang mengancam independensi hakim.',
      'Pelanggaran Sistem Manajemen Anti Penyuapan (SMAP).',
    ],
    mandatoryControls: ['Briefing PTSP', 'Pembentukan Tim UPG'],
  },
  {
    kodeRisiko: 'PPG.RK.15',
    pernyataanRisiko:
      'Aparatur menerima honorarium, sponsorship, atau fasilitas narasumber yang tidak sesuai ketentuan dan berpotensi menimbulkan benturan kepentingan.',
    klasifikasiRisiko: 'Benturan Kepentingan',
    prosesSubproses: 'Kegiatan Eksternal dan Pengembangan Kompetensi',
    faktorPenyebab: 'Individu',
    penyebabRisiko: [
      'Belum adanya verifikasi atas undangan narasumber dari pihak eksternal.',
      'Kurangnya pemahaman batas kewajaran honorarium dan pelaporan gratifikasi.',
    ],
    dampakRisiko: [
      'Munculnya ketergantungan atau keberpihakan kepada pihak penyelenggara.',
      'Pelanggaran disiplin pegawai dan ketentuan pengendalian gratifikasi.',
    ],
    mandatoryControls: [
      'E-learning Peningkatan Pemahaman Gratifikasi',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.16',
    pernyataanRisiko:
      'Panitera Pengganti atau petugas administrasi perkara menerima imbalan dari pihak berperkara atau kuasa hukum untuk membocorkan informasi jadwal sidang, susunan majelis, atau draf putusan sebelum diucapkan.',
    klasifikasiRisiko: 'Penanganan Perkara',
    prosesSubproses: 'Administrasi dan Kerahasiaan Informasi Perkara',
    faktorPenyebab: 'Individu dan sistem informasi',
    penyebabRisiko: [
      'Hak akses terhadap dokumen perkara elektronik (SIPP/e-Court) belum diaudit secara berkala.',
      'Kurangnya kesadaran aparatur mengenai kerahasiaan informasi perkara dan larangan gratifikasi.',
    ],
    dampakRisiko: [
      'Kerahasiaan dan integritas proses peradilan terganggu.',
      'Menimbulkan kerugian bagi pihak lain serta menurunkan kepercayaan publik terhadap putusan pengadilan.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'E-learning Peningkatan Pemahaman Gratifikasi',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.17',
    pernyataanRisiko:
      'Petugas pengelolaan BMN atau pengelola aset menerima pemberian dari pihak ketiga dalam proses pemanfaatan, sewa, atau penghapusan Barang Milik Negara (BMN).',
    klasifikasiRisiko: 'Pengelolaan Keuangan',
    prosesSubproses: 'Pengelolaan dan Penghapusan BMN',
    faktorPenyebab: 'Sistem dan interaksi eksternal',
    penyebabRisiko: [
      'Proses penilaian dan penghapusan BMN belum sepenuhnya transparan dan terdokumentasi terbuka.',
      'Interaksi langsung antara pengurus BMN dengan pihak ketiga pembeli/penyewa tanpa pengawasan melekat.',
    ],
    dampakRisiko: [
      'Nilai pemanfaatan atau penjualan BMN tidak optimal dan berpotensi merugikan keuangan negara.',
      'Menimbulkan temuan pemeriksaan dan pelanggaran integritas pengelolaan aset.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'Laporan UPG secara berjenjang',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.18',
    pernyataanRisiko:
      'Petugas layanan pos bantuan hukum (Posbakum) atau aparatur terkait menerima komisi atau imbalan dari lembaga pemberi bantuan hukum rekanan dalam penunjukan dan evaluasi kinerja Posbakum.',
    klasifikasiRisiko: 'Pengadaan Barang dan Jasa',
    prosesSubproses: 'Pengelolaan dan Evaluasi Layanan Posbakum',
    faktorPenyebab: 'Sistem dan individu',
    penyebabRisiko: [
      'Mekanisme seleksi dan evaluasi berkala penyedia layanan Posbakum belum sepenuhnya objektif.',
      'Hubungan kerja jangka panjang dengan lembaga mitra membuka peluang praktik pemberian imbalan.',
    ],
    dampakRisiko: [
      'Kualitas layanan bantuan hukum bagi masyarakat tidak mampu menurun.',
      'Terjadinya benturan kepentingan dan penyimpangan dalam pengelolaan anggaran Posbakum.',
    ],
    mandatoryControls: [
      'Pembentukan Tim UPG',
      'Sosialisasi internal kepada seluruh pegawai',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.19',
    pernyataanRisiko:
      'Petugas layanan informasi (PPID) atau petugas arsip menerima uang terima kasih untuk mempercepat pencarian berkas perkara lama atau pemberian informasi publik.',
    klasifikasiRisiko: 'Sektor Layanan Publik',
    prosesSubproses: 'Layanan Informasi Publik (PPID) dan Kearsipan',
    faktorPenyebab: 'Sistem',
    penyebabRisiko: [
      'Digitalisasi arsip perkara lama belum merata sehingga waktu layanan pencarian berkas tidak pasti.',
      'Kurangnya sosialisasi kepada pemohon bahwa layanan informasi PPID bebas pungutan di luar tarif resmi.',
    ],
    dampakRisiko: [
      'Terjadinya perlakuan diskriminatif terhadap pemohon informasi publik.',
      'Menurunnya indeks kepuasan masyarakat dan integritas layanan pengadilan.',
    ],
    mandatoryControls: [
      'Briefing PTSP',
      'Sosialisasi internal kepada seluruh pegawai',
    ],
  },
  {
    kodeRisiko: 'PPG.RK.20',
    pernyataanRisiko:
      'Aparatur bagian teknologi informasi (TI) menerima hadiah atau fasilitas dari vendor perangkat lunak/keras terkait pemeliharaan sistem, pengadaan lisensi, atau dukungan teknis.',
    klasifikasiRisiko: 'Pengadaan Barang dan Jasa',
    prosesSubproses: 'Pengelolaan dan Pemeliharaan Sistem TI',
    faktorPenyebab: 'Interaksi eksternal dan individu',
    penyebabRisiko: [
      'Ketergantungan teknis yang tinggi kepada vendor tertentu dalam pemeliharaan perangkat dan jaringan.',
      'Belum adanya pakta integritas khusus dan pencatatan interaksi dalam layanan purnajual vendor TI.',
    ],
    dampakRisiko: [
      'Keputusan spesifikasi teknis atau perpanjangan kontrak pemeliharaan menjadi tidak objektif.',
      'Risiko keamanan data peradilan dan inefisiensi belanja teknologi informasi.',
    ],
    mandatoryControls: [
      'Penyusunan Pedoman Internal dan SOP',
      'E-learning Peningkatan Pemahaman Gratifikasi',
    ],
  },
];

export const MIN_REQUIRED_RISKS = 10;

export const PROBABILITY_OPTIONS = [
  {
    value: 1,
    label: 'Level 1 – Kemungkinan Tidak Terjadi (1% - 10%)',
    shortDesc: 'KEMUNGKINAN TIDAK TERJADI',
    range: '1% - 10%',
  },
  {
    value: 2,
    label: 'Level 2 – Kemungkinan Kecil (11% - 30%)',
    shortDesc: 'KEMUNGKINAN KECIL',
    range: '11% - 30%',
  },
  {
    value: 3,
    label: 'Level 3 – Mungkin (31% - 50%)',
    shortDesc: 'MUNGKIN',
    range: '31% - 50%',
  },
  {
    value: 4,
    label: 'Level 4 – Kemungkinan Besar (51% - 90%)',
    shortDesc: 'KEMUNGKINAN BESAR',
    range: '51% - 90%',
  },
  {
    value: 5,
    label: 'Level 5 – Hampir Pasti Terjadi (91% - 99%)',
    shortDesc: 'HAMPIR PASTI TERJADI',
    range: '91% - 99%',
  },
] as const;

export const IMPACT_OPTIONS = [
  { value: 1, label: 'Level 1 – Sangat Rendah', shortDesc: 'SANGAT RENDAH' },
  { value: 2, label: 'Level 2 – Rendah', shortDesc: 'RENDAH' },
  { value: 3, label: 'Level 3 – Sedang', shortDesc: 'SEDANG' },
  { value: 4, label: 'Level 4 – Tinggi', shortDesc: 'TINGGI' },
  { value: 5, label: 'Level 5 – Sangat Tinggi', shortDesc: 'SANGAT TINGGI' },
] as const;

export const RISK_STATUS_TABLE: {
  category: RiskLevelCategory;
  deskripsi: string;
  level: number;
  rangeNilai: string;
}[] = [
  {
    category: 'Ekstrim/Sangat Tinggi',
    deskripsi: 'EKSTREM',
    level: 4,
    rangeNilai: '16 S/D 25',
  },
  {
    category: 'Tinggi',
    deskripsi: 'TINGGI',
    level: 3,
    rangeNilai: '10 S/D 15',
  },
  {
    category: 'Moderat',
    deskripsi: 'MODERAT',
    level: 2,
    rangeNilai: '5 S/D 9',
  },
  {
    category: 'Rendah',
    deskripsi: 'RENDAH',
    level: 1,
    rangeNilai: '1 S/D 4',
  },
];

export function createDefaultRiskMatrix(): RiskMatrixConfig {
  const grid: RiskMatrixGrid = {
    // Matriks Analisis Risiko 5x5: Rendah (1-4), Moderat (5-9), Tinggi (10-15), Ekstrem (16-25)
    '1-1': 'Rendah', // 1
    '1-2': 'Rendah', // 2
    '1-3': 'Rendah', // 3
    '1-4': 'Rendah', // 4
    '1-5': 'Moderat', // 5
    '2-1': 'Rendah', // 2
    '2-2': 'Rendah', // 4
    '2-3': 'Moderat', // 6
    '2-4': 'Moderat', // 8
    '2-5': 'Tinggi', // 10
    '3-1': 'Rendah', // 3
    '3-2': 'Moderat', // 6
    '3-3': 'Moderat', // 9
    '3-4': 'Tinggi', // 12
    '3-5': 'Tinggi', // 15
    '4-1': 'Rendah', // 4
    '4-2': 'Moderat', // 8
    '4-3': 'Tinggi', // 12
    '4-4': 'Ekstrim/Sangat Tinggi', // 16
    '4-5': 'Ekstrim/Sangat Tinggi', // 20
    '5-1': 'Moderat', // 5
    '5-2': 'Tinggi', // 10
    '5-3': 'Tinggi', // 15
    '5-4': 'Ekstrim/Sangat Tinggi', // 20
    '5-5': 'Ekstrim/Sangat Tinggi', // 25
  };
  return {
    updatedAt: '',
    note: 'Matriks Analisis Risiko 5×5 (Rendah 1–4, Moderat 5–9, Tinggi 10–15, Ekstrem 16–25) sesuai ketentuan UPG Pusat.',
    isLocked: true,
    minRequiredRisks: 10,
    grid,
  };
}

export function getMatrixRiskCategory(
  matrix: RiskMatrixConfig,
  prob: number | '',
  impact: number | ''
): RiskLevelCategory | null {
  if (prob === '' || impact === '') return null;
  const fromGrid = matrix.grid[`${prob}-${impact}`];
  if (fromGrid) return fromGrid;
  const score = Number(prob) * Number(impact);
  if (score <= 4) return 'Rendah';
  if (score <= 9) return 'Moderat';
  if (score <= 15) return 'Tinggi';
  return 'Ekstrim/Sangat Tinggi';
}

export function isValidHttpsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function isRiskAssessmentComplete(record: RiskAssessmentRecord): boolean {
  if (!record.satkerUniqueId || !record.kodeRisiko) return false;
  if (record.inherentProb === '' || record.inherentImpact === '') return false;
  if (record.residualProb === '' || record.residualImpact === '') return false;
  if (!record.controls || record.controls.length === 0) return false;

  return record.controls.every(
    (ctrl) =>
      ctrl.klaimEfektivitas !== 'Belum Dinilai' &&
      ctrl.buktiKlaim.trim().length >= 3
  );
}

// Program & Kegiatan sesuai gambar Matriks Evaluasi Tahunan & Matriks Monitoring Triwulanan
export const MONEV_ACTIVITIES: MonevActivityItem[] = [
  {
    code: '1.1',
    name: 'Pembentukan Tim UPG',
    weight: 2.5,
    parentGroup: '1',
  },
  {
    code: '1.2',
    name: 'Penyusunan Pedoman Internal dan SOP',
    weight: 2.5,
    parentGroup: '1',
  },
  {
    code: '2.1.1',
    name: 'Sosialisasi internal kepada seluruh pegawai',
    weight: 5,
    parentGroup: '2',
    subGroup: '2.1',
  },
  {
    code: '2.1.2',
    name: 'Briefing PTSP',
    weight: 2.5,
    parentGroup: '2',
    subGroup: '2.1',
  },
  {
    code: '3.3',
    name: 'E-learning Peningkatan Pemahaman Gratifikasi',
    weight: 8,
    parentGroup: '3',
  },
  {
    code: '6.1',
    name: 'Laporan UPG secara berjenjang',
    weight: 5,
    parentGroup: '6',
  },
];

export const MONEV_PROGRAMS: MonevProgramGroup[] = [
  {
    code: '1',
    name: 'PERANGKAT PENGENDALIAN GRATIFIKASI',
    weight: 5,
    items: ['1.1', '1.2'],
  },
  {
    code: '2',
    name: 'SOSIALISASI PENGENDALIAN GRATIFIKASI',
    weight: 25,
    subGroup: {
      code: '2.1',
      name: 'Sosialisasi Internal',
      weight: 12.5,
      items: ['2.1.1', '2.1.2'],
    },
    items: ['2.1.1', '2.1.2'],
  },
  {
    code: '3',
    name: 'DISEMINASI PENGENDALIAN GRATIFIKASI',
    weight: 20,
    items: ['3.3'],
  },
  {
    code: '6',
    name: 'PELAPORAN GRATIFIKASI',
    weight: 10,
    items: ['6.1'],
  },
];

export const MONEV_STATUS_OPTIONS: MonevQuarterStatus[] = [
  'Belum Dimulai',
  'Dalam Proses',
  'Selesai',
  'Terkendala',
  '—',
];

export function createEmptyMonevStatuses(): Record<string, MonevQuarters> {
  const map: Record<string, MonevQuarters> = {};
  MONEV_ACTIVITIES.forEach((act) => {
    map[act.code] = [
      'Belum Dimulai',
      'Belum Dimulai',
      'Belum Dimulai',
      'Belum Dimulai',
    ];
  });
  return map;
}

export function createDefaultMonevRecord(
  year: string,
  satker: MasterSatker
): MonevSatkerRecord {
  return {
    key: `${year}::${satker.uniqueId}`,
    year,
    satkerUniqueId: satker.uniqueId,
    upgLevel: satker.upgLevel,
    kodeSatker: satker.kodeSatker,
    namaSatker: satker.namaSatker,
    statuses: createEmptyMonevStatuses(),
    updatedAt: '',
  };
}

export function createInitialAnnualEval(): AnnualEvalMap {
  const map: AnnualEvalMap = {};
  MONEV_ACTIVITIES.forEach((act) => {
    map[act.code] = {
      score: '',
      valid: 'Belum diisi',
      evidence: '',
      note: '',
    };
  });
  return map;
}

export function createDefaultAnnualEvalRecord(
  year: string,
  satker: MasterSatker
): AnnualEvalSatkerRecord {
  return {
    key: `${year}::${satker.uniqueId}`,
    year,
    satkerUniqueId: satker.uniqueId,
    upgLevel: satker.upgLevel,
    kodeSatker: satker.kodeSatker,
    namaSatker: satker.namaSatker,
    entries: createInitialAnnualEval(),
    updatedAt: '',
  };
}

export const INITIAL_PENGAWASAN_REGULER: PengawasanRegulerItem[] = [
  {
    id: 'pr-1',
    namaObrik: 'PENGADILAN NEGERI SAUMLAKI',
    tanggalPelaksanaanST: '17 Agustus 2026',
    status: 'Proses pemeriksaan',
    laporanPdf: 'LHP_PN_Saumlaki_2026.pdf',
    monitoringZI: '',
    kendaliMutu: '',
    tanggapanAuditee: '',
    lhpBab2: '',
  },
  {
    id: 'pr-2',
    namaObrik: 'PENGADILAN AGAMA TUBAN',
    tanggalPelaksanaanST: '10 Agustus 2026',
    status: 'Proses pemeriksaan',
    laporanPdf: 'LHP_PA_Tuban_2026.pdf',
    monitoringZI: '',
    kendaliMutu: '',
    tanggapanAuditee: '',
    lhpBab2: '',
  },
  {
    id: 'pr-3',
    namaObrik: 'PENGADILAN AGAMA SERANG',
    tanggalPelaksanaanST: '18 Mei 2026',
    status: 'Proses pemeriksaan',
    laporanPdf: 'LHP_PA_Serang_2026.pdf',
    monitoringZI: '',
    kendaliMutu: '',
    tanggapanAuditee: '',
    lhpBab2: '',
  },
];

export const INITIAL_AUDIT_KINERJA: AuditKinerjaItem[] = [
  {
    id: 'ak-1',
    idTeam: '1960',
    namaObrik: 'PENGADILAN AGAMA GARUT',
    tanggalPelaksanaan: '27 Juli 2026',
    status: 'Proses pemeriksaan',
    lhePdf: 'LHE_PA_Garut_1960.pdf',
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
  {
    id: 'ak-2',
    idTeam: '1852',
    namaObrik: 'PENGADILAN AGAMA KOTA TASIKMALAYA',
    tanggalPelaksanaan: '29 Juni 2026',
    status: 'Proses pemeriksaan',
    lhePdf: 'LHE_PA_Tasikmalaya_1852.pdf',
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
  {
    id: 'ak-3',
    idTeam: '1825',
    namaObrik: 'PENGADILAN AGAMA SERUI',
    tanggalPelaksanaan: '22 Juni 2026',
    status: 'Proses pemeriksaan',
    lhePdf: 'LHE_PA_Serui_1825.pdf',
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
  {
    id: 'ak-4',
    idTeam: '1421',
    namaObrik: 'PENGADILAN NEGERI WATANSOPPENG',
    tanggalPelaksanaan: '19 Mei 2025',
    status: 'Proses pemeriksaan',
    lhePdf: 'LHE_PN_Watansoppeng_1421.pdf',
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
  {
    id: 'ak-5',
    idTeam: '965',
    namaObrik: 'PENGADILAN NEGERI MUARA ENIM',
    tanggalPelaksanaan: '22 Oktober 2024',
    status: 'Proses pemeriksaan',
    lhePdf: 'LHE_PN_MuaraEnim_965.pdf',
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
  {
    id: 'ak-6',
    idTeam: '931',
    namaObrik: 'PENGADILAN NEGERI TOBELO',
    tanggalPelaksanaan: '17 September 2024',
    status: 'Proses pemeriksaan',
    lhePdf: null,
    kinerja: '',
    kendaliMutu: '',
    monitoringZI: '',
    hasil: '',
    notisi: '',
    laporan: '',
  },
];

export function exportMonevExcel(record: MonevSatkerRecord) {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const cellBg = (status: MonevQuarterStatus) => {
    if (status === 'Selesai') return '#e2efda';
    if (status === 'Dalam Proses') return '#fff2cc';
    if (status === 'Terkendala') return '#fde8e8';
    return '#ffffff';
  };

  let bodyRows = '';
  MONEV_PROGRAMS.forEach((prog) => {
    bodyRows += `
      <tr style="background:#e8f2fa;font-weight:bold;">
        <td>${escapeHtml(prog.code)}</td>
        <td colspan="5">${escapeHtml(prog.name)}</td>
      </tr>
    `;
    if (prog.subGroup) {
      bodyRows += `
        <tr style="background:#f5f9fd;font-weight:bold;">
          <td>${escapeHtml(prog.subGroup.code)}</td>
          <td colspan="5">${escapeHtml(prog.subGroup.name)}</td>
        </tr>
      `;
    }
    prog.items.forEach((code) => {
      const act = MONEV_ACTIVITIES.find((a) => a.code === code);
      if (!act) return;
      const qs = record.statuses[code] ?? [
        'Belum Dimulai',
        'Belum Dimulai',
        'Belum Dimulai',
        'Belum Dimulai',
      ];
      bodyRows += `
        <tr>
          <td>${escapeHtml(act.code)}</td>
          <td>${escapeHtml(act.name)}</td>
          ${qs
            .map(
              (q) =>
                `<td style="text-align:center;background:${cellBg(q)};">${escapeHtml(q)}</td>`
            )
            .join('')}
        </tr>
      `;
    });
  });

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
  <head><meta charset="UTF-8" /></head>
  <body>
    <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
      <tr>
        <th colspan="6" style="background:#1f4e78;color:#ffffff;font-size:14px;text-align:left;">
          MATRIKS MONITORING TRIWULANAN PROGRAM PENGENDALIAN GRATIFIKASI
        </th>
      </tr>
      <tr>
        <td><b>Tahun Pelaksanaan</b></td>
        <td colspan="5">${escapeHtml(record.year)}</td>
      </tr>
      <tr>
        <td><b>Nama UPG</b></td>
        <td colspan="5">${escapeHtml(record.upgLevel)}</td>
      </tr>
      <tr>
        <td><b>Nama Satker</b></td>
        <td colspan="5">${escapeHtml(record.namaSatker)}</td>
      </tr>
      <tr style="background:#0f6f73;color:#ffffff;font-weight:bold;">
        <th>No.</th>
        <th>Program/Kegiatan/Subkegiatan</th>
        <th>TW I</th>
        <th>TW II</th>
        <th>TW III</th>
        <th>TW IV</th>
      </tr>
      ${bodyRows}
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\ufeff' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Monev_PPG_${record.year}_${record.namaSatker.replace(/\s+/g, '_')}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportAnnualMonevExcel(record: AnnualEvalSatkerRecord) {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  let bodyRows = '';
  MONEV_PROGRAMS.forEach((prog) => {
    bodyRows += `
      <tr style="background:#e8f2fa;font-weight:bold;">
        <td>${escapeHtml(prog.code)}</td>
        <td>${escapeHtml(prog.name)}</td>
        <td style="text-align:right;">${prog.weight}</td>
        <td>—</td>
        <td>—</td>
        <td></td>
        <td></td>
        <td></td>
      </tr>
    `;
    if (prog.subGroup) {
      bodyRows += `
        <tr style="background:#f5f9fd;font-weight:bold;">
          <td>${escapeHtml(prog.subGroup.code)}</td>
          <td>${escapeHtml(prog.subGroup.name)}</td>
          <td style="text-align:right;">${prog.subGroup.weight}</td>
          <td>—</td>
          <td>—</td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      `;
    }
    prog.items.forEach((code) => {
      const act = MONEV_ACTIVITIES.find((a) => a.code === code);
      if (!act) return;
      const e = record.entries[code];
      const sc = e?.score ?? '';
      const cap =
        sc === '' || !act.weight
          ? '—'
          : `${((Number(sc) / act.weight) * 100).toFixed(0)}%`;
      bodyRows += `
        <tr>
          <td>${escapeHtml(act.code)}</td>
          <td>${escapeHtml(act.name)}</td>
          <td style="text-align:right;">${act.weight ?? ''}</td>
          <td style="text-align:right;">${sc === '' ? '—' : sc}</td>
          <td style="text-align:right;">${cap}</td>
          <td>${escapeHtml(e?.valid ?? 'Belum diisi')}</td>
          <td>${escapeHtml(e?.evidence ?? '')}</td>
          <td>${escapeHtml(e?.note ?? '')}</td>
        </tr>
      `;
    });
  });

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
  <head><meta charset="UTF-8" /></head>
  <body>
    <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
      <tr>
        <th colspan="8" style="background:#1f4e78;color:#ffffff;font-size:14px;text-align:left;">
          MATRIKS EVALUASI TAHUNAN PROGRAM PENGENDALIAN GRATIFIKASI
        </th>
      </tr>
      <tr>
        <td><b>Tahun evaluasi</b></td>
        <td colspan="3">${escapeHtml(record.year)}</td>
        <td><b>Tingkat UPG</b></td>
        <td colspan="3">${escapeHtml(record.upgLevel)}</td>
      </tr>
      <tr>
        <td><b>Nama Satker</b></td>
        <td colspan="7">${escapeHtml(record.namaSatker)}</td>
      </tr>
      <tr style="background:#0f6f73;color:#ffffff;font-weight:bold;">
        <th>No.</th>
        <th>Program/Kegiatan/Subkegiatan</th>
        <th>Bobot (%)</th>
        <th>Nilai Perolehan</th>
        <th>Capaian</th>
        <th>Keberlakuan UPG</th>
        <th>Bukti Dukung</th>
        <th>Catatan/Verifikasi</th>
      </tr>
      ${bodyRows}
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\ufeff' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Monev_Evaluasi_Tahunan_PPG_${record.year}_${record.namaSatker.replace(/\s+/g, '_')}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export const KUPANG_BASELINE_SUMMARY = {
  totalSatker: 17,
  selesaiEvaluasi: 8,
  prosesAudit: 6,
  belumDiperiksa: 3,
  progresWilayah: 47,
};

export const KUPANG_WILAYAH_SATKERS: KupangWilayahSatker[] = [
  {
    no: '1',
    uniqueId: 'KUPANG::PT-00',
    kodeSatker: 100,
    namaSatker: 'Pengadilan Tinggi Kupang',
    jenis: 'Tingkat II',
    upgLevel: 'UPG Tingkat 2',
    isParent: true,
    defaultProgress: 47,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.1',
    uniqueId: 'KUPANG::PN-01',
    kodeSatker: 101,
    namaSatker: 'Pengadilan Negeri Kupang',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.2',
    uniqueId: 'KUPANG::PN-02',
    kodeSatker: 102,
    namaSatker: 'Pengadilan Negeri Atambua',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.3',
    uniqueId: 'KUPANG::PN-03',
    kodeSatker: 103,
    namaSatker: 'Pengadilan Negeri Soe',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 80,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.4',
    uniqueId: 'KUPANG::PN-04',
    kodeSatker: 104,
    namaSatker: 'Pengadilan Negeri Kefamenanu',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 80,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.5',
    uniqueId: 'KUPANG::PN-05',
    kodeSatker: 105,
    namaSatker: 'Pengadilan Negeri Waingapu',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 60,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.6',
    uniqueId: 'KUPANG::PN-06',
    kodeSatker: 106,
    namaSatker: 'Pengadilan Negeri Waikabubak',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.7',
    uniqueId: 'KUPANG::PN-07',
    kodeSatker: 107,
    namaSatker: 'Pengadilan Negeri Ende',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 40,
    defaultStatus: 'Belum Diperiksa',
  },
  {
    no: '1.8',
    uniqueId: 'KUPANG::PN-08',
    kodeSatker: 108,
    namaSatker: 'Pengadilan Negeri Maumere',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 0,
    defaultStatus: 'Belum Diperiksa',
  },
  {
    no: '1.9',
    uniqueId: 'KUPANG::PN-09',
    kodeSatker: 109,
    namaSatker: 'Pengadilan Negeri Larantuka',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.10',
    uniqueId: 'KUPANG::PN-10',
    kodeSatker: 110,
    namaSatker: 'Pengadilan Negeri Ruteng',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 60,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.11',
    uniqueId: 'KUPANG::PN-11',
    kodeSatker: 111,
    namaSatker: 'Pengadilan Negeri Bajawa',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 40,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.12',
    uniqueId: 'KUPANG::PN-12',
    kodeSatker: 112,
    namaSatker: 'Pengadilan Negeri Kalabahi',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.13',
    uniqueId: 'KUPANG::PN-13',
    kodeSatker: 113,
    namaSatker: 'Pengadilan Negeri Lembata',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 80,
    defaultStatus: 'Proses Audit',
  },
  {
    no: '1.14',
    uniqueId: 'KUPANG::PN-14',
    kodeSatker: 114,
    namaSatker: 'Pengadilan Negeri Rote Ndao',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 40,
    defaultStatus: 'Belum Diperiksa',
  },
  {
    no: '1.15',
    uniqueId: 'KUPANG::PN-15',
    kodeSatker: 115,
    namaSatker: 'Pengadilan Negeri Labuan Bajo',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 100,
    defaultStatus: 'Selesai Evaluasi',
  },
  {
    no: '1.16',
    uniqueId: 'KUPANG::PN-16',
    kodeSatker: 116,
    namaSatker: 'Pengadilan Negeri Oelamasi',
    jenis: 'Tingkat I',
    upgLevel: 'UPG Tingkat 3',
    defaultProgress: 60,
    defaultStatus: 'Proses Audit',
  },
];

export function createKupangSeedAnnualRecord(
  year: string,
  satker: KupangWilayahSatker
): AnnualEvalSatkerRecord {
  const entries = createInitialAnnualEval();
  const slug = satker.namaSatker.toLowerCase().replace(/\s+/g, '-');
  const pct = satker.defaultProgress;

  // Determine how many activities are completed/scored based on target percentage
  const completedCount =
    pct >= 100 ? 6 : pct >= 80 ? 5 : pct >= 60 ? 4 : pct >= 40 ? 2 : 0;

  MONEV_ACTIVITIES.forEach((act, idx) => {
    const maxW = act.weight ?? 0;
    if (idx < completedCount) {
      entries[act.code] = {
        score: maxW,
        valid: 'Berlaku',
        evidence: `https://drive.mahkamahagung.go.id/ppg/${year}/${slug}/${act.code.replace(/\./g, '-')}`,
        note:
          pct >= 100
            ? 'Terverifikasi lengkap oleh Evaluator PT Kupang'
            : 'Dokumen awal tersedia, sedang dalam verifikasi',
      };
    } else if (pct > 0 && idx === completedCount && satker.defaultStatus === 'Proses Audit') {
      entries[act.code] = {
        score: Number((maxW * 0.5).toFixed(1)),
        valid: 'Berlaku',
        evidence: `https://drive.mahkamahagung.go.id/ppg/${year}/${slug}/draft-${act.code.replace(/\./g, '-')}`,
        note: 'Dalam proses audit dan kelengkapan bukti dukung',
      };
    }
  });

  return {
    key: `${year}::${satker.uniqueId}`,
    year,
    satkerUniqueId: satker.uniqueId,
    upgLevel: satker.upgLevel,
    kodeSatker: satker.kodeSatker,
    namaSatker: satker.namaSatker,
    entries,
    updatedAt: '',
  };
}

export function createKupangSeedMonevRecord(
  year: string,
  satker: KupangWilayahSatker
): MonevSatkerRecord {
  const statuses = createEmptyMonevStatuses();
  const pct = satker.defaultProgress;
  const completedCount =
    pct >= 100 ? 6 : pct >= 80 ? 5 : pct >= 60 ? 4 : pct >= 40 ? 2 : 0;

  MONEV_ACTIVITIES.forEach((act, idx) => {
    if (idx < completedCount) {
      statuses[act.code] = ['Selesai', 'Selesai', 'Selesai', 'Selesai'];
    } else if (pct > 0 && idx === completedCount) {
      statuses[act.code] = [
        'Selesai',
        'Dalam Proses',
        'Belum Dimulai',
        'Belum Dimulai',
      ];
    } else if (pct > 0) {
      statuses[act.code] = [
        'Dalam Proses',
        'Belum Dimulai',
        'Belum Dimulai',
        '—',
      ];
    }
  });

  return {
    key: `${year}::${satker.uniqueId}`,
    year,
    satkerUniqueId: satker.uniqueId,
    upgLevel: satker.upgLevel,
    kodeSatker: satker.kodeSatker,
    namaSatker: satker.namaSatker,
    statuses,
    updatedAt: '',
  };
}

export function exportKupangRekapExcel(
  year: string,
  rows: {
    satker: KupangWilayahSatker;
    progress: number;
    status: KupangSatkerStatus;
  }[],
  summary: {
    totalSatker: number;
    selesaiEvaluasi: number;
    prosesAudit: number;
    belumDiperiksa: number;
    progresWilayah: number;
  },
  wilayahNama = 'Pengadilan Tinggi Kupang',
  modeLabel = 'Evaluasi'
) {
  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const bodyRows = rows
    .map(
      ({ satker, progress, status }) => `
      <tr style="background:${satker.isParent ? '#e8f2fc' : '#ffffff'};font-weight:${satker.isParent ? 'bold' : 'normal'};">
        <td>${escapeHtml(satker.no)}</td>
        <td>${escapeHtml(satker.namaSatker)}</td>
        <td>${escapeHtml(satker.jenis)}</td>
        <td style="text-align:right;">${progress}%</td>
        <td>${satker.isParent ? `${summary.totalSatker} Satker` : escapeHtml(status)}</td>
      </tr>
    `
    )
    .join('');

  const html = `
  <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
  <head><meta charset="UTF-8" /></head>
  <body>
    <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:12px;">
      <tr>
        <th colspan="5" style="background:#1762b5;color:#ffffff;font-size:14px;text-align:left;">
          REKAPITULASI ${escapeHtml(modeLabel.toUpperCase())} PPG – WILAYAH ${escapeHtml(wilayahNama.toUpperCase())} (${escapeHtml(year)})
        </th>
      </tr>
      <tr>
        <td><b>Total Satker</b></td>
        <td>${summary.totalSatker}</td>
        <td><b>Progres Wilayah</b></td>
        <td colspan="2">${summary.progresWilayah}% (Selesai: ${summary.selesaiEvaluasi}, Dalam Proses: ${summary.prosesAudit}, Belum: ${summary.belumDiperiksa})</td>
      </tr>
      <tr style="background:#0f6f73;color:#ffffff;font-weight:bold;">
        <th>No</th>
        <th>Satuan Kerja</th>
        <th>Jenis</th>
        <th>Progres ${escapeHtml(modeLabel)}</th>
        <th>Status</th>
      </tr>
      ${bodyRows}
    </table>
  </body>
  </html>`;

  const blob = new Blob(['\ufeff' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Rekap_${modeLabel.replace(/\s+/g, '_')}_PPG_${wilayahNama.replace(/\s+/g, '_')}_${year}.xls`;
  anchor.click();
  URL.revokeObjectURL(url);
}

