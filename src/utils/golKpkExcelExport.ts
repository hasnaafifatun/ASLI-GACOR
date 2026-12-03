import {
  getMatrixRiskCategory,
  getParentUpg2Satker,
  isRiskAssessmentComplete,
  MIN_REQUIRED_RISKS,
} from '../data/ppgData';
import {
  computePpgScoreSummary,
  createInitialPpgEvalEntries,
  mapControlCodeToCriterionCode,
  PPG_SCORE_CRITERIA,
} from '../data/unifiedRiskLibrary';
import {
  MasterSatker,
  PpgCriteriaEvalEntry,
  PpgMonitoringStatus,
  PpgSatkerEvalRecord,
  RiskAssessmentRecord,
  RiskMatrixConfig,
} from '../types/upg';
import { getCategoryDisplayLabel } from '../components/RiskMatrixConfigModal';

interface SheetJsUtils {
  json_to_sheet: (data: Record<string, unknown>[]) => Record<string, unknown>;
  book_new: () => Record<string, unknown>;
  book_append_sheet: (
    wb: Record<string, unknown>,
    ws: Record<string, unknown>,
    name: string
  ) => void;
}

interface SheetJsGlobal {
  utils: SheetJsUtils;
  writeFile: (wb: Record<string, unknown>, filename: string) => void;
}

declare global {
  interface Window {
    XLSX?: SheetJsGlobal;
  }
}

export interface SyncedCriterionEvidenceItem {
  kodeRisiko: string;
  slotNumber: number;
  controlCode: string;
  controlName: string;
  klaimEfektivitas: string;
  buktiKlaim: string;
  catatanKlaim: string;
  tahun: string;
  periode: string;
}

export function normalizeExternalUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (
    !/\s/.test(trimmed) &&
    (/^(www\.)/i.test(trimmed) ||
      /(drive\.google\.com|docs\.google\.com|bit\.ly|s\.id|mahkamahagung\.go\.id|sharepoint\.com|onedrive\.live\.com)/i.test(
        trimmed
      ))
  ) {
    return `https://${trimmed}`;
  }
  return null;
}

export function collectSyncedEvidenceByCriterion(
  satkerAssessments: RiskAssessmentRecord[]
): Record<string, SyncedCriterionEvidenceItem[]> {
  const result: Record<string, SyncedCriterionEvidenceItem[]> = {};

  satkerAssessments.forEach((rec, idx) => {
    const slotNum = rec.slotNumber ?? idx + 1;
    rec.controls.forEach((ctrl) => {
      const critCode = mapControlCodeToCriterionCode(ctrl.controlCode);
      if (!critCode) return;
      if (!result[critCode]) result[critCode] = [];
      result[critCode].push({
        kodeRisiko: rec.kodeRisiko,
        slotNumber: slotNum,
        controlCode: ctrl.controlCode ?? critCode,
        controlName: ctrl.controlName,
        klaimEfektivitas: ctrl.klaimEfektivitas,
        buktiKlaim: ctrl.buktiKlaim.trim(),
        catatanKlaim: ctrl.catatanKlaim.trim(),
        tahun: ctrl.tahun,
        periode: ctrl.periode,
      });
    });
  });

  return result;
}

export function deriveSatkerMonitoringStatus(
  evalRecord: PpgSatkerEvalRecord | undefined,
  satkerAssessments: RiskAssessmentRecord[]
): PpgMonitoringStatus {
  if (evalRecord?.monitoringStatus) {
    return evalRecord.monitoringStatus;
  }
  const summary = computePpgScoreSummary(evalRecord?.entries);
  const hasRejectedRisk = satkerAssessments.some(
    (r) => r.verificationStatus === 'Ditolak'
  );
  if (hasRejectedRisk || summary.rejectedCount > 0) {
    return 'Perlu Perbaikan';
  }
  const allRisksAcc =
    satkerAssessments.length > 0 &&
    satkerAssessments.every((r) => r.verificationStatus === 'Acc');
  if (summary.accCount === PPG_SCORE_CRITERIA.length && (satkerAssessments.length === 0 || allRisksAcc)) {
    return 'Selesai Monitoring';
  }
  if (
    summary.accCount > 0 ||
    satkerAssessments.some((r) => r.verificationStatus === 'Acc')
  ) {
    return 'Dalam Proses Evaluasi';
  }
  return 'Belum Dievaluasi';
}

