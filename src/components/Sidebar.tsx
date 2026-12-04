import { useState } from 'react';
import {
  BookOpenCheck,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PageId, UserRole } from '../types/upg';

interface SidebarProps {
  activePage: PageId;
  userRole: UserRole;
  onNavigate: (page: PageId) => void;
}

export function Sidebar({
  activePage,
  userRole,
  onNavigate,
}: SidebarProps) {
  const [ppgOpen, setPpgOpen] = useState(true);
  const isPusatEvaluator = userRole === 'Evaluator (UPG Pusat)';
  const isUpg2Evaluator = userRole === 'Evaluator (UPG Tingkat 2)';

  const isPpgActive =
    activePage === 'ppg-pustaka' ||
    activePage === 'ppg-risiko' ||
    activePage === 'ppg-dashboard' ||
    activePage === 'ppg-evaluasi' ||
    activePage === 'ppg-monev' ||
    activePage === 'ppg-laporan';

  const navBtnClass = (isActive: boolean) =>
    `w-full px-3.5 py-2.5 rounded-lg max-md:w-auto max-md:min-w-max max-md:px-3 max-md:py-2.5 text-left font-semibold text-[13.5px] cursor-pointer flex items-center gap-3 transition-colors duration-150 whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
        : 'bg-transparent text-white/85 hover:bg-white/10 hover:text-white'
    }`;

  const subBtnClass = (isActive: boolean) =>
    `w-full pl-8 pr-3 py-2 rounded-lg max-md:w-auto max-md:min-w-max max-md:px-3 max-md:py-2 text-left text-[13px] cursor-pointer flex items-center gap-2.5 transition-colors duration-150 whitespace-nowrap shrink-0 ${
      isActive
        ? 'bg-[#1762b5] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
        : 'bg-transparent text-[#dceafc] font-medium hover:bg-white/10 hover:text-white'
    }`;

  return (
    <aside className="w-[268px] max-lg:w-[238px] max-md:w-full bg-[#0B2E59] text-white shrink-0 flex flex-col border-r border-[#082244]">
      {/* Brand Block */}
      <div className="h-[92px] max-md:h-[72px] bg-white text-[#0B2E59] flex items-center px-5 max-md:px-4 gap-3 border-b border-[#dce5f0]">
        <div
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1762b5] to-[#0B2E59] text-[24px] font-black tracking-tighter text-white shadow-sm select-none"
          aria-hidden="true"
        >
          W
        </div>
        <div className="min-w-0">
          <div className="font-extrabold text-[15.5px] tracking-tight text-[#0B2E59] leading-tight">
            WASTITAMA
          </div>
          <small className="block text-[9.5px] font-bold leading-[1.35] text-[#475569] tracking-[0.25px] mt-0.5">
            BADAN PENGAWASAN
            <br />
            MAHKAMAH AGUNG RI
          </small>
        </div>
      </div>

      {/* Navigation */}
      <nav
        className="flex-1 p-3 space-y-1 max-md:p-2 max-md:space-y-0 max-md:gap-1 max-md:flex max-md:overflow-x-auto"
        aria-label="Menu utama"
      >
        {/* 1. Pengawasan Reguler */}
        <button
          type="button"
          onClick={() => onNavigate('pengawasan-reguler')}
          className={navBtnClass(activePage === 'pengawasan-reguler')}
        >
          <FileSearch className="h-4 w-4 shrink-0 opacity-90" />
          <span>Pengawasan Reguler</span>
        </button>

        {/* 2. Audit Kinerja */}
        <button
          type="button"
          onClick={() => onNavigate('audit-kinerja')}
          className={navBtnClass(activePage === 'audit-kinerja')}
        >
          <ClipboardCheck className="h-4 w-4 shrink-0 opacity-90" />
          <span>Audit Kinerja</span>
        </button>

        {/* 3. PPG (Pengendalian Gratifikasi) */}
        <div className="pt-1 max-md:pt-0 max-md:flex max-md:items-center max-md:gap-1">
          <button
            type="button"
            onClick={() => setPpgOpen((prev) => !prev)}
            aria-expanded={ppgOpen}
            className={`${navBtnClass(isPpgActive)} justify-between`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <ShieldCheck className="h-4 w-4 shrink-0 opacity-90" />
              <span className="truncate">PPG</span>
            </span>
            <span className="max-md:hidden opacity-80">
              {ppgOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </span>
          </button>

          {ppgOpen && (
            <div className="mt-1 space-y-0.5 rounded-xl bg-black/20 p-1.5 max-md:mt-0 max-md:bg-transparent max-md:p-0 max-md:flex max-md:items-center max-md:gap-1">
              <div className="max-md:hidden px-2.5 py-1 text-[10px] tracking-[0.5px] text-[#bfd8f8] uppercase font-semibold">
                Pengendalian Gratifikasi
              </div>

              {isPusatEvaluator ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-pustaka')}
                    className={subBtnClass(activePage === 'ppg-pustaka')}
                  >
                    <BookOpenCheck className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Pustaka &amp; Pengaturan Risiko</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-dashboard')}
                    className={subBtnClass(activePage === 'ppg-dashboard')}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Dashboard PPG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-evaluasi')}
                    className={subBtnClass(activePage === 'ppg-evaluasi')}
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Evaluasi PPG</span>
                  </button>
                </>
              ) : isUpg2Evaluator ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-risiko')}
                    className={subBtnClass(activePage === 'ppg-risiko')}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Penilaian Risiko Gratifikasi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-dashboard')}
                    className={subBtnClass(activePage === 'ppg-dashboard')}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Dashboard PPG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-monev')}
                    className={subBtnClass(activePage === 'ppg-monev')}
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Monev PPG</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-risiko')}
                    className={subBtnClass(activePage === 'ppg-risiko')}
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Penilaian Risiko Gratifikasi</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-dashboard')}
                    className={subBtnClass(activePage === 'ppg-dashboard')}
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Dashboard PPG</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ppg-laporan')}
                    className={subBtnClass(activePage === 'ppg-laporan')}
                  >
                    <FileCheck2 className="h-3.5 w-3.5 shrink-0 opacity-90" />
                    <span>Laporan Hasil PPG</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </nav>
    </aside>
  );
}
