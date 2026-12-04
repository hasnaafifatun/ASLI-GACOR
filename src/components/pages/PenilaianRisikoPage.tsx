import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_UPG2_SATKER_ID,
  getMatrixRiskCategory,
  getParentUpg2Satker,
  IMPACT_OPTIONS,
  isRiskAssessmentComplete,
  MASTER_SATKER_LIST,
  MIN_REQUIRED_RISKS,
  PROBABILITY_OPTIONS,
  UPG_LEVELS,
  UPG_TINGKAT_2_LIST,
} from '../../data/ppgData';
import {
  getMandatoryControlsForRisk,
  getRecommended15Risks,
  Recommended15RiskItem,
} from '../../data/unifiedRiskLibrary';
import {
  ControlAssessmentEntry,
  ControlEffectivenessClaim,
  MasterSatker,
  NonMandatorySelectionEntry,
  QuarterPeriod,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  RiskTreatmentPlan,
  UnifiedRiskItem,
  UpgLevel,
  UserRole,
} from '../../types/upg';
import { normalizeExternalUrl } from '../../utils/golKpkExcelExport';
import { Modal } from '../Modal';
import { RiskLibraryModal } from '../RiskLibraryModal';
import {
  getCategoryBadgeClass,
  getCategoryDisplayLabel,
  RiskMatrixConfigModal,
} from '../RiskMatrixConfigModal';

interface PenilaianRisikoPageProps {
  year: string;
  userRole: UserRole;
  activeSatkerId?: string;
  activeUpg2Id?: string;
  riskLibrary: UnifiedRiskItem[];
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  initialSatkerUniqueId?: string | null;
  initialRiskCode?: string | null;
  onSaveSatkerAssessments: (
    satkerUniqueId: string,
    records: RiskAssessmentRecord[]
  ) => void;
  onSaveRiskMatrix: (config: RiskMatrixConfig) => void;
  onNavigateDashboard: () => void;
}

type SlideId = 1 | 2 | 3 | 4;

interface SlideMeta {
  id: SlideId;
  num: string;
  label: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  footnote: string;
  leftBg: string;
  orbBg: string;
  ctaLabel: string;
}

const SLIDE_META: SlideMeta[] = [
  {
    id: 1,
    num: '01',
    label: 'Risiko inheren',
    eyebrow: 'SEBELUM PENGENDALIAN',
    headline: 'Kenali risiko sejak awal.',
    subtitle:
      'Seberapa mungkin risiko ini terjadi, dan seberapa besar dampaknya?',
    footnote:
      'Nilai kondisi sebelum mempertimbangkan kontrol yang sudah berjalan.',
    leftBg: 'bg-[#e3f0ea]',
    orbBg: 'bg-gradient-to-br from-[#f27c57] via-[#e65c36] to-[#cf4524]',
    ctaLabel: 'Lanjut ke kontrol',
  },
  {
    id: 2,
    num: '02',
    label: 'Efektivitas kontrol',
    eyebrow: 'PENGENDALIAN BERJALAN',
    headline: 'Kontrol nyata. Bukti bermakna.',
    subtitle:
      'Tinjau efektivitas kontrol dan hubungkan dengan bukti pelaksanaannya.',
    footnote:
      'Kontrol mandatory dialokasikan otomatis sesuai urutan pilihan risiko.',
    leftBg: 'bg-[#d9efe5]',
    orbBg: 'bg-gradient-to-br from-[#56a885] via-[#3c8b6a] to-[#2c6b50]',
    ctaLabel: 'Lanjut ke residual',
  },
  {
    id: 3,
    num: '03',
    label: 'Risiko residual',
    eyebrow: 'SETELAH PENGENDALIAN',
    headline: 'Ukur risiko yang tersisa.',
    subtitle:
      'Nilai kembali kemungkinan dan dampak setelah kontrol diterapkan.',
    footnote:
      'Risiko residual dinilai berdasarkan bukti. Nilainya tidak otomatis turun.',
    leftBg: 'bg-[#e3ecf8]',
    orbBg: 'bg-gradient-to-br from-[#6288cf] via-[#4a6fb8] to-[#365597]',
    ctaLabel: 'Lanjut ke treatment',
  },
  {
    id: 4,
    num: '04',
    label: 'Treatment',
    eyebrow: 'RENCANA TINDAK LANJUT',
    headline: 'Rencanakan langkah berikut.',
    subtitle:
      'Tentukan perlakuan tambahan dan target risiko yang ingin dicapai.',
    footnote:
      'Target setelah treatment adalah proyeksi, bukan risiko residual aktual.',
    leftBg: 'bg-[#f6e8c8]',
    orbBg: 'bg-gradient-to-br from-[#cf9a46] via-[#b88230] to-[#996820]',
    ctaLabel: 'Tinjau penilaian',
  },
];

const CLAIM_OPTIONS: ControlEffectivenessClaim[] = [
  'Belum Dinilai',
  'Tidak Efektif',
  'Sebagian Efektif',
  'Efektif',
];

const PERIOD_OPTIONS: QuarterPeriod[] = [
  'Triwulan I',
  'Triwulan II',
  'Triwulan III',
  'Triwulan IV',
];

const PROB_SHORT_LABELS: Record<number, string> = {
  1: '1 · Sangat jarang',
  2: '2 · Jarang',
  3: '3 · Cukup sering',
  4: '4 · Sering',
  5: '5 · Sangat sering',
};

const IMPACT_SHORT_LABELS: Record<number, string> = {
  1: '1 · Sangat kecil',
  2: '2 · Kecil',
  3: '3 · Sedang',
  4: '4 · Besar',
  5: '5 · Sangat besar',
};

interface RiskDraft {
  controls: ControlAssessmentEntry[];
  nonMandatoryControls: NonMandatorySelectionEntry[];
  inherentProb: number | '';
  inherentImpact: number | '';
  residualProb: number | '';
  residualImpact: number | '';
  residualAutoSynced: boolean;
  treatment: RiskTreatmentPlan;
}

interface ValidationErrorItem {
  slide: SlideId;
  riskCode: string;
  message: string;
}

const DRAFT_STORAGE_PREFIX = 'wastitama_4slide_drafts_v1::';

function createDefaultTreatment(): RiskTreatmentPlan {
  return {
    hasTreatment: false,
    treatmentPlan: '',
    treatmentReason: '',
    treatmentPic: '',
    treatmentTimeline: '',
    targetProb: '',
    targetImpact: '',
  };
}

function syncMandatoryControlsForRisk(
  existing: ControlAssessmentEntry[],
  kodeRisiko: string,
  slotIndex: number,
  upgLevel: UpgLevel,
  defaultYear: string
): ControlAssessmentEntry[] {
  const mapping = getMandatoryControlsForRisk(kodeRisiko, slotIndex, upgLevel);
  return mapping.controls.map((def) => {
    const prev = existing.find(
      (c) => c.controlCode === def.code || c.controlName === def.name
    );
    return {
      controlCode: def.code,
      controlName: def.name,
      weight: def.weight,
      klaimEfektivitas: prev?.klaimEfektivitas ?? 'Belum Dinilai',
      buktiKlaim: prev?.buktiKlaim ?? '',
      catatanKlaim: prev?.catatanKlaim ?? '',
      tahun: prev?.tahun ?? defaultYear,
      periode: prev?.periode ?? 'Triwulan I',
    };
  });
}

function syncNonMandatoryControlsForRisk(
  existing: NonMandatorySelectionEntry[],
  defaultYear: string
): NonMandatorySelectionEntry[] {
  return existing
    .filter(
      (e) =>
        e.isCustom ||
        e.checked ||
        (e.nama.trim().length > 0 &&
          (e.tautanBukti.trim().length > 0 ||
            (e.catatan ?? '').trim().length > 0))
    )
    .map((e, idx) => ({
      id: e.id ?? `nm_saved_${idx}_${e.nama.slice(0, 12)}`,
      nama: e.nama,
      buktiDukung: e.buktiDukung ?? '',
      checked: true,
      tautanBukti: e.tautanBukti ?? '',
      catatan: e.catatan ?? '',
      klaimEfektivitas: e.klaimEfektivitas ?? 'Belum Dinilai',
      periode: e.periode ?? 'Triwulan I',
      tahun: e.tahun ?? defaultYear,
      isCustom: true,
    }));
}

function createEmptyRiskDraft(
  kodeRisiko: string,
  slotIndex: number,
  upgLevel: UpgLevel,
  defaultYear: string
): RiskDraft {
  return {
    controls: syncMandatoryControlsForRisk(
      [],
      kodeRisiko,
      slotIndex,
      upgLevel,
      defaultYear
    ),
    nonMandatoryControls: [],
    inherentProb: '',
    inherentImpact: '',
    residualProb: '',
    residualImpact: '',
    residualAutoSynced: true,
    treatment: createDefaultTreatment(),
  };
}

function computeRecommendedResidual(
  inherentProb: number | '',
  inherentImpact: number | '',
  controls: ControlAssessmentEntry[]
): {
  prob: number | '';
  impact: number | '';
  effRatio: number;
  evaluatedCount: number;
  summaryText: string;
} {
  if (inherentProb === '' || inherentImpact === '') {
    return {
      prob: '',
      impact: '',
      effRatio: 0,
      evaluatedCount: 0,
      summaryText:
        'Lengkapi Probabilitas & Dampak Inheren di Slide 01 terlebih dahulu.',
    };
  }

  const inhP = Number(inherentProb);
  const inhI = Number(inherentImpact);
  const total = controls.length;

  if (total === 0) {
    return {
      prob: inhP,
      impact: inhI,
      effRatio: 0,
      evaluatedCount: 0,
      summaryText: 'Belum ada kontrol terpetakan.',
    };
  }

  let scoreSum = 0;
  let evaluatedCount = 0;
  controls.forEach((ctrl) => {
    if (ctrl.klaimEfektivitas !== 'Belum Dinilai') {
      evaluatedCount += 1;
    }
    if (ctrl.klaimEfektivitas === 'Efektif') scoreSum += 1;
    else if (ctrl.klaimEfektivitas === 'Sebagian Efektif') scoreSum += 0.5;
  });

  const effRatio = scoreSum / total;

  if (evaluatedCount === 0) {
    return {
      prob: inhP,
      impact: inhI,
      effRatio: 0,
      evaluatedCount: 0,
      summaryText:
        'Kontrol pada Slide 02 masih Belum Dinilai — nilai residual sementara disamakan dengan inheren.',
    };
  }

  if (effRatio >= 0.85) {
    const nextProb = Math.max(1, inhP - 2);
    const nextImpact =
      effRatio === 1 && inhI >= 3 ? Math.max(1, inhI - 1) : inhI >= 4 ? inhI - 1 : inhI;
    return {
      prob: nextProb,
      impact: nextImpact,
      effRatio,
      evaluatedCount,
      summaryText: `Kontrol efektif (${Math.round(effRatio * 100)}%) — rekomendasi Probabilitas ${nextProb} & Dampak ${nextImpact}.`,
    };
  }

  if (effRatio >= 0.45) {
    const nextProb = Math.max(1, inhP - 1);
    return {
      prob: nextProb,
      impact: inhI,
      effRatio,
      evaluatedCount,
      summaryText: `Kontrol sebagian efektif (${Math.round(effRatio * 100)}%) — rekomendasi Probabilitas ${nextProb}, Dampak ${inhI}.`,
    };
  }

  if (effRatio > 0) {
    const nextProb = inhP >= 4 ? inhP - 1 : inhP;
    return {
      prob: nextProb,
      impact: inhI,
      effRatio,
      evaluatedCount,
      summaryText: `Efektivitas kontrol rendah (${Math.round(effRatio * 100)}%) — rekomendasi Probabilitas ${nextProb}, Dampak ${inhI}.`,
    };
  }

  return {
    prob: inhP,
    impact: inhI,
    effRatio: 0,
    evaluatedCount,
    summaryText:
      'Kontrol dinilai Tidak Efektif — nilai residual tetap sama dengan inheren.',
  };
}