function buildTitikRawanRows(
  satkerMap: Map<string, MasterSatker>,
  assessments: RiskAssessmentRecord[],
  riskMatrix: RiskMatrixConfig
): Record<string, unknown>[] {
  if (assessments.length === 0) {
    return [
      {
        Satker: 'Belum ada risiko yang diidentifikasi oleh Satker',
        'Kode Risiko': '—',
        'Peristiwa Risiko': '—',
        'Tingkat Risiko Inherent': '—',
        'Kontrol Mandatory & Non-Mandatory Terverifikasi': '—',
        'Tautan Bukti Dukung': '—',
        'Tingkat Risiko Residual': '—',
        'Status Verifikasi': 'Belum Dinilai',
        'Catatan Evaluator': '—',
      },
    ];
  }

  return assessments.map((rec, idx) => {
    const satkerName =
      satkerMap.get(rec.satkerUniqueId)?.namaSatker ?? rec.namaSatker;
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

    const mandatoryParts = rec.controls.map(
      (c) =>
        `[Mandatory ${c.controlCode ?? 'Slot #' + (rec.slotNumber ?? idx + 1)}] ${c.controlName} (${c.klaimEfektivitas})`
    );
    const nonMandatoryParts = (rec.nonMandatoryControls ?? [])
      .filter((nm) => nm.checked)
      .map((nm) => `[Non-Mandatory] ${nm.nama}`);

    const evidenceLinks: string[] = [];
    rec.controls.forEach((c) => {
      if (c.buktiKlaim?.trim()) {
        evidenceLinks.push(
          `${c.controlCode ?? 'Mand.'}: ${c.buktiKlaim.trim()}`
        );
      }
    });
    (rec.nonMandatoryControls ?? [])
      .filter((nm) => nm.checked && nm.tautanBukti?.trim())
      .forEach((nm) => {
        evidenceLinks.push(`Non-Mand.: ${nm.tautanBukti.trim()}`);
      });

    return {
      Satker: satkerName,
      'Kode Risiko': rec.kodeRisiko,
      'Peristiwa Risiko': rec.pernyataanRisiko,
      'Tingkat Risiko Inherent': inhCat
        ? `${getCategoryDisplayLabel(inhCat)} (P:${rec.inherentProb}×D:${rec.inherentImpact})`
        : 'Belum Dinilai',
      'Kontrol Mandatory & Non-Mandatory Terverifikasi':
        [...mandatoryParts, ...nonMandatoryParts].join(' | ') || '—',
      'Tautan Bukti Dukung': evidenceLinks.join(' | ') || '—',
      'Tingkat Risiko Residual': resCat
        ? `${getCategoryDisplayLabel(resCat)} (P:${rec.residualProb}×D:${rec.residualImpact})`
        : 'Belum Dinilai',
      'Status Verifikasi': rec.verificationStatus ?? 'Belum Dinilai',
      'Catatan Evaluator': rec.verificationNote?.trim() || '—',
    };
  });
}

