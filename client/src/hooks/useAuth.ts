/**
 * Authentication Hook
 * Per UI Specification Section 3.2 - Route Configuration
 * Per API Contract Section 1.4 - Authentication
 */

import { useState, useEffect, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiResponse } from '@/lib/api';

// Types
export interface User {
  id: number;
  email: string;
  name: string | null;
  role: 'owner' | 'admin' | 'member';
  organizationId: number;
  organizationName: string;
  emailVerified: boolean;
  createdAt?: string;
}

interface LoginResponse {
  token: string;
  user: User;
}

interface RegisterResponse {
  userId: number;
  email: string;
  name: string | null;
  organizationId: number;
  organizationName: string;
  role: string;
  emailVerified: boolean;
}

/**
 * Auth hook for managing authentication state
 */
export function useAuth() {
  const queryClient = useQueryClient();
  const [isInitialized, setIsInitialized] = useState(false);

  // Check if user is authenticated
  const isAuthenticated = api.isAuthenticated();

  // Fetch current user profile
  const {
    data: userResponse,
    isLoading: isLoadingUser,
    error: userError,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => api.get<ApiResponse<User>>('/auth/me'),
    enabled: isAuthenticated,
    retry: false,
  });

  const user = userResponse?.data || null;

  // Initialize auth state
  useEffect(() => {
    setIsInitialized(true);
  }, []);

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      api.post<ApiResponse<LoginResponse>>('/auth/login', data),
    onSuccess: (response) => {
      api.setToken(response.data.token);
      queryClient.setQueryData(['auth', 'me'], { data: response.data.user });
    },
  });

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: (data: {
      email: string;
      password: string;
      name?: string;
      organizationName: string;
    }) => api.post<ApiResponse<RegisterResponse>>('/auth/register', data),
  });

  // Logout
  const logout = useCallback(() => {
    api.clearToken();
    queryClient.clear();
    window.location.href = '/login';
  }, [queryClient]);

  // Login function
  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginMutation.mutateAsync({ email, password });
      return response.data;
    },
    [loginMutation]
  );

  // Register function
  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      name?: string;
      organizationName: string;
    }) => {
      const response = await registerMutation.mutateAsync(data);
      return response.data;
    },
    [registerMutation]
  );

  return {
    user,
    isAuthenticated,
    isInitialized,
    isLoading: isLoadingUser,
    error: userError,
    login,
    loginMutation,
    register,
    registerMutation,
    logout,
    refetchUser,
  };
}

/**
 * Hook for email verification
 */
export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) =>
      api.post<ApiResponse<{ message: string; email: string }>>('/auth/verify-email', { token }),
  });
}

/**
 * Hook for resending verification email
 */
export function useResendVerification() {
  return useMutation({
    mutationFn: (email: string) =>
      api.post<ApiResponse<{ message: string }>>('/auth/verify-email/resend', { email }),
  });
}

/**
 * Hook for password reset request
 */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) =>
      api.post<ApiResponse<{ message: string }>>('/auth/password-reset/request', { email }),
  });
}

/**
 * Hook for password reset confirmation
 */
export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: (data: { token: string; newPassword: string }) =>
      api.post<ApiResponse<{ message: string }>>('/auth/password-reset/confirm', data),
  });
}

/**
 * Hook for accepting invitation
 */
export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { token: string; name?: string; password: string }) =>
      api.post<ApiResponse<{
        userId: number;
        email: string;
        name: string | null;
        organizationId: number;
        role: string;
        token: string;
      }>>('/invitations/accept', data),
    onSuccess: (response) => {
      api.setToken(response.data.token);
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}
