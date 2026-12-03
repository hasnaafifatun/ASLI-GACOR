import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Grid3x3,
  Info,
  Layers,
  ListOrdered,
  Lock,
  Plus,
  Search,
  Unlock,
} from 'lucide-react';
import {
  PRIORITY_QUEUE_SCHEMA,
  PROSES_BISNIS_OPTIONS,
} from '../../data/unifiedRiskLibrary';
import {
  ProsesBisnisCategory,
  RiskMatrixConfig,
  UnifiedRiskItem,
  UserRole,
} from '../../types/upg';
import { Modal } from '../Modal';
import { RiskMatrixConfigModal } from '../RiskMatrixConfigModal';

interface PustakaRisikoPageProps {
  userRole: UserRole;
  riskLibrary: UnifiedRiskItem[];
  riskMatrix: RiskMatrixConfig;
  onUpdateRiskLibrary: (next: UnifiedRiskItem[]) => void;
  onSaveRiskMatrix: (next: RiskMatrixConfig) => void;
}

type ProsesFilter = 'Semua Proses' | ProsesBisnisCategory;

function getNextRiskCode(items: UnifiedRiskItem[]): string {
  let maxNum = 58;
  items.forEach((item) => {
    const match = /^R\.(\d+)$/i.exec(item.kodeRisiko.trim());
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  });
  return `R.${String(maxNum + 1).padStart(2, '0')}`;
}

function getLingkupBadgeClass(lingkup: string): string {
  const lower = lingkup.toLowerCase();
  if (lower.includes('semua')) {
    return 'bg-[#e8f2fc] text-[#0c4a8c] border-[#c2dcf7]';
  }
  if (lower.includes('pidana') || lower.includes('militer')) {
    return 'bg-[#fef2f2] text-[#991b1b] border-[#fecaca]';
  }
  if (lower.includes('tun')) {
    return 'bg-[#f0fdf4] text-[#166534] border-[#bbf7d0]';
  }
  if (lower.includes('niaga')) {
    return 'bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]';
  }
  return 'bg-[#f1f5f9] text-[#334155] border-[#cbd5e1]';
}

const COMPACT_SLOT_SUMMARY = [
  { slot: 'Slot 1', text: '1.1 Tim UPG (2,5%) & 1.2 Pedoman/SOP (2,5%)' },
  { slot: 'Slot 2', text: '2.2.1 Sosialisasi Pemangku Kepentingan Eksternal (12,5%)' },
  { slot: 'Slot 3', text: '3.3 Sertifikasi E-Learning Gratifikasi (8%)' },
  { slot: 'Slot 4', text: '2.1.1 Sosialisasi Internal Seluruh Pegawai (5%)' },
  { slot: 'Slot 5', text: '2.1.2 Briefing Petugas PTSP (2,5%)' },
  { slot: 'Slot 6', text: '2.1.3 Briefing Keamanan & Alih Daya (2,5%) + 2.1.4 Tk II' },
  { slot: 'Slot 7', text: '3.1.1–3.1.4 Paket Diseminasi Internal Digital (3%)' },
  { slot: 'Slot 8', text: '3.1.5–3.1.8 Paket Diseminasi Internal Fisik/Audio (3%)' },
  { slot: 'Slot 9', text: '3.2.1–3.2.4 Paket Diseminasi Eksternal Persidangan (3,43%)' },
  { slot: 'Slot 10', text: '3.2.5–3.2.7 Paket Diseminasi Eksternal Layanan/Aplikasi (2,57%)' },
];

