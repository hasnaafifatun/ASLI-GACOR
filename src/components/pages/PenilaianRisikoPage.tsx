import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid3x3,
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
  UnifiedRiskItem,
  UpgLevel,
  UserRole,
} from '../../types/upg';
import { normalizeExternalUrl } from '../../utils/golKpkExcelExport';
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

type SlideId = 1 | 2 | 3;

const SLIDE_TABS: { id: SlideId; label: string; shortDesc: string }[] = [
  {
    id: 1,
    label: 'Risiko Inherent',
    shortDesc: '15 Risiko Wajib & Skor Awal',
  },
  {
    id: 2,
    label: 'Penilaian Kontrol',
    shortDesc: 'Mandatory Control Terpetakan',
  },
  {
    id: 3,
    label: 'Risiko Residual',
    shortDesc: 'Skor Akhir Setelah Kontrol',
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

interface RiskDraft {
  controls: ControlAssessmentEntry[];
  nonMandatoryControls: NonMandatorySelectionEntry[];
  inherentProb: number | '';
  inherentImpact: number | '';
  residualProb: number | '';
  residualImpact: number | '';
  residualAutoSynced: boolean;
}

interface ValidationErrorItem {
  slide: SlideId;
  riskCode: string;
  message: string;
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
  _riskItem: UnifiedRiskItem | null,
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
        'Lengkapi Probabilitas & Dampak Inherent di Slide 1 terlebih dahulu untuk menghitung rekomendasi residual.',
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
        'Kontrol pada Slide 2 masih Belum Dinilai — nilai residual sementara disamakan dengan risiko inherent.',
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
      summaryText: `Kontrol efektif (${Math.round(effRatio * 100)}%) — disarankan penurunan Probabilitas ke Level ${nextProb} dan Dampak ke Level ${nextImpact}.`,
    };
  }

  if (effRatio >= 0.45) {
    const nextProb = Math.max(1, inhP - 1);
    return {
      prob: nextProb,
      impact: inhI,
      effRatio,
      evaluatedCount,
      summaryText: `Kontrol sebagian efektif (${Math.round(effRatio * 100)}%) — disarankan penurunan Probabilitas ke Level ${nextProb} (Dampak tetap Level ${inhI}).`,
    };
  }

  if (effRatio > 0) {
    const nextProb = inhP >= 4 ? inhP - 1 : inhP;
    return {
      prob: nextProb,
      impact: inhI,
      effRatio,
      evaluatedCount,
      summaryText: `Efektivitas kontrol rendah (${Math.round(effRatio * 100)}%) — penurunan risiko minimal (Probabilitas Level ${nextProb}, Dampak Level ${inhI}).`,
    };
  }

  return {
    prob: inhP,
    impact: inhI,
    effRatio: 0,
    evaluatedCount,
    summaryText:
      'Kontrol dinilai Tidak Efektif — nilai risiko residual tetap sama dengan risiko inherent.',
  };
}

