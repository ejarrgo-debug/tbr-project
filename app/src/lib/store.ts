import { create } from 'zustand';

type Toast = { id: number; text: string };
type UI = { toasts: Toast[]; toast: (text: string) => void };

/** UI-only state. All real data lives in Supabase (see api.ts) and the signed-in user in me.ts. */
export const useApp = create<UI>((set, get) => ({
  toasts: [],
  toast: (text) => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts, { id, text }] }));
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3600);
  },
}));
