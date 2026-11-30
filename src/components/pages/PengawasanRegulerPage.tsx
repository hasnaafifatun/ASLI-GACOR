import { useState } from 'react';
import {
  ArrowLeft,
  FileText,
  ListChecks,
  Monitor,
  Printer,
  Search,
  Upload,
} from 'lucide-react';
import { PageId, PengawasanRegulerItem } from '../../types/upg';
import { Modal } from '../Modal';

interface PengawasanRegulerPageProps {
  items: PengawasanRegulerItem[];
  onUpdateItem: (item: PengawasanRegulerItem) => void;
  onNavigate: (page: PageId) => void;
}

type ActionModalType =
  | 'monitoringZI'
  | 'kendaliMutu'
  | 'tanggapanAuditee'
  | 'lhpBab2'
  | 'uploadLaporan'
  | 'previewLaporan';

const ACTION_TITLES: Record<ActionModalType, string> = {
  monitoringZI: 'Monitoring Zona Integritas (ZI)',
  kendaliMutu: 'Kendali Mutu Pengawasan Reguler',
  tanggapanAuditee: 'Tanggapan Auditee',
  lhpBab2: 'Cetak LHP BAB II',
  uploadLaporan: 'Unggah Dokumen Laporan PDF',
  previewLaporan: 'Pratinjau Dokumen Laporan',
};

