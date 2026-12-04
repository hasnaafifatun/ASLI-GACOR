import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Plus,
  Search,
} from 'lucide-react';
import {
  DEFAULT_UPG2_SATKER_ID,
  getChildSatkersByUpg2,
  getMatrixRiskCategory,
  getParentUpg2Satker,
  isRiskAssessmentComplete,
  MASTER_SATKER_LIST,
  MIN_REQUIRED_RISKS,
  UPG_LEVELS,
  UPG_TINGKAT_2_LIST,
} from '../../data/ppgData';
import {
  computePpgScoreSummary,
  getMandatoryControlsForRisk,
  getRecommended15Risks,
  INITIAL_UNIFIED_RISK_LIBRARY,
} from '../../data/unifiedRiskLibrary';
import {
  MasterSatker,
  PpgSatkerEvalRecord,
  QuarterPeriod,
  RiskActivityMode,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  UnifiedRiskItem,
  UpgLevel,
  UserRole,
} from '../../types/upg';
import {
  deriveSatkerMonitoringStatus,
  exportGolKpkDashboardExcel,
  normalizeExternalUrl,
} from '../../utils/golKpkExcelExport';
import { Modal } from '../Modal';
import { getCategoryBadgeClass } from '../RiskMatrixConfigModal';

const QUARTER_OPTIONS: QuarterPeriod[] = [
  'Triwulan I',
  'Triwulan II',
  'Triwulan III',
  'Triwulan IV',
];

const TARGET_MANDATORY_RISKS = 15;
const DRAFT_STORAGE_PREFIX = 'wastitama_4slide_drafts_v1::';

const CONTROL_RATING_TONES: ReadonlyArray<{
  label: 'Efektif' | 'Sebagian Efektif' | 'Tidak Efektif' | 'Belum Dinilai';
  displayLabel: string;
  color: string;
}> = [
  { label: 'Efektif', displayLabel: 'Efektif', color: '#238c80' },
  {
    label: 'Sebagian Efektif',
    displayLabel: 'Sebagian efektif',
    color: '#527db3',
  },
  { label: 'Tidak Efektif', displayLabel: 'Tidak efektif', color: '#b85b49' },
  { label: 'Belum Dinilai', displayLabel: 'Belum dinilai', color: '#a0b7c3' },
];

interface StoredDraftControl {
  controlCode?: string;
  controlName?: string;
  klaimEfektivitas?: string;
  buktiKlaim?: string;
  catatanKlaim?: string;
  periode?: string;
}

interface StoredDraftNonMand {
  nama?: string;
  tautanBukti?: string;
  catatan?: string;
  klaimEfektivitas?: string;
}

interface StoredDraftRisk {
  inherentProb?: number | '';
  inherentImpact?: number | '';
  residualProb?: number | '';
  residualImpact?: number | '';
  controls?: StoredDraftControl[];
  nonMandatoryControls?: StoredDraftNonMand[];
  treatment?: {
    hasTreatment?: boolean;
    treatmentPlan?: string;
    treatmentReason?: string;
    targetProb?: number | '';
    targetImpact?: number | '';
  };
}

interface SatkerRiskDisplayRow {
  number: number;
  kodeRisiko: string;
  pernyataanRisiko: string;
  inherentProb: number | '';
  inherentImpact: number | '';
  inherentScore: number | null;
  residualProb: number | '';
  residualImpact: number | '';
  residualScore: number | null;
  controls: Array<{ klaimEfektivitas: string }>;
  complete: boolean;
  fromDraft: boolean;
}

function isValidLevel(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5;
}

function readRawDraftMap(
  satkerUniqueId: string
): Record<string, StoredDraftRisk> | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${satkerUniqueId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, StoredDraftRisk>)
      : null;
  } catch {
    return null;
  }
}

function evaluateDraftRisk(
  d: StoredDraftRisk,
  defaultControlCount: number
): {
  started: boolean;
  complete: boolean;
  inherentScore: number | null;
  residualScore: number | null;
  controls: Array<{ klaimEfektivitas: string }>;
} {
  const hasInh = isValidLevel(d.inherentProb) && isValidLevel(d.inherentImpact);
  const hasRes = isValidLevel(d.residualProb) && isValidLevel(d.residualImpact);
  const ctrls = Array.isArray(d.controls) ? d.controls : [];
  const nonMand = Array.isArray(d.nonMandatoryControls)
    ? d.nonMandatoryControls
    : [];

  const anyCtrlFilled = ctrls.some(
    (c) =>
      (c.buktiKlaim ?? '').trim().length > 0 ||
      (c.catatanKlaim ?? '').trim().length > 0 ||
      Boolean(c.klaimEfektivitas && c.klaimEfektivitas !== 'Belum Dinilai')
  );
  const anyNonMandFilled = nonMand.some(
    (nm) =>
      (nm.nama ?? '').trim().length > 0 ||
      (nm.tautanBukti ?? '').trim().length > 0 ||
      (nm.catatan ?? '').trim().length > 0
  );

  const effectiveCtrls =
    ctrls.length > 0
      ? ctrls.map((c) => ({
          klaimEfektivitas: c.klaimEfektivitas || 'Belum Dinilai',
        }))
      : Array.from({ length: defaultControlCount }, () => ({
          klaimEfektivitas: 'Belum Dinilai',
        }));

  const allCtrlsDone =
    effectiveCtrls.length > 0 &&
    ctrls.length > 0 &&
    ctrls.every(
      (c) =>
        Boolean(c.klaimEfektivitas) &&
        c.klaimEfektivitas !== 'Belum Dinilai' &&
        (c.buktiKlaim ?? '').trim().length > 0
    );

  const tr = d.treatment;
  const hasTreat = tr?.hasTreatment
    ? Boolean((tr.treatmentPlan ?? '').trim()) &&
      isValidLevel(tr.targetProb) &&
      isValidLevel(tr.targetImpact)
    : Boolean((tr?.treatmentReason ?? '').trim());

  const started = Boolean(
    hasInh || hasRes || anyCtrlFilled || anyNonMandFilled || hasTreat
  );
  const complete = Boolean(hasInh && hasRes && allCtrlsDone && hasTreat);

  return {
    started,
    complete,
    inherentScore: hasInh
      ? Number(d.inherentProb) * Number(d.inherentImpact)
      : null,
    residualScore: hasRes
      ? Number(d.residualProb) * Number(d.residualImpact)
      : null,
    controls: effectiveCtrls,
  };
}

function readLocalDraftSummary(satkerUniqueId: string): {
  started: number;
  complete: number;
} {
  const parsed = readRawDraftMap(satkerUniqueId);
  if (!parsed) return { started: 0, complete: 0 };
  let started = 0;
  let complete = 0;
  Object.values(parsed).forEach((d) => {
    if (!d || typeof d !== 'object') return;
    const ev = evaluateDraftRisk(d, 0);
    if (ev.started) started += 1;
    if (ev.complete) complete += 1;
  });
  return { started, complete };
}

function WastitamaHeroBrand() {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-[#94e3d8]/35 bg-white/10 backdrop-blur-xs">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L4.5 5.8v5.4c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5z"
            stroke="#94e3d8"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.7 12.2l2.3 2.3 4.5-4.8"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="leading-none">
        <div className="text-[16px] font-extrabold tracking-[0.14em] text-white">
          WASTITAMA
        </div>
        <div className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-[#94e3d8]/90 uppercase">
          Ruang Risiko · PPG
        </div>
      </div>
    </div>
  );
}

function HeroRings() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[110px] -top-[300px] -z-10 h-[800px] w-[800px] rounded-full border border-[#b8eee1]/15 shadow-[0_0_0_48px_rgba(184,238,225,0.04),0_0_0_110px_rgba(184,238,225,0.035)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[40px] -top-[155px] -z-10 h-[510px] w-[510px] rounded-full border border-[#b8eee1]/15"
      />
    </>
  );
}

