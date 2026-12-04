import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  Edit3,
  FileSpreadsheet,
  Info,
  Landmark,
  List,
  MinusCircle,
  Network,
  Printer,
  Save,
  Search,
} from 'lucide-react';
import {
  computeWilayahBaselineSummary,
  createDefaultAnnualEvalRecord,
  createDefaultMonevRecord,
  createKupangSeedAnnualRecord,
  createKupangSeedMonevRecord,
  DEFAULT_UPG2_SATKER_ID,
  exportAnnualMonevExcel,
  exportKupangRekapExcel,
  exportMonevExcel,
  getParentUpg2Satker,
  getWilayahSatkersForUpg2,
  MASTER_SATKER_LIST,
  MONEV_ACTIVITIES,
  MONEV_PROGRAMS,
  MONEV_STATUS_OPTIONS,
  UPG_LEVELS,
  UPG_TINGKAT_2_LIST,
} from '../../data/ppgData';
import {
  AnnualEvalEntry,
  AnnualEvalSatkerRecord,
  ApplicabilityStatus,
  KupangSatkerStatus,
  KupangWilayahSatker,
  MonevActivityItem,
  MonevQuarterStatus,
  MonevSatkerRecord,
  UpgLevel,
  UserRole,
} from '../../types/upg';

interface MonevPPGPageProps {
  year: string;
  onYearChange: (year: string) => void;
  userRole: UserRole;
  activeUpg2Id?: string;
  initialSatkerName?: string | null;
  monevRecords: Record<string, MonevSatkerRecord>;
  annualRecords: Record<string, AnnualEvalSatkerRecord>;
  onSaveMonev: (record: MonevSatkerRecord) => void;
  onSaveAnnualRecord: (record: AnnualEvalSatkerRecord) => void;
}

type MonevViewTab = 'tahunan' | 'triwulanan';
type KupangMainTab = 'daftar' | 'rekap';

function getStatusCellStyle(status: MonevQuarterStatus): string {
  switch (status) {
    case 'Selesai':
      return 'bg-[#e2efda] text-[#1d6434] font-semibold';
    case 'Dalam Proses':
      return 'bg-[#fff2cc] text-[#855800] font-semibold';
    case 'Terkendala':
      return 'bg-[#fde8e8] text-[#b4232c] font-semibold';
    case 'Belum Dimulai':
      return 'bg-[#f1f5f9] text-[#475569] font-medium';
    case '—':
    default:
      return 'bg-white text-[#64748b] font-semibold';
  }
}

function getKupangStatusPillStyle(status: KupangSatkerStatus): {
  bg: string;
  text: string;
  dot: string;
} {
  switch (status) {
    case 'Selesai Evaluasi':
      return {
        bg: 'bg-[#e3f5e9]',
        text: 'text-[#156936]',
        dot: 'bg-[#198754]',
      };
    case 'Proses Audit':
      return {
        bg: 'bg-[#fef3d6]',
        text: 'text-[#945b00]',
        dot: 'bg-[#d98a0b]',
      };
    case 'Belum Diperiksa':
    default:
      return {
        bg: 'bg-[#e8edf3]',
        text: 'text-[#3f4f63]',
        dot: 'bg-[#64748b]',
      };
  }
}

function deriveKupangRowState(
  satker: KupangWilayahSatker,
  year: string,
  annualRecords: Record<string, AnnualEvalSatkerRecord>,
  monevRecords: Record<string, MonevSatkerRecord>
): { progress: number; status: KupangSatkerStatus; isModified: boolean } {
  const key = `${year}::${satker.uniqueId}`;
  const savedAnnual = annualRecords[key];
  const savedTriwulan = monevRecords[key];

  if (!savedAnnual?.updatedAt && !savedTriwulan?.updatedAt) {
    return {
      progress: satker.defaultProgress,
      status: satker.defaultStatus,
      isModified: false,
    };
  }

  let progress = satker.defaultProgress;
  if (savedAnnual?.updatedAt) {
    const totalWeight = MONEV_ACTIVITIES.reduce(
      (sum, act) => sum + (act.weight ?? 0),
      0
    );
    const totalObtained = MONEV_ACTIVITIES.reduce((sum, act) => {
      const val = savedAnnual.entries[act.code]?.score;
      return sum + (typeof val === 'number' ? val : 0);
    }, 0);
    progress =
      totalWeight > 0
        ? Math.min(100, Math.round((totalObtained / totalWeight) * 100))
        : 0;
  } else if (savedTriwulan?.updatedAt) {
    let scheduled = 0;
    let done = 0;
    MONEV_ACTIVITIES.forEach((act) => {
      const qs = savedTriwulan.statuses[act.code] ?? [];
      qs.forEach((st) => {
        if (st !== '—') {
          scheduled += 1;
          if (st === 'Selesai') done += 1;
        }
      });
    });
    progress = scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
  }

  const allAnnualComplete =
    Boolean(savedAnnual?.updatedAt) &&
    MONEV_ACTIVITIES.every((act) => {
      const e = savedAnnual?.entries[act.code];
      return e && e.valid !== 'Belum diisi' && e.score !== '';
    });

  let status: KupangSatkerStatus = 'Belum Diperiksa';
  if (progress >= 100 || (allAnnualComplete && progress >= 95)) {
    status = 'Selesai Evaluasi';
  } else if (progress > 0) {
    status = 'Proses Audit';
  }

  return { progress, status, isModified: true };
}

