import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  Printer,
  RotateCcw,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_UPG2_SATKER_ID,
  getMatrixRiskCategory,
  getParentUpg2Satker,
  isRiskAssessmentComplete,
  MASTER_SATKER_LIST,
  MIN_REQUIRED_RISKS,
  UPG_TINGKAT_2_LIST,
} from '../../data/ppgData';
import {
  computePpgScoreSummary,
  createInitialPpgEvalEntries,
  mapControlCodeToCriterionCode,
  PPG_SCORE_CRITERIA,
  PPG_SCORE_PROGRAMS,
} from '../../data/unifiedRiskLibrary';
import {
  PpgCriteriaEvalEntry,
  PpgCriteriaVerificationStatus,
  PpgMonitoringStatus,
  PpgSatkerEvalRecord,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  RiskVerificationStatus,
  UserRole,
} from '../../types/upg';
import {
  collectSyncedEvidenceByCriterion,
  deriveSatkerMonitoringStatus,
  exportGolKpkSatkerExcel,
  normalizeExternalUrl,
} from '../../utils/golKpkExcelExport';
import {
  getCategoryBadgeClass,
  getCategoryDisplayLabel,
} from '../RiskMatrixConfigModal';

type VerificationFilter = 'Semua' | 'Belum Dinilai' | 'Acc' | 'Ditolak';

interface EvaluasiPPGPageProps {
  year: string;
  userRole: UserRole;
  mode: 'evaluasi' | 'laporan';
  activeSatkerId: string;
  activeUpg2Id: string;
  initialEvalSatkerId?: string | null;
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  ppgEvaluations: Record<string, PpgSatkerEvalRecord>;
  onUpdateRiskVerification: (
    satkerUniqueId: string,
    kodeRisiko: string,
    status: RiskVerificationStatus,
    note?: string
  ) => void;
  onBatchUpdateRiskVerification?: (
    satkerUniqueId: string,
    updates: Record<string, { status: RiskVerificationStatus; note?: string }>
  ) => void;
  onSavePpgEvaluation: (record: PpgSatkerEvalRecord) => void;
  onOpenRiskFormForSatker?: (satkerUniqueId: string, riskCode?: string) => void;
}

function getMonitoringBadgeClass(status: PpgMonitoringStatus): string {
  if (status === 'Selesai Monitoring') {
    return 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]';
  }
  if (status === 'Perlu Perbaikan') {
    return 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]';
  }
  if (status === 'Dalam Proses Evaluasi') {
    return 'border-[#c2dcf7] bg-[#e8f2fc] text-[#1762b5]';
  }
  return 'border-[#cbd5e1] bg-[#f1f5f9] text-[#475569]';
}

