/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { AuditKinerjaPage } from './components/pages/AuditKinerjaPage';
import { DashboardPPGPage } from './components/pages/DashboardPPGPage';
import { EvaluasiPPGPage } from './components/pages/EvaluasiPPGPage';
import { MonevPPGPage } from './components/pages/MonevPPGPage';
import { PengawasanRegulerPage } from './components/pages/PengawasanRegulerPage';
import { PenilaianRisikoPage } from './components/pages/PenilaianRisikoPage';
import { PustakaRisikoPage } from './components/pages/PustakaRisikoPage';
import {
  createDefaultRiskMatrix,
  DEFAULT_UPG2_SATKER_ID,
  getParentUpg2Satker,
  INITIAL_AUDIT_KINERJA,
  INITIAL_PENGAWASAN_REGULER,
  MASTER_SATKER_LIST,
  PAGE_META,
  UPG_TINGKAT_2_LIST,
} from './data/ppgData';
import { INITIAL_UNIFIED_RISK_LIBRARY } from './data/unifiedRiskLibrary';
import {
  AnnualEvalSatkerRecord,
  AuditKinerjaItem,
  MonevSatkerRecord,
  PageId,
  PengawasanRegulerItem,
  PpgSatkerEvalRecord,
  QuarterPeriod,
  RiskActivityMode,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  RiskVerificationStatus,
  UnifiedRiskItem,
  UserRole,
} from './types/upg';

const STORAGE_KEY = 'wastitama_ppg_integrated_state_v3';

interface PersistedState {
  year: string;
  userRole: UserRole;
  activeSatkerId: string;
  activeUpg2Id: string;
  riskLibrary: UnifiedRiskItem[];
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  ppgEvaluations: Record<string, PpgSatkerEvalRecord>;
  monevRecords: Record<string, MonevSatkerRecord>;
  annualRecords: Record<string, AnnualEvalSatkerRecord>;
  pengawasanReguler: PengawasanRegulerItem[];
  auditKinerja: AuditKinerjaItem[];
  riskActivityMode: RiskActivityMode;
  riskMonitoringQuarter: QuarterPeriod;
}

const DEFAULT_SATKER_ID =
  MASTER_SATKER_LIST.find((s) => s.upgLevel === 'UPG Tingkat 3')?.uniqueId ??
  MASTER_SATKER_LIST[0].uniqueId;

function normalizeUserRole(raw: unknown): UserRole {
  if (raw === 'Evaluator (UPG Tingkat 2)') return 'Evaluator (UPG Tingkat 2)';
  if (
    raw === 'Evaluatan (satker)' ||
    raw === 'Satker' ||
    raw === 'Pemantau (Read-Only)'
  ) {
    return 'Evaluatan (satker)';
  }
  return 'Evaluator (UPG Pusat)';
}

