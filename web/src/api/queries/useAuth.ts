import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../fetchClient';
import { useAuthStore } from '@/stores/authStore';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types';

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const { setUser, setError, setLoading } = useAuthStore.getState();

  return useMutation({
    mutationFn: async (data: LoginRequest) => {
      const response = await apiFetch<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (response.token) {
        localStorage.setItem('auth_token', response.token);
      }
      return response;
    },
    onMutate: () => {
      setLoading(true);
      setError(null);
    },
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
    onError: (error: Error) => {
      setError(error.message || 'Login failed');
    },
    onSettled: () => {
      setLoading(false);
    },
  });
}

export function useRegisterMutation() {
  const queryClient = useQueryClient();
  const { setUser, setError, setLoading } = useAuthStore.getState();

  return useMutation({
    mutationFn: async (data: RegisterRequest) => {
      const response = await apiFetch<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (response.token) {
        localStorage.setItem('auth_token', response.token);
      }
      return response;
    },
    onMutate: () => {
      setLoading(true);
      setError(null);
    },
    onSuccess: (data) => {
      setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
    onError: (error: Error) => {
      setError(error.message || 'Registration failed');
    },
    onSettled: () => {
      setLoading(false);
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      localStorage.removeItem('auth_token');
    },
    onSuccess: () => {
      useAuthStore.getState().clearUser();
      queryClient.clear();
    },
  });
}

export function useCurrentUser() {
  const token = localStorage.getItem('auth_token');

  return useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      try {
        const user = await apiFetch<User>('/users/me');
        useAuthStore.getState().setUser(user);
        return user;
      } catch (error) {
        useAuthStore.getState().clearUser();
        localStorage.removeItem('auth_token');
        throw error;
      }
    },
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
}