export function MonevPPGPage({
  year,
  onYearChange,
  userRole,
  activeUpg2Id,
  initialSatkerName,
  monevRecords,
  annualRecords,
  onSaveMonev,
  onSaveAnnualRecord,
}: MonevPPGPageProps) {
  const isKupangEvaluator = userRole === 'Evaluator (UPG Tingkat 2)';
  const canAccess =
    isKupangEvaluator || userRole === 'Evaluator (UPG Pusat)';
  const canEdit = canAccess;

  const activeUpg2 = useMemo(
    () =>
      UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === activeUpg2Id) ??
      UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === DEFAULT_UPG2_SATKER_ID) ??
      UPG_TINGKAT_2_LIST[0],
    [activeUpg2Id]
  );

  const activeWilayahSatkers = useMemo(
    () => getWilayahSatkersForUpg2(activeUpg2.uniqueId),
    [activeUpg2.uniqueId]
  );

  const activeWilayahBaseline = useMemo(
    () =>
      computeWilayahBaselineSummary(activeWilayahSatkers, activeUpg2.uniqueId),
    [activeWilayahSatkers, activeUpg2.uniqueId]
  );

  const shortPtName = activeUpg2.namaSatker.replace(
    /^Pengadilan Tinggi\s+/i,
    'PT '
  );

  // State for Wilayah view (Evaluator UPG Tingkat 2)
  const [kupangTab, setKupangTab] = useState<KupangMainTab>('daftar');
  const [kupangSearch, setKupangSearch] = useState<string>('');
  const [kupangExpanded, setKupangExpanded] = useState<boolean>(true);
  const [rekapStatusFilter, setRekapStatusFilter] = useState<
    'ALL' | KupangSatkerStatus
  >('ALL');
  const [detailKupangSatkerId, setDetailKupangSatkerId] = useState<
    string | null
  >(null);

  // State for Matriks view (both Evaluator UPG Pusat & Wilayah Detail Drilldown)
  const allowedUpgLevels: UpgLevel[] = isKupangEvaluator
    ? ['UPG Tingkat 2', 'UPG Tingkat 3']
    : UPG_LEVELS;
  const isSingleLevelLocked = allowedUpgLevels.length === 1;

  const [activeTab, setActiveTab] = useState<MonevViewTab>('tahunan');
  const [selectedUpg, setSelectedUpg] = useState<UpgLevel>(() =>
    isKupangEvaluator ? 'UPG Tingkat 3' : 'UPG Tingkat 2'
  );
  const effectiveUpg: UpgLevel = allowedUpgLevels.includes(selectedUpg)
    ? selectedUpg
    : allowedUpgLevels[0];
  const satkersForLevel = MASTER_SATKER_LIST.filter(
    (s) => s.upgLevel === effectiveUpg
  );
  const [selectedSatkerId, setSelectedSatkerId] = useState<string>(
    satkersForLevel[0]?.uniqueId ?? MASTER_SATKER_LIST[0].uniqueId
  );

  useEffect(() => {
    if (!isKupangEvaluator) {
      setDetailKupangSatkerId(null);
    }
    const scopeLevels: UpgLevel[] = isKupangEvaluator
      ? ['UPG Tingkat 2', 'UPG Tingkat 3']
      : UPG_LEVELS;

    if (!scopeLevels.includes(selectedUpg)) {
      const nextUpg = scopeLevels[0];
      setSelectedUpg(nextUpg);
      const list = MASTER_SATKER_LIST.filter((s) => s.upgLevel === nextUpg);
      if (list.length > 0) {
        setSelectedSatkerId(list[0].uniqueId);
      }
      setIsEditing(false);
    }
  }, [userRole, isKupangEvaluator, selectedUpg]);

  useEffect(() => {
    setDetailKupangSatkerId(null);
    setIsEditing(false);
  }, [activeUpg2.uniqueId]);

  useEffect(() => {
    if (!isKupangEvaluator) return;
    if (!initialSatkerName) {
      setDetailKupangSatkerId(null);
      setIsEditing(false);
      return;
    }
    const match = activeWilayahSatkers.find(
      (s) => s.namaSatker.toLowerCase() === initialSatkerName.toLowerCase()
    );
    if (match) {
      setDetailKupangSatkerId(match.uniqueId);
      setIsEditing(false);
    }
  }, [isKupangEvaluator, initialSatkerName, activeWilayahSatkers]);

  // Derived Wilayah rows & KPI summary
  const kupangComputed = useMemo(() => {
    const rows = activeWilayahSatkers.map((satker) => {
      const derived = deriveKupangRowState(
        satker,
        year,
        annualRecords,
        monevRecords
      );
      return {
        satker,
        ...derived,
      };
    });

    const anyModified = rows.some((r) => r.isModified);

    let selesaiEvaluasi = activeWilayahBaseline.selesaiEvaluasi;
    let prosesAudit = activeWilayahBaseline.prosesAudit;
    let belumDiperiksa = activeWilayahBaseline.belumDiperiksa;

    if (anyModified) {
      rows.forEach((r) => {
        if (!r.isModified) return;
        if (r.satker.defaultStatus === 'Selesai Evaluasi') selesaiEvaluasi -= 1;
        else if (r.satker.defaultStatus === 'Proses Audit') prosesAudit -= 1;
        else belumDiperiksa -= 1;

        if (r.status === 'Selesai Evaluasi') selesaiEvaluasi += 1;
        else if (r.status === 'Proses Audit') prosesAudit += 1;
        else belumDiperiksa += 1;
      });
      selesaiEvaluasi = Math.max(0, selesaiEvaluasi);
      prosesAudit = Math.max(0, prosesAudit);
      belumDiperiksa = Math.max(0, belumDiperiksa);
    }

    const totalSatker = activeWilayahSatkers.length;
    const selesaiPct = Math.round((selesaiEvaluasi / totalSatker) * 100);
    const prosesPct = Math.round((prosesAudit / totalSatker) * 100);
    const belumPct = Math.max(0, 100 - selesaiPct - prosesPct);
    const progresWilayah = anyModified
      ? selesaiPct
      : activeWilayahBaseline.progresWilayah;

    const finalRows = rows.map((r) => {
      if (r.satker.isParent && anyModified && !r.isModified) {
        return { ...r, progress: progresWilayah };
      }
      return r;
    });

    return {
      rows: finalRows,
      summary: {
        totalSatker,
        selesaiEvaluasi,
        prosesAudit,
        belumDiperiksa,
        selesaiPct,
        prosesPct,
        belumPct,
        progresWilayah,
      },
    };
  }, [
    year,
    annualRecords,
    monevRecords,
    activeWilayahSatkers,
    activeWilayahBaseline,
  ]);

  // Active Satker for detail matrix (either Wilayah drilldown or standard MASTER_SATKER_LIST)
  const selectedKupangSatker = useMemo(
    () =>
      detailKupangSatkerId
        ? activeWilayahSatkers.find(
            (s) => s.uniqueId === detailKupangSatkerId
          ) ?? null
        : null,
    [detailKupangSatkerId, activeWilayahSatkers]
  );

  const selectedMasterSatker =
    satkersForLevel.find((s) => s.uniqueId === selectedSatkerId) ??
    satkersForLevel[0] ??
    MASTER_SATKER_LIST[0];

  const selectedSatker = selectedKupangSatker ?? selectedMasterSatker;
  const recordKey = `${year}::${selectedSatker.uniqueId}`;

  const savedAnnualRecord =
    annualRecords[recordKey] ??
    (selectedKupangSatker
      ? createKupangSeedAnnualRecord(year, selectedKupangSatker)
      : createDefaultAnnualEvalRecord(year, selectedMasterSatker));

  const savedTriwulanRecord =
    monevRecords[recordKey] ??
    (selectedKupangSatker
      ? createKupangSeedMonevRecord(year, selectedKupangSatker)
      : createDefaultMonevRecord(year, selectedMasterSatker));

  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [annualDraft, setAnnualDraft] =
    useState<AnnualEvalSatkerRecord>(savedAnnualRecord);
  const [triwulanDraft, setTriwulanDraft] =
    useState<MonevSatkerRecord>(savedTriwulanRecord);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const key = `${year}::${selectedSatker.uniqueId}`;
    const nextAnnual =
      annualRecords[key] ??
      (selectedKupangSatker
        ? createKupangSeedAnnualRecord(year, selectedKupangSatker)
        : createDefaultAnnualEvalRecord(year, selectedMasterSatker));
    setAnnualDraft({
      ...nextAnnual,
      entries: Object.fromEntries(
        Object.entries(nextAnnual.entries).map(([k, v]) => [k, { ...v }])
      ),
    });

    const nextTriwulan =
      monevRecords[key] ??
      (selectedKupangSatker
        ? createKupangSeedMonevRecord(year, selectedKupangSatker)
        : createDefaultMonevRecord(year, selectedMasterSatker));
    setTriwulanDraft({
      ...nextTriwulan,
      statuses: Object.fromEntries(
        Object.entries(nextTriwulan.statuses).map(([k, v]) => [k, [...v]])
      ),
    });
    setSavedToast(null);
    setValidationError(null);
  }, [
    year,
    selectedSatker,
    selectedKupangSatker,
    selectedMasterSatker,
    annualRecords,
    monevRecords,
  ]);

  const handleUpgChange = (nextUpg: UpgLevel) => {
    setSelectedUpg(nextUpg);
    const list = MASTER_SATKER_LIST.filter((s) => s.upgLevel === nextUpg);
    if (list.length > 0) {
      setSelectedSatkerId(list[0].uniqueId);
    }
    setIsEditing(false);
  };

  const handleAnnualEntryChange = (
    code: string,
    patch: Partial<AnnualEvalEntry>
  ) => {
    setAnnualDraft((prev) => {
      const current = prev.entries[code] ?? {
        score: '',
        valid: 'Belum diisi' as ApplicabilityStatus,
        evidence: '',
        note: '',
      };
      return {
        ...prev,
        entries: {
          ...prev.entries,
          [code]: { ...current, ...patch },
        },
      };
    });
    setSavedToast(null);
    setValidationError(null);
  };

  const handleTriwulanCellChange = (
    activityCode: string,
    qIndex: number,
    status: MonevQuarterStatus
  ) => {
    setTriwulanDraft((prev) => {
      const currentTuple = prev.statuses[activityCode] ?? [
        'Belum Dimulai',
        'Belum Dimulai',
        'Belum Dimulai',
        'Belum Dimulai',
      ];
      const nextTuple = [...currentTuple] as [
        MonevQuarterStatus,
        MonevQuarterStatus,
        MonevQuarterStatus,
        MonevQuarterStatus,
      ];
      nextTuple[qIndex] = status;
      return {
        ...prev,
        statuses: {
          ...prev.statuses,
          [activityCode]: nextTuple,
        },
      };
    });
    setSavedToast(null);
  };

  const handleSave = () => {
    if (!canEdit) return;

    if (activeTab === 'tahunan') {
      for (const act of MONEV_ACTIVITIES) {
        const entry = annualDraft.entries[act.code];
        if (entry && entry.score !== '') {
          const num = Number(entry.score);
          const maxW = act.weight ?? 100;
          if (Number.isNaN(num) || num < 0 || num > maxW) {
            setValidationError(
              `Nilai Perolehan pada kegiatan ${act.code} (${act.name}) harus antara 0 dan ${maxW}.`
            );
            return;
          }
        }
      }

      const toSave: AnnualEvalSatkerRecord = {
        ...annualDraft,
        key: `${year}::${selectedSatker.uniqueId}`,
        year,
        satkerUniqueId: selectedSatker.uniqueId,
        upgLevel: selectedSatker.upgLevel,
        kodeSatker: selectedSatker.kodeSatker,
        namaSatker: selectedSatker.namaSatker,
        updatedAt: new Date().toISOString(),
      };
      onSaveAnnualRecord(toSave);
      setIsEditing(false);
      setValidationError(null);
      setSavedToast(
        `Evaluasi Tahunan PPG Tahun ${year} untuk ${selectedSatker.namaSatker} berhasil disimpan.`
      );
      return;
    }

    const toSaveTriwulan: MonevSatkerRecord = {
      ...triwulanDraft,
      key: `${year}::${selectedSatker.uniqueId}`,
      year,
      satkerUniqueId: selectedSatker.uniqueId,
      upgLevel: selectedSatker.upgLevel,
      kodeSatker: selectedSatker.kodeSatker,
      namaSatker: selectedSatker.namaSatker,
      updatedAt: new Date().toISOString(),
    };
    onSaveMonev(toSaveTriwulan);
    setIsEditing(false);
    setValidationError(null);
    setSavedToast(
      `Matriks Triwulanan Evaluasi PPG Tahun ${year} untuk ${selectedSatker.namaSatker} berhasil disimpan.`
    );
  };

  if (!canAccess) {
    return (
      <div className="rounded-[7px] border border-[#f5c2c7] bg-[#fde8e8] p-6 text-center text-[#9b1c24]">
        <h2 className="m-0 text-[16px] font-bold">Akses Dibatasi</h2>
        <p className="mt-1.5 mb-0 text-[13px]">
          Halaman <b>Evaluasi PPG</b> hanya dapat dilihat oleh{' '}
          <b>Evaluator (UPG Tingkat 2)</b> atau <b>Evaluator (UPG Pusat)</b>.
          Evaluatan (satker) tidak memiliki akses ke halaman ini.
        </p>
      </div>
    );
  }

  // =========================================================================
  // VIEW KHUSUS EVALUATOR (UPG TINGKAT 2) — WILAYAH PENGADILAN TINGGI KUPANG
  // =========================================================================
  if (isKupangEvaluator && !selectedKupangSatker) {
    const { rows, summary } = kupangComputed;
    const parentRow = rows.find((r) => r.satker.isParent) ?? rows[0];
    const childRows = rows.filter((r) => !r.satker.isParent);

    const searchLower = kupangSearch.trim().toLowerCase();
    const filteredChildren = searchLower
      ? childRows.filter(
          (r) =>
            r.satker.namaSatker.toLowerCase().includes(searchLower) ||
            r.satker.no.toLowerCase().includes(searchLower) ||
            r.status.toLowerCase().includes(searchLower)
        )
      : childRows;

    const parentMatchesSearch =
      !searchLower ||
      parentRow.satker.namaSatker.toLowerCase().includes(searchLower) ||
      filteredChildren.length > 0;

    // SVG Donut Ring geometry (radius 34, circumference ~213.6)
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset =
      circumference - (summary.progresWilayah / 100) * circumference;

    // Rekap Evaluasi filtered list
    const rekapFilteredRows =
      rekapStatusFilter === 'ALL'
        ? childRows
        : childRows.filter((r) => r.status === rekapStatusFilter);

    // Average per program across child satkers for Rekap Evaluasi tab
    const programAverages = MONEV_PROGRAMS.map((prog) => {
      const progActs = prog.items
        .map((c) => MONEV_ACTIVITIES.find((a) => a.code === c))
        .filter((x): x is MonevActivityItem => Boolean(x));
      const maxProgWeight = progActs.reduce(
        (sum, a) => sum + (a.weight ?? 0),
        0
      );

      let totalPct = 0;
      childRows.forEach(({ satker }) => {
        const key = `${year}::${satker.uniqueId}`;
        const rec =
          annualRecords[key] ?? createKupangSeedAnnualRecord(year, satker);
        const obtained = progActs.reduce((sum, a) => {
          const val = rec.entries[a.code]?.score;
          return sum + (typeof val === 'number' ? val : 0);
        }, 0);
        totalPct += maxProgWeight > 0 ? (obtained / maxProgWeight) * 100 : 0;
      });

      const avgPct =
        childRows.length > 0 ? Math.round(totalPct / childRows.length) : 0;
      return {
        code: prog.code,
        name: prog.name,
        weight: prog.weight,
        avgPct,
      };
    });

    return (
      <div className="space-y-4">
        {/* Top Page Title & Pengadilan Tinggi Identity Badge */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[#cfe0f5] bg-[#e9f2fc] text-[#1762b5]">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="m-0 text-[21px] font-extrabold tracking-tight text-[#0f294a] leading-snug">
                Monitoring dan Evaluasi (Monev) PPG
              </h1>
              <p className="m-0 mt-0.5 text-[13px] font-medium text-[#52647a]">
                Pengendalian Gratifikasi – Wilayah {activeUpg2.namaSatker}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#cfe1f5] bg-[#e9f2fc] px-4 py-2.5 shadow-[0_1px_3px_rgba(23,98,181,0.06)]">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d2e5fa] text-[#1762b5]">
              <Landmark className="h-[18px] w-[18px]" />
            </div>
            <div className="leading-tight">
              <div className="text-[13px] font-bold text-[#0f294a]">
                Tingkat II (Banding)
              </div>
              <div className="text-[12px] font-medium text-[#475569]">
                {activeUpg2.namaSatker}
              </div>
            </div>
          </div>
        </div>

        {/* Summary KPI Strip + Donut Chart Card */}
        <div className="grid grid-cols-12 items-stretch gap-3 max-xl:grid-cols-6 max-md:grid-cols-2 max-sm:grid-cols-1">
          {/* Card 1: Total Satker */}
          <div className="col-span-2 max-xl:col-span-3 max-md:col-span-1 flex items-center gap-3 rounded-xl border border-[#dce3eb] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f2fc] text-[#1762b5]">
              <Network className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#475569]">
                Total Satker
              </div>
              <div className="font-mono-num mt-0.5 text-[23px] font-extrabold leading-none text-[#0f294a]">
                {summary.totalSatker}
              </div>
            </div>
          </div>

          {/* Card 2: Selesai Evaluasi */}
          <div className="col-span-2 max-xl:col-span-3 max-md:col-span-1 flex items-center gap-3 rounded-xl border border-[#cdebd7] bg-[#f2fbf5] px-4 py-3.5 shadow-[0_1px_3px_rgba(25,135,84,0.05)]">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d4f2df] text-[#198754]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#334155]">
                Selesai Evaluasi
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-[23px] font-extrabold leading-none text-[#0f294a]">
                  {summary.selesaiEvaluasi}
                </span>
                <span className="text-[12.5px] font-medium text-[#334155] whitespace-nowrap">
                  satker ({summary.selesaiPct}%)
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Proses Audit */}
          <div className="col-span-2 max-xl:col-span-3 max-md:col-span-1 flex items-center gap-3 rounded-xl border border-[#f3e1b2] bg-[#fefaf0] px-4 py-3.5 shadow-[0_1px_3px_rgba(217,145,22,0.05)]">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fbecc2] text-[#c78008]">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#334155]">
                Proses Audit
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-[23px] font-extrabold leading-none text-[#0f294a]">
                  {summary.prosesAudit}
                </span>
                <span className="text-[12.5px] font-medium text-[#334155] whitespace-nowrap">
                  satker ({summary.prosesPct}%)
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Belum Diperiksa */}
          <div className="col-span-2 max-xl:col-span-3 max-md:col-span-1 flex items-center gap-3 rounded-xl border border-[#dce3eb] bg-[#f6f8fb] px-4 py-3.5 shadow-[0_1px_3px_rgba(15,41,74,0.03)]">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#e3e8f0] text-[#475569]">
              <MinusCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[#334155]">
                Belum Diperiksa
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="font-mono-num text-[23px] font-extrabold leading-none text-[#0f294a]">
                  {summary.belumDiperiksa}
                </span>
                <span className="text-[12.5px] font-medium text-[#334155] whitespace-nowrap">
                  satker ({summary.belumPct}%)
                </span>
              </div>
            </div>
          </div>

          {/* Card 5: Rekap Wilayah Donut */}
          <div className="col-span-4 max-xl:col-span-6 max-md:col-span-2 max-sm:col-span-1 flex items-center justify-between gap-4 rounded-xl border border-[#dce3eb] bg-white px-5 py-3 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
            <div className="relative grid h-[88px] w-[88px] shrink-0 place-items-center">
              <svg
                className="h-[88px] w-[88px] -rotate-90"
                viewBox="0 0 84 84"
                aria-label={`Progres Wilayah ${summary.progresWilayah}%`}
              >
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="#198754"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-num text-[16px] font-extrabold leading-none text-[#0f294a]">
                  {summary.progresWilayah}%
                </span>
                <span className="mt-0.5 text-[9.5px] font-medium leading-[1.15] text-[#64748b]">
                  Progres
                  <br />
                  Wilayah
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 text-[13px] font-bold text-[#0f294a]">
                Rekap {shortPtName}
              </div>
              <div className="space-y-1 text-[12px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[#334155]">
                    <span className="h-2 w-2 rounded-full bg-[#198754]" />
                    <span>Selesai Evaluasi</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#0f294a]">
                    : {summary.selesaiEvaluasi}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[#334155]">
                    <span className="h-2 w-2 rounded-full bg-[#e09210]" />
                    <span>Proses Audit</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#0f294a]">
                    : {summary.prosesAudit}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[#334155]">
                    <span className="h-2 w-2 rounded-full bg-[#64748b]" />
                    <span>Belum Diperiksa</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#0f294a]">
                    : {summary.belumDiperiksa}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Card Container */}
        <div className="overflow-hidden rounded-xl border border-[#dce3eb] bg-white shadow-[0_2px_6px_rgba(15,41,74,0.04)]">
          {/* Tabs Bar */}
          <div className="flex flex-wrap items-center gap-6 border-b border-[#e2e8f0] px-5 pt-2">
            <button
              type="button"
              onClick={() => setKupangTab('daftar')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-[2.5px] pb-3 pt-2 text-[13.5px] font-bold transition-colors ${
                kupangTab === 'daftar'
                  ? 'border-[#1762b5] text-[#1762b5]'
                  : 'border-transparent text-[#475569] hover:text-[#0f294a]'
              }`}
            >
              <List className="h-4 w-4" />
              <span>Daftar Satker Wilayah</span>
            </button>

            <button
              type="button"
              onClick={() => setKupangTab('rekap')}
              className={`inline-flex cursor-pointer items-center gap-2 border-b-[2.5px] pb-3 pt-2 text-[13.5px] font-bold transition-colors ${
                kupangTab === 'rekap'
                  ? 'border-[#1762b5] text-[#1762b5]'
                  : 'border-transparent text-[#475569] hover:text-[#0f294a]'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Rekap Evaluasi</span>
            </button>
          </div>

          {/* Filter & Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1e293b]">
                <Calendar className="h-4 w-4 text-[#1762b5]" />
                <span>Periode Evaluasi</span>
              </span>
              <select
                value={year}
                onChange={(e) => onYearChange(e.target.value)}
                aria-label="Periode Evaluasi"
                className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1e293b] shadow-2xs focus:border-[#1762b5] focus:outline-none"
              >
                <option value="2025">Tahun 2025</option>
                <option value="2026">Tahun 2026</option>
                <option value="2027">Tahun 2027</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]" />
                <input
                  type="text"
                  value={kupangSearch}
                  onChange={(e) => setKupangSearch(e.target.value)}
                  placeholder="Cari nama satker..."
                  aria-label="Cari nama satker"
                  className="w-[240px] max-sm:w-full rounded-lg border border-[#cbd5e1] bg-white py-1.5 pl-9 pr-3 text-[13px] text-[#1e293b] placeholder:text-[#94a3b8] focus:border-[#1762b5] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  exportKupangRekapExcel(
                    year,
                    rows,
                    summary,
                    activeUpg2.namaSatker,
                    'Evaluasi'
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#9ec2eb] bg-white px-3.5 py-1.5 text-[13px] font-bold text-[#1762b5] transition-colors hover:bg-[#eef5fc]"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Rekap</span>
              </button>
            </div>
          </div>

          {/* TAB 1: DAFTAR SATKER WILAYAH (HIERARCHICAL TREE TABLE) */}
          {kupangTab === 'daftar' && (
            <div className="overflow-x-auto px-5 pb-5">
              <table className="w-full min-w-[860px] border-collapse overflow-hidden rounded-lg border border-[#e2e8f0]">
                <thead>
                  <tr className="bg-[#f1f5f9] text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                    <th className="w-[82px] px-3 py-2.5 text-left">NO</th>
                    <th className="min-w-[260px] px-3 py-2.5 text-left">
                      SATUAN KERJA
                    </th>
                    <th className="w-[120px] px-3 py-2.5 text-left">JENIS</th>
                    <th className="w-[240px] px-3 py-2.5 text-left">
                      PROGRES EVALUASI
                    </th>
                    <th className="w-[175px] px-3 py-2.5 text-center">
                      STATUS
                    </th>
                    <th className="w-[120px] px-3 py-2.5 text-center">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2f7] text-[13px]">
                  {parentMatchesSearch && (
                    <tr className="bg-[#e8f2fc] font-semibold text-[#0f294a]">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setKupangExpanded((prev) => !prev)}
                            aria-label={
                              kupangExpanded
                                ? 'Ciutkan daftar pengadilan negeri'
                                : 'Bentangkan daftar pengadilan negeri'
                            }
                            className="grid h-6 w-6 cursor-pointer place-items-center rounded text-[#1762b5] hover:bg-[#d7e8fb]"
                          >
                            {kupangExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>
                          <span className="font-mono-num font-bold">
                            {parentRow.satker.no}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Landmark className="h-4 w-4 shrink-0 text-[#1762b5]" />
                          <span className="font-bold text-[#0f294a]">
                            {parentRow.satker.namaSatker}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#334155]">
                        {parentRow.satker.jenis}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <span className="font-mono-num w-[38px] text-right font-bold text-[#0f294a]">
                            {parentRow.progress}%
                          </span>
                          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#d7e2ee]">
                            <div
                              className="h-full rounded-full bg-[#198754] transition-all duration-300"
                              style={{ width: `${parentRow.progress}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dbe7f5] px-3 py-0.5 text-[12px] font-bold text-[#2b4c75]">
                          <Info className="h-3.5 w-3.5 text-[#3b669a]" />
                          <span>{summary.totalSatker} Satker</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setDetailKupangSatkerId(parentRow.satker.uniqueId);
                            setIsEditing(false);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#9ec2eb] bg-white px-3 py-1 text-[12px] font-bold text-[#1762b5] shadow-2xs transition-colors hover:bg-[#edf5fd]"
                        >
                          <span>Detail</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )}

                  {kupangExpanded &&
                    filteredChildren.map((row, idx) => {
                      const isLast = idx === filteredChildren.length - 1;
                      const pill = getKupangStatusPillStyle(row.status);
                      const barColor =
                        row.progress >= 100 ? 'bg-[#198754]' : 'bg-[#1273de]';

                      return (
                        <tr
                          key={row.satker.uniqueId}
                          className="bg-white transition-colors hover:bg-[#f8fbff]"
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              {/* Tree Connector */}
                              <div className="relative h-7 w-6 shrink-0">
                                <span
                                  className={`absolute left-[11px] top-0 w-px bg-[#cbd5e1] ${
                                    isLast ? 'h-1/2' : 'h-full'
                                  }`}
                                />
                                <span className="absolute left-[11px] top-1/2 h-px w-3 bg-[#cbd5e1]" />
                              </div>
                              <span className="font-mono-num text-[12.5px] font-medium text-[#334155]">
                                {row.satker.no}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2 pl-6 font-medium text-[#1e293b]">
                            {row.satker.namaSatker}
                          </td>
                          <td className="px-3 py-2 text-[12.5px] text-[#475569]">
                            {row.satker.jenis}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-3">
                              <span className="font-mono-num w-[38px] text-right text-[12.5px] font-bold text-[#0f294a]">
                                {row.progress}%
                              </span>
                              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                                {row.progress > 0 && (
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                                    style={{ width: `${row.progress}%` }}
                                  />
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`inline-flex min-w-[130px] items-center justify-center gap-1.5 rounded-full px-3 py-0.5 text-[12px] font-semibold ${pill.bg} ${pill.text}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${pill.dot}`}
                              />
                              <span>{row.status}</span>
                            </span>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setDetailKupangSatkerId(row.satker.uniqueId);
                                setIsEditing(false);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#9ec2eb] bg-white px-3 py-1 text-[12px] font-bold text-[#1762b5] shadow-2xs transition-colors hover:bg-[#edf5fd]"
                            >
                              <span>Detail</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                  {!parentMatchesSearch && filteredChildren.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-[13px] text-[#64748b]"
                      >
                        Tidak ada satuan kerja yang cocok dengan pencarian &ldquo;
                        {kupangSearch}&rdquo;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: REKAP EVALUASI */}
          {kupangTab === 'rekap' && (
            <div className="space-y-5 px-5 pb-5">
              {/* Program Averages Grid */}
              <div>
                <h3 className="m-0 mb-2.5 text-[13.5px] font-bold text-[#0f294a]">
                  Rata-rata Capaian per Program Pengendalian Gratifikasi (
                  {childRows.length} Satker Wilayah {shortPtName})
                </h3>
                <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
                  {programAverages.map((prog) => (
                    <div
                      key={prog.code}
                      className="rounded-lg border border-[#dce3eb] bg-[#f8fbff] p-3.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#1762b5]">
                        <span>Program {prog.code}</span>
                        <span>Bobot {prog.weight}%</span>
                      </div>
                      <div className="mt-1 line-clamp-2 min-h-[34px] text-[12.5px] font-semibold text-[#1e293b]">
                        {prog.name}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2.5">
                        <span className="font-mono-num text-[16px] font-extrabold text-[#0f294a]">
                          {prog.avgPct}%
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#dce3eb]">
                          <div
                            className={`h-full rounded-full ${
                              prog.avgPct >= 80
                                ? 'bg-[#198754]'
                                : 'bg-[#1273de]'
                            }`}
                            style={{ width: `${prog.avgPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Filter Pills + Recap Table */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 text-[13.5px] font-bold text-[#0f294a]">
                    Rekap Status Evaluasi Satker Bawahan (Tingkat I)
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        'ALL',
                        'Selesai Evaluasi',
                        'Proses Audit',
                        'Belum Diperiksa',
                      ] as const
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setRekapStatusFilter(st)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors ${
                          rekapStatusFilter === st
                            ? 'border-[#1762b5] bg-[#1762b5] text-white'
                            : 'border-[#cbd5e1] bg-white text-[#475569] hover:bg-[#f1f5f9]'
                        }`}
                      >
                        {st === 'ALL' ? `Semua (${childRows.length})` : st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] border-collapse overflow-hidden rounded-lg border border-[#e2e8f0]">
                    <thead>
                      <tr className="bg-[#f1f5f9] text-[11.5px] font-bold uppercase tracking-wide text-[#475569]">
                        <th className="w-[70px] px-3 py-2.5 text-left">NO</th>
                        <th className="px-3 py-2.5 text-left">SATUAN KERJA</th>
                        <th className="w-[110px] px-3 py-2.5 text-left">
                          JENIS
                        </th>
                        <th className="w-[210px] px-3 py-2.5 text-left">
                          PROGRES EVALUASI
                        </th>
                        <th className="w-[165px] px-3 py-2.5 text-center">
                          STATUS
                        </th>
                        <th className="w-[115px] px-3 py-2.5 text-center">
                          AKSI
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf2f7] text-[13px]">
                      {rekapFilteredRows
                        .filter((r) =>
                          searchLower
                            ? r.satker.namaSatker
                                .toLowerCase()
                                .includes(searchLower)
                            : true
                        )
                        .map((row) => {
                          const pill = getKupangStatusPillStyle(row.status);
                          const barColor =
                            row.progress >= 100
                              ? 'bg-[#198754]'
                              : 'bg-[#1273de]';
                          return (
                            <tr
                              key={row.satker.uniqueId}
                              className="bg-white hover:bg-[#f8fbff]"
                            >
                              <td className="font-mono-num px-3 py-2 font-medium text-[#334155]">
                                {row.satker.no}
                              </td>
                              <td className="px-3 py-2 font-medium text-[#1e293b]">
                                {row.satker.namaSatker}
                              </td>
                              <td className="px-3 py-2 text-[12.5px] text-[#475569]">
                                {row.satker.jenis}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-3">
                                  <span className="font-mono-num w-[38px] text-right text-[12.5px] font-bold text-[#0f294a]">
                                    {row.progress}%
                                  </span>
                                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e2e8f0]">
                                    {row.progress > 0 && (
                                      <div
                                        className={`h-full rounded-full ${barColor}`}
                                        style={{ width: `${row.progress}%` }}
                                      />
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-2 text-center">
                                <span
                                  className={`inline-flex min-w-[130px] items-center justify-center gap-1.5 rounded-full px-3 py-0.5 text-[12px] font-semibold ${pill.bg} ${pill.text}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${pill.dot}`}
                                  />
                                  <span>{row.status}</span>
                                </span>
                              </td>
                              <td className="px-3 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDetailKupangSatkerId(
                                      row.satker.uniqueId
                                    );
                                    setIsEditing(false);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#9ec2eb] bg-white px-3 py-1 text-[12px] font-bold text-[#1762b5] shadow-2xs transition-colors hover:bg-[#edf5fd]"
                                >
                                  <span>Detail</span>
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // DETAIL MATRIKS VIEW (DRILLDOWN DARI PT KUPANG ATAU EVALUATOR UPG PUSAT)
  // =========================================================================
  const activeAnnual = isEditing ? annualDraft : savedAnnualRecord;
  const activeTriwulan = isEditing ? triwulanDraft : savedTriwulanRecord;

  const bobotDasar =
    selectedSatker.upgLevel === 'UPG Tingkat 1'
      ? '100%'
      : selectedSatker.upgLevel === 'UPG Tingkat 2'
        ? '63%'
        : '60,5%';

  const allAnnualComplete = MONEV_ACTIVITIES.every((act) => {
    const e = activeAnnual.entries[act.code];
    return e && e.valid !== 'Belum diisi' && e.score !== '';
  });

  const totalItemWeight = MONEV_ACTIVITIES.reduce(
    (sum, act) => sum + (act.weight ?? 0),
    0
  );
  const totalObtained = MONEV_ACTIVITIES.reduce((sum, act) => {
    const val = activeAnnual.entries[act.code]?.score;
    return sum + (typeof val === 'number' ? val : 0);
  }, 0);

  const capaianTahunan = allAnnualComplete
    ? `${((totalObtained / totalItemWeight) * 100).toFixed(1)}%`
    : 'Belum lengkap';

  const quarterStats = [0, 1, 2, 3].map((qIdx) => {
    let selesai = 0;
    let dalamProses = 0;
    let belumDimulai = 0;
    let terkendala = 0;
    let tidakDijadwalkan = 0;

    MONEV_ACTIVITIES.forEach((act) => {
      const st = activeTriwulan.statuses[act.code]?.[qIdx] ?? 'Belum Dimulai';
      if (st === 'Selesai') selesai += 1;
      else if (st === 'Dalam Proses') dalamProses += 1;
      else if (st === 'Terkendala') terkendala += 1;
      else if (st === '—') tidakDijadwalkan += 1;
      else belumDimulai += 1;
    });

    const scheduled = MONEV_ACTIVITIES.length - tidakDijadwalkan;
    const pct = scheduled > 0 ? ((selesai / scheduled) * 100).toFixed(0) : '0';

    return {
      label: `TW ${['I', 'II', 'III', 'IV'][qIdx]}`,
      selesai,
      dalamProses,
      belumDimulai,
      terkendala,
      tidakDijadwalkan,
      scheduled,
      pct,
    };
  });

  const totalScheduledCells = quarterStats.reduce(
    (sum, q) => sum + q.scheduled,
    0
  );
  const totalCompletedCells = quarterStats.reduce(
    (sum, q) => sum + q.selesai,
    0
  );
  const overallCompletionPct =
    totalScheduledCells > 0
      ? ((totalCompletedCells / totalScheduledCells) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-4">
      {/* Back Header when drilling down from Kupang Wilayah view */}
      {isKupangEvaluator && selectedKupangSatker && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#cfe1f5] bg-[#e9f2fc] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDetailKupangSatkerId(null);
                setIsEditing(false);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#9ec2eb] bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#1762b5] hover:bg-[#f4f8fe]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Daftar Satker Wilayah</span>
            </button>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                Detail Evaluasi PPG – Wilayah {activeUpg2.namaSatker}
              </div>
              <div className="text-[14.5px] font-extrabold text-[#0f294a]">
                {selectedKupangSatker.no}. {selectedKupangSatker.namaSatker}{' '}
                <span className="ml-1 rounded bg-white px-2 py-0.5 text-[11px] font-bold text-[#1762b5]">
                  {selectedKupangSatker.jenis}
                </span>
              </div>
            </div>
          </div>

          <select
            value={selectedKupangSatker.uniqueId}
            onChange={(e) => {
              setDetailKupangSatkerId(e.target.value);
              setIsEditing(false);
            }}
            aria-label={`Pindah satker wilayah ${activeUpg2.namaSatker}`}
            className="rounded-lg border border-[#9ec2eb] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a]"
          >
            {activeWilayahSatkers.map((s) => (
              <option key={s.uniqueId} value={s.uniqueId}>
                {s.no} — {s.namaSatker}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Toolbar & View Switcher */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('tahunan');
              setIsEditing(false);
            }}
            className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
              activeTab === 'tahunan'
                ? 'border-[#154373] bg-[#154373] text-white shadow-2xs'
                : 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569] hover:bg-[#edf2f7]'
            }`}
          >
            Matriks Evaluasi Tahunan PPG
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('triwulanan');
              setIsEditing(false);
            }}
            className={`cursor-pointer rounded-lg border px-3.5 py-1.5 text-[12px] font-bold transition-colors ${
              activeTab === 'triwulanan'
                ? 'border-[#154373] bg-[#154373] text-white shadow-2xs'
                : 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569] hover:bg-[#edf2f7]'
            }`}
          >
            Matriks Triwulanan (TW I–IV)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  isEditing
                    ? 'border-[#d99116] bg-[#fff8e8] text-[#9a6500]'
                    : 'border-[#9ec2eb] bg-white text-[#1762b5] hover:bg-[#eef5fc]'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{isEditing ? 'Mode Edit Aktif' : 'Edit'}</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f]"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Simpan Evaluasi</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#08a9c4] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0796b0] transition-colors hover:bg-[#f0fbfd]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak / PDF</span>
          </button>

          <button
            type="button"
            onClick={() =>
              activeTab === 'tahunan'
                ? exportAnnualMonevExcel(activeAnnual)
                : exportMonevExcel(activeTriwulan)
            }
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#198754] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#137a45] transition-colors hover:bg-[#edf8f2]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Ekspor Excel</span>
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="no-print flex items-center gap-2 rounded-xl border border-[#b7e2cb] bg-[#e3f5eb] px-4 py-3 text-[12.5px] font-medium text-[#135c35]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedToast}</span>
        </div>
      )}

      {validationError && (
        <div className="no-print rounded-xl border border-[#f5c2c7] bg-[#fde8e8] px-4 py-3 text-[12.5px] font-medium text-[#b4232c]">
          {validationError}
        </div>
      )}

      {/* VIEW 1: MATRIKS EVALUASI TAHUNAN PPG */}
      {activeTab === 'tahunan' && (
        <div className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
          <div className="bg-gradient-to-r from-[#124273] to-[#1a5691] px-4 py-2.5 text-[14px] font-bold uppercase tracking-wide text-white">
            MATRIKS EVALUASI TAHUNAN PROGRAM PENGENDALIAN GRATIFIKASI
          </div>

          <div className="border-b border-[#efe2b8] bg-[#fff4d4] px-3.5 py-1 text-[11.5px] italic text-[#3f3416]">
            Data aktual berdasarkan input satuan kerja (
            {savedAnnualRecord.updatedAt
              ? `terakhir disimpan ${new Date(
                  savedAnnualRecord.updatedAt
                ).toLocaleString('id-ID')}`
              : selectedKupangSatker
                ? `data awal Wilayah ${shortPtName} — klik Edit lalu Simpan Evaluasi untuk memperbarui`
                : 'belum ada input tersimpan — klik Edit lalu Simpan Evaluasi'}
            ). Agregat hanya muncul bila seluruh turunan lengkap.
          </div>

          <div className="grid grid-cols-12 gap-x-4 gap-y-1.5 border-b border-[#e3e8ee] px-3.5 py-2.5 text-[12.5px] max-lg:grid-cols-1">
            <div className="col-span-6 space-y-1.5 max-lg:col-span-1">
              <div className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-[#243247]">Tahun evaluasi</span>
                <select
                  value={year}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="w-full max-w-[260px] border-0 bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-medium text-[#243247] focus:outline-none"
                >
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
              </div>

              <div className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-[#243247]">Tingkat UPG</span>
                {selectedKupangSatker ? (
                  <div className="w-full max-w-[260px] bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-semibold text-[#243247]">
                    {selectedKupangSatker.upgLevel} ({selectedKupangSatker.jenis})
                  </div>
                ) : (
                  <select
                    value={effectiveUpg}
                    disabled={isSingleLevelLocked}
                    onChange={(e) => handleUpgChange(e.target.value as UpgLevel)}
                    className="w-full max-w-[260px] border-0 bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-medium text-[#243247] focus:outline-none disabled:font-semibold"
                  >
                    {allowedUpgLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-[#243247]">Nama Satker</span>
                {selectedKupangSatker ? (
                  <select
                    value={selectedKupangSatker.uniqueId}
                    onChange={(e) => {
                      setDetailKupangSatkerId(e.target.value);
                      setIsEditing(false);
                    }}
                    className="w-full max-w-[380px] border-0 bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-medium text-[#243247] focus:outline-none"
                  >
                    {activeWilayahSatkers.map((sat) => (
                      <option key={sat.uniqueId} value={sat.uniqueId}>
                        {sat.no} — {sat.namaSatker}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={selectedMasterSatker.uniqueId}
                    onChange={(e) => {
                      setSelectedSatkerId(e.target.value);
                      setIsEditing(false);
                    }}
                    className="w-full max-w-[380px] border-0 bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-medium text-[#243247] focus:outline-none"
                  >
                    {satkersForLevel.map((sat) => {
                      const parent = getParentUpg2Satker(sat);
                      return (
                        <option key={sat.uniqueId} value={sat.uniqueId}>
                          {sat.namaSatker}
                          {parent ? ` (${parent.namaSatker})` : ''}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>

            <div className="col-span-6 space-y-1.5 max-lg:col-span-1">
              <div className="grid grid-cols-[180px_1fr] items-center gap-2">
                <span className="text-[#243247]">Bobot dasar penilaian (%)</span>
                <span className="font-mono-num font-bold text-[#1d3554]">
                  {bobotDasar}
                </span>
              </div>

              <div className="grid grid-cols-[180px_1fr] items-center gap-2">
                <span className="text-[#243247]">Capaian tahunan</span>
                <div className="w-full max-w-[180px] bg-[#e4f0fa] px-2.5 py-1 text-[12.5px] font-bold text-[#111827]">
                  {capaianTahunan}
                </div>
              </div>
            </div>

            <div className="col-span-full pt-1 text-[12px] font-medium text-[#9e4c00]">
              Lengkapi keberlakuan tiap UPG, nilai perolehan, bukti dukung, dan
              catatan verifikasi sebelum penilaian resmi.
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse">
              <thead>
                <tr className="bg-[#0f6f73] text-white">
                  <th className="w-[58px] px-3 py-2 text-left text-[12px] font-bold">
                    No.
                  </th>
                  <th className="min-w-[260px] px-3 py-2 text-left text-[12px] font-bold">
                    Program/Kegiatan/Subkegiatan
                  </th>
                  <th className="w-[95px] px-3 py-2 text-right text-[12px] font-bold">
                    Bobot (%)
                  </th>
                  <th className="w-[125px] px-3 py-2 text-right text-[12px] font-bold">
                    Nilai Perolehan
                  </th>
                  <th className="w-[95px] px-3 py-2 text-right text-[12px] font-bold">
                    Capaian
                  </th>
                  <th className="w-[165px] px-3 py-2 text-center text-[12px] font-bold">
                    Keberlakuan UPG
                  </th>
                  <th className="min-w-[160px] px-3 py-2 text-center text-[12px] font-bold">
                    Bukti Dukung
                  </th>
                  <th className="min-w-[180px] px-3 py-2 text-center text-[12px] font-bold">
                    Catatan/Verifikasi
                  </th>
                </tr>
              </thead>
              <tbody>
                {MONEV_PROGRAMS.map((prog) => {
                  const progActivities = prog.items
                    .map((c) => MONEV_ACTIVITIES.find((a) => a.code === c))
                    .filter((x): x is MonevActivityItem => Boolean(x));

                  const progAllFilled = progActivities.every(
                    (a) => activeAnnual.entries[a.code]?.score !== ''
                  );
                  const progSumObtained = progAllFilled
                    ? progActivities.reduce(
                        (acc, a) =>
                          acc +
                          (typeof activeAnnual.entries[a.code]?.score ===
                          'number'
                            ? (activeAnnual.entries[a.code].score as number)
                            : 0),
                        0
                      )
                    : null;
                  const progSumItemWeight = progActivities.reduce(
                    (acc, a) => acc + (a.weight ?? 0),
                    0
                  );
                  const progCapaian =
                    progSumObtained !== null && progSumItemWeight > 0
                      ? `${((progSumObtained / progSumItemWeight) * 100).toFixed(0)}%`
                      : '—';

                  return (
                    <React.Fragment key={prog.code}>
                      <tr className="bg-[#e8f2fa] font-bold text-[#111827]">
                        <td className="border-b border-[#d6e2ec] px-3 py-2 text-[12.5px] tabular-nums">
                          {prog.code}
                        </td>
                        <td className="border-b border-[#d6e2ec] px-3 py-2 text-[12.5px]">
                          {prog.name}
                        </td>
                        <td className="border-b border-[#d6e2ec] px-3 py-2 text-right text-[12.5px] tabular-nums">
                          {prog.weight}
                        </td>
                        <td className="border-b border-[#d6e2ec] px-3 py-2 text-right text-[12.5px] tabular-nums">
                          {progSumObtained === null ? '—' : progSumObtained}
                        </td>
                        <td className="border-b border-[#d6e2ec] px-3 py-2 text-right text-[12.5px] tabular-nums">
                          {progCapaian}
                        </td>
                        <td
                          colSpan={3}
                          className="border-b border-[#d6e2ec] px-3 py-2"
                        />
                      </tr>

                      {prog.subGroup && (
                        <tr className="bg-[#f4f8fc] font-bold text-[#111827]">
                          <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px] tabular-nums">
                            {prog.subGroup.code}
                          </td>
                          <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px]">
                            {prog.subGroup.name}
                          </td>
                          <td className="border-b border-[#e3e8ee] px-3 py-2 text-right text-[12.5px] tabular-nums">
                            {prog.subGroup.weight}
                          </td>
                          <td className="border-b border-[#e3e8ee] px-3 py-2 text-right text-[12.5px] tabular-nums">
                            {progSumObtained === null ? '—' : progSumObtained}
                          </td>
                          <td className="border-b border-[#e3e8ee] px-3 py-2 text-right text-[12.5px] tabular-nums">
                            {progCapaian}
                          </td>
                          <td
                            colSpan={3}
                            className="border-b border-[#e3e8ee] px-3 py-2"
                          />
                        </tr>
                      )}

                      {progActivities.map((act) => {
                        const entry = activeAnnual.entries[act.code] ?? {
                          score: '',
                          valid: 'Belum diisi' as ApplicabilityStatus,
                          evidence: '',
                          note: '',
                        };
                        const scoreVal = entry.score;
                        const cap =
                          scoreVal === '' || !act.weight
                            ? '—'
                            : `${((Number(scoreVal) / act.weight) * 100).toFixed(0)}%`;

                        return (
                          <tr
                            key={act.code}
                            className="bg-white hover:bg-[#fafcff]"
                          >
                            <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px] tabular-nums text-[#243247]">
                              {act.code}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px] text-[#243247]">
                              {act.name}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-3 py-2 text-right text-[12.5px] tabular-nums text-[#243247]">
                              {act.weight}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-3 py-1.5 text-right text-[12.5px] tabular-nums">
                              {isEditing && canEdit ? (
                                <input
                                  type="number"
                                  step="0.1"
                                  min={0}
                                  max={act.weight}
                                  value={scoreVal === '' ? '' : scoreVal}
                                  onChange={(e) =>
                                    handleAnnualEntryChange(act.code, {
                                      score:
                                        e.target.value === ''
                                          ? ''
                                          : Number(e.target.value),
                                    })
                                  }
                                  placeholder="0"
                                  className="w-[78px] rounded border border-[#9cc2e5] bg-white px-2 py-1 text-right text-[12.5px] font-semibold text-[#0b69c7]"
                                />
                              ) : (
                                <span className="font-semibold text-[#0b69c7]">
                                  {scoreVal === '' ? '—' : scoreVal}
                                </span>
                              )}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-3 py-2 text-right text-[12.5px] tabular-nums text-[#243247]">
                              {cap}
                            </td>
                            <td className="border-b border-[#e3e8ee] bg-[#edf6fc] px-2.5 py-1.5 text-center text-[12px]">
                              {isEditing && canEdit ? (
                                <select
                                  value={entry.valid}
                                  onChange={(e) =>
                                    handleAnnualEntryChange(act.code, {
                                      valid: e.target
                                        .value as ApplicabilityStatus,
                                    })
                                  }
                                  className="w-full rounded border border-[#b7d6f1] bg-[#edf6fc] px-2 py-1 text-[12px] text-[#243247]"
                                >
                                  <option value="Belum diisi">
                                    Belum diisi
                                  </option>
                                  <option value="Berlaku">Berlaku</option>
                                  <option value="Tidak Berlaku">
                                    Tidak Berlaku
                                  </option>
                                </select>
                              ) : (
                                <span className="text-[#243247]">
                                  {entry.valid === 'Belum diisi'
                                    ? '—'
                                    : entry.valid}
                                </span>
                              )}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-2.5 py-1.5 text-[12px] text-[#243247]">
                              {isEditing && canEdit ? (
                                <input
                                  type="text"
                                  value={entry.evidence}
                                  onChange={(e) =>
                                    handleAnnualEntryChange(act.code, {
                                      evidence: e.target.value,
                                    })
                                  }
                                  placeholder="Tautan / Dokumen"
                                  className="w-full rounded border border-[#cfd9e4] bg-white px-2 py-1 text-[12px]"
                                />
                              ) : entry.evidence ? (
                                <span className="break-all text-[#087eaa]">
                                  {entry.evidence}
                                </span>
                              ) : (
                                ''
                              )}
                            </td>
                            <td className="border-b border-[#e3e8ee] px-2.5 py-1.5 text-[12px] text-[#243247]">
                              {isEditing && canEdit ? (
                                <input
                                  type="text"
                                  value={entry.note}
                                  onChange={(e) =>
                                    handleAnnualEntryChange(act.code, {
                                      note: e.target.value,
                                    })
                                  }
                                  placeholder="Catatan verifikasi"
                                  className="w-full rounded border border-[#cfd9e4] bg-white px-2 py-1 text-[12px]"
                                />
                              ) : (
                                entry.note || ''
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: MATRIKS MONITORING TRIWULANAN (TW I-IV) */}
      {activeTab === 'triwulanan' && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
            <div className="bg-gradient-to-r from-[#124273] to-[#1a5691] px-4 py-2.5 text-[14px] font-bold uppercase tracking-wide text-white">
              MATRIKS TRIWULANAN PROGRAM PENGENDALIAN GRATIFIKASI
            </div>

            <div className="border-b border-[#efe2b8] bg-[#fff4d4] px-3.5 py-1 text-[11.5px] italic text-[#3f3416]">
              Status aktual berdasarkan input satuan kerja (
              {savedTriwulanRecord.updatedAt
                ? `terakhir disimpan ${new Date(
                    savedTriwulanRecord.updatedAt
                  ).toLocaleString('id-ID')}`
                : selectedKupangSatker
                  ? `data awal Wilayah ${shortPtName} — klik Edit lalu Simpan Evaluasi untuk memperbarui`
                  : 'belum ada input tersimpan — klik Edit lalu Simpan Evaluasi'}
              ).
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 border-b border-[#dce3eb] bg-[#f8fbff] px-4 py-3 text-[12.5px] max-sm:grid-cols-1">
              <div className="flex items-center gap-3">
                <span className="w-[140px] font-semibold text-[#52647a]">
                  Tahun Pelaksanaan
                </span>
                <select
                  value={year}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="rounded bg-[#e4f0fa] px-2.5 py-1 font-mono-num font-bold text-[#1d3554]"
                >
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-[140px] font-semibold text-[#52647a]">
                  Nama UPG
                </span>
                {selectedKupangSatker ? (
                  <div className="rounded bg-[#e4f0fa] px-2.5 py-1 font-bold text-[#1762b5]">
                    {selectedKupangSatker.upgLevel} ({selectedKupangSatker.jenis})
                  </div>
                ) : (
                  <select
                    value={effectiveUpg}
                    disabled={isSingleLevelLocked}
                    onChange={(e) => handleUpgChange(e.target.value as UpgLevel)}
                    className="rounded bg-[#e4f0fa] px-2.5 py-1 font-bold text-[#1762b5]"
                  >
                    {allowedUpgLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="w-[140px] font-semibold text-[#52647a]">
                  Nama Satker
                </span>
                {selectedKupangSatker ? (
                  <select
                    value={selectedKupangSatker.uniqueId}
                    onChange={(e) => {
                      setDetailKupangSatkerId(e.target.value);
                      setIsEditing(false);
                    }}
                    className="rounded bg-[#e4f0fa] px-2.5 py-1 font-bold text-[#1d3554]"
                  >
                    {activeWilayahSatkers.map((sat) => (
                      <option key={sat.uniqueId} value={sat.uniqueId}>
                        {sat.no} — {sat.namaSatker}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={selectedMasterSatker.uniqueId}
                    onChange={(e) => {
                      setSelectedSatkerId(e.target.value);
                      setIsEditing(false);
                    }}
                    className="rounded bg-[#e4f0fa] px-2.5 py-1 font-bold text-[#1d3554]"
                  >
                    {satkersForLevel.map((sat) => {
                      const parent = getParentUpg2Satker(sat);
                      return (
                        <option key={sat.uniqueId} value={sat.uniqueId}>
                          {sat.namaSatker}
                          {parent ? ` (${parent.namaSatker})` : ''}
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse">
                <thead>
                  <tr className="bg-[#0f6f73] text-white">
                    <th className="w-[70px] px-3 py-2 text-left text-[12px] font-bold">
                      No.
                    </th>
                    <th className="px-3 py-2 text-left text-[12px] font-bold">
                      Program/Kegiatan/Subkegiatan
                    </th>
                    <th className="w-[150px] px-3 py-2 text-center text-[12px] font-bold">
                      TW I
                    </th>
                    <th className="w-[150px] px-3 py-2 text-center text-[12px] font-bold">
                      TW II
                    </th>
                    <th className="w-[150px] px-3 py-2 text-center text-[12px] font-bold">
                      TW III
                    </th>
                    <th className="w-[150px] px-3 py-2 text-center text-[12px] font-bold">
                      TW IV
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {MONEV_PROGRAMS.map((prog) => {
                    const progActivities = prog.items
                      .map((c) => MONEV_ACTIVITIES.find((a) => a.code === c))
                      .filter((x): x is MonevActivityItem => Boolean(x));

                    return (
                      <React.Fragment key={prog.code}>
                        <tr className="bg-[#e8f2fa] font-bold text-[#1d3554]">
                          <td className="border-b border-[#dce3eb] px-3 py-2 text-[12.5px] tabular-nums">
                            {prog.code}
                          </td>
                          <td
                            colSpan={5}
                            className="border-b border-[#dce3eb] px-3 py-2 text-[12.5px]"
                          >
                            {prog.name}
                          </td>
                        </tr>
                        {prog.subGroup && (
                          <tr className="bg-[#f4f8fc] font-bold text-[#243247]">
                            <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px] tabular-nums">
                              {prog.subGroup.code}
                            </td>
                            <td
                              colSpan={5}
                              className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px]"
                            >
                              {prog.subGroup.name}
                            </td>
                          </tr>
                        )}
                        {progActivities.map((act) => {
                          const quarters = activeTriwulan.statuses[act.code] ?? [
                            'Belum Dimulai',
                            'Belum Dimulai',
                            'Belum Dimulai',
                            'Belum Dimulai',
                          ];

                          return (
                            <tr key={act.code} className="hover:bg-[#fafcff]">
                              <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px] tabular-nums">
                                {act.code}
                              </td>
                              <td className="border-b border-[#e3e8ee] px-3 py-2 text-[12.5px]">
                                {act.name}
                              </td>
                              {[0, 1, 2, 3].map((qIdx) => {
                                const status = quarters[qIdx];
                                return (
                                  <td
                                    key={qIdx}
                                    className={`border-b border-l border-[#e3e8ee] px-2 py-2 text-center text-[12px] ${getStatusCellStyle(
                                      status
                                    )}`}
                                  >
                                    {isEditing && canEdit ? (
                                      <select
                                        value={status}
                                        onChange={(e) =>
                                          handleTriwulanCellChange(
                                            act.code,
                                            qIdx,
                                            e.target.value as MonevQuarterStatus
                                          )
                                        }
                                        className="w-full rounded border border-[#cfd9e4] bg-white px-1.5 py-1 text-[12px] font-medium text-[#243247]"
                                      >
                                        {MONEV_STATUS_OPTIONS.map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt === '—'
                                              ? '— (Tidak Dijadwalkan)'
                                              : opt}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span>{status}</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#dce3eb] bg-[#fbfcfe] px-4 py-2.5 text-[12px] text-[#45566c]">
              <b>Status:</b> Belum Dimulai; Dalam Proses; Selesai; Terkendala.{' '}
              <b>—</b> = tidak dijadwalkan pada triwulan tersebut, bukan tanda
              ketidakpatuhan.
            </div>
          </div>

          <div className="grid grid-cols-12 gap-4 max-lg:grid-cols-1">
            <div className="col-span-8 max-lg:col-span-1 rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
              <h3 className="m-0 mb-3 text-[14.5px] font-bold text-[#0f294a]">
                Ringkasan Progres Setiap Triwulan
              </h3>
              <div className="grid grid-cols-4 gap-3 max-md:grid-cols-2 max-sm:grid-cols-1">
                {quarterStats.map((q) => (
                  <div
                    key={q.label}
                    className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5"
                  >
                    <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-1.5">
                      <span className="text-[13px] font-bold text-[#1762b5]">
                        {q.label}
                      </span>
                      <span className="font-mono-num text-[14px] font-bold text-[#0f294a]">
                        {q.pct}%
                      </span>
                    </div>
                    <div className="mt-2 space-y-1 text-[11.5px]">
                      <div className="flex justify-between">
                        <span className="text-[#1d6434]">Selesai</span>
                        <b className="tabular-nums">{q.selesai}</b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#855800]">Dalam Proses</span>
                        <b className="tabular-nums">{q.dalamProses}</b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#475569]">Belum Dimulai</span>
                        <b className="tabular-nums">{q.belumDimulai}</b>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#b4232c]">Terkendala</span>
                        <b className="tabular-nums">{q.terkendala}</b>
                      </div>
                      <div className="flex justify-between border-t border-[#e2e8f0] pt-1 text-[#64748b]">
                        <span>Tidak Dijadwalkan (—)</span>
                        <b className="tabular-nums">{q.tidakDijadwalkan}</b>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-span-4 max-lg:col-span-1 rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
              <h3 className="m-0 mb-2 text-[14.5px] font-bold text-[#0f294a]">
                Rekapitulasi Penyelesaian Kegiatan
              </h3>
              <div className="mt-3 rounded-xl border border-[#c7ddf5] bg-[#f4f9ff] p-4 text-center">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Persentase Penyelesaian ({year})
                </div>
                <div className="mt-1 font-mono-num text-[30px] font-extrabold text-[#1762b5]">
                  {overallCompletionPct}%
                </div>
                <div className="mt-1 text-[12px] text-[#52647a]">
                  {totalCompletedCells} dari {totalScheduledCells} sel triwulan
                  selesai
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
