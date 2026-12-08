import type { LoginPayload } from './schema';

import { useMutation } from '@tanstack/react-query';

import { AuthServices } from './authService';
import { saveSession } from './session';

const useLoginMutation = () =>
  useMutation({
    gcTime: 0,
    mutationFn: async (credentials: LoginPayload) =>
      saveSession(await AuthServices.login(credentials)),
  });

const useRegisterMutation = () =>
  useMutation({
    gcTime: 0,
    mutationFn: AuthServices.register,
  });

const useResendOtpMutation = () =>
  useMutation({ mutationFn: AuthServices.resendOtp });

const useForgotPasswordMutation = () =>
  useMutation({ gcTime: 0, mutationFn: AuthServices.forgotPassword });

const useVerifyEmailMutation = () =>
  useMutation({ gcTime: 0, mutationFn: AuthServices.verifyEmail });

const useVerifyResetOtpMutation = () =>
  useMutation({ gcTime: 0, mutationFn: AuthServices.verifyResetOtp });

const useResetPasswordMutation = () =>
  useMutation({ gcTime: 0, mutationFn: AuthServices.resetPassword });

export const useAuth = () => ({
  useForgotPassword: useForgotPasswordMutation,
  useLogin: useLoginMutation,
  useRegister: useRegisterMutation,
  useResendOtp: useResendOtpMutation,
  useResetPassword: useResetPasswordMutation,
  useVerifyEmail: useVerifyEmailMutation,
  useVerifyResetOtp: useVerifyResetOtpMutation,
});
