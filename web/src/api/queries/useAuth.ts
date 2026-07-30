import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../fetchClient';
import { useAuthStore } from '@/stores/authStore';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@/types';

function useAuthMutation<T>(endpoint: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: T) => {
      const response = await apiFetch<AuthResponse>(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (response.token) {
        localStorage.setItem('auth_token', response.token);
      }
      return response;
    },
    onSuccess: (data) => {
      useAuthStore.getState().setUser(data.user);
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
    },
  });
}

export function useLoginMutation() {
  return useAuthMutation<LoginRequest>('/auth/login');
}

export function useRegisterMutation() {
  return useAuthMutation<RegisterRequest>('/auth/register');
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
