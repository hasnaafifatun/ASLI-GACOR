import { useEffect, useState } from 'react';
import { Lock, Unlock } from 'lucide-react';
import {
  createDefaultRiskMatrix,
  IMPACT_OPTIONS,
  PROBABILITY_OPTIONS,
  RISK_STATUS_TABLE,
} from '../data/ppgData';
import { RiskLevelCategory, RiskMatrixConfig } from '../types/upg';
import { Modal } from './Modal';

interface RiskMatrixConfigModalProps {
  open: boolean;
  config: RiskMatrixConfig;
  canEdit: boolean;
  onClose: () => void;
  onSave: (next: RiskMatrixConfig) => void;
}

const CATEGORIES: RiskLevelCategory[] = [
  'Rendah',
  'Moderat',
  'Tinggi',
  'Ekstrim/Sangat Tinggi',
];

export function getCategoryBadgeClass(
  category: RiskLevelCategory | null
): string {
  switch (category) {
    case 'Sangat Rendah':
    case 'Rendah':
      return 'bg-[#e3f5eb] text-[#137a45] border-[#b7e2cb]';
    case 'Moderat':
      return 'bg-[#fef9c3] text-[#854d0e] border-[#fde047]';
    case 'Tinggi':
      return 'bg-[#ffedd5] text-[#b45309] border-[#fdba74]';
    case 'Ekstrim/Sangat Tinggi':
      return 'bg-[#fde8e8] text-[#b4232c] border-[#f5c2c7]';
    default:
      return 'bg-[#edf1f5] text-[#64748b] border-[#dce3eb]';
  }
}

export function getCategoryDisplayLabel(
  category: RiskLevelCategory | null
): string {
  if (!category) return '—';
  if (category === 'Ekstrim/Sangat Tinggi') return 'Ekstrem';
  if (category === 'Sangat Rendah') return 'Rendah';
  return category;
}

export function getMatrixCellColorClass(
  category: RiskLevelCategory | null
): string {
  switch (category) {
    case 'Sangat Rendah':
    case 'Rendah':
      return 'bg-[#198754] text-white';
    case 'Moderat':
      return 'bg-[#facc15] text-[#1f2937]';
    case 'Tinggi':
      return 'bg-[#f97316] text-white';
    case 'Ekstrim/Sangat Tinggi':
      return 'bg-[#dc2626] text-white';
    default:
      return 'bg-[#edf1f5] text-[#475569]';
  }
}

