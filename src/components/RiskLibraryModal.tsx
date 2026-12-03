import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Search, X } from 'lucide-react';
import { INITIAL_UNIFIED_RISK_LIBRARY } from '../data/unifiedRiskLibrary';
import { UnifiedRiskItem } from '../types/upg';

interface RiskLibraryModalProps {
  open: boolean;
  riskLibrary?: UnifiedRiskItem[];
  initialRiskCode?: string;
  onClose: () => void;
  onSelectRisk?: (kodeRisiko: string) => void;
}

export function RiskLibraryModal({
  open,
  riskLibrary = INITIAL_UNIFIED_RISK_LIBRARY,
  initialRiskCode,
  onClose,
  onSelectRisk,
}: RiskLibraryModalProps) {
  const [search, setSearch] = useState('');
  const activeOnlyLibrary = riskLibrary.filter((r) => r.isActive);
  const [selectedCode, setSelectedCode] = useState<string>(
    initialRiskCode || activeOnlyLibrary[0]?.kodeRisiko || 'R.01'
  );

  useEffect(() => {
    if (open && initialRiskCode) {
      setSelectedCode(initialRiskCode);
    }
  }, [open, initialRiskCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const q = search.trim().toLowerCase();
  const filteredRisks = activeOnlyLibrary.filter(
    (item) =>
      !q ||
      item.kodeRisiko.toLowerCase().includes(q) ||
      item.peristiwaRisiko.toLowerCase().includes(q) ||
      item.deskripsi.toLowerCase().includes(q) ||
      item.prosesBisnis.toLowerCase().includes(q) ||
      item.subproses.toLowerCase().includes(q) ||
      item.lingkupSatker.toLowerCase().includes(q)
  );

  const activeItem: UnifiedRiskItem =
    filteredRisks.find((r) => r.kodeRisiko === selectedCode) ??
    filteredRisks[0] ??
    activeOnlyLibrary[0] ??
    INITIAL_UNIFIED_RISK_LIBRARY[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f243e]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-[980px] flex-col overflow-hidden rounded-xl border border-[#dce5f0] bg-white shadow-[0_24px_60px_rgba(12,32,58,0.32)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#0d4d91] bg-gradient-to-r from-[#0B2E59] to-[#1762b5] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/15 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 id="library-modal-title" className="m-0 text-[15px] font-bold">
                Referensi Bank Data Pustaka Risiko Terpadu ({activeOnlyLibrary.length} Risiko Aktif)
              </h2>
              <p className="m-0 text-[11.5px] text-white/80">
                Terhubung langsung dengan pengaturan UPG Pusat · Kontrol Mandatory dialokasikan otomatis sesuai urutan pilihan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pustaka Risiko"
            className="cursor-pointer rounded-lg p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 grid-cols-[315px_1fr] max-md:grid-cols-1 overflow-auto">
          {/* Left Risk List */}
          <div className="border-r border-[#e2e8f0] bg-[#f8fafc] p-4 max-md:border-r-0 max-md:border-b overflow-y-auto">
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, proses, atau peristiwa..."
                className="w-full rounded-lg border border-[#cbd5e1] bg-white py-2 pl-9 pr-3 text-[13px] text-[#1e293b]"
              />
            </div>

            <div className="space-y-2">
              {filteredRisks.length === 0 ? (
                <div className="rounded-lg border border-[#dce5f0] bg-white p-3 text-[12px] text-[#64748b]">
                  Tidak ada risiko aktif yang cocok.
                </div>
              ) : (
                filteredRisks.map((item) => {
                  const isActive = item.kodeRisiko === activeItem.kodeRisiko;
                  return (
                    <button
                      key={item.kodeRisiko}
                      type="button"
                      onClick={() => setSelectedCode(item.kodeRisiko)}
                      className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                        isActive
                          ? 'border-[#1762b5] bg-[#e9f2fc]'
                          : 'border-[#dce5f0] bg-white hover:bg-[#f1f6fc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono-num rounded-md bg-[#0B2E59] px-2 py-0.5 font-bold text-white">
                          {item.kodeRisiko}
                        </span>
                        <span className="truncate font-semibold text-[#52647a]">
                          {item.prosesBisnis} · {item.lingkupSatker}
                        </span>
                      </div>
                      <p className="mt-1.5 mb-0 text-[12px] leading-snug text-[#1e293b] line-clamp-2">
                        {item.peristiwaRisiko}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Detailed Profile */}
          <div className="overflow-y-auto p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748b]">
                  <span className="font-mono-num rounded-md bg-[#0B2E59] px-2.5 py-0.5 font-bold text-white">
                    {activeItem.kodeRisiko}
                  </span>
                  <span>{activeItem.prosesBisnis}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.lingkupSatker}</span>
                </div>
                <h3 className="mt-2 mb-0 text-[15px] font-bold text-[#0f294a] leading-snug">
                  {activeItem.peristiwaRisiko}
                </h3>
              </div>

              {onSelectRisk && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectRisk(activeItem.kodeRisiko);
                    onClose();
                  }}
                  className="shrink-0 cursor-pointer rounded-lg border border-[#1762b5] bg-[#1762b5] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#0d559f] whitespace-nowrap"
                >
                  Pilih Risiko Ini ke Formulir
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1 mb-4">
              <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Subproses Bisnis
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#1e293b]">
                  {activeItem.subproses}
                </div>
              </div>

              <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Lingkup Satker
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#1e293b]">
                  {activeItem.lingkupSatker}
                </div>
              </div>

              <div className="col-span-full rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Deskripsi Risiko
                </div>
                <div className="mt-1 text-[13px] text-[#1e293b]">
                  {activeItem.deskripsi}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-[#dce5f0] bg-white p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Penyebab Utama
                </div>
                <p className="mt-1 mb-0 text-[13px] text-[#1e293b]">
                  {activeItem.penyebabUtama}
                </p>
              </div>

              <div className="rounded-xl border border-[#dce5f0] bg-white p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#52647a]">
                  Dampak Potensial
                </div>
                <p className="mt-1 mb-0 text-[13px] text-[#1e293b]">
                  {activeItem.dampakPotensial}
                </p>
              </div>

              <div className="rounded-xl border border-[#badbcc] bg-[#edf8f2] p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#137a45]">
                  3 Opsi Kontrol Non-Mandatory (Spesifik Kode {activeItem.kodeRisiko})
                </div>
                <ul className="mt-2 mb-0 space-y-2 pl-0 list-none">
                  {activeItem.nonMandatoryControls.map((ctrl, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2 text-[12.5px] text-[#135c35]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#198754]" />
                      <div>
                        <div className="font-semibold">{ctrl.nama}</div>
                        <div className="text-[11.5px] text-[#196f41]">
                          Bukti dukung: {ctrl.buktiDukung}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#cbd5e1] bg-white px-4 py-1.5 text-[13px] font-semibold text-[#334155] transition-colors hover:bg-[#f1f5f9]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
