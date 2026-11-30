import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Plus,
  Settings2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_UPG2_SATKER_ID,
  getMatrixRiskCategory,
  getParentUpg2Satker,
  IMPACT_OPTIONS,
  isRiskAssessmentComplete,
  isValidHttpsUrl,
  MASTER_SATKER_LIST,
  MIN_REQUIRED_RISKS,
  MONEV_ACTIVITIES,
  PROBABILITY_OPTIONS,
  RISK_CONTROL_LIBRARY,
  UPG_LEVELS,
  UPG_TINGKAT_2_LIST,
} from '../../data/ppgData';
import {
  ControlAssessmentEntry,
  ControlEffectivenessClaim,
  MasterSatker,
  QuarterPeriod,
  RiskActivityMode,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  UpgLevel,
  UserRole,
} from '../../types/upg';
import { RiskLibraryModal } from '../RiskLibraryModal';
import {
  getCategoryBadgeClass,
  RiskMatrixConfigModal,
} from '../RiskMatrixConfigModal';

interface PenilaianRisikoPageProps {
  year: string;
  userRole: UserRole;
  activeSatkerId?: string;
  activeUpg2Id?: string;
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  initialSatkerUniqueId?: string | null;
  initialRiskCode?: string | null;
  riskActivityMode: RiskActivityMode;
  riskMonitoringQuarter: QuarterPeriod;
  onChangeRiskActivityMode: (mode: RiskActivityMode) => void;
  onChangeRiskMonitoringQuarter: (quarter: QuarterPeriod) => void;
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

const YEAR_OPTIONS = ['2025', '2026', '2027'];

const AVAILABLE_CONTROL_OPTIONS: string[] = Array.from(
  new Set([
    ...RISK_CONTROL_LIBRARY.flatMap((r) => r.mandatoryControls),
    ...MONEV_ACTIVITIES.map((a) => a.name),
  ])
);

const CUSTOM_CONTROL_VALUE = '__CUSTOM__';
const MIN_SELECTED_RISKS = MIN_REQUIRED_RISKS;

function normalizeControlName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().toLowerCase();
}

interface RiskDraft {
  controls: ControlAssessmentEntry[];
  inherentProb: number | '';
  inherentImpact: number | '';
  residualProb: number | '';
  residualImpact: number | '';
}

function createEmptyRiskDraft(): RiskDraft {
  return {
    controls: [],
    inherentProb: '',
    inherentImpact: '',
    residualProb: '',
    residualImpact: '',
  };
}

function createEmptyControlEntry(
  controlName: string,
  defaultYear: string,
  defaultPeriod: QuarterPeriod = 'Triwulan I'
): ControlAssessmentEntry {
  return {
    controlName,
    klaimEfektivitas: 'Belum Dinilai',
    buktiKlaim: '',
    catatanKlaim: '',
    tahun: YEAR_OPTIONS.includes(defaultYear) ? defaultYear : '2026',
    periode: defaultPeriod,
  };
}