function isTreatmentComplete(t: RiskTreatmentPlan): boolean {
  if (t.hasTreatment) {
    return (
      t.treatmentPlan.trim().length > 0 &&
      t.targetProb !== '' &&
      t.targetImpact !== ''
    );
  }
  return t.treatmentReason.trim().length > 0;
}

function getFirstIncompleteStageForDraft(
  d: RiskDraft
): { slide: SlideId; label: string } | null {
  if (d.inherentProb === '' || d.inherentImpact === '') {
    return { slide: 1, label: '01 Risiko inheren' };
  }
  const mandatoryDone =
    d.controls.length > 0 &&
    d.controls.every(
      (c) =>
        c.klaimEfektivitas !== 'Belum Dinilai' &&
        c.buktiKlaim.trim().length > 0
    );
  const nonMandValid = d.nonMandatoryControls.every((nm) => {
    const hasOther =
      nm.tautanBukti.trim().length > 0 ||
      (nm.catatan ?? '').trim().length > 0 ||
      (nm.klaimEfektivitas && nm.klaimEfektivitas !== 'Belum Dinilai');
    return !hasOther || nm.nama.trim().length > 0;
  });
  if (!mandatoryDone || !nonMandValid) {
    return { slide: 2, label: '02 Efektivitas kontrol' };
  }
  if (d.residualProb === '' || d.residualImpact === '') {
    return { slide: 3, label: '03 Risiko residual' };
  }
  if (!isTreatmentComplete(d.treatment)) {
    return { slide: 4, label: '04 Treatment' };
  }
  return null;
}

function isRiskDraftCompleteAll4Stages(d: RiskDraft): boolean {
  return getFirstIncompleteStageForDraft(d) === null;
}

