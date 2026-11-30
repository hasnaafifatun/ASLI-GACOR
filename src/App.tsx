/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { AuditKinerjaPage } from './components/pages/AuditKinerjaPage';
import { DashboardPPGPage } from './components/pages/DashboardPPGPage';
import { MonevPPGPage } from './components/pages/MonevPPGPage';
import { PengawasanRegulerPage } from './components/pages/PengawasanRegulerPage';
import { PenilaianRisikoPage } from './components/pages/PenilaianRisikoPage';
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
import {
  AnnualEvalSatkerRecord,
  AuditKinerjaItem,
  MonevSatkerRecord,
  PageId,
  PengawasanRegulerItem,
  QuarterPeriod,
  RiskActivityMode,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  UserRole,
} from './types/upg';

const STORAGE_KEY = 'wastitama_ppg_integrated_state_v2';

interface PersistedState {
  year: string;
  userRole: UserRole;
  activeSatkerId: string;
  activeUpg2Id: string;
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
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
  if (
    raw === 'Evaluator (UPG Pusat)' ||
    raw === 'UPG Pusat' ||
    raw === 'PPG Pusat'
  )
    return 'Evaluator (UPG Pusat)';
  if (
    raw === 'Evaluatan (satker)' ||
    raw === 'Satker' ||
    raw === 'Pemantau (Read-Only)'
  )
    return 'Evaluatan (satker)';
  return 'Evaluator (UPG Tingkat 2)';
}

