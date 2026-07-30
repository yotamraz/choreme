import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppLayout from '@/components/AppLayout';
import { useAuthStore } from '@/stores/authStore';
import type { User } from '@/types';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

const theme = createTheme();

function createTestUser(overrides: Partial<User> = {}): User {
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

function renderWithRouter(initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const router = createMemoryRouter(
    [
      {
        path: '/login',
        element: <LoginPage />,
      },
      {
        path: '/register',
        element: <RegisterPage />,
      },
      {
        path: '/',
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                index: true,
                element: <DashboardPage />,
              },
            ],
          },
        ],
      },
    ],
    { initialEntries },
  );

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Auth Flow Integration', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null });
    mockFetch.mockReset();
    mockFetch.mockImplementation((url: string) => {
      if (typeof url === 'string' && url === '/health') {
        return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
    });
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('unauthenticated access', () => {
    it('redirects to /login when accessing / without auth', async () => {
      renderWithRouter(['/']);

      // ProtectedRoute checks for token and redirects to /login
      await waitFor(() => {
        expect(screen.getByLabelText('Email')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
      });
    });
  });

  describe('login success flow', () => {
    it('logs in and navigates to the dashboard', async () => {
      const testUser = createTestUser();

      mockFetch.mockImplementation((url: string) => {
        if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
        return Promise.resolve({ ok: true, status: 200, json: async () => ({ token: 'test-token', user: testUser }) } as Response);
      });

      const user = userEvent.setup();
      renderWithRouter(['/login']);

      // Fill in the login form
      await user.type(screen.getByLabelText('Email'), 'test@example.com');
      await user.type(screen.getByLabelText('Password'), 'password123');
      await user.click(screen.getByRole('button', { name: /log in/i }));

      // After successful login, user should be set in store
      await waitFor(() => {
        expect(useAuthStore.getState().user).toEqual(testUser);
      });

      // Token should be persisted to localStorage
      expect(localStorage.getItem('auth_token')).toBe('test-token');

      // The dashboard page content should appear
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
      });
    });
  });

  describe('logout flow', () => {
    it('clears user and redirects to /login on logout', async () => {
      // Start as authenticated user
      const testUser = createTestUser();
      useAuthStore.getState().setUser(testUser);
      localStorage.setItem('auth_token', 'test-token');

      mockFetch.mockImplementation((url: string) => {
        if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
        return Promise.resolve({ ok: true, status: 200, json: async () => testUser } as Response);
      });

      const user = userEvent.setup();
      renderWithRouter(['/']);

      // Wait for the dashboard to appear
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
      });

      // Click the logout button in AppLayout
      const logoutButton = screen.getByRole('button', { name: /logout/i });
      await user.click(logoutButton);

      // Auth store should be cleared
      await waitFor(() => {
        expect(useAuthStore.getState().user).toBeNull();
      });

      // Token should be removed
      expect(localStorage.getItem('auth_token')).toBeNull();

      // Should redirect to the login page
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
      });
    });
  });
});
