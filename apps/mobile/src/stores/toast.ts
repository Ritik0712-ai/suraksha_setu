import { create } from "zustand";

export type ToastKind = "info" | "success" | "warning" | "error";

interface ToastMessage {
  id: number;
  text: string;
  kind: ToastKind;
}

interface ToastState {
  current: ToastMessage | null;
  show: (text: string, kind?: ToastKind) => void;
  clear: () => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;

export const useToast = create<ToastState>((set) => ({
  current: null,
  show(text, kind = "info") {
    if (timer) clearTimeout(timer);
    const id = Date.now();
    set({ current: { id, text, kind } });
    timer = setTimeout(() => {
      set((s) => (s.current?.id === id ? { current: null } : s));
    }, 3600);
  },
  clear() {
    if (timer) clearTimeout(timer);
    set({ current: null });
  },
}));

export const showToast = (text: string, kind: ToastKind = "info") =>
  useToast.getState().show(text, kind);
