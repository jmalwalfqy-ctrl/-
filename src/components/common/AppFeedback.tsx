import React, { Component, createContext, useCallback, useContext, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Inbox,
  Info,
  Loader2,
  ShieldAlert,
  WifiOff,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/ui/Primitives';

/* =========================================================================
   Error Boundary
   ========================================================================= */
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-surface border border-edge rounded-3xl p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-[var(--state-danger)] mx-auto" />
            <h2 className="text-xl font-bold text-ink">حدث خطأ غير متوقع</h2>
            <p className="text-sm text-ink-secondary leading-relaxed">
              واجهت الواجهة مشكلة أثناء العرض. يمكنك إعادة المحاولة لتحديث الصفحة.
            </p>
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
            >
              إعادة تحميل الصفحة
            </Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/* =========================================================================
   Toast Notifications
   ========================================================================= */
export type ToastTone = 'success' | 'error' | 'warning' | 'info';

interface ToastEntry {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const showToast = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-6 start-1/2 -translate-x-1/2 lg:translate-x-0 lg:start-6 z-[70] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => {
          const icon =
            toast.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--state-success)] shrink-0" />
            ) : toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-[var(--state-danger)] shrink-0" />
            ) : toast.tone === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-[var(--state-warning)] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-primary-text shrink-0" />
            );
          return (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-surface text-ink border border-edge-strong shadow-[var(--shadow-elevated)] text-sm font-medium"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {icon}
                <span className="leading-snug">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="text-ink-muted hover:text-ink p-1 shrink-0 cursor-pointer"
                aria-label="إغلاق التنبيه"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

/* =========================================================================
   Confirm Dialog (Replaces window.confirm)
   ========================================================================= */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md bg-surface border border-edge rounded-3xl p-6 space-y-4 shadow-[var(--shadow-elevated)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <p className="text-sm text-ink-secondary leading-relaxed">{message}</p>
        </div>
        {children}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            size="sm"
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   Standard State Panels (Loading, Empty, Error, Unauthorized, Offline)
   ========================================================================= */
export function StatePanel({
  kind,
  title,
  description,
  actionLabel,
  onAction,
}: {
  kind: 'loading' | 'empty' | 'error' | 'unauthorized' | 'offline';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const icon =
    kind === 'loading' ? (
      <Loader2 className="w-8 h-8 text-primary-text animate-spin" />
    ) : kind === 'empty' ? (
      <Inbox className="w-8 h-8 text-ink-muted" />
    ) : kind === 'unauthorized' ? (
      <ShieldAlert className="w-8 h-8 text-[var(--state-danger)]" />
    ) : kind === 'offline' ? (
      <WifiOff className="w-8 h-8 text-[var(--state-warning)]" />
    ) : (
      <AlertCircle className="w-8 h-8 text-[var(--state-danger)]" />
    );

  return (
    <div className="bg-surface border border-edge rounded-3xl px-6 py-12 text-center flex flex-col items-center gap-3">
      <div className="w-16 h-16 rounded-2xl bg-surface-subtle flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-lg font-bold text-ink">{title}</h3>
        {description && (
          <p className="text-sm text-ink-secondary leading-relaxed">{description}</p>
        )}
      </div>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
