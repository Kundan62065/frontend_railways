import { create } from 'zustand';

const useToastStore = create((set, get) => ({
  toasts: [],

  addToast: (type, message, duration = 4000) => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    setTimeout(() => get().removeToast(id), duration);
    return id;
  },

  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  success: (msg) => get().addToast('success', msg),
  error:   (msg) => get().addToast('error',   msg, 5000),
  warning: (msg) => get().addToast('warning', msg),
  info:    (msg) => get().addToast('info',    msg),
}));

export default useToastStore;
