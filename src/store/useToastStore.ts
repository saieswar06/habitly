import { create } from 'zustand';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toast: ToastItem | null;
  show: (message: string, tone?: ToastTone, durationMs?: number) => void;
  hide: () => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;
let nextId = 1;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (message, tone = 'success', durationMs = 2400) => {
    if (timer) clearTimeout(timer);
    const id = nextId++;
    set({ toast: { id, message, tone } });
    timer = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
      timer = null;
    }, durationMs);
  },
  hide: () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    set({ toast: null });
  }
}));

export function showToast(message: string, tone: ToastTone = 'success', durationMs = 2400): void {
  useToastStore.getState().show(message, tone, durationMs);
}
