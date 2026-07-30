import { create } from 'zustand';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  setUser: (user: User) => void;
  clearUser: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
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