export function PenilaianRisikoPage({
  year,
  userRole,
  activeSatkerId,
  activeUpg2Id,
  assessments,
  riskMatrix,
  initialSatkerUniqueId,
  initialRiskCode,
  riskActivityMode,
  riskMonitoringQuarter,
  onChangeRiskActivityMode,
  onChangeRiskMonitoringQuarter,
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

  const canEdit = true;
  const canConfigMatrix =
    userRole === 'Evaluator (UPG Tingkat 2)' ||
    userRole === 'Evaluator (UPG Pusat)';
  const canReturnToDashboard = true;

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

  const buildDraftFromSaved = (
    satkerId: string,
    riskCode: string
  ): RiskDraft => {
    const existing = assessments.find(
      (a) => a.satkerUniqueId === satkerId && a.kodeRisiko === riskCode
    );
    if (existing) {
      return {
        controls: existing.controls.map((c) => ({ ...c })),
        inherentProb: existing.inherentProb,
        inherentImpact: existing.inherentImpact,
        residualProb: existing.residualProb,
        residualImpact: existing.residualImpact,
      };
    }
    return createEmptyRiskDraft();
  };

  const [selectedRiskCodes, setSelectedRiskCodes] = useState<string[]>(() => {
    if (initialRiskCode) return [initialRiskCode];
    const saved = assessments
      .filter((a) => a.satkerUniqueId === activeSatker.uniqueId)
      .map((a) => a.kodeRisiko);
    return saved.length > 0 ? saved : [];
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
  const [riskDrafts, setRiskDrafts] = useState<Record<string, RiskDraft>>(
    () => {
      const initCodes = initialRiskCode
        ? [initialRiskCode]
        : assessments
            .filter((a) => a.satkerUniqueId === activeSatker.uniqueId)
            .map((a) => a.kodeRisiko);
      const map: Record<string, RiskDraft> = {};
      initCodes.forEach((code) => {
        map[code] = buildDraftFromSaved(activeSatker.uniqueId, code);
      });
      return map;
    }
  );

  const [selectedControlOption, setSelectedControlOption] =
    useState<string>('');
  const [customControlName, setCustomControlName] = useState<string>('');
  const [controlPickerError, setControlPickerError] = useState<string | null>(
    null
  );

  const [errors, setErrors] = useState<string[]>([]);
  const [saveBanner, setSaveBanner] = useState<{
    type: 'success' | 'warning';
    text: string;
  } | null>(null);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [matrixModalOpen, setMatrixModalOpen] = useState(false);
  const [showKabawasInfo, setShowKabawasInfo] = useState(false);

  const hasMetMinRisks = selectedRiskCodes.length >= MIN_SELECTED_RISKS;

  // Reset drafts & selected risks when switching satker or launched from Dashboard Edit
  useEffect(() => {
    const existingForSat = assessments.filter(
      (a) => a.satkerUniqueId === activeSatker.uniqueId
    );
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

    const nextDrafts: Record<string, RiskDraft> = {};
    nextCodes.forEach((code) => {
      const existing = existingForSat.find((a) => a.kodeRisiko === code);
      nextDrafts[code] = existing
        ? {
            controls: existing.controls.map((c) => ({ ...c })),
            inherentProb: existing.inherentProb,
            inherentImpact: existing.inherentImpact,
            residualProb: existing.residualProb,
            residualImpact: existing.residualImpact,
          }
        : createEmptyRiskDraft();
    });

    setSelectedRiskCodes(nextCodes);
    setActiveRiskCode(nextActive);
    setRiskDrafts(nextDrafts);
    setRiskPickerValue('');
    setNextRiskPickerValue('');
    setSelectedControlOption('');
    setCustomControlName('');
    setControlPickerError(null);
    setErrors([]);
  }, [activeSatker.uniqueId, initialRiskCode]);

  const activeRiskLib =
    RISK_CONTROL_LIBRARY.find((r) => r.kodeRisiko === activeRiskCode) ?? null;

  const activeDraft: RiskDraft =
    (activeRiskCode && riskDrafts[activeRiskCode]) || createEmptyRiskDraft();
  const controls = activeDraft.controls;
  const inherentProb = activeDraft.inherentProb;
  const inherentImpact = activeDraft.inherentImpact;
  const residualProb = activeDraft.residualProb;
  const residualImpact = activeDraft.residualImpact;

  const updateActiveDraft = (updater: (prev: RiskDraft) => RiskDraft) => {
    if (!activeRiskCode) return;
    setRiskDrafts((prev) => {
      const current = prev[activeRiskCode] ?? createEmptyRiskDraft();
      return {
        ...prev,
        [activeRiskCode]: updater(current),
      };
    });
  };

  const setInherentProb = (val: number | '') => {
    updateActiveDraft((d) => ({ ...d, inherentProb: val }));
  };
  const setInherentImpact = (val: number | '') => {
    updateActiveDraft((d) => ({ ...d, inherentImpact: val }));
  };
  const setResidualProb = (val: number | '') => {
    updateActiveDraft((d) => ({ ...d, residualProb: val }));
  };
  const setResidualImpact = (val: number | '') => {
    updateActiveDraft((d) => ({ ...d, residualImpact: val }));
  };

  const handleAddOrFocusRisk = (riskCode: string, scrollToActive = false) => {
    if (!riskCode) return;
    if (!selectedRiskCodes.includes(riskCode)) {
      setSelectedRiskCodes((prev) => [...prev, riskCode]);
      setRiskDrafts((prev) => ({
        ...prev,
        [riskCode]:
          prev[riskCode] ?? buildDraftFromSaved(activeSatker.uniqueId, riskCode),
      }));
    }
    setActiveRiskCode(riskCode);
    setRiskPickerValue('');
    setNextRiskPickerValue('');
    setSelectedControlOption('');
    setCustomControlName('');
    setControlPickerError(null);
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
    if (activeRiskCode === riskCode) {
      setActiveRiskCode(nextCodes[0] ?? '');
    }
    setSelectedControlOption('');
    setCustomControlName('');
    setControlPickerError(null);
    setSaveBanner(null);
  };

  const controlOwnerRiskMap = new Map<string, string>();
  selectedRiskCodes.forEach((code) => {
    const draft = riskDrafts[code];
    if (!draft) return;
    draft.controls.forEach((c) => {
      const normalized = normalizeControlName(c.controlName);
      if (normalized && !controlOwnerRiskMap.has(normalized)) {
        controlOwnerRiskMap.set(normalized, code);
      }
    });
  });

  const findControlOwnerRisk = (name: string): string | null => {
    const normalized = normalizeControlName(name);
    if (!normalized) return null;
    return controlOwnerRiskMap.get(normalized) ?? null;
  };

  const remainingControlOptions = AVAILABLE_CONTROL_OPTIONS.filter(
    (ctrlName) => findControlOwnerRisk(ctrlName) === null
  );

  const handleAddControl = () => {
    if (!activeRiskCode) return;
    const rawName = (
      selectedControlOption === CUSTOM_CONTROL_VALUE
        ? customControlName
        : selectedControlOption
    )
      .replace(/\s+/g, ' ')
      .trim();

    if (!rawName) {
      setControlPickerError(
        selectedControlOption === CUSTOM_CONTROL_VALUE
          ? 'Ketik nama kontrol terlebih dahulu sebelum menambahkan.'
          : 'Pilih kontrol terlebih dahulu sebelum menambahkan.'
      );
      return;
    }

    const ownerRisk = findControlOwnerRisk(rawName);
    if (ownerRisk) {
      setControlPickerError(
        ownerRisk === activeRiskCode
          ? `Kontrol "${rawName}" sudah dipilih pada risiko ini dan tidak dapat ditambahkan dua kali.`
          : `Kontrol "${rawName}" sudah dipilih pada risiko ${ownerRisk} dan tidak dapat dipilih lagi.`
      );
      return;
    }

    const defaultQuarter: QuarterPeriod =
      isEvaluatorRole && riskActivityMode === 'Monitoring'
        ? riskMonitoringQuarter
        : 'Triwulan I';

    updateActiveDraft((d) => ({
      ...d,
      controls: [
        ...d.controls,
        createEmptyControlEntry(rawName, year, defaultQuarter),
      ],
    }));
    setSelectedControlOption('');
    setCustomControlName('');
    setControlPickerError(null);
    setSaveBanner(null);
  };

  const handleRemoveControl = (index: number) => {
    updateActiveDraft((d) => ({
      ...d,
      controls: d.controls.filter((_, idx) => idx !== index),
    }));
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

  const validateAndBuildRecords = (): RiskAssessmentRecord[] | null => {
    const validationErrors: string[] = [];

    if (selectedRiskCodes.length === 0) {
      validationErrors.push(
        `Bagian A: Pilih minimal 1 Risiko Gratifikasi terlebih dahulu sebelum menyimpan.`
      );
      setErrors(validationErrors);
      setSaveBanner(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return null;
    }

    const builtRecords: RiskAssessmentRecord[] = [];
    const nowIso = new Date().toISOString();

    selectedRiskCodes.forEach((code) => {
      const riskLib = RISK_CONTROL_LIBRARY.find((r) => r.kodeRisiko === code);
      const draft = riskDrafts[code] ?? createEmptyRiskDraft();
      const prefix = `[${code}]`;

      if (!riskLib) return;

      if (draft.inherentProb === '' || draft.inherentImpact === '') {
        validationErrors.push(
          `${prefix} Bagian B: Probabilitas Inherent dan Dampak Inherent wajib dipilih.`
        );
      }

      if (draft.controls.length === 0) {
        validationErrors.push(
          `${prefix} Bagian C: Minimal 1 Kontrol Berjalan wajib dipilih dan ditambahkan.`
        );
      }

      draft.controls.forEach((ctrl, i) => {
        const label = `${prefix} Bagian C (Kontrol #${i + 1}: ${ctrl.controlName})`;
        if (!ctrl.buktiKlaim.trim()) {
          validationErrors.push(`${label}: Bukti Klaim wajib diisi.`);
        } else if (!isValidHttpsUrl(ctrl.buktiKlaim)) {
          validationErrors.push(
            `${label}: Bukti Klaim harus berupa tautan URL dengan format https:// yang valid.`
          );
        }
        if (!ctrl.catatanKlaim.trim()) {
          validationErrors.push(`${label}: Catatan Klaim wajib diisi.`);
        }
        if (!ctrl.tahun) {
          validationErrors.push(`${label}: Tahun Pelaksanaan wajib dipilih.`);
        }
        if (!ctrl.periode) {
          validationErrors.push(`${label}: Periode Pelaksanaan wajib dipilih.`);
        }
      });

      if (draft.residualProb === '' || draft.residualImpact === '') {
        validationErrors.push(
          `${prefix} Bagian D: Probabilitas Residual dan Dampak Residual wajib dipilih.`
        );
      }

      builtRecords.push({
        id: `${activeSatker.uniqueId}::${riskLib.kodeRisiko}`,
        satkerUniqueId: activeSatker.uniqueId,
        upgLevel: activeSatker.upgLevel,
        kodeSatker: activeSatker.kodeSatker,
        namaSatker: activeSatker.namaSatker,
        kodeRisiko: riskLib.kodeRisiko,
        pernyataanRisiko: riskLib.pernyataanRisiko,
        controls: draft.controls.map((c) => ({
          ...c,
          buktiKlaim: c.buktiKlaim.trim(),
        })),
        inherentProb: draft.inherentProb,
        inherentImpact: draft.inherentImpact,
        residualProb: draft.residualProb,
        residualImpact: draft.residualImpact,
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
    if (!canEdit) return;
    const records = validateAndBuildRecords();
    if (!records || records.length === 0) return;

    onSaveSatkerAssessments(activeSatker.uniqueId, records);
    setErrors([]);

    const allControlsEvaluated = records.every(isRiskAssessmentComplete);
    const hasMinRisks = records.length >= MIN_SELECTED_RISKS;
    const allComplete = hasMinRisks && allControlsEvaluated;
    const codeList = records.map((r) => r.kodeRisiko).join(', ');
    const remainingNeeded = Math.max(0, MIN_SELECTED_RISKS - records.length);

    setSaveBanner({
      type: allComplete ? 'success' : 'warning',
      text: allComplete
        ? `${records.length} penilaian risiko (${codeList}) untuk [${activeSatker.upgLevel}] ${activeSatker.namaSatker} berhasil disimpan. Status satker tercatat: SELESAI. Data tetap dapat diedit dan disimpan ulang kapan saja.`
        : !hasMinRisks
          ? `${records.length} penilaian risiko (${codeList}) berhasil disimpan sementara. Tambahkan dan isi ${remainingNeeded} risiko lagi (hingga minimal ${MIN_SELECTED_RISKS} risiko) agar status satker menjadi SELESAI.`
          : `${records.length} penilaian risiko (${codeList}) tersimpan, namun masih ada klaim kontrol berstatus "Belum Dinilai". Lengkapi seluruh klaim efektivitas agar status menjadi SELESAI. Anda tetap dapat mengedit dan menyimpan ulang kapan saja.`,
    });
  };

  const handleCancel = () => {
    setErrors([]);
    setSaveBanner(null);
    if (canReturnToDashboard) {
      onNavigateDashboard();
    } else {
      setSelectedRiskCodes([]);
      setActiveRiskCode('');
    }
  };

  const inherentCategory = getMatrixRiskCategory(
    riskMatrix,
    inherentProb,
    inherentImpact
  );
  const residualCategory = getMatrixRiskCategory(
    riskMatrix,
    residualProb,
    residualImpact
  );

  const satkerSavedRisks = assessments.filter(
    (a) => a.satkerUniqueId === activeSatker.uniqueId
  );

  const unselectedRisks = RISK_CONTROL_LIBRARY.filter(
    (r) => !selectedRiskCodes.includes(r.kodeRisiko)
  );

  const isActivePartBFilled = inherentProb !== '' && inherentImpact !== '';
  const isActivePartCFilled =
    controls.length > 0 &&
    controls.every(
      (c) =>
        isValidHttpsUrl(c.buktiKlaim) &&
        c.catatanKlaim.trim().length > 0 &&
        c.tahun.trim().length > 0 &&
        c.periode.trim().length > 0
    );
  const isActivePartDFilled = residualProb !== '' && residualImpact !== '';

  return (
    <div className="space-y-4">
      {isEvaluatorRole && (
        <section
          aria-label="Keterangan status monitoring atau evaluasi mandiri"
          className={`rounded-xl border px-5 py-4 shadow-[0_1px_3px_rgba(15,41,74,0.04)] ${
            riskActivityMode === 'Monitoring'
              ? 'border-[#b9dcf2] bg-[#f3f9fe]'
              : 'border-[#b7e2cb] bg-[#f4fbf7]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div
                className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  riskActivityMode === 'Monitoring'
                    ? 'bg-[#dff0fc] text-[#1762b5]'
                    : 'bg-[#dff3e7] text-[#157347]'
                }`}
              >
                {riskActivityMode === 'Monitoring' ? (
                  <Activity className="h-5 w-5" />
                ) : (
                  <ClipboardCheck className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                      riskActivityMode === 'Monitoring'
                        ? 'bg-[#1762b5] text-white'
                        : 'bg-[#198754] text-white'
                    }`}
                  >
                    {riskActivityMode === 'Monitoring'
                      ? `Sedang Monitoring · ${riskMonitoringQuarter}`
                      : 'Sedang Evaluasi Mandiri'}
                  </span>
                  <span className="rounded-md border border-[#cbd5e1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                    {userRole}
                  </span>
                </div>
                <p className="m-0 mt-1.5 text-[13px] font-medium text-[#1e293b]">
                  {riskActivityMode === 'Monitoring' ? (
                    <>
                      Keterangan: Anda sedang melaksanakan{' '}
                      <b className="text-[#1762b5]">Monitoring</b> Penilaian
                      Risiko Gratifikasi untuk periode{' '}
                      <b className="text-[#0f294a]">{riskMonitoringQuarter}</b>{' '}
                      (Tahun {year}).
                    </>
                  ) : (
                    <>
                      Keterangan: Anda sedang melaksanakan{' '}
                      <b className="text-[#157347]">Evaluasi Mandiri</b>{' '}
                      Penilaian Risiko Gratifikasi Tahun {year}.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white p-1">
                <button
                  type="button"
                  onClick={() => onChangeRiskActivityMode('Monitoring')}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${
                    riskActivityMode === 'Monitoring'
                      ? 'bg-[#1762b5] text-white shadow-2xs'
                      : 'text-[#475569] hover:bg-[#f1f5f9]'
                  }`}
                >
                  Monitoring
                </button>
                <button
                  type="button"
                  onClick={() => onChangeRiskActivityMode('Evaluasi Mandiri')}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${
                    riskActivityMode === 'Evaluasi Mandiri'
                      ? 'bg-[#198754] text-white shadow-2xs'
                      : 'text-[#475569] hover:bg-[#f1f5f9]'
                  }`}
                >
                  Evaluasi Mandiri
                </button>
              </div>

              {riskActivityMode === 'Monitoring' && (
                <label className="flex items-center gap-2 text-[12px] font-bold text-[#334155]">
                  <span>Triwulan yang Dimonitor:</span>
                  <select
                    value={riskMonitoringQuarter}
                    onChange={(e) =>
                      onChangeRiskMonitoringQuarter(
                        e.target.value as QuarterPeriod
                      )
                    }
                    aria-label="Pilih triwulan yang dimonitor"
                    className="h-[36px] rounded-lg border border-[#9ec2eb] bg-white px-3 text-[12.5px] font-bold text-[#0f294a] focus:outline-none"
                  >
                    {PERIOD_OPTIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>
        </section>
      )}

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
            <span>Mohon perbaiki isian berikut sebelum menyimpan:</span>
          </div>
          <ul className="m-0 list-disc pl-5 space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* BAGIAN A: PEMILIHAN RISIKO GRATIFIKASI */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#e8eef5] pb-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              A
            </span>
            <div>
              <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Pemilihan Risiko Gratifikasi
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Pilih dan isi risiko satu per satu hingga minimal{' '}
                <b>{MIN_SELECTED_RISKS} risiko gratifikasi</b>. Pilih 1 risiko
                di bawah ini lalu klik <b>Tambah Risiko</b> untuk langsung
                mengisi Bagian B, C, dan D, kemudian lanjutkan ke risiko
                berikutnya.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-lg px-2.5 py-1 text-[11.5px] font-bold ${
                selectedRiskCodes.length >= MIN_SELECTED_RISKS
                  ? 'bg-[#e3f5eb] text-[#137a45]'
                  : 'bg-[#fff2d8] text-[#9a6500]'
              }`}
            >
              Dipilih: {selectedRiskCodes.length} / min. {MIN_SELECTED_RISKS}{' '}
              risiko
            </span>
            <span className="rounded-lg bg-[#e7f0fc] px-2.5 py-1 text-[11.5px] font-bold text-[#1762b5]">
              {activeSatker.upgLevel} · {activeSatker.namaSatker}
            </span>
            {activeParentUpg2 && (
              <span className="rounded-lg border border-[#cfe0f5] bg-[#f8fbff] px-2.5 py-1 text-[11.5px] font-semibold text-[#0f294a]">
                Induk: {activeParentUpg2.namaSatker}
              </span>
            )}
          </div>
        </div>

        {isEvaluatorRole && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-3">
            <div className="text-[12.5px] text-[#475569]">
              <span className="font-bold text-[#0f294a]">
                Satuan Kerja yang Dinilai
              </span>
              {activeParentUpg2 ? (
                <span className="ml-2 text-[12px] text-[#64748b]">
                  (Di bawah <b>{activeParentUpg2.namaSatker}</b> ·{' '}
                  {activeSatker.wilayah})
                </span>
              ) : activeSatker.wilayah ? (
                <span className="ml-2 text-[12px] text-[#64748b]">
                  ({activeSatker.wilayah})
                </span>
              ) : null}
            </div>

            <select
              value={activeSatker.uniqueId}
              onChange={(e) => {
                setSelectedEvaluatorSatkerId(e.target.value);
                setSaveBanner(null);
                setErrors([]);
              }}
              aria-label="Pilih satker yang akan diisi atau dinilai"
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

        {/* Bar Progres Syarat Minimal 10 Risiko */}
        <div className="mb-4 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
            <span className="font-semibold text-[#45566c]">
              Progres Pengisian Risiko (Minimal {MIN_SELECTED_RISKS} Risiko)
            </span>
            <div className="flex items-center gap-1.5">
              <span
                className={`font-bold ${
                  hasMetMinRisks ? 'text-[#137a45]' : 'text-[#9a6500]'
                }`}
              >
                {hasMetMinRisks
                  ? `Minimal ${MIN_SELECTED_RISKS} risiko terpenuhi`
                  : `Kurang ${MIN_SELECTED_RISKS - selectedRiskCodes.length} risiko lagi`}
              </span>
              <button
                type="button"
                onClick={() => setShowKabawasInfo((prev) => !prev)}
                aria-label="Lihat dasar ketentuan minimal 10 risiko"
                aria-expanded={showKabawasInfo}
                title="Klik untuk melihat dasar ketentuan"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-[#d99116] bg-[#fff8e8] text-[11px] font-extrabold leading-none text-[#9a6500] hover:bg-[#ffe8b3]"
              >
                !
              </button>
            </div>
          </div>

          {showKabawasInfo && (
            <div className="mb-2 flex items-center gap-1.5 rounded border border-[#f0d79d] bg-[#fff8e8] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#785716]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#d99116]" />
              <span>Berdasarkan Putusan Kabawas</span>
            </div>
          )}

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                hasMetMinRisks ? 'bg-[#198754]' : 'bg-[#d99116]'
              }`}
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (selectedRiskCodes.length / MIN_SELECTED_RISKS) * 100
                  )
                )}%`,
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[280px] flex-1 flex flex-col gap-1.5">
            <label className="text-[12px] font-bold text-[#475569]">
              Pilih Risiko Gratifikasi (Risiko ke-
              {selectedRiskCodes.length + 1}){' '}
              <span className="text-[#dc3545]">*</span>
            </label>
            <select
              disabled={!canEdit}
              value={
                unselectedRisks.some((r) => r.kodeRisiko === riskPickerValue)
                  ? riskPickerValue
                  : ''
              }
              onChange={(e) => setRiskPickerValue(e.target.value)}
              className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
            >
              <option value="">
                {unselectedRisks.length === 0
                  ? '-- Semua risiko pustaka sudah dipilih --'
                  : '-- Pilih Risiko Gratifikasi --'}
              </option>
              {unselectedRisks.map((risk) => (
                <option key={risk.kodeRisiko} value={risk.kodeRisiko}>
                  {risk.kodeRisiko} — {risk.pernyataanRisiko}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={!riskPickerValue}
            onClick={() => handleAddOrFocusRisk(riskPickerValue, true)}
            className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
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
            <span>Risk and Control Library</span>
          </button>
        </div>

        {/* Tabel Daftar Risiko yang Dipilih (Rapi & Anti Salah Pilih) */}
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-bold text-[#0f294a]">
              Daftar Risiko yang Dipilih ({selectedRiskCodes.length})
            </span>
            <span className="text-[12px] text-[#64748b]">
              Klik <b>Isi / Edit</b> pada baris risiko untuk berpindah mengisi
              Bagian B, C, dan D
            </span>
          </div>

          {selectedRiskCodes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center text-[13px] text-[#64748b]">
              Belum ada risiko yang dipilih. Pilih <b>1 risiko pertama</b>{' '}
              melalui menu di atas lalu klik <b>Tambah Risiko</b> untuk mulai
              mengisi Bagian B, C, dan D.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#dce5f0]">
              <table className="w-full min-w-[780px] border-collapse">
                <thead>
                  <tr className="bg-[#f1f5f9]">
                    <th className="w-[46px] border-b border-[#e2e8f0] px-3.5 py-2.5 text-left text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      No.
                    </th>
                    <th className="w-[108px] border-b border-[#e2e8f0] px-3.5 py-2.5 text-left text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      Kode
                    </th>
                    <th className="border-b border-[#e2e8f0] px-3.5 py-2.5 text-left text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      Pernyataan Risiko
                    </th>
                    <th className="w-[95px] border-b border-[#e2e8f0] px-3.5 py-2.5 text-center text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      Kontrol
                    </th>
                    <th className="w-[125px] border-b border-[#e2e8f0] px-3.5 py-2.5 text-center text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      Status Isian
                    </th>
                    <th className="w-[175px] border-b border-[#e2e8f0] px-3.5 py-2.5 text-right text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRiskCodes.map((code, idx) => {
                    const riskItem = RISK_CONTROL_LIBRARY.find(
                      (r) => r.kodeRisiko === code
                    );
                    const isActive = code === activeRiskCode;
                    const draft = riskDrafts[code] ?? createEmptyRiskDraft();
                    const ctrlCount = draft.controls.length;
                    const hasScores =
                      draft.inherentProb !== '' &&
                      draft.inherentImpact !== '' &&
                      draft.residualProb !== '' &&
                      draft.residualImpact !== '';
                    const isDraftComplete =
                      ctrlCount > 0 &&
                      hasScores &&
                      draft.controls.every(
                        (c) =>
                          c.klaimEfektivitas !== 'Belum Dinilai' &&
                          isValidHttpsUrl(c.buktiKlaim) &&
                          c.catatanKlaim.trim().length > 0
                      );

                    return (
                      <tr
                        key={code}
                        className={`transition-colors last:[&>td]:border-b-0 ${
                          isActive
                            ? 'bg-[#eef5fd]'
                            : 'bg-white hover:bg-[#fafcff]'
                        }`}
                      >
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 text-[12.5px] font-semibold text-[#52647a] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 whitespace-nowrap">
                          <span
                            className={`font-mono-num rounded px-2 py-0.5 text-[11px] font-bold ${
                              isActive
                                ? 'bg-[#1762b5] text-white'
                                : 'bg-[#e7f0fc] text-[#1762b5]'
                            }`}
                          >
                            {code}
                          </span>
                        </td>
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 text-[12.5px] text-[#243247]">
                          <div className="line-clamp-2 font-medium">
                            {riskItem?.pernyataanRisiko ?? code}
                          </div>
                        </td>
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 text-center text-[12px] whitespace-nowrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              ctrlCount > 0
                                ? 'bg-[#e7f0fc] text-[#1762b5]'
                                : 'bg-[#f1f5f9] text-[#64748b]'
                            }`}
                          >
                            {ctrlCount} kontrol
                          </span>
                        </td>
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isDraftComplete
                                ? 'bg-[#e3f5eb] text-[#137a45]'
                                : 'bg-[#fff2d8] text-[#9a6500]'
                            }`}
                          >
                            {isDraftComplete ? 'Lengkap' : 'Belum Lengkap'}
                          </span>
                        </td>
                        <td className="border-b border-[#e3e8ee] px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAddOrFocusRisk(code, true)}
                              title={`Isi / Edit ${code}`}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                                isActive
                                  ? 'border-[#1762b5] bg-[#1762b5] text-white'
                                  : 'border-[#1762b5] bg-white text-[#1762b5] hover:bg-[#eef5fc]'
                              }`}
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>
                                {isActive ? 'Sedang Diisi' : 'Isi / Edit'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveRisk(code)}
                              title={`Hapus ${code} dari daftar pilihan`}
                              className="inline-flex cursor-pointer items-center justify-center rounded border border-[#f5c2c7] bg-white p-1.5 text-[#b4232c] hover:bg-[#fde8e8]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Banner Risiko yang Sedang Aktif Diisi + Navigasi Sebelumnya/Berikutnya */}
        {activeRiskLib && (
          <div
            ref={activeRiskBannerRef}
            className="mt-4 rounded-xl border border-[#bfd8f5] bg-[#f4f9ff] p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#e2effd] text-[#1762b5]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                      Sedang Mengisi Risiko (
                      {selectedRiskCodes.indexOf(activeRiskLib.kodeRisiko) + 1}{' '}
                      dari {selectedRiskCodes.length}):
                    </span>
                    <span className="font-mono-num rounded-md bg-[#1762b5] px-2 py-0.5 text-[11px] font-bold text-white">
                      {activeRiskLib.kodeRisiko}
                    </span>
                  </div>
                  <div className="text-[13.5px] font-semibold text-[#0f294a]">
                    {activeRiskLib.pernyataanRisiko}
                  </div>
                </div>
              </div>

              {selectedRiskCodes.length > 1 && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={
                      selectedRiskCodes.indexOf(activeRiskLib.kodeRisiko) <= 0
                    }
                    onClick={() => {
                      const idx = selectedRiskCodes.indexOf(
                        activeRiskLib.kodeRisiko
                      );
                      if (idx > 0) handleAddOrFocusRisk(selectedRiskCodes[idx - 1]);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1e293b] transition-colors hover:bg-[#edf2f7] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Sebelumnya</span>
                  </button>
                  <button
                    type="button"
                    disabled={
                      selectedRiskCodes.indexOf(activeRiskLib.kodeRisiko) >=
                      selectedRiskCodes.length - 1
                    }
                    onClick={() => {
                      const idx = selectedRiskCodes.indexOf(
                        activeRiskLib.kodeRisiko
                      );
                      if (idx >= 0 && idx < selectedRiskCodes.length - 1) {
                        handleAddOrFocusRisk(selectedRiskCodes[idx + 1]);
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1e293b] transition-colors hover:bg-[#edf2f7] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Berikutnya</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {!activeRiskLib ? (
        <section className="rounded-xl border border-[#cfe0f5] bg-[#f7faff] p-7 text-center shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#e7f0fc] text-[#1762b5]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h3 className="m-0 text-[15.5px] font-bold text-[#0f294a]">
            Pilih 1 Risiko untuk Mulai Mengisi
          </h3>
          <p className="mx-auto mt-1.5 mb-0 max-w-[560px] text-[13px] text-[#52647a]">
            Pilih salah satu risiko pada <b>Bagian A</b> lalu klik{' '}
            <b>Tambah Risiko</b>. Setelah dipilih, <b>Bagian B (Inherent)</b>,{' '}
            <b>Bagian C (Kontrol Berjalan)</b>, dan <b>Bagian D (Residual)</b>{' '}
            akan langsung terbuka untuk Anda isi hingga selesai sebelum
            melanjutkan ke risiko berikutnya (minimal {MIN_SELECTED_RISKS}{' '}
            risiko).
          </p>
        </section>
      ) : (
        <>
      {/* BAR MATRIKS ANALISIS RISIKO 5X5 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-3 text-[12.5px] text-[#475569]">
        <span>
          Kategori tingkat risiko menggunakan <b>Matriks Analisis Risiko 5×5</b>{' '}
          (5 Kemungkinan × 5 Dampak).
        </span>
        <button
          type="button"
          onClick={() => setMatrixModalOpen(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#9ec2eb] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#1762b5] transition-colors hover:bg-[#eef5fc]"
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>
            {canConfigMatrix
              ? 'Konfigurasi Matriks Risiko (Admin)'
              : 'Lihat Matriks Risiko'}
          </span>
        </button>
      </div>

      {/* BAGIAN B: PENILAIAN RISIKO INHERENT */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              B
            </span>
            <div>
              <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Penilaian Risiko Inherent
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Penilaian risiko <b>sebelum</b> memperhitungkan pengendalian yang
                berjalan.
              </p>
            </div>
          </div>
          {activeRiskLib && (
            <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-1 text-[11px] font-bold text-white">
              {activeRiskLib.kodeRisiko}
            </span>
          )}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3.5 max-md:grid-cols-1">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-[#475569]">
                1. Probabilitas Inherent{' '}
                <span className="text-[#dc3545]">*</span>
              </label>
              <select
                disabled={!canEdit}
                value={inherentProb}
                onChange={(e) =>
                  setInherentProb(e.target.value ? Number(e.target.value) : '')
                }
                className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
              >
                <option value="">-- Pilih Level Probabilitas Inherent --</option>
                {PROBABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-[#475569]">
                2. Dampak Inherent <span className="text-[#dc3545]">*</span>
              </label>
              <select
                disabled={!canEdit}
                value={inherentImpact}
                onChange={(e) =>
                  setInherentImpact(
                    e.target.value ? Number(e.target.value) : ''
                  )
                }
                className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
              >
                <option value="">-- Pilih Level Dampak Inherent --</option>
                {IMPACT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hasil Penilaian Inherent Terpisah */}
          <div className="mt-2 rounded-xl border border-[#dce5f0] bg-[#f7faff] p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
              Hasil Penilaian Inherent
            </div>
            {inherentProb !== '' && inherentImpact !== '' ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12.5px] text-[#1e293b]">
                  Probabilitas: <b>Level {inherentProb}</b> · Dampak:{' '}
                  <b>Level {inherentImpact}</b> · Skor:{' '}
                  <b className="font-mono-num">
                    {Number(inherentProb) * Number(inherentImpact)}
                  </b>
                </div>
                <span
                  className={`rounded-full border px-3 py-0.5 text-[12px] font-bold ${getCategoryBadgeClass(
                    inherentCategory
                  )}`}
                >
                  {inherentCategory}
                </span>
              </div>
            ) : (
              <div className="mt-1 text-[12px] text-[#64748b]">
                Lengkapi Probabilitas dan Dampak Inherent untuk melihat hasil.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BAGIAN C: KONTROL BERJALAN (PILIH MANUAL) */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              C
            </span>
            <div>
              <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Kontrol Berjalan
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Pilih dan tambahkan kontrol berjalan secara manual sesuai
                pengendalian yang diterapkan pada satuan kerja, lalu lengkapi
                klaim efektivitasnya.
              </p>
            </div>
          </div>
          {activeRiskLib && (
            <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-1 text-[11px] font-bold text-white">
              {activeRiskLib.kodeRisiko}
            </span>
          )}
        </div>

        {!activeRiskLib ? (
          <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center text-[13px] text-[#64748b]">
            Pilih risiko pada <b>Bagian A</b> terlebih dahulu untuk memilih dan
            menambahkan Kontrol Berjalan.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Picker Kontrol Manual */}
            <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-[240px] flex-1 flex flex-col gap-1.5">
                  <label className="text-[12px] font-bold text-[#475569]">
                    Pilih Kontrol yang Diterapkan{' '}
                    <span className="text-[#dc3545]">*</span>
                  </label>
                  <select
                    disabled={!canEdit}
                    value={
                      selectedControlOption === CUSTOM_CONTROL_VALUE ||
                      remainingControlOptions.includes(selectedControlOption)
                        ? selectedControlOption
                        : ''
                    }
                    onChange={(e) => {
                      setSelectedControlOption(e.target.value);
                      setControlPickerError(null);
                    }}
                    className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                  >
                    <option value="">
                      {remainingControlOptions.length === 0
                        ? '-- Semua kontrol standar sudah dipilih --'
                        : '-- Pilih Kontrol --'}
                    </option>
                    {remainingControlOptions.map((ctrlName) => (
                      <option key={ctrlName} value={ctrlName}>
                        {ctrlName}
                      </option>
                    ))}
                    <option value={CUSTOM_CONTROL_VALUE}>
                      + Lainnya (Input Manual)...
                    </option>
                  </select>
                </div>

                {selectedControlOption === CUSTOM_CONTROL_VALUE && (
                  <div className="min-w-[240px] flex-1 flex flex-col gap-1.5">
                    <label className="text-[12px] font-bold text-[#475569]">
                      Nama Kontrol Manual{' '}
                      <span className="text-[#dc3545]">*</span>
                    </label>
                    <input
                      type="text"
                      value={customControlName}
                      onChange={(e) => {
                        setCustomControlName(e.target.value);
                        setControlPickerError(null);
                      }}
                      placeholder="Ketik nama kontrol berjalan..."
                      className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    selectedControlOption === '' ||
                    (selectedControlOption === CUSTOM_CONTROL_VALUE &&
                      (!customControlName.trim() ||
                        findControlOwnerRisk(customControlName) !== null))
                  }
                  onClick={handleAddControl}
                  className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Kontrol</span>
                </button>
              </div>

              {selectedControlOption === CUSTOM_CONTROL_VALUE &&
                customControlName.trim().length > 0 &&
                (() => {
                  const ownerRisk = findControlOwnerRisk(customControlName);
                  if (!ownerRisk) return null;
                  return (
                    <div className="mt-2 text-[11.5px] font-medium text-[#dc3545]">
                      {ownerRisk === activeRiskCode
                        ? `Kontrol "${customControlName.trim()}" sudah dipilih pada risiko ini dan tidak dapat ditambahkan dua kali.`
                        : `Kontrol "${customControlName.trim()}" sudah dipilih pada risiko ${ownerRisk} dan tidak dapat dipilih lagi.`}
                    </div>
                  );
                })()}

              {controlPickerError && (
                <div className="mt-2 text-[11.5px] font-medium text-[#dc3545]">
                  {controlPickerError}
                </div>
              )}
            </div>

            {controls.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-6 text-center text-[13px] text-[#64748b]">
                Belum ada kontrol yang dipilih. Silakan pilih kontrol pada menu
                di atas lalu klik <b>Tambah Kontrol</b>.
              </div>
            ) : (
              controls.map((ctrl, idx) => {
                const urlInvalid =
                  ctrl.buktiKlaim.trim().length > 0 &&
                  !isValidHttpsUrl(ctrl.buktiKlaim);
                return (
                  <div
                    key={ctrl.controlName}
                    className="rounded-xl border border-[#dce5f0] bg-[#f9fbfd] p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#1762b5] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Kontrol #{idx + 1}
                        </span>
                        <span className="text-[14px] font-bold text-[#0f294a]">
                          {ctrl.controlName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveControl(idx)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#f5c2c7] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#b4232c] transition-colors hover:bg-[#fde8e8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-3 max-md:grid-cols-1">
                      {/* 1. Klaim Efektivitas Kontrol */}
                      <div className="col-span-4 max-md:col-span-1 flex flex-col gap-1.5">
                        <label className="text-[12px] font-bold text-[#475569]">
                          1. Klaim Efektivitas Kontrol{' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <select
                          disabled={!canEdit}
                          value={ctrl.klaimEfektivitas}
                          onChange={(e) =>
                            updateControl(idx, {
                              klaimEfektivitas: e.target
                                .value as ControlEffectivenessClaim,
                            })
                          }
                          className="rounded border border-[#cfd9e4] bg-white px-2.5 py-2 text-[13px] text-[#243247] disabled:bg-[#f4f7fa]"
                        >
                          {CLAIM_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 4. Tahun Pelaksanaan */}
                      <div className="col-span-4 max-md:col-span-1 flex flex-col gap-1">
                        <label className="text-[12px] font-bold text-[#536477]">
                          4. Tahun Pelaksanaan{' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <select
                          disabled={!canEdit}
                          value={ctrl.tahun}
                          onChange={(e) =>
                            updateControl(idx, { tahun: e.target.value })
                          }
                          className="rounded border border-[#cfd9e4] bg-white px-2.5 py-2 text-[13px] text-[#243247] disabled:bg-[#f4f7fa]"
                        >
                          {YEAR_OPTIONS.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 5. Periode Pelaksanaan */}
                      <div className="col-span-4 max-md:col-span-1 flex flex-col gap-1">
                        <label className="text-[12px] font-bold text-[#536477]">
                          5. Periode Pelaksanaan{' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <select
                          disabled={!canEdit}
                          value={ctrl.periode}
                          onChange={(e) =>
                            updateControl(idx, {
                              periode: e.target.value as QuarterPeriod,
                            })
                          }
                          className="rounded border border-[#cfd9e4] bg-white px-2.5 py-2 text-[13px] text-[#243247] disabled:bg-[#f4f7fa]"
                        >
                          {PERIOD_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* 2. Bukti Klaim */}
                      <div className="col-span-12 max-md:col-span-1 flex flex-col gap-1.5">
                        <label className="text-[12px] font-bold text-[#475569]">
                          2. Bukti Klaim (Tautan URL HTTPS){' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            disabled={!canEdit}
                            value={ctrl.buktiKlaim}
                            onChange={(e) =>
                              updateControl(idx, { buktiKlaim: e.target.value })
                            }
                            placeholder="https://drive.mahkamahagung.go.id/bukti-kontrol"
                            className={`flex-1 rounded-lg border px-3 py-2 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9] ${
                              urlInvalid
                                ? 'border-[#dc3545] bg-[#fff5f5]'
                                : 'border-[#cbd5e1] bg-white'
                            }`}
                          />
                          {isValidHttpsUrl(ctrl.buktiKlaim) && (
                            <a
                              href={ctrl.buktiKlaim.trim()}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#08a9c4] bg-white px-3 py-2 text-[12px] font-semibold text-[#0796b0] transition-colors hover:bg-[#f0fbfd]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Buka</span>
                            </a>
                          )}
                        </div>
                        {urlInvalid && (
                          <span className="text-[11px] font-medium text-[#dc3545]">
                            Format URL tidak valid. Wajib menggunakan tautan
                            HTTPS (contoh: https://...).
                          </span>
                        )}
                      </div>

                      {/* 3. Catatan Klaim */}
                      <div className="col-span-12 max-md:col-span-1 flex flex-col gap-1.5">
                        <label className="text-[12px] font-bold text-[#475569]">
                          3. Catatan Klaim{' '}
                          <span className="text-[#dc3545]">*</span>
                        </label>
                        <textarea
                          disabled={!canEdit}
                          value={ctrl.catatanKlaim}
                          onChange={(e) =>
                            updateControl(idx, { catatanKlaim: e.target.value })
                          }
                          placeholder="Jelaskan pelaksanaan kontrol dan dasar klaim efektivitasnya..."
                          className="min-h-[75px] resize-y rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* BAGIAN D: PENILAIAN RISIKO RESIDUAL */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              D
            </span>
            <div>
              <h2 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Penilaian Risiko Residual
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Penilaian risiko <b>setelah</b> memperhitungkan pengendalian yang
                berjalan.
              </p>
            </div>
          </div>
          {activeRiskLib && (
            <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-1 text-[11px] font-bold text-white">
              {activeRiskLib.kodeRisiko}
            </span>
          )}
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3.5 max-md:grid-cols-1">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-[#475569]">
                1. Probabilitas Residual{' '}
                <span className="text-[#dc3545]">*</span>
              </label>
              <select
                disabled={!canEdit}
                value={residualProb}
                onChange={(e) =>
                  setResidualProb(e.target.value ? Number(e.target.value) : '')
                }
                className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
              >
                <option value="">-- Pilih Level Probabilitas Residual --</option>
                {PROBABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-[#475569]">
                2. Dampak Residual <span className="text-[#dc3545]">*</span>
              </label>
              <select
                disabled={!canEdit}
                value={residualImpact}
                onChange={(e) =>
                  setResidualImpact(
                    e.target.value ? Number(e.target.value) : ''
                  )
                }
                className="h-[40px] rounded-lg border border-[#cbd5e1] bg-white px-3 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9]"
              >
                <option value="">-- Pilih Level Dampak Residual --</option>
                {IMPACT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Hasil Penilaian Residual Terpisah */}
          <div className="mt-2 rounded-xl border border-[#dce5f0] bg-[#f7faff] p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
              Hasil Penilaian Residual
            </div>
            {residualProb !== '' && residualImpact !== '' ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12.5px] text-[#1e293b]">
                  Probabilitas: <b>Level {residualProb}</b> · Dampak:{' '}
                  <b>Level {residualImpact}</b> · Skor:{' '}
                  <b className="font-mono-num">
                    {Number(residualProb) * Number(residualImpact)}
                  </b>
                </div>
                <span
                  className={`rounded-full border px-3 py-0.5 text-[12px] font-bold ${getCategoryBadgeClass(
                    residualCategory
                  )}`}
                >
                  {residualCategory}
                </span>
              </div>
            ) : (
              <div className="mt-1 text-[12px] text-[#64748b]">
                Lengkapi Probabilitas dan Dampak Residual untuk melihat hasil.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* LANJUT PILIH RISIKO BERIKUTNYA (SETELAH BAGIAN D) */}
      <section className="rounded-xl border border-[#bfd8f5] bg-[#f4f9ff] p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#d5e5f7] pb-3">
          <div>
            <h3 className="m-0 text-[14.5px] font-bold text-[#0f294a]">
              Tahap Berikutnya: Lanjut ke Risiko Selanjutnya
            </h3>
            <p className="m-0 mt-0.5 text-[12px] text-[#52647a]">
              {hasMetMinRisks
                ? `Minimal ${MIN_SELECTED_RISKS} risiko sudah terpenuhi (${selectedRiskCodes.length} risiko dipilih). Anda masih dapat menambah risiko lain atau klik Simpan di bawah.`
                : `Setelah melengkapi Bagian B, C, dan D untuk ${activeRiskLib.kodeRisiko}, lanjutkan pilih risiko ke-${selectedRiskCodes.length + 1} (kurang ${MIN_SELECTED_RISKS - selectedRiskCodes.length} risiko lagi untuk memenuhi minimal ${MIN_SELECTED_RISKS} risiko).`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                isActivePartBFilled
                  ? 'bg-[#e3f5eb] text-[#137a45]'
                  : 'bg-[#fff2d8] text-[#9a6500]'
              }`}
            >
              Bagian B {isActivePartBFilled ? '✓' : 'Belum Lengkap'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                isActivePartCFilled
                  ? 'bg-[#e3f5eb] text-[#137a45]'
                  : 'bg-[#fff2d8] text-[#9a6500]'
              }`}
            >
              Bagian C {isActivePartCFilled ? '✓' : 'Belum Lengkap'}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                isActivePartDFilled
                  ? 'bg-[#e3f5eb] text-[#137a45]'
                  : 'bg-[#fff2d8] text-[#9a6500]'
              }`}
            >
              Bagian D {isActivePartDFilled ? '✓' : 'Belum Lengkap'}
            </span>
          </div>
        </div>

        {unselectedRisks.length > 0 ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[280px] flex-1 flex flex-col gap-1.5">
              <label className="text-[12px] font-bold text-[#475569]">
                Pilih Risiko Berikutnya (Risiko ke-
                {selectedRiskCodes.length + 1} dari min. {MIN_SELECTED_RISKS})
              </label>
              <select
                disabled={!canEdit}
                value={
                  unselectedRisks.some(
                    (r) => r.kodeRisiko === nextRiskPickerValue
                  )
                    ? nextRiskPickerValue
                    : ''
                }
                onChange={(e) => setNextRiskPickerValue(e.target.value)}
                className="h-[40px] rounded-lg border border-[#bfd3ea] bg-white px-3 text-[13px] text-[#1e293b]"
              >
                <option value="">-- Pilih Risiko Berikutnya --</option>
                {unselectedRisks.map((risk) => (
                  <option key={risk.kodeRisiko} value={risk.kodeRisiko}>
                    {risk.kodeRisiko} — {risk.pernyataanRisiko}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={!nextRiskPickerValue}
              onClick={() => handleAddOrFocusRisk(nextRiskPickerValue, true)}
              className="inline-flex h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Lanjut Isi Risiko Ini</span>
            </button>
          </div>
        ) : (
          <div className="text-[12.5px] font-medium text-[#135c35]">
            Seluruh risiko dari pustaka ({RISK_CONTROL_LIBRARY.length} risiko)
            telah ditambahkan.
          </div>
        )}
      </section>
        </>
      )}

      {/* Tombol Akhir Formulir */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="text-[12.5px] text-[#475569]">
          {satkerSavedRisks.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#135c35]">
              <CheckCircle2 className="h-4 w-4 text-[#198754]" />
              <span>
                Tersimpan ({satkerSavedRisks.length} risiko) · Tetap dapat
                diedit dan disimpan ulang
                {satkerSavedRisks.length < MIN_SELECTED_RISKS
                  ? ` (perlu ${MIN_SELECTED_RISKS - satkerSavedRisks.length} risiko lagi untuk status SELESAI)`
                  : ''}
              </span>
            </span>
          ) : selectedRiskCodes.length > 0 ? (
            <span>
              Dipilih <b>{selectedRiskCodes.length}</b> dari minimal{' '}
              <b>{MIN_SELECTED_RISKS} risiko</b>. Anda dapat menyimpan progres
              kapan saja setelah melengkapi Bagian B, C, dan D.
            </span>
          ) : (
            <span>
              Pilih 1 risiko terlebih dahulu pada Bagian A untuk mulai mengisi.
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCancel}
            className="cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] transition-colors hover:bg-[#f8fafc]"
          >
            Batal
          </button>

          {canEdit && (
            <button
              type="button"
              disabled={selectedRiskCodes.length === 0}
              onClick={handleSave}
              className="cursor-pointer rounded-lg border border-[#1762b5] bg-[#1762b5] px-5 py-2 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Simpan
            </button>
          )}
        </div>
      </div>

      {/* Modals */}
      <RiskLibraryModal
        open={libraryOpen}
        initialRiskCode={activeRiskCode || RISK_CONTROL_LIBRARY[0].kodeRisiko}
        onClose={() => setLibraryOpen(false)}
        onSelectRisk={canEdit ? handleAddOrFocusRisk : undefined}
      />

      <RiskMatrixConfigModal
        open={matrixModalOpen}
        config={riskMatrix}
        canEdit={canConfigMatrix}
        onClose={() => setMatrixModalOpen(false)}
        onSave={onSaveRiskMatrix}
      />
    </div>
  );
}
