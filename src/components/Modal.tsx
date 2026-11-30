import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
  showFooter?: boolean;
  children: React.ReactNode;
}

export function Modal({
  open,
  title,
  onClose,
  onSave,
  saveLabel = 'Simpan',
  showFooter = true,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f243e]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[700px] max-h-[90vh] overflow-auto rounded-xl border border-[#dce5f0] bg-white shadow-[0_24px_60px_rgba(15,36,62,0.28)]">
        <div className="flex items-center justify-between border-b border-[#e5ecf4] px-5 py-4">
          <h2 id="modal-title" className="text-[15.5px] font-bold text-[#0f294a] m-0">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f294a] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">{children}</div>

        {showFooter && (
          <div className="flex justify-end gap-2.5 border-t border-[#e5ecf4] bg-[#f8fafc] px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#cbd5e1] bg-white px-4 py-2 text-[13px] font-semibold text-[#475569] hover:bg-[#f1f5f9] transition-colors cursor-pointer whitespace-nowrap"
            >
              Batal
            </button>
            {onSave && (
              <button
                type="button"
                onClick={onSave}
                className="rounded-lg border border-[#1762b5] bg-[#1762b5] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0d559f] transition-colors cursor-pointer whitespace-nowrap"
              >
                {saveLabel}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