export function PengawasanRegulerPage({
  items,
  onUpdateItem,
  onNavigate,
}: PengawasanRegulerPageProps) {
  const [entriesPerPage, setEntriesPerPage] = useState<number>(10);
  const [search, setSearch] = useState('');
  const [activeModal, setActiveModal] = useState<{
    item: PengawasanRegulerItem;
    type: ActionModalType;
  } | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [fileDraft, setFileDraft] = useState('');

  const q = search.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      !q ||
      item.namaObrik.toLowerCase().includes(q) ||
      item.tanggalPelaksanaanST.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q)
  );
  const displayed = filtered.slice(0, entriesPerPage);

  const openActionModal = (
    item: PengawasanRegulerItem,
    type: ActionModalType
  ) => {
    setActiveModal({ item, type });
    if (type === 'monitoringZI') setTextDraft(item.monitoringZI);
    else if (type === 'kendaliMutu') setTextDraft(item.kendaliMutu);
    else if (type === 'tanggapanAuditee') setTextDraft(item.tanggapanAuditee);
    else if (type === 'lhpBab2') setTextDraft(item.lhpBab2);
    else if (type === 'uploadLaporan') setFileDraft(item.laporanPdf || '');
  };

  const handleSaveModal = () => {
    if (!activeModal) return;
    const { item, type } = activeModal;
    const updated = { ...item };
    if (type === 'monitoringZI') updated.monitoringZI = textDraft;
    else if (type === 'kendaliMutu') updated.kendaliMutu = textDraft;
    else if (type === 'tanggapanAuditee') updated.tanggapanAuditee = textDraft;
    else if (type === 'lhpBab2') updated.lhpBab2 = textDraft;
    else if (type === 'uploadLaporan') {
      updated.laporanPdf = fileDraft.trim() || `LHP_${item.namaObrik.replace(/\s+/g, '_')}.pdf`;
    }
    onUpdateItem(updated);
    setActiveModal(null);
  };

  const handleDeleteLaporan = (item: PengawasanRegulerItem) => {
    onUpdateItem({ ...item, laporanPdf: null });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#dce5f0] bg-white shadow-[0_1px_4px_rgba(15,41,74,0.05)]">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#0c4a8c] via-[#1257a4] to-[#1762b5] px-5 py-4 text-white">
        <h2 className="m-0 text-[16px] font-bold tracking-tight text-white">
          Daftar Obrik &gt; Pengawasan Reguler
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('ppg-dashboard')}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-white/15 px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-white/25"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali</span>
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5ecf4] bg-[#f8fafc] px-5 py-3 text-[13px] text-[#475569]">
        <div className="flex items-center gap-2">
          <span>Tampilkan</span>
          <select
            value={entriesPerPage}
            onChange={(e) => setEntriesPerPage(Number(e.target.value))}
            className="rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 text-[13px] font-semibold text-[#0f294a] focus:border-[#1762b5] focus:outline-none"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>entri</span>
        </div>

        <label className="relative flex items-center text-[13px] text-[#475569]">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#94a3b8]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari obrik, tanggal ST, status..."
            aria-label="Cari pengawasan reguler"
            className="w-[240px] max-sm:w-full rounded-lg border border-[#cbd5e1] bg-white py-1.5 pl-8.5 pr-3 text-[13px] text-[#0f294a] placeholder:text-[#94a3b8] focus:border-[#1762b5] focus:outline-none"
          />
        </label>
      </div>

      {/* Table */}
      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[820px] border-collapse overflow-hidden rounded-lg border border-[#e2e8f0]">
          <thead>
            <tr className="bg-[#f1f5f9] text-[#334155]">
              <th className="w-[56px] border-b border-r border-[#e2e8f0] px-3 py-3 text-center text-[12px] font-bold uppercase tracking-wide">
                No
              </th>
              <th className="border-b border-r border-[#e2e8f0] px-4 py-3 text-left text-[12px] font-bold uppercase tracking-wide">
                Nama Obrik
              </th>
              <th className="border-b border-r border-[#e2e8f0] px-3 py-3 text-center text-[12px] font-bold uppercase tracking-wide">
                Tanggal Pelaksanaan ST
              </th>
              <th className="border-b border-r border-[#e2e8f0] px-3 py-3 text-center text-[12px] font-bold uppercase tracking-wide">
                Status
              </th>
              <th className="w-[140px] border-b border-r border-[#e2e8f0] px-3 py-3 text-center text-[12px] font-bold uppercase tracking-wide">
                Laporan
              </th>
              <th className="w-[195px] border-b border-[#e2e8f0] px-3 py-3 text-center text-[12px] font-bold uppercase tracking-wide">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {displayed.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-[13px] text-[#64748b]"
                >
                  Tidak ada data obrik yang sesuai pencarian.
                </td>
              </tr>
            ) : (
              displayed.map((item, idx) => (
                <tr key={item.id} className="transition-colors hover:bg-[#f8fbff]">
                  <td className="border-r border-[#e2e8f0] px-3 py-3.5 text-center text-[13px] tabular-nums text-[#475569]">
                    {idx + 1}
                  </td>
                  <td className="border-r border-[#e2e8f0] px-4 py-3.5 text-[13.5px] font-bold text-[#0f294a]">
                    {item.namaObrik}
                  </td>
                  <td className="border-r border-[#e2e8f0] px-3 py-3.5 text-center text-[13px] text-[#334155]">
                    {item.tanggalPelaksanaanST}
                  </td>
                  <td className="border-r border-[#e2e8f0] px-3 py-3.5 text-center text-[13px] font-medium text-[#334155]">
                    {item.status}
                  </td>
                  <td className="border-r border-[#e2e8f0] px-3 py-3.5 text-center text-[12px]">
                    {item.laporanPdf ? (
                      <div className="flex flex-col items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openActionModal(item, 'previewLaporan')}
                          className="inline-flex cursor-pointer flex-col items-center gap-0.5 text-[#198754] transition-opacity hover:opacity-80"
                          title={item.laporanPdf}
                        >
                          <div className="flex h-9 w-8 items-center justify-center rounded-md border border-[#84d1a3] bg-[#eaf8f0] text-[9.5px] font-extrabold text-[#156936] shadow-2xs">
                            PDF
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLaporan(item)}
                          className="cursor-pointer border-0 bg-transparent p-0 text-[11.5px] font-medium text-[#64748b] hover:text-[#dc3545] hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openActionModal(item, 'uploadLaporan')}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1762b5] px-3 py-2 text-[11px] font-bold uppercase text-white transition-colors hover:bg-[#0d559f]"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Unggah</span>
                      </button>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => openActionModal(item, 'monitoringZI')}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#9ec9ee] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#0b6ec2] transition-colors hover:bg-[#eef6fd]"
                      >
                        <Monitor className="h-3.5 w-3.5" />
                        <span>Monitoring ZI</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openActionModal(item, 'kendaliMutu')}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#d4a5e4] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#7b1fa2] transition-colors hover:bg-[#f9effb]"
                      >
                        <ListChecks className="h-3.5 w-3.5" />
                        <span>Kendali Mutu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openActionModal(item, 'tanggapanAuditee')}
                        className="flex w-full cursor-pointer items-center justify-center rounded-md border border-[#a3d9ae] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#1e7e34] transition-colors hover:bg-[#effaf1]"
                      >
                        Tanggapan Auditee
                      </button>
                      <button
                        type="button"
                        onClick={() => openActionModal(item, 'lhpBab2')}
                        className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#f1a9a7] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#c62828] transition-colors hover:bg-[#fdeeee]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Cetak LHP BAB II</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Aksi Pengawasan Reguler */}
      <Modal
        open={activeModal !== null}
        title={
          activeModal
            ? `${ACTION_TITLES[activeModal.type]} — ${activeModal.item.namaObrik}`
            : ''
        }
        onClose={() => setActiveModal(null)}
        onSave={
          activeModal && activeModal.type !== 'previewLaporan'
            ? handleSaveModal
            : undefined
        }
        saveLabel={
          activeModal?.type === 'lhpBab2' ? 'Simpan & Cetak' : 'Simpan'
        }
        showFooter={activeModal?.type !== 'previewLaporan'}
      >
        {activeModal && activeModal.type === 'previewLaporan' && (
          <div className="space-y-3 text-[13px] text-[#243247]">
            <div className="flex items-center gap-3 rounded border border-[#dce3eb] bg-[#f7faff] p-3">
              <FileText className="h-6 w-6 text-[#198754]" />
              <div>
                <div className="font-bold">{activeModal.item.laporanPdf}</div>
                <div className="text-[11px] text-[#718096]">
                  Obrik: {activeModal.item.namaObrik} · Tanggal ST:{' '}
                  {activeModal.item.tanggalPelaksanaanST}
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="cursor-pointer rounded border border-[#1762b5] bg-[#1762b5] px-4 py-1.5 text-[13px] font-semibold text-white"
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {activeModal && activeModal.type === 'uploadLaporan' && (
          <div className="space-y-3 text-[13px]">
            <label className="block text-[12px] font-bold text-[#536477]">
              Nama File / Tautan Dokumen Laporan PDF
            </label>
            <input
              type="text"
              value={fileDraft}
              onChange={(e) => setFileDraft(e.target.value)}
              placeholder="Contoh: LHP_Pengawasan_Reguler_2026.pdf"
              className="w-full rounded border border-[#cfd9e4] px-3 py-2 text-[13px]"
            />
          </div>
        )}

        {activeModal &&
          activeModal.type !== 'previewLaporan' &&
          activeModal.type !== 'uploadLaporan' && (
            <div className="space-y-3 text-[13px]">
              <div className="rounded bg-[#f4f7fa] px-3 py-2 text-[12px] text-[#52647a]">
                Tanggal Pelaksanaan ST:{' '}
                <b>{activeModal.item.tanggalPelaksanaanST}</b> · Status:{' '}
                <b>{activeModal.item.status}</b>
              </div>
              <label className="block text-[12px] font-bold text-[#536477]">
                Catatan / Isian {ACTION_TITLES[activeModal.type]}
              </label>
              <textarea
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                placeholder={`Masukkan catatan ${ACTION_TITLES[activeModal.type]}...`}
                className="min-h-[110px] w-full resize-y rounded border border-[#cfd9e4] p-2.5 text-[13px] text-[#243247]"
              />
              {activeModal.type === 'lhpBab2' && (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#08a9c4] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0796b0] hover:bg-[#f0fbfd]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Buka Dialog Cetak LHP BAB II</span>
                </button>
              )}
            </div>
          )}
      </Modal>
    </div>
  );
}
