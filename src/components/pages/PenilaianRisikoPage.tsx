import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Grid3x3,
  Lock,
  Plus,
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
import { getMandatoryControlsForSlot } from '../../data/unifiedRiskLibrary';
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
}

function syncMandatoryControlsForSlot(
  existing: ControlAssessmentEntry[],
  slotIndex: number,
  upgLevel: UpgLevel,
  defaultYear: string
): ControlAssessmentEntry[] {
  const slotInfo = getMandatoryControlsForSlot(slotIndex, upgLevel);
  return slotInfo.controls.map((def) => {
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
  riskItem: UnifiedRiskItem | null
): NonMandatorySelectionEntry[] {
  if (!riskItem) return [];
  return riskItem.nonMandatoryControls.map((opt) => {
    const prev = existing.find((e) => e.nama === opt.nama);
    return {
      nama: opt.nama,
      buktiDukung: opt.buktiDukung,
      checked: prev?.checked ?? false,
      tautanBukti: prev?.tautanBukti ?? '',
      catatan: prev?.catatan ?? '',
    };
  });
}

function createEmptyRiskDraft(
  slotIndex: number,
  upgLevel: UpgLevel,
  riskItem: UnifiedRiskItem | null,
  defaultYear: string
): RiskDraft {
  return {
    controls: syncMandatoryControlsForSlot([], slotIndex, upgLevel, defaultYear),
    nonMandatoryControls: syncNonMandatoryControlsForRisk([], riskItem),
    inherentProb: '',
    inherentImpact: '',
    residualProb: '',
    residualImpact: '',
  };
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

  const activeLibraryItems = useMemo(
    () => riskLibrary.filter((r) => r.isActive),
    [riskLibrary]
  );

  const [selectedRiskCodes, setSelectedRiskCodes] = useState<string[]>(() => {
    const saved = assessments
      .filter((a) => a.satkerUniqueId === activeSatker.uniqueId)
      .sort((a, b) => (a.slotNumber ?? 999) - (b.slotNumber ?? 999))
      .map((a) => a.kodeRisiko);
    if (initialRiskCode) {
      return saved.includes(initialRiskCode)
        ? saved
        : [...saved, initialRiskCode];
    }
    return saved;
  });

  const [activeRiskCode, setActiveRiskCode] = useState<string>(() => {
    if (initialRiskCode) return initialRiskCode;
    const saved = assessments.filter(
      (a) => a.satkerUniqueId === activeSatker.uniqueId
    );
    return saved.length > 0 ? saved[0].kodeRisiko : '';
  });

  const [riskPickerValue, setRiskPickerValue] = useState<string>('');
  const [nextRiskPickerValue, setNextRiskPickerValue] = useState<string>('');
  const activeRiskBannerRef = useRef<HTMLDivElement | null>(null);

  const buildDraftsForSatker = (
    satker: MasterSatker,
    codes: string[]
  ): Record<string, RiskDraft> => {
    const existingForSat = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const map: Record<string, RiskDraft> = {};
    codes.forEach((code, idx) => {
      const existing = existingForSat.find((a) => a.kodeRisiko === code);
      const riskItem = riskLibrary.find((r) => r.kodeRisiko === code) ?? null;
      if (existing) {
        map[code] = {
          controls: syncMandatoryControlsForSlot(
            existing.controls,
            idx,
            satker.upgLevel,
            year
          ),
          nonMandatoryControls: syncNonMandatoryControlsForRisk(
            existing.nonMandatoryControls ?? [],
            riskItem
          ),
          inherentProb: existing.inherentProb,
          inherentImpact: existing.inherentImpact,
          residualProb: existing.residualProb,
          residualImpact: existing.residualImpact,
        };
      } else {
        map[code] = createEmptyRiskDraft(idx, satker.upgLevel, riskItem, year);
      }
    });
    return map;
  };

  const [riskDrafts, setRiskDrafts] = useState<Record<string, RiskDraft>>(() =>
    buildDraftsForSatker(activeSatker, selectedRiskCodes)
  );

  const [errors, setErrors] = useState<string[]>([]);
  const [saveBanner, setSaveBanner] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [matrixModalOpen, setMatrixModalOpen] = useState(false);

  // Sync when switching satker or initialRiskCode
  useEffect(() => {
    const existingForSat = assessments
      .filter((a) => a.satkerUniqueId === activeSatker.uniqueId)
      .sort((a, b) => (a.slotNumber ?? 999) - (b.slotNumber ?? 999));
    const savedCodes = existingForSat.map((a) => a.kodeRisiko);

    let nextCodes: string[];
    let nextActive: string;

    if (initialRiskCode) {
      nextCodes = savedCodes.includes(initialRiskCode)
        ? savedCodes
        : [...savedCodes, initialRiskCode];
      nextActive = initialRiskCode;
    } else {
      nextCodes = savedCodes;
      nextActive = savedCodes[0] ?? '';
    }

    setSelectedRiskCodes(nextCodes);
    setActiveRiskCode(nextActive);
    setRiskDrafts(buildDraftsForSatker(activeSatker, nextCodes));
    setRiskPickerValue('');
    setNextRiskPickerValue('');
    setErrors([]);
  }, [activeSatker.uniqueId, initialRiskCode]);

  // Keep non-mandatory controls in sync if Evaluator edits Pustaka Risiko while staying on same satker
  useEffect(() => {
    setRiskDrafts((prev) => {
      const next: Record<string, RiskDraft> = { ...prev };
      selectedRiskCodes.forEach((code, idx) => {
        const riskItem = riskLibrary.find((r) => r.kodeRisiko === code) ?? null;
        const current = prev[code];
        if (current) {
          next[code] = {
            ...current,
            controls: syncMandatoryControlsForSlot(
              current.controls,
              idx,
              activeSatker.upgLevel,
              year
            ),
            nonMandatoryControls: syncNonMandatoryControlsForRisk(
              current.nonMandatoryControls,
              riskItem
            ),
          };
        }
      });
      return next;
    });
  }, [riskLibrary, selectedRiskCodes.join(','), activeSatker.upgLevel]);

  const activeSlotIndex = selectedRiskCodes.indexOf(activeRiskCode);
  const activeRiskLib =
    riskLibrary.find((r) => r.kodeRisiko === activeRiskCode) ?? null;

  const activeSlotInfo = useMemo(() => {
    if (activeSlotIndex < 0) return null;
    return getMandatoryControlsForSlot(activeSlotIndex, activeSatker.upgLevel);
  }, [activeSlotIndex, activeSatker.upgLevel]);

  const activeDraft: RiskDraft =
    (activeRiskCode && riskDrafts[activeRiskCode]) ||
    createEmptyRiskDraft(
      Math.max(0, activeSlotIndex),
      activeSatker.upgLevel,
      activeRiskLib,
      year
    );

  const updateActiveDraft = (updater: (prev: RiskDraft) => RiskDraft) => {
    if (!activeRiskCode) return;
    setRiskDrafts((prev) => {
      const current =
        prev[activeRiskCode] ??
        createEmptyRiskDraft(
          Math.max(0, activeSlotIndex),
          activeSatker.upgLevel,
          activeRiskLib,
          year
        );
      return {
        ...prev,
        [activeRiskCode]: updater(current),
      };
    });
  };

  const handleAddOrFocusRisk = (riskCode: string, scrollToActive = false) => {
    if (!riskCode) return;
    if (!selectedRiskCodes.includes(riskCode)) {
      const nextCodes = [...selectedRiskCodes, riskCode];
      const newSlotIdx = nextCodes.length - 1;
      const riskItem = riskLibrary.find((r) => r.kodeRisiko === riskCode) ?? null;
      setSelectedRiskCodes(nextCodes);
      setRiskDrafts((prev) => ({
        ...prev,
        [riskCode]:
          prev[riskCode] ??
          createEmptyRiskDraft(newSlotIdx, activeSatker.upgLevel, riskItem, year),
      }));
    }
    setActiveRiskCode(riskCode);
    setRiskPickerValue('');
    setNextRiskPickerValue('');
    setSaveBanner(null);
    setErrors([]);
    if (scrollToActive) {
      requestAnimationFrame(() => {
        activeRiskBannerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      });
    }
  };

  const handleRemoveRisk = (riskCode: string) => {
    const nextCodes = selectedRiskCodes.filter((c) => c !== riskCode);
    setSelectedRiskCodes(nextCodes);
    setRiskDrafts((prev) => {
      const updated: Record<string, RiskDraft> = {};
      nextCodes.forEach((code, idx) => {
        const riskItem = riskLibrary.find((r) => r.kodeRisiko === code) ?? null;
        const cur = prev[code];
        if (cur) {
          updated[code] = {
            ...cur,
            controls: syncMandatoryControlsForSlot(
              cur.controls,
              idx,
              activeSatker.upgLevel,
              year
            ),
          };
        } else {
          updated[code] = createEmptyRiskDraft(
            idx,
            activeSatker.upgLevel,
            riskItem,
            year
          );
        }
      });
      return updated;
    });
    if (activeRiskCode === riskCode) {
      setActiveRiskCode(nextCodes[0] ?? '');
    }
    setSaveBanner(null);
  };

  const updateControl = (
    index: number,
    patch: Partial<ControlAssessmentEntry>
  ) => {
    updateActiveDraft((d) => ({
      ...d,
      controls: d.controls.map((c, idx) =>
        idx === index ? { ...c, ...patch } : c
      ),
    }));
  };

  const updateNonMandatory = (
    index: number,
    patch: Partial<NonMandatorySelectionEntry>
  ) => {
    updateActiveDraft((d) => ({
      ...d,
      nonMandatoryControls: d.nonMandatoryControls.map((c, idx) =>
        idx === index ? { ...c, ...patch } : c
      ),
    }));
  };

  const validateAndBuildRecords = (): RiskAssessmentRecord[] | null => {
    const validationErrors: string[] = [];

    if (selectedRiskCodes.length === 0) {
      validationErrors.push(
        'Bagian A: Pilih minimal 1 Risiko Gratifikasi dari Pustaka Risiko sebelum menyimpan.'
      );
      setErrors(validationErrors);
      setSaveBanner(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return null;
    }

    const builtRecords: RiskAssessmentRecord[] = [];
    const nowIso = new Date().toISOString();

    selectedRiskCodes.forEach((code, idx) => {
      const riskLib = riskLibrary.find((r) => r.kodeRisiko === code);
      const draft = riskDrafts[code];
      const prefix = `[Slot #${idx + 1} · ${code}]`;
      if (!riskLib || !draft) return;

      if (draft.inherentProb === '' || draft.inherentImpact === '') {
        validationErrors.push(
          `${prefix} Bagian B: Probabilitas dan Dampak Inherent wajib dipilih.`
        );
      }

      draft.controls.forEach((ctrl) => {
        if (!ctrl.buktiKlaim.trim()) {
          validationErrors.push(
            `${prefix} Bagian C (${ctrl.controlCode ?? ''} ${ctrl.controlName}): Kolom Bukti Dukung wajib diisi.`
          );
        }
      });

      if (draft.residualProb === '' || draft.residualImpact === '') {
        validationErrors.push(
          `${prefix} Bagian D: Probabilitas dan Dampak Residual wajib dipilih.`
        );
      }

      const existingSaved = assessments.find(
        (a) => a.satkerUniqueId === activeSatker.uniqueId && a.kodeRisiko === code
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
        nonMandatoryControls: draft.nonMandatoryControls.map((nm) => ({
          ...nm,
          tautanBukti: nm.tautanBukti.trim(),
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    const remainingNeeded = Math.max(0, MIN_REQUIRED_RISKS - records.length);

    setSaveBanner({
      type: allComplete ? 'success' : 'warning',
      text: allComplete
        ? `${records.length} penilaian risiko untuk ${activeSatker.namaSatker} berhasil disimpan. Seluruh slot Program 1–3 & syarat minimal 10 risiko telah TERPENUHI.`
        : !hasMinRisks
          ? `${records.length} penilaian risiko tersimpan sementara. Tambahkan ${remainingNeeded} risiko lagi (hingga minimal ${MIN_REQUIRED_RISKS} risiko) agar seluruh antrean Kontrol Mandatory Program 1–3 terpenuhi.`
          : `${records.length} penilaian risiko tersimpan, namun masih ada Kontrol Mandatory dengan klaim "Belum Dinilai". Lengkapi klaim efektivitas untuk menuntaskan penilaian.`,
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

  const unselectedRisks = activeLibraryItems.filter(
    (r) => !selectedRiskCodes.includes(r.kodeRisiko)
  );
  const hasMetMinRisks = selectedRiskCodes.length >= MIN_REQUIRED_RISKS;
  const progressPct = Math.min(
    100,
    Math.round((selectedRiskCodes.length / MIN_REQUIRED_RISKS) * 100)
  );

  const isPartBFilled =
    activeDraft.inherentProb !== '' && activeDraft.inherentImpact !== '';
  const isPartCFilled =
    activeDraft.controls.length > 0 &&
    activeDraft.controls.every((c) => c.buktiKlaim.trim().length > 0);
  const isPartDFilled =
    activeDraft.residualProb !== '' && activeDraft.residualImpact !== '';

  return (
    <div className="space-y-4">
      {saveBanner && (
        <div
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[13px] ${
            saveBanner.type === 'success'
              ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#135c35]'
              : 'border-[#f0d79d] bg-[#fff8e8] text-[#785716]'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{saveBanner.text}</div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-xl border border-[#f5c2c7] bg-[#fde8e8] px-4 py-3 text-[12.5px] text-[#9b1c24]">
          <div className="mb-1 flex items-center gap-1.5 font-bold">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Mohon lengkapi isian berikut sebelum menyimpan:</span>
          </div>
          <ul className="m-0 list-disc space-y-0.5 pl-5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* BAGIAN A: PEMILIHAN RISIKO */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              A
            </span>
            <div>
              <h2 className="m-0 text-[15.5px] font-bold text-[#0f294a]">
                Bagian A — Pemilihan Risiko Gratifikasi (Terkoneksi Pustaka Risiko)
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Pilih minimal <b>{MIN_REQUIRED_RISKS} risiko</b> dari Bank Data
                Pustaka Risiko aktif ({activeLibraryItems.length} risiko tersedia).
                Urutan pilihan otomatis menentukan Kontrol Mandatory pada Bagian C.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span
              className={`font-mono-num rounded-lg border px-3 py-1 font-bold ${
                hasMetMinRisks
                  ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                  : 'border-[#f0d79d] bg-[#fff2d8] text-[#9a6500]'
              }`}
            >
              Dipilih: {selectedRiskCodes.length} / min. {MIN_REQUIRED_RISKS} risiko
            </span>
            <button
              type="button"
              onClick={() => setMatrixModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1 font-semibold text-[#0f294a] hover:bg-[#f1f5f9]"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              <span>Matriks 5×5</span>
            </button>
          </div>
        </div>

        {isEvaluatorRole && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-3">
            <div className="text-[12.5px] text-[#475569]">
              <span className="font-bold text-[#0f294a]">
                Satuan Kerja yang Dinilai:
              </span>{' '}
              <span className="font-semibold text-[#1762b5]">
                {activeSatker.upgLevel}
              </span>
              {activeParentUpg2 && (
                <span className="ml-1.5 text-[#64748b]">
                  (Induk: {activeParentUpg2.namaSatker})
                </span>
              )}
            </div>
            <select
              value={activeSatker.uniqueId}
              onChange={(e) => {
                setSelectedEvaluatorSatkerId(e.target.value);
                setSaveBanner(null);
                setErrors([]);
              }}
              aria-label="Pilih satker yang dinilai"
              className="min-w-[280px] max-w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a]"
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
          </div>
        )}

        {/* Progress Bar */}
        <div className="mb-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="font-semibold text-[#334155]">
              Satker: <b className="text-[#0f294a]">{activeSatker.namaSatker}</b> (
              {activeSatker.upgLevel})
            </span>
            <span
              className={`font-mono-num font-bold ${
                hasMetMinRisks ? 'text-[#137a45]' : 'text-[#9a6500]'
              }`}
            >
              Dipilih: {selectedRiskCodes.length} / min. {MIN_REQUIRED_RISKS}{' '}
              risiko ({progressPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                hasMetMinRisks ? 'bg-[#198754]' : 'bg-[#d99116]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Dropdown Pemilihan Risiko dari Pustaka Aktif */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[280px] flex-1 flex flex-col gap-1.5">
            <label className="text-[12px] font-bold text-[#475569]">
              Pilih Risiko dari Pustaka Aktif (Slot Antrean Ke-
              {selectedRiskCodes.length + 1}){' '}
              <span className="text-[#dc3545]">*</span>
            </label>
            <select
              value={
                unselectedRisks.some((r) => r.kodeRisiko === riskPickerValue)
                  ? riskPickerValue
                  : ''
              }
              onChange={(e) => setRiskPickerValue(e.target.value)}
              className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
            >
              <option value="">
                {unselectedRisks.length === 0
                  ? '-- Semua risiko aktif di Pustaka sudah dipilih --'
                  : `-- Pilih Risiko Aktif (${unselectedRisks.length} tersedia) --`}
              </option>
              {unselectedRisks.map((risk) => (
                <option key={risk.kodeRisiko} value={risk.kodeRisiko}>
                  [{risk.kodeRisiko}] ({risk.prosesBisnis} · {risk.lingkupSatker}){' '}
                  {risk.peristiwaRisiko}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!riskPickerValue}
            onClick={() => handleAddOrFocusRisk(riskPickerValue, true)}
            className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#0d559f] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Risiko</span>
          </button>

          <button
            type="button"
            onClick={() => setLibraryOpen(true)}
            className="inline-flex h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#08a9c4] bg-white px-4 text-[13px] font-semibold text-[#0796b0] transition-colors hover:bg-[#f0fbfd] whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4" />
            <span>Lihat Pustaka Risiko ({activeLibraryItems.length})</span>
          </button>
        </div>

        {/* Antrean Risiko Terpilih (Slot 1..N) */}
        {selectedRiskCodes.length > 0 && (
          <div className="mt-4 border-t border-[#e8eef5] pt-3.5">
            <div className="mb-2 text-[12px] font-bold text-[#475569]">
              Daftar Antrean Risiko Terpilih (Klik untuk mengisi Bagian B, C, D):
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedRiskCodes.map((code, idx) => {
                const isActive = code === activeRiskCode;
                const d = riskDrafts[code];
                const isDone =
                  d &&
                  d.inherentProb !== '' &&
                  d.inherentImpact !== '' &&
                  d.residualProb !== '' &&
                  d.residualImpact !== '' &&
                  d.controls.every((c) => c.buktiKlaim.trim().length > 0);
                return (
                  <div
                    key={code}
                    className={`inline-flex items-center overflow-hidden rounded-lg border text-[12px] transition-colors ${
                      isActive
                        ? 'border-[#0B2E59] bg-[#0B2E59] text-white'
                        : isDone
                          ? 'border-[#b7e2cb] bg-[#edf8f2] text-[#135c35]'
                          : 'border-[#dce5f0] bg-[#f8fafc] text-[#1e293b]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveRiskCode(code)}
                      className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-semibold"
                    >
                      <span className="font-mono-num opacity-80">
                        #{idx + 1}
                      </span>
                      <span className="font-mono-num font-bold">{code}</span>
                      {isDone && (
                        <CheckCircle2
                          className={`h-3.5 w-3.5 ${
                            isActive ? 'text-[#86efac]' : 'text-[#198754]'
                          }`}
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveRisk(code)}
                      aria-label={`Hapus risiko ${code}`}
                      className={`cursor-pointer border-l px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'border-white/20 hover:bg-white/15'
                          : 'border-[#dce5f0] hover:bg-[#fee2e2] hover:text-[#b91c1c]'
                      }`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* FORM B, C, D UNTUK RISIKO AKTIF */}
      {!activeRiskLib ? (
        <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-white px-5 py-10 text-center text-[13.5px] text-[#64748b]">
          Silakan pilih risiko dari dropdown pada <b>Bagian A</b> lalu klik{' '}
          <b>Tambah Risiko</b> untuk mulai mengisi Penilaian Inherent (Bagian B),
          Kontrol Berjalan Otomatis (Bagian C), dan Penilaian Residual (Bagian D).
        </div>
      ) : (
        <>
          {/* Banner Risiko Sedang Diisi */}
          <div
            ref={activeRiskBannerRef}
            className="rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] px-5 py-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#475569]">
                  <span className="font-mono-num rounded-md bg-[#0B2E59] px-2.5 py-0.5 font-bold text-white">
                    Slot Pilihan Ke-{activeSlotIndex + 1} · {activeRiskLib.kodeRisiko}
                  </span>
                  <span className="font-semibold text-[#0f294a]">
                    {activeRiskLib.prosesBisnis}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{activeRiskLib.subproses}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#1762b5]">
                    {activeRiskLib.lingkupSatker}
                  </span>
                </div>
                <h3 className="mt-2 mb-0 text-[15px] font-bold text-[#0f294a]">
                  {activeRiskLib.peristiwaRisiko}
                </h3>
                <p className="mt-1 mb-0 text-[12.5px] text-[#475569]">
                  {activeRiskLib.deskripsi}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeSlotIndex <= 0}
                  onClick={() =>
                    setActiveRiskCode(selectedRiskCodes[activeSlotIndex - 1])
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#334155] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={activeSlotIndex >= selectedRiskCodes.length - 1}
                  onClick={() =>
                    setActiveRiskCode(selectedRiskCodes[activeSlotIndex + 1])
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#334155] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* BAGIAN B: PENILAIAN RISIKO INHERENT */}
          <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                  B
                </span>
                <div>
                  <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                    Bagian B — Penilaian Risiko Inherent (Sebelum Kontrol)
                  </h2>
                  <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                    Pilih tingkat Probabilitas (1–5) dan Dampak (1–5). Skor
                    Matriks 5×5 (1–25) dihitung otomatis.
                  </p>
                </div>
              </div>
              <span
                className={`text-[12px] font-bold ${
                  isPartBFilled ? 'text-[#137a45]' : 'text-[#64748b]'
                }`}
              >
                {isPartBFilled ? 'Terisi' : 'Belum Lengkap'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 max-lg:grid-cols-1">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-[#475569]">
                  Probabilitas Inherent (1–5){' '}
                  <span className="text-[#dc3545]">*</span>
                </label>
                <select
                  value={activeDraft.inherentProb}
                  onChange={(e) =>
                    updateActiveDraft((d) => ({
                      ...d,
                      inherentProb:
                        e.target.value === '' ? '' : Number(e.target.value),
                    }))
                  }
                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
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
                    updateActiveDraft((d) => ({
                      ...d,
                      inherentImpact:
                        e.target.value === '' ? '' : Number(e.target.value),
                    }))
                  }
                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                >
                  <option value="">-- Pilih Level Dampak --</option>
                  {IMPACT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                    Skor Inherent (Matriks 5×5)
                  </div>
                  <div className="font-mono-num mt-0.5 text-[22px] font-extrabold text-[#0f294a]">
                    {inherentScore !== null ? `${inherentScore} / 25` : '—'}
                  </div>
                </div>
                <span
                  className={`rounded-lg border px-3 py-1 text-[12px] font-bold ${getCategoryBadgeClass(
                    inherentCategory
                  )}`}
                >
                  {getCategoryDisplayLabel(inherentCategory)}
                </span>
              </div>
            </div>
          </section>

          {/* BAGIAN C: KONTROL BERJALAN — TERINTEGRASI OTOMATIS */}
          <section className="rounded-xl border border-[#dce5f0] bg-white p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                  C
                </span>
                <div>
                  <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                    Bagian C — Kontrol Berjalan (Terintegrasi Otomatis)
                  </h2>
                  <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                    Kotak 1 terisi otomatis dari Skema Antrean Slot Ke-
                    {activeSlotIndex + 1}; Kotak 2 menampilkan 3 opsi kontrol
                    non-mandatory spesifik kode <b>{activeRiskLib.kodeRisiko}</b>.
                  </p>
                </div>
              </div>
              <span
                className={`text-[12px] font-bold ${
                  isPartCFilled ? 'text-[#137a45]' : 'text-[#9a6500]'
                }`}
              >
                {isPartCFilled
                  ? 'Bukti Kontrol Mandatory Terisi'
                  : 'Lengkapi Bukti Dukung Kontrol Mandatory'}
              </span>
            </div>

            {/* KOTAK 1: KONTROL MANDATORY OTOMATIS */}
            <div className="rounded-xl border border-[#badbcc] bg-[#f4fbf7] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#137a45]" />
                  <h3 className="m-0 text-[14px] font-bold text-[#135c35]">
                    Kotak 1 — Kontrol Mandatory Otomatis ({activeSlotInfo?.slotLabel})
                  </h3>
                </div>
                <span className="rounded-md bg-[#198754] px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {activeSlotInfo?.slotTitle}
                </span>
              </div>

              <p className="mt-0 mb-3 text-[12px] text-[#196f41]">
                Dialokasikan otomatis oleh sistem (tidak dipilih manual).{' '}
                {activeSatker.upgLevel === 'UPG Tingkat 2' &&
                  activeSlotIndex === 5 &&
                  'Termasuk kewajiban khusus UPG Tingkat II (2.1.4 Sosialisasi Wilayah Hukum).'}
              </p>

              <div className="space-y-3">
                {activeDraft.controls.map((ctrl, idx) => (
                  <div
                    key={ctrl.controlCode ?? idx}
                    className="rounded-xl border border-[#cde6d7] bg-white p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2f7] pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num rounded bg-[#0B2E59] px-2 py-0.5 text-[11px] font-bold text-white">
                          {ctrl.controlCode}
                        </span>
                        <span className="text-[13.5px] font-bold text-[#0f294a]">
                          {ctrl.controlName}
                        </span>
                      </div>
                      {typeof ctrl.weight === 'number' && ctrl.weight > 0 && (
                        <span className="font-mono-num rounded bg-[#e3f5eb] px-2 py-0.5 text-[11px] font-bold text-[#137a45]">
                          Bobot PPG: {ctrl.weight}%
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-1">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11.5px] font-bold text-[#475569]">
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
                          className="h-[38px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] font-semibold text-[#1e293b]"
                        >
                          {CLAIM_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[11.5px] font-bold text-[#475569]">
                          Periode Pelaksanaan
                        </label>
                        <select
                          value={ctrl.periode}
                          onChange={(e) =>
                            updateControl(idx, {
                              periode: e.target.value as QuarterPeriod,
                            })
                          }
                          className="h-[38px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12.5px] text-[#1e293b]"
                        >
                          {PERIOD_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {p} {ctrl.tahun}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[11.5px] font-bold text-[#475569]">
                          Bukti Dukung (Tautan Drive / No. SK / Dokumen){' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={ctrl.buktiKlaim}
                            onChange={(e) =>
                              updateControl(idx, { buktiKlaim: e.target.value })
                            }
                            placeholder="https://drive.mahkamahagung.go.id/... atau SK No..."
                            className="h-[38px] w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] text-[#1e293b]"
                          />
                          {ctrl.buktiKlaim.startsWith('https://') && (
                            <a
                              href={ctrl.buktiKlaim}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Buka tautan bukti"
                              className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-lg border border-[#cbd5e1] bg-[#f8fafc] text-[#1762b5] hover:bg-[#e8f2fc]"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-col gap-1">
                      <label className="text-[11.5px] font-bold text-[#475569]">
                        Catatan Pelaksanaan (Opsional)
                      </label>
                      <input
                        type="text"
                        value={ctrl.catatanKlaim}
                        onChange={(e) =>
                          updateControl(idx, { catatanKlaim: e.target.value })
                        }
                        placeholder="Ringkasan realisasi kegiatan, tanggal pelaksanaan, atau keterangan bukti..."
                        className="h-[36px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[12.5px] text-[#1e293b]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* KOTAK 2: KONTROL NON-MANDATORY OPSIONAL */}
            <div className="rounded-xl border border-[#cfe0f5] bg-[#f8fbff] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#1762b5]" />
                  <h3 className="m-0 text-[14px] font-bold text-[#0f294a]">
                    Kotak 2 — Kontrol Non-Mandatory Opsional (Khusus{' '}
                    {activeRiskLib.kodeRisiko})
                  </h3>
                </div>
                <span className="font-mono-num text-[11.5px] font-semibold text-[#475569]">
                  {
                    activeDraft.nonMandatoryControls.filter((c) => c.checked)
                      .length
                  }{' '}
                  / {activeDraft.nonMandatoryControls.length} opsi dipilih
                </span>
              </div>

              <div className="space-y-2.5">
                {activeDraft.nonMandatoryControls.map((nm, idx) => (
                  <div
                    key={nm.nama}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      nm.checked
                        ? 'border-[#1762b5] bg-white'
                        : 'border-[#dce5f0] bg-white/80'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={nm.checked}
                        onChange={(e) =>
                          updateNonMandatory(idx, { checked: e.target.checked })
                        }
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#1762b5]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-bold text-[#0f294a]">
                          {idx + 1}. {nm.nama}
                        </div>
                        <div className="mt-0.5 text-[11.5px] text-[#137a45]">
                          Saran Bukti Dukung: {nm.buktiDukung}
                        </div>
                      </div>
                    </label>

                    {nm.checked && (
                      <div className="mt-2.5 pl-7">
                        <input
                          type="text"
                          value={nm.tautanBukti}
                          onChange={(e) =>
                            updateNonMandatory(idx, {
                              tautanBukti: e.target.value,
                            })
                          }
                          placeholder={`Masukkan tautan / keterangan ${nm.buktiDukung}...`}
                          className="h-[36px] w-full rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 text-[12.5px] text-[#1e293b]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BAGIAN D: PENILAIAN RISIKO RESIDUAL */}
          <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
                  D
                </span>
                <div>
                  <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                    Bagian D — Penilaian Risiko Residual (Setelah Kontrol Berjalan)
                  </h2>
                  <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                    Evaluasi sisa Probabilitas (1–5) dan Dampak (1–5) setelah
                    Kontrol Mandatory &amp; Non-Mandatory diterapkan.
                  </p>
                </div>
              </div>
              <span
                className={`text-[12px] font-bold ${
                  isPartDFilled ? 'text-[#137a45]' : 'text-[#64748b]'
                }`}
              >
                {isPartDFilled ? 'Terisi' : 'Belum Lengkap'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 max-lg:grid-cols-1">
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
                        e.target.value === '' ? '' : Number(e.target.value),
                    }))
                  }
                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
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
                        e.target.value === '' ? '' : Number(e.target.value),
                    }))
                  }
                  className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                >
                  <option value="">-- Pilih Level Dampak --</option>
                  {IMPACT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                    Skor Residual (Matriks 5×5)
                  </div>
                  <div className="font-mono-num mt-0.5 text-[22px] font-extrabold text-[#0f294a]">
                    {residualScore !== null ? `${residualScore} / 25` : '—'}
                  </div>
                </div>
                <span
                  className={`rounded-lg border px-3 py-1 text-[12px] font-bold ${getCategoryBadgeClass(
                    residualCategory
                  )}`}
                >
                  {getCategoryDisplayLabel(residualCategory)}
                </span>
              </div>
            </div>

            {inherentScore !== null && residualScore !== null && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-4 py-2.5 text-[12.5px]">
                <span className="text-[#475569]">
                  Perbandingan Penurunan Risiko:{' '}
                  <b className="font-mono-num text-[#0f294a]">
                    Inherent {inherentScore} ({getCategoryDisplayLabel(inherentCategory)})
                  </b>{' '}
                  →{' '}
                  <b className="font-mono-num text-[#137a45]">
                    Residual {residualScore} ({getCategoryDisplayLabel(residualCategory)})
                  </b>
                </span>
                <span className="font-mono-num font-bold text-[#1762b5]">
                  Selisih: {inherentScore - residualScore >= 0 ? `-${inherentScore - residualScore}` : `+${Math.abs(inherentScore - residualScore)}`} poin
                </span>
              </div>
            )}
          </section>

          {/* Tambah Risiko Berikutnya & Simpan */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-white p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {unselectedRisks.length > 0 && (
                <>
                  <select
                    value={nextRiskPickerValue}
                    onChange={(e) => setNextRiskPickerValue(e.target.value)}
                    aria-label="Tambah cepat risiko berikutnya"
                    className="h-[40px] max-w-[340px] rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 text-[12.5px] text-[#1e293b]"
                  >
                    <option value="">
                      + Lanjut ke Risiko Slot Ke-{selectedRiskCodes.length + 1}...
                    </option>
                    {unselectedRisks.map((r) => (
                      <option key={r.kodeRisiko} value={r.kodeRisiko}>
                        [{r.kodeRisiko}] {r.peristiwaRisiko}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!nextRiskPickerValue}
                    onClick={() => handleAddOrFocusRisk(nextRiskPickerValue, true)}
                    className="inline-flex h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-[#1762b5] bg-white px-3.5 text-[12.5px] font-semibold text-[#1762b5] hover:bg-[#f0f6fc] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Tambah &amp; Isi</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="h-[40px] cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 text-[13px] font-semibold text-[#334155] hover:bg-[#f8fafc]"
              >
                Kembali ke Dashboard
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#198754] bg-[#198754] px-5 text-[13px] font-bold text-white transition-colors hover:bg-[#157347]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Simpan Penilaian Risiko ({selectedRiskCodes.length})</span>
              </button>
            </div>
          </div>
        </>
      )}

      <RiskLibraryModal
        open={libraryOpen}
        riskLibrary={riskLibrary}
        initialRiskCode={activeRiskCode || activeLibraryItems[0]?.kodeRisiko}
        onClose={() => setLibraryOpen(false)}
        onSelectRisk={(code) => handleAddOrFocusRisk(code, true)}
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