function getClaimBadgeClass(claim: ControlEffectivenessClaim): string {
  switch (claim) {
    case 'Efektif':
      return 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]';
    case 'Sebagian Efektif':
      return 'border-[#f0d79d] bg-[#fff2d8] text-[#9a6500]';
    case 'Tidak Efektif':
      return 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]';
    default:
      return 'border-[#cbd5e1] bg-[#f1f5f9] text-[#475569]';
  }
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

  // Otomatis memilih 15 risiko paling direkomendasikan dari Perpustakaan Risiko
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
    const existingForSat = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const map: Record<string, RiskDraft> = {};
    risks.forEach((riskItem, idx) => {
      const code = riskItem.kodeRisiko;
      const existing = existingForSat.find(
        (a) =>
          a.kodeRisiko === code ||
          a.kodeRisiko === riskItem.sourceKodeRisiko ||
          a.slotNumber === idx + 1
      );
      if (existing) {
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
        };
      } else {
        map[code] = createEmptyRiskDraft(
          code,
          idx,
          satker.upgLevel,
          riskItem,
          year
        );
      }
    });
    return map;
  };

  const [riskDrafts, setRiskDrafts] = useState<Record<string, RiskDraft>>(() =>
    buildDraftsForSatker(activeSatker, mandatory15Risks)
  );

  const [errors, setErrors] = useState<ValidationErrorItem[]>([]);
  const [saveBanner, setSaveBanner] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [matrixModalOpen, setMatrixModalOpen] = useState(false);

  // Sync saat satker atau initialRiskCode berubah
  useEffect(() => {
    setRiskDrafts(buildDraftsForSatker(activeSatker, mandatory15Risks));
    setActiveRiskCode(
      initialRiskCode && mandatory15Codes.includes(initialRiskCode)
        ? initialRiskCode
        : (mandatory15Codes[0] ?? '')
    );
    setErrors([]);
    setSaveBanner(null);
  }, [activeSatker.uniqueId, initialRiskCode]);

  // Keep mandatory & non-mandatory controls synced when riskLibrary or UPG level changes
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
            riskItem,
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
      activeRiskLib,
      year
    );

  const updateDraftForCode = (
    kodeRisiko: string,
    updater: (prev: RiskDraft) => RiskDraft
  ) => {
    const slotIdx = Math.max(0, mandatory15Codes.indexOf(kodeRisiko));
    const libItem =
      mandatory15Risks.find((r) => r.kodeRisiko === kodeRisiko) ?? null;
    setRiskDrafts((prev) => {
      const current =
        prev[kodeRisiko] ??
        createEmptyRiskDraft(
          kodeRisiko,
          slotIdx,
          activeSatker.upgLevel,
          libItem,
          year
        );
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
    setSaveBanner(null);
  };

  const handleApplyRecommendedForAll15 = () => {
    setRiskDrafts((prev) => {
      const next: Record<string, RiskDraft> = { ...prev };
      mandatory15Risks.forEach((riskItem, idx) => {
        const code = riskItem.kodeRisiko;
        const d =
          prev[code] ??
          createEmptyRiskDraft(
            code,
            idx,
            activeSatker.upgLevel,
            riskItem,
            year
          );
        const rec = computeRecommendedResidual(
          d.inherentProb,
          d.inherentImpact,
          d.controls
        );
        if (rec.prob !== '' && rec.impact !== '') {
          next[code] = {
            ...d,
            residualProb: rec.prob,
            residualImpact: rec.impact,
            residualAutoSynced: true,
          };
        }
      });
      return next;
    });
    setSaveBanner({
      type: 'success',
      text: 'Seluruh nilai Risiko Residual pada Slide 3 telah disesuaikan otomatis berdasarkan hasil penilaian kontrol di Slide 2.',
    });
  };

  // Progress calculations across all 15 risks
  const progressStats = useMemo(() => {
    let inherentDone = 0;
    let totalControls = 0;
    let controlsFilled = 0;
    let risksWithAllControlsFilled = 0;
    let residualDone = 0;

    let resRendah = 0;
    let resModerat = 0;
    let resTinggi = 0;
    let resEkstrem = 0;

    mandatory15Risks.forEach((riskItem, idx) => {
      const d =
        riskDrafts[riskItem.kodeRisiko] ??
        createEmptyRiskDraft(
          riskItem.kodeRisiko,
          idx,
          activeSatker.upgLevel,
          riskItem,
          year
        );

      if (d.inherentProb !== '' && d.inherentImpact !== '') {
        inherentDone += 1;
      }

      totalControls += d.controls.length;
      let thisRiskCtrlDone = 0;
      d.controls.forEach((c) => {
        if (
          c.klaimEfektivitas !== 'Belum Dinilai' &&
          c.buktiKlaim.trim().length > 0
        ) {
          controlsFilled += 1;
          thisRiskCtrlDone += 1;
        }
      });
      if (d.controls.length > 0 && thisRiskCtrlDone === d.controls.length) {
        risksWithAllControlsFilled += 1;
      }

      if (d.residualProb !== '' && d.residualImpact !== '') {
        residualDone += 1;
        const resCat = getMatrixRiskCategory(
          riskMatrix,
          d.residualProb,
          d.residualImpact
        );
        if (resCat === 'Rendah' || resCat === 'Sangat Rendah') resRendah += 1;
        else if (resCat === 'Moderat') resModerat += 1;
        else if (resCat === 'Tinggi') resTinggi += 1;
        else if (resCat === 'Ekstrim/Sangat Tinggi') resEkstrem += 1;
      }
    });

    const totalCount = mandatory15Risks.length || 15;
    const inherentPct = Math.round((inherentDone / totalCount) * 100);
    const controlsPct =
      totalControls > 0
        ? Math.round((controlsFilled / totalControls) * 100)
        : 0;
    const residualPct = Math.round((residualDone / totalCount) * 100);

    return {
      totalCount,
      inherentDone,
      inherentPct,
      totalControls,
      controlsFilled,
      risksWithAllControlsFilled,
      controlsPct,
      residualDone,
      residualPct,
      resRendah,
      resModerat,
      resTinggi,
      resEkstrem,
    };
  }, [mandatory15Risks, riskDrafts, activeSatker.upgLevel, year, riskMatrix]);

  const currentSlideLabelDesc =
    activeSlide === 1
      ? `${progressStats.inherentDone} dari ${progressStats.totalCount} risiko dinilai inherent`
      : activeSlide === 2
        ? `${progressStats.controlsFilled} dari ${progressStats.totalControls} kontrol wajib lengkap`
        : `${progressStats.residualDone} dari ${progressStats.totalCount} risiko dinilai residual`;

  const validateAndBuildRecords = (): RiskAssessmentRecord[] | null => {
    const validationErrors: ValidationErrorItem[] = [];
    const builtRecords: RiskAssessmentRecord[] = [];
    const nowIso = new Date().toISOString();

    mandatory15Risks.forEach((riskLib, idx) => {
      const code = riskLib.kodeRisiko;
      const draft =
        riskDrafts[code] ??
        createEmptyRiskDraft(
          code,
          idx,
          activeSatker.upgLevel,
          riskLib,
          year
        );
      const prefix = `[${code}]`;

      if (draft.inherentProb === '' || draft.inherentImpact === '') {
        validationErrors.push({
          slide: 1,
          riskCode: code,
          message: `${prefix} Slide 1 (Risiko Inherent): Probabilitas dan Dampak Inherent wajib dipilih.`,
        });
      }

      draft.controls.forEach((ctrl) => {
        if (!ctrl.buktiKlaim.trim()) {
          validationErrors.push({
            slide: 2,
            riskCode: code,
            message: `${prefix} Slide 2 (${ctrl.controlCode ?? ''} ${ctrl.controlName}): Kolom Bukti Dukung wajib diisi.`,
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
            message: `${prefix} Slide 2 (Non-Mandatory #${nmIdx + 1}): Nama kontrol tambahan wajib diisi.`,
          });
        }
      });

      if (draft.residualProb === '' || draft.residualImpact === '') {
        validationErrors.push({
          slide: 3,
          riskCode: code,
          message: `${prefix} Slide 3 (Risiko Residual): Probabilitas dan Dampak Residual wajib dipilih.`,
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

    const allControlsEvaluated = records.every(isRiskAssessmentComplete);
    const hasMinRisks = records.length >= MIN_REQUIRED_RISKS;
    const allComplete = hasMinRisks && allControlsEvaluated;

    setSaveBanner({
      type: allComplete ? 'success' : 'warning',
      text: allComplete
        ? `${records.length} penilaian risiko wajib untuk ${activeSatker.namaSatker} berhasil disimpan. Seluruh kontrol wajib & penilaian 5×5 Inherent–Residual telah TERPENUHI.`
        : `${records.length} penilaian risiko tersimpan, namun masih ada kontrol wajib pada Slide 2 dengan Status Efektivitas "Belum Dinilai". Lengkapi status efektivitas untuk menuntaskan penilaian.`,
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

  const recommendedResidual = useMemo(
    () =>
      computeRecommendedResidual(
        activeDraft.inherentProb,
        activeDraft.inherentImpact,
        activeDraft.controls
      ),
    [activeDraft.inherentProb, activeDraft.inherentImpact, activeDraft.controls]
  );

  const isPartBFilled =
    activeDraft.inherentProb !== '' && activeDraft.inherentImpact !== '';
  const isPartDFilled =
    activeDraft.residualProb !== '' && activeDraft.residualImpact !== '';

  const activeControlsDoneCount = activeDraft.controls.filter(
    (c) =>
      c.klaimEfektivitas !== 'Belum Dinilai' && c.buktiKlaim.trim().length > 0
  ).length;

  const isResidualOutOfSyncWithRecommendation =
    isPartBFilled &&
    isPartDFilled &&
    recommendedResidual.prob !== '' &&
    recommendedResidual.impact !== '' &&
    (activeDraft.residualProb !== recommendedResidual.prob ||
      activeDraft.residualImpact !== recommendedResidual.impact);

  const goToRiskIndex = (index: number) => {
    const target = mandatory15Risks[index];
    if (target) {
      setActiveRiskCode(target.kodeRisiko);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Identitas Satker + Connected 3-Slide Stepper */}
      <section className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] bg-[#fcfdff] px-5 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-[12.5px] text-[#64748b]">
            <span className="font-bold text-[#1762b5]">
              {activeSatker.upgLevel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#0f294a]">
              {activeSatker.namaSatker}
            </span>
            {activeParentUpg2 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  Induk: {activeParentUpg2.namaSatker}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num font-semibold text-[#137a45]">
              15 Risiko Wajib Terkurasi
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
                className="h-[34px] max-w-[290px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8]"
              >
                {allowedSatkers.map((sat) => {
                  const parent = getParentUpg2Satker(sat);
                  return (
                    <option key={sat.uniqueId} value={sat.uniqueId}>
                      [{sat.upgLevel}] {sat.namaSatker}
                      {parent ? ` — ${parent.namaSatker}` : ''}
                    </option>
                  );
                })}
              </select>
            )}

            <button
              type="button"
              onClick={() => setMatrixModalOpen(true)}
              className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12px] font-semibold text-[#0f294a] transition-colors hover:bg-[#f8fafc] whitespace-nowrap"
            >
              <Grid3x3 className="h-3.5 w-3.5 text-[#475569]" />
              <span>Matriks 5×5</span>
            </button>

            <button
              type="button"
              onClick={() => setLibraryOpen(true)}
              className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#08a9c4] bg-white px-3 text-[12px] font-semibold text-[#078ea6] transition-colors hover:bg-[#f0fbfd] whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                Pustaka Risiko ({riskLibrary.filter((r) => r.isActive).length})
              </span>
            </button>
          </div>
        </div>

        {/* Connected 3-Slide Navigation Stepper */}
        <div
          className="grid grid-cols-3 divide-x divide-[#e8eef5] max-md:grid-cols-1 max-md:divide-x-0 max-md:divide-y"
          role="tablist"
          aria-label="Tahapan Penilaian Risiko"
        >
          {SLIDE_TABS.map((tab) => {
            const isActive = activeSlide === tab.id;
            const tabPct =
              tab.id === 1
                ? progressStats.inherentPct
                : tab.id === 2
                  ? progressStats.controlsPct
                  : progressStats.residualPct;
            const tabCounter =
              tab.id === 1
                ? `${progressStats.inherentDone}/${progressStats.totalCount}`
                : tab.id === 2
                  ? `${progressStats.controlsFilled}/${progressStats.totalControls}`
                  : `${progressStats.residualDone}/${progressStats.totalCount}`;
            const isTabComplete = tabPct === 100;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSlide(tab.id)}
                className={`relative flex cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#f3f8fe]'
                    : 'bg-white hover:bg-[#fafcff]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`font-mono-num grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors ${
                      isTabComplete
                        ? 'bg-[#198754] text-white'
                        : isActive
                          ? 'bg-[#1762b5] text-white'
                          : 'bg-[#e8eef5] text-[#475569]'
                    }`}
                  >
                    {isTabComplete ? <Check className="h-3.5 w-3.5" /> : tab.id}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`truncate text-[13.5px] font-bold ${
                        isActive ? 'text-[#0B2E59]' : 'text-[#334155]'
                      }`}
                    >
                      {tab.label}
                    </div>
                    <div className="truncate text-[11.5px] text-[#64748b]">
                      {tab.shortDesc}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div
                    className={`font-mono-num text-[12px] font-bold ${
                      isTabComplete
                        ? 'text-[#137a45]'
                        : isActive
                          ? 'text-[#1762b5]'
                          : 'text-[#64748b]'
                    }`}
                  >
                    {tabCounter}
                  </div>
                  <div className="font-mono-num text-[11px] font-medium text-[#94a3b8]">
                    {tabPct}%
                  </div>
                </div>

                {/* Flush Bottom Progress Hairline */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[#edf2f7]"
                >
                  <span
                    className={`block h-full transition-all duration-200 ${
                      isTabComplete
                        ? 'bg-[#198754]'
                        : isActive
                          ? 'bg-[#1762b5]'
                          : 'bg-[#cbd5e1]'
                    }`}
                    style={{ width: `${tabPct}%` }}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>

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
              (klik item untuk membuka slide &amp; risiko terkait):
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

      {/* MAIN SIDE-BY-SIDE WORKSPACE */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[345px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* LEFT PANE: DAFTAR 15 RISIKO WAJIB (DIVIDED CLEAN LIST) */}
        <aside className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-[#e8eef5] bg-[#fcfdff] px-4 py-3">
            <div>
              <h2 className="m-0 text-[13.5px] font-bold text-[#0f294a]">
                Daftar 15 Risiko Wajib
              </h2>
              <p className="m-0 text-[11.5px] text-[#64748b]">
                Otomatis dari Pustaka Risiko
              </p>
            </div>
            <span className="font-mono-num text-[12.5px] font-bold text-[#1762b5]">
              {activeSlide === 1
                ? `${progressStats.inherentDone}/15`
                : activeSlide === 2
                  ? `${progressStats.risksWithAllControlsFilled}/15`
                  : `${progressStats.residualDone}/15`}
            </span>
          </div>

          <div className="divide-y divide-[#edf2f7] lg:max-h-[640px] lg:overflow-y-auto thin-scrollbar">
            {mandatory15Risks.map((riskItem, idx) => {
              const code = riskItem.kodeRisiko;
              const isSelected = activeRiskLib?.kodeRisiko === code;
              const d =
                riskDrafts[code] ??
                createEmptyRiskDraft(
                  code,
                  idx,
                  activeSatker.upgLevel,
                  riskItem,
                  year
                );

              const inhScoreItem =
                d.inherentProb !== '' && d.inherentImpact !== ''
                  ? Number(d.inherentProb) * Number(d.inherentImpact)
                  : null;
              const inhCatItem = getMatrixRiskCategory(
                riskMatrix,
                d.inherentProb,
                d.inherentImpact
              );

              const resScoreItem =
                d.residualProb !== '' && d.residualImpact !== ''
                  ? Number(d.residualProb) * Number(d.residualImpact)
                  : null;
              const resCatItem = getMatrixRiskCategory(
                riskMatrix,
                d.residualProb,
                d.residualImpact
              );

              const ctrlDone = d.controls.filter(
                (c) =>
                  c.klaimEfektivitas !== 'Belum Dinilai' &&
                  c.buktiKlaim.trim().length > 0
              ).length;
              const ctrlTotal = d.controls.length;

              const isSlideItemComplete =
                activeSlide === 1
                  ? inhScoreItem !== null
                  : activeSlide === 2
                    ? ctrlTotal > 0 && ctrlDone === ctrlTotal
                    : resScoreItem !== null;

              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setActiveRiskCode(code)}
                  className={`w-full cursor-pointer px-4 py-3 text-left transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#edf5fe]'
                      : isSlideItemComplete
                        ? 'bg-[#fafefc] hover:bg-[#f1faf5]'
                        : 'bg-white hover:bg-[#f8fafc]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex min-w-0 items-center gap-1.5 text-[#64748b]">
                      <span
                        className={`font-mono-num font-bold ${
                          isSelected ? 'text-[#0B2E59]' : 'text-[#1762b5]'
                        }`}
                      >
                        {code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{riskItem.prosesBisnis}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 font-mono-num text-[11px] font-bold">
                      {isSlideItemComplete && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#198754]" />
                      )}
                      {activeSlide === 1 && (
                        <span
                          className={
                            inhScoreItem !== null
                              ? 'text-[#0f294a]'
                              : 'font-medium text-[#94a3b8]'
                          }
                        >
                          {inhScoreItem !== null
                            ? `${inhScoreItem} · ${getCategoryDisplayLabel(inhCatItem)}`
                            : 'Belum'}
                        </span>
                      )}

                      {activeSlide === 2 && (
                        <span
                          className={
                            ctrlDone === ctrlTotal && ctrlTotal > 0
                              ? 'text-[#137a45]'
                              : ctrlDone > 0
                                ? 'text-[#9a6500]'
                                : 'font-medium text-[#94a3b8]'
                          }
                        >
                          {ctrlDone}/{ctrlTotal}
                        </span>
                      )}

                      {activeSlide === 3 && (
                        <span
                          className={
                            resScoreItem !== null
                              ? 'text-[#0f294a]'
                              : 'font-medium text-[#94a3b8]'
                          }
                        >
                          {resScoreItem !== null
                            ? `${inhScoreItem ?? '?'}→${resScoreItem} · ${getCategoryDisplayLabel(resCatItem)}`
                            : 'Belum'}
                        </span>
                      )}
                    </div>
                  </div>

                  <p
                    className={`mt-1 mb-0 text-[12.5px] leading-snug line-clamp-2 ${
                      isSelected
                        ? 'font-bold text-[#0B2E59]'
                        : 'font-semibold text-[#1e293b]'
                    }`}
                  >
                    {riskItem.peristiwaRisiko}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT PANE: KONTEN SLIDE AKTIF UNTUK RISIKO TERPILIH (STRUKTUR SERAGAM DI KE-3 SLIDE) */}
        {activeRiskLib && (
          <div className="min-w-0">
            <section className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white">
              {/* BAND 1: HEADER PROFIL RISIKO (IDENTIK DI SLIDE 1, 2, DAN 3) */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e8eef5] px-6 py-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748b]">
                    <span className="font-mono-num font-bold text-[#0B2E59]">
                      {activeRiskLib.kodeRisiko}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1762b5]">
                      {activeRiskLib.prosesBisnis}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeRiskLib.subproses}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeRiskLib.lingkupSatker}</span>
                  </div>

                  <h3 className="mt-2 mb-0 text-[16px] font-bold leading-snug text-[#0f294a] text-balance">
                    {activeRiskLib.peristiwaRisiko}
                  </h3>
                  <p className="mt-1.5 mb-0 text-[13px] leading-relaxed text-[#475569]">
                    {activeRiskLib.deskripsi}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activeSlotIndex <= 0}
                    onClick={() => goToRiskIndex(activeSlotIndex - 1)}
                    aria-label="Risiko sebelumnya"
                    className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#334155] transition-colors hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeSlotIndex >= mandatory15Risks.length - 1}
                    onClick={() => goToRiskIndex(activeSlotIndex + 1)}
                    aria-label="Risiko berikutnya"
                    className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#334155] transition-colors hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* BAND 2: KONTEKS 2-KOLOM SERAGAM DI SEMUA SLIDE */}
              <div className="grid grid-cols-1 divide-y divide-[#e8eef5] border-b border-[#e8eef5] bg-[#fafcff] md:grid-cols-2 md:divide-x md:divide-y-0">
                {activeSlide === 1 && (
                  <>
                    <div className="px-6 py-4">
                      <div className="text-[11.5px] font-bold tracking-wide text-[#52647a]">
                        Penyebab Utama
                      </div>
                      <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[#1e293b]">
                        {activeRiskLib.penyebabUtama}
                      </p>
                    </div>
                    <div className="px-6 py-4">
                      <div className="text-[11.5px] font-bold tracking-wide text-[#52647a]">
                        Dampak Potensial
                      </div>
                      <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[#1e293b]">
                        {activeRiskLib.dampakPotensial}
                      </p>
                    </div>
                  </>
                )}

                {activeSlide === 2 && (
                  <>
                    <div className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold tracking-wide text-[#52647a]">
                          <Lock className="h-3.5 w-3.5 text-[#1762b5]" />
                          <span>Paket Mandatory Control</span>
                        </span>
                        <span className="font-mono-num text-[11.5px] font-bold text-[#1762b5]">
                          {activeDraft.controls.length} Kontrol Wajib
                        </span>
                      </div>
                      <p className="mt-1 mb-0 text-[13px] font-semibold leading-relaxed text-[#0f294a]">
                        {activeMappingInfo?.slotTitle}
                      </p>
                    </div>
                    <div className="px-6 py-4">
                      <div className="text-[11.5px] font-bold tracking-wide text-[#52647a]">
                        Keterkaitan Kontrol dengan Risiko
                      </div>
                      <p className="mt-1 mb-0 text-[13px] leading-relaxed text-[#1e293b]">
                        {activeMappingInfo?.rationale}
                      </p>
                    </div>
                  </>
                )}

                {activeSlide === 3 && (
                  <>
                    <div className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-[#52647a]">
                          Hasil Slide 1 — Risiko Inherent
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveSlide(1)}
                          className="cursor-pointer text-[11.5px] font-semibold text-[#1762b5] hover:underline"
                        >
                          Edit di Slide 1
                        </button>
                      </div>
                      {inherentScore !== null ? (
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="font-mono-num text-[13.5px] font-bold text-[#0f294a]">
                            P: {activeDraft.inherentProb} × D:{' '}
                            {activeDraft.inherentImpact} = {inherentScore} / 25
                          </span>
                          <span
                            className={`rounded border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${getCategoryBadgeClass(
                              inherentCategory
                            )}`}
                          >
                            {getCategoryDisplayLabel(inherentCategory)}
                          </span>
                        </div>
                      ) : (
                        <div className="mt-1.5 text-[12.5px] font-medium text-[#9a6500]">
                          Risiko Inherent pada Slide 1 belum diisi.
                        </div>
                      )}
                    </div>

                    <div className="px-6 py-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-bold tracking-wide text-[#52647a]">
                          Hasil Slide 2 — Kontrol Berjalan ({activeDraft.controls.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveSlide(2)}
                          className="cursor-pointer text-[11.5px] font-semibold text-[#1762b5] hover:underline"
                        >
                          Edit di Slide 2
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {activeDraft.controls.map((c, idx) => (
                          <span
                            key={c.controlCode ?? idx}
                            className={`rounded border px-2 py-0.5 text-[11px] font-bold ${getClaimBadgeClass(
                              c.klaimEfektivitas
                            )}`}
                          >
                            <span className="font-mono-num">{c.controlCode}</span>:{' '}
                            {c.klaimEfektivitas}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* BAND 3: ISI PENILAIAN UTAMA PER SLIDE */}
              {activeSlide === 1 && (
                <div className="px-6 py-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                        A
                      </span>
                      <div>
                        <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                          Bagian A — Penilaian Risiko Inherent (Sebelum Kontrol)
                        </h2>
                        <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                          Pilih tingkat Probabilitas (1–5) dan Dampak (1–5). Skor
                          Matriks 5×5 (1–25) dihitung otomatis.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-bold ${
                        isPartBFilled ? 'text-[#137a45]' : 'text-[#64748b]'
                      }`}
                    >
                      {isPartBFilled && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{isPartBFilled ? 'Terisi' : 'Belum Lengkap'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-end gap-4 xl:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-bold text-[#475569]">
                        Probabilitas Inherent (1–5){' '}
                        <span className="text-[#dc3545]">*</span>
                      </label>
                      <select
                        value={activeDraft.inherentProb}
                        onChange={(e) =>
                          handleUpdateInherent({
                            inherentProb:
                              e.target.value === ''
                                ? ''
                                : Number(e.target.value),
                          })
                        }
                        className="h-[42px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                      >
                        <option value="">-- Pilih Level Probabilitas --</option>
                        {PROBABILITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-bold text-[#475569]">
                        Dampak Inherent (1–5){' '}
                        <span className="text-[#dc3545]">*</span>
                      </label>
                      <select
                        value={activeDraft.inherentImpact}
                        onChange={(e) =>
                          handleUpdateInherent({
                            inherentImpact:
                              e.target.value === ''
                                ? ''
                                : Number(e.target.value),
                          })
                        }
                        className="h-[42px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                      >
                        <option value="">-- Pilih Level Dampak --</option>
                        {IMPACT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex min-h-[66px] items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-2.5">
                      <div>
                        <div className="text-[11px] font-semibold text-[#64748b]">
                          Skor Inherent (Matriks 5×5)
                        </div>
                        <div className="font-mono-num mt-0.5 text-[22px] font-extrabold leading-tight text-[#0f294a]">
                          {inherentScore !== null ? `${inherentScore} / 25` : '—'}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap ${getCategoryBadgeClass(
                          inherentCategory
                        )}`}
                      >
                        {getCategoryDisplayLabel(inherentCategory)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeSlide === 2 && (
                <div className="px-6 py-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                        B
                      </span>
                      <div>
                        <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                          Bagian B — Penilaian Kontrol Wajib ({activeRiskLib.kodeRisiko})
                        </h2>
                        <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                          Lengkapi Status Efektivitas, Periode Pelaksanaan, Bukti
                          Dukung, dan Catatan untuk setiap kontrol terpetakan.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 font-mono-num text-[12px] font-bold ${
                        activeControlsDoneCount === activeDraft.controls.length
                          ? 'text-[#137a45]'
                          : 'text-[#64748b]'
                      }`}
                    >
                      {activeControlsDoneCount === activeDraft.controls.length && (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {activeControlsDoneCount}/{activeDraft.controls.length} Lengkap
                      </span>
                    </span>
                  </div>

                  {/* Daftar Seragam Kontrol Wajib */}
                  <div className="overflow-hidden rounded-lg border border-[#dce5f0] bg-white divide-y divide-[#e8eef5]">
                    {activeDraft.controls.map((ctrl, idx) => (
                      <div key={ctrl.controlCode ?? idx} className="p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="font-mono-num shrink-0 text-[12px] font-bold text-[#1762b5]">
                              {ctrl.controlCode}
                            </span>
                            <span aria-hidden="true" className="text-[#cbd5e1]">
                              ·
                            </span>
                            <span className="text-[13.5px] font-bold text-[#0f294a]">
                              {ctrl.controlName}
                            </span>
                          </div>
                          <span className="font-mono-num shrink-0 text-[11.5px] font-semibold text-[#64748b]">
                            {typeof ctrl.weight === 'number' && ctrl.weight > 0
                              ? `Bobot PPG ${ctrl.weight}%`
                              : 'Kontrol Pendalaman'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                          <div className="flex flex-col gap-1">
                            <label className="text-[11.5px] font-semibold text-[#475569]">
                              Status Efektivitas
                            </label>
                            <select
                              value={ctrl.klaimEfektivitas}
                              onChange={(e) =>
                                updateControl(idx, {
                                  klaimEfektivitas: e.target
                                    .value as ControlEffectivenessClaim,
                                })
                              }
                              className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                            >
                              {CLAIM_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11.5px] font-semibold text-[#475569]">
                              Periode Pelaksanaan
                            </label>
                            <select
                              value={ctrl.periode}
                              onChange={(e) =>
                                updateControl(idx, {
                                  periode: e.target.value as QuarterPeriod,
                                })
                              }
                              className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                            >
                              {PERIOD_OPTIONS.map((p) => (
                                <option key={p} value={p}>
                                  {p} {ctrl.tahun}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11.5px] font-semibold text-[#475569]">
                              Bukti Dukung <span className="text-[#dc3545]">*</span>
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={ctrl.buktiKlaim}
                                onChange={(e) =>
                                  updateControl(idx, { buktiKlaim: e.target.value })
                                }
                                placeholder="Tautan Drive / No. SK..."
                                className="h-[40px] w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                              />
                              {(() => {
                                const safeUrl = normalizeExternalUrl(ctrl.buktiKlaim);
                                if (!safeUrl) return null;
                                return (
                                  <a
                                    href={safeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Buka tautan bukti"
                                    className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-lg border border-[#cbd5e1] bg-[#f8fafc] text-[#1762b5] transition-colors hover:bg-[#e8f2fc]"
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-[11.5px] font-semibold text-[#475569]">
                              Catatan
                            </label>
                            <input
                              type="text"
                              value={ctrl.catatanKlaim}
                              onChange={(e) =>
                                updateControl(idx, { catatanKlaim: e.target.value })
                              }
                              placeholder="Keterangan pelaksanaan..."
                              className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Kontrol Non-Mandatory Opsional (Diisi Sendiri oleh Satker) */}
                  <div className="space-y-3 border-t border-[#e8eef5] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1762b5]" />
                        <div>
                          <div className="text-[13.5px] font-bold text-[#0f294a]">
                            Kontrol Non-Mandatory Opsional — Diisi Sendiri oleh Satker ({activeRiskLib.kodeRisiko})
                          </div>
                          <p className="m-0 mt-0.5 text-[11.5px] text-[#64748b]">
                            Opsional: tambahkan dan isi pengendalian tambahan sesuai inisiatif Satker di luar kontrol wajib.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={addNonMandatory}
                        className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#f0f6fe] px-3 text-[12px] font-bold text-[#1762b5] transition-colors hover:bg-[#e1eefc] whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah Kontrol</span>
                      </button>
                    </div>

                    {activeDraft.nonMandatoryControls.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#cbd5e1] bg-[#fafcff] px-4 py-3.5 text-[12.5px] text-[#64748b]">
                        Belum ada Kontrol Non-Mandatory yang diisi oleh Satker untuk{' '}
                        <b className="text-[#0f294a]">{activeRiskLib.kodeRisiko}</b>.
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-lg border border-[#dce5f0] bg-white divide-y divide-[#e8eef5]">
                        {activeDraft.nonMandatoryControls.map((nm, idx) => (
                          <div key={nm.id ?? idx} className="p-4">
                            <div className="mb-3 flex flex-wrap items-center gap-2.5">
                              <span className="font-mono-num shrink-0 text-[12px] font-bold text-[#1762b5]">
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
                                placeholder="Tulis nama / uraian kontrol tambahan yang dilaksanakan Satker..."
                                aria-label={`Nama kontrol non-mandatory ${idx + 1}`}
                                className="h-[38px] min-w-[220px] flex-1 rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8]"
                              />
                              <button
                                type="button"
                                onClick={() => removeNonMandatory(idx)}
                                aria-label={`Hapus kontrol non-mandatory ${idx + 1}`}
                                className="inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#e2e8f0] bg-white px-2.5 text-[12px] font-semibold text-[#64748b] transition-colors hover:border-[#f5c2c7] hover:bg-[#fde8e8] hover:text-[#b4232c] whitespace-nowrap"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Status Efektivitas
                                </label>
                                <select
                                  value={nm.klaimEfektivitas ?? 'Belum Dinilai'}
                                  onChange={(e) =>
                                    updateNonMandatory(idx, {
                                      klaimEfektivitas: e.target
                                        .value as ControlEffectivenessClaim,
                                    })
                                  }
                                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                >
                                  {CLAIM_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Periode Pelaksanaan
                                </label>
                                <select
                                  value={nm.periode ?? 'Triwulan I'}
                                  onChange={(e) =>
                                    updateNonMandatory(idx, {
                                      periode: e.target.value as QuarterPeriod,
                                    })
                                  }
                                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                >
                                  {PERIOD_OPTIONS.map((p) => (
                                    <option key={p} value={p}>
                                      {p} {nm.tahun ?? year}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Bukti Dukung
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={nm.tautanBukti}
                                    onChange={(e) =>
                                      updateNonMandatory(idx, {
                                        tautanBukti: e.target.value,
                                      })
                                    }
                                    placeholder={
                                      nm.buktiDukung
                                        ? `Contoh: ${nm.buktiDukung}`
                                        : 'Tautan Drive / No. SK / Dokumen...'
                                    }
                                    className="h-[40px] w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                  />
                                  {(() => {
                                    const safeUrl = normalizeExternalUrl(
                                      nm.tautanBukti
                                    );
                                    if (!safeUrl) return null;
                                    return (
                                      <a
                                        href={safeUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label="Buka tautan bukti non-mandatory"
                                        className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-lg border border-[#cbd5e1] bg-[#f8fafc] text-[#1762b5] transition-colors hover:bg-[#e8f2fc]"
                                      >
                                        <ExternalLink className="h-4 w-4" />
                                      </a>
                                    );
                                  })()}
                                </div>
                              </div>

                              <div className="flex flex-col gap-1">
                                <label className="text-[11.5px] font-semibold text-[#475569]">
                                  Catatan
                                </label>
                                <input
                                  type="text"
                                  value={nm.catatan ?? ''}
                                  onChange={(e) =>
                                    updateNonMandatory(idx, {
                                      catatan: e.target.value,
                                    })
                                  }
                                  placeholder="Keterangan pelaksanaan kontrol..."
                                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeSlide === 3 && (
                <div className="px-6 py-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                        C
                      </span>
                      <div>
                        <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                          Bagian C — Penilaian Risiko Residual (Setelah Kontrol Berjalan)
                        </h2>
                        <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                          Evaluasi sisa Probabilitas (1–5) dan Dampak (1–5) setelah
                          Kontrol Mandatory &amp; Non-Mandatory diterapkan.
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[12px] font-bold ${
                        isPartDFilled ? 'text-[#137a45]' : 'text-[#64748b]'
                      }`}
                    >
                      {isPartDFilled && <CheckCircle2 className="h-3.5 w-3.5" />}
                      <span>{isPartDFilled ? 'Terisi' : 'Belum Lengkap'}</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 items-end gap-4 xl:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-bold text-[#475569]">
                        Probabilitas Residual (1–5){' '}
                        <span className="text-[#dc3545]">*</span>
                      </label>
                      <select
                        value={activeDraft.residualProb}
                        onChange={(e) =>
                          updateActiveDraft((d) => ({
                            ...d,
                            residualProb:
                              e.target.value === ''
                                ? ''
                                : Number(e.target.value),
                            residualAutoSynced: false,
                          }))
                        }
                        className="h-[42px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                      >
                        <option value="">-- Pilih Level Probabilitas --</option>
                        {PROBABILITY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[12px] font-bold text-[#475569]">
                        Dampak Residual (1–5){' '}
                        <span className="text-[#dc3545]">*</span>
                      </label>
                      <select
                        value={activeDraft.residualImpact}
                        onChange={(e) =>
                          updateActiveDraft((d) => ({
                            ...d,
                            residualImpact:
                              e.target.value === ''
                                ? ''
                                : Number(e.target.value),
                            residualAutoSynced: false,
                          }))
                        }
                        className="h-[42px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] transition-colors hover:border-[#94a3b8]"
                      >
                        <option value="">-- Pilih Level Dampak --</option>
                        {IMPACT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex min-h-[66px] items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-2.5">
                      <div>
                        <div className="text-[11px] font-semibold text-[#64748b]">
                          Skor Residual (Matriks 5×5)
                        </div>
                        <div className="font-mono-num mt-0.5 text-[22px] font-extrabold leading-tight text-[#0f294a]">
                          {residualScore !== null ? `${residualScore} / 25` : '—'}
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap ${getCategoryBadgeClass(
                          residualCategory
                        )}`}
                      >
                        {getCategoryDisplayLabel(residualCategory)}
                      </span>
                    </div>
                  </div>

                  {/* Bar Penyesuaian Kontrol & Perbandingan Nilai */}
                  <div className="rounded-lg border border-[#dce5f0] bg-[#fafcff] px-4 py-3 text-[12.5px] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="text-[#334155]">
                        <b className="text-[#0f294a]">Penyesuaian Hasil Kontrol:</b>{' '}
                        {recommendedResidual.summaryText}
                      </span>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {isPartBFilled && (
                          <button
                            type="button"
                            onClick={handleApplyRecommendedForActive}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-bold transition-colors whitespace-nowrap ${
                              isResidualOutOfSyncWithRecommendation
                                ? 'border-[#1762b5] bg-[#1762b5] text-white hover:bg-[#0d559f]'
                                : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#f8fafc]'
                            }`}
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Terapkan Rekomendasi</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleApplyRecommendedForAll15}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#1762b5] transition-colors hover:bg-[#f0f6fe] whitespace-nowrap"
                        >
                          <span>Sesuaikan Semua (15)</span>
                        </button>
                      </div>
                    </div>

                    {inherentScore !== null && residualScore !== null && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e8eef5] pt-2 text-[12px]">
                        <span className="text-[#475569]">
                          Penurunan Risiko:{' '}
                          <b className="font-mono-num text-[#0f294a]">
                            Inherent {inherentScore} (
                            {getCategoryDisplayLabel(inherentCategory)})
                          </b>{' '}
                          →{' '}
                          <b className="font-mono-num text-[#137a45]">
                            Residual {residualScore} (
                            {getCategoryDisplayLabel(residualCategory)})
                          </b>
                        </span>
                        <span className="font-mono-num font-bold text-[#1762b5]">
                          Selisih:{' '}
                          {inherentScore - residualScore >= 0
                            ? `-${inherentScore - residualScore}`
                            : `+${Math.abs(inherentScore - residualScore)}`}{' '}
                          poin
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* BAND 4: FOOTER KARTU SERAGAM DI SEMUA SLIDE */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8eef5] bg-[#fcfdff] px-6 py-3">
                <div className="flex flex-wrap items-center gap-3 font-mono-num text-[12px] text-[#64748b]">
                  <span>
                    Progres Slide {activeSlide}:{' '}
                    <b className="text-[#0f294a]">{currentSlideLabelDesc}</b>
                  </span>
                  {activeSlide === 3 && (
                    <>
                      <span aria-hidden="true" className="text-[#cbd5e1]">
                        |
                      </span>
                      <span className="font-bold text-[#137a45]">
                        Rendah {progressStats.resRendah}
                      </span>
                      <span aria-hidden="true" className="text-[#cbd5e1]">
                        ·
                      </span>
                      <span className="font-bold text-[#9a6500]">
                        Moderat {progressStats.resModerat}
                      </span>
                      <span aria-hidden="true" className="text-[#cbd5e1]">
                        ·
                      </span>
                      <span className="font-bold text-[#b45309]">
                        Tinggi {progressStats.resTinggi}
                      </span>
                      <span aria-hidden="true" className="text-[#cbd5e1]">
                        ·
                      </span>
                      <span className="font-bold text-[#b4232c]">
                        Ekstrem {progressStats.resEkstrem}
                      </span>
                    </>
                  )}
                </div>

                {activeSlotIndex < mandatory15Risks.length - 1 && (
                  <button
                    type="button"
                    onClick={() => goToRiskIndex(activeSlotIndex + 1)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#f0f6fe] px-3.5 py-1.5 text-[12px] font-semibold text-[#1762b5] transition-colors hover:bg-[#e1eefc] whitespace-nowrap"
                  >
                    <span>
                      Lanjut ke {mandatory15Risks[activeSlotIndex + 1]?.kodeRisiko}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* BOTTOM SLIDE STEPPER & SAVE BAR */}
      <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#475569]">
          <button
            type="button"
            onClick={onNavigateDashboard}
            className="h-[38px] shrink-0 cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 text-[12.5px] font-semibold text-[#334155] transition-colors hover:bg-[#f8fafc] whitespace-nowrap"
          >
            Kembali ke Dashboard
          </button>
          <span className="hidden text-[#cbd5e1] sm:inline">|</span>
          <span className="font-mono-num text-[12px]">
            Inherent <b className="text-[#0f294a]">{progressStats.inherentDone}/15</b> · Kontrol{' '}
            <b className="text-[#0f294a]">
              {progressStats.controlsFilled}/{progressStats.totalControls}
            </b>{' '}
            · Residual <b className="text-[#0f294a]">{progressStats.residualDone}/15</b>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={activeSlide === 1}
            onClick={() =>
              setActiveSlide((prev) => (prev > 1 ? ((prev - 1) as SlideId) : 1))
            }
            className="inline-flex h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-4 text-[13px] font-semibold text-[#334155] transition-colors hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Sebelumnya</span>
          </button>

          {activeSlide < 3 ? (
            <button
              type="button"
              onClick={() =>
                setActiveSlide((prev) =>
                  prev < 3 ? ((prev + 1) as SlideId) : 3
                )
              }
              className="inline-flex h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#0d559f] whitespace-nowrap"
            >
              <span>Selanjutnya</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[#198754] bg-[#198754] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#157347] whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Simpan Penilaian Risiko ({mandatory15Risks.length})</span>
            </button>
          )}
        </div>
      </footer>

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