export function PenilaianRisikoPage({
  year,
  userRole,
  activeSatkerId,
  activeUpg2Id,
  riskLibrary,
  assessments,
  riskMatrix,
  initialSatkerUniqueId,
  initialRiskCode,
  onSaveSatkerAssessments,
  onSaveRiskMatrix,
  onNavigateDashboard,
}: PenilaianRisikoPageProps) {
  const isSatkerRole = userRole === 'Evaluatan (satker)';
  const isEvaluatorRole =
    userRole === 'Evaluator (UPG Pusat)' ||
    userRole === 'Evaluator (UPG Tingkat 2)';
  const isUpg2Evaluator = userRole === 'Evaluator (UPG Tingkat 2)';
  const allowedUpgLevels: UpgLevel[] = isUpg2Evaluator
    ? ['UPG Tingkat 3']
    : UPG_LEVELS;

  const effectiveUpg2Id =
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === activeUpg2Id)?.uniqueId ??
    DEFAULT_UPG2_SATKER_ID;

  const allowedSatkers = isUpg2Evaluator
    ? MASTER_SATKER_LIST.filter(
        (s) =>
          s.upgLevel === 'UPG Tingkat 3' && s.parentSatkerId === effectiveUpg2Id
      )
    : MASTER_SATKER_LIST.filter((s) => allowedUpgLevels.includes(s.upgLevel));

  const [selectedEvaluatorSatkerId, setSelectedEvaluatorSatkerId] =
    useState<string>(() => {
      if (
        initialSatkerUniqueId &&
        allowedSatkers.some((s) => s.uniqueId === initialSatkerUniqueId)
      ) {
        return initialSatkerUniqueId;
      }
      return allowedSatkers[0]?.uniqueId ?? MASTER_SATKER_LIST[0].uniqueId;
    });

  useEffect(() => {
    if (
      initialSatkerUniqueId &&
      allowedSatkers.some((s) => s.uniqueId === initialSatkerUniqueId)
    ) {
      setSelectedEvaluatorSatkerId(initialSatkerUniqueId);
      return;
    }
    if (!allowedSatkers.some((s) => s.uniqueId === selectedEvaluatorSatkerId)) {
      setSelectedEvaluatorSatkerId(
        allowedSatkers[0]?.uniqueId ?? MASTER_SATKER_LIST[0].uniqueId
      );
    }
  }, [initialSatkerUniqueId, userRole, effectiveUpg2Id]);

  const activeSatker: MasterSatker = (() => {
    if (isSatkerRole) {
      return (
        MASTER_SATKER_LIST.find((s) => s.uniqueId === activeSatkerId) ??
        MASTER_SATKER_LIST[0]
      );
    }
    return (
      allowedSatkers.find((s) => s.uniqueId === selectedEvaluatorSatkerId) ??
      allowedSatkers[0] ??
      MASTER_SATKER_LIST[0]
    );
  })();

  const activeParentUpg2 = getParentUpg2Satker(activeSatker);

  const mandatory15Risks = useMemo(
    () => getRecommended15Risks(riskLibrary),
    [riskLibrary]
  );

  const mandatory15Codes = useMemo(
    () => mandatory15Risks.map((r) => r.kodeRisiko),
    [mandatory15Risks]
  );

  const [activeSlide, setActiveSlide] = useState<SlideId>(1);
  const [activeRiskCode, setActiveRiskCode] = useState<string>(() => {
    if (initialRiskCode && mandatory15Codes.includes(initialRiskCode)) {
      return initialRiskCode;
    }
    return mandatory15Codes[0] ?? '';
  });

  const buildDraftsForSatker = (
    satker: MasterSatker,
    risks: Recommended15RiskItem[]
  ): Record<string, RiskDraft> => {
    let savedLocalDrafts: Record<string, Partial<RiskDraft>> = {};
    try {
      const rawDraft = localStorage.getItem(
        `${DRAFT_STORAGE_PREFIX}${satker.uniqueId}`
      );
      if (rawDraft) {
        savedLocalDrafts = JSON.parse(rawDraft) as Record<
          string,
          Partial<RiskDraft>
        >;
      }
    } catch {
      savedLocalDrafts = {};
    }

    const existingForSat = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );

    const map: Record<string, RiskDraft> = {};
    risks.forEach((riskItem, idx) => {
      const code = riskItem.kodeRisiko;
      const localDraft = savedLocalDrafts[code];
      const existing = existingForSat.find(
        (a) =>
          a.kodeRisiko === code ||
          a.kodeRisiko === riskItem.sourceKodeRisiko ||
          a.slotNumber === idx + 1
      );

      if (localDraft) {
        map[code] = {
          controls: syncMandatoryControlsForRisk(
            Array.isArray(localDraft.controls)
              ? localDraft.controls
              : existing?.controls ?? [],
            code,
            idx,
            satker.upgLevel,
            year
          ),
          nonMandatoryControls: syncNonMandatoryControlsForRisk(
            Array.isArray(localDraft.nonMandatoryControls)
              ? localDraft.nonMandatoryControls
              : existing?.nonMandatoryControls ?? [],
            year
          ),
          inherentProb:
            localDraft.inherentProb !== undefined
              ? localDraft.inherentProb
              : existing?.inherentProb ?? '',
          inherentImpact:
            localDraft.inherentImpact !== undefined
              ? localDraft.inherentImpact
              : existing?.inherentImpact ?? '',
          residualProb:
            localDraft.residualProb !== undefined
              ? localDraft.residualProb
              : existing?.residualProb ?? '',
          residualImpact:
            localDraft.residualImpact !== undefined
              ? localDraft.residualImpact
              : existing?.residualImpact ?? '',
          residualAutoSynced:
            localDraft.residualAutoSynced !== undefined
              ? localDraft.residualAutoSynced
              : existing
                ? existing.residualProb === '' && existing.residualImpact === ''
                : true,
          treatment: {
            ...createDefaultTreatment(),
            ...(existing?.treatment ?? {}),
            ...(localDraft.treatment ?? {}),
          },
        };
      } else if (existing) {
        map[code] = {
          controls: syncMandatoryControlsForRisk(
            existing.controls,
            code,
            idx,
            satker.upgLevel,
            year
          ),
          nonMandatoryControls: syncNonMandatoryControlsForRisk(
            existing.nonMandatoryControls ?? [],
            year
          ),
          inherentProb: existing.inherentProb,
          inherentImpact: existing.inherentImpact,
          residualProb: existing.residualProb,
          residualImpact: existing.residualImpact,
          residualAutoSynced:
            existing.residualProb === '' && existing.residualImpact === '',
          treatment: {
            ...createDefaultTreatment(),
            ...(existing.treatment ?? {}),
          },
        };
      } else {
        map[code] = createEmptyRiskDraft(code, idx, satker.upgLevel, year);
      }
    });
    return map;
  };

  const [riskDrafts, setRiskDrafts] = useState<Record<string, RiskDraft>>(() =>
    buildDraftsForSatker(activeSatker, mandatory15Risks)
  );

  const [errors, setErrors] = useState<ValidationErrorItem[]>([]);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [saveBanner, setSaveBanner] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [matrixModalOpen, setMatrixModalOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [showControlRationale, setShowControlRationale] = useState(false);
  const [showInherentContext, setShowInherentContext] = useState(false);

  // Sync saat satker atau initialRiskCode berubah
  useEffect(() => {
    const nextDrafts = buildDraftsForSatker(activeSatker, mandatory15Risks);
    setRiskDrafts(nextDrafts);
    let firstIncompleteIdx = mandatory15Risks.length - 1;
    for (let i = 0; i < mandatory15Risks.length; i += 1) {
      const code = mandatory15Risks[i].kodeRisiko;
      const d =
        nextDrafts[code] ??
        createEmptyRiskDraft(code, i, activeSatker.upgLevel, year);
      if (!isRiskDraftCompleteAll4Stages(d)) {
        firstIncompleteIdx = i;
        break;
      }
    }
    const requestedIdx = initialRiskCode
      ? mandatory15Codes.indexOf(initialRiskCode)
      : -1;
    if (requestedIdx >= 0 && requestedIdx <= firstIncompleteIdx) {
      setActiveRiskCode(mandatory15Codes[requestedIdx]);
    } else {
      setActiveRiskCode(mandatory15Codes[0] ?? '');
    }
    setActiveSlide(1);
    setErrors([]);
    setLockNotice(null);
    setSaveBanner(null);
  }, [activeSatker.uniqueId, initialRiskCode]);

  // Persist drafts ke browser localStorage secara otomatis
  useEffect(() => {
    try {
      localStorage.setItem(
        `${DRAFT_STORAGE_PREFIX}${activeSatker.uniqueId}`,
        JSON.stringify(riskDrafts)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [riskDrafts, activeSatker.uniqueId]);

  // Keep controls synced when riskLibrary or UPG level changes
  useEffect(() => {
    setRiskDrafts((prev) => {
      const next: Record<string, RiskDraft> = { ...prev };
      mandatory15Risks.forEach((riskItem, idx) => {
        const code = riskItem.kodeRisiko;
        const current = prev[code];
        if (current) {
          next[code] = {
            ...current,
            controls: syncMandatoryControlsForRisk(
              current.controls,
              code,
              idx,
              activeSatker.upgLevel,
              year
            ),
            nonMandatoryControls: syncNonMandatoryControlsForRisk(
              current.nonMandatoryControls,
              year
            ),
          };
        } else {
          next[code] = createEmptyRiskDraft(
            code,
            idx,
            activeSatker.upgLevel,
            year
          );
        }
      });
      return next;
    });
  }, [riskLibrary, activeSatker.upgLevel, mandatory15Codes.join(',')]);

  const activeSlotIndex = Math.max(0, mandatory15Codes.indexOf(activeRiskCode));
  const activeRiskLib =
    mandatory15Risks[activeSlotIndex] ?? mandatory15Risks[0] ?? null;

  const activeMappingInfo = useMemo(() => {
    if (!activeRiskLib) return null;
    return getMandatoryControlsForRisk(
      activeRiskLib.kodeRisiko,
      activeSlotIndex,
      activeSatker.upgLevel
    );
  }, [activeRiskLib, activeSlotIndex, activeSatker.upgLevel]);

  const activeDraft: RiskDraft =
    (activeRiskLib && riskDrafts[activeRiskLib.kodeRisiko]) ||
    createEmptyRiskDraft(
      activeRiskLib?.kodeRisiko ?? '',
      activeSlotIndex,
      activeSatker.upgLevel,
      year
    );

  const updateDraftForCode = (
    kodeRisiko: string,
    updater: (prev: RiskDraft) => RiskDraft
  ) => {
    const slotIdx = Math.max(0, mandatory15Codes.indexOf(kodeRisiko));
    setRiskDrafts((prev) => {
      const current =
        prev[kodeRisiko] ??
        createEmptyRiskDraft(kodeRisiko, slotIdx, activeSatker.upgLevel, year);
      return {
        ...prev,
        [kodeRisiko]: updater(current),
      };
    });
  };

  const updateActiveDraft = (updater: (prev: RiskDraft) => RiskDraft) => {
    if (!activeRiskLib) return;
    updateDraftForCode(activeRiskLib.kodeRisiko, updater);
  };

  const handleUpdateInherent = (
    patch: Partial<Pick<RiskDraft, 'inherentProb' | 'inherentImpact'>>
  ) => {
    updateActiveDraft((d) => {
      const nextInhProb =
        patch.inherentProb !== undefined ? patch.inherentProb : d.inherentProb;
      const nextInhImpact =
        patch.inherentImpact !== undefined
          ? patch.inherentImpact
          : d.inherentImpact;
      if (d.residualAutoSynced) {
        const rec = computeRecommendedResidual(
          nextInhProb,
          nextInhImpact,
          d.controls
        );
        return {
          ...d,
          inherentProb: nextInhProb,
          inherentImpact: nextInhImpact,
          residualProb: rec.prob,
          residualImpact: rec.impact,
        };
      }
      return {
        ...d,
        inherentProb: nextInhProb,
        inherentImpact: nextInhImpact,
      };
    });
  };

  const updateControl = (
    index: number,
    patch: Partial<ControlAssessmentEntry>
  ) => {
    updateActiveDraft((d) => {
      const nextControls = d.controls.map((c, idx) =>
        idx === index ? { ...c, ...patch } : c
      );
      if (d.residualAutoSynced) {
        const rec = computeRecommendedResidual(
          d.inherentProb,
          d.inherentImpact,
          nextControls
        );
        return {
          ...d,
          controls: nextControls,
          residualProb: rec.prob,
          residualImpact: rec.impact,
        };
      }
      return {
        ...d,
        controls: nextControls,
      };
    });
  };

  const addNonMandatory = () => {
    updateActiveDraft((d) => ({
      ...d,
      nonMandatoryControls: [
        ...d.nonMandatoryControls,
        {
          id: `nm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          nama: '',
          buktiDukung: '',
          checked: true,
          klaimEfektivitas: 'Belum Dinilai',
          periode: 'Triwulan I',
          tahun: year,
          tautanBukti: '',
          catatan: '',
          isCustom: true,
        },
      ],
    }));
  };

  const updateNonMandatory = (
    index: number,
    patch: Partial<NonMandatorySelectionEntry>
  ) => {
    updateActiveDraft((d) => ({
      ...d,
      nonMandatoryControls: d.nonMandatoryControls.map((c, idx) =>
        idx === index ? { ...c, ...patch, checked: true, isCustom: true } : c
      ),
    }));
  };

  const removeNonMandatory = (index: number) => {
    updateActiveDraft((d) => ({
      ...d,
      nonMandatoryControls: d.nonMandatoryControls.filter(
        (_, idx) => idx !== index
      ),
    }));
  };

  const updateTreatment = (patch: Partial<RiskTreatmentPlan>) => {
    updateActiveDraft((d) => ({
      ...d,
      treatment: {
        ...d.treatment,
        ...patch,
      },
    }));
  };

  const handleApplyRecommendedForActive = () => {
    updateActiveDraft((d) => {
      const rec = computeRecommendedResidual(
        d.inherentProb,
        d.inherentImpact,
        d.controls
      );
      return {
        ...d,
        residualProb: rec.prob,
        residualImpact: rec.impact,
        residualAutoSynced: true,
      };
    });
  };

  const progressStats = useMemo(() => {
    let inherentDone = 0;
    let totalControls = 0;
    let controlsFilled = 0;
    let residualDone = 0;
    let treatmentDone = 0;
    let fullyCompleteRisks = 0;

    mandatory15Risks.forEach((riskItem, idx) => {
      const d =
        riskDrafts[riskItem.kodeRisiko] ??
        createEmptyRiskDraft(
          riskItem.kodeRisiko,
          idx,
          activeSatker.upgLevel,
          year
        );

      const hasInh = d.inherentProb !== '' && d.inherentImpact !== '';
      if (hasInh) inherentDone += 1;

      totalControls += d.controls.length;
      let ctrlRiskDone = 0;
      d.controls.forEach((c) => {
        if (
          c.klaimEfektivitas !== 'Belum Dinilai' &&
          c.buktiKlaim.trim().length > 0
        ) {
          controlsFilled += 1;
          ctrlRiskDone += 1;
        }
      });
      const allRiskCtrlsDone =
        d.controls.length > 0 && ctrlRiskDone === d.controls.length;

      const hasRes = d.residualProb !== '' && d.residualImpact !== '';
      if (hasRes) residualDone += 1;

      const hasTreat = isTreatmentComplete(d.treatment);
      if (hasTreat) treatmentDone += 1;

      if (hasInh && allRiskCtrlsDone && hasRes && hasTreat) {
        fullyCompleteRisks += 1;
      }
    });

    return {
      totalCount: mandatory15Risks.length || 15,
      inherentDone,
      totalControls,
      controlsFilled,
      residualDone,
      treatmentDone,
      fullyCompleteRisks,
    };
  }, [mandatory15Risks, riskDrafts, activeSatker.upgLevel, year]);

  const validateAndBuildRecords = (): RiskAssessmentRecord[] | null => {
    const validationErrors: ValidationErrorItem[] = [];
    const builtRecords: RiskAssessmentRecord[] = [];
    const nowIso = new Date().toISOString();

    mandatory15Risks.forEach((riskLib, idx) => {
      const code = riskLib.kodeRisiko;
      const draft =
        riskDrafts[code] ??
        createEmptyRiskDraft(code, idx, activeSatker.upgLevel, year);
      const prefix = `[${code}]`;

      if (draft.inherentProb === '' || draft.inherentImpact === '') {
        validationErrors.push({
          slide: 1,
          riskCode: code,
          message: `${prefix} Slide 01 (Risiko Inheren): Probabilitas dan Dampak wajib dipilih.`,
        });
      }

      draft.controls.forEach((ctrl) => {
        if (!ctrl.buktiKlaim.trim()) {
          validationErrors.push({
            slide: 2,
            riskCode: code,
            message: `${prefix} Slide 02 (${ctrl.controlCode ?? ''} ${ctrl.controlName}): Bukti Dukung wajib diisi.`,
          });
        }
      });

      draft.nonMandatoryControls.forEach((nm, nmIdx) => {
        const hasOtherValue =
          nm.tautanBukti.trim().length > 0 ||
          (nm.catatan ?? '').trim().length > 0 ||
          (nm.klaimEfektivitas && nm.klaimEfektivitas !== 'Belum Dinilai');
        if (hasOtherValue && !nm.nama.trim()) {
          validationErrors.push({
            slide: 2,
            riskCode: code,
            message: `${prefix} Slide 02 (Non-Mand #${nmIdx + 1}): Nama kontrol tambahan wajib diisi.`,
          });
        }
      });

      if (draft.residualProb === '' || draft.residualImpact === '') {
        validationErrors.push({
          slide: 3,
          riskCode: code,
          message: `${prefix} Slide 03 (Risiko Residual): Probabilitas dan Dampak wajib dipilih.`,
        });
      }

      if (!isTreatmentComplete(draft.treatment)) {
        validationErrors.push({
          slide: 4,
          riskCode: code,
          message: draft.treatment.hasTreatment
            ? `${prefix} Slide 04 (Treatment): Lengkapi rencana treatment serta target probabilitas & dampak.`
            : `${prefix} Slide 04 (Treatment): Isi alasan belum menambah treatment.`,
        });
      }

      const existingSaved = assessments.find(
        (a) =>
          a.satkerUniqueId === activeSatker.uniqueId &&
          (a.kodeRisiko === code ||
            a.kodeRisiko === riskLib.sourceKodeRisiko ||
            a.slotNumber === idx + 1)
      );

      builtRecords.push({
        id: `${activeSatker.uniqueId}::${riskLib.kodeRisiko}`,
        satkerUniqueId: activeSatker.uniqueId,
        upgLevel: activeSatker.upgLevel,
        kodeSatker: activeSatker.kodeSatker,
        namaSatker: activeSatker.namaSatker,
        kodeRisiko: riskLib.kodeRisiko,
        pernyataanRisiko: riskLib.peristiwaRisiko,
        slotNumber: idx + 1,
        controls: draft.controls.map((c) => ({
          ...c,
          buktiKlaim: c.buktiKlaim.trim(),
          catatanKlaim: c.catatanKlaim.trim() || 'Dilaksanakan sesuai ketentuan',
        })),
        nonMandatoryControls: draft.nonMandatoryControls
          .filter((nm) => nm.nama.trim().length > 0)
          .map((nm) => ({
            ...nm,
            nama: nm.nama.trim(),
            buktiDukung: nm.buktiDukung.trim() || 'Dokumen Bukti Satker',
            tautanBukti: nm.tautanBukti.trim(),
            catatan: (nm.catatan ?? '').trim(),
            klaimEfektivitas: nm.klaimEfektivitas ?? 'Belum Dinilai',
            periode: nm.periode ?? 'Triwulan I',
            tahun: nm.tahun ?? year,
            checked: true,
            isCustom: true,
          })),
        inherentProb: draft.inherentProb,
        inherentImpact: draft.inherentImpact,
        residualProb: draft.residualProb,
        residualImpact: draft.residualImpact,
        treatment: {
          ...draft.treatment,
          treatmentPlan: draft.treatment.treatmentPlan.trim(),
          treatmentReason: draft.treatment.treatmentReason.trim(),
          treatmentPic: draft.treatment.treatmentPic.trim(),
          treatmentTimeline: draft.treatment.treatmentTimeline.trim(),
        },
        verificationStatus: existingSaved?.verificationStatus ?? 'Belum Dinilai',
        verificationNote: existingSaved?.verificationNote ?? '',
        updatedAt: nowIso,
      });
    });

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      setSaveBanner(null);
      return null;
    }

    return builtRecords;
  };

  const handleSave = () => {
    const records = validateAndBuildRecords();
    if (!records || records.length === 0) return;

    onSaveSatkerAssessments(activeSatker.uniqueId, records);
    setErrors([]);
    setReviewOpen(false);

    const allControlsEvaluated = records.every(isRiskAssessmentComplete);
    const hasMinRisks = records.length >= MIN_REQUIRED_RISKS;
    const allComplete = hasMinRisks && allControlsEvaluated;

    setSaveBanner({
      type: allComplete ? 'success' : 'warning',
      text: allComplete
        ? `${records.length} penilaian risiko wajib untuk ${activeSatker.namaSatker} berhasil disimpan. Seluruh kontrol wajib & penilaian 5×5 telah TERPENUHI.`
        : `${records.length} penilaian risiko tersimpan, namun masih ada kontrol wajib pada Slide 02 dengan Status Efektivitas "Belum Dinilai".`,
    });
  };

  const inherentScore =
    activeDraft.inherentProb !== '' && activeDraft.inherentImpact !== ''
      ? Number(activeDraft.inherentProb) * Number(activeDraft.inherentImpact)
      : null;
  const inherentCategory = getMatrixRiskCategory(
    riskMatrix,
    activeDraft.inherentProb,
    activeDraft.inherentImpact
  );

  const residualScore =
    activeDraft.residualProb !== '' && activeDraft.residualImpact !== ''
      ? Number(activeDraft.residualProb) * Number(activeDraft.residualImpact)
      : null;
  const residualCategory = getMatrixRiskCategory(
    riskMatrix,
    activeDraft.residualProb,
    activeDraft.residualImpact
  );

  const targetScore =
    activeDraft.treatment.hasTreatment &&
    activeDraft.treatment.targetProb !== '' &&
    activeDraft.treatment.targetImpact !== ''
      ? Number(activeDraft.treatment.targetProb) *
        Number(activeDraft.treatment.targetImpact)
      : null;
  const targetCategory = getMatrixRiskCategory(
    riskMatrix,
    activeDraft.treatment.targetProb,
    activeDraft.treatment.targetImpact
  );

  const recommendedResidual = useMemo(
    () =>
      computeRecommendedResidual(
        activeDraft.inherentProb,
        activeDraft.inherentImpact,
        activeDraft.controls
      ),
    [activeDraft.inherentProb, activeDraft.inherentImpact, activeDraft.controls]
  );

  const isSlide1Complete =
    activeDraft.inherentProb !== '' && activeDraft.inherentImpact !== '';
  const activeControlsDoneCount = activeDraft.controls.filter(
    (c) =>
      c.klaimEfektivitas !== 'Belum Dinilai' && c.buktiKlaim.trim().length > 0
  ).length;
  const isSlide2Complete =
    activeDraft.controls.length > 0 &&
    activeControlsDoneCount === activeDraft.controls.length;
  const isSlide3Complete =
    activeDraft.residualProb !== '' && activeDraft.residualImpact !== '';
  const isSlide4Complete = isTreatmentComplete(activeDraft.treatment);

  const isCurrentRiskAll4Complete = isRiskDraftCompleteAll4Stages(activeDraft);

  const highestUnlockedRiskIndex = useMemo(() => {
    for (let i = 0; i < mandatory15Risks.length; i += 1) {
      const r = mandatory15Risks[i];
      const d =
        riskDrafts[r.kodeRisiko] ??
        createEmptyRiskDraft(r.kodeRisiko, i, activeSatker.upgLevel, year);
      if (!isRiskDraftCompleteAll4Stages(d)) {
        return i;
      }
    }
    return Math.max(0, mandatory15Risks.length - 1);
  }, [mandatory15Risks, riskDrafts, activeSatker.upgLevel, year]);

  useEffect(() => {
    if (isCurrentRiskAll4Complete && lockNotice) {
      setLockNotice(null);
    }
  }, [isCurrentRiskAll4Complete, lockNotice]);

  const isCurrentSlideComplete =
    activeSlide === 1
      ? isSlide1Complete
      : activeSlide === 2
        ? isSlide2Complete
        : activeSlide === 3
          ? isSlide3Complete
          : isSlide4Complete;

  const isResidualOutOfSync =
    isSlide1Complete &&
    isSlide3Complete &&
    recommendedResidual.prob !== '' &&
    recommendedResidual.impact !== '' &&
    (activeDraft.residualProb !== recommendedResidual.prob ||
      activeDraft.residualImpact !== recommendedResidual.impact);

  const currentSlideMeta = SLIDE_META[activeSlide - 1];
  const prevSlideMeta = activeSlide > 1 ? SLIDE_META[activeSlide - 2] : null;
  const nextSlideMeta = activeSlide < 4 ? SLIDE_META[activeSlide] : null;

  const goToRiskIndex = (index: number) => {
    const target = mandatory15Risks[index];
    if (!target) return;

    if (index <= highestUnlockedRiskIndex) {
      setActiveRiskCode(target.kodeRisiko);
      if (index > activeSlotIndex) {
        setActiveSlide(1);
      }
      setLockNotice(null);
      setShowControlRationale(false);
      return;
    }

    const blockerRisk = mandatory15Risks[highestUnlockedRiskIndex];
    if (!blockerRisk) return;
    const blockerDraft =
      riskDrafts[blockerRisk.kodeRisiko] ??
      createEmptyRiskDraft(
        blockerRisk.kodeRisiko,
        highestUnlockedRiskIndex,
        activeSatker.upgLevel,
        year
      );
    const missingStage = getFirstIncompleteStageForDraft(blockerDraft);

    setActiveRiskCode(blockerRisk.kodeRisiko);
    if (missingStage) {
      setActiveSlide(missingStage.slide);
    }
    setLockNotice(
      `Belum dapat melanjutkan ke ${target.kodeRisiko}. Selesaikan ${blockerRisk.kodeRisiko} hingga Tahap 04 (Treatment) terlebih dahulu — bagian yang belum lengkap: ${missingStage?.label ?? 'Tahap 01–04'}.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Banners (Save / Validation Errors) */}
      {saveBanner && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] ${
            saveBanner.type === 'success'
              ? 'border-[#b7e2cb] bg-[#edf9f2] text-[#135c35]'
              : 'border-[#f0d79d] bg-[#fffaf0] text-[#785716]'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{saveBanner.text}</div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-xl border border-[#f5c2c7] bg-[#fff5f5] px-4 py-3 text-[12.5px] text-[#9b1c24]">
          <div className="mb-1.5 flex items-center gap-1.5 font-bold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Mohon lengkapi {errors.length} isian berikut sebelum menyimpan
              (klik item untuk langsung membuka slide &amp; risiko terkait):
            </span>
          </div>
          <ul className="m-0 max-h-[140px] list-disc space-y-1 overflow-y-auto pl-5 thin-scrollbar">
            {errors.map((err, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSlide(err.slide);
                    setActiveRiskCode(err.riskCode);
                    setReviewOpen(false);
                  }}
                  className="cursor-pointer text-left font-medium text-[#9b1c24] underline hover:text-[#6e1218]"
                >
                  {err.message}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {lockNotice && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-[#f0d79d] bg-[#fffaf0] px-4 py-3 text-[12.5px] text-[#785716]">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6500]" />
            <span>{lockNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockNotice(null)}
            className="shrink-0 cursor-pointer text-[11.5px] font-bold text-[#785716] underline"
          >
            Tutup
          </button>
        </div>
      )}

      {/* ATMOSPHERIC DARK-NAVY 4-SLIDE STAGE */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#071936] via-[#0c2750] to-[#0f3364] px-4 py-5 text-white shadow-[0_24px_60px_rgba(7,25,54,0.28)] sm:px-6 sm:py-6">
        {/* Decorative Concentric Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute left-1/2 top-1/2 h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
          <div className="absolute left-1/2 top-1/2 h-[920px] w-[920px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.03]" />
        </div>

        <div className="relative z-10 space-y-5">
          {/* 1. TOP ACTIVE RISK & UTILITY BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0d274d]/80 px-4 py-2.5 backdrop-blur-sm">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
              <span className="text-[12px] font-medium text-[#8ba5c9] whitespace-nowrap">
                Risiko aktif
              </span>

              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <select
                  aria-label="Pilih risiko aktif"
                  value={activeRiskLib?.kodeRisiko ?? ''}
                  onChange={(e) => {
                    const nextIdx = mandatory15Codes.indexOf(e.target.value);
                    if (nextIdx >= 0) {
                      goToRiskIndex(nextIdx);
                    }
                  }}
                  className="h-[34px] w-full max-w-[460px] cursor-pointer truncate rounded-lg border border-white/10 bg-[#0a1e3e]/70 px-3 text-[13px] font-bold text-white transition-colors hover:border-white/25 focus:bg-[#0a1e3e]"
                >
                  {mandatory15Risks.map((r, idx) => {
                    const isLocked = idx > highestUnlockedRiskIndex;
                    return (
                      <option
                        key={r.kodeRisiko}
                        value={r.kodeRisiko}
                        disabled={isLocked}
                        className="bg-[#0b2347] text-white disabled:text-[#64748b]"
                      >
                        {isLocked ? '🔒 ' : ''}
                        {idx + 1}. {r.kodeRisiko} · {r.prosesBisnis} —{' '}
                        {r.peristiwaRisiko}
                        {isLocked ? ' (Selesaikan tahap 1–4 sebelumnya)' : ''}
                      </option>
                    );
                  })}
                </select>

                <button
                  type="button"
                  disabled={activeSlotIndex <= 0}
                  onClick={() => goToRiskIndex(activeSlotIndex - 1)}
                  aria-label="Risiko sebelumnya"
                  className="grid h-[34px] w-[34px] shrink-0 cursor-pointer place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-white/80 transition-colors hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={activeSlotIndex >= mandatory15Risks.length - 1}
                  onClick={() => goToRiskIndex(activeSlotIndex + 1)}
                  aria-label="Risiko berikutnya"
                  title={
                    activeSlotIndex + 1 > highestUnlockedRiskIndex
                      ? 'Selesaikan Tahap 01–04 risiko saat ini untuk lanjut'
                      : 'Lanjut ke risiko berikutnya'
                  }
                  className={`grid h-[34px] w-[34px] shrink-0 place-items-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                    activeSlotIndex + 1 > highestUnlockedRiskIndex
                      ? 'cursor-not-allowed border-white/10 bg-white/[0.02] text-white/35'
                      : 'cursor-pointer border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/[0.12]'
                  }`}
                >
                  {activeSlotIndex + 1 > highestUnlockedRiskIndex ? (
                    <Lock className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isEvaluatorRole && (
                <select
                  value={activeSatker.uniqueId}
                  onChange={(e) => {
                    setSelectedEvaluatorSatkerId(e.target.value);
                    setActiveSlide(1);
                    setSaveBanner(null);
                    setErrors([]);
                  }}
                  aria-label="Pilih satker yang dinilai"
                  className="h-[34px] max-w-[230px] rounded-lg border border-white/15 bg-[#0a1e3e]/75 px-2.5 text-[12px] font-semibold text-white transition-colors hover:border-white/30"
                >
                  {allowedSatkers.map((sat) => {
                    const parent = getParentUpg2Satker(sat);
                    return (
                      <option
                        key={sat.uniqueId}
                        value={sat.uniqueId}
                        className="bg-[#0b2347] text-white"
                      >
                        [{sat.upgLevel}] {sat.namaSatker}
                        {parent ? ` — ${parent.namaSatker}` : ''}
                      </option>
                    );
                  })}
                </select>
              )}

              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="font-mono-num cursor-pointer text-[12.5px] font-semibold text-[#9bb3d4] transition-colors hover:text-white whitespace-nowrap"
              >
                <span className="font-bold text-[#7cd3c6]">
                  {progressStats.fullyCompleteRisks} / {progressStats.totalCount}
                </span>{' '}
                risiko
              </button>

              <button
                type="button"
                onClick={() => setLibraryOpen(true)}
                className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/[0.04] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-white/[0.12] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#7cd3c6]" />
                <span>Pustaka risiko</span>
              </button>
            </div>
          </div>

          {/* 2. CENTERED 4-STEP HORIZONTAL STEPPER */}
          <nav
            aria-label="Tahapan 4 Slide Penilaian Risiko"
            className="mx-auto flex max-w-[820px] items-center justify-between gap-2 overflow-x-auto pb-1 thin-scrollbar"
          >
            {SLIDE_META.map((step, idx) => {
              const isActive = activeSlide === step.id;
              const isStepDoneForRisk =
                step.id === 1
                  ? isSlide1Complete
                  : step.id === 2
                    ? isSlide2Complete
                    : step.id === 3
                      ? isSlide3Complete
                      : isSlide4Complete;

              return (
                <div
                  key={step.id}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlide(step.id)}
                    className={`group flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors ${
                      isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`font-mono-num grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-all ${
                        isActive
                          ? 'bg-[#7cd3c6] text-[#081c3a] ring-4 ring-[#7cd3c6]/20'
                          : isStepDoneForRisk
                            ? 'border border-[#7cd3c6]/60 bg-[#7cd3c6]/15 text-[#7cd3c6]'
                            : 'border border-white/25 bg-[#0a2144] text-white/65 group-hover:border-white/45'
                      }`}
                    >
                      {isStepDoneForRisk && !isActive ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        step.num
                      )}
                    </span>
                    <span
                      className={`text-[13px] whitespace-nowrap transition-colors ${
                        isActive
                          ? 'font-bold text-white'
                          : isStepDoneForRisk
                            ? 'font-semibold text-[#c5e5df]'
                            : 'font-medium text-[#8ba5c9] group-hover:text-white/90'
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>

                  {idx < SLIDE_META.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="h-px min-w-[20px] flex-1 bg-white/15"
                    />
                  )}
                </div>
              );
            })}
          </nav>

          {/* 3. CAROUSEL STAGE: PEEKING SIDE PREVIEWS + FOCUSED SPLIT-PANE CARD */}
          {activeRiskLib && (
            <div className="relative flex items-stretch justify-center gap-4">
              {/* Left Peeking Slide Card */}
              <div className="hidden xl:flex w-[64px] shrink-0 items-center justify-center">
                {prevSlideMeta && (
                  <button
                    type="button"
                    onClick={() => setActiveSlide(prevSlideMeta.id)}
                    aria-label={`Kembali ke ${prevSlideMeta.label}`}
                    className="flex h-[440px] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#102c58]/60 px-2 text-white/55 transition-all hover:border-white/25 hover:bg-[#13366c]/80 hover:text-white"
                  >
                    <span className="text-[9px] font-bold tracking-[0.16em] uppercase [writing-mode:vertical-rl] rotate-180">
                      SEBELUMNYA
                    </span>
                    <span className="text-[13px] font-bold [writing-mode:vertical-rl] rotate-180">
                      {prevSlideMeta.label}
                    </span>
                  </button>
                )}
              </div>

              {/* MAIN FOCUSED SPLIT-PANE CARD */}
              <section className="grid w-full max-w-[1000px] grid-cols-1 overflow-hidden rounded-[22px] bg-white text-[#1e293b] shadow-[0_28px_70px_rgba(3,12,28,0.48)] lg:grid-cols-[345px_minmax(0,1fr)]">
                {/* LEFT VISUAL STORY & SCORE ORB PANEL */}
                <div
                  className={`flex flex-col justify-between p-6 sm:p-7 transition-colors duration-200 ${currentSlideMeta.leftBg}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-[0.1em] text-[#1d3b4e] uppercase">
                        {currentSlideMeta.eyebrow}
                      </span>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-black/10 bg-white/45 text-[#2c4a5e]">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <h2 className="mt-4 mb-0 text-[28px] font-extrabold leading-[1.12] tracking-tight text-[#0f2b3c] text-balance">
                      {currentSlideMeta.headline}
                    </h2>
                    <p className="mt-2.5 mb-0 text-[13px] leading-relaxed text-[#465e6b]">
                      {currentSlideMeta.subtitle}
                    </p>
                  </div>

                  {/* Centerpiece Animated Concentric Rings + Score Orb */}
                  <div className="relative mx-auto my-6 grid h-[184px] w-[184px] place-items-center select-none">
                    {/* Outer Rotating Ring + Satellite Dots */}
                    <motion.div
                      aria-hidden="true"
                      animate={{ rotate: 360 }}
                      transition={{
                        duration: 18,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                      className="absolute inset-0 rounded-full border border-black/[0.07]"
                    >
                      <span className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#389b79] shadow-sm" />
                      <span className="absolute bottom-[18%] right-[6%] h-1.5 w-1.5 rounded-full bg-[#389b79]/60" />
                    </motion.div>

                    {/* Inner Counter-Rotating Dashed Orbit + Glowing Dot */}
                    <motion.div
                      aria-hidden="true"
                      animate={{ rotate: -360 }}
                      transition={{
                        duration: 12,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                      className="absolute inset-[14px] rounded-full border border-dashed border-black/[0.11]"
                    >
                      <span className="absolute left-[10%] top-[18%] h-2 w-2 rounded-full bg-[#e65c36]/75 shadow-sm" />
                    </motion.div>

                    {/* Playfully Floating & Breathing Score Orb */}
                    <motion.div
                      animate={{
                        y: [0, -7, 0],
                        scale: [1, 1.035, 1],
                      }}
                      transition={{
                        duration: 3.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      whileHover={{
                        scale: 1.08,
                        rotate: [0, -4, 4, 0],
                        transition: { duration: 0.4 },
                      }}
                      whileTap={{ scale: 0.94 }}
                      className={`relative grid h-[126px] w-[126px] cursor-pointer place-items-center overflow-hidden rounded-full text-center text-white shadow-[inset_0_3px_12px_rgba(255,255,255,0.4),0_16px_32px_rgba(15,35,60,0.24)] ${currentSlideMeta.orbBg}`}
                    >
                      {/* Soft pulsing highlight sheen */}
                      <motion.span
                        aria-hidden="true"
                        animate={{ opacity: [0.18, 0.38, 0.18], scale: [0.92, 1.08, 0.92] }}
                        transition={{
                          duration: 2.6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="pointer-events-none absolute -top-5 -left-5 h-20 w-20 rounded-full bg-white blur-md"
                      />

                      <motion.div
                        key={`${activeRiskLib.kodeRisiko}-${activeSlide}-${
                          activeSlide === 1
                            ? inherentScore
                            : activeSlide === 2
                              ? activeControlsDoneCount
                              : activeSlide === 3
                                ? residualScore
                                : targetScore
                        }`}
                        initial={{ scale: 0.72, y: 6, opacity: 0.6 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        transition={{
                          type: 'spring',
                          stiffness: 340,
                          damping: 16,
                        }}
                        className="relative z-10"
                      >
                        <div className="font-mono-num text-[36px] font-extrabold leading-none">
                          {activeSlide === 1
                            ? (inherentScore ?? '—')
                            : activeSlide === 2
                              ? activeControlsDoneCount
                              : activeSlide === 3
                                ? (residualScore ?? '—')
                                : (targetScore ?? '—')}
                        </div>
                        <div className="mt-1.5 text-[10.5px] font-medium text-white/90">
                          {activeSlide === 1
                            ? 'skor inheren'
                            : activeSlide === 2
                              ? 'kontrol dinilai'
                              : activeSlide === 3
                                ? 'skor residual'
                                : 'skor target'}
                        </div>
                      </motion.div>
                    </motion.div>

                    {/* Gentle Counter-Floating Status Chip */}
                    <motion.div
                      animate={{ y: [0, 4, 0] }}
                      transition={{
                        duration: 3.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="absolute -bottom-1 -right-2 rounded-xl border border-black/[0.06] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#1e3547] shadow-md whitespace-nowrap"
                    >
                      {activeSlide === 1 &&
                        (inherentScore !== null
                          ? `${getCategoryDisplayLabel(inherentCategory)}`
                          : 'Menunggu penilaian')}
                      {activeSlide === 2 &&
                        `${activeControlsDoneCount} / ${activeDraft.controls.length} dilengkapi`}
                      {activeSlide === 3 &&
                        (residualScore !== null
                          ? `${getCategoryDisplayLabel(residualCategory)}`
                          : 'Menunggu penilaian')}
                      {activeSlide === 4 &&
                        (targetScore !== null
                          ? `${getCategoryDisplayLabel(targetCategory)}`
                          : activeDraft.treatment.hasTreatment
                            ? 'Lengkapi target'
                            : activeDraft.treatment.treatmentReason.trim()
                              ? 'Tanpa treatment'
                              : 'Menunggu penilaian')}
                    </motion.div>
                  </div>

                  {/* Footnote */}
                  <div className="flex items-start gap-2 border-t border-black/10 pt-3.5 text-[11.5px] leading-relaxed text-[#445c6a]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#526c7c]" />
                    <span>{currentSlideMeta.footnote}</span>
                  </div>
                </div>

                {/* RIGHT INTERACTIVE FORM PANEL */}
                <div className="flex min-h-[510px] flex-col justify-between bg-white p-6 sm:p-7">
                  <div>
                    {/* Top Metadata & Completion Status */}
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-num text-[11.5px] font-bold tracking-wider text-[#64748b] uppercase">
                        {activeSlide === 1 &&
                          `${activeRiskLib.kodeRisiko} · ${activeRiskLib.prosesBisnis}`}
                        {activeSlide === 2 &&
                          `${activeRiskLib.kodeRisiko} · EVALUASI KONTROL`}
                        {activeSlide === 3 &&
                          `${activeRiskLib.kodeRisiko} · ${activeRiskLib.prosesBisnis}`}
                        {activeSlide === 4 &&
                          `${activeRiskLib.kodeRisiko} · RENCANA TREATMENT`}
                      </span>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          isCurrentSlideComplete
                            ? 'border-[#b7e2cb] bg-[#e8f8ef] text-[#137a45]'
                            : 'border-[#dce5f0] bg-[#f4f7fb] text-[#52657a]'
                        }`}
                      >
                        {isCurrentSlideComplete ? 'Lengkap' : 'Belum lengkap'}
                      </span>
                    </div>

                    {/* SLIDE 01: RISIKO INHEREN (BAGIAN A) */}
                    {activeSlide === 1 && (
                      <div className="space-y-5">
                        <div>
                          <div className="text-[11px] font-bold text-[#1762b5]">
                            Bagian A — Penilaian Risiko Inherent (Sebelum Kontrol)
                          </div>
                          <h3 className="mt-1 mb-0 text-[17.5px] font-bold leading-snug text-[#0f294a]">
                            {activeRiskLib.peristiwaRisiko}
                          </h3>
                          <p className="mt-1.5 mb-0 text-[13px] leading-relaxed text-[#475569]">
                            {activeRiskLib.deskripsi}
                          </p>

                          <button
                            type="button"
                            onClick={() => setShowInherentContext((v) => !v)}
                            className="mt-2 cursor-pointer text-[11.5px] font-semibold text-[#1762b5] hover:underline"
                          >
                            {showInherentContext
                              ? 'Sembunyikan penyebab & dampak'
                              : 'Lihat penyebab utama & dampak potensial'}
                          </button>

                          {showInherentContext && (
                            <div className="mt-2 grid grid-cols-1 gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 text-[12px] sm:grid-cols-2">
                              <div>
                                <div className="font-bold text-[#475569]">
                                  Penyebab Utama
                                </div>
                                <div className="mt-0.5 text-[#1e293b]">
                                  {activeRiskLib.penyebabUtama}
                                </div>
                              </div>
                              <div>
                                <div className="font-bold text-[#475569]">
                                  Dampak Potensial
                                </div>
                                <div className="mt-0.5 text-[#1e293b]">
                                  {activeRiskLib.dampakPotensial}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Probabilitas 1-5 Button Grid */}
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[12.5px]">
                            <span className="font-bold text-[#0f294a]">
                              Probabilitas{' '}
                              <span className="font-normal text-[#64748b]">
                                (1–5)
                              </span>
                            </span>
                            <span className="text-[12px] font-medium text-[#475569]">
                              {activeDraft.inherentProb !== ''
                                ? PROB_SHORT_LABELS[
                                    Number(activeDraft.inherentProb)
                                  ]
                                : 'Belum dinilai'}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {PROBABILITY_OPTIONS.map((opt) => {
                              const selected =
                                activeDraft.inherentProb === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateInherent({
                                      inherentProb: opt.value,
                                    })
                                  }
                                  className={`font-mono-num h-[44px] cursor-pointer rounded-xl border text-[14px] font-bold transition-all ${
                                    selected
                                      ? 'border-[#1762b5] bg-[#edf5fe] text-[#0B2E59] ring-1 ring-[#1762b5]'
                                      : 'border-[#dce5f0] bg-white text-[#334155] hover:border-[#94a3b8] hover:bg-[#f8fafc]'
                                  }`}
                                >
                                  {opt.value}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748b]">
                            <span>Sangat jarang</span>
                            <span>Sangat sering</span>
                          </div>
                        </div>

                        {/* Dampak 1-5 Button Grid */}
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[12.5px]">
                            <span className="font-bold text-[#0f294a]">
                              Dampak{' '}
                              <span className="font-normal text-[#64748b]">
                                (1–5)
                              </span>
                            </span>
                            <span className="text-[12px] font-medium text-[#475569]">
                              {activeDraft.inherentImpact !== ''
                                ? IMPACT_SHORT_LABELS[
                                    Number(activeDraft.inherentImpact)
                                  ]
                                : 'Belum dinilai'}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {IMPACT_OPTIONS.map((opt) => {
                              const selected =
                                activeDraft.inherentImpact === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateInherent({
                                      inherentImpact: opt.value,
                                    })
                                  }
                                  className={`font-mono-num h-[44px] cursor-pointer rounded-xl border text-[14px] font-bold transition-all ${
                                    selected
                                      ? 'border-[#1762b5] bg-[#edf5fe] text-[#0B2E59] ring-1 ring-[#1762b5]'
                                      : 'border-[#dce5f0] bg-white text-[#334155] hover:border-[#94a3b8] hover:bg-[#f8fafc]'
                                  }`}
                                >
                                  {opt.value}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748b]">
                            <span>Sangat kecil</span>
                            <span>Sangat besar</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 02: EFEKTIVITAS KONTROL (BAGIAN B) */}
                    {activeSlide === 2 && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                          <div className="flex items-center gap-1.5 font-semibold text-[#334155]">
                            <Lock className="h-3.5 w-3.5 text-[#64748b]" />
                            <span>
                              Bagian B — Penilaian Kontrol Wajib ({activeRiskLib.kodeRisiko})
                            </span>
                          </div>
                          <span className="font-mono-num text-[11.5px] text-[#64748b]">
                            Otomatis · {activeDraft.controls.length} Kontrol
                          </span>
                        </div>

                        <p className="m-0 text-[12px] text-[#64748b]">
                          {activeMappingInfo?.slotTitle}
                        </p>

                        {showControlRationale && activeMappingInfo && (
                          <div className="rounded-lg border border-[#d6e4f4] bg-[#f4f8fe] px-3 py-2 text-[12px] text-[#1e3a5f]">
                            <b>Keterkaitan Kontrol:</b>{' '}
                            {activeMappingInfo.rationale}
                          </div>
                        )}

                        <div className="max-h-[345px] space-y-3 overflow-y-auto pr-1 thin-scrollbar">
                          {/* Mandatory Controls */}
                          {activeDraft.controls.map((ctrl, idx) => (
                            <div
                              key={ctrl.controlCode ?? idx}
                              className="space-y-2.5 rounded-xl border border-[#dce5f0] bg-white p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="font-mono-num shrink-0 rounded bg-[#e1f4ec] px-1.5 py-0.5 text-[11px] font-bold text-[#137a45]">
                                    {ctrl.controlCode}
                                  </span>
                                  <span className="text-[13px] font-bold text-[#0f294a]">
                                    {ctrl.controlName}
                                  </span>
                                </div>
                                <span className="font-mono-num shrink-0 text-[11px] font-semibold text-[#64748b]">
                                  {typeof ctrl.weight === 'number' &&
                                  ctrl.weight > 0
                                    ? `PPG ${ctrl.weight}%`
                                    : 'Pendalaman'}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <div className="flex flex-col gap-1">
                                  <label className="text-[11.5px] font-medium text-[#475569]">
                                    Status efektivitas
                                  </label>
                                  <select
                                    value={ctrl.klaimEfektivitas}
                                    onChange={(e) =>
                                      updateControl(idx, {
                                        klaimEfektivitas: e.target
                                          .value as ControlEffectivenessClaim,
                                      })
                                    }
                                    className="h-[38px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                  >
                                    {CLAIM_OPTIONS.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="flex flex-col gap-1">
                                  <label className="text-[11.5px] font-medium text-[#475569]">
                                    Periode pelaksanaan
                                  </label>
                                  <select
                                    value={ctrl.periode}
                                    onChange={(e) =>
                                      updateControl(idx, {
                                        periode: e.target.value as QuarterPeriod,
                                      })
                                    }
                                    className="h-[38px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                  >
                                    {PERIOD_OPTIONS.map((p) => (
                                      <option key={p} value={p}>
                                        {p} {ctrl.tahun}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-medium text-[#475569]">
                                  Bukti dukung{' '}
                                  <span className="text-[#dc3545]">*</span>
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={ctrl.buktiKlaim}
                                    onChange={(e) =>
                                      updateControl(idx, {
                                        buktiKlaim: e.target.value,
                                      })
                                    }
                                    placeholder="Tautan Drive, nomor SK, atau nama dokumen"
                                    className="h-[38px] w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                  />
                                  {(() => {
                                    const safeUrl = normalizeExternalUrl(
                                      ctrl.buktiKlaim
                                    );
                                    if (!safeUrl) return null;
                                    return (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Buka tautan bukti"
                                        className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-lg border border-[#cbd5e1] bg-[#f8fafc] text-[#1762b5] hover:bg-[#e8f2fc]"
                                      >
                                        <ExternalLink className="h-4 w-4" />
                                      </a>
                                    );
                                  })()}
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-medium text-[#475569]">
                                  Catatan pelaksanaan · opsional
                                </label>
                                <input
                                  type="text"
                                  value={ctrl.catatanKlaim}
                                  onChange={(e) =>
                                    updateControl(idx, {
                                      catatanKlaim: e.target.value,
                                    })
                                  }
                                  placeholder="Realisasi kegiatan, tanggal, atau keterangan bukti"
                                  className="h-[38px] w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                />
                              </div>
                            </div>
                          ))}

                          {/* Kontrol Non-Mandatory Opsional (Diisi Sendiri oleh Satker) */}
                          <div className="space-y-2.5 rounded-xl border border-[#dce5f0] bg-[#fafcff] p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 shrink-0 text-[#1762b5]" />
                                <span className="text-[12.5px] font-bold text-[#0f294a]">
                                  Kontrol Non-Mandatory Opsional — Diisi Sendiri
                                  oleh Satker ({activeRiskLib.kodeRisiko})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={addNonMandatory}
                                className="inline-flex h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#1762b5] bg-[#f0f6fe] px-2.5 text-[11.5px] font-bold text-[#1762b5] transition-colors hover:bg-[#e1eefc] whitespace-nowrap"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Tambah Kontrol</span>
                              </button>
                            </div>

                            {activeDraft.nonMandatoryControls.length === 0 ? (
                              <div className="rounded-lg border border-dashed border-[#cbd5e1] bg-white px-3 py-2.5 text-[12px] text-[#64748b]">
                                Belum ada Kontrol Non-Mandatory yang diisi oleh
                                Satker untuk{' '}
                                <b className="text-[#0f294a]">
                                  {activeRiskLib.kodeRisiko}
                                </b>
                                .
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {activeDraft.nonMandatoryControls.map(
                                  (nm, idx) => (
                                    <div
                                      key={nm.id ?? idx}
                                      className="space-y-2.5 rounded-lg border border-[#dce5f0] bg-white p-3"
                                    >
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono-num shrink-0 text-[11.5px] font-bold text-[#1762b5]">
                                          Non-Mand #{idx + 1}
                                        </span>
                                        <input
                                          type="text"
                                          value={nm.nama}
                                          onChange={(e) =>
                                            updateNonMandatory(idx, {
                                              nama: e.target.value,
                                            })
                                          }
                                          placeholder="Tulis nama kontrol tambahan Satker..."
                                          className="h-[34px] min-w-[180px] flex-1 rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] font-semibold text-[#0f294a]"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => removeNonMandatory(idx)}
                                          aria-label={`Hapus kontrol non-mandatory ${idx + 1}`}
                                          className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2 text-[11.5px] font-semibold text-[#64748b] hover:border-[#f5c2c7] hover:bg-[#fde8e8] hover:text-[#b4232c]"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                          <span>Hapus</span>
                                        </button>
                                      </div>

                                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <select
                                          value={
                                            nm.klaimEfektivitas ??
                                            'Belum Dinilai'
                                          }
                                          onChange={(e) =>
                                            updateNonMandatory(idx, {
                                              klaimEfektivitas: e.target
                                                .value as ControlEffectivenessClaim,
                                            })
                                          }
                                          aria-label="Status efektivitas non-mandatory"
                                          className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#1e293b]"
                                        >
                                          {CLAIM_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {opt}
                                            </option>
                                          ))}
                                        </select>
                                        <select
                                          value={nm.periode ?? 'Triwulan I'}
                                          onChange={(e) =>
                                            updateNonMandatory(idx, {
                                              periode: e.target
                                                .value as QuarterPeriod,
                                            })
                                          }
                                          aria-label="Periode pelaksanaan non-mandatory"
                                          className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] text-[#1e293b]"
                                        >
                                          {PERIOD_OPTIONS.map((p) => (
                                            <option key={p} value={p}>
                                              {p} {nm.tahun ?? year}
                                            </option>
                                          ))}
                                        </select>
                                        <div className="flex items-center gap-1.5">
                                          <input
                                            type="text"
                                            value={nm.tautanBukti}
                                            onChange={(e) =>
                                              updateNonMandatory(idx, {
                                                tautanBukti: e.target.value,
                                              })
                                            }
                                            placeholder="Bukti dukung (Drive / No. SK)..."
                                            className="h-[36px] w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] text-[#1e293b]"
                                          />
                                          {(() => {
                                            const safeUrl =
                                              normalizeExternalUrl(
                                                nm.tautanBukti
                                              );
                                            if (!safeUrl) return null;
                                            return (
                                              <a
                                                href={safeUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                aria-label="Buka tautan bukti"
                                                className="grid h-[36px] w-[36px] shrink-0 place-items-center rounded-lg border border-[#cbd5e1] bg-[#f8fafc] text-[#1762b5] hover:bg-[#e8f2fc]"
                                              >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                              </a>
                                            );
                                          })()}
                                        </div>
                                        <input
                                          type="text"
                                          value={nm.catatan ?? ''}
                                          onChange={(e) =>
                                            updateNonMandatory(idx, {
                                              catatan: e.target.value,
                                            })
                                          }
                                          placeholder="Catatan pelaksanaan..."
                                          className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] text-[#1e293b]"
                                        />
                                      </div>
                                    </div>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* SLIDE 03: RISIKO RESIDUAL (BAGIAN C) */}
                    {activeSlide === 3 && (
                      <div className="space-y-4">
                        <div>
                          <div className="text-[11px] font-bold text-[#1762b5]">
                            Bagian C — Penilaian Risiko Residual (Setelah Kontrol Berjalan)
                          </div>
                          <h3 className="mt-1 mb-0 text-[17.5px] font-bold leading-snug text-[#0f294a]">
                            {activeRiskLib.peristiwaRisiko}
                          </h3>
                          <p className="mt-1.5 mb-0 text-[13px] leading-relaxed text-[#475569]">
                            {activeRiskLib.deskripsi}
                          </p>
                        </div>

                        {/* Probabilitas Residual 1-5 */}
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[12.5px]">
                            <span className="font-bold text-[#0f294a]">
                              Probabilitas{' '}
                              <span className="font-normal text-[#64748b]">
                                (1–5)
                              </span>
                            </span>
                            <span className="text-[12px] font-medium text-[#475569]">
                              {activeDraft.residualProb !== ''
                                ? PROB_SHORT_LABELS[
                                    Number(activeDraft.residualProb)
                                  ]
                                : 'Belum dinilai'}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {PROBABILITY_OPTIONS.map((opt) => {
                              const selected =
                                activeDraft.residualProb === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    updateActiveDraft((d) => ({
                                      ...d,
                                      residualProb: opt.value,
                                      residualAutoSynced: false,
                                    }))
                                  }
                                  className={`font-mono-num h-[44px] cursor-pointer rounded-xl border text-[14px] font-bold transition-all ${
                                    selected
                                      ? 'border-[#3c8b6a] bg-[#eaf7f1] text-[#145339] ring-1 ring-[#3c8b6a]'
                                      : 'border-[#dce5f0] bg-white text-[#334155] hover:border-[#94a3b8] hover:bg-[#f8fafc]'
                                  }`}
                                >
                                  {opt.value}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748b]">
                            <span>Sangat jarang</span>
                            <span>Sangat sering</span>
                          </div>
                        </div>

                        {/* Dampak Residual 1-5 */}
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[12.5px]">
                            <span className="font-bold text-[#0f294a]">
                              Dampak{' '}
                              <span className="font-normal text-[#64748b]">
                                (1–5)
                              </span>
                            </span>
                            <span className="text-[12px] font-medium text-[#475569]">
                              {activeDraft.residualImpact !== ''
                                ? IMPACT_SHORT_LABELS[
                                    Number(activeDraft.residualImpact)
                                  ]
                                : 'Belum dinilai'}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {IMPACT_OPTIONS.map((opt) => {
                              const selected =
                                activeDraft.residualImpact === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    updateActiveDraft((d) => ({
                                      ...d,
                                      residualImpact: opt.value,
                                      residualAutoSynced: false,
                                    }))
                                  }
                                  className={`font-mono-num h-[44px] cursor-pointer rounded-xl border text-[14px] font-bold transition-all ${
                                    selected
                                      ? 'border-[#3c8b6a] bg-[#eaf7f1] text-[#145339] ring-1 ring-[#3c8b6a]'
                                      : 'border-[#dce5f0] bg-white text-[#334155] hover:border-[#94a3b8] hover:bg-[#f8fafc]'
                                  }`}
                                >
                                  {opt.value}
                                </button>
                              );
                            })}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748b]">
                            <span>Sangat kecil</span>
                            <span>Sangat besar</span>
                          </div>
                        </div>

                        {/* Ringkasan sinkronisasi kontrol */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-[12px] text-[#475569]">
                          <span>{recommendedResidual.summaryText}</span>
                          {isSlide1Complete && (
                            <button
                              type="button"
                              onClick={handleApplyRecommendedForActive}
                              className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[11.5px] font-bold transition-colors whitespace-nowrap ${
                                isResidualOutOfSync
                                  ? 'border-[#1762b5] bg-[#1762b5] text-white hover:bg-[#0d559f]'
                                  : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f1f5f9]'
                              }`}
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>Terapkan rekomendasi</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* SLIDE 04: TREATMENT */}
                    {activeSlide === 4 && (
                      <div className="space-y-4">
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#ebd9b5] bg-[#fcf6e8] px-4 py-3.5 transition-colors hover:border-[#dfC388]">
                          <input
                            type="checkbox"
                            checked={activeDraft.treatment.hasTreatment}
                            onChange={(e) =>
                              updateTreatment({ hasTreatment: e.target.checked })
                            }
                            className="mt-0.5 h-4 w-4 shrink-0 accent-[#b88230]"
                          />
                          <div>
                            <div className="text-[13.5px] font-bold text-[#0f294a]">
                              Tambahkan rencana treatment
                            </div>
                            <div className="mt-0.5 text-[12px] text-[#5c6d7e]">
                              Perlakuan tambahan untuk mencapai target risiko.
                            </div>
                          </div>
                        </label>

                        {!activeDraft.treatment.hasTreatment ? (
                          <div className="space-y-3">
                            <div className="flex flex-col gap-1.5">
                              <label className="text-[12.5px] font-semibold text-[#1e293b]">
                                Alasan belum menambah treatment{' '}
                                <span className="text-[#dc3545]">*</span>
                              </label>
                              <textarea
                                rows={4}
                                value={activeDraft.treatment.treatmentReason}
                                onChange={(e) =>
                                  updateTreatment({
                                    treatmentReason: e.target.value,
                                  })
                                }
                                placeholder="Jelaskan pertimbangan dan rencana pemantauan risiko"
                                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2.5 text-[13px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                              />
                            </div>

                            <div className="rounded-xl bg-[#f1f5f9] px-4 py-3 text-[12px] leading-relaxed text-[#52657a]">
                              Keputusan penerimaan risiko tetap mengikuti
                              kewenangan dan selera risiko organisasi.
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex flex-col gap-1">
                              <label className="text-[12px] font-semibold text-[#1e293b]">
                                Rencana aksi / perlakuan tambahan{' '}
                                <span className="text-[#dc3545]">*</span>
                              </label>
                              <textarea
                                rows={2}
                                value={activeDraft.treatment.treatmentPlan}
                                onChange={(e) =>
                                  updateTreatment({
                                    treatmentPlan: e.target.value,
                                  })
                                }
                                placeholder="Uraikan langkah mitigasi lanjutan yang akan dilaksanakan Satker..."
                                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-[12.5px] text-[#1e293b]"
                              />
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Penanggung jawab
                                </label>
                                <input
                                  type="text"
                                  value={activeDraft.treatment.treatmentPic}
                                  onChange={(e) =>
                                    updateTreatment({
                                      treatmentPic: e.target.value,
                                    })
                                  }
                                  placeholder="Mis. Ketua Tim UPG / Panitera"
                                  className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b]"
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Target waktu pelaksanaan
                                </label>
                                <input
                                  type="text"
                                  value={activeDraft.treatment.treatmentTimeline}
                                  onChange={(e) =>
                                    updateTreatment({
                                      treatmentTimeline: e.target.value,
                                    })
                                  }
                                  placeholder="Mis. Triwulan III 2026"
                                  className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b]"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <div className="mb-1.5 text-[11.5px] font-semibold text-[#475569]">
                                  Target Probabilitas (1–5){' '}
                                  <span className="text-[#dc3545]">*</span>
                                </div>
                                <div className="grid grid-cols-5 gap-1.5">
                                  {PROBABILITY_OPTIONS.map((opt) => {
                                    const selected =
                                      activeDraft.treatment.targetProb ===
                                      opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() =>
                                          updateTreatment({
                                            targetProb: opt.value,
                                          })
                                        }
                                        className={`font-mono-num h-[36px] cursor-pointer rounded-lg border text-[13px] font-bold transition-colors ${
                                          selected
                                            ? 'border-[#b88230] bg-[#fcf6e8] text-[#7c5316] ring-1 ring-[#b88230]'
                                            : 'border-[#dce5f0] bg-white text-[#334155] hover:bg-[#f8fafc]'
                                        }`}
                                      >
                                        {opt.value}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <div className="mb-1.5 text-[11.5px] font-semibold text-[#475569]">
                                  Target Dampak (1–5){' '}
                                  <span className="text-[#dc3545]">*</span>
                                </div>
                                <div className="grid grid-cols-5 gap-1.5">
                                  {IMPACT_OPTIONS.map((opt) => {
                                    const selected =
                                      activeDraft.treatment.targetImpact ===
                                      opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() =>
                                          updateTreatment({
                                            targetImpact: opt.value,
                                          })
                                        }
                                        className={`font-mono-num h-[36px] cursor-pointer rounded-lg border text-[13px] font-bold transition-colors ${
                                          selected
                                            ? 'border-[#b88230] bg-[#fcf6e8] text-[#7c5316] ring-1 ring-[#b88230]'
                                            : 'border-[#dce5f0] bg-white text-[#334155] hover:bg-[#f8fafc]'
                                        }`}
                                      >
                                        {opt.value}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Bottom Utility Bar */}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#e8eef5] pt-3.5 text-[12.5px]">
                    {activeSlide === 2 ? (
                      <button
                        type="button"
                        onClick={() => setShowControlRationale((v) => !v)}
                        className="cursor-pointer font-medium text-[#475569] underline decoration-[#cbd5e1] underline-offset-4 hover:text-[#0f294a]"
                      >
                        {showControlRationale
                          ? 'Tutup alokasi kontrol'
                          : 'Tentang alokasi kontrol'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setMatrixModalOpen(true)}
                        className="cursor-pointer font-medium text-[#475569] underline decoration-[#cbd5e1] underline-offset-4 hover:text-[#0f294a]"
                      >
                        Lihat matriks 5 × 5
                      </button>
                    )}

                    {activeSlide === 1 && (
                      <div className="font-mono-num text-[14px] font-bold text-[#0f294a]">
                        {activeDraft.inherentProb || '—'} ×{' '}
                        {activeDraft.inherentImpact || '—'} ={' '}
                        {inherentScore ?? '—'}
                      </div>
                    )}
                    {activeSlide === 2 && (
                      <div className="text-[12px] font-medium text-[#64748b]">
                        Bukti mendukung penilaian
                      </div>
                    )}
                    {activeSlide === 3 && (
                      <div className="font-mono-num text-[14px] font-bold text-[#0f294a]">
                        {activeDraft.residualProb || '—'} ×{' '}
                        {activeDraft.residualImpact || '—'} ={' '}
                        {residualScore ?? '—'}
                      </div>
                    )}
                    {activeSlide === 4 && (
                      <div className="font-mono-num text-[14px] font-bold text-[#0f294a]">
                        {activeDraft.treatment.hasTreatment
                          ? `${activeDraft.treatment.targetProb || '—'} × ${
                              activeDraft.treatment.targetImpact || '—'
                            } = ${targetScore ?? '—'}`
                          : 'Tanpa target tambahan'}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Right Peeking Slide Card */}
              <div className="hidden xl:flex w-[64px] shrink-0 items-center justify-center">
                {nextSlideMeta && (
                  <button
                    type="button"
                    onClick={() => setActiveSlide(nextSlideMeta.id)}
                    aria-label={`Lanjut ke ${nextSlideMeta.label}`}
                    className="flex h-[440px] w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#102c58]/60 px-2 text-white/55 transition-all hover:border-white/25 hover:bg-[#13366c]/80 hover:text-white"
                  >
                    <span className="text-[9px] font-bold tracking-[0.16em] uppercase [writing-mode:vertical-rl]">
                      BERIKUTNYA
                    </span>
                    <span className="text-[13px] font-bold [writing-mode:vertical-rl]">
                      {nextSlideMeta.label}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 4. BOTTOM STAGE FOOTER BAR */}
          <footer className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#b8d4d0]">
                <Check className="h-3.5 w-3.5 text-[#7cd3c6]" />
                <span>Draf tersimpan di browser ini</span>
              </span>
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="cursor-pointer text-[#8ba5c9] underline decoration-white/20 underline-offset-4 transition-colors hover:text-white"
              >
                Kembali ke Dashboard
              </button>
            </div>

            {/* 4 Slide Indicator Dots */}
            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Indikator slide"
            >
              {SLIDE_META.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Slide ${s.num} ${s.label}`}
                  onClick={() => setActiveSlide(s.id)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all ${
                    activeSlide === s.id
                      ? 'w-7 bg-[#7cd3c6]'
                      : 'w-1.5 bg-white/30 hover:bg-white/55'
                  }`}
                />
              ))}
            </div>

            {/* Navigation & Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={activeSlide === 1}
                onClick={() =>
                  setActiveSlide((prev) =>
                    prev > 1 ? ((prev - 1) as SlideId) : 1
                  )
                }
                className="cursor-pointer px-3 py-2 text-[13px] font-semibold text-white/80 transition-colors hover:text-white disabled:cursor-not-allowed disabled:text-white/30"
              >
                Sebelumnya
              </button>

              {activeSlide < 4 ? (
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) =>
                      prev < 4 ? ((prev + 1) as SlideId) : 4
                    )
                  }
                  className="inline-flex h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#7cd3c6] px-5 text-[13px] font-bold text-[#081c3a] shadow-[0_6px_18px_rgba(124,211,198,0.28)] transition-colors hover:bg-[#66c4b6] whitespace-nowrap"
                >
                  <span>{currentSlideMeta.ctaLabel}</span>
                </button>
              ) : activeSlotIndex < mandatory15Risks.length - 1 ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReviewOpen(true)}
                    className="inline-flex h-[42px] shrink-0 cursor-pointer items-center rounded-xl border border-white/20 bg-white/[0.05] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/[0.12] whitespace-nowrap"
                  >
                    Tinjau penilaian
                  </button>
                  <button
                    type="button"
                    onClick={() => goToRiskIndex(activeSlotIndex + 1)}
                    className={`inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-5 text-[13px] font-bold transition-colors whitespace-nowrap ${
                      activeSlotIndex + 1 <= highestUnlockedRiskIndex
                        ? 'cursor-pointer bg-[#7cd3c6] text-[#081c3a] shadow-[0_6px_18px_rgba(124,211,198,0.28)] hover:bg-[#66c4b6]'
                        : 'cursor-not-allowed border border-white/15 bg-white/10 text-white/60 hover:bg-white/15'
                    }`}
                  >
                    {activeSlotIndex + 1 > highestUnlockedRiskIndex && (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    <span>
                      Lanjut ke {mandatory15Risks[activeSlotIndex + 1]?.kodeRisiko}
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setReviewOpen(true)}
                  className="inline-flex h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#7cd3c6] px-5 text-[13px] font-bold text-[#081c3a] shadow-[0_6px_18px_rgba(124,211,198,0.28)] transition-colors hover:bg-[#66c4b6] whitespace-nowrap"
                >
                  <span>{currentSlideMeta.ctaLabel}</span>
                </button>
              )}
            </div>
          </footer>
        </div>
      </div>

      {/* TINJAU PENILAIAN (15 RISIKO) MODAL */}
      <Modal
        open={reviewOpen}
        title={`Tinjau & Simpan Penilaian 15 Risiko — ${activeSatker.namaSatker}`}
        onClose={() => setReviewOpen(false)}
        onSave={handleSave}
        saveLabel={`Simpan Penilaian (${mandatory15Risks.length} Risiko)`}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-3 text-[12.5px]">
            <div>
              <b className="text-[#0f294a]">
                {activeParentUpg2
                  ? `${activeSatker.upgLevel} · Induk ${activeParentUpg2.namaSatker}`
                  : activeSatker.upgLevel}
              </b>
              <div className="mt-0.5 text-[#64748b]">
                Klik baris risiko mana saja untuk melengkapi atau mengubah isian.
              </div>
            </div>
            <div className="font-mono-num text-[12px] font-bold text-[#1762b5]">
              {progressStats.fullyCompleteRisks}/{progressStats.totalCount} Lengkap
            </div>
          </div>

          <div className="max-h-[420px] overflow-auto rounded-xl border border-[#dce5f0] thin-scrollbar">
            <table className="w-full border-collapse text-left text-[12px]">
              <thead className="sticky top-0 z-10 bg-[#f1f5f9] text-[#475569]">
                <tr>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Kode
                  </th>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Peristiwa Risiko
                  </th>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Inheren
                  </th>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Kontrol
                  </th>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Residual
                  </th>
                  <th className="border-b border-[#dce5f0] px-3 py-2 font-bold">
                    Treatment
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f7]">
                {mandatory15Risks.map((r, idx) => {
                  const d =
                    riskDrafts[r.kodeRisiko] ??
                    createEmptyRiskDraft(
                      r.kodeRisiko,
                      idx,
                      activeSatker.upgLevel,
                      year
                    );
                  const inh =
                    d.inherentProb !== '' && d.inherentImpact !== ''
                      ? Number(d.inherentProb) * Number(d.inherentImpact)
                      : null;
                  const res =
                    d.residualProb !== '' && d.residualImpact !== ''
                      ? Number(d.residualProb) * Number(d.residualImpact)
                      : null;
                  const ctrlDone = d.controls.filter(
                    (c) =>
                      c.klaimEfektivitas !== 'Belum Dinilai' &&
                      c.buktiKlaim.trim().length > 0
                  ).length;
                  const treatOk = isTreatmentComplete(d.treatment);
                  const inhCat = getMatrixRiskCategory(
                    riskMatrix,
                    d.inherentProb,
                    d.inherentImpact
                  );
                  const resCat = getMatrixRiskCategory(
                    riskMatrix,
                    d.residualProb,
                    d.residualImpact
                  );

                  const isRowLocked = idx > highestUnlockedRiskIndex;

                  return (
                    <tr
                      key={r.kodeRisiko}
                      onClick={() => {
                        if (isRowLocked) {
                          goToRiskIndex(idx);
                          setReviewOpen(false);
                          return;
                        }
                        setActiveRiskCode(r.kodeRisiko);
                        setReviewOpen(false);
                      }}
                      className={`transition-colors ${
                        isRowLocked
                          ? 'cursor-not-allowed bg-[#f8fafc] opacity-60'
                          : 'cursor-pointer hover:bg-[#f0f6fe]'
                      }`}
                    >
                      <td className="font-mono-num px-3 py-2.5 font-bold text-[#1762b5] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          {isRowLocked && (
                            <Lock className="h-3 w-3 text-[#64748b]" />
                          )}
                          <span>{r.kodeRisiko}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#0f294a]">
                        <div className="line-clamp-2">{r.peristiwaRisiko}</div>
                      </td>
                      <td className="font-mono-num px-3 py-2.5 whitespace-nowrap">
                        {inh !== null ? (
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                              inhCat
                            )}`}
                          >
                            {inh}
                          </span>
                        ) : (
                          <span className="text-[#94a3b8]">Belum</span>
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-2.5 font-bold whitespace-nowrap">
                        <span
                          className={
                            ctrlDone === d.controls.length
                              ? 'text-[#137a45]'
                              : 'text-[#9a6500]'
                          }
                        >
                          {ctrlDone}/{d.controls.length}
                        </span>
                      </td>
                      <td className="font-mono-num px-3 py-2.5 whitespace-nowrap">
                        {res !== null ? (
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                              resCat
                            )}`}
                          >
                            {res}
                          </span>
                        ) : (
                          <span className="text-[#94a3b8]">Belum</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap font-semibold">
                        {isRowLocked ? (
                          <span className="text-[#94a3b8]">Terkunci</span>
                        ) : treatOk ? (
                          <span className="text-[#137a45]">
                            {d.treatment.hasTreatment
                              ? 'Ada rencana'
                              : 'Alasan terisi'}
                          </span>
                        ) : (
                          <span className="text-[#94a3b8]">Belum</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Modal>

      <RiskLibraryModal
        open={libraryOpen}
        riskLibrary={riskLibrary}
        initialRiskCode={activeRiskLib?.sourceKodeRisiko}
        onClose={() => setLibraryOpen(false)}
      />

      <RiskMatrixConfigModal
        open={matrixModalOpen}
        config={riskMatrix}
        canEdit={userRole === 'Evaluator (UPG Pusat)'}
        onClose={() => setMatrixModalOpen(false)}
        onSave={onSaveRiskMatrix}
      />
    </div>
  );
}
