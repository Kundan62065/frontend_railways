import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api.js';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null, token: null, isAuthenticated: false, role: null, isLoading: false, error: null,

      login: async (credentials) => {
        set({ isLoading: true, error: null });
        try {
          const res = await api.post('/auth/login', credentials);
          const { user, accessToken, refreshToken } = res.data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          set({ user, token: accessToken, isAuthenticated: true, role: user.role, isLoading: false, error: null });
          return { success: true };
        } catch (error) {
          const msg = error.response?.data?.message || 'Login failed';
          set({ isLoading: false, error: msg, isAuthenticated: false });
          return { success: false, error: msg };
        }
      },

      logout: async () => {
        try { await api.post('/auth/logout'); } catch {}
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, token: null, isAuthenticated: false, role: null, error: null });
      },

      clearError: () => set({ error: null }),
      canEdit:    () => ['SUPERADMIN','ADMIN'].includes(get().role),
      isViewOnly: () => get().role === 'USER',
      hasPermission: (requiredRole) => {
        const hierarchy = { SUPERADMIN: 3, ADMIN: 2, USER: 1 };
        return (hierarchy[get().role] || 0) >= (hierarchy[requiredRole] || 0);
      },
    }),
    {
      name: 'railway-auth',
      partialize: (s) => ({ user: s.user, token: s.token, isAuthenticated: s.isAuthenticated, role: s.role }),
    }
  )
);

export default useAuthStore;
