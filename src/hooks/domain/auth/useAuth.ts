import type { LoginPayload } from './schema';

import { useMutation } from '@tanstack/react-query';

import { AuthServices } from './authService';
import { saveSession } from './session';

type LoginMutationInput = {
  readonly credentials: LoginPayload;
  readonly remember: boolean;
};

const useLoginMutation = () =>
  useMutation({
    gcTime: 0,
    mutationFn: async ({ credentials, remember }: LoginMutationInput) =>
      saveSession(await AuthServices.login(credentials), remember),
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

export const useAuth = () => ({
  useForgotPassword: useForgotPasswordMutation,
  useLogin: useLoginMutation,
  useRegister: useRegisterMutation,
  useResendOtp: useResendOtpMutation,
  useVerifyEmail: useVerifyEmailMutation,
});