export function RiskMatrixConfigModal({
  open,
  config,
  canEdit,
  onClose,
  onSave,
}: RiskMatrixConfigModalProps) {
  const [draft, setDraft] = useState<RiskMatrixConfig>(config);

  useEffect(() => {
    if (open) {
      setDraft({
        ...config,
        isLocked: config.isLocked ?? true,
        grid: { ...config.grid },
      });
    }
  }, [open, config]);

  const isLocked = draft.isLocked ?? true;
  const allowCellEdit = canEdit && !isLocked;

  const handleCellChange = (
    prob: number,
    impact: number,
    category: RiskLevelCategory
  ) => {
    setDraft((prev) => ({
      ...prev,
      grid: {
        ...prev.grid,
        [`${prob}-${impact}`]: category,
      },
    }));
  };

  const handleReset = () => {
    setDraft({
      ...createDefaultRiskMatrix(),
      isLocked: draft.isLocked ?? true,
    });
  };

  const handleSave = () => {
    onSave({
      ...draft,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      title="Matriks Analisis Risiko 5×5 & Kunci Standar Penilaian"
      onClose={onClose}
      onSave={canEdit ? handleSave : undefined}
      saveLabel="Simpan & Terapkan Konfigurasi"
    >
      <div className="space-y-4 text-[13px] text-[#1e293b]">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce5f0] bg-[#f8fafc] px-4 py-3">
          <div className="text-[12.5px] text-[#334155]">
            <div className="font-bold text-[#0f294a]">
              Status Matriks 5×5:{' '}
              <span
                className={
                  isLocked ? 'text-[#137a45]' : 'text-[#b45309]'
                }
              >
                {isLocked
                  ? 'Terkunci (Standar Resmi UPG Pusat)'
                  : 'Terbuka (Mode Penyesuaian UPG Pusat)'}
              </span>
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#64748b]">
              Skor 1–4: Rendah (Hijau) · 5–9: Moderat (Kuning) · 10–15: Tinggi
              (Oranye) · 16–25: Ekstrem (Merah)
            </div>
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, isLocked: !(prev.isLocked ?? true) }))
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-2 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                isLocked
                  ? 'border-[#f0d79d] bg-[#fff8e8] text-[#9a6500] hover:bg-[#fef0cc]'
                  : 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45] hover:bg-[#d1eedf]'
              }`}
            >
              {isLocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Buka Kunci untuk Edit</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Kunci Matriks 5×5</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-bold text-[#475569]">
            Dasar Ketentuan / Catatan Konfigurasi
          </label>
          <input
            type="text"
            disabled={!allowCellEdit}
            value={draft.note}
            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px] text-[#1e293b] disabled:bg-[#f1f5f9] disabled:text-[#64748b]"
          />
        </div>

        {/* Matriks Analisis Risiko 5x5 */}
        <div className="overflow-x-auto rounded-xl border border-[#cbd5e1]">
          <table className="w-full min-w-[700px] border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-[#f1f5f9] text-[#0f294a]">
                <th
                  colSpan={3}
                  className="border border-[#cbd5e1] px-2.5 py-2 text-center font-bold uppercase tracking-wide"
                >
                  MATRIKS ANALISIS RISIKO 5×5
                </th>
                <th
                  colSpan={5}
                  className="border border-[#cbd5e1] px-2.5 py-2 text-center font-bold uppercase tracking-wide"
                >
                  DAMPAK
                </th>
              </tr>
              <tr className="bg-[#f8fafc] text-[#1e293b]">
                <th
                  rowSpan={2}
                  className="border border-[#cbd5e1] px-2 py-1.5 text-center font-bold uppercase"
                >
                  DESKRIPSI
                </th>
                <th
                  rowSpan={2}
                  className="border border-[#cbd5e1] px-2 py-1.5 text-center font-bold uppercase"
                >
                  KEMUNGKINAN
                </th>
                <th
                  rowSpan={2}
                  className="border border-[#cbd5e1] px-2 py-1.5 text-center font-bold uppercase"
                >
                  SKALA
                </th>
                {IMPACT_OPTIONS.map((imp) => (
                  <th
                    key={imp.value}
                    className="border border-[#cbd5e1] px-2 py-1.5 text-center font-bold uppercase"
                  >
                    {imp.shortDesc}
                  </th>
                ))}
              </tr>
              <tr className="bg-[#f8fafc] text-[#1e293b]">
                {IMPACT_OPTIONS.map((imp) => (
                  <th
                    key={imp.value}
                    className="border border-[#cbd5e1] px-2 py-1 text-center font-bold tabular-nums"
                  >
                    {imp.value}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...PROBABILITY_OPTIONS].reverse().map((prob) => (
                <tr key={prob.value}>
                  <td className="border border-[#cbd5e1] bg-white px-2 py-2 text-center text-[11px] font-bold text-[#1e293b]">
                    {prob.shortDesc}
                  </td>
                  <td className="border border-[#cbd5e1] bg-white px-2 py-2 text-center text-[11px] font-semibold text-[#1e293b] whitespace-nowrap tabular-nums">
                    {prob.range}
                  </td>
                  <td className="border border-[#cbd5e1] bg-white px-2 py-2 text-center text-[12px] font-bold text-[#1e293b] tabular-nums">
                    {prob.value}
                  </td>
                  {IMPACT_OPTIONS.map((imp) => {
                    const key = `${prob.value}-${imp.value}`;
                    const score = prob.value * imp.value;
                    const currentCat = draft.grid[key] ?? 'Moderat';
                    return (
                      <td
                        key={key}
                        className={`border border-[#cbd5e1] px-1.5 py-2 text-center ${getMatrixCellColorClass(
                          currentCat
                        )}`}
                      >
                        <div className="font-mono-num text-[14px] font-extrabold leading-tight">
                          {score}
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold opacity-95">
                          {getCategoryDisplayLabel(currentCat)}
                        </div>
                        {allowCellEdit && (
                          <select
                            aria-label={`Kategori risiko ${prob.value}x${imp.value}`}
                            value={
                              currentCat === 'Sangat Rendah'
                                ? 'Rendah'
                                : currentCat
                            }
                            onChange={(e) =>
                              handleCellChange(
                                prob.value,
                                imp.value,
                                e.target.value as RiskLevelCategory
                              )
                            }
                            className="mt-1 w-full rounded border border-black/20 bg-white/95 px-1 py-0.5 text-[10px] font-semibold text-[#1e293b]"
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {getCategoryDisplayLabel(cat)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Tabel Status Risiko */}
        <div>
          <div className="mb-1.5 text-[12.5px] font-bold text-[#0f294a]">
            Klasifikasi Status Risiko (Skor 1–25)
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#cbd5e1]">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#f1f5f9] text-[#1e293b]">
                  <th className="border border-[#cbd5e1] px-3 py-2 text-center font-bold uppercase">
                    TINGKAT RISIKO
                  </th>
                  <th className="w-[100px] border border-[#cbd5e1] px-3 py-2 text-center font-bold uppercase">
                    LEVEL
                  </th>
                  <th className="w-[180px] border border-[#cbd5e1] px-3 py-2 text-center font-bold uppercase">
                    RENTANG SKOR
                  </th>
                </tr>
              </thead>
              <tbody>
                {RISK_STATUS_TABLE.map((row) => (
                  <tr key={row.level}>
                    <td
                      className={`border border-[#cbd5e1] px-3 py-2 text-center font-bold uppercase ${getMatrixCellColorClass(
                        row.category
                      )}`}
                    >
                      {row.deskripsi}
                    </td>
                    <td className="border border-[#cbd5e1] bg-white px-3 py-2 text-center font-bold text-[#1e293b] tabular-nums">
                      {row.level}
                    </td>
                    <td className="border border-[#cbd5e1] bg-white px-3 py-2 text-center font-bold text-[#1e293b] tabular-nums">
                      {row.rangeNilai}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {allowCellEdit && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#475569] transition-colors hover:bg-[#f8fafc]"
            >
              Reset ke Standar (5×5)
            </button>
            <span className="text-[11.5px] text-[#64748b]">
              Perubahan langsung diterapkan pada perhitungan Inherent &amp; Residual Satker.
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}