function ControlStackPanel({
  title = 'Penilaian Mandiri Efektivitas Kontrol',
  subtitle = 'Proporsi hasil penilaian mandiri atas kontrol wajib yang berjalan.',
  emptyText = 'Belum ada hasil penilaian mandiri atas kontrol wajib.',
  counts,
}: {
  title?: string;
  subtitle?: string;
  emptyText?: string;
  counts: Record<
    'Efektif' | 'Sebagian Efektif' | 'Tidak Efektif' | 'Belum Dinilai',
    number
  >;
}) {
  const total =
    counts['Efektif'] +
    counts['Sebagian Efektif'] +
    counts['Tidak Efektif'] +
    counts['Belum Dinilai'];

  return (
    <div className="flex flex-col justify-between rounded-[14px] bg-[#eaf4f3] px-6 py-5">
      <div>
        <h2 className="m-0 text-[20px] font-bold tracking-[-0.03em] text-[#15324b]">
          {title}
        </h2>
        <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">{subtitle}</p>
      </div>

      <div className="mt-4">
        <div
          className="flex h-[9px] w-full gap-1 overflow-hidden rounded-full bg-[#d9e8e8]"
          aria-hidden="true"
        >
          {total > 0 &&
            CONTROL_RATING_TONES.map((tone) => {
              const value = counts[tone.label];
              if (!value) return null;
              return (
                <span
                  key={tone.label}
                  className="block h-full rounded-full transition-all duration-500"
                  style={{
                    flex: value,
                    backgroundColor: tone.color,
                  }}
                />
              );
            })}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-[#355366]">
          {total === 0 ? (
            <span>{emptyText}</span>
          ) : (
            CONTROL_RATING_TONES.map((tone) => (
              <span
                key={tone.label}
                className="inline-flex items-center gap-1.5 font-medium"
              >
                <i
                  className="inline-block h-[7px] w-[7px] rounded-full"
                  style={{ backgroundColor: tone.color }}
                />
                <span className="tabular-nums">
                  {tone.displayLabel} · {counts[tone.label]}
                </span>
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface DashboardPPGPageProps {
  year: string;
  userRole: UserRole;
  activeSatkerId?: string;
  activeUpg2Id?: string;
  riskLibrary?: UnifiedRiskItem[];
  riskLibraryLength?: number;
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  ppgEvaluations?: Record<string, PpgSatkerEvalRecord>;
  riskActivityMode: RiskActivityMode;
  riskMonitoringQuarter: QuarterPeriod;
  onChangeRiskActivityMode: (mode: RiskActivityMode) => void;
  onChangeRiskMonitoringQuarter: (quarter: QuarterPeriod) => void;
  onOpenRiskFormForSatker: (satkerUniqueId: string, riskCode?: string) => void;
  onOpenNewRiskForm?: () => void;
  onEvaluateSatker?: (satkerUniqueId: string) => void;
}

export function DashboardPPGPage({
  year,
  userRole,
  activeSatkerId,
  activeUpg2Id,
  riskLibrary = INITIAL_UNIFIED_RISK_LIBRARY,
  riskLibraryLength = 58,
  assessments,
  riskMatrix,
  ppgEvaluations = {},
  riskActivityMode,
  riskMonitoringQuarter,
  onChangeRiskActivityMode,
  onChangeRiskMonitoringQuarter,
  onOpenRiskFormForSatker,
  onOpenNewRiskForm,
  onEvaluateSatker,
}: DashboardPPGPageProps) {
  void onOpenNewRiskForm;
  const isSatkerRole = userRole === 'Evaluatan (satker)';
  const canEdit = false;

  const [upgFilter, setUpgFilter] = useState<string>('ALL');
  const [upg2Filter, setUpg2Filter] = useState<string>('ALL');
  const [satkerSearch, setSatkerSearch] = useState<string>('');
  const [riskSearch, setRiskSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [detailSatker, setDetailSatker] = useState<MasterSatker | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [draftTick, setDraftTick] = useState(0);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith(DRAFT_STORAGE_PREFIX)) {
        setDraftTick((t) => t + 1);
      }
    };
    const onPageShow = () => setDraftTick((t) => t + 1);
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  void draftTick;

  if (isSatkerRole) {
    const ownSatker =
      MASTER_SATKER_LIST.find((s) => s.uniqueId === activeSatkerId) ??
      MASTER_SATKER_LIST[0];
    const parentUpg2 = getParentUpg2Satker(ownSatker);
    const ownAssessments = assessments.filter(
      (a) => a.satkerUniqueId === ownSatker.uniqueId
    );
    const recommended15 = getRecommended15Risks(riskLibrary);
    const localDraftMap = readRawDraftMap(ownSatker.uniqueId);

    const displayRows: SatkerRiskDisplayRow[] =
      ownAssessments.length > 0
        ? ownAssessments.map((rec, idx) => {
            const hasInh =
              isValidLevel(rec.inherentProb) &&
              isValidLevel(rec.inherentImpact);
            const hasRes =
              isValidLevel(rec.residualProb) &&
              isValidLevel(rec.residualImpact);
            return {
              number: idx + 1,
              kodeRisiko: rec.kodeRisiko,
              pernyataanRisiko: rec.pernyataanRisiko,
              inherentProb: rec.inherentProb,
              inherentImpact: rec.inherentImpact,
              inherentScore: hasInh
                ? Number(rec.inherentProb) * Number(rec.inherentImpact)
                : null,
              residualProb: rec.residualProb,
              residualImpact: rec.residualImpact,
              residualScore: hasRes
                ? Number(rec.residualProb) * Number(rec.residualImpact)
                : null,
              controls: rec.controls.map((c) => ({
                klaimEfektivitas: c.klaimEfektivitas,
              })),
              complete: isRiskAssessmentComplete(rec),
              fromDraft: false,
            };
          })
        : recommended15.flatMap((riskItem, idx) => {
            const draftEntry = localDraftMap?.[riskItem.kodeRisiko];
            if (!draftEntry) return [];
            const mappedCtrls = getMandatoryControlsForRisk(
              riskItem.kodeRisiko,
              idx,
              ownSatker.upgLevel
            ).controls;
            const ev = evaluateDraftRisk(draftEntry, mappedCtrls.length);
            if (!ev.started) return [];
            return [
              {
                number: idx + 1,
                kodeRisiko: riskItem.kodeRisiko,
                pernyataanRisiko: riskItem.peristiwaRisiko,
                inherentProb: isValidLevel(draftEntry.inherentProb)
                  ? draftEntry.inherentProb
                  : '',
                inherentImpact: isValidLevel(draftEntry.inherentImpact)
                  ? draftEntry.inherentImpact
                  : '',
                inherentScore: ev.inherentScore,
                residualProb: isValidLevel(draftEntry.residualProb)
                  ? draftEntry.residualProb
                  : '',
                residualImpact: isValidLevel(draftEntry.residualImpact)
                  ? draftEntry.residualImpact
                  : '',
                residualScore: ev.residualScore,
                controls: ev.controls,
                complete: ev.complete,
                fromDraft: true,
              },
            ];
          });

    const totalRisks = displayRows.length;
    const completedRisksCount = displayRows.filter((r) => r.complete).length;
    const isSatkerComplete =
      totalRisks >= MIN_REQUIRED_RISKS && completedRisksCount === totalRisks;
    const pct = totalRisks
      ? Math.round((completedRisksCount * 100) / totalRisks)
      : 0;
    const goalScale = Math.min(completedRisksCount / MIN_REQUIRED_RISKS, 1);

    const controlCounts = {
      Efektif: 0,
      'Sebagian Efektif': 0,
      'Tidak Efektif': 0,
      'Belum Dinilai': 0,
    };

    displayRows.forEach((row) => {
      row.controls.forEach((ctrl) => {
        if (ctrl.klaimEfektivitas === 'Efektif') controlCounts['Efektif'] += 1;
        else if (ctrl.klaimEfektivitas === 'Sebagian Efektif')
          controlCounts['Sebagian Efektif'] += 1;
        else if (ctrl.klaimEfektivitas === 'Tidak Efektif')
          controlCounts['Tidak Efektif'] += 1;
        else controlCounts['Belum Dinilai'] += 1;
      });
    });

    const totalControls =
      controlCounts['Efektif'] +
      controlCounts['Sebagian Efektif'] +
      controlCounts['Tidak Efektif'] +
      controlCounts['Belum Dinilai'];

    const normalizedQuery = riskSearch.toLowerCase().trim();
    const filteredRisks = displayRows.filter((r) =>
      `${r.kodeRisiko} ${r.pernyataanRisiko}`
        .toLowerCase()
        .includes(normalizedQuery)
    );

    return (
      <div className="space-y-5">
        <div className="overflow-hidden rounded-[23px] border border-[#d8e6e9] bg-[#f7fbfb] text-[#15324b] shadow-[0_24px_72px_rgba(23,58,83,0.14)]">
          {/* HERO */}
          <header className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_82%_34%,#254f79,#142f54_48%,#091d39_92%)] text-white">
            <HeroRings />

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-6 py-5 sm:px-10 lg:px-14">
              <WastitamaHeroBrand />
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#c3d8ea]">
                <span className="whitespace-nowrap rounded-full border border-white/25 px-3.5 py-1.5 font-medium">
                  Tahun pelaksanaan {year}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 px-6 py-9 sm:px-10 lg:px-14 lg:py-10">
              <div className="min-w-0 flex-1">
                <p className="m-0 mb-2 text-[12px] font-semibold tracking-[0.14em] text-[#94e3d8] uppercase">
                  Monitoring Penilaian Risiko Gratifikasi
                </p>
                <h1 className="m-0 mb-3 text-[clamp(36px,4.8vw,68px)] leading-none font-bold tracking-[-0.045em] text-white">
                  Dashboard PPG
                </h1>
                <p className="m-0 text-[15px] leading-relaxed text-[#cedce9]">
                  {ownSatker.namaSatker} · {ownSatker.upgLevel}
                  {parentUpg2 ? (
                    <>
                      <br />
                      Di bawah {parentUpg2.namaSatker}
                    </>
                  ) : ownSatker.wilayah ? (
                    <>
                      <br />
                      {ownSatker.wilayah}
                    </>
                  ) : null}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenRiskFormForSatker(ownSatker.uniqueId)}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-[10px] bg-[#94e3d8] px-4.5 py-3 text-[14px] font-bold text-[#12393d] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#b1efe7] whitespace-nowrap"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>Isi / Edit Penilaian Risiko</span>
              </button>
            </div>

            {/* 4-column translucent KPI strip */}
            <div
              className="grid grid-cols-1 border-t border-white/15 bg-[#071b33]/30 px-6 sm:grid-cols-2 sm:px-10 lg:grid-cols-[1.25fr_1fr_1fr_1fr] lg:px-14"
              aria-label="Ringkasan penilaian satuan kerja"
            >
              <div className="py-5 pr-4 lg:pr-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Status penilaian satker
                </span>
                <strong
                  className={`mt-2 block text-[23px] leading-tight font-bold tracking-[-0.02em] ${
                    isSatkerComplete ? 'text-[#94e3d8]' : 'text-[#f6c887]'
                  }`}
                >
                  {isSatkerComplete ? 'Selesai' : 'Belum selesai'}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  {completedRisksCount} dari {totalRisks} risiko selesai (min.{' '}
                  {MIN_REQUIRED_RISKS})
                </small>
              </div>

              <div className="border-t border-white/15 py-5 sm:border-t-0 sm:border-l sm:px-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Risiko teridentifikasi
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {totalRisks}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  Pustaka acuan · {riskLibraryLength} risiko
                </small>
              </div>

              <div className="border-t border-white/15 py-5 lg:border-t-0 lg:border-l lg:px-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Kontrol efektif
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {controlCounts['Efektif']}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  dari {totalControls} kontrol wajib
                </small>
              </div>

              <div className="border-t border-white/15 py-5 sm:border-l sm:px-5 lg:border-t-0">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Persentase selesai
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {pct}%
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  dari risiko teridentifikasi
                </small>
              </div>
            </div>
          </header>

          {/* CONTENT */}
          <main className="px-6 py-8 sm:px-10 lg:px-14">
            {/* Overview 2-column section */}
            <section
              className="grid grid-cols-1 items-stretch gap-7 border-b border-[#d8e6e9] pb-7 lg:grid-cols-[1fr_1.04fr]"
              aria-label="Progres dan efektivitas kontrol"
            >
              <div className="grid grid-cols-[108px_1fr] items-center gap-5 py-2 sm:grid-cols-[145px_1fr] sm:gap-6">
                <div
                  className="relative isolate grid h-[100px] w-[100px] place-items-center rounded-full shadow-[0_0_0_7px_#e8f1f1] sm:h-[137px] sm:w-[137px]"
                  style={{
                    background: `conic-gradient(#158573 ${pct}%, #dde9ec 0)`,
                  }}
                  aria-hidden="true"
                >
                  <div className="absolute inset-[10px] -z-10 rounded-full bg-[#f7fbfb]" />
                  <div className="text-center">
                    <strong className="font-mono-num block text-[30px] leading-none font-bold tracking-[-0.05em] text-[#15324b] sm:text-[38px]">
                      {pct}%
                    </strong>
                    <small className="mt-1 block text-[12px] text-[#536c7d]">
                      Selesai
                    </small>
                  </div>
                </div>

                <div>
                  <h2 className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]">
                    Status Penyelesaian Risiko
                  </h2>
                  <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                    {totalRisks > 0
                      ? `${completedRisksCount} dari ${totalRisks} risiko teridentifikasi telah selesai dinilai.`
                      : 'Belum ada risiko gratifikasi yang dinilai.'}
                  </p>
                  <div
                    className="mt-3.5 h-[7px] w-full overflow-hidden rounded-full bg-[#dfeaec]"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full w-full origin-left rounded-full bg-[#238c80] transition-transform duration-700 ease-out"
                      style={{ transform: `scaleX(${goalScale})` }}
                    />
                  </div>
                  <p className="m-0 mt-2 text-[13px] text-[#536c7d]">
                    {completedRisksCount} dari minimal {MIN_REQUIRED_RISKS}{' '}
                    risiko selesai
                  </p>
                </div>
              </div>

              <ControlStackPanel counts={controlCounts} />
            </section>

            {/* Table section */}
            <section className="pt-6" aria-labelledby="list-title">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2
                    id="list-title"
                    className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]"
                  >
                    Daftar Penilaian Risiko Gratifikasi
                  </h2>
                  <p className="m-0 mt-1 text-[14px] text-[#536c7d]">
                    {ownSatker.namaSatker}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {ownAssessments.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDetailSatker(ownSatker)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[9px] border border-[#cbdde2] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#15324b] transition-colors hover:bg-[#eef6f6] whitespace-nowrap"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#158573]" />
                      <span>Ringkasan Lengkap</span>
                    </button>
                  )}

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#536c7d]" />
                    <input
                      type="search"
                      value={riskSearch}
                      onChange={(e) => setRiskSearch(e.target.value)}
                      disabled={displayRows.length === 0}
                      placeholder="Cari kode atau risiko…"
                      aria-label="Cari kode atau pernyataan risiko"
                      className="w-[240px] max-w-full rounded-[9px] border border-[#cbdde2] bg-white py-2 pl-8 pr-3 text-[14px] text-[#15324b] placeholder:text-[#7c94a3] focus:border-[#238c80] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#f0f6f7]"
                    />
                  </div>
                </div>
              </div>

              <div className="overflow-auto rounded-[12px] border border-[#d8e6e9] bg-white">
                <table
                  className="w-full min-w-[740px] border-collapse text-left"
                  aria-labelledby="list-title"
                >
                  <thead>
                    <tr className="bg-[#e8f1f4] text-[12px] font-bold tracking-[0.035em] text-[#334e64] uppercase">
                      <th className="px-3.5 py-3.5 whitespace-nowrap">No.</th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Kode risiko
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Pernyataan risiko
                      </th>
                      <th className="px-3.5 py-3.5 text-center whitespace-nowrap">
                        Risiko inheren
                      </th>
                      <th className="px-3.5 py-3.5 text-center whitespace-nowrap">
                        Risiko residual
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Status
                      </th>
                      {displayRows.length > 0 && (
                        <th className="px-3.5 py-3.5 whitespace-nowrap">
                          Aksi
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRisks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={displayRows.length > 0 ? 7 : 6}
                          className="px-4 py-7 text-center"
                        >
                          {displayRows.length > 0 ? (
                            <strong className="block text-[15px] text-[#15324b]">
                              Tidak ada risiko yang cocok.
                            </strong>
                          ) : (
                            <div>
                              <strong className="block text-[15px] text-[#15324b]">
                                Belum ada penilaian risiko.
                              </strong>
                              <span className="mt-1 block text-[14px] text-[#536c7d]">
                                Risiko akan tampil setelah Anda mulai mengisi
                                penilaian.
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenRiskFormForSatker(ownSatker.uniqueId)
                                }
                                className="mt-2.5 inline-block cursor-pointer border-0 bg-transparent p-0 text-[14px] font-bold text-[#245e76] underline underline-offset-4 hover:text-[#158573]"
                              >
                                Mulai penilaian
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredRisks.map((item) => {
                        const inhCat = getMatrixRiskCategory(
                          riskMatrix,
                          item.inherentProb,
                          item.inherentImpact
                        );
                        const resCat = getMatrixRiskCategory(
                          riskMatrix,
                          item.residualProb,
                          item.residualImpact
                        );
                        return (
                          <tr
                            key={item.kodeRisiko}
                            className="border-t border-[#e4edf0] transition-colors hover:bg-[#f4f9fa]"
                          >
                            <td className="font-mono-num px-3.5 py-3.5 text-[14px] text-[#536c7d]">
                              {item.number}
                            </td>
                            <td className="px-3.5 py-3.5 text-[14px] font-bold whitespace-nowrap text-[#15324b]">
                              {item.kodeRisiko}
                            </td>
                            <td className="min-w-[230px] px-3.5 py-3.5 text-[14px] text-[#15324b]">
                              {item.pernyataanRisiko}
                            </td>
                            <td className="font-mono-num px-3.5 py-3.5 text-center text-[14px] text-[#15324b]">
                              {item.inherentScore !== null ? (
                                <div>
                                  <span className="font-bold">
                                    {item.inherentScore}
                                  </span>
                                  {inhCat && (
                                    <span className="block text-[11px] font-medium text-[#536c7d]">
                                      {inhCat}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="font-mono-num px-3.5 py-3.5 text-center text-[14px] text-[#15324b]">
                              {item.residualScore !== null ? (
                                <div>
                                  <span className="font-bold">
                                    {item.residualScore}
                                  </span>
                                  {resCat && (
                                    <span className="block text-[11px] font-medium text-[#536c7d]">
                                      {resCat}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${
                                  item.complete
                                    ? 'bg-[#dff3ea] text-[#1b6252]'
                                    : 'bg-[#fff0dc] text-[#77501c]'
                                }`}
                              >
                                {item.complete ? 'Selesai' : 'Dalam pengisian'}
                              </span>
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenRiskFormForSatker(
                                    ownSatker.uniqueId,
                                    item.kodeRisiko
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[#cbdde2] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#15324b] transition-colors hover:bg-[#eef6f6]"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-[#158573]" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </main>

          {/* FOOTER */}
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d8e6e9] px-6 py-3.5 text-[12px] text-[#536c7d] sm:px-10 lg:px-14">
            <span>Program Pengendalian Gratifikasi · {year}</span>
            <span>
              {ownAssessments.length > 0
                ? 'Data penilaian tersimpan pada akun satker ini'
                : 'Data penilaian dari draf di browser ini'}
            </span>
          </footer>
        </div>

        {/* Modal Detail Penilaian Satker Sendiri */}
        <Modal
          open={detailSatker !== null}
          title={`Detail Penilaian Risiko — [${ownSatker.upgLevel}] ${ownSatker.namaSatker}`}
          onClose={() => setDetailSatker(null)}
          showFooter={false}
        >
          <div className="space-y-4 text-[13px] text-[#15324b]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d8e6e9] bg-[#f7fbfb] p-3.5">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#536c7d]">
                  Identitas Satker
                </div>
                <div className="font-bold text-[#102b4e]">
                  {ownSatker.upgLevel} — {ownSatker.namaSatker}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDetailSatker(null);
                  onOpenRiskFormForSatker(ownSatker.uniqueId);
                }}
                className="cursor-pointer rounded-lg border border-[#158573] bg-[#158573] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#116d5e]"
              >
                Edit / Tambah Penilaian
              </button>
            </div>

            {ownAssessments.map((rec) => {
              const inhCat = getMatrixRiskCategory(
                riskMatrix,
                rec.inherentProb,
                rec.inherentImpact
              );
              const resCat = getMatrixRiskCategory(
                riskMatrix,
                rec.residualProb,
                rec.residualImpact
              );
              const complete = isRiskAssessmentComplete(rec);

              return (
                <div
                  key={rec.id}
                  className="space-y-3 rounded-xl border border-[#d8e6e9] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e4edf0] pb-2.5">
                    <div>
                      <span className="font-mono-num rounded-md bg-[#102b4e] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {rec.kodeRisiko}
                      </span>
                      <div className="mt-1.5 font-semibold text-[#15324b]">
                        {rec.pernyataanRisiko}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        complete
                          ? 'bg-[#dff3ea] text-[#1b6252]'
                          : 'bg-[#fff0dc] text-[#77501c]'
                      }`}
                    >
                      {complete ? 'Selesai' : 'Dalam pengisian'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {rec.controls.map((c, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#15324b]">
                            {c.controlName}
                          </span>
                          <span className="rounded-md bg-[#e8f1f4] px-2 py-0.5 text-[11px] font-bold text-[#102b4e]">
                            {c.klaimEfektivitas} · {c.tahun} ({c.periode})
                          </span>
                        </div>
                        <div className="mt-1 text-[#536c7d]">
                          Catatan: {c.catatanKlaim || '—'}
                        </div>
                        {c.buktiKlaim && (
                          <a
                            href={c.buktiKlaim}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[#158573] underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span className="break-all">{c.buktiKlaim}</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 max-sm:grid-cols-1">
                    <div className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]">
                      <div className="font-bold text-[#536c7d]">
                        Risiko Inherent
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span>
                          P: Level {rec.inherentProb || '—'} · D: Level{' '}
                          {rec.inherentImpact || '—'}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                            inhCat
                          )}`}
                        >
                          {inhCat ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]">
                      <div className="font-bold text-[#536c7d]">
                        Risiko Residual
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span>
                          P: Level {rec.residualProb || '—'} · D: Level{' '}
                          {rec.residualImpact || '—'}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                            resCat
                          )}`}
                        >
                          {resCat ?? '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailSatker(null)}
                className="cursor-pointer rounded-lg border border-[#102b4e] bg-[#102b4e] px-4 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#142f54]"
              >
                Tutup
              </button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  const isUpg2Evaluator = userRole === 'Evaluator (UPG Tingkat 2)';
  const activeUpg2 =
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === activeUpg2Id) ??
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === DEFAULT_UPG2_SATKER_ID) ??
    UPG_TINGKAT_2_LIST[0];

  const availableLevels: readonly UpgLevel[] = isUpg2Evaluator
    ? ['UPG Tingkat 3']
    : UPG_LEVELS;
  const isSingleLevelLocked = availableLevels.length === 1;

  const childSatkersForUpg2 = getChildSatkersByUpg2(activeUpg2.uniqueId);

  const scopedSatkers = isUpg2Evaluator
    ? childSatkersForUpg2
    : MASTER_SATKER_LIST.filter((s) => availableLevels.includes(s.upgLevel));

  const exportScopeSatkers = isUpg2Evaluator
    ? [activeUpg2, ...childSatkersForUpg2]
    : scopedSatkers;

  const scopedSatkerIds = new Set(exportScopeSatkers.map((s) => s.uniqueId));
  const scopedAssessments = assessments.filter((a) =>
    scopedSatkerIds.has(a.satkerUniqueId)
  );

  const satkerRows = scopedSatkers.map((satker) => {
    const satkerAssessments = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const completedCount = satkerAssessments.filter(
      isRiskAssessmentComplete
    ).length;
    const allComplete =
      satkerAssessments.length >= MIN_REQUIRED_RISKS &&
      completedCount === satkerAssessments.length;
    const statusPenilaian: 'SELESAI' | 'BELUM SELESAI' = allComplete
      ? 'SELESAI'
      : 'BELUM SELESAI';
    const evalRecord = ppgEvaluations[`${year}::${satker.uniqueId}`];
    const skorPpg = computePpgScoreSummary(evalRecord?.entries).earnedScore;
    const statusMonitoring = deriveSatkerMonitoringStatus(
      evalRecord,
      satkerAssessments
    );

    let efektifCount = 0;
    let totalControlCount = 0;
    satkerAssessments.forEach((rec) => {
      rec.controls.forEach((ctrl) => {
        totalControlCount += 1;
        if (ctrl.klaimEfektivitas === 'Efektif') efektifCount += 1;
      });
    });

    return {
      satker,
      assessments: satkerAssessments,
      jumlahRisiko: satkerAssessments.length,
      completedCount,
      efektifCount,
      totalControlCount,
      statusPenilaian,
      skorPpg,
      statusMonitoring,
    };
  });

  const handleExportGolKpk = () => {
    setExportError(null);
    const ok = exportGolKpkDashboardExcel({
      year,
      satkers: exportScopeSatkers,
      assessments: scopedAssessments,
      riskMatrix,
      ppgEvaluations,
    });
    if (!ok) {
      setExportError(
        'Library SheetJS belum siap dimuat dari CDN. Pastikan koneksi internet aktif lalu muat ulang halaman.'
      );
    }
  };

  const totalSatker = scopedSatkers.length;
  const completedSatkerCount = satkerRows.filter(
    (r) => r.statusPenilaian === 'SELESAI'
  ).length;
  const incompleteSatkerCount = totalSatker - completedSatkerCount;
  const completionPct =
    totalSatker > 0 ? Math.round((completedSatkerCount / totalSatker) * 100) : 0;

  const totalIdentifiedRisks = scopedAssessments.length;

  const scopedControlCounts = {
    Efektif: 0,
    'Sebagian Efektif': 0,
    'Tidak Efektif': 0,
    'Belum Dinilai': 0,
  };

  scopedAssessments.forEach((rec) => {
    rec.controls.forEach((ctrl) => {
      if (ctrl.klaimEfektivitas === 'Efektif')
        scopedControlCounts['Efektif'] += 1;
      else if (ctrl.klaimEfektivitas === 'Sebagian Efektif')
        scopedControlCounts['Sebagian Efektif'] += 1;
      else if (ctrl.klaimEfektivitas === 'Tidak Efektif')
        scopedControlCounts['Tidak Efektif'] += 1;
      else scopedControlCounts['Belum Dinilai'] += 1;
    });
  });

  const totalScopedControls =
    scopedControlCounts['Efektif'] +
    scopedControlCounts['Sebagian Efektif'] +
    scopedControlCounts['Tidak Efektif'] +
    scopedControlCounts['Belum Dinilai'];

  const effectiveUpgFilter = isSingleLevelLocked
    ? availableLevels[0]
    : upgFilter !== 'ALL' && !availableLevels.includes(upgFilter as UpgLevel)
      ? 'ALL'
      : upgFilter;
  const q = satkerSearch.trim().toLowerCase();
  const filteredRows = satkerRows.filter((row) => {
    if (
      effectiveUpgFilter !== 'ALL' &&
      row.satker.upgLevel !== effectiveUpgFilter
    ) {
      return false;
    }
    if (
      !isUpg2Evaluator &&
      upg2Filter !== 'ALL' &&
      row.satker.uniqueId !== upg2Filter &&
      row.satker.parentSatkerId !== upg2Filter
    ) {
      return false;
    }
    if (statusFilter !== 'ALL' && row.statusPenilaian !== statusFilter)
      return false;
    if (
      q &&
      !row.satker.namaSatker.toLowerCase().includes(q) &&
      !(row.satker.wilayah ?? '').toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const visibleDetailSatker =
    detailSatker && scopedSatkerIds.has(detailSatker.uniqueId)
      ? detailSatker
      : null;

  const detailSatkerAssessments = visibleDetailSatker
    ? assessments.filter(
        (a) => a.satkerUniqueId === visibleDetailSatker.uniqueId
      )
    : [];

  const detailModal = (
    <Modal
      open={visibleDetailSatker !== null}
      title={
        visibleDetailSatker
          ? `Detail Penilaian Risiko — [${visibleDetailSatker.upgLevel}] ${visibleDetailSatker.namaSatker}`
          : ''
      }
      onClose={() => setDetailSatker(null)}
      showFooter={false}
    >
      {visibleDetailSatker && (
        <div className="space-y-4 text-[13px] text-[#15324b]">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d8e6e9] bg-[#f7fbfb] p-3.5">
            <div>
              <div className="text-[11px] font-bold uppercase text-[#536c7d]">
                Identitas Satker (Mode Baca Saja)
              </div>
              <div className="font-bold text-[#102b4e]">
                {visibleDetailSatker.upgLevel} — {visibleDetailSatker.namaSatker}
              </div>
              {(() => {
                const parent = getParentUpg2Satker(visibleDetailSatker);
                return parent ? (
                  <div className="mt-0.5 text-[11.5px] font-medium text-[#536c7d]">
                    Induk UPG Tingkat 2: <b>{parent.namaSatker}</b> (
                    {visibleDetailSatker.wilayah})
                  </div>
                ) : null;
              })()}
            </div>
            {isUpg2Evaluator &&
            visibleDetailSatker.uniqueId === activeUpg2.uniqueId ? (
              <button
                type="button"
                onClick={() => {
                  const id = visibleDetailSatker.uniqueId;
                  setDetailSatker(null);
                  onOpenRiskFormForSatker(id);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#158573] bg-[#158573] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#116d5e] whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Penilaian Risiko</span>
              </button>
            ) : (
              onEvaluateSatker && (
                <button
                  type="button"
                  onClick={() => {
                    const id = visibleDetailSatker.uniqueId;
                    setDetailSatker(null);
                    onEvaluateSatker(id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#158573] bg-[#158573] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#116d5e] whitespace-nowrap"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>
                    {isUpg2Evaluator
                      ? 'Buka Monev Satker'
                      : 'Buka Lembar Evaluasi Satker'}
                  </span>
                </button>
              )
            )}
          </div>

          {detailSatkerAssessments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#cbdde2] bg-[#f7fbfb] p-5 text-center text-[13px] text-[#536c7d]">
              Satker ini belum memiliki data penilaian risiko gratifikasi
              tersimpan.
            </div>
          ) : (
            detailSatkerAssessments.map((rec) => {
              const inhCat = getMatrixRiskCategory(
                riskMatrix,
                rec.inherentProb,
                rec.inherentImpact
              );
              const resCat = getMatrixRiskCategory(
                riskMatrix,
                rec.residualProb,
                rec.residualImpact
              );
              const complete = isRiskAssessmentComplete(rec);

              return (
                <div
                  key={rec.id}
                  className="space-y-3 rounded-xl border border-[#d8e6e9] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e4edf0] pb-2.5">
                    <div>
                      <span className="font-mono-num rounded-md bg-[#102b4e] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {rec.kodeRisiko}
                      </span>
                      <div className="mt-1.5 font-semibold text-[#15324b]">
                        {rec.pernyataanRisiko}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        complete
                          ? 'bg-[#dff3ea] text-[#1b6252]'
                          : 'bg-[#fff0dc] text-[#77501c]'
                      }`}
                    >
                      {complete ? 'Selesai' : 'Dalam pengisian'}
                    </span>
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase text-[#536c7d]">
                      Kontrol Berjalan (Mandatory Control)
                    </div>
                    <div className="space-y-2">
                      {rec.controls.map((c, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-[#15324b]">
                              {c.controlName}
                            </span>
                            <span className="rounded-md bg-[#e8f1f4] px-2 py-0.5 text-[11px] font-bold text-[#102b4e]">
                              {c.klaimEfektivitas} · {c.tahun} ({c.periode})
                            </span>
                          </div>
                          <div className="mt-1 text-[#536c7d]">
                            Catatan: {c.catatanKlaim || '—'}
                          </div>
                          {(() => {
                            const safeHref = normalizeExternalUrl(c.buktiKlaim);
                            if (!c.buktiKlaim) return null;
                            if (safeHref) {
                              return (
                                <a
                                  href={safeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-[#158573] underline"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  <span className="break-all">
                                    {c.buktiKlaim}
                                  </span>
                                </a>
                              );
                            }
                            return (
                              <div className="mt-1 text-[11.5px] text-[#334e64]">
                                Bukti: {c.buktiKlaim}
                              </div>
                            );
                          })()}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 max-sm:grid-cols-1">
                    <div className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]">
                      <div className="font-bold text-[#536c7d]">
                        Risiko Inherent
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span>
                          P: Level {rec.inherentProb || '—'} · D: Level{' '}
                          {rec.inherentImpact || '—'}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                            inhCat
                          )}`}
                        >
                          {inhCat ?? '—'}
                        </span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#d8e6e9] bg-[#f7fbfb] p-3 text-[12px]">
                      <div className="font-bold text-[#536c7d]">
                        Risiko Residual
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span>
                          P: Level {rec.residualProb || '—'} · D: Level{' '}
                          {rec.residualImpact || '—'}
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                            resCat
                          )}`}
                        >
                          {resCat ?? '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setDetailSatker(null)}
              className="cursor-pointer rounded-lg border border-[#102b4e] bg-[#102b4e] px-4 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#142f54]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </Modal>
  );

  if (isUpg2Evaluator) {
    const ownAssessments = assessments.filter(
      (a) => a.satkerUniqueId === activeUpg2.uniqueId
    );
    const ownTotalRisks = ownAssessments.length;
    const ownCompletedRisks = ownAssessments.filter(
      isRiskAssessmentComplete
    ).length;
    const ownIsComplete =
      ownTotalRisks >= MIN_REQUIRED_RISKS &&
      ownCompletedRisks === ownTotalRisks;
    const ownDraft =
      ownTotalRisks === 0
        ? readLocalDraftSummary(activeUpg2.uniqueId)
        : { started: ownTotalRisks, complete: ownCompletedRisks };

    let ownEfektif = 0;
    let ownTotalControls = 0;
    ownAssessments.forEach((rec) => {
      rec.controls.forEach((ctrl) => {
        ownTotalControls += 1;
        if (ctrl.klaimEfektivitas === 'Efektif') ownEfektif += 1;
      });
    });

    const ownEvalRecord = ppgEvaluations[`${year}::${activeUpg2.uniqueId}`];
    const ownSkorPpg = computePpgScoreSummary(ownEvalRecord?.entries).earnedScore;
    const ownMonitoringStatus = deriveSatkerMonitoringStatus(
      ownEvalRecord,
      ownAssessments
    );

    const ownNumerator =
      ownTotalRisks > 0 ? ownCompletedRisks : ownDraft.complete;
    const ownDenominator =
      ownTotalRisks > 0 ? ownTotalRisks : TARGET_MANDATORY_RISKS;
    const ownProgressPct = Math.min(
      100,
      Math.round((ownNumerator / ownDenominator) * 100)
    );

    const childTotalCount = satkerRows.length;
    const childDoneCount = satkerRows.filter(
      (r) => r.statusPenilaian === 'SELESAI'
    ).length;
    const childDonePct =
      childTotalCount > 0
        ? Math.round((childDoneCount / childTotalCount) * 100)
        : 0;
    const childTotalRisks = satkerRows.reduce(
      (sum, r) => sum + r.jumlahRisiko,
      0
    );
    const childAvgScore =
      childTotalCount > 0
        ? satkerRows.reduce((sum, r) => sum + r.skorPpg, 0) / childTotalCount
        : 0;

    return (
      <div className="space-y-5">
        <div className="overflow-hidden rounded-[23px] border border-[#d8e6e9] bg-[#f7fbfb] text-[#15324b] shadow-[0_24px_72px_rgba(23,58,83,0.14)]">
          {/* HERO */}
          <header className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_82%_34%,#254f79,#142f54_48%,#091d39_92%)] text-white">
            <HeroRings />

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-6 py-5 sm:px-10 lg:px-14">
              <WastitamaHeroBrand />

              <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                <div className="flex items-center gap-1 rounded-full border border-white/20 bg-white/10 p-1">
                  <button
                    type="button"
                    onClick={() => onChangeRiskActivityMode('Monitoring')}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                      riskActivityMode === 'Monitoring'
                        ? 'bg-[#94e3d8] text-[#12393d]'
                        : 'text-[#c3d8ea] hover:text-white'
                    }`}
                  >
                    Monitoring
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRiskActivityMode('Evaluasi')}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                      riskActivityMode === 'Evaluasi'
                        ? 'bg-[#94e3d8] text-[#12393d]'
                        : 'text-[#c3d8ea] hover:text-white'
                    }`}
                  >
                    Evaluasi
                  </button>
                </div>

                {riskActivityMode === 'Monitoring' && (
                  <select
                    value={riskMonitoringQuarter}
                    onChange={(e) =>
                      onChangeRiskMonitoringQuarter(
                        e.target.value as QuarterPeriod
                      )
                    }
                    aria-label="Pilih triwulan yang dimonitor"
                    className="h-[34px] rounded-full border border-white/25 bg-[#0e2747] px-3 text-[12px] font-semibold text-white focus:outline-none"
                  >
                    {QUARTER_OPTIONS.map((qtr) => (
                      <option key={qtr} value={qtr}>
                        {qtr}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={handleExportGolKpk}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#94e3d8]" />
                  <span>Ekspor GOL KPK</span>
                </button>

                <span className="whitespace-nowrap rounded-full border border-white/25 px-3.5 py-1.5 text-[12.5px] font-medium text-[#c3d8ea]">
                  Tahun pelaksanaan {year}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6 px-6 py-9 sm:px-10 lg:px-14 lg:py-10">
              <div className="min-w-0 flex-1">
                <p className="m-0 mb-2 text-[12px] font-semibold tracking-[0.14em] text-[#94e3d8] uppercase">
                  Monitoring & Evaluasi Wilayah · UPG Tingkat 2
                </p>
                <h1 className="m-0 mb-3 text-[clamp(36px,4.8vw,68px)] leading-none font-bold tracking-[-0.045em] text-white">
                  Dashboard PPG
                </h1>
                <p className="m-0 text-[15px] leading-relaxed text-[#cedce9]">
                  {activeUpg2.namaSatker} ·{' '}
                  {activeUpg2.wilayah ?? 'Wilayah Kerja UPG Tingkat 2'}
                  <br />
                  Membawahi {childTotalCount} satuan kerja UPG Tingkat 3 ·{' '}
                  {riskActivityMode === 'Monitoring'
                    ? `Mode Monitoring (${riskMonitoringQuarter})`
                    : 'Mode Evaluasi'}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                {ownTotalRisks > 0 && (
                  <button
                    type="button"
                    onClick={() => setDetailSatker(activeUpg2)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-white/30 bg-white/10 px-4 py-3 text-[13.5px] font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap"
                  >
                    <Eye className="h-4 w-4 text-[#94e3d8]" />
                    <span>Detail Tk. II</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenRiskFormForSatker(activeUpg2.uniqueId)}
                  className="inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-[10px] bg-[#94e3d8] px-4.5 py-3 text-[14px] font-bold text-[#12393d] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#b1efe7] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>
                    {ownTotalRisks > 0
                      ? 'Edit Risiko Tk. II'
                      : ownDraft.started > 0
                        ? 'Lanjutkan Risiko Tk. II'
                        : 'Isi Risiko Tk. II'}
                  </span>
                </button>
              </div>
            </div>

            {/* 4-column translucent KPI strip */}
            <div className="grid grid-cols-1 border-t border-white/15 bg-[#071b33]/30 px-6 sm:grid-cols-2 sm:px-10 lg:grid-cols-[1.25fr_1fr_1fr_1fr] lg:px-14">
              <div className="py-5 pr-4 lg:pr-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Status satker sendiri (UPG Tk. II)
                </span>
                <strong
                  className={`mt-2 block text-[23px] leading-tight font-bold tracking-[-0.02em] ${
                    ownIsComplete ? 'text-[#94e3d8]' : 'text-[#f6c887]'
                  }`}
                >
                  {ownIsComplete
                    ? 'Selesai'
                    : ownTotalRisks > 0
                      ? 'Belum selesai'
                      : ownDraft.started > 0
                        ? 'Draf berjalan'
                        : 'Belum mengisi'}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  {ownNumerator} dari {ownDenominator} risiko · PPG{' '}
                  {ownSkorPpg.toFixed(1)}% ({ownMonitoringStatus})
                </small>
              </div>

              <div className="border-t border-white/15 py-5 sm:border-t-0 sm:border-l sm:px-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Anak satker selesai
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {childDoneCount} / {childTotalCount}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  {childDonePct}% kepatuhan UPG Tingkat 3
                </small>
              </div>

              <div className="border-t border-white/15 py-5 lg:border-t-0 lg:border-l lg:px-5">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Risiko wilayah teridentifikasi
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {childTotalRisks + ownTotalRisks}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  Rata-rata skor PPG {childAvgScore.toFixed(1)}%
                </small>
              </div>

              <div className="border-t border-white/15 py-5 sm:border-l sm:px-5 lg:border-t-0">
                <span className="block text-[13px] text-[#bfd2e4]">
                  Kontrol efektif wilayah
                </span>
                <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                  {scopedControlCounts['Efektif']}
                </strong>
                <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                  dari {totalScopedControls} kontrol wajib Tk. II & III
                </small>
              </div>
            </div>
          </header>

          {/* CONTENT */}
          <main className="px-6 py-8 sm:px-10 lg:px-14">
            {exportError && (
              <div className="mb-5 rounded-[10px] border border-[#f5c2c7] bg-[#fde8e8] px-4 py-3 text-[13px] font-semibold text-[#9b1c24]">
                {exportError}
              </div>
            )}

            {/* Overview 2-column section */}
            <section className="grid grid-cols-1 items-stretch gap-7 border-b border-[#d8e6e9] pb-7 lg:grid-cols-[1fr_1.04fr]">
              <div className="grid grid-cols-[108px_1fr] items-center gap-5 py-2 sm:grid-cols-[145px_1fr] sm:gap-6">
                <div
                  className="relative isolate grid h-[100px] w-[100px] place-items-center rounded-full shadow-[0_0_0_7px_#e8f1f1] sm:h-[137px] sm:w-[137px]"
                  style={{
                    background: `conic-gradient(#158573 ${childDonePct}%, #dde9ec 0)`,
                  }}
                  aria-hidden="true"
                >
                  <div className="absolute inset-[10px] -z-10 rounded-full bg-[#f7fbfb]" />
                  <div className="text-center">
                    <strong className="font-mono-num block text-[30px] leading-none font-bold tracking-[-0.05em] text-[#15324b] sm:text-[38px]">
                      {childDonePct}%
                    </strong>
                    <small className="mt-1 block text-[12px] text-[#536c7d]">
                      Wilayah
                    </small>
                  </div>
                </div>

                <div>
                  <h2 className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]">
                    Kepatuhan Penilaian Wilayah
                  </h2>
                  <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                    {childDoneCount} dari {childTotalCount} anak satker (UPG
                    Tingkat 3) berstatus selesai menilai. Progres satker sendiri{' '}
                    <b className="text-[#15324b]">{ownProgressPct}%</b> (
                    {ownEfektif}/{ownTotalControls} kontrol efektif).
                  </p>
                  <div
                    className="mt-3.5 h-[7px] w-full overflow-hidden rounded-full bg-[#dfeaec]"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full w-full origin-left rounded-full bg-[#238c80] transition-transform duration-700 ease-out"
                      style={{
                        transform: `scaleX(${childTotalCount > 0 ? childDoneCount / childTotalCount : 0})`,
                      }}
                    />
                  </div>
                  <p className="m-0 mt-2 text-[13px] text-[#536c7d]">
                    {childDoneCount} dari {childTotalCount} anak satker selesai ·
                    Skor rata-rata wilayah {childAvgScore.toFixed(2)}%
                  </p>
                </div>
              </div>

              <ControlStackPanel
                subtitle={`Proporsi efektivitas kontrol wajib di lingkungan ${activeUpg2.namaSatker}.`}
                counts={scopedControlCounts}
              />
            </section>

            {/* Child Satker Table */}
            <section className="pt-6" aria-labelledby="upg2-list-title">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2
                    id="upg2-list-title"
                    className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]"
                  >
                    Progres Anak Satker (UPG Tingkat 3)
                  </h2>
                  <p className="m-0 mt-1 text-[14px] text-[#536c7d]">
                    {activeUpg2.namaSatker} · Klik Monev untuk membuka lembar
                    monitoring dan evaluasi satker.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#536c7d]" />
                    <input
                      type="search"
                      value={satkerSearch}
                      onChange={(e) => setSatkerSearch(e.target.value)}
                      placeholder="Cari anak satker…"
                      aria-label="Cari anak satker"
                      className="w-[220px] max-w-full rounded-[9px] border border-[#cbdde2] bg-white py-2 pl-8 pr-3 text-[14px] text-[#15324b] placeholder:text-[#7c94a3] focus:border-[#238c80] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1 rounded-[9px] border border-[#cbdde2] bg-white p-1">
                    {[
                      { key: 'ALL', label: `Semua (${childTotalCount})` },
                      { key: 'SELESAI', label: `Selesai (${childDoneCount})` },
                      {
                        key: 'BELUM SELESAI',
                        label: `Belum (${childTotalCount - childDoneCount})`,
                      },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={`cursor-pointer rounded-[6px] px-2.5 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                          statusFilter === tab.key
                            ? 'bg-[#102b4e] text-white'
                            : 'text-[#536c7d] hover:bg-[#eef6f6]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-auto rounded-[12px] border border-[#d8e6e9] bg-white">
                <table className="w-full min-w-[860px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[#e8f1f4] text-[12px] font-bold tracking-[0.035em] text-[#334e64] uppercase">
                      <th className="px-3.5 py-3.5 whitespace-nowrap">No.</th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Satuan kerja (UPG Tk. 3)
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Progres risiko
                      </th>
                      <th className="px-3.5 py-3.5 text-center whitespace-nowrap">
                        Kontrol efektif
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Status
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">
                        Skor & monev
                      </th>
                      <th className="px-3.5 py-3.5 whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="px-4 py-8 text-center text-[14px] text-[#536c7d]"
                        >
                          Tidak ada anak satker yang sesuai dengan filter
                          pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row, idx) => {
                        const rowPct =
                          row.jumlahRisiko > 0
                            ? Math.min(
                                100,
                                Math.round(
                                  (row.completedCount /
                                    Math.max(
                                      row.jumlahRisiko,
                                      TARGET_MANDATORY_RISKS
                                    )) *
                                    100
                                )
                              )
                            : 0;
                        const monitoringTone =
                          row.statusMonitoring === 'Selesai Monitoring'
                            ? 'text-[#1b6252]'
                            : row.statusMonitoring === 'Perlu Perbaikan'
                              ? 'text-[#9e3d2d]'
                              : row.statusMonitoring === 'Dalam Proses Evaluasi'
                                ? 'text-[#245e76]'
                                : 'text-[#536c7d]';

                        return (
                          <tr
                            key={row.satker.uniqueId}
                            className="border-t border-[#e4edf0] transition-colors hover:bg-[#f4f9fa]"
                          >
                            <td className="font-mono-num px-3.5 py-3.5 text-[14px] text-[#536c7d]">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-3.5">
                              <div className="text-[14px] font-semibold text-[#15324b]">
                                {row.satker.namaSatker}
                              </div>
                              <div className="text-[12px] text-[#536c7d]">
                                {row.satker.upgLevel}
                                {row.satker.wilayah
                                  ? ` · ${row.satker.wilayah}`
                                  : ''}
                              </div>
                            </td>
                            <td className="px-3.5 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <div className="h-[7px] w-24 shrink-0 overflow-hidden rounded-full bg-[#dfeaec]">
                                  <div
                                    className="h-full rounded-full bg-[#238c80]"
                                    style={{ width: `${rowPct}%` }}
                                  />
                                </div>
                                <span className="font-mono-num text-[13px] font-bold text-[#15324b] whitespace-nowrap">
                                  {row.completedCount} /{' '}
                                  {Math.max(
                                    row.jumlahRisiko,
                                    TARGET_MANDATORY_RISKS
                                  )}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11.5px] text-[#536c7d]">
                                {row.jumlahRisiko} risiko tersimpan (min.{' '}
                                {MIN_REQUIRED_RISKS})
                              </div>
                            </td>
                            <td className="font-mono-num px-3.5 py-3.5 text-center text-[13.5px] font-bold text-[#15324b] whitespace-nowrap">
                              {row.totalControlCount > 0
                                ? `${row.efektifCount} / ${row.totalControlCount}`
                                : '—'}
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${
                                  row.statusPenilaian === 'SELESAI'
                                    ? 'bg-[#dff3ea] text-[#1b6252]'
                                    : row.jumlahRisiko > 0
                                      ? 'bg-[#e6eef8] text-[#2c5282]'
                                      : 'bg-[#fff0dc] text-[#77501c]'
                                }`}
                              >
                                {row.statusPenilaian === 'SELESAI'
                                  ? 'Selesai'
                                  : row.jumlahRisiko > 0
                                    ? 'Dalam pengisian'
                                    : 'Belum mengisi'}
                              </span>
                            </td>
                            <td className="px-3.5 py-3.5 text-[12.5px]">
                              <div className="font-mono-num font-bold text-[#15324b]">
                                {row.skorPpg.toFixed(2)}%
                              </div>
                              <div className={`font-semibold ${monitoringTone}`}>
                                {row.statusMonitoring}
                              </div>
                            </td>
                            <td className="px-3.5 py-3.5 whitespace-nowrap">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDetailSatker(row.satker)}
                                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[8px] border border-[#cbdde2] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#15324b] transition-colors hover:bg-[#eef6f6]"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#158573]" />
                                  <span>Detail</span>
                                </button>
                                {onEvaluateSatker && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onEvaluateSatker(row.satker.uniqueId)
                                    }
                                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[8px] bg-[#158573] px-2.5 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-[#116d5e]"
                                  >
                                    <span>Monev</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </main>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d8e6e9] px-6 py-3.5 text-[12px] text-[#536c7d] sm:px-10 lg:px-14">
            <span>Program Pengendalian Gratifikasi · {year}</span>
            <span>
              Lingkup wilayah {activeUpg2.namaSatker} · {childTotalCount} satker
              UPG Tingkat 3
            </span>
          </footer>
        </div>

        {detailModal}
      </div>
    );
  }

  // EVALUATOR (UPG PUSAT)
  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-[23px] border border-[#d8e6e9] bg-[#f7fbfb] text-[#15324b] shadow-[0_24px_72px_rgba(23,58,83,0.14)]">
        {/* HERO */}
        <header className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_82%_34%,#254f79,#142f54_48%,#091d39_92%)] text-white">
          <HeroRings />

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 px-6 py-5 sm:px-10 lg:px-14">
            <WastitamaHeroBrand />

            <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
              <div className="flex items-center gap-1 rounded-full border border-white/20 bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => onChangeRiskActivityMode('Monitoring')}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    riskActivityMode === 'Monitoring'
                      ? 'bg-[#94e3d8] text-[#12393d]'
                      : 'text-[#c3d8ea] hover:text-white'
                  }`}
                >
                  Monitoring
                </button>
                <button
                  type="button"
                  onClick={() => onChangeRiskActivityMode('Evaluasi')}
                  className={`cursor-pointer rounded-full px-3 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    riskActivityMode === 'Evaluasi'
                      ? 'bg-[#94e3d8] text-[#12393d]'
                      : 'text-[#c3d8ea] hover:text-white'
                  }`}
                >
                  Evaluasi
                </button>
              </div>

              {riskActivityMode === 'Monitoring' && (
                <select
                  value={riskMonitoringQuarter}
                  onChange={(e) =>
                    onChangeRiskMonitoringQuarter(
                      e.target.value as QuarterPeriod
                    )
                  }
                  aria-label="Pilih triwulan yang dimonitor"
                  className="h-[34px] rounded-full border border-white/25 bg-[#0e2747] px-3 text-[12px] font-semibold text-white focus:outline-none"
                >
                  {QUARTER_OPTIONS.map((qtr) => (
                    <option key={qtr} value={qtr}>
                      {qtr}
                    </option>
                  ))}
                </select>
              )}

              <span className="whitespace-nowrap rounded-full border border-white/25 px-3.5 py-1.5 text-[12.5px] font-medium text-[#c3d8ea]">
                Tahun pelaksanaan {year}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6 px-6 py-9 sm:px-10 lg:px-14 lg:py-10">
            <div className="min-w-0 flex-1">
              <p className="m-0 mb-2 text-[12px] font-semibold tracking-[0.14em] text-[#94e3d8] uppercase">
                Monitoring Penilaian Risiko Nasional · {userRole}
              </p>
              <h1 className="m-0 mb-3 text-[clamp(36px,4.8vw,68px)] leading-none font-bold tracking-[-0.045em] text-white">
                Dashboard PPG
              </h1>
              <p className="m-0 text-[15px] leading-relaxed text-[#cedce9]">
                Seluruh Satuan Kerja · UPG Tingkat 1, 2, dan 3
                <br />
                {riskActivityMode === 'Monitoring'
                  ? `Sedang melaksanakan Monitoring (Monev) PPG periode ${riskMonitoringQuarter} (${year}).`
                  : `Sedang melaksanakan Evaluasi (Monev) PPG Tahun ${year}.`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportGolKpk}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#94e3d8] px-4.5 py-3 text-[14px] font-bold text-[#12393d] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#b1efe7] whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Ekspor Excel (Format GOL KPK)</span>
            </button>
          </div>

          {/* 4-column translucent KPI strip */}
          <div className="grid grid-cols-1 border-t border-white/15 bg-[#071b33]/30 px-6 sm:grid-cols-2 sm:px-10 lg:grid-cols-[1.25fr_1fr_1fr_1fr] lg:px-14">
            <div className="py-5 pr-4 lg:pr-5">
              <span className="block text-[13px] text-[#bfd2e4]">
                Kepatuhan penilaian satker
              </span>
              <strong
                className={`mt-2 block text-[23px] leading-tight font-bold tracking-[-0.02em] ${
                  completedSatkerCount > 0 &&
                  completedSatkerCount === totalSatker
                    ? 'text-[#94e3d8]'
                    : 'text-[#f6c887]'
                }`}
              >
                {completedSatkerCount} / {totalSatker} selesai
              </strong>
              <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                {incompleteSatkerCount} satker belum selesai menilai
              </small>
            </div>

            <div className="border-t border-white/15 py-5 sm:border-t-0 sm:border-l sm:px-5">
              <span className="block text-[13px] text-[#bfd2e4]">
                Risiko teridentifikasi
              </span>
              <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                {totalIdentifiedRisks}
              </strong>
              <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                Pustaka acuan · {riskLibraryLength} risiko
              </small>
            </div>

            <div className="border-t border-white/15 py-5 lg:border-t-0 lg:border-l lg:px-5">
              <span className="block text-[13px] text-[#bfd2e4]">
                Kontrol efektif
              </span>
              <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                {scopedControlCounts['Efektif']}
              </strong>
              <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                dari {totalScopedControls} kontrol wajib
              </small>
            </div>

            <div className="border-t border-white/15 py-5 sm:border-l sm:px-5 lg:border-t-0">
              <span className="block text-[13px] text-[#bfd2e4]">
                Persentase selesai
              </span>
              <strong className="font-mono-num mt-1 block text-[31px] leading-tight font-bold tracking-[-0.035em] text-white">
                {completionPct}%
              </strong>
              <small className="mt-1 block text-[13px] text-[#bfd2e4]">
                dari {totalSatker} satker UPG 1, 2, dan 3
              </small>
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <main className="px-6 py-8 sm:px-10 lg:px-14">
          {exportError && (
            <div className="mb-5 rounded-[10px] border border-[#f5c2c7] bg-[#fde8e8] px-4 py-3 text-[13px] font-semibold text-[#9b1c24]">
              {exportError}
            </div>
          )}

          {/* Overview 2-column section */}
          <section className="grid grid-cols-1 items-stretch gap-7 border-b border-[#d8e6e9] pb-7 lg:grid-cols-[1fr_1.04fr]">
            <div className="grid grid-cols-[108px_1fr] items-center gap-5 py-2 sm:grid-cols-[145px_1fr] sm:gap-6">
              <div
                className="relative isolate grid h-[100px] w-[100px] place-items-center rounded-full shadow-[0_0_0_7px_#e8f1f1] sm:h-[137px] sm:w-[137px]"
                style={{
                  background: `conic-gradient(#158573 ${completionPct}%, #dde9ec 0)`,
                }}
                aria-hidden="true"
              >
                <div className="absolute inset-[10px] -z-10 rounded-full bg-[#f7fbfb]" />
                <div className="text-center">
                  <strong className="font-mono-num block text-[30px] leading-none font-bold tracking-[-0.05em] text-[#15324b] sm:text-[38px]">
                    {completionPct}%
                  </strong>
                  <small className="mt-1 block text-[12px] text-[#536c7d]">
                    Selesai
                  </small>
                </div>
              </div>

              <div>
                <h2 className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]">
                  Status Penyelesaian Satker
                </h2>
                <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                  {completedSatkerCount > 0
                    ? `${completedSatkerCount} dari ${totalSatker} satuan kerja telah menyelesaikan minimal ${MIN_REQUIRED_RISKS} penilaian risiko.`
                    : 'Belum ada satuan kerja yang berstatus selesai penuh.'}
                </p>
                <div
                  className="mt-3.5 h-[7px] w-full overflow-hidden rounded-full bg-[#dfeaec]"
                  aria-hidden="true"
                >
                  <span
                    className="block h-full w-full origin-left rounded-full bg-[#238c80] transition-transform duration-700 ease-out"
                    style={{
                      transform: `scaleX(${totalSatker > 0 ? completedSatkerCount / totalSatker : 0})`,
                    }}
                  />
                </div>
                <p className="m-0 mt-2 text-[13px] text-[#536c7d]">
                  {completedSatkerCount} dari {totalSatker} satker selesai
                  menilai
                </p>
              </div>
            </div>

            <ControlStackPanel
              subtitle="Proporsi klaim efektivitas kontrol wajib di seluruh satuan kerja."
              counts={scopedControlCounts}
            />
          </section>

          {/* Table section */}
          <section className="pt-6" aria-labelledby="pusat-list-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="pusat-list-title"
                  className="m-0 text-[21px] font-bold tracking-[-0.035em] text-[#15324b]"
                >
                  Daftar Monitoring Penilaian Risiko Satker
                </h2>
                <p className="m-0 mt-1 text-[14px] text-[#536c7d]">
                  Pemetaan UPG Tingkat 1, Tingkat 2, dan Tingkat 3 seluruh
                  wilayah.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={effectiveUpgFilter}
                  disabled={isSingleLevelLocked}
                  onChange={(e) => setUpgFilter(e.target.value)}
                  aria-label="Filter tingkat UPG"
                  className="h-[38px] rounded-[9px] border border-[#cbdde2] bg-white px-3 text-[13.5px] font-medium text-[#15324b] focus:border-[#238c80] focus:outline-none disabled:bg-[#eef6f6]"
                >
                  {!isSingleLevelLocked && (
                    <option value="ALL">Semua Tingkat UPG</option>
                  )}
                  {availableLevels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>

                <select
                  value={upg2Filter}
                  onChange={(e) => setUpg2Filter(e.target.value)}
                  aria-label="Filter wilayah UPG Tingkat 2"
                  className="h-[38px] max-w-[230px] rounded-[9px] border border-[#cbdde2] bg-white px-3 text-[13.5px] font-medium text-[#15324b] focus:border-[#238c80] focus:outline-none"
                >
                  <option value="ALL">Semua Wilayah UPG Tk. 2</option>
                  {UPG_TINGKAT_2_LIST.map((u2) => (
                    <option key={u2.uniqueId} value={u2.uniqueId}>
                      {u2.namaSatker}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter status penilaian"
                  className="h-[38px] rounded-[9px] border border-[#cbdde2] bg-white px-3 text-[13.5px] font-medium text-[#15324b] focus:border-[#238c80] focus:outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="BELUM SELESAI">Belum selesai</option>
                </select>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#536c7d]" />
                  <input
                    type="search"
                    value={satkerSearch}
                    onChange={(e) => setSatkerSearch(e.target.value)}
                    placeholder="Cari nama satker…"
                    aria-label="Cari nama satker"
                    className="h-[38px] w-[210px] max-w-full rounded-[9px] border border-[#cbdde2] bg-white pl-8 pr-3 text-[14px] text-[#15324b] placeholder:text-[#7c94a3] focus:border-[#238c80] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-auto rounded-[12px] border border-[#d8e6e9] bg-white">
              <table className="w-full min-w-[940px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#e8f1f4] text-[12px] font-bold tracking-[0.035em] text-[#334e64] uppercase">
                    <th className="px-3.5 py-3.5 whitespace-nowrap">No.</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">
                      Tingkat UPG
                    </th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">
                      Nama satker
                    </th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">
                      Wilayah / Induk UPG Tk. 2
                    </th>
                    <th className="px-3.5 py-3.5 text-center whitespace-nowrap">
                      Jumlah risiko
                    </th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">
                      Status penilaian
                    </th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">
                      Skor & monitoring
                    </th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-8 text-center text-[14px] text-[#536c7d]"
                      >
                        Tidak ada satker yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row, idx) => {
                      const parentUpg2 = getParentUpg2Satker(row.satker);
                      const childCount =
                        row.satker.upgLevel === 'UPG Tingkat 2'
                          ? getChildSatkersByUpg2(row.satker.uniqueId).length
                          : 0;
                      const monitoringBadgeClass =
                        row.statusMonitoring === 'Selesai Monitoring'
                          ? 'bg-[#dff3ea] text-[#1b6252]'
                          : row.statusMonitoring === 'Perlu Perbaikan'
                            ? 'bg-[#fde8e8] text-[#9b1c24]'
                            : row.statusMonitoring === 'Dalam Proses Evaluasi'
                              ? 'bg-[#e6eef8] text-[#2c5282]'
                              : 'bg-[#eef6f6] text-[#536c7d]';
                      return (
                        <tr
                          key={row.satker.uniqueId}
                          className="border-t border-[#e4edf0] transition-colors hover:bg-[#f4f9fa]"
                        >
                          <td className="font-mono-num px-3.5 py-3.5 text-[14px] text-[#536c7d]">
                            {idx + 1}
                          </td>
                          <td className="px-3.5 py-3.5 text-[13px] font-semibold whitespace-nowrap text-[#245e76]">
                            {row.satker.upgLevel}
                          </td>
                          <td className="px-3.5 py-3.5 text-[14px] font-semibold text-[#15324b]">
                            {row.satker.namaSatker}
                          </td>
                          <td className="px-3.5 py-3.5 text-[12.5px] text-[#536c7d]">
                            {row.satker.upgLevel === 'UPG Tingkat 3' &&
                            parentUpg2 ? (
                              <div>
                                <div className="font-semibold text-[#15324b]">
                                  {parentUpg2.namaSatker}
                                </div>
                                {row.satker.wilayah && (
                                  <div className="text-[11.5px] text-[#536c7d]">
                                    {row.satker.wilayah}
                                  </div>
                                )}
                              </div>
                            ) : row.satker.upgLevel === 'UPG Tingkat 2' ? (
                              <div>
                                <div className="font-semibold text-[#15324b]">
                                  {row.satker.wilayah ?? 'Wilayah Banding'}
                                </div>
                                <div className="text-[11.5px] text-[#158573]">
                                  {childCount} satker di bawahnya
                                </div>
                              </div>
                            ) : (
                              <span>
                                {row.satker.wilayah ?? 'Tingkat Pusat'}
                              </span>
                            )}
                          </td>
                          <td className="font-mono-num px-3.5 py-3.5 text-center text-[13.5px] font-bold text-[#15324b] whitespace-nowrap">
                            <div>{row.jumlahRisiko}</div>
                            <span
                              className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                row.jumlahRisiko >= MIN_REQUIRED_RISKS
                                  ? 'bg-[#dff3ea] text-[#1b6252]'
                                  : 'bg-[#fff0dc] text-[#77501c]'
                              }`}
                            >
                              {row.jumlahRisiko >= MIN_REQUIRED_RISKS
                                ? '≥ 10 risiko'
                                : '< 10 risiko'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${
                                row.statusPenilaian === 'SELESAI'
                                  ? 'bg-[#dff3ea] text-[#1b6252]'
                                  : 'bg-[#fff0dc] text-[#77501c]'
                              }`}
                            >
                              {row.statusPenilaian === 'SELESAI'
                                ? 'Selesai'
                                : 'Belum selesai'}
                            </span>
                          </td>
                          <td className="px-3.5 py-3.5 text-[12.5px]">
                            <div className="font-mono-num font-bold text-[#15324b]">
                              {row.skorPpg.toFixed(2)}%
                            </div>
                            <span
                              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${monitoringBadgeClass}`}
                            >
                              {row.statusMonitoring}
                            </span>
                          </td>
                          <td className="px-3.5 py-3.5 whitespace-nowrap">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailSatker(row.satker)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[#cbdde2] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#15324b] transition-colors hover:bg-[#eef6f6]"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#158573]" />
                                <span>Detail</span>
                              </button>
                              {onEvaluateSatker && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onEvaluateSatker(row.satker.uniqueId)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] bg-[#158573] px-2.5 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-[#116d5e]"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  <span>Evaluasi</span>
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenRiskFormForSatker(row.satker.uniqueId)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[#cbdde2] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#15324b] transition-colors hover:bg-[#eef6f6]"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#d8e6e9] px-6 py-3.5 text-[12px] text-[#536c7d] sm:px-10 lg:px-14">
          <span>Program Pengendalian Gratifikasi · {year}</span>
          <span>
            Ringkasan penilaian aktual {totalSatker} satuan kerja (UPG 1, 2, dan
            3)
          </span>
        </footer>
      </div>

      {detailModal}
    </div>
  );
}
