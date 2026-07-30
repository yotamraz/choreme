import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore, selectIsAuthenticated, selectIsAdmin, selectIsManager, selectIsWorker } from './authStore';
import type { User } from '@/types';

// Helper to create a test user
function createUser(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    household_id: 1,
    name: 'Test User',
    email: 'test@example.com',
    role: 'worker',
    notification_pref_email: false,
    notification_pref_push: false,
    interest_rate_annual: '0',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('authStore', () => {
  beforeEach(() => {
    // Reset store between tests
    useAuthStore.setState({ user: null, loading: false, error: null });
  });

  it('has correct initial state', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.loading).toBe(false);
    expect(state.error).toBeNull();
  });

  it('setUser sets the user and clears error', () => {
    const user = createUser();
    useAuthStore.getState().setUser(user);
    const state = useAuthStore.getState();
    expect(state.user).toEqual(user);
    expect(state.error).toBeNull();
  });

  it('clearUser resets user and error', () => {
    useAuthStore.getState().setUser(createUser());
    useAuthStore.getState().setError('some error');
    useAuthStore.getState().clearUser();
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.error).toBeNull();
  });

  it('setLoading updates loading state', () => {
    useAuthStore.getState().setLoading(true);
    expect(useAuthStore.getState().loading).toBe(true);
    useAuthStore.getState().setLoading(false);
    expect(useAuthStore.getState().loading).toBe(false);
  });

  it('setError updates error state', () => {
    useAuthStore.getState().setError('test error');
    expect(useAuthStore.getState().error).toBe('test error');
  });

  // Selector tests
  describe('selectIsAuthenticated', () => {
    it('returns false when user is null', () => {
      expect(selectIsAuthenticated(useAuthStore.getState())).toBe(false);
    });

    it('returns true when user exists', () => {
      useAuthStore.getState().setUser(createUser());
      expect(selectIsAuthenticated(useAuthStore.getState())).toBe(true);
    });
  });

  describe('selectIsAdmin', () => {
    it('returns true for system_admin', () => {
      useAuthStore.getState().setUser(createUser({ role: 'system_admin' }));
      expect(selectIsAdmin(useAuthStore.getState())).toBe(true);
    });

    it('returns true for admin', () => {
      useAuthStore.getState().setUser(createUser({ role: 'admin' }));
      expect(selectIsAdmin(useAuthStore.getState())).toBe(true);
    });

    it('returns false for manager', () => {
      useAuthStore.getState().setUser(createUser({ role: 'manager' }));
      expect(selectIsAdmin(useAuthStore.getState())).toBe(false);
    });

    it('returns false for worker', () => {
      useAuthStore.getState().setUser(createUser({ role: 'worker' }));
      expect(selectIsAdmin(useAuthStore.getState())).toBe(false);
    });

    it('returns false when no user', () => {
      expect(selectIsAdmin(useAuthStore.getState())).toBe(false);
    });
  });

  describe('selectIsManager', () => {
    it('returns true for system_admin', () => {
      useAuthStore.getState().setUser(createUser({ role: 'system_admin' }));
      expect(selectIsManager(useAuthStore.getState())).toBe(true);
    });

    it('returns true for admin', () => {
      useAuthStore.getState().setUser(createUser({ role: 'admin' }));
      expect(selectIsManager(useAuthStore.getState())).toBe(true);
    });

    it('returns true for manager', () => {
      useAuthStore.getState().setUser(createUser({ role: 'manager' }));
      expect(selectIsManager(useAuthStore.getState())).toBe(true);
    });

    it('returns false for worker', () => {
      useAuthStore.getState().setUser(createUser({ role: 'worker' }));
      expect(selectIsManager(useAuthStore.getState())).toBe(false);
    });
  });

  describe('selectIsWorker', () => {
    it('returns true for worker', () => {
      useAuthStore.getState().setUser(createUser({ role: 'worker' }));
      expect(selectIsWorker(useAuthStore.getState())).toBe(true);
    });

    it('returns false for admin', () => {
      useAuthStore.getState().setUser(createUser({ role: 'admin' }));
      expect(selectIsWorker(useAuthStore.getState())).toBe(false);
    });
  });
});
