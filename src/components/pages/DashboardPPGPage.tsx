import { useEffect, useState } from 'react';
import {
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

function readDetailedDraftMetrics(
  satker: MasterSatker,
  recommendedRisks: UnifiedRiskItem[],
  riskMatrix: RiskMatrixConfig
): {
  saved: number;
  complete: number;
  effective: number;
  mandatory: number;
  highOrExtremeResidual: number;
} {
  const rawMap = readRawDraftMap(satker.uniqueId);
  const res = {
    saved: 0,
    complete: 0,
    effective: 0,
    mandatory: 0,
    highOrExtremeResidual: 0,
  };
  if (!rawMap) return res;

  recommendedRisks.forEach((riskItem, idx) => {
    const entry = rawMap[riskItem.kodeRisiko];
    if (!entry || typeof entry !== 'object') return;
    const mappedCtrls = getMandatoryControlsForRisk(
      riskItem.kodeRisiko,
      idx,
      satker.upgLevel
    ).controls;
    const ev = evaluateDraftRisk(entry, mappedCtrls.length);
    if (!ev.started) return;

    res.saved += 1;
    if (ev.complete) res.complete += 1;
    res.mandatory += ev.controls.length;
    res.effective += ev.controls.filter(
      (c) => c.klaimEfektivitas === 'Efektif'
    ).length;

    const resCat = getMatrixRiskCategory(
      riskMatrix,
      isValidLevel(entry.residualProb) ? entry.residualProb : '',
      isValidLevel(entry.residualImpact) ? entry.residualImpact : ''
    );
    if (resCat === 'Tinggi' || resCat === 'Ekstrim/Sangat Tinggi') {
      res.highOrExtremeResidual += 1;
    }
  });

  return res;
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

interface SegmentedChartItem {
  label: string;
  color: string;
  count: number;
}

function SegmentedStatusChart({
  title,
  items,
  total,
  withDivider = false,
}: {
  title: string;
  items: SegmentedChartItem[];
  total: number;
  withDivider?: boolean;
}) {
  return (
    <div
      className={
        withDivider
          ? 'border-t border-[#d8e6e9] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5'
          : 'border-t border-[#d8e6e9] pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5'
      }
    >
      <h3 className="m-0 mb-3 text-[16px] font-bold tracking-[-0.02em] text-[#15324b]">
        {title}
      </h3>
      <div
        className="my-4 flex h-[9px] w-full gap-[3px] overflow-hidden rounded-full bg-[#dce7eb]"
        aria-hidden="true"
      >
        {total > 0 &&
          items.map((item) => {
            if (!item.count) return null;
            return (
              <span
                key={item.label}
                className="block h-full origin-left rounded-full transition-all duration-500"
                style={{
                  flex: item.count,
                  backgroundColor: item.color,
                }}
              />
            );
          })}
      </div>
      <div className="grid gap-1.5 text-[12px] text-[#355366]">
        {items.map((item) => {
          const pct = total > 0 ? Math.round((item.count * 100) / total) : 0;
          return (
            <div
              key={item.label}
              className="grid grid-cols-[9px_1fr_auto] items-center gap-2"
            >
              <i
                className="inline-block h-[7px] w-[7px] rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-[#536c7d]">{item.label}</span>
              <b className="font-mono-num font-bold text-[#15324b] tabular-nums">
                {item.count} ({pct}%)
              </b>
            </div>
          );
        })}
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

  const recommended15 = getRecommended15Risks(riskLibrary);

  const satkerRows = scopedSatkers.map((satker) => {
    const satkerAssessments = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const hasSavedAssessments = satkerAssessments.length > 0;
    const savedCompletedCount = satkerAssessments.filter(
      isRiskAssessmentComplete
    ).length;

    const draftMetrics = !hasSavedAssessments
      ? readDetailedDraftMetrics(satker, recommended15, riskMatrix)
      : null;

    const jumlahRisiko = hasSavedAssessments
      ? satkerAssessments.length
      : (draftMetrics?.saved ?? 0);
    const completedCount = hasSavedAssessments
      ? savedCompletedCount
      : (draftMetrics?.complete ?? 0);

    const allComplete =
      hasSavedAssessments &&
      satkerAssessments.length >= MIN_REQUIRED_RISKS &&
      savedCompletedCount === satkerAssessments.length;

    const statusPenilaian: 'SELESAI' | 'BELUM SELESAI' = allComplete
      ? 'SELESAI'
      : 'BELUM SELESAI';
    const progressLabel:
      | 'Selesai menilai'
      | 'Sedang mengisi'
      | 'Belum mengisi' = allComplete
      ? 'Selesai menilai'
      : jumlahRisiko > 0
        ? 'Sedang mengisi'
        : 'Belum mengisi';

    const evalRecord = ppgEvaluations[`${year}::${satker.uniqueId}`];
    const hasEvalEntries = Boolean(
      evalRecord && Object.keys(evalRecord.entries ?? {}).length > 0
    );
    const skorPpg = computePpgScoreSummary(evalRecord?.entries).earnedScore;
    const statusMonitoring = deriveSatkerMonitoringStatus(
      evalRecord,
      satkerAssessments
    );

    let efektifCount = 0;
    let totalControlCount = 0;
    if (hasSavedAssessments) {
      satkerAssessments.forEach((rec) => {
        rec.controls.forEach((ctrl) => {
          totalControlCount += 1;
          if (ctrl.klaimEfektivitas === 'Efektif') efektifCount += 1;
        });
      });
    } else if (draftMetrics) {
      efektifCount = draftMetrics.effective;
      totalControlCount = draftMetrics.mandatory;
    }

    return {
      satker,
      assessments: satkerAssessments,
      jumlahRisiko,
      completedCount,
      efektifCount,
      totalControlCount,
      statusPenilaian,
      progressLabel,
      hasSavedAssessments,
      hasEvalEntries,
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

  const isMonitoringMode = riskActivityMode === 'Monitoring';
  const phaseBadgeText = isMonitoringMode
    ? `${riskActivityMode} · ${riskMonitoringQuarter}`
    : `${riskActivityMode} · ${year}`;

  const renderEvaluatorToolbar = () => (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <div
        className="flex flex-wrap gap-1 rounded-full bg-[#e4eff0] p-1"
        role="group"
        aria-label="Mode monev"
      >
        {(['Monitoring', 'Evaluasi'] as const).map((modeOption) => {
          const active = riskActivityMode === modeOption;
          return (
            <button
              key={modeOption}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeRiskActivityMode(modeOption)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#102b4e] text-white'
                  : 'bg-transparent text-[#315169] hover:text-[#102b4e]'
              }`}
            >
              {modeOption}
            </button>
          );
        })}
      </div>

      <label className="inline-flex items-center gap-2.5 text-[14px] font-medium text-[#15324b]">
        <span>Triwulan</span>
        <select
          value={riskMonitoringQuarter}
          onChange={(e) =>
            onChangeRiskMonitoringQuarter(e.target.value as QuarterPeriod)
          }
          aria-label="Pilih triwulan pelaksanaan"
          className="rounded-[8px] border border-[#bed3d8] bg-white px-2.5 py-1.5 text-[14px] text-[#15324b] focus:border-[#238c80] focus:outline-none"
        >
          {QUARTER_OPTIONS.map((qtr) => (
            <option key={qtr} value={qtr}>
              {qtr}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        onClick={handleExportGolKpk}
        className="ml-auto inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-[#b6d5d3] bg-[#e1f2ef] px-4 py-2.5 text-[13.5px] font-bold text-[#12393d] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#cdeae5] whitespace-nowrap max-sm:ml-0"
      >
        <FileSpreadsheet className="h-4 w-4 text-[#158573]" />
        <span>Ekspor Excel (GOL KPK)</span>
      </button>
    </div>
  );

  const renderEvaluatorTable = (
    rowsToRender: typeof satkerRows,
    emptyMessage: string,
    actionLabel: 'Monev' | 'Evaluasi',
    showUpgBadgeInSub: boolean
  ) => {
    const headings = isMonitoringMode
      ? [
          'No.',
          'Satuan kerja',
          'Progres penilaian risiko',
          'Kontrol efektif',
          'Status penilaian',
          'Skor & status Monev',
          'Aksi',
        ]
      : [
          'No.',
          'Satuan kerja',
          'Skor & status Monev',
          'Kontrol efektif',
          'Status penilaian',
          'Progres penilaian risiko',
          'Aksi',
        ];

    return (
      <div className="overflow-auto rounded-[12px] border border-[#d8e6e9] bg-white">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="bg-[#e8f1f4] text-[12px] font-bold tracking-[0.035em] text-[#334e64] uppercase">
              {headings.map((heading) => (
                <th key={heading} className="px-3.5 py-3.5 whitespace-nowrap">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowsToRender.length === 0 ? (
              <tr>
                <td
                  colSpan={headings.length}
                  className="px-4 py-8 text-center text-[14px] text-[#536c7d]"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rowsToRender.map((row, idx) => {
                const denom = Math.max(
                  row.hasSavedAssessments
                    ? row.jumlahRisiko
                    : TARGET_MANDATORY_RISKS,
                  TARGET_MANDATORY_RISKS
                );
                const rowPct = Math.min(
                  100,
                  Math.round((row.completedCount * 100) / denom)
                );
                const parentUpg2 = showUpgBadgeInSub
                  ? getParentUpg2Satker(row.satker)
                  : undefined;

                const subLocation = showUpgBadgeInSub
                  ? row.satker.upgLevel === 'UPG Tingkat 3' && parentUpg2
                    ? `${row.satker.upgLevel} · ${parentUpg2.namaSatker}`
                    : `${row.satker.upgLevel}${row.satker.wilayah ? ` · ${row.satker.wilayah}` : ''}`
                  : `${row.satker.upgLevel}${row.satker.wilayah ? ` · ${row.satker.wilayah}` : ''}`;

                const progressCell = (
                  <td className="px-3.5 py-3.5">
                    <strong className="font-mono-num block text-[14px] font-bold text-[#15324b]">
                      {row.completedCount} / {denom}
                    </strong>
                    <div
                      className="mt-1.5 h-[5px] w-[90px] overflow-hidden rounded-[8px] bg-[#e1ebee]"
                      aria-hidden="true"
                    >
                      <span
                        className="block h-full rounded-[8px] bg-[#208678]"
                        style={{ width: `${rowPct}%` }}
                      />
                    </div>
                    <span className="mt-1 block text-[12px] text-[#536c7d]">
                      {row.jumlahRisiko}{' '}
                      {row.hasSavedAssessments ? 'tersimpan' : 'draf'} · minimum{' '}
                      {MIN_REQUIRED_RISKS}
                    </span>
                  </td>
                );

                const monevCell = (
                  <td className="px-3.5 py-3.5">
                    <strong className="font-mono-num block text-[14px] font-bold text-[#15324b]">
                      {row.hasEvalEntries || row.skorPpg > 0
                        ? `${row.skorPpg.toFixed(2)}%`
                        : '—'}
                    </strong>
                    <span className="mt-0.5 block text-[12px] text-[#536c7d]">
                      {row.statusMonitoring}
                    </span>
                  </td>
                );

                const statusBadgeClass =
                  row.progressLabel === 'Selesai menilai'
                    ? 'bg-[#dff3ea] text-[#1b6252]'
                    : row.progressLabel === 'Sedang mengisi'
                      ? 'bg-[#e6eef8] text-[#2c5282]'
                      : 'bg-[#fff0dc] text-[#77501c]';

                return (
                  <tr
                    key={row.satker.uniqueId}
                    className="border-t border-[#e4edf0] transition-colors hover:bg-[#f4f9fa]"
                  >
                    <td className="font-mono-num px-3.5 py-3.5 text-[14px] text-[#536c7d]">
                      {idx + 1}
                    </td>
                    <td className="min-w-[240px] px-3.5 py-3.5">
                      <strong className="block text-[14px] font-bold text-[#15324b]">
                        {row.satker.namaSatker}
                      </strong>
                      <span className="mt-0.5 block text-[12px] text-[#536c7d]">
                        {subLocation}
                      </span>
                    </td>
                    {isMonitoringMode ? progressCell : monevCell}
                    <td className="font-mono-num px-3.5 py-3.5 text-[14px] font-medium text-[#15324b] whitespace-nowrap">
                      {row.totalControlCount > 0
                        ? `${row.efektifCount} / ${row.totalControlCount}`
                        : '—'}
                    </td>
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap ${statusBadgeClass}`}
                      >
                        {row.progressLabel}
                      </span>
                    </td>
                    {isMonitoringMode ? monevCell : progressCell}
                    <td className="px-3.5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailSatker(row.satker)}
                          aria-label={`Detail ${row.satker.namaSatker}`}
                          className="cursor-pointer rounded-[7px] border-0 bg-[#e5f2f1] px-2.5 py-1.5 text-[13px] font-semibold text-[#174944] transition-all hover:brightness-95 whitespace-nowrap"
                        >
                          Detail
                        </button>
                        {onEvaluateSatker && (
                          <button
                            type="button"
                            onClick={() => onEvaluateSatker(row.satker.uniqueId)}
                            aria-label={`${actionLabel} ${row.satker.namaSatker}`}
                            className="cursor-pointer rounded-[7px] border-0 bg-[#102b4e] px-2.5 py-1.5 text-[13px] font-semibold text-white transition-all hover:brightness-115 whitespace-nowrap"
                          >
                            {actionLabel}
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
    );
  };

  if (isUpg2Evaluator) {
    const ownAssessments = assessments.filter(
      (a) => a.satkerUniqueId === activeUpg2.uniqueId
    );
    const ownHasSaved = ownAssessments.length > 0;
    const ownSavedRisks = ownAssessments.length;
    const ownCompletedRisks = ownAssessments.filter(
      isRiskAssessmentComplete
    ).length;
    const ownDraftMetrics = !ownHasSaved
      ? readDetailedDraftMetrics(activeUpg2, recommended15, riskMatrix)
      : null;

    const ownTotalSaved = ownHasSaved
      ? ownSavedRisks
      : (ownDraftMetrics?.saved ?? 0);
    const ownCompleted = ownHasSaved
      ? ownCompletedRisks
      : (ownDraftMetrics?.complete ?? 0);
    const ownIsComplete =
      ownHasSaved &&
      ownSavedRisks >= MIN_REQUIRED_RISKS &&
      ownCompletedRisks === ownSavedRisks;

    const ownStatusLabel = ownIsComplete
      ? 'Selesai menilai'
      : ownTotalSaved > 0
        ? 'Sedang mengisi'
        : 'Belum mengisi';
    const ownStatusColorClass = ownIsComplete
      ? 'text-[#1b6252]'
      : ownTotalSaved > 0
        ? 'text-[#2c5282]'
        : 'text-[#84531b]';

    let ownEfektif = 0;
    let ownTotalControls = 0;
    let ownHighOrExtremeResidual = 0;
    if (ownHasSaved) {
      ownAssessments.forEach((rec) => {
        rec.controls.forEach((ctrl) => {
          ownTotalControls += 1;
          if (ctrl.klaimEfektivitas === 'Efektif') ownEfektif += 1;
        });
        const resCat = getMatrixRiskCategory(
          riskMatrix,
          rec.residualProb,
          rec.residualImpact
        );
        if (resCat === 'Tinggi' || resCat === 'Ekstrim/Sangat Tinggi') {
          ownHighOrExtremeResidual += 1;
        }
      });
    } else if (ownDraftMetrics) {
      ownEfektif = ownDraftMetrics.effective;
      ownTotalControls = ownDraftMetrics.mandatory;
      ownHighOrExtremeResidual = ownDraftMetrics.highOrExtremeResidual;
    }

    const ownEvalRecord = ppgEvaluations[`${year}::${activeUpg2.uniqueId}`];
    const ownHasEvalEntries = Boolean(
      ownEvalRecord && Object.keys(ownEvalRecord.entries ?? {}).length > 0
    );
    const ownSkorPpg = computePpgScoreSummary(ownEvalRecord?.entries).earnedScore;
    const ownMonitoringStatus = deriveSatkerMonitoringStatus(
      ownEvalRecord,
      ownAssessments
    );

    const ownDenominator = ownHasSaved
      ? Math.max(ownSavedRisks, TARGET_MANDATORY_RISKS)
      : TARGET_MANDATORY_RISKS;
    const ownProgressPct = Math.min(
      100,
      Math.round((ownCompleted * 100) / ownDenominator)
    );

    const childTotalCount = satkerRows.length;
    const childDoneCount = satkerRows.filter(
      (r) => r.progressLabel === 'Selesai menilai'
    ).length;
    const childInProgressCount = satkerRows.filter(
      (r) => r.progressLabel === 'Sedang mengisi'
    ).length;
    const childNotStartedCount =
      childTotalCount - childDoneCount - childInProgressCount;
    const childDonePct =
      childTotalCount > 0
        ? Math.round((childDoneCount * 100) / childTotalCount)
        : 0;
    const childTotalRisks = satkerRows.reduce(
      (sum, r) => sum + r.jumlahRisiko,
      0
    );
    const childEvaluatedRows = satkerRows.filter(
      (r) => r.hasEvalEntries || r.skorPpg > 0
    );
    const childAvgScore =
      childEvaluatedRows.length > 0
        ? childEvaluatedRows.reduce((sum, r) => sum + r.skorPpg, 0) /
          childEvaluatedRows.length
        : null;

    const childProgressChartItems: SegmentedChartItem[] = [
      { label: 'Selesai menilai', color: '#278872', count: childDoneCount },
      { label: 'Sedang mengisi', color: '#527db3', count: childInProgressCount },
      { label: 'Belum mengisi', color: '#bb802c', count: childNotStartedCount },
    ];

    const childMonevChartItems: SegmentedChartItem[] = [
      {
        label: 'Selesai Monitoring',
        color: '#278872',
        count: satkerRows.filter(
          (r) => r.statusMonitoring === 'Selesai Monitoring'
        ).length,
      },
      {
        label: 'Dalam Proses Evaluasi',
        color: '#527db3',
        count: satkerRows.filter(
          (r) => r.statusMonitoring === 'Dalam Proses Evaluasi'
        ).length,
      },
      {
        label: 'Perlu Perbaikan',
        color: '#b95853',
        count: satkerRows.filter(
          (r) => r.statusMonitoring === 'Perlu Perbaikan'
        ).length,
      },
      {
        label: 'Belum Dievaluasi',
        color: '#91a5ba',
        count: satkerRows.filter(
          (r) => r.statusMonitoring === 'Belum Dievaluasi'
        ).length,
      },
    ];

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
                  UPG Tingkat 2 ·{' '}
                  {activeUpg2.wilayah ?? 'Wilayah Kerja UPG Tingkat 2'}
                </p>
                <h1 className="m-0 mb-3 text-[clamp(34px,4.8vw,72px)] leading-none font-bold tracking-[-0.045em] text-white">
                  Dashboard Evaluator PPG
                </h1>
                <p className="m-0 text-[15px] leading-relaxed text-[#cedce9]">
                  {activeUpg2.namaSatker} · Penilaian mandiri dan monitoring
                  wilayah
                </p>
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

            {renderEvaluatorToolbar()}

            {/* Highlighted Own Satker Card */}
            <section
              className="rounded-[16px] bg-[#eaf4f3] p-5 sm:p-7"
              aria-labelledby="own-title"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="m-0 mb-1.5 text-[12px] font-bold tracking-[0.10em] text-[#286b69] uppercase">
                    Progres satker sendiri · UPG Tingkat 2
                  </p>
                  <h2
                    id="own-title"
                    className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                  >
                    {activeUpg2.namaSatker}
                  </h2>
                  <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                    {ownHasSaved
                      ? `Progres penilaian risiko tersimpan untuk periode ${riskMonitoringQuarter} (${year}).`
                      : ownTotalSaved > 0
                        ? `Draf penilaian risiko tersimpan di browser ini untuk ${riskMonitoringQuarter}.`
                        : `Belum ada penilaian risiko tersimpan untuk ${riskMonitoringQuarter}.`}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  {ownHasSaved && (
                    <button
                      type="button"
                      onClick={() => setDetailSatker(activeUpg2)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#b6d5d3] bg-white px-3.5 py-2.5 text-[13.5px] font-semibold text-[#12393d] transition-colors hover:bg-[#f4f9fa] whitespace-nowrap"
                    >
                      <Eye className="h-4 w-4 text-[#158573]" />
                      <span>Lihat Detail</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenRiskFormForSatker(activeUpg2.uniqueId)}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#94e3d8] px-4.5 py-2.5 text-[14px] font-bold text-[#12393d] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#b1efe7] whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>
                      {ownHasSaved
                        ? 'Edit Penilaian Risiko'
                        : ownTotalSaved > 0
                          ? 'Lanjutkan Penilaian Risiko'
                          : 'Isi Penilaian Risiko'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[14px]">
                <strong className="font-bold text-[#15324b]">
                  Status Penilaian Mandiri ·{' '}
                  <span className={ownStatusColorClass}>{ownStatusLabel}</span>
                </strong>
                <span className="font-mono-num text-[#355366]">
                  {ownProgressPct}% · {ownCompleted} / {ownDenominator} risiko
                  lengkap
                </span>
              </div>

              <div
                className="mt-2.5 h-[7px] w-full overflow-hidden rounded-full bg-[#d5e5e7]"
                aria-hidden="true"
              >
                <span
                  className="block h-full w-full origin-left rounded-full bg-[#238c80] transition-transform duration-700 ease-out"
                  style={{
                    transform: `scaleX(${Math.min(1, ownProgressPct / 100)})`,
                  }}
                />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-[#cddfe0] pt-4 lg:grid-cols-4">
                <div>
                  <dt className="text-[13px] text-[#536c7d]">
                    Risiko tersimpan
                  </dt>
                  <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                    {ownTotalSaved} / {ownDenominator}
                  </dd>
                  <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                    {ownCompleted} selesai · minimum {MIN_REQUIRED_RISKS} risiko
                  </small>
                </div>

                <div>
                  <dt className="text-[13px] text-[#536c7d]">
                    Kontrol wajib efektif
                  </dt>
                  <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                    {ownEfektif} / {ownTotalControls}
                  </dd>
                  <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                    Penilaian mandiri
                  </small>
                </div>

                <div>
                  <dt className="text-[13px] text-[#536c7d]">
                    Residual tinggi / ekstrem
                  </dt>
                  <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                    {ownTotalSaved > 0 ? ownHighOrExtremeResidual : '—'}
                  </dd>
                  <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                    {ownTotalSaved > 0
                      ? 'Berdasarkan matriks risiko residual'
                      : 'Menunggu penilaian residual'}
                  </small>
                </div>

                <div>
                  <dt className="text-[13px] text-[#536c7d]">
                    Skor evaluasi PPG
                  </dt>
                  <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                    {ownHasEvalEntries || ownSkorPpg > 0
                      ? `${ownSkorPpg.toFixed(1)}%`
                      : '—'}
                  </dd>
                  <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                    {ownMonitoringStatus}
                  </small>
                </div>
              </dl>
            </section>

            {/* Region 3-Column Summary */}
            <section
              className="border-b border-[#d8e6e9] py-7"
              aria-labelledby="region-title"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="m-0 mb-1.5 text-[12px] font-bold tracking-[0.10em] text-[#286b69] uppercase">
                    Wilayah hukum
                  </p>
                  <h2
                    id="region-title"
                    className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                  >
                    Progres anak satker
                  </h2>
                  <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                    {childTotalCount} satuan kerja UPG Tingkat 3 di bawah{' '}
                    {activeUpg2.namaSatker}.
                  </p>
                </div>

                <span className="inline-block whitespace-nowrap rounded-full bg-[#fff0dc] px-3 py-1 text-[12px] font-semibold text-[#77501c]">
                  {phaseBadgeText}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1fr]">
                <div className="md:col-span-2 lg:col-span-1">
                  <h3 className="m-0 mb-3 text-[16px] font-bold tracking-[-0.02em] text-[#15324b]">
                    Ringkasan wilayah
                  </h3>
                  <dl className="m-0">
                    <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                      <dt className="text-[#536c7d]">Total anak satker</dt>
                      <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                        {childTotalCount} satker
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                      <dt className="text-[#536c7d]">Selesai menilai</dt>
                      <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                        {childDoneCount} satker ({childDonePct}%)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                      <dt className="text-[#536c7d]">
                        Dalam pengisian / belum selesai
                      </dt>
                      <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                        {childTotalCount - childDoneCount} satker
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                      <dt className="text-[#536c7d]">
                        Total risiko teridentifikasi
                      </dt>
                      <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                        {childTotalRisks} risiko
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                      <dt className="text-[#536c7d]">
                        Rata-rata skor PPG wilayah
                      </dt>
                      <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                        {childAvgScore !== null
                          ? `${childAvgScore.toFixed(2)}%`
                          : '—'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <SegmentedStatusChart
                  title="Penilaian Mandiri Anak Satker"
                  items={childProgressChartItems}
                  total={childTotalCount}
                />

                <SegmentedStatusChart
                  title="Status Monev Wilayah"
                  items={childMonevChartItems}
                  total={childTotalCount}
                  withDivider
                />
              </div>
            </section>

            {/* Child Satker Table */}
            <section className="pt-6" aria-labelledby="upg2-list-title">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2
                    id="upg2-list-title"
                    className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                  >
                    Daftar Anak Satker
                  </h2>
                  <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                    Lihat progres penilaian dan buka Monev per satker.
                  </p>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#536c7d]" />
                  <input
                    type="search"
                    value={satkerSearch}
                    onChange={(e) => setSatkerSearch(e.target.value)}
                    placeholder="Cari anak satker…"
                    aria-label="Cari anak satker"
                    className="w-[240px] max-w-full rounded-[9px] border border-[#cbdde2] bg-white py-2 pl-8 pr-3 text-[14px] text-[#15324b] placeholder:text-[#7c94a3] focus:border-[#238c80] focus:outline-none"
                  />
                </div>
              </div>

              <div
                className="mb-3.5 flex flex-wrap gap-1.5"
                role="group"
                aria-label="Filter status penilaian"
              >
                {[
                  { key: 'ALL', label: `Semua (${childTotalCount})` },
                  { key: 'SELESAI', label: `Selesai (${childDoneCount})` },
                  {
                    key: 'BELUM SELESAI',
                    label: `Belum (${childTotalCount - childDoneCount})`,
                  },
                ].map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#102b4e] bg-[#102b4e] text-white'
                          : 'border-[#d4e3e7] bg-transparent text-[#315169] hover:bg-[#eaf4f3]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {renderEvaluatorTable(
                filteredRows,
                'Tidak ada anak satker yang cocok.',
                'Monev',
                false
              )}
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
  const nasionalInProgressCount = satkerRows.filter(
    (r) => r.progressLabel === 'Sedang mengisi'
  ).length;
  const nasionalNotStartedCount =
    totalSatker - completedSatkerCount - nasionalInProgressCount;
  const nasionalEvaluatedRows = satkerRows.filter(
    (r) => r.hasEvalEntries || r.skorPpg > 0
  );
  const nasionalAvgScore =
    nasionalEvaluatedRows.length > 0
      ? nasionalEvaluatedRows.reduce((sum, r) => sum + r.skorPpg, 0) /
        nasionalEvaluatedRows.length
      : null;

  const nasionalProgressChartItems: SegmentedChartItem[] = [
    { label: 'Selesai menilai', color: '#278872', count: completedSatkerCount },
    {
      label: 'Sedang mengisi',
      color: '#527db3',
      count: nasionalInProgressCount,
    },
    {
      label: 'Belum mengisi',
      color: '#bb802c',
      count: nasionalNotStartedCount,
    },
  ];

  const nasionalMonevChartItems: SegmentedChartItem[] = [
    {
      label: 'Selesai Monitoring',
      color: '#278872',
      count: satkerRows.filter(
        (r) => r.statusMonitoring === 'Selesai Monitoring'
      ).length,
    },
    {
      label: 'Dalam Proses Evaluasi',
      color: '#527db3',
      count: satkerRows.filter(
        (r) => r.statusMonitoring === 'Dalam Proses Evaluasi'
      ).length,
    },
    {
      label: 'Perlu Perbaikan',
      color: '#b95853',
      count: satkerRows.filter(
        (r) => r.statusMonitoring === 'Perlu Perbaikan'
      ).length,
    },
    {
      label: 'Belum Dievaluasi',
      color: '#91a5ba',
      count: satkerRows.filter(
        (r) => r.statusMonitoring === 'Belum Dievaluasi'
      ).length,
    },
  ];

  const nasionalStatusLabel =
    totalSatker > 0 && completedSatkerCount === totalSatker
      ? 'Selesai menilai'
      : completedSatkerCount > 0 || nasionalInProgressCount > 0
        ? 'Dalam progres'
        : 'Belum mengisi';
  const nasionalStatusColorClass =
    totalSatker > 0 && completedSatkerCount === totalSatker
      ? 'text-[#1b6252]'
      : completedSatkerCount > 0 || nasionalInProgressCount > 0
        ? 'text-[#2c5282]'
        : 'text-[#84531b]';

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
                UPG Pusat · Monitoring & Evaluasi Nasional
              </p>
              <h1 className="m-0 mb-3 text-[clamp(34px,4.8vw,72px)] leading-none font-bold tracking-[-0.045em] text-white">
                Dashboard Evaluator PPG
              </h1>
              <p className="m-0 text-[15px] leading-relaxed text-[#cedce9]">
                Seluruh Satuan Kerja · UPG Tingkat 1, 2, dan 3 seluruh Indonesia
              </p>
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

          {renderEvaluatorToolbar()}

          {/* Highlighted National Summary Card */}
          <section
            className="rounded-[16px] bg-[#eaf4f3] p-5 sm:p-7"
            aria-labelledby="pusat-own-title"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="m-0 mb-1.5 text-[12px] font-bold tracking-[0.10em] text-[#286b69] uppercase">
                  Ringkasan kepatuhan nasional · UPG Pusat
                </p>
                <h2
                  id="pusat-own-title"
                  className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                >
                  Seluruh Satuan Kerja ({totalSatker} Satker)
                </h2>
                <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                  {isMonitoringMode
                    ? `Sedang melaksanakan Monitoring (Monev) PPG periode ${riskMonitoringQuarter} (${year}).`
                    : `Sedang melaksanakan Evaluasi (Monev) PPG Tahun ${year}.`}
                </p>
              </div>

              <span className="inline-block whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#286b69]">
                Pustaka acuan · {riskLibraryLength} risiko
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <strong className="font-bold text-[#15324b]">
                Kepatuhan Penilaian Nasional ·{' '}
                <span className={nasionalStatusColorClass}>
                  {nasionalStatusLabel}
                </span>
              </strong>
              <span className="font-mono-num text-[#355366]">
                {completionPct}% · {completedSatkerCount} / {totalSatker} satker
                selesai
              </span>
            </div>

            <div
              className="mt-2.5 h-[7px] w-full overflow-hidden rounded-full bg-[#d5e5e7]"
              aria-hidden="true"
            >
              <span
                className="block h-full w-full origin-left rounded-full bg-[#238c80] transition-transform duration-700 ease-out"
                style={{
                  transform: `scaleX(${totalSatker > 0 ? completedSatkerCount / totalSatker : 0})`,
                }}
              />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-[#cddfe0] pt-4 lg:grid-cols-4">
              <div>
                <dt className="text-[13px] text-[#536c7d]">
                  Satker selesai menilai
                </dt>
                <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                  {completedSatkerCount} / {totalSatker}
                </dd>
                <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                  {incompleteSatkerCount} satker belum selesai
                </small>
              </div>

              <div>
                <dt className="text-[13px] text-[#536c7d]">
                  Risiko teridentifikasi
                </dt>
                <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                  {totalIdentifiedRisks}
                </dd>
                <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                  Minimum {MIN_REQUIRED_RISKS} risiko per satker
                </small>
              </div>

              <div>
                <dt className="text-[13px] text-[#536c7d]">
                  Kontrol wajib efektif
                </dt>
                <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                  {scopedControlCounts['Efektif']} / {totalScopedControls}
                </dd>
                <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                  Klaim efektivitas seluruh satker
                </small>
              </div>

              <div>
                <dt className="text-[13px] text-[#536c7d]">
                  Rata-rata skor PPG
                </dt>
                <dd className="font-mono-num m-0 mt-1 text-[23px] font-bold tracking-[-0.03em] text-[#15324b]">
                  {nasionalAvgScore !== null
                    ? `${nasionalAvgScore.toFixed(1)}%`
                    : '—'}
                </dd>
                <small className="mt-0.5 block text-[12px] text-[#536c7d]">
                  {nasionalEvaluatedRows.length} satker telah dievaluasi
                </small>
              </div>
            </dl>
          </section>

          {/* National 3-Column Summary */}
          <section
            className="border-b border-[#d8e6e9] py-7"
            aria-labelledby="pusat-region-title"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="m-0 mb-1.5 text-[12px] font-bold tracking-[0.10em] text-[#286b69] uppercase">
                  Cakupan nasional
                </p>
                <h2
                  id="pusat-region-title"
                  className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                >
                  Progres seluruh satker
                </h2>
                <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                  {totalSatker} satuan kerja UPG Tingkat 1, Tingkat 2, dan
                  Tingkat 3.
                </p>
              </div>

              <span className="inline-block whitespace-nowrap rounded-full bg-[#fff0dc] px-3 py-1 text-[12px] font-semibold text-[#77501c]">
                {phaseBadgeText}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1fr]">
              <div className="md:col-span-2 lg:col-span-1">
                <h3 className="m-0 mb-3 text-[16px] font-bold tracking-[-0.02em] text-[#15324b]">
                  Ringkasan nasional
                </h3>
                <dl className="m-0">
                  <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                    <dt className="text-[#536c7d]">Total satker</dt>
                    <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                      {totalSatker} satker
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                    <dt className="text-[#536c7d]">Selesai menilai</dt>
                    <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                      {completedSatkerCount} satker ({completionPct}%)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                    <dt className="text-[#536c7d]">
                      Dalam pengisian / belum selesai
                    </dt>
                    <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                      {incompleteSatkerCount} satker
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                    <dt className="text-[#536c7d]">
                      Total risiko teridentifikasi
                    </dt>
                    <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                      {totalIdentifiedRisks} risiko
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-[#d8e6e9] py-1.5 text-[13px]">
                    <dt className="text-[#536c7d]">
                      Rata-rata skor PPG nasional
                    </dt>
                    <dd className="font-mono-num m-0 font-bold whitespace-nowrap text-[#15324b]">
                      {nasionalAvgScore !== null
                        ? `${nasionalAvgScore.toFixed(2)}%`
                        : '—'}
                    </dd>
                  </div>
                </dl>
              </div>

              <SegmentedStatusChart
                title="Penilaian Mandiri Satker"
                items={nasionalProgressChartItems}
                total={totalSatker}
              />

              <SegmentedStatusChart
                title="Status Monev Nasional"
                items={nasionalMonevChartItems}
                total={totalSatker}
                withDivider
              />
            </div>
          </section>

          {/* Table section */}
          <section className="pt-6" aria-labelledby="pusat-list-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2
                  id="pusat-list-title"
                  className="m-0 text-[clamp(21px,2.3vw,32px)] leading-[1.15] font-bold tracking-[-0.04em] text-[#15324b]"
                >
                  Daftar Satker
                </h2>
                <p className="m-0 mt-1.5 text-[14px] text-[#536c7d]">
                  Pemetaan progres penilaian dan status Monev UPG Tingkat 1, 2,
                  dan 3.
                </p>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#536c7d]" />
                <input
                  type="search"
                  value={satkerSearch}
                  onChange={(e) => setSatkerSearch(e.target.value)}
                  placeholder="Cari nama satker…"
                  aria-label="Cari nama satker"
                  className="w-[240px] max-w-full rounded-[9px] border border-[#cbdde2] bg-white py-2 pl-8 pr-3 text-[14px] text-[#15324b] placeholder:text-[#7c94a3] focus:border-[#238c80] focus:outline-none"
                />
              </div>
            </div>

            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label="Filter status penilaian"
              >
                {[
                  { key: 'ALL', label: `Semua (${totalSatker})` },
                  { key: 'SELESAI', label: `Selesai (${completedSatkerCount})` },
                  {
                    key: 'BELUM SELESAI',
                    label: `Belum (${incompleteSatkerCount})`,
                  },
                ].map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#102b4e] bg-[#102b4e] text-white'
                          : 'border-[#d4e3e7] bg-transparent text-[#315169] hover:bg-[#eaf4f3]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={effectiveUpgFilter}
                  disabled={isSingleLevelLocked}
                  onChange={(e) => setUpgFilter(e.target.value)}
                  aria-label="Filter tingkat UPG"
                  className="rounded-[8px] border border-[#bed3d8] bg-white px-2.5 py-1.5 text-[13.5px] font-medium text-[#15324b] focus:border-[#238c80] focus:outline-none disabled:bg-[#eef6f6]"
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
                  className="max-w-[230px] rounded-[8px] border border-[#bed3d8] bg-white px-2.5 py-1.5 text-[13.5px] font-medium text-[#15324b] focus:border-[#238c80] focus:outline-none"
                >
                  <option value="ALL">Semua Wilayah UPG Tk. 2</option>
                  {UPG_TINGKAT_2_LIST.map((u2) => (
                    <option key={u2.uniqueId} value={u2.uniqueId}>
                      {u2.namaSatker}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {renderEvaluatorTable(
              filteredRows,
              'Tidak ada satker yang sesuai filter.',
              'Evaluasi',
              true
            )}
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