export function PustakaRisikoPage({
  userRole,
  riskLibrary,
  riskMatrix,
  onUpdateRiskLibrary,
  onSaveRiskMatrix,
}: PustakaRisikoPageProps) {
  const isPusat = userRole === 'Evaluator (UPG Pusat)';

  const [prosesFilter, setProsesFilter] = useState<ProsesFilter>('Semua Proses');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [queueExpanded, setQueueExpanded] = useState(false);
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [queuePreviewLevel, setQueuePreviewLevel] = useState<
    'UPG Tingkat 1/3' | 'UPG Tingkat 2'
  >('UPG Tingkat 1/3');

  const [matrixModalOpen, setMatrixModalOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [formDraft, setFormDraft] = useState<UnifiedRiskItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCount = useMemo(
    () => riskLibrary.filter((r) => r.isActive).length,
    [riskLibrary]
  );

  const prosesCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'Semua Proses': riskLibrary.length,
    };
    PROSES_BISNIS_OPTIONS.forEach((p) => {
      counts[p] = riskLibrary.filter((r) => r.prosesBisnis === p).length;
    });
    return counts;
  }, [riskLibrary]);

  const filteredRisks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riskLibrary.filter((item) => {
      if (prosesFilter !== 'Semua Proses' && item.prosesBisnis !== prosesFilter) {
        return false;
      }
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;
      if (!q) return true;
      return (
        item.kodeRisiko.toLowerCase().includes(q) ||
        item.prosesBisnis.toLowerCase().includes(q) ||
        item.subproses.toLowerCase().includes(q) ||
        item.lingkupSatker.toLowerCase().includes(q) ||
        item.peristiwaRisiko.toLowerCase().includes(q) ||
        item.deskripsi.toLowerCase().includes(q) ||
        item.penyebabUtama.toLowerCase().includes(q) ||
        item.dampakPotensial.toLowerCase().includes(q) ||
        item.nonMandatoryControls.some(
          (c) =>
            c.nama.toLowerCase().includes(q) ||
            c.buktiDukung.toLowerCase().includes(q)
        )
      );
    });
  }, [riskLibrary, prosesFilter, statusFilter, searchQuery]);

  const handleToggleActive = (kodeRisiko: string) => {
    if (!isPusat) return;
    onUpdateRiskLibrary(
      riskLibrary.map((item) =>
        item.kodeRisiko === kodeRisiko
          ? { ...item, isActive: !item.isActive }
          : item
      )
    );
  };

  const openCreateModal = () => {
    setEditingCode(null);
    setFormError(null);
    setFormDraft({
      kodeRisiko: getNextRiskCode(riskLibrary),
      prosesBisnis: 'Administrasi Perkara',
      subproses: '',
      lingkupSatker: 'Semua Satker',
      peristiwaRisiko: '',
      deskripsi: '',
      penyebabUtama: '',
      dampakPotensial: '',
      nonMandatoryControls: [
        { nama: '', buktiDukung: '' },
        { nama: '', buktiDukung: '' },
        { nama: '', buktiDukung: '' },
      ],
      isActive: true,
    });
    setEditorOpen(true);
  };

  const openEditModal = (item: UnifiedRiskItem) => {
    setEditingCode(item.kodeRisiko);
    setFormError(null);
    setFormDraft({
      ...item,
      nonMandatoryControls: item.nonMandatoryControls.map((c) => ({ ...c })),
    });
    setEditorOpen(true);
  };

  const handleSaveRisk = () => {
    if (!formDraft) return;
    const code = formDraft.kodeRisiko.trim().toUpperCase();
    if (!code || !formDraft.subproses.trim() || !formDraft.peristiwaRisiko.trim()) {
      setFormError('Kode Risiko, Subproses Bisnis, dan Peristiwa Risiko wajib diisi.');
      return;
    }
    if (
      !editingCode &&
      riskLibrary.some((r) => r.kodeRisiko.toUpperCase() === code)
    ) {
      setFormError(`Kode Risiko ${code} sudah terdaftar di Pustaka Risiko.`);
      return;
    }
    const validControls = formDraft.nonMandatoryControls.map((c, idx) => ({
      nama: c.nama.trim() || `Opsi Kontrol Spesifik #${idx + 1}`,
      buktiDukung: c.buktiDukung.trim() || 'Dokumen Bukti Dukung Internal',
    }));

    const normalizedItem: UnifiedRiskItem = {
      ...formDraft,
      kodeRisiko: code,
      subproses: formDraft.subproses.trim(),
      lingkupSatker: formDraft.lingkupSatker.trim() || 'Semua Satker',
      peristiwaRisiko: formDraft.peristiwaRisiko.trim(),
      deskripsi: formDraft.deskripsi.trim() || formDraft.peristiwaRisiko.trim(),
      penyebabUtama: formDraft.penyebabUtama.trim() || 'Faktor sistem dan individu',
      dampakPotensial:
        formDraft.dampakPotensial.trim() ||
        'Penurunan integritas layanan dan kepercayaan publik',
      nonMandatoryControls: validControls,
    };

    if (editingCode) {
      onUpdateRiskLibrary(
        riskLibrary.map((r) =>
          r.kodeRisiko === editingCode ? normalizedItem : r
        )
      );
    } else {
      onUpdateRiskLibrary([...riskLibrary, normalizedItem]);
    }
    setEditorOpen(false);
  };

  const isMatrixLocked = riskMatrix.isLocked ?? true;
  const visibleCompactSlots = queueExpanded
    ? COMPACT_SLOT_SUMMARY
    : COMPACT_SLOT_SUMMARY.slice(0, 4);

  return (
    <div className="space-y-4">
      {!isPusat && (
        <div className="rounded-xl border border-[#f0d79d] bg-[#fffcf2] px-4 py-2.5 text-[12.5px] text-[#785716]">
          Mode <b>{userRole}</b> memiliki akses baca terhadap Bank Data Pustaka
          Risiko &amp; Matriks 5×5. Pengubahan standar matriks atau isi pustaka
          risiko dikelola oleh otoritas <b>Evaluator (UPG Pusat)</b>.
        </div>
      )}

      {/* TOP 2-COLUMN BALANCED GRID: KARTU A (KIRI) & KARTU B (KANAN) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-stretch">
        {/* KARTU A: KONFIGURASI STANDAR & MATRIKS ANALISIS RISIKO 5×5 */}
        <section className="flex flex-col justify-between rounded-xl border border-[#dce5f0] bg-white p-4">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#e8f2fc] text-[11.5px] font-extrabold text-[#1762b5]">
                  A
                </span>
                <h2 className="m-0 text-[14.5px] font-bold text-[#0f294a]">
                  Konfigurasi Standar &amp; Matriks 5×5
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setMatrixModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0B2E59] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0B2E59] transition-colors hover:bg-[#f0f6fc] whitespace-nowrap"
              >
                <Grid3x3 className="h-3.5 w-3.5" />
                <span>Lihat / Kunci Matriks 5×5</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10.5px] font-bold uppercase tracking-wide text-[#52647a]">
                    Batas Pilihan Satker
                  </span>
                  <Lock className="h-3.5 w-3.5 text-[#1762b5]" />
                </div>
                <div className="mt-1 text-[13px] font-extrabold text-[#0f294a]">
                  Minimal 10 Risiko (≥ 10)
                </div>
                <p className="m-0 mt-0.5 text-[11.5px] text-[#64748b]">
                  Tanpa batas atas; tersinkron otomatis ke formulir Satker.
                </p>
              </div>

              <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] p-3">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10.5px] font-bold uppercase tracking-wide text-[#52647a]">
                    Skala Penilaian 5×5
                  </span>
                  {isMatrixLocked ? (
                    <Lock className="h-3.5 w-3.5 text-[#198754]" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5 text-[#d99116]" />
                  )}
                </div>
                <div className="mt-1 text-[13px] font-extrabold text-[#0f294a]">
                  Skor 1–25 ·{' '}
                  <span
                    className={
                      isMatrixLocked ? 'text-[#137a45]' : 'text-[#b45309]'
                    }
                  >
                    {isMatrixLocked ? 'Terkunci' : 'Terbuka'}
                  </span>
                </div>
                <p className="m-0 mt-0.5 text-[11.5px] text-[#64748b]">
                  Rendah (1–4), Moderat (5–9), Tinggi (10–15), Ekstrem (16–25).
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2f7] pt-2.5 text-[12px]">
            <span className="text-[#475569]">
              Ketersediaan Bank Data:{' '}
              <b className="font-mono-num text-[#0f294a]">{activeCount} Aktif</b>{' '}
              <span className="text-[#64748b]">
                / {riskLibrary.length} Total Risiko Terpadu
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#1762b5]">
              Otoritas UPG Pusat
            </span>
          </div>
        </section>

        {/* KARTU B: RINGKASAN ANTREAN KONTROL MANDATORY OTOMATIS */}
        <section className="flex flex-col justify-between rounded-xl border border-[#dce5f0] bg-white p-4">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e8eef5] pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#e8f2fc] text-[11.5px] font-extrabold text-[#1762b5]">
                  B
                </span>
                <h2 className="m-0 text-[14.5px] font-bold text-[#0f294a]">
                  Antrean Kontrol Mandatory Otomatis
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setQueueModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1762b5] transition-colors hover:bg-[#f0f6fc] whitespace-nowrap"
              >
                <ListOrdered className="h-3.5 w-3.5" />
                <span>Detail &amp; Simulasi 10 Slot Mandatory</span>
              </button>
            </div>

            <p className="m-0 mb-2.5 text-[12px] text-[#64748b]">
              Dialokasikan otomatis berdasarkan <b>urutan pilihan risiko satker</b>{' '}
              (Slot 1–10+ mengamankan bobot Program 1, 2, dan 3 tanpa mengulang
              1.1 &amp; 1.2).
            </p>

            <div className="space-y-1.5">
              {visibleCompactSlots.map((item) => (
                <div
                  key={item.slot}
                  className="flex items-center gap-2 rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1.5 text-[11.5px]"
                >
                  <span className="font-mono-num shrink-0 rounded bg-[#0B2E59] px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                    {item.slot}
                  </span>
                  <span className="truncate font-medium text-[#1e293b]">
                    {item.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#edf2f7] pt-2">
            <button
              type="button"
              onClick={() => setQueueExpanded((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-bold text-[#1762b5] hover:underline"
            >
              {queueExpanded ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Ringkas Tampilan (Slot 1–4)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>Lihat Semua Ringkasan (Slot 1–10)</span>
                </>
              )}
            </button>
            <span className="text-[11px] font-medium text-[#64748b]">
              Slot 11+: Rotasi pendalaman Program 2 &amp; 3
            </span>
          </div>
        </section>
      </div>

      {/* KARTU C: BANK DATA PUSTAKA RISIKO TERPADU (58 RISIKO GENERAL LINTAS SATKER) */}
      <section className="rounded-xl border border-[#dce5f0] bg-white p-5 max-md:p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e8eef5] pb-3.5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#e8f2fc] text-[12px] font-extrabold text-[#1762b5]">
              C
            </span>
            <div>
              <h2 className="m-0 text-[15.5px] font-bold text-[#0f294a]">
                Bank Data Pustaka Risiko Terpadu ({riskLibrary.length} Risiko)
              </h2>
              <p className="m-0 mt-0.5 text-[12px] text-[#64748b]">
                Daftar risiko general lintas lingkungan peradilan dilengkapi 3 opsi
                kontrol non-mandatory spesifik per kode.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-[12px] text-[#475569]">
              <Layers className="h-4 w-4 text-[#1762b5]" />
              <span>
                Tampil{' '}
                <b className="font-mono-num text-[#0f294a]">
                  {filteredRisks.length}
                </b>{' '}
                / <b className="font-mono-num">{riskLibrary.length}</b>
              </span>
            </div>

            {isPusat && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 py-2 text-[12.5px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#0d559f] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Risiko ke Pustaka</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar: 4 Proses Bisnis + Status + Live Search */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#dce5f0] bg-[#f8fafc] p-1">
            {(['Semua Proses', ...PROSES_BISNIS_OPTIONS] as ProsesFilter[]).map(
              (proc) => {
                const active = prosesFilter === proc;
                return (
                  <button
                    key={proc}
                    type="button"
                    onClick={() => setProsesFilter(proc)}
                    className={`cursor-pointer rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0B2E59] text-white'
                        : 'text-[#475569] hover:bg-white hover:text-[#0f294a]'
                    }`}
                  >
                    {proc}{' '}
                    <span className="font-mono-num opacity-80">
                      ({prosesCounts[proc] ?? 0})
                    </span>
                  </button>
                );
              }
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
              }
              aria-label="Filter status tayang risiko"
              className="h-[38px] rounded-lg border border-[#cbd5e1] bg-white px-2.5 text-[12px] font-semibold text-[#1e293b]"
            >
              <option value="ALL">Semua Status ({riskLibrary.length})</option>
              <option value="ACTIVE">Aktif Tayang ({activeCount})</option>
              <option value="INACTIVE">
                Nonaktif ({riskLibrary.length - activeCount})
              </option>
            </select>

            <div className="relative min-w-[230px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode (R.22), peristiwa, atau lingkup..."
                className="h-[38px] w-full rounded-lg border border-[#cbd5e1] bg-white pl-9 pr-3 text-[12.5px] text-[#1e293b]"
              />
            </div>
          </div>
        </div>

        {/* Tabel Bank Data 58 Risiko — 100% Fit Inside Container */}
        <div className="w-full overflow-x-auto rounded-xl border border-[#dce5f0]">
          <table className="w-full table-fixed border-collapse max-lg:min-w-[920px]">
            <thead>
              <tr className="bg-[#f1f5f9] text-left text-[11px] font-bold uppercase tracking-wide text-[#475569]">
                <th className="w-[11%] border-b border-[#e2e8f0] px-3 py-3">
                  Kode &amp; Lingkup
                </th>
                <th className="w-[15%] border-b border-[#e2e8f0] px-3 py-3">
                  Proses Bisnis
                </th>
                <th className="w-[22%] border-b border-[#e2e8f0] px-3 py-3">
                  Peristiwa &amp; Deskripsi Risiko
                </th>
                <th className="w-[17%] border-b border-[#e2e8f0] px-3 py-3">
                  Penyebab &amp; Dampak
                </th>
                <th className="w-[21%] border-b border-[#e2e8f0] px-3 py-3">
                  3 Opsi Kontrol Non-Mandatory + Bukti Dukung
                </th>
                <th className="w-[7%] border-b border-[#e2e8f0] px-2 py-3 text-center">
                  Status
                </th>
                <th className="w-[7%] border-b border-[#e2e8f0] px-2 py-3 text-center">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRisks.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-[13px] text-[#64748b]"
                  >
                    Tidak ada risiko yang sesuai dengan filter atau kata kunci{' '}
                    <b>&ldquo;{searchQuery}&rdquo;</b>.
                  </td>
                </tr>
              ) : (
                filteredRisks.map((item) => (
                  <tr
                    key={item.kodeRisiko}
                    className={`align-top transition-colors last:[&>td]:border-b-0 ${
                      item.isActive
                        ? 'bg-white hover:bg-[#f8fbff]'
                        : 'bg-[#f8fafc] opacity-75'
                    }`}
                  >
                    {/* Kolom 1: Kode Risiko + Badge Lingkup Satker */}
                    <td className="border-b border-[#edf2f7] px-3 py-3">
                      <span className="font-mono-num inline-block rounded-md bg-[#0B2E59] px-2 py-0.5 text-[11.5px] font-bold text-white">
                        {item.kodeRisiko}
                      </span>
                      <div className="mt-1.5">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[10.5px] font-semibold leading-tight break-words ${getLingkupBadgeClass(
                            item.lingkupSatker
                          )}`}
                        >
                          {item.lingkupSatker}
                        </span>
                      </div>
                    </td>

                    {/* Kolom 2: Proses Bisnis & Subproses */}
                    <td className="border-b border-[#edf2f7] px-3 py-3 text-[12px] break-words">
                      <div className="font-bold text-[#0f294a]">
                        {item.prosesBisnis}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-[#475569] leading-snug">
                        {item.subproses}
                      </div>
                    </td>

                    {/* Kolom 3: Peristiwa & Deskripsi Risiko */}
                    <td className="border-b border-[#edf2f7] px-3 py-3 text-[12px] break-words">
                      <div className="font-bold text-[#0f294a] leading-snug">
                        {item.peristiwaRisiko}
                      </div>
                      <p className="m-0 mt-1 text-[11.5px] text-[#64748b] leading-snug">
                        {item.deskripsi}
                      </p>
                    </td>

                    {/* Kolom 4: Penyebab Utama & Dampak Potensial */}
                    <td className="border-b border-[#edf2f7] px-3 py-3 text-[11.5px] break-words">
                      <div>
                        <span className="font-bold text-[#334155]">Penyebab:</span>{' '}
                        <span className="text-[#475569]">{item.penyebabUtama}</span>
                      </div>
                      <div className="mt-1.5">
                        <span className="font-bold text-[#9b1c24]">Dampak:</span>{' '}
                        <span className="text-[#475569]">{item.dampakPotensial}</span>
                      </div>
                    </td>

                    {/* Kolom 5: 3 Opsi Kontrol Non-Mandatory + Bukti Dukung */}
                    <td className="border-b border-[#edf2f7] px-3 py-3 text-[11px] break-words">
                      <ol className="m-0 list-decimal space-y-1.5 pl-4 text-[#1e293b]">
                        {item.nonMandatoryControls.map((ctrl, idx) => (
                          <li key={idx} className="leading-snug">
                            <div className="font-semibold text-[#0f294a]">
                              {ctrl.nama}
                            </div>
                            <div className="text-[10.5px] text-[#137a45]">
                              Bukti: {ctrl.buktiDukung}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </td>

                    {/* Kolom 6: Status Tayang (Aktif/Nonaktif) */}
                    <td className="border-b border-[#edf2f7] px-2 py-3 text-center">
                      <button
                        type="button"
                        disabled={!isPusat}
                        onClick={() => handleToggleActive(item.kodeRisiko)}
                        aria-label={`Ubah status tayang ${item.kodeRisiko}`}
                        className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                          item.isActive
                            ? 'border-[#b7e2cb] bg-[#e3f5eb] text-[#137a45]'
                            : 'border-[#cbd5e1] bg-[#f1f5f9] text-[#64748b]'
                        } ${isPusat ? 'cursor-pointer hover:opacity-85' : 'cursor-not-allowed'}`}
                      >
                        {item.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>

                    {/* Kolom 7: Tombol Edit */}
                    <td className="border-b border-[#edf2f7] px-2 py-3 text-center">
                      <button
                        type="button"
                        disabled={!isPusat}
                        onClick={() => openEditModal(item)}
                        title={`Edit ${item.kodeRisiko}`}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#cbd5e1] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#0f294a] transition-colors hover:bg-[#f1f5f9] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span className="max-xl:hidden">Edit</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Detail & Simulasi 10 Slot Antrean Kontrol Mandatory */}
      <Modal
        open={queueModalOpen}
        title="Detail & Simulasi Skema Antrean Kontrol Mandatory Otomatis (Slot 1–10+)"
        onClose={() => setQueueModalOpen(false)}
        showFooter={false}
      >
        <div className="space-y-4 text-[13px] text-[#1e293b]">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#cfe0f5] bg-[#f4f8fe] px-4 py-3">
            <p className="m-0 max-w-[540px] text-[12px] text-[#0f294a]">
              Kontrol Mandatory <b>tidak dikunci mati ke kode risiko tertentu</b>,
              melainkan dialokasikan otomatis berdasarkan{' '}
              <b>urutan pilihan risiko satker</b> agar 10 risiko minimum langsung
              mengamankan bobot Program 1, 2, dan 3.
            </p>
            <div className="flex items-center gap-1 rounded-lg border border-[#cbd5e1] bg-white p-1">
              {(['UPG Tingkat 1/3', 'UPG Tingkat 2'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setQueuePreviewLevel(lvl)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap ${
                    queuePreviewLevel === lvl
                      ? 'bg-[#0B2E59] text-white'
                      : 'text-[#475569] hover:text-[#0f294a]'
                  }`}
                >
                  {lvl === 'UPG Tingkat 2'
                    ? 'Simulasi UPG Tk. II'
                    : 'Simulasi UPG Tk. I / III'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-md:grid-cols-1">
            {PRIORITY_QUEUE_SCHEMA.map((slot) => {
              const visibleControls = slot.controls.filter(
                (c) => !c.tk2Only || queuePreviewLevel === 'UPG Tingkat 2'
              );
              return (
                <div
                  key={slot.slotLabel}
                  className="flex flex-col justify-between rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num rounded-md bg-[#0B2E59] px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                        {slot.slotLabel}
                      </span>
                      <span className="text-[12px] font-bold text-[#0f294a]">
                        {slot.title}
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-[#1762b5] whitespace-nowrap">
                      {slot.totalWeightLabel}
                    </span>
                  </div>

                  <ul className="mt-2.5 mb-0 list-none space-y-1.5 pl-0">
                    {visibleControls.map((ctrl) => (
                      <li
                        key={ctrl.code}
                        className="flex items-start justify-between gap-2 text-[11.5px] text-[#334155]"
                      >
                        <span className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#198754]" />
                          <span>
                            <b className="font-mono-num text-[#0f294a]">
                              {ctrl.code}
                            </b>{' '}
                            {ctrl.name}
                          </span>
                        </span>
                        <span className="font-mono-num shrink-0 font-semibold text-[#137a45]">
                          {ctrl.weightLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#cbd5e1] bg-[#f1f5f9] px-4 py-3 text-[12px] text-[#1e293b]">
            <div className="flex items-center gap-2">
              <span className="font-mono-num rounded-md bg-[#475569] px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap">
                Pilihan Ke-11 dst.
              </span>
              <span>
                <b>Rotasi Kontekstual Pendalaman Sosialisasi / Diseminasi</b> —
                tanpa mengulang 1.1 &amp; 1.2.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setQueueModalOpen(false)}
              className="cursor-pointer rounded-lg border border-[#0B2E59] bg-[#0B2E59] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#134e94]"
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Matriks 5x5 */}
      <RiskMatrixConfigModal
        open={matrixModalOpen}
        config={riskMatrix}
        canEdit={isPusat}
        onClose={() => setMatrixModalOpen(false)}
        onSave={onSaveRiskMatrix}
      />

      {/* Modal Tambah / Edit Risiko Pustaka */}
      <Modal
        open={editorOpen}
        title={
          editingCode
            ? `Edit Risiko Pustaka (${editingCode})`
            : 'Tambah Risiko Baru ke Pustaka Risiko Terpadu'
        }
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveRisk}
        saveLabel={editingCode ? 'Simpan Perubahan' : 'Tambahkan ke Pustaka'}
      >
        {formDraft && (
          <div className="space-y-3.5 text-[13px] text-[#1e293b]">
            {/* Kotak Catatan Info Biru Muda di Bagian Atas */}
            <div className="flex items-start gap-2.5 rounded-xl border border-[#b6d4fe] bg-[#e7f1ff] px-3.5 py-3 text-[12.5px] text-[#084298]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0d6efd]" />
              <div>
                <b>Info Sistem:</b> Kontrol Mandatory (Program 1–3) dialokasikan
                otomatis oleh sistem berdasarkan urutan pilihan risiko satker
                (Slot 1 s.d. 10+). Silakan lengkapi detail risiko dan 3 opsi
                Kontrol Non-Mandatory di bawah ini.
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border border-[#f5c2c7] bg-[#fde8e8] px-3 py-2 text-[12px] font-semibold text-[#9b1c24]">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-bold text-[#475569]">
                  Kode Risiko
                </label>
                <input
                  type="text"
                  disabled={Boolean(editingCode)}
                  value={formDraft.kodeRisiko}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, kodeRisiko: e.target.value })
                  }
                  placeholder="R.59"
                  className="font-mono-num rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px] font-bold disabled:bg-[#f1f5f9]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-bold text-[#475569]">
                  Proses Bisnis
                </label>
                <select
                  value={formDraft.prosesBisnis}
                  onChange={(e) =>
                    setFormDraft({
                      ...formDraft,
                      prosesBisnis: e.target.value as ProsesBisnisCategory,
                    })
                  }
                  className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
                >
                  {PROSES_BISNIS_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-bold text-[#475569]">
                  Lingkup Satker
                </label>
                <input
                  type="text"
                  value={formDraft.lingkupSatker}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, lingkupSatker: e.target.value })
                  }
                  placeholder="Semua Satker / Pidana / TUN / Niaga"
                  className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-bold text-[#475569]">
                Subproses Bisnis
              </label>
              <input
                type="text"
                value={formDraft.subproses}
                onChange={(e) =>
                  setFormDraft({ ...formDraft, subproses: e.target.value })
                }
                placeholder="Contoh: Pengelolaan Layanan Persidangan Elektronik"
                className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-bold text-[#475569]">
                Peristiwa Risiko
              </label>
              <textarea
                rows={2}
                value={formDraft.peristiwaRisiko}
                onChange={(e) =>
                  setFormDraft({ ...formDraft, peristiwaRisiko: e.target.value })
                }
                placeholder="Uraian singkat peristiwa risiko gratifikasi..."
                className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[12px] font-bold text-[#475569]">
                Deskripsi Lengkap
              </label>
              <textarea
                rows={2}
                value={formDraft.deskripsi}
                onChange={(e) =>
                  setFormDraft({ ...formDraft, deskripsi: e.target.value })
                }
                placeholder="Penjelasan modus atau konteks kejadian..."
                className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-bold text-[#475569]">
                  Penyebab Utama
                </label>
                <textarea
                  rows={2}
                  value={formDraft.penyebabUtama}
                  onChange={(e) =>
                    setFormDraft({ ...formDraft, penyebabUtama: e.target.value })
                  }
                  className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[12px] font-bold text-[#475569]">
                  Dampak Potensial
                </label>
                <textarea
                  rows={2}
                  value={formDraft.dampakPotensial}
                  onChange={(e) =>
                    setFormDraft({
                      ...formDraft,
                      dampakPotensial: e.target.value,
                    })
                  }
                  className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#dce5f0] bg-[#f8fafc] p-3.5 space-y-2.5">
              <div className="text-[12px] font-bold text-[#0f294a]">
                3 Opsi Kontrol Non-Mandatory (Spesifik + Bukti Dukung)
              </div>
              {formDraft.nonMandatoryControls.map((ctrl, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 gap-2.5 max-sm:grid-cols-1"
                >
                  <input
                    type="text"
                    value={ctrl.nama}
                    onChange={(e) => {
                      const next = [...formDraft.nonMandatoryControls];
                      next[idx] = { ...next[idx], nama: e.target.value };
                      setFormDraft({ ...formDraft, nonMandatoryControls: next });
                    }}
                    placeholder={`Nama Opsi Kontrol #${idx + 1}`}
                    className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12.5px]"
                  />
                  <input
                    type="text"
                    value={ctrl.buktiDukung}
                    onChange={(e) => {
                      const next = [...formDraft.nonMandatoryControls];
                      next[idx] = { ...next[idx], buktiDukung: e.target.value };
                      setFormDraft({ ...formDraft, nonMandatoryControls: next });
                    }}
                    placeholder={`Bukti Dukung #${idx + 1}`}
                    className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[12.5px]"
                  />
                </div>
              ))}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-[#0f294a]">
              <input
                type="checkbox"
                checked={formDraft.isActive}
                onChange={(e) =>
                  setFormDraft({ ...formDraft, isActive: e.target.checked })
                }
                className="h-4 w-4 accent-[#1762b5]"
              />
              <span>Aktifkan risiko ini pada formulir Penilaian Risiko Satker</span>
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