export function EvaluasiPPGPage({
  year,
  userRole,
  mode,
  activeSatkerId,
  activeUpg2Id,
  initialEvalSatkerId,
  assessments,
  riskMatrix,
  ppgEvaluations,
  onUpdateRiskVerification,
  onBatchUpdateRiskVerification,
  onSavePpgEvaluation,
  onOpenRiskFormForSatker,
}: EvaluasiPPGPageProps) {
  void onOpenRiskFormForSatker;
  const isReadOnly = mode === 'laporan' || userRole === 'Evaluatan (satker)';
  const isUpg2Evaluator = userRole === 'Evaluator (UPG Tingkat 2)';

  const effectiveUpg2Id =
    UPG_TINGKAT_2_LIST.find((s) => s.uniqueId === activeUpg2Id)?.uniqueId ??
    DEFAULT_UPG2_SATKER_ID;

  const allowedSatkers = useMemo(() => {
    if (isReadOnly) {
      const own =
        MASTER_SATKER_LIST.find((s) => s.uniqueId === activeSatkerId) ??
        MASTER_SATKER_LIST[0];
      return [own];
    }
    if (isUpg2Evaluator) {
      return MASTER_SATKER_LIST.filter(
        (s) =>
          s.upgLevel === 'UPG Tingkat 3' && s.parentSatkerId === effectiveUpg2Id
      );
    }
    return MASTER_SATKER_LIST;
  }, [isReadOnly, isUpg2Evaluator, activeSatkerId, effectiveUpg2Id]);

  const [selectedSatkerId, setSelectedSatkerId] = useState<string>(() => {
    if (
      initialEvalSatkerId &&
      allowedSatkers.some((s) => s.uniqueId === initialEvalSatkerId)
    ) {
      return initialEvalSatkerId;
    }
    return allowedSatkers[0]?.uniqueId ?? MASTER_SATKER_LIST[0].uniqueId;
  });

  const [statusFilter, setStatusFilter] = useState<VerificationFilter>('Semua');
  const [actionBanner, setActionBanner] = useState<{
    tone: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setActionBanner(null);
  }, [selectedSatkerId]);

  useEffect(() => {
    if (
      initialEvalSatkerId &&
      allowedSatkers.some((s) => s.uniqueId === initialEvalSatkerId)
    ) {
      setSelectedSatkerId(initialEvalSatkerId);
      return;
    }
    if (!allowedSatkers.some((s) => s.uniqueId === selectedSatkerId)) {
      setSelectedSatkerId(
        allowedSatkers[0]?.uniqueId ?? MASTER_SATKER_LIST[0].uniqueId
      );
    }
  }, [initialEvalSatkerId, allowedSatkers, selectedSatkerId]);

  const targetSatker =
    allowedSatkers.find((s) => s.uniqueId === selectedSatkerId) ??
    allowedSatkers[0] ??
    MASTER_SATKER_LIST[0];

  const parentUpg2 = getParentUpg2Satker(targetSatker);

  const satkerAssessments = useMemo(
    () =>
      assessments
        .filter((a) => a.satkerUniqueId === targetSatker.uniqueId)
        .sort((a, b) => (a.slotNumber ?? 999) - (b.slotNumber ?? 999)),
    [assessments, targetSatker.uniqueId]
  );

  const syncedEvidenceMap = useMemo(
    () => collectSyncedEvidenceByCriterion(satkerAssessments),
    [satkerAssessments]
  );

  const evalKey = `${year}::${targetSatker.uniqueId}`;
  const currentEvalRecord: PpgSatkerEvalRecord = useMemo(() => {
    const existing = ppgEvaluations[evalKey];
    if (existing) return existing;
    return {
      key: evalKey,
      year,
      satkerUniqueId: targetSatker.uniqueId,
      entries: createInitialPpgEvalEntries(),
      updatedAt: '',
    };
  }, [ppgEvaluations, evalKey, year, targetSatker.uniqueId]);

  const entries = currentEvalRecord.entries;
  const summary = useMemo(() => computePpgScoreSummary(entries), [entries]);
  const currentMonitoringStatus = deriveSatkerMonitoringStatus(
    ppgEvaluations[evalKey],
    satkerAssessments
  );

  const handleSetCriterionStatus = (
    code: string,
    status: PpgCriteriaVerificationStatus
  ) => {
    if (isReadOnly) return;
    const prev = entries[code] ?? {
      code,
      status: 'Belum Dinilai',
      evidence: '',
      note: '',
    };
    onSavePpgEvaluation({
      ...currentEvalRecord,
      entries: {
        ...entries,
        [code]: {
          ...prev,
          status,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const handleUpdateCriterionMeta = (
    code: string,
    patch: Partial<PpgCriteriaEvalEntry>
  ) => {
    if (isReadOnly) return;
    const prev = entries[code] ?? {
      code,
      status: 'Belum Dinilai',
      evidence: '',
      note: '',
    };
    onSavePpgEvaluation({
      ...currentEvalRecord,
      entries: {
        ...entries,
        [code]: {
          ...prev,
          ...patch,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  };

  // Auto-sync risk verification ("Acc" or "Ditolak") -> mapped mandatory indicators 1.1-3.2.7
  const handleVerifyRiskWithAutoSync = (
    rec: RiskAssessmentRecord,
    nextStatus: RiskVerificationStatus
  ) => {
    if (isReadOnly) return;
    onUpdateRiskVerification(
      targetSatker.uniqueId,
      rec.kodeRisiko,
      nextStatus,
      rec.verificationNote
    );

    const mappedCriteria = Array.from(
      new Set(
        rec.controls
          .map((c) => mapControlCodeToCriterionCode(c.controlCode))
          .filter((c): c is string => Boolean(c))
      )
    );

    if (mappedCriteria.length > 0) {
      const nextEntries: Record<string, PpgCriteriaEvalEntry> = { ...entries };
      mappedCriteria.forEach((critCode) => {
        const syncedItems = syncedEvidenceMap[critCode] ?? [];
        const evidenceText =
          syncedItems
            .map(
              (item) =>
                `[${item.kodeRisiko} Slot #${item.slotNumber}] ${item.buktiKlaim}`
            )
            .filter(Boolean)
            .join(' | ') ||
          nextEntries[critCode]?.evidence ||
          '';

        nextEntries[critCode] = {
          ...(nextEntries[critCode] ?? {
            code: critCode,
            status: 'Belum Dinilai',
            evidence: '',
            note: '',
          }),
          status: nextStatus,
          evidence: evidenceText,
        };
      });

      onSavePpgEvaluation({
        ...currentEvalRecord,
        entries: nextEntries,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  // Quick action: Acc all risks & indicators that have complete evidence
  const handleBatchAccCompleteEvidence = () => {
    if (isReadOnly) return;
    const riskUpdates: Record<
      string,
      { status: RiskVerificationStatus; note?: string }
    > = {};
    const nextEntries: Record<string, PpgCriteriaEvalEntry> = { ...entries };

    let approvedRiskCount = 0;
    let approvedCriteriaCount = 0;

    satkerAssessments.forEach((rec) => {
      const hasCompleteControls =
        rec.controls.length > 0 &&
        rec.controls.every(
          (c) =>
            c.klaimEfektivitas !== 'Belum Dinilai' &&
            c.buktiKlaim.trim().length > 0
        );
      if (isRiskAssessmentComplete(rec) || hasCompleteControls) {
        if (rec.verificationStatus !== 'Acc') {
          approvedRiskCount += 1;
        }
        riskUpdates[rec.kodeRisiko] = {
          status: 'Acc',
          note: rec.verificationNote,
        };

        rec.controls.forEach((ctrl) => {
          const critCode = mapControlCodeToCriterionCode(ctrl.controlCode);
          if (!critCode) return;
          if (ctrl.buktiKlaim.trim().length > 0) {
            const prevEntry = nextEntries[critCode] ?? {
              code: critCode,
              status: 'Belum Dinilai',
              evidence: '',
              note: '',
            };
            if (prevEntry.status !== 'Acc') {
              approvedCriteriaCount += 1;
            }
            nextEntries[critCode] = {
              ...prevEntry,
              status: 'Acc',
              evidence:
                (syncedEvidenceMap[critCode] ?? [])
                  .map((it) => it.buktiKlaim)
                  .filter(Boolean)
                  .join(' | ') || prevEntry.evidence,
            };
          }
        });
      }
    });

    // Also auto-approve 4.1 & 4.2 if complete
    if (
      satkerAssessments.length >= MIN_REQUIRED_RISKS &&
      satkerAssessments.every(
        (r) =>
          r.inherentProb !== '' &&
          r.inherentImpact !== '' &&
          r.residualProb !== '' &&
          r.residualImpact !== ''
      )
    ) {
      if (nextEntries['4.1']?.status !== 'Acc') approvedCriteriaCount += 1;
      nextEntries['4.1'] = {
        ...(nextEntries['4.1'] ?? {
          code: '4.1',
          status: 'Belum Dinilai',
          evidence: '',
          note: '',
        }),
        status: 'Acc',
        evidence: `${satkerAssessments.length} risiko dinilai (Matriks 5×5 Inherent & Residual)`,
      };
    }

    if (
      satkerAssessments.length > 0 &&
      satkerAssessments.every(isRiskAssessmentComplete)
    ) {
      if (nextEntries['4.2']?.status !== 'Acc') approvedCriteriaCount += 1;
      nextEntries['4.2'] = {
        ...(nextEntries['4.2'] ?? {
          code: '4.2',
          status: 'Belum Dinilai',
          evidence: '',
          note: '',
        }),
        status: 'Acc',
        evidence: 'Bukti kontrol mandatory & non-mandatory lengkap',
      };
    }

    // Any remaining criteria in 5.1-7.2 with existing evidence text
    PPG_SCORE_CRITERIA.forEach((crit) => {
      if (
        crit.programCode === '5' ||
        crit.programCode === '6' ||
        crit.programCode === '7'
      ) {
        const prevEntry = nextEntries[crit.code];
        if (prevEntry?.evidence?.trim() && prevEntry.status !== 'Acc') {
          approvedCriteriaCount += 1;
          nextEntries[crit.code] = {
            ...prevEntry,
            status: 'Acc',
          };
        }
      }
    });

    if (Object.keys(riskUpdates).length > 0) {
      if (onBatchUpdateRiskVerification) {
        onBatchUpdateRiskVerification(targetSatker.uniqueId, riskUpdates);
      } else {
        Object.entries(riskUpdates).forEach(([kode, val]) => {
          onUpdateRiskVerification(
            targetSatker.uniqueId,
            kode,
            val.status,
            val.note
          );
        });
      }
    }

    onSavePpgEvaluation({
      ...currentEvalRecord,
      entries: nextEntries,
      updatedAt: new Date().toISOString(),
    });

    if (approvedRiskCount === 0 && approvedCriteriaCount === 0) {
      setActionBanner({
        tone: 'warning',
        message:
          'Tidak ada item baru yang berbukti lengkap untuk di-Acc otomatis (pastikan Satker telah mengisi bukti dukung dan penilaian 5×5).',
      });
    } else {
      setActionBanner({
        tone: 'success',
        message: `Berhasil menyetujui (Acc) ${approvedRiskCount} baris risiko dan ${approvedCriteriaCount} indikator PPG yang memiliki bukti dukung lengkap.`,
      });
    }
  };

  const handleResetAll = () => {
    if (isReadOnly) return;
    if (onBatchUpdateRiskVerification && satkerAssessments.length > 0) {
      const resets: Record<
        string,
        { status: RiskVerificationStatus; note?: string }
      > = {};
      satkerAssessments.forEach((r) => {
        resets[r.kodeRisiko] = { status: 'Belum Dinilai', note: '' };
      });
      onBatchUpdateRiskVerification(targetSatker.uniqueId, resets);
    }
    onSavePpgEvaluation({
      ...currentEvalRecord,
      entries: createInitialPpgEvalEntries(),
      monitoringStatus: 'Belum Dievaluasi',
      submittedAt: undefined,
      updatedAt: new Date().toISOString(),
    });
    setActionBanner({
      tone: 'warning',
      message: 'Seluruh status verifikasi dan catatan untuk satker ini telah direset.',
    });
  };

  const handleExportGolKpk = () => {
    const ok = exportGolKpkSatkerExcel({
      year,
      satker: targetSatker,
      satkerAssessments,
      riskMatrix,
      evalRecord: currentEvalRecord,
    });
    if (!ok) {
      setActionBanner({
        tone: 'error',
        message:
          'Library SheetJS belum siap dimuat dari CDN. Pastikan koneksi internet aktif lalu muat ulang halaman.',
      });
    }
  };

  const meetsMinRisks = satkerAssessments.length >= MIN_REQUIRED_RISKS;
  const riskAccCount = satkerAssessments.filter(
    (r) => r.verificationStatus === 'Acc'
  ).length;
  const riskRejectedCount = satkerAssessments.filter(
    (r) => r.verificationStatus === 'Ditolak'
  ).length;
  const riskPendingCount =
    satkerAssessments.length - riskAccCount - riskRejectedCount;

  const rejectedRiskItems = useMemo(
    () =>
      satkerAssessments.filter((r) => r.verificationStatus === 'Ditolak'),
    [satkerAssessments]
  );

  const rejectedCriteriaItems = useMemo(
    () =>
      PPG_SCORE_CRITERIA.filter((c) => entries[c.code]?.status === 'Ditolak').map(
        (c) => ({
          criterion: c,
          entry: entries[c.code],
        })
      ),
    [entries]
  );

  const totalRejectedItems =
    rejectedRiskItems.length + rejectedCriteriaItems.length;

  const handleSubmitEvaluation = () => {
    if (isReadOnly) return;
    const allRisksAcc =
      satkerAssessments.length === 0 ||
      riskAccCount === satkerAssessments.length;
    const allCriteriaAcc = summary.accCount === PPG_SCORE_CRITERIA.length;

    const nextStatus: PpgMonitoringStatus =
      totalRejectedItems > 0
        ? 'Perlu Perbaikan'
        : allRisksAcc && allCriteriaAcc
          ? 'Selesai Monitoring'
          : 'Dalam Proses Evaluasi';

    const now = new Date().toISOString();
    onSavePpgEvaluation({
      ...currentEvalRecord,
      monitoringStatus: nextStatus,
      submittedAt: now,
      updatedAt: now,
    });

    setActionBanner({
      tone: nextStatus === 'Perlu Perbaikan' ? 'warning' : 'success',
      message:
        nextStatus === 'Selesai Monitoring'
          ? `Hasil evaluasi dikirim. Status ${targetSatker.namaSatker} di Dashboard PPG diperbarui menjadi "Selesai Monitoring" (100% Acc, Skor ${summary.earnedScore.toFixed(2)}%).`
          : nextStatus === 'Perlu Perbaikan'
            ? `Catatan perbaikan (${totalRejectedItems} item Ditolak) telah dikirim ke Satker. Status di Dashboard PPG diperbarui menjadi "Perlu Perbaikan".`
            : `Hasil evaluasi sementara disimpan. Status di Dashboard PPG menjadi "Dalam Proses Evaluasi" (masih ada ${summary.pendingCount + riskPendingCount} item Belum Dinilai).`,
    });
  };

  const filteredSatkerAssessments = useMemo(() => {
    if (statusFilter === 'Semua') return satkerAssessments;
    return satkerAssessments.filter(
      (rec) => (rec.verificationStatus ?? 'Belum Dinilai') === statusFilter
    );
  }, [satkerAssessments, statusFilter]);

  const filterCounts = useMemo(
    () => ({
      Semua: satkerAssessments.length + PPG_SCORE_CRITERIA.length,
      'Belum Dinilai': riskPendingCount + summary.pendingCount,
      Acc: riskAccCount + summary.accCount,
      Ditolak: riskRejectedCount + summary.rejectedCount,
    }),
    [
      satkerAssessments.length,
      riskPendingCount,
      summary.pendingCount,
      riskAccCount,
      summary.accCount,
      riskRejectedCount,
      summary.rejectedCount,
    ]
  );

  return (
    <div className="space-y-5">
      {/* Header Control & Scorecard */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-[15.5px] font-bold text-[#0f294a]">
                {isReadOnly
                  ? `Laporan Hasil Evaluasi PPG — ${targetSatker.namaSatker}`
                  : 'Evaluasi & Verifikasi PPG Satuan Kerja'}
              </h2>
              <span
                className={`inline-block rounded-md border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${getMonitoringBadgeClass(
                  currentMonitoringStatus
                )}`}
              >
                {currentMonitoringStatus}
              </span>
            </div>
            <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
              {targetSatker.upgLevel}
              {parentUpg2 ? ` · Induk: ${parentUpg2.namaSatker}` : ''} · Tahun
              Pelaksanaan {year}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            {!isReadOnly && (
              <label className="flex items-center gap-2 text-[12px] font-bold text-[#475569]">
                <span>Satker:</span>
                <select
                  value={targetSatker.uniqueId}
                  onChange={(e) => setSelectedSatkerId(e.target.value)}
                  className="max-w-[290px] rounded-lg border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1.5 text-[12.5px] font-semibold text-[#0f294a]"
                >
                  {allowedSatkers.map((sat) => {
                    const cnt = assessments.filter(
                      (a) => a.satkerUniqueId === sat.uniqueId
                    ).length;
                    return (
                      <option key={sat.uniqueId} value={sat.uniqueId}>
                        [{sat.upgLevel}] {sat.namaSatker} ({cnt} risiko)
                      </option>
                    );
                  })}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={handleExportGolKpk}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#157347] bg-[#198754] px-3.5 py-2 text-[12px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#157347] whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Ekspor Excel (Format GOL KPK)</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0B2E59] bg-[#0B2E59] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#134e94] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak Laporan</span>
            </button>
          </div>
        </div>

        {actionBanner && (
          <div
            className={`mb-4 rounded-xl border px-4 py-2.5 text-[12.5px] font-semibold no-print ${
              actionBanner.tone === 'success'
                ? 'border-[#b7e2cb] bg-[#f4fbf7] text-[#135c35]'
                : actionBanner.tone === 'warning'
                  ? 'border-[#f0d79d] bg-[#fffcf2] text-[#785716]'
                  : 'border-[#f5c2c7] bg-[#fde8e8] text-[#9b1c24]'
            }`}
          >
            {actionBanner.message}
          </div>
        )}

        {/* 4 Summary KPIs */}
        <div className="grid grid-cols-4 gap-3.5 max-xl:grid-cols-2 max-sm:grid-cols-1">
          <div className="rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#1762b5]">
              Nilai Perolehan PPG
            </div>
            <div className="font-mono-num mt-1 text-[26px] font-extrabold leading-tight text-[#0B2E59]">
              {summary.earnedScore.toFixed(2)}{' '}
              <span className="text-[14px] font-bold text-[#64748b]">
                / {summary.totalWeight.toFixed(0)}
              </span>
            </div>
            <div className="mt-1 text-[12px] font-bold text-[#1762b5]">
              Predikat: {summary.predicate}
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 ${
              meetsMinRisks
                ? 'border-[#b7e2cb] bg-[#f4fbf7]'
                : 'border-[#f5c2c7] bg-[#fef2f2]'
            }`}
          >
            <div
              className={`text-[11px] font-bold uppercase tracking-wide ${
                meetsMinRisks ? 'text-[#137a45]' : 'text-[#b4232c]'
              }`}
            >
              Validasi Jumlah Risiko
            </div>
            <div
              className={`font-mono-num mt-1 text-[22px] font-extrabold leading-tight ${
                meetsMinRisks ? 'text-[#135c35]' : 'text-[#991b1b]'
              }`}
            >
              {satkerAssessments.length} Risiko{' '}
              <span className="text-[12.5px] font-bold">
                ({meetsMinRisks ? '≥ 10 Risiko' : '< 10 Risiko'})
              </span>
            </div>
            <div className="mt-1 text-[11.5px] text-[#475569]">
              Acc: <b>{riskAccCount}</b> · Ditolak: <b>{riskRejectedCount}</b> ·
              Belum: <b>{riskPendingCount}</b>
            </div>
          </div>

          <div className="rounded-xl border border-[#b7e2cb] bg-[#f4fbf7] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#137a45]">
              Indikator 1.1–7.2 Disetujui
            </div>
            <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#135c35]">
              {summary.accCount}{' '}
              <span className="text-[13px] font-semibold text-[#64748b]">
                / {PPG_SCORE_CRITERIA.length} butir
              </span>
            </div>
            <div className="mt-1 text-[11.5px] text-[#198754]">
              Auto-sync dari Acc baris risiko
            </div>
          </div>

          <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#475569]">
              Status Butir Belum / Ditolak
            </div>
            <div className="font-mono-num mt-1 text-[22px] font-extrabold leading-tight text-[#0f294a]">
              {summary.pendingCount} Belum ·{' '}
              <span className="text-[#dc3545]">
                {summary.rejectedCount} Ditolak
              </span>
            </div>
            <div className="mt-1 text-[11.5px] text-[#64748b]">
              Butir ditolak bernilai 0.00%
            </div>
          </div>
        </div>
      </section>

      {/* FILTER BAR & AKSI CEPAT EVALUATOR */}
      <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#475569]">
            <Filter className="h-3.5 w-3.5 text-[#1762b5]" />
            <span>Filter Status Verifikasi:</span>
          </span>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#dce5f0] bg-[#f8fafc] p-1">
            {(['Semua', 'Belum Dinilai', 'Acc', 'Ditolak'] as const).map(
              (f) => {
                const active = statusFilter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? f === 'Ditolak'
                          ? 'bg-[#dc3545] text-white'
                          : f === 'Acc'
                            ? 'bg-[#198754] text-white'
                            : 'bg-[#0B2E59] text-white'
                        : 'text-[#475569] hover:bg-white hover:text-[#0f294a]'
                    }`}
                  >
                    {f}{' '}
                    <span className="font-mono-num opacity-80">
                      ({filterCounts[f]})
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>

        {!isReadOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBatchAccCompleteEvidence}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#157347] bg-[#198754] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#157347] whitespace-nowrap"
            >
              <CheckCheck className="h-4 w-4" />
              <span>Acc Semua yang Berbukti Lengkap</span>
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#475569] hover:bg-[#f8fafc] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Penilaian</span>
            </button>
          </div>
        )}
      </section>

      {/* BAGIAN 1: VERIFIKASI RISIKO PILIHAN SATKER */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#1762b5]" />
            <div>
              <h3 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Verifikasi Risiko Pilihan Satker ({satkerAssessments.length}{' '}
                Risiko)
              </h3>
              <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                Klik <b>Acc</b> pada baris risiko untuk menyetujui otomatis
                indikator Kontrol Mandatory terkait di tabel Laporan Hasil PPG,
                atau <b>Ditolak</b> untuk menurunkan nilai ke 0.00% dan mencatat
                arahan perbaikan.
              </p>
            </div>
          </div>
        </div>

        {satkerAssessments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-5 py-8 text-center text-[13px] text-[#64748b]">
            Satker <b>{targetSatker.namaSatker}</b> belum menyimpan penilaian
            risiko gratifikasi.
          </div>
        ) : filteredSatkerAssessments.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-5 py-6 text-center text-[13px] text-[#64748b]">
            Tidak ada baris risiko yang berstatus <b>{statusFilter}</b>.
          </div>
        ) : (
          <div className="overflow-auto rounded-xl border border-[#dce5f0]">
            <table className="w-full min-w-[960px] border-collapse">
              <thead>
                <tr className="bg-[#f1f5f9] text-left text-[11px] font-bold uppercase tracking-wide text-[#475569]">
                  <th className="w-[65px] border-b border-[#e2e8f0] px-3 py-3">
                    Slot
                  </th>
                  <th className="w-[75px] border-b border-[#e2e8f0] px-3 py-3">
                    Kode
                  </th>
                  <th className="border-b border-[#e2e8f0] px-3 py-3">
                    Risiko, Kontrol Mandatory Otomatis &amp; Bukti Satker
                  </th>
                  <th className="w-[140px] border-b border-[#e2e8f0] px-3 py-3">
                    Inherent / Residual
                  </th>
                  <th className="w-[190px] border-b border-[#e2e8f0] px-3 py-3">
                    Status Verifikasi
                  </th>
                  <th className="w-[240px] border-b border-[#e2e8f0] px-3 py-3">
                    Catatan Verifikator
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredSatkerAssessments.map((rec, idx) => {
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
                  const vStatus = rec.verificationStatus ?? 'Belum Dinilai';
                  const isRejected = vStatus === 'Ditolak';
                  const slotNum = rec.slotNumber ?? idx + 1;

                  return (
                    <tr
                      key={rec.id}
                      className={`align-top transition-colors last:[&>td]:border-b-0 ${
                        isRejected
                          ? 'bg-[#fffafa]'
                          : 'bg-white hover:bg-[#f8fbff]'
                      }`}
                    >
                      <td className="border-b border-[#edf2f7] px-3 py-3 font-mono-num text-[12px] font-bold text-[#475569]">
                        #{slotNum}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3 py-3">
                        <span className="font-mono-num rounded-md bg-[#0B2E59] px-2 py-0.5 text-[11px] font-bold text-white">
                          {rec.kodeRisiko}
                        </span>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3 py-3 text-[12px]">
                        <div className="font-bold text-[#0f294a]">
                          {rec.pernyataanRisiko}
                        </div>
                        <div className="mt-1.5 space-y-1">
                          {rec.controls.map((c, i) => {
                            const safeHref = normalizeExternalUrl(c.buktiKlaim);
                            return (
                              <div
                                key={i}
                                className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-[11.5px] text-[#334155]"
                              >
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono-num font-bold text-[#137a45]">
                                    {c.controlCode ?? 'Mand.'}
                                  </span>
                                  <span>{c.controlName}</span>
                                  <span>—</span>
                                  <span className="font-semibold text-[#0f294a]">
                                    {c.klaimEfektivitas}
                                  </span>
                                  {c.buktiKlaim &&
                                    (safeHref ? (
                                      <a
                                        href={safeHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 font-semibold text-[#1762b5] underline"
                                      >
                                        <span>Buka Bukti</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    ) : (
                                      <span className="text-[#475569]">
                                        ({c.buktiKlaim})
                                      </span>
                                    ))}
                                </div>
                                {c.catatanKlaim && (
                                  <div className="mt-0.5 text-[11px] text-[#64748b]">
                                    Realisasi Satker: {c.catatanKlaim}
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {(rec.nonMandatoryControls ?? []).some(
                            (nm) => nm.checked
                          ) && (
                            <div className="mt-1 space-y-1">
                              {(rec.nonMandatoryControls ?? [])
                                .filter((nm) => nm.checked)
                                .map((nm, nmIdx) => {
                                  const nmUrl = normalizeExternalUrl(
                                    nm.tautanBukti
                                  );
                                  return (
                                    <div
                                      key={nmIdx}
                                      className="flex flex-wrap items-center gap-1.5 rounded-md border border-[#cfe0f5] bg-[#f4f8fe] px-2.5 py-1 text-[11px] text-[#1e293b]"
                                    >
                                      <span className="font-bold text-[#1762b5]">
                                        Non-Mand:
                                      </span>
                                      <span className="font-medium">{nm.nama}</span>
                                      {nm.klaimEfektivitas &&
                                        nm.klaimEfektivitas !== 'Belum Dinilai' && (
                                          <span className="font-semibold text-[#0f294a]">
                                            ({nm.klaimEfektivitas}
                                            {nm.periode ? ` · ${nm.periode}` : ''})
                                          </span>
                                        )}
                                      {nm.tautanBukti &&
                                        (nmUrl ? (
                                          <a
                                            href={nmUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-0.5 font-semibold text-[#1762b5] underline"
                                          >
                                            <span>Buka Bukti</span>
                                            <ExternalLink className="h-3 w-3" />
                                          </a>
                                        ) : (
                                          <span className="text-[#475569]">
                                            ({nm.tautanBukti})
                                          </span>
                                        ))}
                                      {nm.catatan && (
                                        <span className="text-[#64748b]">
                                          — {nm.catatan}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3 py-3 text-[11.5px] space-y-1.5">
                        <div>
                          <span className="text-[#64748b]">Inh: </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-bold ${getCategoryBadgeClass(
                              inhCat
                            )}`}
                          >
                            {getCategoryDisplayLabel(inhCat)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#64748b]">Res: </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-bold ${getCategoryBadgeClass(
                              resCat
                            )}`}
                          >
                            {getCategoryDisplayLabel(resCat)}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3 py-3 text-[12px]">
                        {isReadOnly ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold ${
                              vStatus === 'Acc'
                                ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                                : vStatus === 'Ditolak'
                                  ? 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]'
                                  : 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569]'
                            }`}
                          >
                            {vStatus}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleVerifyRiskWithAutoSync(rec, 'Acc')
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                                vStatus === 'Acc'
                                  ? 'border-[#198754] bg-[#198754] text-white'
                                  : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#edf8f2]'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Acc</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleVerifyRiskWithAutoSync(rec, 'Ditolak')
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                                vStatus === 'Ditolak'
                                  ? 'border-[#dc3545] bg-[#dc3545] text-white'
                                  : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#fde8e8]'
                              }`}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Ditolak</span>
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3 py-3 text-[12px]">
                        {isReadOnly ? (
                          <span
                            className={
                              isRejected
                                ? 'font-semibold text-[#b4232c]'
                                : 'text-[#475569]'
                            }
                          >
                            {rec.verificationNote || '—'}
                          </span>
                        ) : (
                          <input
                            type="text"
                            value={rec.verificationNote ?? ''}
                            onChange={(e) =>
                              onUpdateRiskVerification(
                                targetSatker.uniqueId,
                                rec.kodeRisiko,
                                vStatus,
                                e.target.value
                              )
                            }
                            placeholder={
                              isRejected
                                ? 'Wajib isi alasan penolakan / arahan perbaikan...'
                                : 'Catatan verifikasi...'
                            }
                            className={`h-[34px] w-full rounded-lg border px-2.5 text-[12px] focus:outline-none ${
                              isRejected
                                ? 'border-[#dc3545] bg-[#fff5f5] text-[#9b1c24] ring-1 ring-[#dc3545]/25 placeholder:text-[#b4232c]/80'
                                : 'border-[#cbd5e1] bg-white text-[#1e293b]'
                            }`}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* BAGIAN 2: KEPUTUSAN VERIFIKASI KONTROL MANDATORY / LAPORAN HASIL PPG */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div className="flex items-start gap-2.5">
            <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#198754]" />
            <div>
              <h3 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Keputusan Verifikasi Kontrol Mandatory &amp; Laporan Hasil PPG
                (1.1 s.d. 7.2 — Total 100%)
              </h3>
              <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                {isReadOnly
                  ? 'Rincian hasil penilaian Evaluator untuk setiap komponen Program 1 sampai 7.'
                  : 'Bukti dukung Satker tersinkronisasi langsung dari formulir risiko. Status otomatis mengikuti Acc/Ditolak baris risiko dan tetap dapat disesuaikan per sub-indikator.'}
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-auto rounded-xl border border-[#dce5f0]">
          <table className="w-full min-w-[980px] border-collapse">
            <thead>
              <tr className="bg-[#0B2E59] text-left text-[11.5px] font-bold uppercase tracking-wide text-white">
                <th className="w-[95px] border-b border-[#0c396e] px-3.5 py-3">
                  Kode
                </th>
                <th className="border-b border-[#0c396e] px-3.5 py-3">
                  Program / Kegiatan / Subkegiatan PPG
                </th>
                <th className="w-[95px] border-b border-[#0c396e] px-3.5 py-3 text-right">
                  Bobot (%)
                </th>
                <th className="w-[125px] border-b border-[#0c396e] px-3.5 py-3 text-right">
                  Perolehan (%)
                </th>
                <th className="w-[190px] border-b border-[#0c396e] px-3.5 py-3">
                  Keputusan Verifikasi
                </th>
                <th className="w-[310px] border-b border-[#0c396e] px-3.5 py-3">
                  Bukti Dukung &amp; Catatan
                </th>
              </tr>
            </thead>
            <tbody>
              {PPG_SCORE_PROGRAMS.map((prog) => {
                const allProgItems = PPG_SCORE_CRITERIA.filter(
                  (c) => c.programCode === prog.code
                );
                const visibleProgItems =
                  statusFilter === 'Semua'
                    ? allProgItems
                    : allProgItems.filter(
                        (c) =>
                          (entries[c.code]?.status ?? 'Belum Dinilai') ===
                          statusFilter
                      );

                if (visibleProgItems.length === 0) return null;

                const progEarned = allProgItems.reduce(
                  (sum, c) =>
                    sum + (entries[c.code]?.status === 'Acc' ? c.weight : 0),
                  0
                );

                return (
                  <Fragment key={prog.code}>
                    <tr className="bg-[#e8f2fc] text-[12.5px] font-bold text-[#0f294a]">
                      <td className="border-b border-[#cfe0f5] px-3.5 py-2.5 font-mono-num">
                        Program {prog.code}
                      </td>
                      <td className="border-b border-[#cfe0f5] px-3.5 py-2.5">
                        {prog.name}
                      </td>
                      <td className="border-b border-[#cfe0f5] px-3.5 py-2.5 text-right font-mono-num">
                        {prog.totalWeight.toFixed(2)}%
                      </td>
                      <td className="border-b border-[#cfe0f5] px-3.5 py-2.5 text-right font-mono-num text-[#137a45]">
                        {progEarned.toFixed(2)}%
                      </td>
                      <td
                        colSpan={2}
                        className="border-b border-[#cfe0f5] px-3.5 py-2.5 text-[11.5px] font-semibold text-[#475569]"
                      >
                        Capaian Program {prog.code}:{' '}
                        {((progEarned / prog.totalWeight) * 100).toFixed(0)}%
                      </td>
                    </tr>

                    {visibleProgItems.map((crit) => {
                      const entry = entries[crit.code];
                      const status = entry?.status ?? 'Belum Dinilai';
                      const isRejected = status === 'Ditolak';
                      const earned = status === 'Acc' ? crit.weight : 0;
                      const syncedItems = syncedEvidenceMap[crit.code] ?? [];

                      return (
                        <tr
                          key={crit.code}
                          className={`align-top transition-colors ${
                            isRejected
                              ? 'bg-[#fffafa]'
                              : 'bg-white hover:bg-[#f8fbff]'
                          }`}
                        >
                          <td className="border-b border-[#edf2f7] px-3.5 py-3 font-mono-num text-[12px] font-bold text-[#1762b5]">
                            {crit.code}
                          </td>
                          <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12.5px]">
                            <div className="font-semibold text-[#0f294a]">
                              {crit.name}
                            </div>
                            {crit.linkedSlotHint && (
                              <div className="mt-0.5 text-[11px] font-semibold text-[#137a45]">
                                Pemetaan: {crit.linkedSlotHint}
                              </div>
                            )}
                          </td>
                          <td className="border-b border-[#edf2f7] px-3.5 py-3 text-right font-mono-num text-[12.5px] font-semibold text-[#475569]">
                            {crit.weight.toFixed(2)}%
                          </td>
                          <td
                            className={`border-b border-[#edf2f7] px-3.5 py-3 text-right font-mono-num text-[13px] font-extrabold ${
                              status === 'Acc'
                                ? 'text-[#137a45]'
                                : isRejected
                                  ? 'text-[#dc3545]'
                                  : 'text-[#64748b]'
                            }`}
                          >
                            {earned.toFixed(2)}%
                          </td>
                          <td className="border-b border-[#edf2f7] px-3.5 py-3">
                            {isReadOnly ? (
                              <span
                                className={`inline-block rounded-md border px-2.5 py-1 text-[11.5px] font-bold ${
                                  status === 'Acc'
                                    ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                                    : isRejected
                                      ? 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]'
                                      : 'border-[#cbd5e1] bg-[#f8fafc] text-[#475569]'
                                }`}
                              >
                                {status}
                              </span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetCriterionStatus(
                                      crit.code,
                                      status === 'Acc' ? 'Belum Dinilai' : 'Acc'
                                    )
                                  }
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                                    status === 'Acc'
                                      ? 'border-[#198754] bg-[#198754] text-white'
                                      : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#edf8f2]'
                                  }`}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Acc</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetCriterionStatus(
                                      crit.code,
                                      status === 'Ditolak'
                                        ? 'Belum Dinilai'
                                        : 'Ditolak'
                                    )
                                  }
                                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                                    isRejected
                                      ? 'border-[#dc3545] bg-[#dc3545] text-white'
                                      : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#fde8e8]'
                                  }`}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Ditolak</span>
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[11.5px]">
                            <div className="space-y-2">
                              {/* Tampilan langsung bukti dukung tersinkronisasi dari Satker */}
                              {syncedItems.length > 0 ? (
                                <div className="space-y-1.5">
                                  {syncedItems.map((item, sIdx) => {
                                    const safeHref = normalizeExternalUrl(
                                      item.buktiKlaim
                                    );
                                    return (
                                      <div
                                        key={`${item.kodeRisiko}-${item.controlCode}-${sIdx}`}
                                        className="rounded-lg border border-[#dce5f0] bg-[#f8fbff] p-2"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-1">
                                          <span className="inline-block rounded bg-[#e8f2fc] px-1.5 py-0.5 text-[10.5px] font-bold text-[#0c4a8c]">
                                            Sumber: {item.kodeRisiko} • Slot #
                                            {item.slotNumber}
                                          </span>
                                          <span className="text-[10.5px] font-semibold text-[#137a45]">
                                            {item.controlCode} ·{' '}
                                            {item.klaimEfektivitas}
                                          </span>
                                        </div>

                                        {item.buktiKlaim ? (
                                          safeHref ? (
                                            <a
                                              href={safeHref}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="mt-1 inline-flex items-center gap-1 font-semibold text-[#1762b5] underline break-all"
                                            >
                                              <ExternalLink className="h-3 w-3 shrink-0" />
                                              <span>{item.buktiKlaim}</span>
                                            </a>
                                          ) : (
                                            <div className="mt-1 font-medium text-[#1e293b]">
                                              Bukti: {item.buktiKlaim}
                                            </div>
                                          )
                                        ) : (
                                          <div className="mt-1 italic text-[#94a3b8]">
                                            Tautan bukti belum diisi satker
                                          </div>
                                        )}

                                        {item.catatanKlaim && (
                                          <div className="mt-0.5 text-[11px] text-[#475569]">
                                            Realisasi: {item.catatanKlaim}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : crit.code === '4.1' ? (
                                <div className="rounded-lg border border-[#dce5f0] bg-[#f8fbff] p-2">
                                  <span className="inline-block rounded bg-[#e8f2fc] px-1.5 py-0.5 text-[10.5px] font-bold text-[#0c4a8c]">
                                    Sumber: Form Bagian A, B, D
                                  </span>
                                  <div className="mt-1 text-[#1e293b]">
                                    {satkerAssessments.length > 0 ? (
                                      <>
                                        <b>{satkerAssessments.length} risiko</b>{' '}
                                        telah dinilai Matriks 5×5 (
                                        {satkerAssessments
                                          .map((r) => r.kodeRisiko)
                                          .join(', ')}
                                        )
                                      </>
                                    ) : (
                                      <span className="italic text-[#64748b]">
                                        Satker belum mengisi risiko Bagian A–D.
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : crit.code === '4.2' ? (
                                <div className="rounded-lg border border-[#dce5f0] bg-[#f8fbff] p-2">
                                  <span className="inline-block rounded bg-[#e8f2fc] px-1.5 py-0.5 text-[10.5px] font-bold text-[#0c4a8c]">
                                    Sumber: Form Bagian C (Kontrol Berjalan)
                                  </span>
                                  <div className="mt-1 text-[#1e293b]">
                                    {satkerAssessments.length > 0 ? (
                                      <>
                                        <b>
                                          {
                                            satkerAssessments.filter(
                                              isRiskAssessmentComplete
                                            ).length
                                          }
                                          /{satkerAssessments.length}
                                        </b>{' '}
                                        risiko memiliki bukti kontrol lengkap.
                                      </>
                                    ) : (
                                      <span className="italic text-[#64748b]">
                                        Belum ada bukti kontrol tersimpan.
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-[11px] text-[#475569]">
                                  {entry?.evidence?.trim() ? (
                                    (() => {
                                      const url = normalizeExternalUrl(
                                        entry.evidence
                                      );
                                      return url ? (
                                        <a
                                          href={url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 font-semibold text-[#1762b5] underline break-all"
                                        >
                                          <ExternalLink className="h-3 w-3 shrink-0" />
                                          <span>{entry.evidence}</span>
                                        </a>
                                      ) : (
                                        <span>{entry.evidence}</span>
                                      );
                                    })()
                                  ) : crit.linkedSlotHint ? (
                                    <span className="italic text-[#64748b]">
                                      Menunggu pilihan risiko Satker (
                                      {crit.linkedSlotHint})
                                    </span>
                                  ) : (
                                    <span className="italic text-[#64748b]">
                                      Bukti Program {crit.programCode} merujuk
                                      dokumen pelaporan GOL KPK / UPG
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Catatan Verifikator (highlight merah jika Ditolak) */}
                              {isReadOnly ? (
                                entry?.note && (
                                  <div
                                    className={`text-[11.5px] ${
                                      isRejected
                                        ? 'font-semibold text-[#b4232c]'
                                        : 'text-[#64748b]'
                                    }`}
                                  >
                                    Catatan Verifikator: {entry.note}
                                  </div>
                                )
                              ) : (
                                <input
                                  type="text"
                                  value={entry?.note ?? ''}
                                  onChange={(e) =>
                                    handleUpdateCriterionMeta(crit.code, {
                                      note: e.target.value,
                                    })
                                  }
                                  placeholder={
                                    isRejected
                                      ? 'Wajib isi alasan penolakan / arahan perbaikan...'
                                      : 'Catatan verifikator...'
                                  }
                                  className={`h-[32px] w-full rounded border px-2.5 text-[11.5px] focus:outline-none ${
                                    isRejected
                                      ? 'border-[#dc3545] bg-[#fff5f5] text-[#9b1c24] ring-1 ring-[#dc3545]/25 placeholder:text-[#b4232c]/80'
                                      : 'border-[#cbd5e1] bg-[#f8fafc] text-[#1e293b]'
                                  }`}
                                />
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </Fragment>
                );
              })}

              {/* TOTAL ROW */}
              <tr className="bg-[#f1f5f9] text-[13.5px] font-extrabold text-[#0f294a]">
                <td colSpan={2} className="px-3.5 py-3.5 text-right">
                  TOTAL NILAI PEROLEHAN PROGRAM PENGENDALIAN GRATIFIKASI (PPG)
                </td>
                <td className="px-3.5 py-3.5 text-right font-mono-num">
                  {summary.totalWeight.toFixed(2)}%
                </td>
                <td className="px-3.5 py-3.5 text-right font-mono-num text-[15px] text-[#137a45]">
                  {summary.earnedScore.toFixed(2)}%
                </td>
                <td colSpan={2} className="px-3.5 py-3.5 text-[#1762b5]">
                  Predikat: {summary.predicate}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* BAGIAN 3: PANEL RINGKASAN CATATAN PERBAIKAN UNTUK SATKER + KIRIM HASIL EVALUASI */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                totalRejectedItems > 0 ? 'text-[#dc3545]' : 'text-[#198754]'
              }`}
            />
            <div>
              <h3 className="m-0 text-[15px] font-bold text-[#0f294a]">
                Ringkasan Catatan Perbaikan untuk Satker ({totalRejectedItems}{' '}
                Item Ditolak)
              </h3>
              <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                Mengumpulkan otomatis seluruh risiko dan sub-indikator PPG yang
                berstatus <b>Ditolak</b> beserta catatan verifikator untuk
                ditindaklanjuti oleh <b>{targetSatker.namaSatker}</b>.
              </p>
            </div>
          </div>

          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSubmitEvaluation}
              className="no-print inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0B2E59] bg-[#0B2E59] px-4 py-2 text-[12.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#134e94] whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Kirim Hasil Evaluasi</span>
            </button>
          )}
        </div>

        {totalRejectedItems === 0 ? (
          <div className="rounded-xl border border-[#b7e2cb] bg-[#f4fbf7] px-4 py-4 text-[12.5px] text-[#135c35]">
            Tidak ada item berstatus <b>Ditolak</b> untuk satker ini. Apabila
            seluruh risiko dan indikator telah berstatus <b>Acc</b>, klik{' '}
            <b>Kirim Hasil Evaluasi</b> untuk menetapkan status{' '}
            <b>&ldquo;Selesai Monitoring&rdquo;</b> di Dashboard PPG.
          </div>
        ) : (
          <div className="space-y-2.5">
            {rejectedRiskItems.map((rec) => (
              <div
                key={`rej-risk-${rec.id}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#f5c2c7] bg-[#fff5f5] p-3.5 text-[12.5px]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded bg-[#dc3545] px-2 py-0.5 text-[11px] font-bold text-white">
                      Risiko {rec.kodeRisiko}
                    </span>
                    <span className="font-bold text-[#0f294a]">
                      {rec.pernyataanRisiko}
                    </span>
                  </div>
                  <div className="text-[#9b1c24]">
                    <b>Catatan Perbaikan:</b>{' '}
                    {rec.verificationNote?.trim() || (
                      <span className="italic">
                        Belum diisi alasan penolakan pada tabel Verifikasi Risiko
                      </span>
                    )}
                  </div>
                </div>
                <span className="rounded border border-[#f5c2c7] bg-white px-2 py-0.5 text-[11px] font-bold text-[#dc3545]">
                  Ditolak
                </span>
              </div>
            ))}

            {rejectedCriteriaItems.map(({ criterion, entry }) => (
              <div
                key={`rej-crit-${criterion.code}`}
                className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#f5c2c7] bg-[#fff5f5] p-3.5 text-[12.5px]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded bg-[#dc3545] px-2 py-0.5 text-[11px] font-bold text-white">
                      Indikator {criterion.code}
                    </span>
                    <span className="font-bold text-[#0f294a]">
                      {criterion.name} ({criterion.weight.toFixed(2)}%)
                    </span>
                  </div>
                  <div className="text-[#9b1c24]">
                    <b>Catatan Perbaikan:</b>{' '}
                    {entry?.note?.trim() || (
                      <span className="italic">
                        Belum diisi alasan penolakan pada tabel Laporan Hasil PPG
                      </span>
                    )}
                  </div>
                </div>
                <span className="rounded border border-[#f5c2c7] bg-white px-2 py-0.5 text-[11px] font-bold text-[#dc3545]">
                  0.00% (Ditolak)
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