function buildCapaianMandatoryRowsForSatker(
  satker: MasterSatker,
  satkerAssessments: RiskAssessmentRecord[],
  entries: Record<string, PpgCriteriaEvalEntry>,
  prefixSatkerInRealisasi: boolean
): Record<string, unknown>[] {
  const syncedMap = collectSyncedEvidenceByCriterion(satkerAssessments);

  return PPG_SCORE_CRITERIA.map((crit) => {
    const entry = entries[crit.code];
    const status = entry?.status ?? 'Belum Dinilai';
    const earned = status === 'Acc' ? crit.weight : 0;

    let realisasi = '';
    let tautan = '';

    const syncedItems = syncedMap[crit.code] ?? [];
    if (syncedItems.length > 0) {
      realisasi = syncedItems
        .map(
          (item) =>
            `[Sumber: ${item.kodeRisiko} • Slot #${item.slotNumber}] ${item.controlCode} (${item.klaimEfektivitas})${
              item.catatanKlaim ? ` — ${item.catatanKlaim}` : ''
            }`
        )
        .join(' | ');
      tautan = syncedItems
        .map((item) => item.buktiKlaim)
        .filter(Boolean)
        .join(' | ');
    } else if (crit.code === '4.1') {
      realisasi =
        satkerAssessments.length > 0
          ? `${satkerAssessments.length} risiko dinilai (Inherent & Residual 5×5): ${satkerAssessments
              .map((r) => r.kodeRisiko)
              .join(', ')}`
          : 'Belum ada penilaian risiko';
      tautan = entry?.evidence?.trim() || 'Form Bagian A, B, D';
    } else if (crit.code === '4.2') {
      const completeCount = satkerAssessments.filter(
        isRiskAssessmentComplete
      ).length;
      const nmLinks = satkerAssessments.flatMap((r) =>
        (r.nonMandatoryControls ?? [])
          .filter((nm) => nm.checked && nm.tautanBukti?.trim())
          .map((nm) => `${r.kodeRisiko}: ${nm.tautanBukti.trim()}`)
      );
      realisasi =
        satkerAssessments.length > 0
          ? `${completeCount}/${satkerAssessments.length} risiko memiliki bukti kontrol lengkap`
          : 'Belum ada bukti kontrol';
      tautan = nmLinks.join(' | ') || entry?.evidence?.trim() || '—';
    } else {
      realisasi = entry?.note?.trim() || 'Pelaksanaan reguler Program 5–7';
      tautan = entry?.evidence?.trim() || '—';
    }

    if (prefixSatkerInRealisasi) {
      realisasi = `[${satker.namaSatker}] ${realisasi}`;
    }

    return {
      'Kode Subkegiatan 1.1–7.2': crit.code,
      'Uraian Program/Subkegiatan': `${crit.programName} — ${crit.name}`,
      'Bobot %': Number(crit.weight.toFixed(2)),
      'Realisasi Satker': realisasi || '—',
      'Tautan Bukti': tautan || '—',
      'Status Verifikasi': status,
      'Nilai Perolehan %': Number(earned.toFixed(2)),
    };
  });
}

function writeThreeSheetWorkbook(
  rekapRows: Record<string, unknown>[],
  titikRawanRows: Record<string, unknown>[],
  capaianRows: Record<string, unknown>[],
  filename: string
): boolean {
  const XLSX = window.XLSX;
  if (!XLSX?.utils || typeof XLSX.writeFile !== 'function') {
    return false;
  }

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.json_to_sheet(rekapRows);
  const ws2 = XLSX.utils.json_to_sheet(titikRawanRows);
  const ws3 = XLSX.utils.json_to_sheet(capaianRows);

  (ws1 as Record<string, unknown>)['!cols'] = [
    { wch: 6 },
    { wch: 16 },
    { wch: 36 },
    { wch: 28 },
    { wch: 20 },
    { wch: 20 },
    { wch: 15 },
    { wch: 24 },
  ];
  (ws2 as Record<string, unknown>)['!cols'] = [
    { wch: 32 },
    { wch: 12 },
    { wch: 44 },
    { wch: 22 },
    { wch: 52 },
    { wch: 40 },
    { wch: 22 },
    { wch: 18 },
    { wch: 32 },
  ];
  (ws3 as Record<string, unknown>)['!cols'] = [
    { wch: 18 },
    { wch: 48 },
    { wch: 12 },
    { wch: 46 },
    { wch: 40 },
    { wch: 18 },
    { wch: 16 },
  ];

  XLSX.utils.book_append_sheet(wb, ws1, 'Rekap_Kepatuhan_PPG');
  XLSX.utils.book_append_sheet(wb, ws2, 'Titik_Rawan_GOL_KPK');
  XLSX.utils.book_append_sheet(wb, ws3, 'Capaian_Mandatory_PPG');

  XLSX.writeFile(wb, filename);
  return true;
}

