import React, { useId } from 'react';
import { AlertTriangle, Info, X } from 'lucide-react';
import { useDialog } from './useDialog';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

const TONES = {
  danger: { icon: AlertTriangle, iconCls: 'bg-red-50 text-red-600', button: 'bg-red-600 hover:bg-red-700' },
  warning: { icon: AlertTriangle, iconCls: 'bg-amber-50 text-amber-600', button: 'bg-amber-600 hover:bg-amber-700' },
  info: { icon: Info, iconCls: 'bg-primary-50 text-primary-600', button: 'bg-primary-600 hover:bg-primary-700' },
};

/** "Are you sure?" before an action: Esc / backdrop / cancel close it, the safe button has focus */
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'تأكيد العملية',
  message,
  confirmText = 'تأكيد',
  cancelText = 'إلغاء',
  type = 'danger',
  isLoading = false,
}) => {
  const titleId = useId();
  const close = () => !isLoading && onClose();
  const panelRef = useDialog<HTMLDivElement>(isOpen, close);
  if (!isOpen) return null;
  const tone = TONES[type] ?? TONES.danger;
  const Icon = tone.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={e => e.target === e.currentTarget && close()}>
      <div ref={panelRef} role="alertdialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="w-full max-w-md rounded-2xl bg-white shadow-xl outline-none">
        <div className="flex items-start gap-3 px-6 pb-2 pt-5">
          <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${tone.iconCls}`}>
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <h2 id={titleId} className="text-lg font-semibold text-gray-900">
              {title}
            </h2>
            <div className="mt-2 text-sm leading-relaxed text-gray-700">{message}</div>
          </div>
          <button type="button" onClick={close} disabled={isLoading} aria-label="إغلاق" className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex justify-end gap-2 px-6 pb-5 pt-4">
          <button
            type="button"
            data-autofocus
            onClick={close}
            disabled={isLoading}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:opacity-50 ${tone.button}`}
          >
            {isLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {isLoading ? 'جاري المعالجة...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