function loadInitialState(): PersistedState {
  const fallback: PersistedState = {
    year: '2026',
    userRole: 'Evaluator (UPG Tingkat 2)',
    activeSatkerId: DEFAULT_SATKER_ID,
    activeUpg2Id: DEFAULT_UPG2_SATKER_ID,
    assessments: [],
    riskMatrix: createDefaultRiskMatrix(),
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
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      riskMatrix: parsed.riskMatrix?.grid?.['5-5']
        ? parsed.riskMatrix
        : fallback.riskMatrix,
      monevRecords: parsed.monevRecords ?? {},
      annualRecords: parsed.annualRecords ?? {},
      pengawasanReguler: Array.isArray(parsed.pengawasanReguler)
        ? parsed.pengawasanReguler
        : fallback.pengawasanReguler,
      auditKinerja: Array.isArray(parsed.auditKinerja)
        ? parsed.auditKinerja
        : fallback.auditKinerja,
      riskActivityMode:
        parsed.riskActivityMode === 'Evaluasi Mandiri' ||
        (parsed.riskActivityMode as string) === 'Evaluasi'
          ? 'Evaluasi Mandiri'
          : 'Monitoring',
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

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [userRole, setUserRole] = useState<UserRole>(initial.userRole);
  const [activeSatkerId, setActiveSatkerId] = useState<string>(
    initial.activeSatkerId
  );
  const [activeUpg2Id, setActiveUpg2Id] = useState<string>(
    initial.activeUpg2Id
  );
  const [activePage, setActivePage] = useState<PageId>('ppg-dashboard');
  const [year, setYear] = useState<string>(initial.year);
  const [assessments, setAssessments] = useState<RiskAssessmentRecord[]>(
    initial.assessments
  );
  const [riskMatrix, setRiskMatrix] = useState<RiskMatrixConfig>(
    initial.riskMatrix
  );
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

  // Pre-selected target when clicking Edit from Dashboard PPG
  const [riskEditTarget, setRiskEditTarget] = useState<{
    satkerUniqueId: string;
    riskCode?: string;
  } | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        year,
        userRole,
        activeSatkerId,
        activeUpg2Id,
        assessments,
        riskMatrix,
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
    assessments,
    riskMatrix,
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

  const canViewEvaluatorPages =
    userRole === 'Evaluator (UPG Tingkat 2)' ||
    userRole === 'Evaluator (UPG Pusat)';

  const isEvaluatorPage = (page: PageId) => page === 'ppg-evaluasi';

  const handleRoleChange = (nextRole: UserRole) => {
    setUserRole(nextRole);
    if (nextRole === 'Evaluatan (satker)' && isEvaluatorPage(activePage)) {
      setActivePage('ppg-dashboard');
    }
  };

  const handleNavigate = (page: PageId) => {
    if (!canViewEvaluatorPages && isEvaluatorPage(page)) {
      setActivePage('ppg-dashboard');
      return;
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
    setRiskEditTarget({ satkerUniqueId, riskCode });
    setActivePage('ppg-risiko');
  };

  const handleOpenNewRiskForm = () => {
    setRiskEditTarget(
      userRole === 'Evaluatan (satker)'
        ? { satkerUniqueId: activeSatkerId }
        : null
    );
    setActivePage('ppg-risiko');
  };

  const effectivePage: PageId =
    !canViewEvaluatorPages && isEvaluatorPage(activePage)
      ? 'ppg-dashboard'
      : activePage;

  const meta = PAGE_META[effectivePage];
  const isPpgPage =
    effectivePage === 'ppg-risiko' ||
    effectivePage === 'ppg-dashboard' ||
    effectivePage === 'ppg-evaluasi';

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
        ? 'U'
        : 'S';
  const roleSubtitle =
    userRole === 'Evaluator (UPG Tingkat 2)'
      ? activeUpg2Obj.namaSatker
      : userRole === 'Evaluator (UPG Pusat)'
        ? 'UPG Tingkat 1 / Evaluator Pusat'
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
        <header className="flex min-h-[68px] flex-wrap items-center justify-between gap-4 border-b border-[#dce5f0] bg-white px-7 py-2.5 max-md:px-4">
          <div className="flex items-center gap-2 text-[13.5px] text-[#64748b]">
            <span>Wastitama</span>
            <span aria-hidden="true" className="text-[#94a3b8]">/</span>
            <b className="font-semibold text-[#0f294a]">{meta.crumb}</b>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            {/* Hak Akses Switcher */}
            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#475569]">
              <span>Peran:</span>
              <select
                value={userRole}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                aria-label="Pilih peran akses pengguna"
                className="rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a] transition-colors hover:border-[#94a3b8] focus:bg-white focus:outline-none"
              >
                <option value="Evaluator (UPG Tingkat 2)">
                  Evaluator (UPG Tingkat 2)
                </option>
                <option value="Evaluator (UPG Pusat)">
                  Evaluator (UPG Pusat)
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
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8f1fc] text-[13px] font-extrabold text-[#1762b5] ring-1 ring-[#cfe0f5]">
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
          {/* Pagehead Banner untuk Modul PPG */}
          {isPpgPage &&
            !(
              isEvaluatorPage(effectivePage) &&
              userRole === 'Evaluator (UPG Tingkat 2)'
            ) && (
              <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#0c4a8c] via-[#1257a4] to-[#1762b5] px-5 py-4 text-white shadow-[0_6px_18px_rgba(12,74,140,0.16)]">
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
                    <span className="rounded-lg border border-white/30 bg-white/20 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white whitespace-nowrap backdrop-blur-xs">
                      {riskActivityMode === 'Monitoring'
                        ? `SEDANG MONITORING · ${riskMonitoringQuarter.toUpperCase()}`
                        : 'SEDANG EVALUASI MANDIRI'}
                    </span>
                  )}
                  <span className="rounded-lg border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white whitespace-nowrap backdrop-blur-xs">
                    TAHUN PELAKSANAAN {year}
                  </span>
                </div>
              </div>
            )}

          {/* Active Page */}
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

          {effectivePage === 'ppg-risiko' && (
            <PenilaianRisikoPage
              year={year}
              userRole={userRole}
              activeSatkerId={activeSatkerId}
              activeUpg2Id={activeUpg2Id}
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
              assessments={assessments}
              riskMatrix={riskMatrix}
              riskActivityMode={riskActivityMode}
              riskMonitoringQuarter={riskMonitoringQuarter}
              onChangeRiskActivityMode={setRiskActivityMode}
              onChangeRiskMonitoringQuarter={setRiskMonitoringQuarter}
              onOpenRiskFormForSatker={handleOpenRiskFormForSatker}
              onOpenNewRiskForm={handleOpenNewRiskForm}
            />
          )}

          {effectivePage === 'ppg-evaluasi' && (
            <MonevPPGPage
              year={year}
              onYearChange={setYear}
              userRole={userRole}
              activeUpg2Id={activeUpg2Id}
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
