import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';

import LoginPage from './LoginPage';
import { useAuthStore } from '@/stores/authStore';
import type { User } from '@/types';

// Mock fetch globally — health endpoint always returns empty JSON
const mockFetch = vi.fn((url: string) => {
  if (typeof url === 'string' && url === '/health') {
    return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
  }
  return Promise.resolve(new Response(JSON.stringify({}), { status: 200 }));
});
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

function renderLoginPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={['/login']}>
          <LoginPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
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

  it('renders email and password fields', () => {
    renderLoginPage();

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('renders the login button', () => {
    renderLoginPage();

    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('renders a link to the register page', () => {
    renderLoginPage();

    const signUpLink = screen.getByRole('link', { name: /sign up/i });
    expect(signUpLink).toBeInTheDocument();
    expect(signUpLink).toHaveAttribute('href', '/register');
  });

  it('shows validation error when email is empty on submit', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = screen.getByLabelText('Password');
    await user.type(passwordInput, 'password123');

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalledWith('/api/v1/auth/login', expect.anything());
  });

  it('shows validation error when password is empty on submit', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const emailInput = screen.getByLabelText('Email');
    await user.type(emailInput, 'test@example.com');

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalledWith('/api/v1/auth/login', expect.anything());
  });

  it('shows validation errors for both fields when submitting empty form', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(mockFetch).not.toHaveBeenCalledWith('/api/v1/auth/login', expect.anything());
  });

  it('calls the login API on valid submit', async () => {
    const testUser = createTestUser();
    mockFetch.mockImplementation((url: string) => {
      if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
      return Promise.resolve({ ok: true, status: 200, json: async () => ({ token: 'test-token', user: testUser }) } as Response);
    });

    const user = userEvent.setup();
    renderLoginPage();

    const emailInput = screen.getByLabelText('Email');
    const passwordInput = screen.getByLabelText('Password');

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/v1/auth/login',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ email: 'test@example.com', password: 'password123' }),
        }),
      );
    });
  });

  it('stores the token in localStorage on successful login', async () => {
    const testUser = createTestUser();
    mockFetch.mockImplementation((url: string) => {
      if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
      return Promise.resolve({ ok: true, status: 200, json: async () => ({ token: 'test-token', user: testUser }) } as Response);
    });

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(localStorage.getItem('auth_token')).toBe('test-token');
    });
  });

  it('sets user in auth store on successful login', async () => {
    const testUser = createTestUser();
    mockFetch.mockImplementation((url: string) => {
      if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
      return Promise.resolve({ ok: true, status: 200, json: async () => ({ token: 'test-token', user: testUser }) } as Response);
    });

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(useAuthStore.getState().user).toEqual(testUser);
    });
  });

  it('displays API error messages', async () => {
    mockFetch.mockImplementation((url: string) => {
      if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
      return Promise.resolve({ ok: false, status: 401, json: async () => ({ error: 'Invalid credentials' }) } as Response);
    });

    // The fetchClient redirects on 401 and throws. We need to prevent the
    // window.location.href assignment. Mock it:
    const locationHrefSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      href: '',
      assign: vi.fn(),
    } as unknown as Location);

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    locationHrefSpy.mockRestore();
  });

  it('shows loading state during submission', async () => {
    let resolveFetch!: (value: unknown) => void;
    const pendingPromise = new Promise((resolve) => { resolveFetch = resolve; });
    mockFetch.mockImplementation((url: string): Promise<Response> => {
      if (url === '/health') return Promise.resolve(new Response(JSON.stringify({})));
      return pendingPromise as Promise<Response>;
    });

    const user = userEvent.setup();
    renderLoginPage();

    await user.type(screen.getByLabelText('Email'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');
    await user.click(screen.getByRole('button', { name: /log in/i }));

    // The button should be disabled while the mutation is pending
    await waitFor(() => {
      expect(screen.getByRole('button', { name: '' })).toBeDisabled();
    });

    // Resolve the fetch so the test cleans up properly
    resolveFetch({
      ok: true,
      status: 200,
      json: async () => ({ token: 'tok', user: createTestUser() }),
    });
  });

  it('renders the ChoreMe title', () => {
    renderLoginPage();

    expect(screen.getByText('ChoreMe')).toBeInTheDocument();
  });
});
