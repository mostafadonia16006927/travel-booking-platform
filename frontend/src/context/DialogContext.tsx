'use client';

import { createContext, useCallback, useContext, useRef, useState, ReactNode } from 'react';

interface DialogOptions {
  title?: string;
  confirmLabel?: string;
  danger?: boolean;
  placeholder?: string;
}

interface DialogState extends DialogOptions {
  kind: 'confirm' | 'prompt';
  message: string;
}

interface DialogContextType {
  confirmDialog: (message: string, options?: DialogOptions) => Promise<boolean>;
  promptDialog: (message: string, options?: DialogOptions) => Promise<string | null>;
}

const DialogContext = createContext<DialogContextType | undefined>(undefined);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [value, setValue] = useState('');
  const resolver = useRef<((result: boolean | string | null) => void) | null>(null);

  const open = useCallback(
    (state: DialogState) =>
      new Promise<boolean | string | null>((resolve) => {
        resolver.current = resolve;
        setValue('');
        setDialog(state);
      }),
    [],
  );

  const confirmDialog = useCallback(
    (message: string, options: DialogOptions = {}) =>
      open({ kind: 'confirm', message, ...options }) as Promise<boolean>,
    [open],
  );

  const promptDialog = useCallback(
    (message: string, options: DialogOptions = {}) =>
      open({ kind: 'prompt', message, ...options }) as Promise<string | null>,
    [open],
  );

  const close = (result: boolean | string | null) => {
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
  };

  const cancel = () => close(dialog?.kind === 'confirm' ? false : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dialog?.kind === 'prompt') {
      if (!value.trim()) return;
      close(value.trim());
    } else {
      close(true);
    }
  };

  return (
    <DialogContext.Provider value={{ confirmDialog, promptDialog }}>
      {children}
      {dialog && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 px-4"
          onKeyDown={(e) => e.key === 'Escape' && cancel()}
          onClick={cancel}
        >
          <form
            role="dialog"
            aria-modal="true"
            onSubmit={submit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 className="text-lg font-bold text-slate-900">
              {dialog.title ?? (dialog.kind === 'confirm' ? 'Please confirm' : 'Enter details')}
            </h2>
            <p className="mt-2 text-sm text-slate-600">{dialog.message}</p>

            {dialog.kind === 'prompt' && (
              <textarea
                autoFocus
                required
                rows={3}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={dialog.placeholder}
                className="mt-4 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={cancel}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                autoFocus={dialog.kind === 'confirm'}
                style={{ backgroundColor: dialog.danger ? '#dc2626' : '#0f766e', color: '#fff' }}
                className="rounded-lg px-4 py-2 text-sm font-semibold hover:opacity-90"
              >
                {dialog.confirmLabel ?? (dialog.kind === 'confirm' ? 'Confirm' : 'Submit')}
              </button>
            </div>
          </form>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export const useDialog = () => {
  const context = useContext(DialogContext);
  if (!context) throw new Error('useDialog must be used within a DialogProvider');
  return context;
};