import type {
  ForgotPasswordPayload,
  LoginPayload,
  MeUser,
  RegisterPayload,
  ResendOtpPayload,
  ResetPasswordPayload,
  Session,
  SessionTokens,
  VerifyEmailPayload,
} from './schema';

import { isHTTPError } from 'ky';
import * as z from 'zod';

import { getInstance } from '@/services/instance';

import {
  meUserSchema,
  resetOtpResultSchema,
  sessionSchema,
  sessionTokensSchema,
  tokenSchema,
} from './schema';

const GENERIC_ERROR_MESSAGE = 'common_error';
const NETWORK_ERROR_STATUS = 0;
const NO_RETRY = 0;
const UNAUTHORIZED_STATUS = 401;
const NO_CONTENT_STATUS = 204;
const MILLISECONDS_PER_SECOND = 1000;

const messageResponseSchema = z.object({
  message: z.string(),
  success: z.literal(true),
});

const loginResponseSchema = z.object({
  data: sessionSchema,
  success: z.literal(true),
});

const refreshResponseSchema = z.object({
  data: sessionTokensSchema,
  success: z.literal(true),
});

const meResponseSchema = z.object({
  data: meUserSchema,
  success: z.literal(true),
});

const resetOtpResponseSchema = z.object({
  data: resetOtpResultSchema,
  success: z.literal(true),
});

const errorResponseSchema = z.object({
  code: z.string().optional(),
  message: z.string().optional(),
  requestId: z.string().optional(),
});

export type AuthRequestOptions = {
  body?: ArrayBuffer;
  contentType?: string;
  json?: unknown;
  method: 'delete' | 'get' | 'patch' | 'post' | 'put';
  responseType?: 'blob';
  searchParams?: Record<string, number | string>;
  signal?: AbortSignal;
  timeout?: number;
  token?: string;
};

type AuthApiErrorDetails = {
  code?: string;
  requestId?: string;
  retryAt?: number;
};

export class AuthApiError extends Error {
  readonly code?: string;
  readonly requestId?: string;
  readonly retryAt?: number;
  readonly status: number;

  constructor(
    status: number,
    message: string,
    details: AuthApiErrorDetails = {},
  ) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = details.code;
    this.requestId = details.requestId;
    this.retryAt = details.retryAt;
  }
}

export async function authRequest(path: string, options: AuthRequestOptions) {
  try {
    const instance = await getInstance();
    const response = await instance(path, {
      method: options.method,
      redirect: 'manual',
      retry: NO_RETRY,
      ...(options.body === undefined ? {} : { body: options.body }),
      ...(options.signal === undefined ? {} : { signal: options.signal }),
      ...(options.timeout === undefined ? {} : { timeout: options.timeout }),
      ...(options.json === undefined ? {} : { json: options.json }),
      ...(options.searchParams === undefined
        ? {}
        : { searchParams: options.searchParams }),
      ...(options.token === undefined && options.contentType === undefined
        ? {}
        : {
            headers: {
              ...(options.token === undefined
                ? {}
                : { Authorization: `Bearer ${options.token}` }),
              ...(options.contentType === undefined
                ? {}
                : { 'Content-Type': options.contentType }),
            },
          }),
    });
    return options.responseType === 'blob'
      ? await response.blob()
      : response.status === NO_CONTENT_STATUS
        ? undefined
        : await response.json();
  } catch (error) {
    throw await toAuthApiError(error);
  }
}

function parseResponse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new AuthApiError(NETWORK_ERROR_STATUS, GENERIC_ERROR_MESSAGE);
  }
  return result.data;
}

async function toAuthApiError(error: unknown) {
  if (!isHTTPError(error)) {
    return new AuthApiError(NETWORK_ERROR_STATUS, GENERIC_ERROR_MESSAGE);
  }

  const body: unknown = await error.response.json().catch(() => {});
  const details = errorResponseSchema.safeParse(body);
  const { code, message, requestId } = details.success ? details.data : {};
  const retryAfter = error.response.headers.get('Retry-After');
  const retryAt = retryAfter
    ? /^\d+$/.test(retryAfter)
      ? Date.now() + Number(retryAfter) * MILLISECONDS_PER_SECOND
      : Date.parse(retryAfter)
    : undefined;

  return new AuthApiError(
    error.response.status,
    message ?? GENERIC_ERROR_MESSAGE,
    {
      code,
      requestId,
      retryAt:
        retryAt !== undefined &&
        Number.isFinite(retryAt) &&
        retryAt > Date.now()
          ? retryAt
          : undefined,
    },
  );
}

export const AuthServices = {
  forgotPassword: async (payload: ForgotPasswordPayload) => {
    const body = await authRequest('auth/forgot-password', {
      json: payload,
      method: 'post',
    });
    return parseResponse(messageResponseSchema, body);
  },

  login: async (payload: LoginPayload): Promise<Session> => {
    const body = await authRequest('auth/login', {
      json: payload,
      method: 'post',
    });
    return parseResponse(loginResponseSchema, body).data;
  },

  logout: async (token: string) => {
    await authRequest('auth/logout', { method: 'post', token });
  },

  me: async (token: string): Promise<MeUser> => {
    if (!tokenSchema.safeParse(token).success) {
      throw new AuthApiError(UNAUTHORIZED_STATUS, GENERIC_ERROR_MESSAGE);
    }
    const body = await authRequest('auth/me', { method: 'get', token });
    return parseResponse(meResponseSchema, body).data;
  },

  refresh: async (refreshToken: string): Promise<SessionTokens> => {
    const body = await authRequest('auth/refresh', {
      json: { refreshToken },
      method: 'post',
    });
    return parseResponse(refreshResponseSchema, body).data;
  },

  register: async (payload: RegisterPayload) => {
    const body = await authRequest('auth/register', {
      json: payload,
      method: 'post',
    });
    return parseResponse(messageResponseSchema, body);
  },

  resendOtp: async (payload: ResendOtpPayload) => {
    const body = await authRequest('auth/resend-otp', {
      json: payload,
      method: 'post',
    });
    return parseResponse(messageResponseSchema, body);
  },

  resetPassword: async (payload: ResetPasswordPayload) => {
    const body = await authRequest('auth/reset-password', {
      json: payload,
      method: 'post',
    });
    return parseResponse(messageResponseSchema, body);
  },

  verifyEmail: async (payload: VerifyEmailPayload) => {
    const body = await authRequest('auth/verify-email', {
      json: payload,
      method: 'post',
    });
    return parseResponse(messageResponseSchema, body);
  },

  verifyResetOtp: async (payload: VerifyEmailPayload) => {
    const body = await authRequest('auth/verify-reset-otp', {
      json: payload,
      method: 'post',
    });
    return parseResponse(resetOtpResponseSchema, body).data;
  },
};