export function exportGolKpkDashboardExcel(params: {
  year: string;
  satkers: MasterSatker[];
  assessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  ppgEvaluations: Record<string, PpgSatkerEvalRecord>;
}): boolean {
  const { year, satkers, assessments, riskMatrix, ppgEvaluations } = params;
  const satkerMap = new Map(satkers.map((s) => [s.uniqueId, s]));

  const rekapRows = satkers.map((satker, idx) => {
    const satAssessments = assessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const evalRecord = ppgEvaluations[`${year}::${satker.uniqueId}`];
    const summary = computePpgScoreSummary(evalRecord?.entries);
    const monitoringStatus = deriveSatkerMonitoringStatus(
      evalRecord,
      satAssessments
    );
    const parentUpg2 = getParentUpg2Satker(satker);
    const wilayahBanding =
      satker.upgLevel === 'UPG Tingkat 3' && parentUpg2
        ? parentUpg2.namaSatker
        : satker.wilayah ?? 'Tingkat Pusat';

    return {
      No: idx + 1,
      'Tingkat UPG': satker.upgLevel,
      'Nama Satker': satker.namaSatker,
      'Wilayah Banding': wilayahBanding,
      'Jumlah Risiko Terpilih': satAssessments.length,
      'Status Min. 10 Risiko':
        satAssessments.length >= MIN_REQUIRED_RISKS
          ? 'Memenuhi (≥ 10 Risiko)'
          : 'Belum Memenuhi (< 10 Risiko)',
      'Total Skor PPG': `${summary.earnedScore.toFixed(2)}%`,
      'Status Monitoring': monitoringStatus,
    };
  });

  const scopedAssessments = assessments
    .filter((a) => satkerMap.has(a.satkerUniqueId))
    .sort((a, b) => {
      if (a.namaSatker !== b.namaSatker) {
        return a.namaSatker.localeCompare(b.namaSatker);
      }
      return (a.slotNumber ?? 999) - (b.slotNumber ?? 999);
    });

  const titikRawanRows = buildTitikRawanRows(
    satkerMap,
    scopedAssessments,
    riskMatrix
  );

  const activeSatkersWithData = satkers.filter(
    (s) =>
      assessments.some((a) => a.satkerUniqueId === s.uniqueId) ||
      Boolean(ppgEvaluations[`${year}::${s.uniqueId}`])
  );
  const satkersForSheet3 =
    activeSatkersWithData.length > 0
      ? activeSatkersWithData
      : satkers.slice(0, 1);

  const capaianRows = satkersForSheet3.flatMap((satker) => {
    const satAssessments = assessments
      .filter((a) => a.satkerUniqueId === satker.uniqueId)
      .sort((a, b) => (a.slotNumber ?? 999) - (b.slotNumber ?? 999));
    const entries =
      ppgEvaluations[`${year}::${satker.uniqueId}`]?.entries ??
      createInitialPpgEvalEntries();
    return buildCapaianMandatoryRowsForSatker(
      satker,
      satAssessments,
      entries,
      true
    );
  });

  return writeThreeSheetWorkbook(
    rekapRows,
    titikRawanRows,
    capaianRows,
    `Laporan_GOL_KPK_Rekap_PPG_${year}.xlsx`
  );
}

export function exportGolKpkSatkerExcel(params: {
  year: string;
  satker: MasterSatker;
  satkerAssessments: RiskAssessmentRecord[];
  riskMatrix: RiskMatrixConfig;
  evalRecord: PpgSatkerEvalRecord;
}): boolean {
  const { year, satker, satkerAssessments, riskMatrix, evalRecord } = params;
  const summary = computePpgScoreSummary(evalRecord.entries);
  const monitoringStatus = deriveSatkerMonitoringStatus(
    evalRecord,
    satkerAssessments
  );
  const parentUpg2 = getParentUpg2Satker(satker);
  const wilayahBanding =
    satker.upgLevel === 'UPG Tingkat 3' && parentUpg2
      ? parentUpg2.namaSatker
      : satker.wilayah ?? 'Tingkat Pusat';

  const rekapRows = [
    {
      No: 1,
      'Tingkat UPG': satker.upgLevel,
      'Nama Satker': satker.namaSatker,
      'Wilayah Banding': wilayahBanding,
      'Jumlah Risiko Terpilih': satkerAssessments.length,
      'Status Min. 10 Risiko':
        satkerAssessments.length >= MIN_REQUIRED_RISKS
          ? 'Memenuhi (≥ 10 Risiko)'
          : 'Belum Memenuhi (< 10 Risiko)',
      'Total Skor PPG': `${summary.earnedScore.toFixed(2)}%`,
      'Status Monitoring': monitoringStatus,
    },
  ];

  const satkerMap = new Map([[satker.uniqueId, satker]]);
  const titikRawanRows = buildTitikRawanRows(
    satkerMap,
    satkerAssessments,
    riskMatrix
  );
  const capaianRows = buildCapaianMandatoryRowsForSatker(
    satker,
    satkerAssessments,
    evalRecord.entries,
    false
  );

  const safeName = satker.namaSatker.replace(/[^a-zA-Z0-9]+/g, '_');
  return writeThreeSheetWorkbook(
    rekapRows,
    titikRawanRows,
    capaianRows,
    `Kertas_Kerja_GOL_KPK_${year}_${safeName}.xlsx`
  );
}