function loadInitialState(): PersistedState {
  const fallback: PersistedState = {
    year: '2026',
    userRole: 'Evaluator (UPG Pusat)',
    activeSatkerId: DEFAULT_SATKER_ID,
    activeUpg2Id: DEFAULT_UPG2_SATKER_ID,
    riskLibrary: INITIAL_UNIFIED_RISK_LIBRARY,
    assessments: [],
    riskMatrix: createDefaultRiskMatrix(),
    ppgEvaluations: {},
    monevRecords: {},
    annualRecords: {},
    pengawasanReguler: INITIAL_PENGAWASAN_REGULER,
    auditKinerja: INITIAL_AUDIT_KINERJA,
    riskActivityMode: 'Monitoring',
    riskMonitoringQuarter: 'Triwulan I',
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validSatkerId = MASTER_SATKER_LIST.some(
      (s) => s.uniqueId === parsed.activeSatkerId
    )
      ? (parsed.activeSatkerId as string)
      : fallback.activeSatkerId;
    const validUpg2Id = UPG_TINGKAT_2_LIST.some(
      (s) => s.uniqueId === parsed.activeUpg2Id
    )
      ? (parsed.activeUpg2Id as string)
      : fallback.activeUpg2Id;
    return {
      year: parsed.year || '2026',
      userRole: normalizeUserRole(parsed.userRole),
      activeSatkerId: validSatkerId,
      activeUpg2Id: validUpg2Id,
      riskLibrary:
        Array.isArray(parsed.riskLibrary) && parsed.riskLibrary.length > 0
          ? parsed.riskLibrary
          : fallback.riskLibrary,
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      riskMatrix: parsed.riskMatrix?.grid?.['5-5']
        ? parsed.riskMatrix
        : fallback.riskMatrix,
      ppgEvaluations: parsed.ppgEvaluations ?? {},
      monevRecords: parsed.monevRecords ?? {},
      annualRecords: parsed.annualRecords ?? {},
      pengawasanReguler: Array.isArray(parsed.pengawasanReguler)
        ? parsed.pengawasanReguler
        : fallback.pengawasanReguler,
      auditKinerja: Array.isArray(parsed.auditKinerja)
        ? parsed.auditKinerja
        : fallback.auditKinerja,
      riskActivityMode:
        parsed.riskActivityMode === 'Evaluasi' ? 'Evaluasi' : 'Monitoring',
      riskMonitoringQuarter:
        parsed.riskMonitoringQuarter === 'Triwulan I' ||
        parsed.riskMonitoringQuarter === 'Triwulan II' ||
        parsed.riskMonitoringQuarter === 'Triwulan III' ||
        parsed.riskMonitoringQuarter === 'Triwulan IV'
          ? parsed.riskMonitoringQuarter
          : fallback.riskMonitoringQuarter,
    };
  } catch {
    return fallback;
  }
}

