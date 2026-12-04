import {
  PpgCriteriaEvalEntry,
  ProsesBisnisCategory,
  UnifiedRiskItem,
  UpgLevel,
} from '../types/upg';

export const PROSES_BISNIS_OPTIONS: ProsesBisnisCategory[] = [
  'Administrasi Umum',
  'Administrasi Perkara',
  'Manajemen Peradilan',
  'Pengawasan',
];

export interface PrioritySlotControlDef {
  code: string;
  name: string;
  weightLabel: string;
  weight: number;
  tk2Only?: boolean;
}

export interface PrioritySlotSchemaItem {
  slotLabel: string;
  slotIndex: number;
  title: string;
  totalWeightLabel: string;
  controls: PrioritySlotControlDef[];
  note?: string;
}

export const PRIORITY_QUEUE_SCHEMA: PrioritySlotSchemaItem[] = [
  {
    slotLabel: 'Pilihan Ke-1',
    slotIndex: 0,
    title: 'Perangkat Dasar Pengendalian Gratifikasi (Program 1)',
    totalWeightLabel: '5%',
    controls: [
      { code: '1.1', name: 'Pembentukan Tim UPG', weightLabel: '2,5%', weight: 2.5 },
      {
        code: '1.2',
        name: 'Penyusunan Pedoman Internal dan SOP',
        weightLabel: '2,5%',
        weight: 2.5,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-2',
    slotIndex: 1,
    title: 'Sosialisasi Pemangku Kepentingan Eksternal',
    totalWeightLabel: '12,5%',
    controls: [
      {
        code: '2.2.1',
        name: 'Sosialisasi Pemangku Kepentingan Eksternal',
        weightLabel: '12,5%',
        weight: 12.5,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-3',
    slotIndex: 2,
    title: 'Sertifikasi E-Learning Pengendalian Gratifikasi',
    totalWeightLabel: '8%',
    controls: [
      {
        code: '3.3',
        name: 'Sertifikasi E-Learning Pengendalian Gratifikasi',
        weightLabel: '8%',
        weight: 8,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-4',
    slotIndex: 3,
    title: 'Sosialisasi Internal Seluruh Pegawai',
    totalWeightLabel: '5%',
    controls: [
      {
        code: '2.1.1',
        name: 'Sosialisasi Internal Seluruh Pegawai',
        weightLabel: '5%',
        weight: 5,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-5',
    slotIndex: 4,
    title: 'Briefing Petugas PTSP',
    totalWeightLabel: '2,5%',
    controls: [
      {
        code: '2.1.2',
        name: 'Briefing PTSP',
        weightLabel: '2,5%',
        weight: 2.5,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-6',
    slotIndex: 5,
    title: 'Briefing Keamanan & Tenaga Alih Daya (+ Wilayah Hukum Tk II)',
    totalWeightLabel: '2,5% (+2,5% Tk II)',
    controls: [
      {
        code: '2.1.3',
        name: 'Briefing Keamanan & Tenaga Alih Daya',
        weightLabel: '2,5%',
        weight: 2.5,
      },
      {
        code: '2.1.4',
        name: 'Sosialisasi Wilayah Hukum (Khusus UPG Tingkat II)',
        weightLabel: '2,5%',
        weight: 2.5,
        tk2Only: true,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-7',
    slotIndex: 6,
    title: 'Paket Diseminasi Internal Digital (4 Media × 0,75%)',
    totalWeightLabel: '3%',
    controls: [
      {
        code: '3.1.1',
        name: 'Diseminasi Internal Digital: Website / Portal Internal Satker',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.2',
        name: 'Diseminasi Internal Digital: Media Sosial Resmi Satker',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.3',
        name: 'Diseminasi Internal Digital: Email Blast / Broadcast Internal',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.4',
        name: 'Diseminasi Internal Digital: Banner / Videotron Digital Internal',
        weightLabel: '0,75%',
        weight: 0.75,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-8',
    slotIndex: 7,
    title: 'Paket Diseminasi Internal Fisik / Audio (4 Media × 0,75%)',
    totalWeightLabel: '3%',
    controls: [
      {
        code: '3.1.5',
        name: 'Diseminasi Internal Fisik: Poster / Spanduk Area Kerja Pegawai',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.6',
        name: 'Diseminasi Internal Fisik: Standing Banner / Leaflet Internal',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.7',
        name: 'Diseminasi Internal Audio: Audio Himbauan Anti-Gratifikasi Berkala',
        weightLabel: '0,75%',
        weight: 0.75,
      },
      {
        code: '3.1.8',
        name: 'Diseminasi Internal Fisik: Papan Pengumuman / Zona Integritas',
        weightLabel: '0,75%',
        weight: 0.75,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-9',
    slotIndex: 8,
    title: 'Paket Diseminasi Eksternal Persidangan / Publik (4 Media × 0,857%)',
    totalWeightLabel: '3,43%',
    controls: [
      {
        code: '3.2.1',
        name: 'Diseminasi Eksternal: Banner / Backdrop Ruang Sidang',
        weightLabel: '0,857%',
        weight: 0.8575,
      },
      {
        code: '3.2.2',
        name: 'Diseminasi Eksternal: Media Publikasi Ruang Tunggu Pengunjung',
        weightLabel: '0,857%',
        weight: 0.8575,
      },
      {
        code: '3.2.3',
        name: 'Diseminasi Eksternal: Leaflet / Brosur Layanan Publik PTSP',
        weightLabel: '0,857%',
        weight: 0.8575,
      },
      {
        code: '3.2.4',
        name: 'Diseminasi Eksternal: Pengumuman Audio Ruang Tunggu Sidang',
        weightLabel: '0,857%',
        weight: 0.8575,
      },
    ],
  },
  {
    slotLabel: 'Pilihan Ke-10',
    slotIndex: 9,
    title: 'Paket Diseminasi Eksternal Layanan / Aplikasi (3 Media × 0,857%)',
    totalWeightLabel: '2,57%',
    controls: [
      {
        code: '3.2.5',
        name: 'Diseminasi Eksternal Aplikasi: Pop-up / Banner SIPP & e-Court Publik',
        weightLabel: '0,857%',
        weight: 0.857,
      },
      {
        code: '3.2.6',
        name: 'Diseminasi Eksternal: Banner Website Resmi Satker untuk Masyarakat',
        weightLabel: '0,857%',
        weight: 0.857,
      },
      {
        code: '3.2.7',
        name: 'Diseminasi Eksternal: Konten Edukasi Anti-Gratifikasi Media Sosial Publik',
        weightLabel: '0,857%',
        weight: 0.857,
      },
    ],
  },
];

const SLOT_11_PLUS_ROTATION: PrioritySlotControlDef[][] = [
  [
    {
      code: '2.1.1-EXT',
      name: 'Pendalaman Sosialisasi Internal Seluruh Pegawai (Fokus Risiko Spesifik)',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
    {
      code: '3.1.1-EXT',
      name: 'Pendalaman Diseminasi Internal Digital & Pengingat Etik Berkala',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
  ],
  [
    {
      code: '2.2.1-EXT',
      name: 'Pendalaman Sosialisasi Pemangku Kepentingan Eksternal & Advokat',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
    {
      code: '3.2.1-EXT',
      name: 'Pendalaman Diseminasi Eksternal Ruang Layanan & Persidangan',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
  ],
  [
    {
      code: '2.1.2-EXT',
      name: 'Pendalaman Briefing Layanan Garda Depan (PTSP & Keamanan)',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
    {
      code: '3.3-EXT',
      name: 'Pendalaman Penyegaran E-Learning Pengendalian Gratifikasi',
      weightLabel: 'Pendalaman',
      weight: 0,
    },
  ],
];

export function getMandatoryControlsForSlot(
  slotIndex: number,
  upgLevel: UpgLevel
): {
  slotLabel: string;
  slotTitle: string;
  isContextualRotation: boolean;
  controls: PrioritySlotControlDef[];
} {
  if (slotIndex < PRIORITY_QUEUE_SCHEMA.length) {
    const schema = PRIORITY_QUEUE_SCHEMA[slotIndex];
    const filtered = schema.controls.filter(
      (c) => !c.tk2Only || upgLevel === 'UPG Tingkat 2'
    );
    return {
      slotLabel: schema.slotLabel,
      slotTitle: schema.title,
      isContextualRotation: false,
      controls: filtered,
    };
  }

  const rotIdx = (slotIndex - PRIORITY_QUEUE_SCHEMA.length) % SLOT_11_PLUS_ROTATION.length;
  return {
    slotLabel: `Pilihan Ke-${slotIndex + 1}`,
    slotTitle:
      'Rotasi Kontekstual Pendalaman Sosialisasi / Diseminasi (Tanpa Mengulang 1.1 & 1.2)',
    isContextualRotation: true,
    controls: SLOT_11_PLUS_ROTATION[rotIdx],
  };
}

export const RECOMMENDED_15_RISK_CODES: readonly string[] = [
  'R.12',
  'R.01',
  'R.13',
  'R.07',
  'R.25',
  'R.14',
  'R.17',
  'R.50',
  'R.44',
  'R.16',
  'R.37',
  'R.22',
  'R.40',
  'R.42',
  'R.46',
];

export interface RiskMandatoryMapping {
  packageTitle: string;
  rationale: string;
  isContextualRotation: boolean;
  controls: PrioritySlotControlDef[];
}

export const RISK_TO_MANDATORY_CONTROLS_MAP: Record<string, RiskMandatoryMapping> = {
  'R.12': {
    packageTitle: 'Perangkat Dasar Pengendalian Gratifikasi (Program 1)',
    rationale:
      'Pencegahan penerimaan parsel/voucher hari raya memerlukan Tim UPG aktif serta Pedoman Internal dan SOP penolakan/pelaporan gratifikasi.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[0].controls,
  },
  'R.01': {
    packageTitle: 'Sosialisasi Pemangku Kepentingan Eksternal',
    rationale:
      'Risiko PBJ bersumber dari interaksi dengan calon penyedia eksternal sehingga dikendalikan langsung lewat sosialisasi anti-gratifikasi ke mitra/vendor.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[1].controls,
  },
  'R.13': {
    packageTitle: 'Sertifikasi E-Learning Pengendalian Gratifikasi',
    rationale:
      'Risiko honorarium & sponsorship eksternal dikendalikan melalui pemahaman batas kewajaran gratifikasi dan kewajiban pelaporan 30 hari kerja.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[2].controls,
  },
  'R.07': {
    packageTitle: 'Sosialisasi Internal Seluruh Pegawai',
    rationale:
      'Risiko mutasi/promosi/penilaian kinerja bersumber dari relasi internal pegawai sehingga membutuhkan penguatan pemahaman integritas seluruh aparatur.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[3].controls,
  },
  'R.25': {
    packageTitle: 'Briefing Petugas PTSP',
    rationale:
      'Risiko pelicin antrean layanan di loket terpadu dikendalikan langsung melalui briefing berkala bagi seluruh petugas PTSP.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[4].controls,
  },
  'R.14': {
    packageTitle: 'Briefing Keamanan & Tenaga Alih Daya (+ Wilayah Hukum Tk II)',
    rationale:
      'Risiko akses tamu non-prosedural melibatkan petugas keamanan/resepsionis/alih daya sebagai garda pengawas pintu masuk area terbatas.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[5].controls,
  },
  'R.17': {
    packageTitle: 'Paket Diseminasi Internal Digital (4 Media × 0,75%)',
    rationale:
      'Risiko kebocoran informasi perkara/draf putusan digital dikendalikan melalui pengingat etik & kerahasiaan data di seluruh kanal digital internal.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[6].controls,
  },
  'R.50': {
    packageTitle: 'Paket Diseminasi Internal Fisik / Audio (4 Media × 0,75%)',
    rationale:
      'Risiko integritas pembangunan Zona Integritas (WBK/WBBM) & SMAP dikendalikan melalui media publikasi fisik, audio himbauan, dan papan ZI.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[7].controls,
  },
  'R.44': {
    packageTitle: 'Paket Diseminasi Eksternal Persidangan / Publik (4 Media × 0,857%)',
    rationale:
      'Risiko pungutan antrean & layanan ruang sidang dikendalikan lewat media informasi anti-gratifikasi di ruang sidang, ruang tunggu, dan PTSP.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[8].controls,
  },
  'R.16': {
    packageTitle: 'Paket Diseminasi Eksternal Layanan / Aplikasi (3 Media × 0,857%)',
    rationale:
      'Risiko pendaftaran perkara (e-Court/manual) dikendalikan melalui banner/pop-up SIPP & e-Court, website resmi, dan edukasi publik daring.',
    isContextualRotation: false,
    controls: PRIORITY_QUEUE_SCHEMA[9].controls,
  },
  'R.37': {
    packageTitle: 'Pendalaman Integritas Pemeriksaan Perkara & Larangan Ex-Parte',
    rationale:
      'Risiko suap/gratifikasi terhadap Majelis Hakim diperkuat melalui pendalaman sosialisasi etik internal dan pengingat digital berkala.',
    isContextualRotation: true,
    controls: [
      {
        code: '2.1.1-EXT',
        name: 'Pendalaman Sosialisasi Internal: Larangan Komunikasi Ex-Parte & Integritas Majelis Hakim',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
      {
        code: '3.1.1-EXT',
        name: 'Pendalaman Diseminasi Internal Digital: Pengingat Kode Etik & Audit SMAP Berkala',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
    ],
  },
  'R.22': {
    packageTitle: 'Pendalaman Transparansi Panjar & Jurnal Biaya Perkara',
    rationale:
      'Risiko penyalahgunaan taksiran panjar biaya perkara dikendalikan lewat sosialisasi eksternal SKUM/VA dan publikasi tarif resmi di ruang layanan.',
    isContextualRotation: true,
    controls: [
      {
        code: '2.2.1-EXT',
        name: 'Pendalaman Sosialisasi Eksternal: Transparansi SKUM, Radius & Pembayaran Non-Tunai (VA)',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
      {
        code: '3.2.1-EXT',
        name: 'Pendalaman Diseminasi Eksternal: Publikasi Kalkulator Biaya Perkara di Ruang Layanan & PTSP',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
    ],
  },
  'R.40': {
    packageTitle: 'Pendalaman Integritas Penyampaian Relaas & Layanan Lapangan',
    rationale:
      'Risiko rekayasa relaas dan uang jalan jurusita dikendalikan melalui briefing garda depan lapangan serta penyegaran materi e-learning.',
    isContextualRotation: true,
    controls: [
      {
        code: '2.1.2-EXT',
        name: 'Pendalaman Briefing Layanan Garda Depan: Larangan Pungutan Biaya Panggilan & Geotagging Relaas',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
      {
        code: '3.3-EXT',
        name: 'Pendalaman Penyegaran E-Learning Pengendalian Gratifikasi bagi Jurusita & Kepaniteraan',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
    ],
  },
  'R.42': {
    packageTitle: 'Pendalaman Kemandirian Biaya Pemeriksaan Setempat (Descente)',
    rationale:
      'Risiko penerimaan jamuan atau transportasi saat Pemeriksaan Setempat dikendalikan lewat penguatan komitmen internal dan edukasi pihak berperkara.',
    isContextualRotation: true,
    controls: [
      {
        code: '2.1.1-EXT',
        name: 'Pendalaman Sosialisasi Internal: Pakta Kemandirian Akomodasi & Transportasi Tim Descente',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
      {
        code: '3.2.1-EXT',
        name: 'Pendalaman Diseminasi Eksternal: Pemberitahuan Resmi Larangan Jamuan/Fasilitas Pemeriksaan Setempat',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
    ],
  },
  'R.46': {
    packageTitle: 'Pendalaman Independensi Pengawasan & Penolakan Fasilitasi Obrik',
    rationale:
      'Risiko penerimaan jamuan/hotel dari obrik saat audit dikendalikan lewat sosialisasi pakta integritas obrik-auditor dan penyegaran e-learning pengawasan.',
    isContextualRotation: true,
    controls: [
      {
        code: '2.2.1-EXT',
        name: 'Pendalaman Sosialisasi Pemangku Kepentingan: Pakta Integritas Entry Meeting Pengawasan & Anti-Jamuan',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
      {
        code: '3.3-EXT',
        name: 'Pendalaman Penyegaran E-Learning Kode Etik Pemeriksa & Pelaporan Penolakan Fasilitas',
        weightLabel: 'Pendalaman',
        weight: 0,
      },
    ],
  },
};

export function getMandatoryControlsForRisk(
  kodeRisiko: string,
  slotIndex: number,
  upgLevel: UpgLevel
): {
  slotLabel: string;
  slotTitle: string;
  rationale?: string;
  isContextualRotation: boolean;
  controls: PrioritySlotControlDef[];
} {
  const seqMatch = /^R\.(\d+)$/i.exec(kodeRisiko.trim());
  const seqIdx = seqMatch ? Number(seqMatch[1]) - 1 : -1;
  const sourceCodeFromSeq =
    seqIdx >= 0 && seqIdx < RECOMMENDED_15_RISK_CODES.length
      ? RECOMMENDED_15_RISK_CODES[seqIdx]
      : undefined;
  const fallbackSourceCode =
    slotIndex >= 0 && slotIndex < RECOMMENDED_15_RISK_CODES.length
      ? RECOMMENDED_15_RISK_CODES[slotIndex]
      : undefined;

  const mapped =
    RISK_TO_MANDATORY_CONTROLS_MAP[kodeRisiko] ??
    (sourceCodeFromSeq
      ? RISK_TO_MANDATORY_CONTROLS_MAP[sourceCodeFromSeq]
      : undefined) ??
    (fallbackSourceCode
      ? RISK_TO_MANDATORY_CONTROLS_MAP[fallbackSourceCode]
      : undefined);

  if (mapped) {
    const filtered = mapped.controls.filter(
      (c) => !c.tk2Only || upgLevel === 'UPG Tingkat 2'
    );
    return {
      slotLabel: `R.${slotIndex + 1}`,
      slotTitle: mapped.packageTitle,
      rationale: mapped.rationale,
      isContextualRotation: mapped.isContextualRotation,
      controls: filtered,
    };
  }
  return getMandatoryControlsForSlot(slotIndex, upgLevel);
}

export interface Recommended15RiskItem extends UnifiedRiskItem {
  sourceKodeRisiko: string;
}

export function getRecommended15Risks(
  riskLibrary: UnifiedRiskItem[]
): Recommended15RiskItem[] {
  const activeItems = riskLibrary.filter((r) => r.isActive);
  const pool = activeItems.length >= 15 ? activeItems : riskLibrary;
  const byCode = new Map(pool.map((r) => [r.kodeRisiko, r]));
  const picked: UnifiedRiskItem[] = [];
  const used = new Set<string>();

  RECOMMENDED_15_RISK_CODES.forEach((code) => {
    const found = byCode.get(code);
    if (found && !used.has(found.kodeRisiko)) {
      picked.push(found);
      used.add(found.kodeRisiko);
    }
  });

  if (picked.length < 15) {
    for (const item of pool) {
      if (picked.length >= 15) break;
      if (!used.has(item.kodeRisiko)) {
        picked.push(item);
        used.add(item.kodeRisiko);
      }
    }
  }

  return picked.map((item, idx) => ({
    ...item,
    kodeRisiko: `R.${idx + 1}`,
    sourceKodeRisiko: item.kodeRisiko,
  }));
}


// =============================================================================
// BANK DATA PUSTAKA RISIKO TERPADU (58 RISIKO GENERAL LINTAS SATKER: R.01 - R.58)
// =============================================================================

export const INITIAL_UNIFIED_RISK_LIBRARY: UnifiedRiskItem[] = [
  {
    kodeRisiko: 'R.01',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengadaan Barang dan Jasa (PBJ) — Spesifikasi Teknis & HPS',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pengaturan spesifikasi teknis atau penggelembungan HPS dengan imbalan dari calon penyedia PBJ.',
    deskripsi:
      'PPK, Pokja Pemilihan, atau Pejabat Pengadaan menerima gratifikasi untuk mengarahkan spesifikasi teknis, KAK, atau Harga Perkiraan Sendiri (HPS) kepada penyedia tertentu.',
    penyebabUtama:
      'Komunikasi informal pra-tender antara pejabat pengadaan dengan vendor serta minimnya reviu independen HPS.',
    dampakPotensial:
      'Persaingan usaha tidak sehat, pemahalan harga kontrak, dan temuan kerugian negara oleh auditor.',
    nonMandatoryControls: [
      {
        nama: 'Reviu berjenjang KAK, spesifikasi teknis, dan kertas kerja HPS berbasis survei pasar pembanding',
        buktiDukung: 'Berita Acara Reviu HPS & Kertas Kerja Survei Pasar',
      },
      {
        nama: 'Penandatanganan Pakta Integritas PBJ khusus antara PPK, Pejabat Pengadaan, dan Penyedia',
        buktiDukung: 'Dokumen Pakta Integritas PBJ Bertandatangan',
      },
      {
        nama: 'Pencatatan dan pembatasan komunikasi pra-tender melalui portal LPSE/SPSE resmi',
        buktiDukung: 'Log Komunikasi SPSE & Daftar Hadir Aanwijzing',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.02',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengadaan Barang dan Jasa (PBJ) — Evaluasi & Penunjukan Penyedia',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan komisi atau fee dalam proses evaluasi penawaran, e-purchasing, dan penunjukan langsung.',
    deskripsi:
      'Aparatur pengadaan menerima komisi persentase nilai kontrak dari pemenang e-katalog atau pengadaan langsung.',
    penyebabUtama:
      'Diskresi pemilihan penyedia di e-katalog tanpa dokumentasi pembandingan harga/kualitas yang objektif.',
    dampakPotensial:
      'Penurunan mutu barang/jasa yang diterima satker dan pelanggaran integritas pengadaan.',
    nonMandatoryControls: [
      {
        nama: 'Matriks pembandingan minimal 3 penyedia e-katalog sebelum klik pembelian',
        buktiDukung: 'Kertas Kerja Pembandingan Penyedia E-Katalog',
      },
      {
        nama: 'Deklarasi bebas benturan kepentingan seluruh tim pengadaan pada setiap paket PBJ',
        buktiDukung: 'Surat Pernyataan Bebas Benturan Kepentingan',
      },
      {
        nama: 'Audit internal berkala atas paket pengadaan langsung bernilai di atas batas tertentu',
        buktiDukung: 'Laporan Hasil Reviu Pengadaan Internal',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.03',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengadaan Barang dan Jasa (PBJ) — Serah Terima & Pembayaran Kontrak',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pemberian imbalan kepada PPK/tim pemeriksa hasil pekerjaan agar meloloskan serah terima yang tidak sesuai spesifikasi.',
    deskripsi:
      'Penyedia memberikan hadiah atau fasilitas untuk mempercepat penerbitan BAST atau mengabaikan kekurangan volume/kualitas pekerjaan.',
    penyebabUtama:
      'Pemeriksaan fisik tidak menggunakan daftar uji teknis terukur dan dilakukan tanpa pendampingan saksi.',
    dampakPotensial:
      'Kerugian keuangan negara akibat pembayaran penuh atas pekerjaan cacat mutu atau kurang volume.',
    nonMandatoryControls: [
      {
        nama: 'Pemeriksaan fisik bersama dengan checklist spesifikasi teknis dan dokumentasi foto berstempel waktu',
        buktiDukung: 'Berita Acara Pemeriksaan Hasil Pekerjaan & Foto',
      },
      {
        nama: 'Pemisahan fungsi antara pejabat pemeriksa fisik (PjPHP/Tim Teknis) dan pejabat penandatangan SPM',
        buktiDukung: 'SK Pembagian Tugas Tim Pemeriksa & Bendahara',
      },
      {
        nama: 'Penerapan klausa pemotongan pembayaran/denda otomatis atas keterlambatan atau deviasi mutu',
        buktiDukung: 'Perhitungan Denda Keterlambatan & Bukti Setor PNBP',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.04',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengelolaan Keuangan & Pembayaran Tagihan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas pengelola keuangan menerima uang terima kasih untuk mempercepat verifikasi SPM/SP2D.',
    deskripsi:
      'Bendahara pengeluaran atau PPSPM menerima tips dari pihak ketiga atau internal guna mendahulukan pencairan tagihan tertentu.',
    penyebabUtama:
      'Antrean pencairan tagihan tidak dipantau melalui sistem antrean terbuka berdasarkan tanggal masuk berkas.',
    dampakPotensial:
      'Diskriminasi pelayanan pembayaran dan tumbuhnya praktik pungutan tidak resmi.',
    nonMandatoryControls: [
      {
        nama: 'Penerapan sistem antrean berkas tagihan FIFO dengan SLA waktu verifikasi maksimal',
        buktiDukung: 'Register Antrean Tagihan & Log Waktu Verifikasi SPM',
      },
      {
        nama: 'Penggunaan transaksi non-tunai (CMS/Virtual Account) untuk seluruh pembayaran pihak ketiga',
        buktiDukung: 'Rekening Koran & Bukti Transfer CMS',
      },
      {
        nama: 'Pemantauan berkala oleh KPA atas umur berkas tagihan yang belum diproses',
        buktiDukung: 'Laporan Monitoring Penyelesaian Tagihan Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.05',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pelaksanaan Perjalanan Dinas',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan fasilitas akomodasi/transportasi atau cashback agen perjalanan dinas di luar ketentuan.',
    deskripsi:
      'Pegawai atau pengelola perjalanan dinas menerima komisi agen travel, upgrade kamar/tiket gratis, atau fasilitas dari satker tujuan.',
    penyebabUtama:
      'Pembelian tiket/hotel tidak terpusat dan bukti pertanggungjawaban tidak diverifikasi silang dengan tarif riil.',
    dampakPotensial:
      'Temuan kelebihan bayar perjalanan dinas dan pelanggaran netralitas aparatur.',
    nonMandatoryControls: [
      {
        nama: 'Verifikasi silang kode booking tiket dan invoice hotel terhadap tarif resmi maskapai/akomodasi',
        buktiDukung: 'Kertas Kerja Verifikasi Pertanggungjawaban Perjadin',
      },
      {
        nama: 'Pakta larangan menerima fasilitas penjemputan/penginapan dari pihak yang diaudit/dibina',
        buktiDukung: 'Surat Tugas & Pernyataan Integritas Perjalanan Dinas',
      },
      {
        nama: 'Pembelian tiket/akomodasi melalui kontrak korporasi atau penyedia resmi non-komisi personal',
        buktiDukung: 'Rekapitulasi Pembelian Perjalanan Dinas Terpusat',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.06',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengelolaan & Pemanfaatan Barang Milik Negara (BMN)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pengelola aset menerima imbalan dalam sewa, pemanfaatan, atau penghapusan BMN.',
    deskripsi:
      'Petugas BMN menerima pemberian dari calon penyewa kantin/ATM atau pembeli lelang penghapusan BMN agar memenangkan pihak tertentu.',
    penyebabUtama:
      'Kurangnya keterbukaan pengumuman lelang/sewa BMN dan penilaian taksiran harga tanpa tim penilai independen.',
    dampakPotensial:
      'Penerimaan PNBP dari pemanfaatan BMN tidak optimal dan penyalahgunaan aset negara.',
    nonMandatoryControls: [
      {
        nama: 'Pelaksanaan lelang penghapusan dan pemanfaatan BMN wajib melalui KPKNL secara terbuka',
        buktiDukung: 'Risalah Lelang KPKNL & Surat Persetujuan Pengelola Barang',
      },
      {
        nama: 'Publikasi terbuka peluang kerja sama pemanfaatan ruang/kantin/ATM di papan pengumuman & website',
        buktiDukung: 'Tangkapan Layar Pengumuman Terbuka Pemanfaatan BMN',
      },
      {
        nama: 'Opname fisik BMN berkala setiap semester dengan melibatkan pengawas internal',
        buktiDukung: 'Berita Acara Opname Fisik & Rekonsiliasi SIMAN',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.07',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Manajemen Kepegawaian — Mutasi, Promosi & Penilaian Kinerja',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pejabat berwenang menerima pemberian terkait usulan mutasi, promosi jabatan, atau penugasan strategis.',
    deskripsi:
      'Terjadinya pemberian hadiah atau janji dalam proses Baperjakat, pengusulan promosi, atau penempatan posisi strategis.',
    penyebabUtama:
      'Kriteria penilaian kompetensi dan rekam jejak belum sepenuhnya berbasis data terukur dan terbuka.',
    dampakPotensial:
      'Penempatan SDM tidak berbasis meritokrasi dan menurunnya integritas organisasi.',
    nonMandatoryControls: [
      {
        nama: 'Pengambilan keputusan mutasi/promosi berbasis skor kinerja objektif dalam rapat pleno Baperjakat',
        buktiDukung: 'Notulen Rapat Baperjakat & Matriks Penilaian Merit',
      },
      {
        nama: 'Kanal pengaduan internal kerahasiaan pelapor atas indikasi suap mutasi/promosi',
        buktiDukung: 'Laporan Monitoring Kanal Pengaduan Kepegawaian',
      },
      {
        nama: 'Deklarasi bebas benturan kepentingan anggota tim penilai/Baperjakat',
        buktiDukung: 'Formulir Deklarasi Benturan Kepentingan Baperjakat',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.08',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Rekrutmen Pegawai / PPNPN / Tenaga Alih Daya',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Panitia seleksi menerima gratifikasi untuk meloloskan pelamar tenaga alih daya atau PPNPN.',
    deskripsi:
      'Panitia atau pejabat pembina menerima uang/hadiah dari keluarga pelamar atau vendor tenaga alih daya dalam proses seleksi.',
    penyebabUtama:
      'Bobot wawancara subjektif lebih dominan dibanding tes tertulis/praktik yang objektif.',
    dampakPotensial:
      'Kualitas tenaga pendukung rendah dan mencoreng kredibilitas lembaga peradilan.',
    nonMandatoryControls: [
      {
        nama: 'Penggunaan rubrik penilaian wawancara terstandar dengan minimal 3 pewawancara lintas bagian',
        buktiDukung: 'Lembar Rubrik Penilaian & Rekap Nilai Gabungan',
      },
      {
        nama: 'Publikasi hasil seleksi tiap tahapan secara transparan di website resmi satker',
        buktiDukung: 'Pengumuman Hasil Seleksi di Website Satker',
      },
      {
        nama: 'Penegasan klausul larangan pungutan dalam pengumuman rekrutmen',
        buktiDukung: 'Dokumen Pengumuman Rekrutmen Resmi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.09',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengelolaan Layanan Pos Bantuan Hukum (Posbakum)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan komisi atau fasilitas dari lembaga pemberi bantuan hukum rekanan Posbakum.',
    deskripsi:
      'Aparatur pengelola Posbakum menerima imbalan dalam seleksi penyedia layanan atau pencairan termin pembayaran Posbakum.',
    penyebabUtama:
      'Hubungan kemitraan jangka panjang dengan satu lembaga bantuan hukum tanpa evaluasi kinerja terukur.',
    dampakPotensial:
      'Layanan hukum bagi masyarakat tidak mampu menurun kualitasnya dan berpotensi menjadi temuan audit.',
    nonMandatoryControls: [
      {
        nama: 'Evaluasi kepuasan penerima layanan Posbakum dan kesesuaian jam layanan petugas secara bulanan',
        buktiDukung: 'Laporan Evaluasi Bulanan Kinerja Posbakum',
      },
      {
        nama: 'Verifikasi daftar hadir dan log konsultasi layanan Posbakum sebelum pencairan termin',
        buktiDukung: 'Daftar Hadir & Rekap Log Layanan Posbakum',
      },
      {
        nama: 'Seleksi terbuka penyedia Posbakum sesuai ketentuan pengadaan jasa lainnya',
        buktiDukung: 'Berita Acara Evaluasi & Penetapan Penyedia Posbakum',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.10',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengelolaan Sistem Teknologi Informasi & Dukungan Vendor TI',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Aparatur TI menerima hadiah, lisensi personal, atau fasilitas dari vendor perangkat keras/lunak.',
    deskripsi:
      'Staf atau pengelola TI menerima pemberian dari vendor dalam pemeliharaan jaringan, pengadaan perangkat, atau layanan purnajual.',
    penyebabUtama:
      'Ketergantungan tinggi pada satu vendor pemeliharaan tanpa dokumentasi SLA pekerjaan yang ketat.',
    dampakPotensial:
      'Keputusan perpanjangan kontrak TI tidak objektif dan munculnya kerentanan keamanan data.',
    nonMandatoryControls: [
      {
        nama: 'Pencatatan seluruh aktivitas pemeliharaan vendor TI dalam log tiket internal',
        buktiDukung: 'Log Tiket Pemeliharaan & Berita Acara Servis TI',
      },
      {
        nama: 'Reviu spesifikasi pengadaan TI oleh tim lintas unit sebelum diajukan ke PPK',
        buktiDukung: 'Notulen Reviu Kebutuhan Infrastruktur TI',
      },
      {
        nama: 'Audit hak akses administrator sistem informasi lokal secara berkala',
        buktiDukung: 'Laporan Audit Hak Akses & Log Sistem',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.11',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Layanan Informasi Publik (PPID) & Kearsipan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas PPID atau arsip menerima uang terima kasih untuk mempercepat pencarian berkas atau pemberian informasi.',
    deskripsi:
      'Pemohon informasi atau pencari arsip berkas perkara lama memberikan tips kepada petugas agar berkas dicari lebih cepat.',
    penyebabUtama:
      'Arsip perkara lama belum terdigitalisasi penuh sehingga waktu layanan pencarian tidak pasti.',
    dampakPotensial:
      'Layanan informasi menjadi diskriminatif dan melanggar standar keterbukaan informasi publik.',
    nonMandatoryControls: [
      {
        nama: 'Pelacakan permohonan PPID melalui register digital dengan SLA maksimal sesuai SK KMA',
        buktiDukung: 'Register Permohonan PPID & Bukti Penyampaian Informasi',
      },
      {
        nama: 'Digitalisasi bertahap arsip inaktif dan penataan indeks rak arsip berbasis kode batang',
        buktiDukung: 'Daftar Arsip Terdigitalisasi & Peta Lokasi Arsip',
      },
      {
        nama: 'Penempatan informasi tarif PNBP resmi (Rp0 untuk informasi gratis) di meja PPID',
        buktiDukung: 'Foto Papan Informasi Tarif & Maklumat Pelayanan PPID',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.12',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Relasi Kelembagaan & Hari Besar Keagamaan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan parsel, voucher belanja, atau uang elektronik dari mitra kerja atau kuasa hukum menjelang hari raya.',
    deskripsi:
      'Aparatur menerima bingkisan hari raya, kalender eksklusif bernilai ekonomis, atau e-wallet dari pihak eksternal.',
    penyebabUtama:
      'Budaya permisif yang menganggap bingkisan hari raya sebagai bentuk silaturahmi biasa.',
    dampakPotensial:
      'Melemahkan budaya integritas dan menimbulkan persepsi keberpihakan kepada pemberi.',
    nonMandatoryControls: [
      {
        nama: 'Penerbitan surat edaran pimpinan satker larangan menerima/memberi parsel sebelum hari raya',
        buktiDukung: 'Surat Edaran Pimpinan & Bukti Sebaran Internal/Eksternal',
      },
      {
        nama: 'Penyediaan posko/formulir pelaporan penolakan dan penyerahan bingkisan di UPG satker',
        buktiDukung: 'Register Penerimaan/Penolakan Parsel Tim UPG',
      },
      {
        nama: 'Penyaluran barang gratifikasi mudah rusak yang ditolak/terlanjur diterima ke panti sosial sesuai prosedur',
        buktiDukung: 'Berita Acara Penyaluran & Bukti Lapor UPG Pusat/KPK',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.13',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Kegiatan Eksternal, Narasumber & Sponsorship',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan honorarium tidak wajar atau sponsorship dari pihak eksternal saat menjadi narasumber/peserta kegiatan.',
    deskripsi:
      'Hakim atau aparatur menerima honorarium melebihi SBM, fasilitas wisata, atau dukungan dana kegiatan HUT/olahraga dari mitra.',
    penyebabUtama:
      'Kurangnya verifikasi undangan narasumber oleh pimpinan dan pemahaman batas kewajaran honorarium.',
    dampakPotensial:
      'Timbulnya hutang budi kelembagaan atau personal terhadap pihak penyelenggara/sponsor.',
    nonMandatoryControls: [
      {
        nama: 'Verifikasi surat tugas pimpinan atas setiap undangan narasumber dari pihak eksternal',
        buktiDukung: 'Surat Undangan & Surat Tugas Resmi Pimpinan',
      },
      {
        nama: 'Pelaporan penerimaan honorarium/fasilitas kegiatan eksternal ke UPG dalam 30 hari kerja',
        buktiDukung: 'Salinan Laporan Gratifikasi / Konfirmasi UPG',
      },
      {
        nama: 'Larangan penggalangan dana sponsorship kegiatan internal satker kepada pihak ketiga/mitra',
        buktiDukung: 'Nota Dinas Larangan Sponsorship Kegiatan Satker',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.14',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Keamanan & Tata Kelola Akses Tamu Non-Prosedural',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas keamanan atau resepsionis menerima tips untuk mengatur akses pertemuan dengan hakim/pejabat.',
    deskripsi:
      'Satpam/resepsionis menerima uang pelicin dari pengunjung atau advokat agar diizinkan masuk area terbatas tanpa izin resmi.',
    penyebabUtama:
      'Pengawasan buku tamu elektronik dan akses kartu pintar area terbatas belum ditegakkan konsisten.',
    dampakPotensial:
      'Terjadinya pertemuan terlarang (ex-parte) yang mengancam independensi peradilan dan standar SMAP.',
    nonMandatoryControls: [
      {
        nama: 'Penegakan akses pintu terbatas (access card/CCTV) dan pencatatan tamu wajib di resepsionis',
        buktiDukung: 'Log Buku Tamu Digital & Rekaman Pemantauan CCTV',
      },
      {
        nama: 'Penyediaan ruang tamu khusus terbuka yang terpantau CCTV untuk seluruh pertemuan resmi',
        buktiDukung: 'Foto Ruang Tamu Terbuka & Register Penggunaan Ruang',
      },
      {
        nama: 'Pemeriksaan acak buku tamu dan rekaman CCTV area terbatas oleh Hakim Pengawas/Ketua',
        buktiDukung: 'Laporan Pengawasan Akses Tamu Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.15',
    prosesBisnis: 'Administrasi Umum',
    subproses: 'Pengelolaan Persediaan, ATK & Pemeliharaan Gedung',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan hadiah atau potongan pribadi dari penyedia ATK, percetakan, atau jasa pemeliharaan gedung.',
    deskripsi:
      'Pengelola rumah tangga atau persediaan menerima komisi/barang pribadi dari toko langganan atau kontraktor perbaikan gedung.',
    penyebabUtama:
      'Pembelian rutin bernilai kecil dilakukan berulang ke penyedia yang sama tanpa rotasi atau perbandingan harga.',
    dampakPotensial:
      'Pemborosan belanja operasional dan pengadaan barang persediaan fiktif/tidak sesuai kebutuhan.',
    nonMandatoryControls: [
      {
        nama: 'Pencatatan kartu kendali persediaan berbasis aplikasi untuk setiap barang masuk dan keluar',
        buktiDukung: 'Laporan Mutasi Persediaan Bulanan & Kartu Stok',
      },
      {
        nama: 'Verifikasi nota pembelian rutin dengan bukti fisik barang oleh pejabat pembuat komitmen',
        buktiDukung: 'Berita Acara Pemeriksaan Belanja Operasional',
      },
      {
        nama: 'Rotasi dan perbandingan harga minimal 2–3 penyedia untuk pemeliharaan gedung rutin',
        buktiDukung: 'Dokumen Survei Harga Pembanding Pemeliharaan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.16',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pendaftaran Perkara & Verifikasi Berkas Awal (e-Court / Manual)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas pendaftaran menerima imbalan untuk meloloskan berkas perkara yang tidak lengkap atau memprioritaskan antrean.',
    deskripsi:
      'Petugas meja pendaftaran menerima uang terima kasih dari kuasa hukum untuk memperbaiki/melengkapi berkas di luar prosedur atau mendahulukan registrasi.',
    penyebabUtama:
      'Tingginya antrean pendaftaran manual atau kurangnya pemahaman pengguna atas standar kelengkapan berkas.',
    dampakPotensial:
      'Ketidakadilan layanan pendaftaran perkara dan potensi cacat formal berkas perkara.',
    nonMandatoryControls: [
      {
        nama: 'Optimalisasi pendaftaran perkara secara elektronik melalui e-Court/e-Berpadu tanpa tatap muka',
        buktiDukung: 'Persentase Pendaftaran Elektronik & Log Verifikasi e-Court',
      },
      {
        nama: 'Checklist kelengkapan berkas baku yang ditandatangani petugas dan pemohon saat penyerahan',
        buktiDukung: 'Formulir Checklist Kelengkapan Berkas Pendaftaran',
      },
      {
        nama: 'Pemantauan antrean elektronik PTSP dengan batas waktu layanan per berkas',
        buktiDukung: 'Laporan SLA Antrean Layanan Meja Pendaftaran',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.17',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Kerahasiaan Informasi Perkara, Jadwal & Draf Putusan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pembocoran informasi susunan majelis, jadwal penetapan, atau draf putusan sebelum diucapkan dengan imbalan.',
    deskripsi:
      'Aparatur kepaniteraan atau staf membocorkan isi pertimbangan atau amar putusan sebelum sidang pembacaan putusan kepada salah satu pihak.',
    penyebabUtama:
      'Pengamanan akun SIPP/dokumen draf putusan bersama di komputer kerja belum terenkripsi atau diaudit.',
    dampakPotensial:
      'Hilangnya integritas putusan pengadilan dan peluang intervensi pihak berperkara.',
    nonMandatoryControls: [
      {
        nama: 'Pembatasan hak akses folder draf putusan dan audit log aktivitas pengguna SIPP',
        buktiDukung: 'Laporan Audit Log Akses SIPP & Kebijakan Hak Akses',
      },
      {
        nama: 'Pengucapan putusan di persidangan terbuka/e-Litigasi sesuai jadwal tanpa penundaan tak beralasan',
        buktiDukung: 'Monitor Kepatuhan Jadwal Putusan SIPP',
      },
      {
        nama: 'Pakta kerahasiaan informasi perkara bagi seluruh Panitera Pengganti dan staf kepaniteraan',
        buktiDukung: 'Dokumen Pakta Kerahasiaan Informasi Perkara',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.18',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengambilan Salinan Putusan & Akta Cerai / Produk Pengadilan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas produk pengadilan meminta atau menerima uang percepatan penerbitan salinan putusan/akta.',
    deskripsi:
      'Pihak berperkara memberikan tips kepada petugas agar salinan putusan, kutipan akta cerai, atau penetapan segera dicetak dan diserahkan.',
    penyebabUtama:
      'Keterlambatan minutasi berkas dan tidak adanya pelacakan status penerbitan salinan secara real-time.',
    dampakPotensial:
      'Terciptanya praktik pungli percepatan layanan produk peradilan.',
    nonMandatoryControls: [
      {
        nama: 'Notifikasi otomatis kesiapan produk pengadilan (SMS/WhatsApp gateway atau portal web)',
        buktiDukung: 'Log Notifikasi Produk Pengadilan & Bukti Pengambilan',
      },
      {
        nama: 'Pemantauan ketepatan waktu minutasi (One Day Minute / One Day Publish) di SIPP',
        buktiDukung: 'Laporan Kepatuhan Minutasi & Publikasi Putusan',
      },
      {
        nama: 'Penyerahan salinan putusan elektronik melalui e-Court dengan biaya PNBP resmi terintegrasi',
        buktiDukung: 'Rekapitulasi Penyerahan Salinan Elektronik & Bukti PNBP',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.19',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengiriman Berkas Banding, Kasasi & Peninjauan Kembali',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan imbalan untuk mempercepat atau memperlambat pengiriman bundel B berkas upaya hukum.',
    deskripsi:
      'Petugas kepaniteraan upaya hukum menerima pemberian dari pihak untuk menahan sementara atau mendahulukan pengiriman berkas ke PT/MA.',
    penyebabUtama:
      'Tidak ada kontrol tanggal jatuh tempo inzage dan pengiriman berkas upaya hukum yang terpantau pimpinan.',
    dampakPotensial:
      'Tertundanya kepastian hukum dan potensi kedaluwarsa hak pihak berperkara.',
    nonMandatoryControls: [
      {
        nama: 'Monitoring otomatis tenggat waktu pemberitahuan, inzage, dan pengiriman berkas banding/kasasi/PK',
        buktiDukung: 'Dashboard Kontrol Tenggat Upaya Hukum SIPP',
      },
      {
        nama: 'Pengiriman berkas elektronik upaya hukum secara penuh melalui fitur e-Bundel/SIPP Terintegrasi',
        buktiDukung: 'Bukti Kirim Elektronik & Resi Pengiriman Fisik Resmi',
      },
      {
        nama: 'Verifikasi silang register upaya hukum oleh Panitera Muda secara mingguan',
        buktiDukung: 'Laporan Verifikasi Register Upaya Hukum Mingguan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.20',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Layanan Meja Informasi, Pengaduan & Bantuan e-Court Corner',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas bantuan e-Court/PTSP menerima uang jasa pendampingan pengunggahan dokumen dari pencari keadilan.',
    deskripsi:
      'Petugas pojok e-Court menerima tips dari masyarakat awam setelah membantu pemindaian atau pengunggahan gugatan/jawaban.',
    penyebabUtama:
      'Pengguna layanan menganggap bantuan teknis petugas di pojok e-Court sebagai jasa konsultasi berbayar.',
    dampakPotensial:
      'Pencari keadilan terbebani biaya non-resmi dan citra layanan gratis PTSP rusak.',
    nonMandatoryControls: [
      {
        nama: 'Pemasangan penanda "Seluruh Layanan Pendampingan e-Court Gratis / Bebas Imbalan" di meja layanan',
        buktiDukung: 'Foto Penanda Bebas Imbalan di Pojok e-Court',
      },
      {
        nama: 'Rotasi petugas piket layanan e-Court Corner secara terjadwal',
        buktiDukung: 'SK & Jadwal Rotasi Petugas PTSP/e-Court',
      },
      {
        nama: 'Survei cepat kepuasan & bebas pungli (QR Code) langsung setelah layanan selesai',
        buktiDukung: 'Rekapitulasi Hasil Survei Persepsi Anti-Korupsi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.21',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengelolaan PNBP Perkara & Pembebasan Biaya (Prodeo)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pungutan atau penerimaan imbalan dalam penerbitan penetapan layanan bebas biaya (Prodeo) dan penyetoran PNBP.',
    deskripsi:
      'Petugas meminta/menerima imbalan untuk meloloskan permohonan perkara prodeo atau menunda penyetoran PNBP hak kepaniteraan.',
    penyebabUtama:
      'Verifikasi syarat tidak mampu belum terstandar dan rekonsiliasi kas PNBP tidak dilakukan harian.',
    dampakPotensial:
      'Masyarakat miskin terhambat akses keadilannya dan terjadi penyimpangan kas PNBP.',
    nonMandatoryControls: [
      {
        nama: 'Pembayaran seluruh PNBP dan panjar biaya perkara langsung via Virtual Account / EDC non-tunai',
        buktiDukung: 'Bukti Billing SIMPONI/VA & Laporan Rekonsiliasi Harian',
      },
      {
        nama: 'Checklist objektif verifikasi dokumen SKTM/DTKS untuk permohonan layanan prodeo',
        buktiDukung: 'Formulir Verifikasi Layanan Pembebasan Biaya (Prodeo)',
      },
      {
        nama: 'Pemeriksaan kas register keuangan perkara secara mendadak oleh Hakim Pengawas Bidang',
        buktiDukung: 'Berita Acara Pemeriksaan Kas Harian/Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.22',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengelolaan Biaya Perkara (Panjar & Jurnal Keuangan Perkara)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penyalahgunaan penetapan taksiran panjar biaya perkara atau penerimaan selisih biaya perkara di luar jurnal resmi.',
    deskripsi:
      'Kasir/petugas biaya perkara menerima uang tambahan di luar SKUM atau menetapkan radius panggilan tidak sesuai SK Ketua untuk keuntungan pribadi.',
    penyebabUtama:
      'Kurangnya keterbukaan rincian komponen SKUM dan transaksi biaya tambahan yang masih dilakukan secara tunai.',
    dampakPotensial:
      'Ketidaksesuaian saldo jurnal keuangan perkara dan potensi pungutan liar kepada para pihak.',
    nonMandatoryControls: [
      {
        nama: 'Publikasi terbuka SK Radius & Taksiran Biaya Perkara serta kalkulator estimasi panjar di website/PTSP',
        buktiDukung: 'Salinan SK Radius & Tangkapan Layar Kalkulator Biaya Perkara',
      },
      {
        nama: 'Penerimaan panjar dan tambahan panjar wajib melalui rekening resmi bank (non-tunai) dengan kode VA',
        buktiDukung: 'Rekening Koran Biaya Perkara & Jurnal Keuangan SIPP',
      },
      {
        nama: 'Rekonsiliasi harian antara buku jurnal keuangan perkara di SIPP dengan mutasi rekening bank',
        buktiDukung: 'Berita Acara Rekonsiliasi Keuangan Perkara Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.23',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengembalian Sisa Panjar Biaya Perkara',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pemotongan tidak sah atau penerimaan komisi saat pengembalian sisa panjar biaya perkara.',
    deskripsi:
      'Petugas menunda pemberitahuan sisa panjar atau meminta imbalan agar sisa panjar segera dicairkan kepada pihak yang berhak.',
    penyebabUtama:
      'Para pihak tidak menerima pemberitahuan resmi adanya sisa panjar setelah perkara berkekuatan hukum tetap.',
    dampakPotensial:
      'Pengendapan dana sisa panjar yang rawan disalahgunakan dan keluhan masyarakat atas transparansi biaya.',
    nonMandatoryControls: [
      {
        nama: 'Pemberitahuan otomatis sisa panjar melalui surat/WA/portal pengadilan segera setelah putus',
        buktiDukung: 'Log Pemberitahuan Sisa Panjar & Register Pengembalian',
      },
      {
        nama: 'Transfer langsung pengembalian sisa panjar ke rekening pihak terdaftar (cashless refund)',
        buktiDukung: 'Bukti Transfer Pengembalian Sisa Panjar',
      },
      {
        nama: 'Penyetoran sisa panjar tak bertuan (>6 bulan setelah pemberitahuan) ke kas negara sebagai PNBP sesuai aturan',
        buktiDukung: 'Bukti Setor NTPN Sisa Panjar Tak Diambil ke Kas Negara',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.24',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Legalisasi Alat Bukti & Pendaftaran Surat Kuasa Khusus',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan tips dalam pendaftaran surat kuasa advokat atau pemeteraian/nazegelen alat bukti.',
    deskripsi:
      'Petugas meminta imbalan tambahan untuk percepatan pendaftaran surat kuasa atau mengabaikan syarat verifikasi berita acara sumpah advokat.',
    penyebabUtama:
      'Penumpukan pendaftaran surat kuasa menjelang jadwal sidang tanpa sistem reservasi daring.',
    dampakPotensial:
      'Kelalaian verifikasi keabsahan kuasa hukum dan pelanggaran tata tertib administrasi perkara.',
    nonMandatoryControls: [
      {
        nama: 'Pendaftaran dan verifikasi surat kuasa secara elektronik atau loket khusus dengan SLA jelas',
        buktiDukung: 'Register Elektronik Surat Kuasa & Checklist Verifikasi BAS',
      },
      {
        nama: 'Penegasan tarif PNBP resmi pendaftaran surat kuasa tanpa biaya tambahan',
        buktiDukung: 'Bukti Setor PNBP Surat Kuasa & Papan Tarif Resmi',
      },
      {
        nama: 'Audit berkala kesesuaian berkas surat kuasa dan kelengkapan BAS advokat',
        buktiDukung: 'Laporan Pengawasan Bidang Administrasi Kepaniteraan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.25',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengelolaan Antrean & Layanan PTSP',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas PTSP menerima uang pelicin untuk memotong antrean layanan atau memberikan perlakuan istimewa.',
    deskripsi:
      'Pihak atau perantara memberikan uang kepada petugas PTSP/keamanan agar berkasnya didahulukan melewati antrean pengunjung lain.',
    penyebabUtama:
      'Sistem antrean belum terotomasi penuh dan belum adanya pemantauan waktu layanan per loket secara terbuka.',
    dampakPotensial:
      'Ketidakpuasan publik, munculnya percaloan di sekitar gedung pengadilan, dan turunnya skor zona integritas.',
    nonMandatoryControls: [
      {
        nama: 'Mesin antrean terintegrasi layar monitor publik serta pemantauan CCTV ber-audio di area PTSP',
        buktiDukung: 'Log Mesin Antrean Digital & Foto Pengawasan CCTV PTSP',
      },
      {
        nama: 'Penerapan larangan perantara/calo dan kewajiban verifikasi identitas pemohon di loket PTSP',
        buktiDukung: 'SOP Layanan PTSP & Laporan Penertiban Pengunjung',
      },
      {
        nama: 'Penilaian kinerja harian petugas PTSP oleh Penanggung Jawab PTSP berbasis SLA layanan',
        buktiDukung: 'Laporan Evaluasi SLA Petugas PTSP Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.26',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pelayanan Pendaftaran Badan Hukum / Waarmerking / Surat Keterangan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan gratifikasi dalam penerbitan surat keterangan tidak tersangkut perkara (Eraterang) atau pendaftaran akta.',
    deskripsi:
      'Petugas menerbitkan surat keterangan bebas perkara lebih cepat atau mengabaikan syarat verifikasi identitas dengan menerima imbalan.',
    penyebabUtama:
      'Pemohon membutuhkan surat keterangan dalam waktu mendesak untuk syarat pencalonan/pekerjaan.',
    dampakPotensial:
      'Penerbitan surat keterangan yang tidak akurat datanya dan praktik pungli layanan cepat.',
    nonMandatoryControls: [
      {
        nama: 'Pemanfaatan penuh aplikasi Eraterang/layanan daring dengan alur verifikasi berjenjang otomatis',
        buktiDukung: 'Rekapitulasi Permohonan & Penerbitan via Eraterang',
      },
      {
        nama: 'Standarisasi waktu penyelesaian surat keterangan (Same Day Service) sesuai tarif PNBP resmi',
        buktiDukung: 'Maklumat Standar Pelayanan & Bukti Billing PNBP',
      },
      {
        nama: 'Pencocokan otomatis basis data SIPP sebelum penandatanganan elektronik surat keterangan',
        buktiDukung: 'Log Verifikasi Basis Data Perkara',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.27',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengelolaan Barang Bukti Perkara Pidana / Militer',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Petugas barang bukti menerima imbalan terkait penyimpanan, peminjaman, atau pengembalian barang bukti.',
    deskripsi:
      'Aparatur menerima pemberian agar barang bukti (kendaraan/dokumen) dirawat khusus, dipinjamkan di luar prosedur, atau dipercepat pengembaliannya.',
    penyebabUtama:
      'Minimnya pemeriksaan fisik berkala antara register barang bukti dan kondisi di gudang penyimpanan.',
    dampakPotensial:
      'Rusaknya atau hilangnya barang bukti serta pelanggaran hukum acara pidana.',
    nonMandatoryControls: [
      {
        nama: 'Inventarisasi berkala barang bukti dengan label kode register dan foto kondisi terkini',
        buktiDukung: 'Berita Acara Pemeriksaan Gudang Barang Bukti',
      },
      {
        nama: 'Pengembalian barang bukti wajib disertai berita acara serah terima terbuka tanpa biaya apapun',
        buktiDukung: 'Berita Acara Penyerahan Barang Bukti & Identitas Penerima',
      },
      {
        nama: 'Penguncian ganda ruang penyimpanan barang bukti dan pemantauan CCTV aktif',
        buktiDukung: 'Log Akses Gudang Barang Bukti',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.28',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengiriman Petikan & Salinan Putusan ke Kejaksaan / Lapas / Rutan',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Penerimaan imbalan dari keluarga terdakwa untuk mempercepat atau menahan pengiriman petikan putusan eksekusi.',
    deskripsi:
      'Petugas meminta atau menerima uang dari keluarga terpidana guna memprioritaskan pengiriman petikan putusan inkrah ke Rutan/Jaksa.',
    penyebabUtama:
      'Tidak adanya pelacakan digital batas waktu pengiriman petikan putusan yang dapat dipantau pimpinan.',
    dampakPotensial:
      'Terhambatnya eksekusi putusan pidana atau hak pembebasan terdakwa.',
    nonMandatoryControls: [
      {
        nama: 'Pengiriman petikan/salinan putusan pidana terintegrasi melalui e-Berpadu dengan bukti serah terima digital',
        buktiDukung: 'Log Pengiriman e-Berpadu & Tanda Terima Instansi Terkait',
      },
      {
        nama: 'Pengingat otomatis batas waktu 1×24 jam pengiriman petikan putusan sejak diucapkan',
        buktiDukung: 'Laporan Kepatuhan Pengiriman Petikan Putusan',
      },
      {
        nama: 'Reviu mingguan register pengiriman petikan oleh Panitera Muda Pidana',
        buktiDukung: 'Paraf Verifikasi Register Pengiriman Petikan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.29',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Layanan Konsinyasi (Penitipan Uang Ganti Rugi)',
    lingkupSatker: 'Perdata/Umum',
    peristiwaRisiko:
      'Penerimaan imbalan dalam proses penitipan atau pencairan uang konsinyasi pengadaan tanah/perdata.',
    deskripsi:
      'Aparatur menerima komisi dari penerima ganti rugi atau pemohon konsinyasi saat memproses penetapan maupun pencairan dana konsinyasi.',
    penyebabUtama:
      'Nilai dana konsinyasi besar dan mekanisme verifikasi kelengkapan syarat pencairan belum transparan.',
    dampakPotensial:
      'Kerugian pihak yang berhak menerima uang ganti rugi dan risiko penyimpangan dana titipan.',
    nonMandatoryControls: [
      {
        nama: 'Pengelolaan dana konsinyasi di rekening khusus bank pemerintah dengan pencairan transfer langsung',
        buktiDukung: 'Rekening Khusus Konsinyasi & Bukti Transfer Bank',
      },
      {
        nama: 'Checklist persyaratan pencairan konsinyasi terbuka yang diumumkan pada papan informasi/website',
        buktiDukung: 'SOP & Checklist Persyaratan Pencairan Konsinyasi',
      },
      {
        nama: 'Audit rekonsiliasi saldo rekening konsinyasi setiap bulan oleh Hakim Pengawas & Panitera',
        buktiDukung: 'Berita Acara Rekonsiliasi Dana Konsinyasi Bulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.30',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Penunjukan & Administrasi Jurusita / Jurusita Pengganti',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pengaturan penugasan relaas dengan nilai radius tinggi atau pembagian tugas jurusita berbasis imbalan.',
    deskripsi:
      'Penunjukan jurusita untuk wilayah tertentu diatur berdasarkan kedekatan atau pembagian imbalan tidak resmi.',
    penyebabUtama:
      'Distribusi penugasan jurusita dilakukan manual tanpa pemerataan beban kerja dan rotasi wilayah.',
    dampakPotensial:
      'Kecemburuan internal dan menurunnya kualitas ketepatan penyampaian relaas.',
    nonMandatoryControls: [
      {
        nama: 'Penunjukan jurusita berbasis sistem pembagian beban merata (round-robin) di SIPP',
        buktiDukung: 'Laporan Distribusi Beban Tugas Jurusita di SIPP',
      },
      {
        nama: 'Verifikasi kesesuaian bukti perjalanan tugas panggilan tercatat terhadap radius resmi',
        buktiDukung: 'Kertas Kerja Verifikasi Biaya Panggilan Panitera Muda',
      },
      {
        nama: 'Evaluasi kinerja jurusita secara triwulanan berdasarkan ketepatan waktu kembali relaas',
        buktiDukung: 'Laporan Evaluasi Kinerja Jurusita Triwulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.31',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Layanan Delegasi Panggilan / Pemberitahuan Lintas Pengadilan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan tips untuk mempercepat pelaksanaan atau pengiriman kembali relaas delegasi dari pengadilan lain.',
    deskripsi:
      'Petugas meja delegasi atau jurusita penerima delegasi menerima uang tambahan dari pihak/pengacara untuk mempercepat eksekusi delegasi.',
    penyebabUtama:
      'Kurangnya pemantauan SLA penyelesaian delegasi masuk dan keluar antar satuan kerja.',
    dampakPotensial:
      'Sidang perkara di pengadilan pemohon tertunda atau muncul praktik biaya ganda delegasi.',
    nonMandatoryControls: [
      {
        nama: 'Pencatatan dan pemantauan seluruh permohonan delegasi melalui aplikasi SIPP Delegasi',
        buktiDukung: 'Laporan Monitoring SLA Aplikasi Delegasi SIPP',
      },
      {
        nama: 'Penegasan seluruh biaya delegasi wajib ditransfer resmi antar rekening pengadilan sesuai SKUM',
        buktiDukung: 'Bukti Transfer Biaya Delegasi Resmi Antar Satker',
      },
      {
        nama: 'Laporan mingguan tunggakan delegasi masuk/keluar kepada Panitera dan Ketua',
        buktiDukung: 'Rekapitulasi Tunggakan Delegasi Mingguan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.32',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Layanan Permohonan Isbat Nikah / Dispensasi Kawin / Perdata Permohonan',
    lingkupSatker: 'Perdata/Agama',
    peristiwaRisiko:
      'Penerimaan pemberian dari pemohon perkara voluntair untuk mempermudah pengabulan atau percepatan jadwal sidang.',
    deskripsi:
      'Pemohon perkara voluntair (penetapan ahli waris, perwalian, dispensasi, perubahan nama) memberikan bingkisan kepada petugas atau pemeriksa.',
    penyebabUtama:
      'Sifat perkara permohonan yang mendesak bagi pemohon dimanfaatkan oknum untuk meminta imbalan.',
    dampakPotensial:
      'Penetapan pengadilan tidak objektif dan potensi penyelundupan hukum.',
    nonMandatoryControls: [
      {
        nama: 'Pemeriksaan alat bukti autentik permohonan secara ketat di persidangan terbuka',
        buktiDukung: 'Berita Acara Sidang & Daftar Bukti Perkara Voluntair',
      },
      {
        nama: 'Penetapan jadwal sidang otomatis berdasarkan antrean registrasi perkara',
        buktiDukung: 'Log Penetapan Hari Sidang di SIPP',
      },
      {
        nama: 'Edukasi langsung kepada pemohon tentang zero-gratification saat pendaftaran',
        buktiDukung: 'Leaflet/Bukti Edukasi Pemohon di PTSP',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.33',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pendaftaran & Verifikasi Perkara Gugatan Sederhana (Small Claim Court)',
    lingkupSatker: 'Perdata/Umum',
    peristiwaRisiko:
      'Penerimaan imbalan dalam verifikasi nilai gugatan atau percepatan penyelesaian perkara gugatan sederhana.',
    deskripsi:
      'Petugas atau pihak terkait menerima hadiah dari lembaga keuangan/kreditur yang sering mengajukan gugatan sederhana.',
    penyebabUtama:
      'Intensitas interaksi tinggi dengan perwakilan korporasi/lembaga pembiayaan pengaju gugatan massal.',
    dampakPotensial:
      'Perlakuan istimewa kepada penggugat korporasi dan melemahnya perlindungan konsumen/masyarakat.',
    nonMandatoryControls: [
      {
        nama: 'Pembatasan interaksi di luar loket resmi dengan kuasa/perwakilan kreditur berulang',
        buktiDukung: 'Log Layanan Pengguna Terdaftar / Kuasa Korporasi',
      },
      {
        nama: 'Pemantauan kepatuhan batas waktu 25 hari penyelesaian gugatan sederhana di SIPP',
        buktiDukung: 'Laporan Kepatuhan Waktu Gugatan Sederhana',
      },
      {
        nama: 'Pemeriksaan silang syarat formil gugatan sederhana oleh Hakim sebelum penetapan sidang',
        buktiDukung: 'Catatan Pemeriksaan Pendahuluan Hakim',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.34',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Penetapan Majelis Hakim (PMH) & Penunjukan Hakim Tunggal',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Intervensi atau penerimaan imbalan untuk mengarahkan susunan Majelis Hakim/Hakim tertentu pada perkara bernilai strategis.',
    deskripsi:
      'Pihak berperkara atau kuasa hukum berusaha memengaruhi Ketua/Wakil Ketua dalam penunjukan majelis hakim melalui pemberian atau pendekatan khusus.',
    penyebabUtama:
      'Penetapan majelis hakim belum menggunakan sistem acak/otomatis berbasis beban kerja dan kompetensi.',
    dampakPotensial:
      'Mengancam independensi kekuasaan kehakiman dan memicu kecurigaan publik terhadap objektivitas putusan.',
    nonMandatoryControls: [
      {
        nama: 'Penggunaan fitur distribusi perkara otomatis/acak (Smart Majelis) di aplikasi SIPP',
        buktiDukung: 'Log Distribusi Otomatis Smart Majelis SIPP',
      },
      {
        nama: 'Penetapan kriteria pembagian majelis secara tertulis dan transparan dalam SK Ketua tentang Majelis',
        buktiDukung: 'SK Ketua tentang Pembagian Majelis Hakim & Beban Perkara',
      },
      {
        nama: 'Dokumentasi alasan tertulis yang sah apabila dilakukan pergantian susunan majelis di tengah proses',
        buktiDukung: 'Penetapan Pergantian Majelis Beserta Alasan Resmi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.35',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Penunjukan Panitera Pengganti (PP)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan imbalan untuk memilih atau menghindari penunjukan Panitera Pengganti tertentu dalam persidangan.',
    deskripsi:
      'Panitera menerima permintaan khusus disertai imbalan untuk memasangkan Panitera Pengganti tertentu pada perkara tertentu.',
    penyebabUtama:
      'Tidak adanya pola rotasi dan pasangan kerja majelis-panitera pengganti yang terdokumentasi objektif.',
    dampakPotensial:
      'Terbentuknya relasi tidak sehat dalam penanganan perkara dan melemahnya kontrol silang persidangan.',
    nonMandatoryControls: [
      {
        nama: 'Penunjukan Panitera Pengganti berbasis rotasi terjadwal dan pemerataan beban di SIPP',
        buktiDukung: 'SK Tim Kerja Majelis & Rekap Beban Panitera Pengganti',
      },
      {
        nama: 'Larangan pengajuan permintaan pemilihan PP tertentu oleh pihak atau internal di luar aturan',
        buktiDukung: 'Catatan Pengawasan Panitera atas Penunjukan PP',
      },
      {
        nama: 'Rotasi berkala pasangan kerja Panitera Pengganti setiap periode tertentu',
        buktiDukung: 'Surat Tugas Rotasi Periodik Panitera Pengganti',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.36',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pelaksanaan Mediasi Perkara di Pengadilan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Mediator hakim atau non-hakim menerima tanda terima kasih dari salah satu pihak dalam proses mediasi.',
    deskripsi:
      'Setelah tercapai kesepakatan perdamaian atau selama sesi kaukus, pihak memberikan hadiah/uang terima kasih kepada mediator.',
    penyebabUtama:
      'Pertemuan ruang mediasi tertutup dengan intensitas komunikasi tinggi tanpa pemantauan atau edukasi aturan bebas biaya.',
    dampakPotensial:
      'Netralitas mediator terkompromi dan akta perdamaian berpotensi merugikan salah satu pihak.',
    nonMandatoryControls: [
      {
        nama: 'Penyediaan informasi tertulis di ruang mediasi bahwa layanan mediator hakim gratis (0 rupiah)',
        buktiDukung: 'Foto Papan Informasi Mediasi Bebas Biaya',
      },
      {
        nama: 'Ruang mediasi berkaca transparan/terpantau CCTV non-audio untuk menjaga akuntabilitas fisik',
        buktiDukung: 'Dokumentasi Ruang Mediasi Standar Transparan',
      },
      {
        nama: 'Evaluasi kinerja dan kode etik mediator non-hakim terdaftar secara berkala',
        buktiDukung: 'Laporan Evaluasi Mediator Bersertifikat',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.37',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Proses Pemeriksaan Perkara, Musyawarah Majelis & Pengucapan Putusan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Upaya penyuapan atau pemberian gratifikasi kepada Majelis Hakim dalam pemeriksaan dan penjatuhan putusan.',
    deskripsi:
      'Pihak berperkara, keluarga, atau perantara menawarkan uang, fasilitas, atau janji guna memengaruhi keyakinan majelis dalam memutus perkara.',
    penyebabUtama:
      'Pertemuan informal di luar persidangan (ex-parte communication) serta lemahnya pengawasan kepatuhan kode etik.',
    dampakPotensial:
      'Putusan peradilan mencederai rasa keadilan, kasus OTT penegak hukum, dan rusaknya marwah Mahkamah Agung.',
    nonMandatoryControls: [
      {
        nama: 'Penegakan ketat larangan komunikasi sepihak (ex-parte) dan kewajiban pelaporan upaya pendekatan pihak',
        buktiDukung: 'Log Laporan Upaya Pendekatan/Gratifikasi ke UPG/Bawas',
      },
      {
        nama: 'Penerapan persidangan elektronik (e-Litigasi) dan transparansi berita acara sidang tepat waktu',
        buktiDukung: 'Persentase e-Litigasi & Kepatuhan Unggah Putusan',
      },
      {
        nama: 'Audit kepatuhan Sistem Manajemen Anti Penyuapan (SMAP) secara berkala di satuan kerja',
        buktiDukung: 'Laporan Audit Internal SMAP / Zona Integritas',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.38',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Penetapan Hari Sidang Pertama & Manajemen Penundaan Sidang',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan imbalan untuk mempercepat atau sengaja mengulur-ulur jadwal persidangan (menunda putusan).',
    deskripsi:
      'Salah satu pihak memberikan fasilitas agar sidang terus ditunda demi mengulur eksekusi kewajiban atau sebaliknya dipercepat secara tidak wajar.',
    penyebabUtama:
      'Alasan penundaan sidang tidak tercatat detail dalam court calendar dan kurang pengawasan jangka waktu perkara.',
    dampakPotensial:
      'Pelanggaran asas peradilan sederhana, cepat, dan biaya ringan serta perkara menunggak (>5 bulan).',
    nonMandatoryControls: [
      {
        nama: 'Penggunaan Court Calendar yang disepakati bersama di awal sidang dan diinput ke SIPP',
        buktiDukung: 'Dokumen Court Calendar & Monitoring Kepatuhan Jadwal',
      },
      {
        nama: 'Monitoring khusus oleh Ketua terhadap perkara yang mendekati batas waktu 5 bulan',
        buktiDukung: 'Laporan Pengawasan Perkara Melebihi 5 Bulan',
      },
      {
        nama: 'Pencatatan alasan penundaan sidang secara spesifik dan terbuka pada Direktori Putusan/SIPP',
        buktiDukung: 'Rekap Riwayat Penundaan Sidang di SIPP',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.39',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Permohonan Penetapan Sita Jaminan / Sita Eksekusi',
    lingkupSatker: 'Perdata/Niaga',
    peristiwaRisiko:
      'Pemberian gratifikasi kepada aparat pelaksana sita atau majelis dalam pengabulan dan pelaksanaan sita jaminan.',
    deskripsi:
      'Pemohon atau termohon sita memberikan uang atau fasilitas akomodasi melebihi ketentuan resmi saat persiapan maupun pelaksanaan sita di lapangan.',
    penyebabUtama:
      'Kegiatan lapangan mempertemukan langsung jurusita/panitera dengan para pihak tanpa kontrol biaya transparan.',
    dampakPotensial:
      'Pelaksanaan sita tidak objektif, salah objek, atau memicu konflik hukum di lapangan.',
    nonMandatoryControls: [
      {
        nama: 'Penetapan komponen biaya sita resmi sesuai SKUM sebelum keberangkatan tim lapangan',
        buktiDukung: 'Rincian Biaya Sita Resmi & Bukti Jurnal Perkara',
      },
      {
        nama: 'Pelaksanaan sita wajib didampingi aparat keamanan/kepala desa setempat serta didokumentasikan',
        buktiDukung: 'Berita Acara Sita & Dokumentasi Foto/Video Lapangan',
      },
      {
        nama: 'Larangan tim pelaksana menerima konsumsi/transportasi pribadi yang disediakan pihak berperkara',
        buktiDukung: 'Surat Tugas & Pernyataan Integritas Tim Sita',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.40',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pelaksanaan Panggilan Sidang & Pemberitahuan Putusan (Relaas)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Jurusita menerima suap/gratifikasi untuk merekayasa relaas panggilan (panggilan tidak patut/terlambat) atau menerima uang jalan tambahan.',
    deskripsi:
      'Salah satu pihak memberi uang kepada jurusita agar pihak lawan tidak benar-benar menerima panggilan sidang sehingga diputus verstek, atau meminta tips tambahan.',
    penyebabUtama:
      'Verifikasi bukti penyampaian relaas di lapangan tidak dilengkapi titik koordinat/foto atau dilakukan secara manual.',
    dampakPotensial:
      'Putusan verstek cacat hukum, merugikan hak pembelaan pihak lawan, dan menimbulkan perlawanan (verzet).',
    nonMandatoryControls: [
      {
        nama: 'Pemanfaatan panggilan tercatat melalui PT Pos Indonesia dan e-Summons pada perkara e-Court',
        buktiDukung: 'Resi Pelacakan PT Pos & Log Panggilan Elektronik',
      },
      {
        nama: 'Kewajiban dokumentasi foto geotagging dan tanda terima lurah/kades saat pihak tidak ditemui',
        buktiDukung: 'Relaas Panggilan Terlampir Foto Geotagging & Stempel Resmi',
      },
      {
        nama: 'Larangan keras jurusita meminta atau menerima biaya transportasi langsung dari para pihak',
        buktiDukung: 'Pernyataan Bebas Pungutan & Laporan Pengawasan Jurusita',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.41',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pemeriksaan Saksi, Ahli & Sumpah Tambahan di Persidangan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan imbalan dalam pengaturan giliran saksi, fasilitas pengamanan saksi, atau layanan juru sumpah.',
    deskripsi:
      'Petugas ruang tunggu saksi atau juru sumpah menerima tips dari pihak yang menghadirkan saksi/ahli agar diprioritaskan atau dibantu proses administrasinya.',
    penyebabUtama:
      'Ruang tunggu saksi belum terkelola terpisah antara saksi penggugat/tergugat maupun penuntut/terdakwa.',
    dampakPotensial:
      'Mengganggu ketertiban persidangan dan persepsi netralitas pengadilan terhadap saksi.',
    nonMandatoryControls: [
      {
        nama: 'Penyediaan ruang tunggu saksi terpisah yang tertib dan terpantau petugas piket sidang',
        buktiDukung: 'Dokumentasi Ruang Saksi & Daftar Hadir Saksi Sidang',
      },
      {
        nama: 'Penetapan jadwal pemanggilan saksi teratur oleh Majelis Hakim di dalam ruang sidang',
        buktiDukung: 'Berita Acara Sidang Pemeriksaan Saksi',
      },
      {
        nama: 'Penegasan seluruh layanan petugas persidangan & juru sumpah bebas biaya',
        buktiDukung: 'Papan Informasi Layanan Persidangan Gratis',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.42',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pelaksanaan Pemeriksaan Setempat (Descente)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Majelis Hakim, Panitera Pengganti, atau Jurusita menerima jamuan, transportasi, akomodasi, atau amplop saat Pemeriksaan Setempat.',
    deskripsi:
      'Saat melakukan Pemeriksaan Setempat atas objek sengketa (tanah/bangunan), pihak berperkara menyediakan makan siang mewah, kendaraan, atau uang lelah bagi tim pengadilan.',
    penyebabUtama:
      'Lokasi objek sengketa jauh dan fasilitas operasional standar terkadang dianggap kurang sehingga tim bergantung pada bantuan pihak.',
    dampakPotensial:
      'Rusaknya independensi Majelis Hakim dan timbulnya keberatan pihak lawan atas ketidaknetralan PS.',
    nonMandatoryControls: [
      {
        nama: 'Pembiayaan penuh kegiatan Pemeriksaan Setempat dari panjar biaya perkara resmi tanpa melibatkan dana langsung pihak',
        buktiDukung: 'Rincian Pengeluaran PS pada Jurnal Biaya Perkara',
      },
      {
        nama: 'Penggunaan kendaraan dinas/sewa resmi satker dan konsumsi mandiri tim tanpa jamuan pihak berperkara',
        buktiDukung: 'Surat Tugas & Kuitansi Transportasi/Konsumsi Resmi PS',
      },
      {
        nama: 'Kehadiran seimbang kedua belah pihak serta aparat desa/kelurahan dalam Berita Acara PS',
        buktiDukung: 'Berita Acara Pemeriksaan Setempat & Foto Dokumentasi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.43',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pengelolaan Biaya & Pelaksanaan Eksekusi Putusan',
    lingkupSatker: 'Perdata/Agama/TUN/Niaga',
    peristiwaRisiko:
      'Penerimaan suap atau gratifikasi untuk mempercepat, menunda, atau merekayasa biaya aanmaning dan eksekusi riil/lelang.',
    deskripsi:
      'Pemohon atau termohon eksekusi memberikan uang tambahan di luar taksiran biaya eksekusi resmi agar eksekusi segera dijalankan atau sengaja diperlambat.',
    penyebabUtama:
      'Kompleksitas perhitungan biaya pengamanan/tenaga eksekusi membuka celah negosiasi biaya secara informal.',
    dampakPotensial:
      'Tertundanya hak pemenang perkara, munculnya sengketa baru, dan pelanggaran berat integritas peradilan.',
    nonMandatoryControls: [
      {
        nama: 'Penetapan rincian rencana anggaran biaya eksekusi transparan dan pembayaran seluruhnya via rekening perkara',
        buktiDukung: 'Penetapan Biaya Eksekusi Resmi & Bukti Transfer Bank',
      },
      {
        nama: 'Pertanggungjawaban terbuka seluruh pengeluaran biaya eksekusi beserta bukti sah kepada pemohon',
        buktiDukung: 'Laporan Pertanggungjawaban Biaya Eksekusi & Bukti Sisa',
      },
      {
        nama: 'Pemantauan langsung jadwal aanmaning dan eksekusi oleh Ketua Pengadilan setiap bulan',
        buktiDukung: 'Register Monitoring Permohonan & Pelaksanaan Eksekusi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.44',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pengelolaan Ruang Sidang & Tata Tertib Persidangan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Petugas ruang sidang menerima tips untuk mengatur urutan panggilan sidang atau memberikan akses ruang tunggu khusus.',
    deskripsi:
      'Advokat atau pihak memberi uang terima kasih kepada petugas piket sidang agar perkaranya dipanggil lebih awal mendahului daftar antrean sidang.',
    penyebabUtama:
      'Daftar antrean sidang tidak ditampilkan secara digital/transparan kepada pengunjung di luar ruang sidang.',
    dampakPotensial:
      'Ketidaktertiban antrean sidang dan keluhan ketidakadilan layanan persidangan.',
    nonMandatoryControls: [
      {
        nama: 'Tampilan layar antrean sidang elektronik (SIPP TV/Monitor Sidang) yang terhubung langsung ke ruang sidang',
        buktiDukung: 'Foto Monitor Antrean Sidang & Log Pemanggilan Sidang',
      },
      {
        nama: 'Penetapan urutan pemeriksaan sidang berdasarkan nomor antrean kehadiran atau kesepakatan terbuka',
        buktiDukung: 'SOP Tata Tertib Antrean Ruang Sidang',
      },
      {
        nama: 'Pengawasan acak oleh Hakim Pengawas Bidang terhadap ketertiban ruang sidang',
        buktiDukung: 'Catatan Pengawasan Layanan Persidangan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.45',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pelaporan LHKPN, LHKASN & Pengendalian Benturan Kepentingan Hakim',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Hakim atau pejabat tidak melaporkan benturan kepentingan atas perkara yang melibatkan keluarga/relasi dan menerima imbalan.',
    deskripsi:
      'Hakim tetap menangani perkara yang memiliki hubungan kekerabatan, bekas rekan bisnis, atau keterikatan sosial tanpa mengundurkan diri (recusal).',
    penyebabUtama:
      'Tidak ada mekanisme deklarasi dini benturan kepentingan saat pembagian majelis hakim.',
    dampakPotensial:
      'Putusan bias dan dapat dibatalkan, serta pelanggaran kode etik dan pedoman perilaku hakim.',
    nonMandatoryControls: [
      {
        nama: 'Kewajiban pengisian formulir deklarasi bebas benturan kepentingan sebelum memeriksa perkara',
        buktiDukung: 'Register Deklarasi Benturan Kepentingan / Hak Ingkar',
      },
      {
        nama: 'Monitoring kepatuhan penyampaian LHKPN/SPT Tahunan seluruh hakim dan aparatur tepat waktu',
        buktiDukung: 'Rekapitulasi Bukti Lapor LHKPN & SPT Tahunan (100%)',
      },
      {
        nama: 'Mekanisme cepat pergantian majelis apabila ditemukan hubungan kekerabatan atau benturan kepentingan',
        buktiDukung: 'Penetapan Penggantian Hakim Karena Hak Ingkar',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.46',
    prosesBisnis: 'Pengawasan',
    subproses: 'Jamuan / Fasilitasi dalam Kegiatan Pemeriksaan & Pengawasan',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Tim pemeriksa/auditor (Bawas, PT/PTA/PTTUN, atau Pengawas Bidang) menerima jamuan mewah, oleh-oleh, atau fasilitas hotel dari obrik.',
    deskripsi:
      'Satuan kerja yang diperiksa memberikan jamuan makan di luar kantor, cenderamata khas daerah bernilai ekonomis, atau fasilitas transportasi/hotel kepada tim pemeriksa.',
    penyebabUtama:
      'Tradisi penghormatan tamu oleh obrik masih dianggap wajar serta ketidaktegasan tim pemeriksa menolak fasilitas.',
    dampakPotensial:
      'Independensi hasil pemeriksaan menurun dan temuan pelanggaran berpotensi ditutupi atau diperhalus.',
    nonMandatoryControls: [
      {
        nama: 'Pembacaan Pakta Integritas Anti-Gratifikasi saat entry meeting antara tim pemeriksa dan obrik',
        buktiDukung: 'Berita Acara Entry Meeting & Pakta Integritas Pengawasan',
      },
      {
        nama: 'Pembiayaan mandiri penuh akomodasi, transportasi, dan konsumsi tim pemeriksa sesuai DIPA pengawasan',
        buktiDukung: 'SPPD & Kuitansi Biaya Pengawasan Mandiri',
      },
      {
        nama: 'Survei evaluasi integritas tim pemeriksa oleh obrik pasca exit meeting secara anonim',
        buktiDukung: 'Rekapitulasi Survei Integritas Tim Pemeriksa',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.47',
    prosesBisnis: 'Pengawasan',
    subproses: 'Penanganan Pengaduan Masyarakat (SIWAS MA-RI / Whistleblowing)',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Penerimaan imbalan untuk membocorkan identitas pelapor, menghentikan klarifikasi, atau menghilangkan berkas pengaduan.',
    deskripsi:
      'Petugas meja pengaduan atau tim klarifikasi menerima pemberian dari terlapor agar identitas pelapor dibuka atau laporan dinyatakan tidak terbukti.',
    penyebabUtama:
      'Akses berkas klarifikasi tidak dibatasi ketat dan pengawasan tindak lanjut pengaduan belum teraudit.',
    dampakPotensial:
      'Pelapor mengalami intimidasi, rusaknya kepercayaan masyarakat pada SIWAS, dan pelaku pelanggaran lolos dari sanksi.',
    nonMandatoryControls: [
      {
        nama: 'Pengelolaan seluruh pengaduan melalui aplikasi SIWAS MA-RI dengan pembatasan akses data pelapor',
        buktiDukung: 'Log Pengelolaan & Tindak Lanjut Pengaduan pada SIWAS',
      },
      {
        nama: 'Penetapan tim pemeriksa pengaduan lintas unsur yang menandatangani pakta kerahasiaan',
        buktiDukung: 'SK Tim Pemeriksa Pengaduan & Pakta Kerahasiaan',
      },
      {
        nama: 'Pemantauan SLA penyelesaian tindak lanjut pengaduan secara berkala oleh pimpinan',
        buktiDukung: 'Laporan Monitoring Penyelesaian Pengaduan Triwulanan',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.48',
    prosesBisnis: 'Pengawasan',
    subproses: 'Pemeriksaan Disiplin Pegawai & Penjatuhan Sanksi',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Tim pemeriksa disiplin menerima imbalan untuk meringankan hukuman disiplin atau memanipulasi Berita Acara Pemeriksaan (BAP).',
    deskripsi:
      'Aparatur yang melanggar disiplin memberikan hadiah atau pendekatan kepada anggota tim pemeriksa agar rekomendasi sanksi diturunkan tingkatnya.',
    penyebabUtama:
      'Pertimbangan penjatuhan hukuman disiplin belum sepenuhnya mengacu pada matriks bobot pelanggaran yang baku.',
    dampakPotensial:
      'Efek jera penegakan disiplin hilang dan menciptakan ketidakadilan perlakuan antar pegawai.',
    nonMandatoryControls: [
      {
        nama: 'Pemeriksaan disiplin dilakukan secara kolektif oleh tim minimal 3 orang dengan rekaman BAP lengkap',
        buktiDukung: 'BAP Pemeriksaan Disiplin & Laporan Hasil Pemeriksaan',
      },
      {
        nama: 'Reviu kesesuaian jenis pelanggaran dan rekomendasi sanksi terhadap PP 94/2021 & Perma terkait',
        buktiDukung: 'Kertas Kerja Penetapan Tingkat Hukuman Disiplin',
      },
      {
        nama: 'Pelaporan berjenjang setiap keputusan hukuman disiplin ke UPG Tk II/Badan Pengawasan',
        buktiDukung: 'Arsip Laporan Penjatuhan Hukuman Disiplin',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.49',
    prosesBisnis: 'Pengawasan',
    subproses: 'Pengawasan Bidang & Tindak Lanjut Temuan Internal',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Hakim Pengawas Bidang atau unit kerja memanipulasi status penyelesaian tindak lanjut temuan dengan kompensasi tertentu.',
    deskripsi:
      'Temuan pengawasan bidang atau audit eksternal dilaporkan telah selesai ditindaklanjuti padahal bukti perbaikan belum dilaksanakan.',
    penyebabUtama:
      'Verifikasi dokumen bukti tindak lanjut temuan hanya mengandalkan laporan lisan tanpa uji petik lapangan.',
    dampakPotensial:
      'Temuan berulang setiap tahun dan terakumulasinya risiko penyimpangan yang tidak tertangani.',
    nonMandatoryControls: [
      {
        nama: 'Verifikasi fisik dan dokumen atas setiap bukti tindak lanjut temuan sebelum status dinyatakan tuntas',
        buktiDukung: 'Matriks Tindak Lanjut Temuan & Bukti Dukung Terverifikasi',
      },
      {
        nama: 'Rapat evaluasi berkala hasil pengawasan bidang dipimpin langsung Ketua/Wakil Ketua',
        buktiDukung: 'Notulen Rapat Evaluasi Pengawasan Bidang Bulanan',
      },
      {
        nama: 'Rotasi penugasan Hakim Pengawas Bidang antar bagian setiap tahun',
        buktiDukung: 'SK Pembagian Tugas Hakim Pengawas Bidang',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.50',
    prosesBisnis: 'Pengawasan',
    subproses: 'Pelaksanaan Evaluasi Zona Integritas (WBK/WBBM) & SMAP',
    lingkupSatker: 'Semua Satker',
    peristiwaRisiko:
      'Pemberian fasilitas atau pengondisian responden survei dalam penilaian Zona Integritas dan audit eksternal.',
    deskripsi:
      'Unit kerja memberikan souvenir/bingkisan kepada responden survei atau evaluator eksternal demi meraih predikat WBK/WBBM.',
    penyebabUtama:
      'Tekanan target capaian predikat ZI mendorong cara-cara manipulatif dalam pengumpulan persepsi layanan.',
    dampakPotensial:
      'Predikat ZI tidak mencerminkan integritas nyata dan berisiko pencabutan predikat oleh evaluator nasional.',
    nonMandatoryControls: [
      {
        nama: 'Pengisian survei persepsi layanan secara mandiri melalui tautan QR/elektronik acak tanpa intervensi petugas',
        buktiDukung: 'Log Survei Elektronik Mandiri & Laporan Indeks Persepsi',
      },
      {
        nama: 'Audit internal kesiapan 6 area perubahan ZI secara objektif oleh tim penilai internal independen',
        buktiDukung: 'Laporan Evaluasi Mandiri Pembangunan ZI',
      },
      {
        nama: 'Larangan pemberian bingkisan/souvenir dalam bentuk apapun kepada tim evaluator atau responden',
        buktiDukung: 'Komitmen Tertulis Tim Kerja Pembangunan ZI',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.51',
    prosesBisnis: 'Pengawasan',
    subproses: 'Pembinaan & Pengawasan Wilayah Hukum oleh Pengadilan Tingkat Banding',
    lingkupSatker: 'UPG Tingkat II / Banding',
    peristiwaRisiko:
      'Penerimaan gratifikasi dalam pembinaan, verifikasi berkas administrasi, atau penilaian kinerja satker tingkat pertama.',
    deskripsi:
      'Tim pembina atau evaluator tingkat banding menerima oleh-oleh, jamuan khusus, atau fasilitas dalam penilaian satker tingkat pertama di wilayah hukumnya.',
    penyebabUtama:
      'Relasi hierarkis pembina-binaan antara PT/PTA/PTTUN dan PN/PA/PTUN di daerah membuka peluang sungkan menolak pemberian.',
    dampakPotensial:
      'Penilaian kinerja dan pengawasan wilayah menjadi tidak objektif dan menurunkan wibawa tingkat banding.',
    nonMandatoryControls: [
      {
        nama: 'Surat edaran KPT/KPTA tentang larangan penyambutan berlebihan dan pemberian cenderamata saat kunjungan kerja',
        buktiDukung: 'Surat Edaran Ketua Pengadilan Tingkat Banding',
      },
      {
        nama: 'Penggunaan instrumen penilaian kinerja satker terukur berbasis data SIPP dan aplikasi pengawasan',
        buktiDukung: 'Kertas Kerja Penilaian Kinerja Satker Berbasis Data',
      },
      {
        nama: 'Pelaporan kegiatan pembinaan wilayah beserta pertanggungjawaban biaya DIPA secara transparan',
        buktiDukung: 'Laporan Pelaksanaan Pembinaan Wilayah & SPPD',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.52',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Pengalihan Jenis Tahanan, Pembantaran & Izin Berobat Tahanan',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Penerimaan suap/gratifikasi dalam penetapan pengalihan tahanan (rutan ke kota/rumah), pembantaran, atau izin berobat ke luar rutan.',
    deskripsi:
      'Terdakwa, keluarga, atau penasihat hukum menawarkan imbalan kepada hakim/panitera agar mengabulkan pengalihan status tahanan atau izin berobat tanpa indikasi medis mendesak.',
    penyebabUtama:
      'Permohonan mendesak dengan alasan kesehatan/kemanusiaan tidak selalu diverifikasi silang dengan rekam medis resmi dokter pemerintah.',
    dampakPotensial:
      'Risiko terdakwa melarikan diri, menghilangkan barang bukti, dan mencederai keadilan publik.',
    nonMandatoryControls: [
      {
        nama: 'Kewajiban verifikasi surat keterangan medis asli dari dokter RSUD/RS Pemerintah/Rutan sebelum penetapan pembantaran',
        buktiDukung: 'Rekam Medis Resmi RS Pemerintah & Berita Acara Verifikasi',
      },
      {
        nama: 'Musyawarah majelis penuh dan pertimbangan pendapat Penuntut Umum sebelum pengalihan penahanan',
        buktiDukung: 'Penetapan Majelis & Catatan Pendapat Penuntut Umum',
      },
      {
        nama: 'Pemantauan berkala dan pelaporan kepulangan tahanan izin berobat tepat waktu via e-Berpadu',
        buktiDukung: 'Log Pemantauan Izin Berobat/Pembantaran di e-Berpadu',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.53',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Penetapan Izin / Persetujuan Penggeledahan & Penyitaan',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Penerimaan imbalan atau pembocoran rencana penetapan izin penggeledahan dan penyitaan kepada pihak terkait.',
    deskripsi:
      'Aparatur kepaniteraan pidana atau pejabat berwenang menerima pemberian untuk mempercepat, menunda, atau membocorkan informasi izin geledah/sita sebelum eksekusi penyidik.',
    penyebabUtama:
      'Proses pengajuan manual dan kerahasiaan dokumen permohonan penyidik belum dikelola lewat jalur terenkripsi.',
    dampakPotensial:
      'Gagalnya upaya penyidikan karena barang bukti dihilangkan pihak sasaran dan bocornya rahasia penegakan hukum.',
    nonMandatoryControls: [
      {
        nama: 'Pengajuan dan penerbitan izin/persetujuan geledah dan sita secara penuh melalui modul e-Berpadu',
        buktiDukung: 'Log Pengajuan & Penetapan Elektronik di e-Berpadu',
      },
      {
        nama: 'Pembatasan akses petugas pengelola permohonan geledah/sita dengan pakta kerahasiaan khusus',
        buktiDukung: 'SK Petugas Khusus e-Berpadu & Pakta Kerahasiaan',
      },
      {
        nama: 'Penerapan SLA pemeriksaan kelengkapan syarat formil permohonan penyidik maksimal 1×24 jam',
        buktiDukung: 'Register SLA Layanan Izin Geledah & Sita',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.54',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pemberian Izin Besuk / Kunjungan Tahanan',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Petugas menerima uang pelicin untuk menerbitkan surat izin besuk tahanan di luar jam layanan atau tanpa verifikasi hubungan keluarga.',
    deskripsi:
      'Keluarga atau pihak yang ingin membesuk tahanan memberikan tips kepada petugas meja pidana agar izin besuk langsung diterbitkan tanpa antrean/syarat lengkap.',
    penyebabUtama:
      'Permintaan izin besuk yang masih manual dan tingginya urgensi kunjungan keluarga tahanan.',
    dampakPotensial:
      'Praktik pungutan liar layanan izin besuk dan potensi kunjungan pihak tidak berwenang ke ruang tahanan.',
    nonMandatoryControls: [
      {
        nama: 'Penerapan permohonan izin besuk tahanan secara online melalui e-Berpadu tanpa tatap muka',
        buktiDukung: 'Log Permohonan & QR Code Izin Besuk e-Berpadu',
      },
      {
        nama: 'Verifikasi KTP/KK pemohon dan pencantuman jelas keterangan "Bebas Biaya / Rp0" pada surat izin besuk',
        buktiDukung: 'Salinan Izin Besuk Bertuliskan Bebas Biaya & Checklist Identitas',
      },
      {
        nama: 'Pemasangan papan informasi alur dan jadwal layanan izin besuk gratis di area PTSP Pidana',
        buktiDukung: 'Foto Papan Informasi Layanan Izin Besuk PTSP',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.55',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Proses Diversi Perkara Anak (Sistem Peradilan Pidana Anak)',
    lingkupSatker: 'Pidana Anak',
    peristiwaRisiko:
      'Penerimaan gratifikasi oleh fasilitator diversi atau aparat terkait untuk mengarahkan hasil kesepakatan diversi.',
    deskripsi:
      'Dalam musyawarah diversi perkara anak, salah satu pihak menawarkan pemberian kepada fasilitator diversi atau panitera agar kesepakatan kompensasi menguntungkan pihaknya.',
    penyebabUtama:
      'Tekanan penyelesaian cepat dalam batas waktu diversi serta posisi rentan keluarga anak/korban.',
    dampakPotensial:
      'Kesepakatan diversi tidak mengedepankan kepentingan terbaik bagi anak dan merusak prinsip keadilan restoratif.',
    nonMandatoryControls: [
      {
        nama: 'Pelaksanaan musyawarah diversi wajib dihadiri lengkap oleh Pembimbing Kemasyarakatan (Bapas), orang tua, dan Pekerja Sosial',
        buktiDukung: 'Berita Acara Diversi & Daftar Hadir Lintas Unsur SPPA',
      },
      {
        nama: 'Pengawasan kepatuhan pemenuhan isi kesepakatan diversi oleh Hakim Anak sebelum penetapan penghentian',
        buktiDukung: 'Laporan Pengawasan Pelaksanaan Kesepakatan Diversi',
      },
      {
        nama: 'Penegasan kepada seluruh pihak di awal musyawarah bahwa proses diversi bebas dari imbalan/pungutan',
        buktiDukung: 'Risalah Pembukaan Musyawarah Diversi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.56',
    prosesBisnis: 'Administrasi Perkara',
    subproses: 'Pengurusan Permohonan Grasi & Pencabutan Upaya Hukum',
    lingkupSatker: 'Pidana/Militer',
    peristiwaRisiko:
      'Penerimaan imbalan untuk mempercepat, menunda, atau mengondisikan administrasi berkas permohonan grasi dan pencabutan upaya hukum.',
    deskripsi:
      'Terpidana atau kuasa hukum memberi imbalan kepada petugas untuk merekayasa tanggal penerimaan pernyataan pencabutan banding/kasasi atau pemberkasan grasi.',
    penyebabUtama:
      'Proses verifikasi pernyataan pencabutan/grasi di luar loket terpadu dan pencatatan tanggal terima yang krusial.',
    dampakPotensial:
      'Hilangnya kepastian hukum status eksekusi terpidana dan manipulasi tenggat waktu hukum acara.',
    nonMandatoryControls: [
      {
        nama: 'Pencatatan stempel waktu otomatis di PTSP untuk setiap akta permohonan grasi dan pencabutan upaya hukum',
        buktiDukung: 'Akta Permohonan Grasi/Pencabutan & Log Stempel Waktu PTSP',
      },
      {
        nama: 'Verifikasi langsung tanda tangan terpidana melalui kepala rutan/lapas atau berita acara resmi',
        buktiDukung: 'Berita Acara Verifikasi Keaslian Permohonan',
      },
      {
        nama: 'Pengawasan batas waktu pengiriman berkas grasi ke Mahkamah Agung secara berjenjang',
        buktiDukung: 'Register Monitoring Pengiriman Berkas Grasi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.57',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Penetapan Kepailitan, PKPU & Pengelolaan Boedel Pailit (Niaga)',
    lingkupSatker: 'Niaga / PN Khusus',
    peristiwaRisiko:
      'Penerimaan suap/gratifikasi dalam penunjukan kurator/pengurus PKPU serta pengawasan pemberesan boedel pailit.',
    deskripsi:
      'Kandidat kurator, pengurus, atau kreditur memberikan imbalan dalam penunjukan kurator pada putusan pailit/PKPU maupun pengesahan daftar pembagian boedel oleh Hakim Pengawas.',
    penyebabUtama:
      'Nilai ekonomi aset boedel pailit sangat besar dan diskresi tinggi dalam penunjukan kurator/pengurus.',
    dampakPotensial:
      'Ketidakadilan pembagian harta pailit bagi kreditur/buruh dan skandal korupsi sektor peradilan niaga.',
    nonMandatoryControls: [
      {
        nama: 'Penunjukan kurator/pengurus PKPU berbasis rotasi daftar resmi terverifikasi dan bebas benturan kepentingan',
        buktiDukung: 'Daftar Rotasi Kurator/Pengurus & Pakta Bebas Konflik',
      },
      {
        nama: 'Laporan berkala pengelolaan rekening dan lelang aset boedel oleh kurator wajib diperiksa Hakim Pengawas',
        buktiDukung: 'Laporan Berkala Kurator & Berita Acara Rapat Kreditur',
      },
      {
        nama: 'Transparansi penetapan imbalan jasa kurator/pengurus sesuai pedoman tarif peraturan perundang-undangan',
        buktiDukung: 'Penetapan Imbalan Jasa Kurator/Pengurus Terverifikasi',
      },
    ],
    isActive: true,
  },
  {
    kodeRisiko: 'R.58',
    prosesBisnis: 'Manajemen Peradilan',
    subproses: 'Dismissal Process & Penundaan Pelaksanaan Keputusan TUN',
    lingkupSatker: 'TUN',
    peristiwaRisiko:
      'Penerimaan gratifikasi untuk meloloskan/menggugurkan gugatan pada tahap dismissal process atau mengabulkan penetapan penundaan (schorsing) KTUN.',
    deskripsi:
      'Penggugat atau pejabat tergugat menawarkan fasilitas agar gugatan diloloskan/dinyatakan tidak diterima pada rapat permusyawaratan Ketua atau diterbitkan penetapan penundaan objek sengketa TUN.',
    penyebabUtama:
      'Keputusan dismissal oleh Ketua dan penetapan penundaan berimplikasi langsung terhadap berlakunya kebijakan publik/pejabat.',
    dampakPotensial:
      'Penyalahgunaan penetapan penundaan KTUN untuk kepentingan bisnis/politik dan hilangnya kepastian administrasi pemerintahan.',
    nonMandatoryControls: [
      {
        nama: 'Penerapan checklist kriteria objektif dismissal process dan pemeriksaan persiapan sesuai hukum acara PTUN',
        buktiDukung: 'Risalah Pemeriksaan Persiapan & Penetapan Dismissal',
      },
      {
        nama: 'Musyawarah pertimbangan hukum terdokumentasi dan keharusan alasan mendesak sebelum penetapan schorsing',
        buktiDukung: 'Pertimbangan Tertulis Penetapan Penundaan KTUN',
      },
      {
        nama: 'Publikasi putusan/penetapan dismissal secara terbuka melalui SIPP dan Direktori Putusan',
        buktiDukung: 'Tautan Publikasi Penetapan pada SIPP / Direktori Putusan',
      },
    ],
    isActive: true,
  },
];

// =============================================================================
// KALKULATOR SKOR PPG (BOBOT 1.1 S.D. 7.2 — TOTAL 100%)
// =============================================================================

export interface PpgScoreCriterionDef {
  code: string;
  programCode: string;
  programName: string;
  name: string;
  weight: number;
  linkedSlotHint?: string;
}

export interface PpgScoreProgramDef {
  code: string;
  name: string;
  totalWeight: number;
}

export const PPG_SCORE_PROGRAMS: PpgScoreProgramDef[] = [
  { code: '1', name: 'Perangkat Pengendalian Gratifikasi', totalWeight: 5 },
  { code: '2', name: 'Sosialisasi Pengendalian Gratifikasi', totalWeight: 25 },
  { code: '3', name: 'Diseminasi Pengendalian Gratifikasi', totalWeight: 20 },
  { code: '4', name: 'Identifikasi & Penilaian Risiko Gratifikasi', totalWeight: 15 },
  { code: '5', name: 'Manajemen Pengaduan & Saluran Pelaporan', totalWeight: 10 },
  { code: '6', name: 'Pelaporan Gratifikasi', totalWeight: 15 },
  { code: '7', name: 'Pemantauan, Evaluasi & Tindak Lanjut', totalWeight: 10 },
];

export const PPG_SCORE_CRITERIA: PpgScoreCriterionDef[] = [
  // Program 1 (5%)
  {
    code: '1.1',
    programCode: '1',
    programName: 'Perangkat Pengendalian Gratifikasi',
    name: 'Pembentukan Tim UPG',
    weight: 2.5,
    linkedSlotHint: 'Otomatis Slot Ke-1',
  },
  {
    code: '1.2',
    programCode: '1',
    programName: 'Perangkat Pengendalian Gratifikasi',
    name: 'Penyusunan Pedoman Internal dan SOP',
    weight: 2.5,
    linkedSlotHint: 'Otomatis Slot Ke-1',
  },
  // Program 2 (25%)
  {
    code: '2.1.1',
    programCode: '2',
    programName: 'Sosialisasi Pengendalian Gratifikasi',
    name: 'Sosialisasi Internal kepada Seluruh Pegawai',
    weight: 5,
    linkedSlotHint: 'Otomatis Slot Ke-4',
  },
  {
    code: '2.1.2',
    programCode: '2',
    programName: 'Sosialisasi Pengendalian Gratifikasi',
    name: 'Briefing PTSP',
    weight: 2.5,
    linkedSlotHint: 'Otomatis Slot Ke-5',
  },
  {
    code: '2.1.3',
    programCode: '2',
    programName: 'Sosialisasi Pengendalian Gratifikasi',
    name: 'Briefing Keamanan & Tenaga Alih Daya',
    weight: 2.5,
    linkedSlotHint: 'Otomatis Slot Ke-6',
  },
  {
    code: '2.1.4',
    programCode: '2',
    programName: 'Sosialisasi Pengendalian Gratifikasi',
    name: 'Sosialisasi Wilayah Hukum (UPG Tk II) / Pendalaman Internal (Tk I/III)',
    weight: 2.5,
    linkedSlotHint: 'Otomatis Slot Ke-6 (Tk II)',
  },
  {
    code: '2.2.1',
    programCode: '2',
    programName: 'Sosialisasi Pengendalian Gratifikasi',
    name: 'Sosialisasi Pemangku Kepentingan Eksternal',
    weight: 12.5,
    linkedSlotHint: 'Otomatis Slot Ke-2',
  },
  // Program 3 (20%)
  {
    code: '3.1.1-3.1.4',
    programCode: '3',
    programName: 'Diseminasi Pengendalian Gratifikasi',
    name: 'Paket Diseminasi Internal Digital (4 media × 0,75%)',
    weight: 3,
    linkedSlotHint: 'Otomatis Slot Ke-7',
  },
  {
    code: '3.1.5-3.1.8',
    programCode: '3',
    programName: 'Diseminasi Pengendalian Gratifikasi',
    name: 'Paket Diseminasi Internal Fisik/Audio (4 media × 0,75%)',
    weight: 3,
    linkedSlotHint: 'Otomatis Slot Ke-8',
  },
  {
    code: '3.2.1-3.2.4',
    programCode: '3',
    programName: 'Diseminasi Pengendalian Gratifikasi',
    name: 'Paket Diseminasi Eksternal Persidangan/Publik (4 media × 0,857%)',
    weight: 3.43,
    linkedSlotHint: 'Otomatis Slot Ke-9',
  },
  {
    code: '3.2.5-3.2.7',
    programCode: '3',
    programName: 'Diseminasi Pengendalian Gratifikasi',
    name: 'Paket Diseminasi Eksternal Layanan/Aplikasi (3 media × 0,857%)',
    weight: 2.57,
    linkedSlotHint: 'Otomatis Slot Ke-10',
  },
  {
    code: '3.3',
    programCode: '3',
    programName: 'Diseminasi Pengendalian Gratifikasi',
    name: 'Sertifikasi E-Learning Pengendalian Gratifikasi',
    weight: 8,
    linkedSlotHint: 'Otomatis Slot Ke-3',
  },
  // Program 4 (15%)
  {
    code: '4.1',
    programCode: '4',
    programName: 'Identifikasi & Penilaian Risiko Gratifikasi',
    name: 'Pemenuhan Minimal 10 Risiko & Penilaian Inherent–Residual (Matriks 5×5)',
    weight: 10,
    linkedSlotHint: 'Bagian A, B, D',
  },
  {
    code: '4.2',
    programCode: '4',
    programName: 'Identifikasi & Penilaian Risiko Gratifikasi',
    name: 'Kelengkapan Bukti Dukung Kontrol Berjalan (Mandatory & Non-Mandatory)',
    weight: 5,
    linkedSlotHint: 'Bagian C',
  },
  // Program 5 (10%)
  {
    code: '5.1',
    programCode: '5',
    programName: 'Manajemen Pengaduan & Saluran Pelaporan',
    name: 'Pengelolaan Saluran Pelaporan / WBS Pengendalian Gratifikasi',
    weight: 5,
  },
  {
    code: '5.2',
    programCode: '5',
    programName: 'Manajemen Pengaduan & Saluran Pelaporan',
    name: 'Tindak Lanjut Pengaduan & Perlindungan Pelapor Gratifikasi',
    weight: 5,
  },
  // Program 6 (15%)
  {
    code: '6.1',
    programCode: '6',
    programName: 'Pelaporan Gratifikasi',
    name: 'Laporan UPG Secara Berjenjang (Triwulanan & Tahunan)',
    weight: 5,
  },
  {
    code: '6.2',
    programCode: '6',
    programName: 'Pelaporan Gratifikasi',
    name: 'Pelaporan Penerimaan / Penolakan Gratifikasi (GOL KPK / UPG Pusat)',
    weight: 10,
  },
  // Program 7 (10%)
  {
    code: '7.1',
    programCode: '7',
    programName: 'Pemantauan, Evaluasi & Tindak Lanjut',
    name: 'Monitoring Implementasi Pengendalian Gratifikasi Berkala',
    weight: 5,
  },
  {
    code: '7.2',
    programCode: '7',
    programName: 'Pemantauan, Evaluasi & Tindak Lanjut',
    name: 'Tindak Lanjut Rekomendasi & Perbaikan Berkelanjutan PPG',
    weight: 5,
  },
];

export function createInitialPpgEvalEntries(): Record<
  string,
  PpgCriteriaEvalEntry
> {
  const map: Record<string, PpgCriteriaEvalEntry> = {};
  PPG_SCORE_CRITERIA.forEach((c) => {
    map[c.code] = {
      code: c.code,
      status: 'Belum Dinilai',
      evidence: '',
      note: '',
    };
  });
  return map;
}

export function computePpgScoreSummary(
  entries: Record<string, PpgCriteriaEvalEntry> | undefined
): {
  earnedScore: number;
  totalWeight: number;
  accCount: number;
  rejectedCount: number;
  pendingCount: number;
  predicate: string;
} {
  let earned = 0;
  let totalWeight = 0;
  let accCount = 0;
  let rejectedCount = 0;
  let pendingCount = 0;

  PPG_SCORE_CRITERIA.forEach((c) => {
    totalWeight += c.weight;
    const entry = entries?.[c.code];
    if (entry?.status === 'Acc') {
      earned += c.weight;
      accCount += 1;
    } else if (entry?.status === 'Ditolak') {
      rejectedCount += 1;
    } else {
      pendingCount += 1;
    }
  });

  const roundedEarned = Math.round(earned * 100) / 100;
  const predicate =
    roundedEarned >= 90
      ? 'Sangat Baik (Optimal)'
      : roundedEarned >= 75
        ? 'Baik'
        : roundedEarned >= 60
          ? 'Cukup'
          : roundedEarned > 0
            ? 'Perlu Pembinaan'
            : 'Belum Dinilai';

  return {
    earnedScore: roundedEarned,
    totalWeight: Math.round(totalWeight * 100) / 100,
    accCount,
    rejectedCount,
    pendingCount,
    predicate,
  };
}

export function mapControlCodeToCriterionCode(
  controlCode?: string
): string | null {
  if (!controlCode) return null;
  const code = controlCode.trim();
  if (
    code === '1.1' ||
    code === '1.2' ||
    code === '2.1.1' ||
    code === '2.1.2' ||
    code === '2.1.3' ||
    code === '2.1.4' ||
    code === '2.2.1' ||
    code === '3.3'
  ) {
    return code;
  }
  if (code === '3.1.1' || code === '3.1.2' || code === '3.1.3' || code === '3.1.4') {
    return '3.1.1-3.1.4';
  }
  if (code === '3.1.5' || code === '3.1.6' || code === '3.1.7' || code === '3.1.8') {
    return '3.1.5-3.1.8';
  }
  if (code === '3.2.1' || code === '3.2.2' || code === '3.2.3' || code === '3.2.4') {
    return '3.2.1-3.2.4';
  }
  if (code === '3.2.5' || code === '3.2.6' || code === '3.2.7') {
    return '3.2.5-3.2.7';
  }
  return null;
}

