import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  Percent,
  PlusCircle,
  ShieldAlert,
  XCircle,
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
import { computePpgScoreSummary } from '../../data/unifiedRiskLibrary';
import {
  MasterSatker,
  PpgSatkerEvalRecord,
  QuarterPeriod,
  RiskActivityMode,
  RiskAssessmentRecord,
  RiskMatrixConfig,
  UpgLevel,
  UserRole,
} from '../../types/upg';
import {
  deriveSatkerMonitoringStatus,
  exportGolKpkDashboardExcel,
  normalizeExternalUrl,
} from '../../utils/golKpkExcelExport';
import { Modal } from '../Modal';
import { PieChartCard } from '../PieChartCard';
import { getCategoryBadgeClass } from '../RiskMatrixConfigModal';

const QUARTER_OPTIONS: QuarterPeriod[] = [
  'Triwulan I',
  'Triwulan II',
  'Triwulan III',
  'Triwulan IV',
];

interface DashboardPPGPageProps {
  year: string;
  userRole: UserRole;
  activeSatkerId?: string;
  activeUpg2Id?: string;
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
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [detailSatker, setDetailSatker] = useState<MasterSatker | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  if (isSatkerRole) {
    const ownSatker =
      MASTER_SATKER_LIST.find((s) => s.uniqueId === activeSatkerId) ??
      MASTER_SATKER_LIST[0];
    const ownAssessments = assessments.filter(
      (a) => a.satkerUniqueId === ownSatker.uniqueId
    );
    const totalRisks = ownAssessments.length;
    const completedRisksCount = ownAssessments.filter(
      isRiskAssessmentComplete
    ).length;
    const incompleteRisksCount = totalRisks - completedRisksCount;
    const isSatkerComplete =
      totalRisks >= MIN_REQUIRED_RISKS && completedRisksCount === totalRisks;
    const satkerStatusLabel = isSatkerComplete ? 'SELESAI' : 'BELUM SELESAI';
    const riskCompletionPct =
      totalRisks > 0
        ? (
            (Math.min(completedRisksCount, MIN_REQUIRED_RISKS) /
              Math.max(totalRisks, MIN_REQUIRED_RISKS)) *
            100
          ).toFixed(0)
        : '0';

    let ownEfektif = 0;
    let ownSebagian = 0;
    let ownTidakEfektif = 0;
    let ownBelumDinilai = 0;

    let resSangatRendah = 0;
    let resRendah = 0;
    let resModerat = 0;
    let resTinggi = 0;
    let resEkstrim = 0;

    ownAssessments.forEach((rec) => {
      rec.controls.forEach((ctrl) => {
        if (ctrl.klaimEfektivitas === 'Efektif') ownEfektif += 1;
        else if (ctrl.klaimEfektivitas === 'Sebagian Efektif') ownSebagian += 1;
        else if (ctrl.klaimEfektivitas === 'Tidak Efektif')
          ownTidakEfektif += 1;
        else ownBelumDinilai += 1;
      });

      const resCat = getMatrixRiskCategory(
        riskMatrix,
        rec.residualProb,
        rec.residualImpact
      );
      if (resCat === 'Sangat Rendah') resSangatRendah += 1;
      else if (resCat === 'Rendah') resRendah += 1;
      else if (resCat === 'Moderat') resModerat += 1;
      else if (resCat === 'Tinggi') resTinggi += 1;
      else if (resCat === 'Ekstrim/Sangat Tinggi') resEkstrim += 1;
    });

    const totalControls =
      ownEfektif + ownSebagian + ownTidakEfektif + ownBelumDinilai;

    return (
      <div className="space-y-5">
        <div className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
            <div>
              <h2 className="m-0 text-[16px] font-bold tracking-[-0.01em] text-[#0f294a]">
                Monitoring Pelaksanaan Penilaian Risiko Gratifikasi
              </h2>
              <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
                Satuan Kerja:{' '}
                <b className="text-[#1762b5]">{ownSatker.upgLevel}</b> —{' '}
                <b className="text-[#1e293b]">{ownSatker.namaSatker}</b>
                {(() => {
                  const parent = getParentUpg2Satker(ownSatker);
                  return parent ? (
                    <>
                      {' '}
                      · Di bawah{' '}
                      <b className="text-[#0f294a]">{parent.namaSatker}</b>
                    </>
                  ) : null;
                })()}{' '}
                (hanya menampilkan data penilaian satker Anda sendiri).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenRiskFormForSatker(ownSatker.uniqueId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 py-2 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] whitespace-nowrap"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Isi / Edit Penilaian Risiko</span>
            </button>
          </div>

          {/* Ringkasan KPI Satker */}
          <div className="mb-5 grid grid-cols-4 gap-3.5 max-xl:grid-cols-2 max-sm:grid-cols-1">
            <div
              className={`rounded-xl border p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)] ${
                isSatkerComplete
                  ? 'border-[#b7e2cb] bg-[#f4fbf7]'
                  : 'border-[#f0d79d] bg-[#fffcf2]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div
                    className={`text-[11px] font-bold uppercase tracking-wide ${
                      isSatkerComplete ? 'text-[#137a45]' : 'text-[#9a6500]'
                    }`}
                  >
                    Status Penilaian Satker
                  </div>
                  <div
                    className={`mt-1 text-[20px] font-extrabold tracking-tight ${
                      isSatkerComplete ? 'text-[#135c35]' : 'text-[#785716]'
                    }`}
                  >
                    {satkerStatusLabel}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                    {completedRisksCount} dari {totalRisks} risiko selesai
                    (min. {MIN_REQUIRED_RISKS})
                  </div>
                </div>
                <div
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                    isSatkerComplete
                      ? 'bg-[#e3f5eb] text-[#198754]'
                      : 'bg-[#fff2d8] text-[#d99116]'
                  }`}
                >
                  {isSatkerComplete ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Clock className="h-5 w-5" />
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                    Risiko Teridentifikasi
                  </div>
                  <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#0f294a]">
                    {totalRisks}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                    dari {riskLibraryLength} risiko pustaka
                  </div>
                </div>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2fc] text-[#1762b5]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#b7e2cb] bg-[#f4fbf7] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#137a45]">
                    Kontrol Efektif
                  </div>
                  <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#135c35]">
                    {ownEfektif}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#198754]">
                    dari {totalControls} kontrol wajib
                  </div>
                </div>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e3f5eb] text-[#198754]">
                  <FileCheck2 className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                    Persentase Selesai
                  </div>
                  <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#1762b5]">
                    {riskCompletionPct}%
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                    Progres penilaian risiko
                  </div>
                </div>
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2fc] text-[#1762b5]">
                  <Percent className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Diagram Lingkaran (Pie Charts) khusus Satker ini */}
          <div className="mb-5 grid grid-cols-3 gap-4 max-xl:grid-cols-2 max-md:grid-cols-1">
            <PieChartCard
              title="Status Penyelesaian Risiko"
              subtitle={`Progres penilaian risiko pada ${ownSatker.namaSatker}`}
              centerValue={`${riskCompletionPct}%`}
              centerLabel="Selesai"
              emptyText="Belum ada risiko gratifikasi yang dinilai."
              slices={[
                {
                  label: 'Selesai Dinilai',
                  value: completedRisksCount,
                  color: '#198754',
                },
                {
                  label: 'Belum Selesai',
                  value: incompleteRisksCount,
                  color: '#d99116',
                },
              ]}
            />

            <PieChartCard
              title="Klaim Efektivitas Kontrol"
              subtitle="Proporsi efektivitas kontrol berjalan (Mandatory Control)"
              centerValue={String(totalControls)}
              centerLabel="Total Kontrol"
              emptyText="Belum ada klaim kontrol tersimpan."
              slices={[
                { label: 'Efektif', value: ownEfektif, color: '#198754' },
                {
                  label: 'Sebagian Efektif',
                  value: ownSebagian,
                  color: '#d99116',
                },
                {
                  label: 'Tidak Efektif',
                  value: ownTidakEfektif,
                  color: '#dc3545',
                },
                {
                  label: 'Belum Dinilai',
                  value: ownBelumDinilai,
                  color: '#94a3b8',
                },
              ]}
            />

            <PieChartCard
              title="Distribusi Risiko Residual"
              subtitle="Kategori tingkat risiko setelah pengendalian"
              centerValue={String(totalRisks)}
              centerLabel="Risiko Dinilai"
              emptyText="Belum ada hasil penilaian risiko residual."
              slices={[
                {
                  label: 'Sangat Rendah',
                  value: resSangatRendah,
                  color: '#159947',
                },
                { label: 'Rendah', value: resRendah, color: '#2a76bd' },
                { label: 'Moderat', value: resModerat, color: '#eab308' },
                { label: 'Tinggi', value: resTinggi, color: '#ea9855' },
                {
                  label: 'Ekstrim/Sangat Tinggi',
                  value: resEkstrim,
                  color: '#d63342',
                },
              ]}
            />
          </div>

          {/* Tabel Daftar Penilaian Risiko Satker Sendiri */}
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="m-0 text-[14.5px] font-bold text-[#0f294a]">
              Daftar Penilaian Risiko Gratifikasi — {ownSatker.namaSatker}
            </h3>
            {ownAssessments.length > 0 && (
              <button
                type="button"
                onClick={() => setDetailSatker(ownSatker)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#08a9c4] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0796b0] transition-colors hover:bg-[#f0fbfd]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Ringkasan Lengkap</span>
              </button>
            )}
          </div>

          <div className="overflow-auto rounded-xl border border-[#dce5f0]">
            <table className="w-full min-w-[820px] border-collapse">
              <thead>
                <tr>
                  {[
                    'No.',
                    'Kode Risiko',
                    'Pernyataan Risiko',
                    'Risiko Inherent',
                    'Risiko Residual',
                    'Status',
                    'Aksi',
                  ].map((h) => (
                    <th
                      key={h}
                      className="whitespace-nowrap border-b border-[#e2e8f0] bg-[#f1f5f9] px-3.5 py-3 text-left text-[11.5px] font-bold uppercase tracking-wide text-[#475569]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ownAssessments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-10 text-center text-[13px] text-[#64748b]"
                    >
                      Belum ada penilaian risiko gratifikasi tersimpan untuk{' '}
                      <b>{ownSatker.namaSatker}</b>. Klik tombol{' '}
                      <b>Isi / Edit Penilaian Risiko</b> untuk mulai mengisi.
                    </td>
                  </tr>
                ) : (
                  ownAssessments.map((rec, idx) => {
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
                      <tr
                        key={rec.id}
                        className="transition-colors last:[&>td]:border-b-0 hover:bg-[#f8fbff]"
                      >
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] font-medium text-[#475569] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] whitespace-nowrap">
                          <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            {rec.kodeRisiko}
                          </span>
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] text-[#1e293b]">
                          {rec.pernyataanRisiko}
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] whitespace-nowrap">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                              inhCat
                            )}`}
                          >
                            {inhCat ?? '—'}
                          </span>
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] whitespace-nowrap">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getCategoryBadgeClass(
                              resCat
                            )}`}
                          >
                            {resCat ?? '—'}
                          </span>
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              complete
                                ? 'bg-[#e3f5eb] text-[#137a45]'
                                : 'bg-[#fff2d8] text-[#9a6500]'
                            }`}
                          >
                            {complete ? 'SELESAI' : 'BELUM SELESAI'}
                          </span>
                        </td>
                        <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenRiskFormForSatker(
                                ownSatker.uniqueId,
                                rec.kodeRisiko
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#9ec2eb] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#1762b5] transition-colors hover:bg-[#eef5fc]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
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
        </div>

        {/* Modal Detail Penilaian Satker Sendiri */}
        <Modal
          open={detailSatker !== null}
          title={`Detail Penilaian Risiko — [${ownSatker.upgLevel}] ${ownSatker.namaSatker}`}
          onClose={() => setDetailSatker(null)}
          showFooter={false}
        >
          <div className="space-y-4 text-[13px] text-[#1e293b]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce5f0] bg-[#f7faff] p-3.5">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#52647a]">
                  Identitas Satker
                </div>
                <div className="font-bold text-[#0f294a]">
                  {ownSatker.upgLevel} — {ownSatker.namaSatker}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDetailSatker(null);
                  onOpenRiskFormForSatker(ownSatker.uniqueId);
                }}
                className="cursor-pointer rounded-lg border border-[#1762b5] bg-[#1762b5] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f]"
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
                  className="space-y-3 rounded-xl border border-[#dce5f0] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e8eef5] pb-2.5">
                    <div>
                      <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {rec.kodeRisiko}
                      </span>
                      <div className="mt-1.5 font-semibold text-[#0f294a]">
                        {rec.pernyataanRisiko}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        complete
                          ? 'bg-[#e3f5eb] text-[#137a45]'
                          : 'bg-[#fff2d8] text-[#9a6500]'
                      }`}
                    >
                      {complete ? 'SELESAI' : 'BELUM SELESAI'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {rec.controls.map((c, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-[12px]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-[#1e293b]">
                            {c.controlName}
                          </span>
                          <span className="rounded-md bg-[#e7f0fc] px-2 py-0.5 text-[11px] font-bold text-[#1762b5]">
                            {c.klaimEfektivitas} · {c.tahun} ({c.periode})
                          </span>
                        </div>
                        <div className="mt-1 text-[#475569]">
                          Catatan: {c.catatanKlaim || '—'}
                        </div>
                        {c.buktiKlaim && (
                          <a
                            href={c.buktiKlaim}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[#087eaa] underline"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span className="break-all">{c.buktiKlaim}</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 max-sm:grid-cols-1">
                    <div className="rounded-lg border border-[#dce5f0] bg-[#f7faff] p-3 text-[12px]">
                      <div className="font-bold text-[#52647a]">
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

                    <div className="rounded-lg border border-[#dce5f0] bg-[#f7faff] p-3 text-[12px]">
                      <div className="font-bold text-[#52647a]">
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
                className="cursor-pointer rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0d559f]"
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

  const scopedSatkers = isUpg2Evaluator
    ? MASTER_SATKER_LIST.filter(
        (s) =>
          s.upgLevel === 'UPG Tingkat 3' &&
          s.parentSatkerId === activeUpg2?.uniqueId
      )
    : MASTER_SATKER_LIST.filter((s) => availableLevels.includes(s.upgLevel));

  const scopedSatkerIds = new Set(scopedSatkers.map((s) => s.uniqueId));
  const scopedAssessments = assessments.filter((a) =>
    scopedSatkerIds.has(a.satkerUniqueId)
  );

  // Derive per-satker actual risk assessment statistics + evaluation status
  const satkerRows = scopedSatkers.map((satker) => {
    const satkerAssessments = scopedAssessments.filter(
      (a) => a.satkerUniqueId === satker.uniqueId
    );
    const allComplete =
      satkerAssessments.length >= MIN_REQUIRED_RISKS &&
      satkerAssessments.every(isRiskAssessmentComplete);
    const statusPenilaian: 'SELESAI' | 'BELUM SELESAI' = allComplete
      ? 'SELESAI'
      : 'BELUM SELESAI';
    const evalRecord = ppgEvaluations[`${year}::${satker.uniqueId}`];
    const skorPpg = computePpgScoreSummary(evalRecord?.entries).earnedScore;
    const statusMonitoring = deriveSatkerMonitoringStatus(
      evalRecord,
      satkerAssessments
    );

    return {
      satker,
      assessments: satkerAssessments,
      jumlahRisiko: satkerAssessments.length,
      statusPenilaian,
      skorPpg,
      statusMonitoring,
    };
  });

  const handleExportGolKpk = () => {
    setExportError(null);
    const ok = exportGolKpkDashboardExcel({
      year,
      satkers: scopedSatkers,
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

  // 9 Summary Metrics (actual from saved assessments within scope)
  const totalSatker = scopedSatkers.length;
  const completedSatkerCount = satkerRows.filter(
    (r) => r.statusPenilaian === 'SELESAI'
  ).length;
  const incompleteSatkerCount = totalSatker - completedSatkerCount;
  const completionPct =
    totalSatker > 0
      ? ((completedSatkerCount / totalSatker) * 100).toFixed(1)
      : '0.0';

  const totalIdentifiedRisks = scopedAssessments.length;

  let claimEfektif = 0;
  let claimSebagian = 0;
  let claimTidakEfektif = 0;
  let claimBelumDinilai = 0;

  scopedAssessments.forEach((rec) => {
    rec.controls.forEach((ctrl) => {
      if (ctrl.klaimEfektivitas === 'Efektif') claimEfektif += 1;
      else if (ctrl.klaimEfektivitas === 'Sebagian Efektif') claimSebagian += 1;
      else if (ctrl.klaimEfektivitas === 'Tidak Efektif')
        claimTidakEfektif += 1;
      else claimBelumDinilai += 1;
    });
  });

  // Apply table filters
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

  return (
    <div className="space-y-5">
      {/* Keterangan & Pilihan Monitoring atau Evaluasi (Monev) PPG untuk Evaluator */}
      <section
        aria-label="Keterangan status monitoring atau evaluasi Monev PPG"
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
                    : 'Sedang Evaluasi'}
                </span>
                <span className="rounded-md border border-[#cbd5e1] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#334155]">
                  {userRole}
                </span>
              </div>
              <p className="m-0 mt-1.5 text-[13px] font-medium text-[#1e293b]">
                {riskActivityMode === 'Monitoring' ? (
                  <>
                    Keterangan: Anda sedang melaksanakan{' '}
                    <b className="text-[#1762b5]">Monitoring (Monev) PPG</b>{' '}
                    untuk periode{' '}
                    <b className="text-[#0f294a]">{riskMonitoringQuarter}</b>{' '}
                    (Tahun {year}).
                  </>
                ) : (
                  <>
                    Keterangan: Anda sedang melaksanakan{' '}
                    <b className="text-[#157347]">Evaluasi (Monev) PPG</b>{' '}
                    Tahun {year}.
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
                onClick={() => onChangeRiskActivityMode('Evaluasi')}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-bold transition-colors ${
                  riskActivityMode === 'Evaluasi'
                    ? 'bg-[#198754] text-white shadow-2xs'
                    : 'text-[#475569] hover:bg-[#f1f5f9]'
                }`}
              >
                Evaluasi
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
                  {QUARTER_OPTIONS.map((q) => (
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

      <div className="rounded-xl border border-[#dce5f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,41,74,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div>
            <h2 className="m-0 text-[16px] font-bold tracking-[-0.01em] text-[#0f294a]">
              {isUpg2Evaluator
                ? `Monitoring Pelaksanaan Penilaian Risiko Gratifikasi — ${activeUpg2?.namaSatker}`
                : 'Monitoring Pelaksanaan Penilaian Risiko Gratifikasi Seluruh Satker'}
            </h2>
            <p className="m-0 mt-0.5 text-[12.5px] text-[#64748b]">
              {isUpg2Evaluator
                ? `Lingkup Evaluator (UPG Tingkat 2 · ${activeUpg2?.wilayah ?? 'Wilayah Kerja'}): menampilkan satker UPG Tingkat 3 di bawah ${activeUpg2?.namaSatker}.`
                : 'Ringkasan dan status aktual berdasarkan data yang disimpan dari formulir Penilaian Risiko Gratifikasi (termasuk pemetaan wilayah UPG Tingkat 2).'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportGolKpk}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#157347] bg-[#198754] px-4 py-2 text-[12.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#157347] whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Ekspor Excel (Format GOL KPK)</span>
            </button>
          </div>
        </div>
        {exportError && (
          <div className="mb-4 rounded-lg border border-[#f5c2c7] bg-[#fde8e8] px-3.5 py-2.5 text-[12.5px] font-semibold text-[#9b1c24]">
            {exportError}
          </div>
        )}

        {/* Row 1: 4 Summary Cards */}
        <div className="mb-4 grid grid-cols-4 gap-3.5 max-xl:grid-cols-2 max-sm:grid-cols-1">
          <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                  Jumlah Seluruh Satker
                </div>
                <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#0f294a]">
                  {totalSatker}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                  {isUpg2Evaluator
                    ? `Satker di bawah ${activeUpg2?.namaSatker}`
                    : 'UPG Tingkat 1, 2, dan 3'}
                </div>
              </div>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2fc] text-[#1762b5]">
                <Building2 className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#b7e2cb] bg-[#f4fbf7] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#137a45]">
                  Satker Sudah Menilai
                </div>
                <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#135c35]">
                  {completedSatkerCount}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#198754]">Status SELESAI</div>
              </div>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e3f5eb] text-[#198754]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#f0d79d] bg-[#fffcf2] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#9a6500]">
                  Satker Belum Menilai
                </div>
                <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#785716]">
                  {incompleteSatkerCount}
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#9a6500]">
                  Status BELUM SELESAI
                </div>
              </div>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#fff2d8] text-[#d99116]">
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-4 shadow-[0_1px_2px_rgba(15,41,74,0.03)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748b]">
                  Persentase Penyelesaian
                </div>
                <div className="font-mono-num mt-1 text-[24px] font-extrabold leading-tight text-[#1762b5]">
                  {completionPct}%
                </div>
                <div className="mt-0.5 text-[11.5px] text-[#64748b]">
                  {completedSatkerCount} dari {totalSatker} satker
                </div>
              </div>
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf2fc] text-[#1762b5]">
                <Percent className="h-5 w-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Row 2 of KPIs: Risks & 4 Control Claim statuses */}
        <div className="mb-5 grid grid-cols-5 gap-3 max-xl:grid-cols-3 max-sm:grid-cols-1">
          <div className="rounded-xl border border-[#dce5f0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,41,74,0.02)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#475569]">
              <span>Risiko Teridentifikasi</span>
              <ShieldAlert className="h-4 w-4 text-[#1762b5]" />
            </div>
            <div className="font-mono-num mt-1.5 text-[21px] font-extrabold text-[#0f294a]">
              {totalIdentifiedRisks}
            </div>
          </div>

          <div className="rounded-xl border border-[#b7e2cb] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,41,74,0.02)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#137a45]">
              <span>Klaim Efektif</span>
              <FileCheck2 className="h-4 w-4 text-[#198754]" />
            </div>
            <div className="font-mono-num mt-1.5 text-[21px] font-extrabold text-[#137a45]">
              {claimEfektif}
            </div>
          </div>

          <div className="rounded-xl border border-[#f0d79d] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,41,74,0.02)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#9a6500]">
              <span>Klaim Sebagian Efektif</span>
              <AlertTriangle className="h-4 w-4 text-[#d99116]" />
            </div>
            <div className="font-mono-num mt-1.5 text-[21px] font-extrabold text-[#9a6500]">
              {claimSebagian}
            </div>
          </div>

          <div className="rounded-xl border border-[#f5c2c7] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,41,74,0.02)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#b4232c]">
              <span>Klaim Tidak Efektif</span>
              <XCircle className="h-4 w-4 text-[#dc3545]" />
            </div>
            <div className="font-mono-num mt-1.5 text-[21px] font-extrabold text-[#b4232c]">
              {claimTidakEfektif}
            </div>
          </div>

          <div className="rounded-xl border border-[#dce5f0] bg-white p-3.5 shadow-[0_1px_2px_rgba(15,41,74,0.02)]">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#64748b]">
              <span>Kontrol Belum Dinilai</span>
              <Clock className="h-4 w-4 text-[#64748b]" />
            </div>
            <div className="font-mono-num mt-1.5 text-[21px] font-extrabold text-[#475569]">
              {claimBelumDinilai}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-3.5 flex flex-wrap items-center gap-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5">
          <label className="flex items-center gap-2 text-[12px] font-bold text-[#475569]">
            Tingkat UPG
            <select
              value={effectiveUpgFilter}
              disabled={isSingleLevelLocked}
              onChange={(e) => setUpgFilter(e.target.value)}
              className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1e293b] disabled:bg-[#eef2f6] disabled:font-semibold"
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
          </label>

          {!isUpg2Evaluator && (
            <label className="flex items-center gap-2 text-[12px] font-bold text-[#475569]">
              Wilayah UPG Tk. 2
              <select
                value={upg2Filter}
                onChange={(e) => setUpg2Filter(e.target.value)}
                className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1e293b]"
              >
                <option value="ALL">Semua Wilayah</option>
                {UPG_TINGKAT_2_LIST.map((u2) => (
                  <option key={u2.uniqueId} value={u2.uniqueId}>
                    {u2.namaSatker}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex items-center gap-2 text-[12px] font-bold text-[#475569]">
            Nama Satker
            <input
              type="search"
              value={satkerSearch}
              onChange={(e) => setSatkerSearch(e.target.value)}
              placeholder="Cari nama satker..."
              className="min-w-[220px] rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[13px] font-normal text-[#1e293b]"
            />
          </label>

          <label className="flex items-center gap-2 text-[12px] font-bold text-[#475569]">
            Status Penilaian
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[13px] font-medium text-[#1e293b]"
            >
              <option value="ALL">Semua Status</option>
              <option value="SELESAI">SELESAI</option>
              <option value="BELUM SELESAI">BELUM SELESAI</option>
            </select>
          </label>
        </div>

        {/* Satker Monitoring Table */}
        <div className="overflow-auto rounded-xl border border-[#dce5f0]">
          <table className="w-full min-w-[960px] border-collapse">
            <thead>
              <tr>
                {[
                  'No.',
                  'Tingkat UPG',
                  'Nama Satker',
                  'Wilayah / Induk UPG Tk. 2',
                  'Jumlah Risiko',
                  'Status Penilaian',
                  'Skor & Status Monitoring',
                  'Aksi',
                ].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap border-b border-[#e2e8f0] bg-[#f1f5f9] px-3.5 py-3 text-left text-[11.5px] font-bold uppercase tracking-wide text-[#475569]"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-[13px] text-[#64748b]"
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
                      ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                      : row.statusMonitoring === 'Perlu Perbaikan'
                        ? 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]'
                        : row.statusMonitoring === 'Dalam Proses Evaluasi'
                          ? 'border-[#c2dcf7] bg-[#e8f2fc] text-[#1762b5]'
                          : 'border-[#cbd5e1] bg-[#f1f5f9] text-[#475569]';
                  return (
                    <tr
                      key={row.satker.uniqueId}
                      className="transition-colors last:[&>td]:border-b-0 hover:bg-[#f8fbff]"
                    >
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] font-medium text-[#475569] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] whitespace-nowrap font-semibold text-[#1762b5]">
                        {row.satker.upgLevel}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] font-medium text-[#1e293b]">
                        {row.satker.namaSatker}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px] text-[#475569]">
                        {row.satker.upgLevel === 'UPG Tingkat 3' && parentUpg2 ? (
                          <div>
                            <div className="font-semibold text-[#0f294a]">
                              {parentUpg2.namaSatker}
                            </div>
                            {row.satker.wilayah && (
                              <div className="text-[11px] text-[#64748b]">
                                {row.satker.wilayah}
                              </div>
                            )}
                          </div>
                        ) : row.satker.upgLevel === 'UPG Tingkat 2' ? (
                          <div>
                            <div className="font-semibold text-[#0f294a]">
                              {row.satker.wilayah ?? 'Wilayah Banding'}
                            </div>
                            <div className="text-[11px] text-[#1762b5]">
                              {childCount} satker di bawahnya
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#64748b]">
                            {row.satker.wilayah ?? 'Tingkat Pusat'}
                          </span>
                        )}
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[13px] font-semibold text-[#0f294a] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num">{row.jumlahRisiko}</span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                              row.jumlahRisiko >= MIN_REQUIRED_RISKS
                                ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                                : 'border-[#f5c2c7] bg-[#fde8e8] text-[#b4232c]'
                            }`}
                          >
                            {row.jumlahRisiko >= MIN_REQUIRED_RISKS
                              ? '≥ 10 Risiko'
                              : '< 10 Risiko'}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px]">
                        <span
                          className={`inline-block rounded-md px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                            row.statusPenilaian === 'SELESAI'
                              ? 'bg-[#e3f5eb] text-[#137a45]'
                              : 'bg-[#fff2d8] text-[#9a6500]'
                          }`}
                        >
                          {row.statusPenilaian}
                        </span>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px]">
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-mono-num text-[12.5px] font-extrabold text-[#0f294a]">
                            {row.skorPpg.toFixed(2)}%
                          </span>
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${monitoringBadgeClass}`}
                          >
                            {row.statusMonitoring}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-[#edf2f7] px-3.5 py-3 text-[12px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailSatker(row.satker)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#08a9c4] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#0796b0] transition-colors hover:bg-[#f0fbfd]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                          {onEvaluateSatker && (
                            <button
                              type="button"
                              onClick={() => onEvaluateSatker(row.satker.uniqueId)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#198754] bg-[#198754] px-2.5 py-1 text-[12px] font-semibold text-white transition-colors hover:bg-[#157347] whitespace-nowrap"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" />
                              <span>Evaluasi Satker</span>
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenRiskFormForSatker(row.satker.uniqueId)
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#9ec2eb] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#1762b5] transition-colors hover:bg-[#eef5fc]"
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
      </div>

      {/* Modal Detail Penilaian Satker (Read-Only untuk Evaluator) */}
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
          <div className="space-y-4 text-[13px] text-[#1e293b]">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce5f0] bg-[#f7faff] p-3.5">
              <div>
                <div className="text-[11px] font-bold uppercase text-[#52647a]">
                  Identitas Satker (Mode Baca Saja)
                </div>
                <div className="font-bold text-[#0f294a]">
                  {visibleDetailSatker.upgLevel} — {visibleDetailSatker.namaSatker}
                </div>
                {(() => {
                  const parent = getParentUpg2Satker(visibleDetailSatker);
                  return parent ? (
                    <div className="mt-0.5 text-[11.5px] font-medium text-[#475569]">
                      Induk UPG Tingkat 2: <b>{parent.namaSatker}</b> (
                      {visibleDetailSatker.wilayah})
                    </div>
                  ) : null;
                })()}
              </div>
              {onEvaluateSatker && (
                <button
                  type="button"
                  onClick={() => {
                    const id = visibleDetailSatker.uniqueId;
                    setDetailSatker(null);
                    onEvaluateSatker(id);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#198754] bg-[#198754] px-3.5 py-1.5 text-[12px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#157347]"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>Buka Lembar Evaluasi Satker</span>
                </button>
              )}
            </div>

            {detailSatkerAssessments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-5 text-center text-[13px] text-[#64748b]">
                Satker ini belum memiliki data penilaian risiko gratifikasi tersimpan.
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
                    className="space-y-3 rounded-xl border border-[#dce5f0] bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#e8eef5] pb-2.5">
                      <div>
                        <span className="font-mono-num rounded-md bg-[#1762b5] px-2.5 py-0.5 text-[11px] font-bold text-white">
                          {rec.kodeRisiko}
                        </span>
                        <div className="mt-1.5 font-semibold text-[#0f294a]">
                          {rec.pernyataanRisiko}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          complete
                            ? 'bg-[#e3f5eb] text-[#137a45]'
                            : 'bg-[#fff2d8] text-[#9a6500]'
                        }`}
                      >
                        {complete ? 'SELESAI' : 'BELUM SELESAI'}
                      </span>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[11px] font-bold uppercase text-[#52647a]">
                        Kontrol Berjalan (Mandatory Control)
                      </div>
                      <div className="space-y-2">
                        {rec.controls.map((c, i) => (
                          <div
                            key={i}
                            className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3 text-[12px]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#1e293b]">
                                {c.controlName}
                              </span>
                              <span className="rounded-md bg-[#e7f0fc] px-2 py-0.5 text-[11px] font-bold text-[#1762b5]">
                                {c.klaimEfektivitas} · {c.tahun} ({c.periode})
                              </span>
                            </div>
                            <div className="mt-1 text-[#475569]">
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
                                    className="mt-1 inline-flex items-center gap-1 text-[#087eaa] underline"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    <span className="break-all">{c.buktiKlaim}</span>
                                  </a>
                                );
                              }
                              return (
                                <div className="mt-1 text-[11.5px] text-[#334155]">
                                  Bukti: {c.buktiKlaim}
                                </div>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 max-sm:grid-cols-1">
                      <div className="rounded-lg border border-[#dce5f0] bg-[#f7faff] p-3 text-[12px]">
                        <div className="font-bold text-[#52647a]">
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

                      <div className="rounded-lg border border-[#dce5f0] bg-[#f7faff] p-3 text-[12px]">
                        <div className="font-bold text-[#52647a]">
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
              })
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailSatker(null)}
                className="cursor-pointer rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0d559f]"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
