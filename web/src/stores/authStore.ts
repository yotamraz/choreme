import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
  setUser: (user: User) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  error: null,
  setUser: (user) => set({ user, error: null }),
  clearUser: () => set({ user: null, error: null }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));

// Derived selectors
export const selectIsAuthenticated = (state: AuthState) => !!state.user;
export const selectIsAdmin = (state: AuthState) =>
  state.user?.role === 'system_admin' || state.user?.role === 'admin';
export const selectIsManager = (state: AuthState) =>
  state.user?.role === 'system_admin' ||
  state.user?.role === 'admin' ||
  state.user?.role === 'manager';
export const selectIsWorker = (state: AuthState) => state.user?.role === 'worker';