function getDefaultPageForRole(role: UserRole): PageId {
  if (role === 'Evaluatan (satker)') return 'ppg-risiko';
  if (role === 'Evaluator (UPG Tingkat 2)') return 'ppg-dashboard';
  return 'ppg-pustaka';
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [userRole, setUserRole] = useState<UserRole>(initial.userRole);
  const [activeSatkerId, setActiveSatkerId] = useState<string>(
    initial.activeSatkerId
  );
  const [activeUpg2Id, setActiveUpg2Id] = useState<string>(
    initial.activeUpg2Id
  );
  const [activePage, setActivePage] = useState<PageId>(() =>
    getDefaultPageForRole(initial.userRole)
  );
  const [year, setYear] = useState<string>(initial.year);
  const [riskLibrary, setRiskLibrary] = useState<UnifiedRiskItem[]>(
    initial.riskLibrary
  );
  const [assessments, setAssessments] = useState<RiskAssessmentRecord[]>(
    initial.assessments
  );
  const [riskMatrix, setRiskMatrix] = useState<RiskMatrixConfig>(
    initial.riskMatrix
  );
  const [ppgEvaluations, setPpgEvaluations] = useState<
    Record<string, PpgSatkerEvalRecord>
  >(initial.ppgEvaluations);
  const [monevRecords, setMonevRecords] = useState<
    Record<string, MonevSatkerRecord>
  >(initial.monevRecords);
  const [annualRecords, setAnnualRecords] = useState<
    Record<string, AnnualEvalSatkerRecord>
  >(initial.annualRecords);
  const [pengawasanReguler, setPengawasanReguler] = useState<
    PengawasanRegulerItem[]
  >(initial.pengawasanReguler);
  const [auditKinerja, setAuditKinerja] = useState<AuditKinerjaItem[]>(
    initial.auditKinerja
  );
  const [riskActivityMode, setRiskActivityMode] = useState<RiskActivityMode>(
    initial.riskActivityMode
  );
  const [riskMonitoringQuarter, setRiskMonitoringQuarter] =
    useState<QuarterPeriod>(initial.riskMonitoringQuarter);

  const [riskEditTarget, setRiskEditTarget] = useState<{
    satkerUniqueId: string;
    riskCode?: string;
  } | null>(null);
  const [evalTargetSatkerId, setEvalTargetSatkerId] = useState<string | null>(
    null
  );
  const [monevTargetSatkerName, setMonevTargetSatkerName] = useState<
    string | null
  >(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        year,
        userRole,
        activeSatkerId,
        activeUpg2Id,
        riskLibrary,
        assessments,
        riskMatrix,
        ppgEvaluations,
        monevRecords,
        annualRecords,
        pengawasanReguler,
        auditKinerja,
        riskActivityMode,
        riskMonitoringQuarter,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    year,
    userRole,
    activeSatkerId,
    activeUpg2Id,
    riskLibrary,
    assessments,
    riskMatrix,
    ppgEvaluations,
    monevRecords,
    annualRecords,
    pengawasanReguler,
    auditKinerja,
    riskActivityMode,
    riskMonitoringQuarter,
  ]);

  const handleSaveSatkerAssessments = (
    satkerUniqueId: string,
    records: RiskAssessmentRecord[]
  ) => {
    setAssessments((prev) => [
      ...prev.filter((a) => a.satkerUniqueId !== satkerUniqueId),
      ...records,
    ]);
  };

  const handleUpdateRiskVerification = (
    satkerUniqueId: string,
    kodeRisiko: string,
    status: RiskVerificationStatus,
    note?: string
  ) => {
    setAssessments((prev) =>
      prev.map((a) =>
        a.satkerUniqueId === satkerUniqueId && a.kodeRisiko === kodeRisiko
          ? {
              ...a,
              verificationStatus: status,
              verificationNote: note ?? a.verificationNote,
            }
          : a
      )
    );
  };

  const handleBatchUpdateRiskVerification = (
    satkerUniqueId: string,
    updates: Record<string, { status: RiskVerificationStatus; note?: string }>
  ) => {
    setAssessments((prev) =>
      prev.map((a) => {
        if (a.satkerUniqueId !== satkerUniqueId) return a;
        const patch = updates[a.kodeRisiko];
        if (!patch) return a;
        return {
          ...a,
          verificationStatus: patch.status,
          verificationNote: patch.note ?? a.verificationNote,
        };
      })
    );
  };

  const handleSavePpgEvaluation = (record: PpgSatkerEvalRecord) => {
    setPpgEvaluations((prev) => ({
      ...prev,
      [record.key]: record,
    }));
  };

  const handleSaveMonev = (record: MonevSatkerRecord) => {
    setMonevRecords((prev) => ({
      ...prev,
      [record.key]: record,
    }));
  };

  const handleSaveAnnualRecord = (record: AnnualEvalSatkerRecord) => {
    setAnnualRecords((prev) => ({
      ...prev,
      [record.key]: record,
    }));
  };

  const handleUpdatePengawasan = (updated: PengawasanRegulerItem) => {
    setPengawasanReguler((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleUpdateAuditKinerja = (updated: AuditKinerjaItem) => {
    setAuditKinerja((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const isPusatEvaluator = userRole === 'Evaluator (UPG Pusat)';
  const isUpg2Evaluator = userRole === 'Evaluator (UPG Tingkat 2)';
  const canViewEvaluatorPages = isPusatEvaluator || isUpg2Evaluator;

  const handleRoleChange = (nextRole: UserRole) => {
    setUserRole(nextRole);
    setRiskEditTarget(null);
    setEvalTargetSatkerId(null);
    setMonevTargetSatkerName(null);
    setActivePage(getDefaultPageForRole(nextRole));
  };

  const handleNavigate = (page: PageId) => {
    if (
      !canViewEvaluatorPages &&
      (page === 'ppg-pustaka' ||
        page === 'ppg-evaluasi' ||
        page === 'ppg-monev')
    ) {
      setActivePage('ppg-risiko');
      return;
    }
    if (isUpg2Evaluator && page === 'ppg-pustaka') {
      setActivePage('ppg-risiko');
      return;
    }
    if (
      isUpg2Evaluator &&
      (page === 'ppg-evaluasi' || page === 'ppg-laporan')
    ) {
      setMonevTargetSatkerName(null);
      setActivePage('ppg-monev');
      return;
    }
    if (
      isPusatEvaluator &&
      (page === 'ppg-laporan' || page === 'ppg-monev')
    ) {
      setActivePage('ppg-evaluasi');
      return;
    }
    if (isPusatEvaluator && page === 'ppg-risiko') {
      setActivePage('ppg-pustaka');
      return;
    }
    if (page === 'ppg-monev') {
      setMonevTargetSatkerName(null);
    }
    if (page !== 'ppg-risiko') {
      setRiskEditTarget(null);
    }
    setActivePage(page);
  };

  const handleOpenRiskFormForSatker = (
    satkerUniqueId: string,
    riskCode?: string
  ) => {
    if (isPusatEvaluator) {
      setEvalTargetSatkerId(satkerUniqueId);
      setActivePage('ppg-evaluasi');
      return;
    }
    if (isUpg2Evaluator && satkerUniqueId !== activeUpg2Id) {
      const targetSatker = MASTER_SATKER_LIST.find(
        (s) => s.uniqueId === satkerUniqueId
      );
      setMonevTargetSatkerName(targetSatker?.namaSatker ?? null);
      setActivePage('ppg-monev');
      return;
    }
    setRiskEditTarget({ satkerUniqueId, riskCode });
    setActivePage('ppg-risiko');
  };

  const handleOpenNewRiskForm = () => {
    if (isPusatEvaluator) {
      return;
    }
    setRiskEditTarget(
      userRole === 'Evaluatan (satker)'
        ? { satkerUniqueId: activeSatkerId }
        : isUpg2Evaluator
          ? { satkerUniqueId: activeUpg2Id }
          : null
    );
    setActivePage('ppg-risiko');
  };

  const handleEvaluateSatker = (satkerUniqueId: string) => {
    if (isUpg2Evaluator) {
      const targetSatker = MASTER_SATKER_LIST.find(
        (s) => s.uniqueId === satkerUniqueId
      );
      setMonevTargetSatkerName(targetSatker?.namaSatker ?? null);
      setActivePage('ppg-monev');
      return;
    }
    setEvalTargetSatkerId(satkerUniqueId);
    setActivePage(isPusatEvaluator ? 'ppg-evaluasi' : 'ppg-laporan');
  };

  const effectivePage: PageId = (() => {
    if (
      !canViewEvaluatorPages &&
      (activePage === 'ppg-pustaka' ||
        activePage === 'ppg-evaluasi' ||
        activePage === 'ppg-monev')
    ) {
      return 'ppg-risiko';
    }
    if (isUpg2Evaluator && activePage === 'ppg-pustaka') {
      return 'ppg-risiko';
    }
    if (
      isUpg2Evaluator &&
      (activePage === 'ppg-evaluasi' || activePage === 'ppg-laporan')
    ) {
      return 'ppg-monev';
    }
    if (
      isPusatEvaluator &&
      (activePage === 'ppg-laporan' || activePage === 'ppg-monev')
    ) {
      return 'ppg-evaluasi';
    }
    if (isPusatEvaluator && activePage === 'ppg-risiko') {
      return 'ppg-pustaka';
    }
    return activePage;
  })();

  const meta = PAGE_META[effectivePage];
  const isPpgPage =
    effectivePage === 'ppg-pustaka' ||
    effectivePage === 'ppg-risiko' ||
    effectivePage === 'ppg-dashboard' ||
    effectivePage === 'ppg-evaluasi' ||
    effectivePage === 'ppg-laporan';

  const activeSatkerObj =
    MASTER_SATKER_LIST.find((s) => s.uniqueId === activeSatkerId) ??
    MASTER_SATKER_LIST[0];
  const activeUpg2Obj =
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === activeUpg2Id) ??
    UPG_TINGKAT_2_LIST[0];

  const roleBadgeInitial =
    userRole === 'Evaluator (UPG Tingkat 2)'
      ? 'T2'
      : userRole === 'Evaluator (UPG Pusat)'
        ? 'UP'
        : 'SK';
  const roleSubtitle =
    userRole === 'Evaluator (UPG Tingkat 2)'
      ? activeUpg2Obj.namaSatker
      : userRole === 'Evaluator (UPG Pusat)'
        ? 'Badan Pengawasan MA RI'
        : activeSatkerObj.namaSatker;

  return (
    <div className="flex min-h-screen max-md:block">
      <Sidebar
        activePage={effectivePage}
        userRole={userRole}
        onNavigate={handleNavigate}
      />

      <main className="min-w-0 flex-1">
        {/* Topbar */}
        <header className="flex min-h-[68px] flex-wrap items-center justify-between gap-4 border-b border-[#dce5f0] bg-white px-7 py-2.5 max-md:px-4 no-print">
          <div className="flex items-center gap-2 text-[13.5px] text-[#64748b]">
            <span>Wastitama</span>
            <span aria-hidden="true" className="text-[#94a3b8]">
              /
            </span>
            <b className="font-semibold text-[#0f294a]">{meta.crumb}</b>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            {/* Role Switcher */}
            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#475569]">
              <span>Peran:</span>
              <select
                value={userRole}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                aria-label="Pilih peran akses pengguna"
                className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8] focus:bg-white focus:outline-none"
              >
                <option value="Evaluator (UPG Pusat)">
                  Evaluator (UPG Pusat)
                </option>
                <option value="Evaluator (UPG Tingkat 2)">
                  Evaluator (UPG Tingkat 2)
                </option>
                <option value="Evaluatan (satker)">Evaluatan (satker)</option>
              </select>
            </label>

            {userRole === 'Evaluator (UPG Tingkat 2)' && (
              <label className="flex items-center gap-2 text-[12px] font-semibold text-[#475569]">
                <span>Wilayah UPG Tk. 2:</span>
                <select
                  value={activeUpg2Id}
                  onChange={(e) => {
                    setActiveUpg2Id(e.target.value);
                    setRiskEditTarget(null);
                    setEvalTargetSatkerId(null);
                    setMonevTargetSatkerName(null);
                  }}
                  aria-label="Pilih wilayah UPG Tingkat 2"
                  className="max-w-[230px] rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8] focus:bg-white focus:outline-none"
                >
                  {UPG_TINGKAT_2_LIST.map((upg2) => (
                    <option key={upg2.uniqueId} value={upg2.uniqueId}>
                      {upg2.namaSatker}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {userRole === 'Evaluatan (satker)' && (
              <label className="flex items-center gap-2 text-[12px] font-semibold text-[#475569]">
                <span>Satker:</span>
                <select
                  value={activeSatkerId}
                  onChange={(e) => {
                    setActiveSatkerId(e.target.value);
                    setRiskEditTarget(null);
                  }}
                  aria-label="Pilih akun satker aktif"
                  className="max-w-[260px] rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8] focus:bg-white focus:outline-none"
                >
                  {MASTER_SATKER_LIST.map((sat) => {
                    const parent = getParentUpg2Satker(sat);
                    return (
                      <option key={sat.uniqueId} value={sat.uniqueId}>
                        [{sat.upgLevel}] {sat.namaSatker}
                        {parent ? ` — ${parent.namaSatker}` : ''}
                      </option>
                    );
                  })}
                </select>
              </label>
            )}

            <div className="flex items-center gap-2.5 border-l border-[#e2e8f0] pl-3.5 max-sm:border-l-0 max-sm:pl-0">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8f1fc] text-[12.5px] font-extrabold text-[#0B2E59] ring-1 ring-[#cfe0f5]">
                {roleBadgeInitial}
              </div>
              <div className="leading-tight">
                <div className="text-[13px] font-bold text-[#0f294a]">
                  {userRole}
                </div>
                <span className="block text-[11.5px] font-medium text-[#64748b]">
                  {roleSubtitle}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="mx-auto max-w-[1600px] px-7 py-6 max-md:p-4">
          {isPpgPage && (
            <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#0B2E59] via-[#124a8a] to-[#1762b5] px-5 py-4 text-white">
              <div>
                <h1 className="m-0 text-[20px] font-bold tracking-tight leading-snug text-white">
                  {meta.title}
                </h1>
                <span className="mt-0.5 block text-[12.5px] text-[#dcecff]">
                  {meta.subtitle}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {effectivePage === 'ppg-dashboard' && canViewEvaluatorPages && (
                  <span className="rounded-lg border border-white/30 bg-white/15 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white whitespace-nowrap">
                    {riskActivityMode === 'Monitoring'
                      ? `SEDANG MONITORING · ${riskMonitoringQuarter.toUpperCase()}`
                      : 'SEDANG EVALUASI'}
                  </span>
                )}
                <span className="rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white whitespace-nowrap">
                  TAHUN PELAKSANAAN {year}
                </span>
              </div>
            </div>
          )}

          {effectivePage === 'pengawasan-reguler' && (
            <PengawasanRegulerPage
              items={pengawasanReguler}
              onUpdateItem={handleUpdatePengawasan}
              onNavigate={handleNavigate}
            />
          )}

          {effectivePage === 'audit-kinerja' && (
            <AuditKinerjaPage
              items={auditKinerja}
              onUpdateItem={handleUpdateAuditKinerja}
              onNavigate={handleNavigate}
            />
          )}

          {effectivePage === 'ppg-pustaka' && (
            <PustakaRisikoPage
              userRole={userRole}
              riskLibrary={riskLibrary}
              riskMatrix={riskMatrix}
              onUpdateRiskLibrary={setRiskLibrary}
              onSaveRiskMatrix={setRiskMatrix}
            />
          )}

          {effectivePage === 'ppg-risiko' && (
            <PenilaianRisikoPage
              year={year}
              userRole={userRole}
              activeSatkerId={activeSatkerId}
              activeUpg2Id={activeUpg2Id}
              riskLibrary={riskLibrary}
              assessments={assessments}
              riskMatrix={riskMatrix}
              initialSatkerUniqueId={riskEditTarget?.satkerUniqueId}
              initialRiskCode={riskEditTarget?.riskCode}
              onSaveSatkerAssessments={handleSaveSatkerAssessments}
              onSaveRiskMatrix={setRiskMatrix}
              onNavigateDashboard={() => handleNavigate('ppg-dashboard')}
            />
          )}

          {effectivePage === 'ppg-dashboard' && (
            <DashboardPPGPage
              year={year}
              userRole={userRole}
              activeSatkerId={activeSatkerId}
              activeUpg2Id={activeUpg2Id}
              riskLibraryLength={riskLibrary.filter((r) => r.isActive).length}
              assessments={assessments}
              riskMatrix={riskMatrix}
              ppgEvaluations={ppgEvaluations}
              riskActivityMode={riskActivityMode}
              riskMonitoringQuarter={riskMonitoringQuarter}
              onChangeRiskActivityMode={setRiskActivityMode}
              onChangeRiskMonitoringQuarter={setRiskMonitoringQuarter}
              onOpenRiskFormForSatker={handleOpenRiskFormForSatker}
              onOpenNewRiskForm={handleOpenNewRiskForm}
              onEvaluateSatker={
                canViewEvaluatorPages ? handleEvaluateSatker : undefined
              }
            />
          )}

          {(effectivePage === 'ppg-evaluasi' ||
            effectivePage === 'ppg-laporan') && (
            <EvaluasiPPGPage
              year={year}
              userRole={userRole}
              mode={effectivePage === 'ppg-laporan' ? 'laporan' : 'evaluasi'}
              activeSatkerId={activeSatkerId}
              activeUpg2Id={activeUpg2Id}
              initialEvalSatkerId={evalTargetSatkerId}
              assessments={assessments}
              riskMatrix={riskMatrix}
              ppgEvaluations={ppgEvaluations}
              onUpdateRiskVerification={handleUpdateRiskVerification}
              onBatchUpdateRiskVerification={handleBatchUpdateRiskVerification}
              onSavePpgEvaluation={handleSavePpgEvaluation}
              onOpenRiskFormForSatker={handleOpenRiskFormForSatker}
            />
          )}

          {effectivePage === 'ppg-monev' && (
            <MonevPPGPage
              year={year}
              onYearChange={setYear}
              userRole={userRole}
              activeUpg2Id={activeUpg2Id}
              initialSatkerName={monevTargetSatkerName}
              monevRecords={monevRecords}
              annualRecords={annualRecords}
              onSaveMonev={handleSaveMonev}
              onSaveAnnualRecord={handleSaveAnnualRecord}
            />
          )}
        </div>
      </main>
    </div>
  );
}
