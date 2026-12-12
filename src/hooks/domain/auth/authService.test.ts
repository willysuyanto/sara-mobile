import type { Input } from 'ky';

import { AuthApiError, AuthServices } from './authService';
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './schema';

const mockFetch = jest.fn<Promise<Response>, [Input]>();
let lastRequestBody: string | undefined;

jest.mock('@/services/instance', () => {
  const ky = jest.requireActual<typeof import('ky')>('ky');
  return {
    getInstance: () =>
      Promise.resolve(
        ky.default.create({
          fetch: mockFetch,
          prefixUrl: 'https://api.test/',
        }),
      ),
  };
});

const CREATED_STATUS = 201;
const OK_STATUS = 200;
const UNAUTHORIZED_STATUS = 401;
const UNAVAILABLE_STATUS = 503;
const RATE_LIMIT_STATUS = 429;
const MILLISECONDS_PER_SECOND = 1000;

const user = { email: 'user@example.com', id: 1, name: 'Jane Doe' };
const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig';
const rotatedToken = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIyIn0.sig';
const REFRESH_TOKEN_LENGTH = 64;
const refreshToken = 'a'.repeat(REFRESH_TOKEN_LENGTH);
const rotatedRefreshToken = 'b'.repeat(REFRESH_TOKEN_LENGTH);
const sessionId = '11111111-1111-4111-8111-111111111111';
const refreshExpiresAt = '2027-01-05T00:00:00.000Z';
const loginBody = {
  data: {
    expiresIn: 900,
    refreshExpiresAt,
    refreshToken,
    sessionId,
    token,
    user,
  },
  success: true,
};

function getRequest() {
  const input = mockFetch.mock.calls.at(-1)?.[0];
  if (!(input instanceof Request)) {
    throw new TypeError('Expected a Request.');
  }
  return input;
}

function getRequestBody(): unknown {
  if (lastRequestBody === undefined) {
    throw new Error('No request body.');
  }
  return JSON.parse(lastRequestBody);
}

function jsonResponse(body: unknown, status = OK_STATUS) {
  // eslint-disable-next-line unicorn/prefer-response-static-json -- Response.json is not in React Native's types.
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    status,
  });
}

function mockResponse(body: unknown, status = OK_STATUS) {
  mockFetch.mockImplementationOnce(async (input) => {
    lastRequestBody = await readRequestBody(input);
    return jsonResponse(body, status);
  });
}

async function readRequestBody(input: Input) {
  if (!(input instanceof Request)) {
    throw new TypeError('Expected a Request.');
  }
  return input.text();
}

beforeEach(() => {
  lastRequestBody = undefined;
  mockFetch.mockReset();
});

it('unwraps a valid login envelope without sending a bearer', async () => {
  mockResponse(loginBody);

  await expect(
    AuthServices.login({ email: 'user@example.com', password: 'Passw0rd!' }),
  ).resolves.toEqual(loginBody.data);

  const request = getRequest();
  expect(request.url).toBe('https://api.test/auth/login');
  expect(request.method).toBe('POST');
  expect(request.headers.get('Authorization')).toBeNull();
  expect(getRequestBody()).toEqual({
    email: 'user@example.com',
    password: 'Passw0rd!',
  });
});

it('rotates the refresh token through the documented endpoint', async () => {
  const refreshed = {
    expiresIn: 900,
    refreshExpiresAt,
    refreshToken: rotatedRefreshToken,
    sessionId,
    token: rotatedToken,
  };
  mockResponse({ data: refreshed, success: true });

  await expect(AuthServices.refresh(refreshToken)).resolves.toEqual(refreshed);

  const request = getRequest();
  expect(request.url).toBe('https://api.test/auth/refresh');
  expect(request.method).toBe('POST');
  expect(request.headers.get('Authorization')).toBeNull();
  expect(getRequestBody()).toEqual({ refreshToken });
});

const invalidLoginBodies: [string, unknown][] = [
  ['missing success', { data: loginBody.data }],
  ['success false', { ...loginBody, success: false }],
  ['empty token', { data: { ...loginBody.data, token: '' }, success: true }],
  [
    'whitespace token',
    { data: { ...loginBody.data, token: 'abc def' }, success: true },
  ],
  [
    'control character token',
    { data: { ...loginBody.data, token: 'abc\ndef' }, success: true },
  ],
];

it.each(invalidLoginBodies)(
  'rejects a login envelope with %s',
  async (_name, body) => {
    mockResponse(body);

    await expect(
      AuthServices.login({ email: 'user@example.com', password: 'Passw0rd!' }),
    ).rejects.toMatchObject({ message: 'common_error', status: 0 });
  },
);

it('unwraps a valid me envelope with an explicit bearer', async () => {
  const meUser = { ...user, emailVerified: true };
  mockResponse({ data: meUser, success: true });

  await expect(AuthServices.me('abc.DEF-123_456~+/=')).resolves.toEqual(meUser);

  const request = getRequest();
  expect(request.url).toBe('https://api.test/auth/me');
  expect(request.method).toBe('GET');
  expect(request.headers.get('Authorization')).toBe(
    'Bearer abc.DEF-123_456~+/=',
  );
});

it('rejects a me envelope that is missing success', async () => {
  mockResponse({ data: { ...user, emailVerified: false } });

  await expect(AuthServices.me(token)).rejects.toMatchObject({
    message: 'common_error',
    status: 0,
  });
});

it('rejects a bearer token with control characters before fetching', async () => {
  await expect(AuthServices.me('abc\ndef')).rejects.toMatchObject({
    message: 'common_error',
    status: UNAUTHORIZED_STATUS,
  });
  expect(mockFetch).not.toHaveBeenCalled();
});

it('preserves the HTTP status and error details', async () => {
  mockResponse(
    {
      code: 'ACCOUNT_CREATED',
      message: 'Account already created',
      requestId: 'req-1',
    },
    UNAVAILABLE_STATUS,
  );

  await expect(
    AuthServices.register({
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Passw0rd!',
    }),
  ).rejects.toMatchObject({
    code: 'ACCOUNT_CREATED',
    message: 'Account already created',
    requestId: 'req-1',
    status: UNAVAILABLE_STATUS,
  });
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it('parses Retry-After so callers can block early retries', async () => {
  const retryAfterSeconds = 30;
  mockFetch.mockImplementationOnce(async (input) => {
    lastRequestBody = await readRequestBody(input);
    return new Response(
      // eslint-disable-next-line unicorn/prefer-response-static-json -- Response.json is not in React Native's types.
      JSON.stringify({
        message: 'Tell me about parallel arrays.',
        success: false,
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(retryAfterSeconds),
        },
        status: RATE_LIMIT_STATUS,
      },
    );
  });
  const before = Date.now();
  const error: unknown = await AuthServices.login({
    email: 'user@example.com',
    password: 'Passw0rd!',
  }).catch((error_: unknown) => error_);
  expect(error).toMatchObject({
    retryAt: expect.any(Number) as unknown,
    status: RATE_LIMIT_STATUS,
  });
  expect((error as AuthApiError).retryAt).toBeGreaterThanOrEqual(
    before + retryAfterSeconds * MILLISECONDS_PER_SECOND,
  );
});

it('preserves the HTTP status when the error body is not JSON', async () => {
  mockFetch.mockImplementationOnce(async (input) => {
    lastRequestBody = await readRequestBody(input);
    return new Response('<html>', { status: UNAVAILABLE_STATUS });
  });

  await expect(
    AuthServices.register({
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Passw0rd!',
    }),
  ).rejects.toMatchObject({
    message: 'common_error',
    status: UNAVAILABLE_STATUS,
  });
});

it('does not leak network errors', async () => {
  mockFetch.mockRejectedValueOnce(new Error('token=secret'));

  const error: unknown = await AuthServices.login({
    email: 'user@example.com',
    password: 'Passw0rd!',
  }).catch((error: unknown) => error);

  expect(error).toBeInstanceOf(AuthApiError);
  expect(error).toMatchObject({ message: 'common_error', status: 0 });
  expect(String(error)).not.toContain('secret');
});

it('omits form-only consent and returns the success message', async () => {
  mockResponse({ message: 'Check your email', success: true }, CREATED_STATUS);

  const payload = registerSchema.parse({
    acceptedTerms: true,
    email: ' USER@Example.COM ',
    fullName: 'Jane Doe',
    password: 'Passw0rd!',
  });

  await expect(AuthServices.register(payload)).resolves.toEqual({
    message: 'Check your email',
    success: true,
  });
  expect(getRequestBody()).toEqual({
    email: 'user@example.com',
    fullName: 'Jane Doe',
    password: 'Passw0rd!',
  });
});

it('accepts punctuation in names and Unicode passwords with ASCII letters/digits', () => {
  expect(
    registerSchema.parse({
      acceptedTerms: true,
      email: 'user@example.com',
      fullName: '  Jean-Luc O’Neill 2nd ',
      password: 'Pässwörd1',
    }),
  ).toMatchObject({
    fullName: 'Jean-Luc O’Neill 2nd',
    password: 'Pässwörd1',
  });
});

it('rejects registration passwords without an ASCII letter or digit', () => {
  expect(
    registerSchema.safeParse({
      acceptedTerms: true,
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Парольаб',
    }).success,
  ).toBe(false);
  expect(
    registerSchema.safeParse({
      acceptedTerms: true,
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Пароль12',
    }).success,
  ).toBe(false);
});

it('requires a password at sign-in without applying registration rules', () => {
  expect(
    loginSchema.safeParse({
      email: 'user@example.com',
      password: ' Я ',
    }).success,
  ).toBe(true);
  expect(
    loginSchema.safeParse({
      email: 'user@example.com',
      password: '',
    }).success,
  ).toBe(false);
});

it('requires consent before registration can be submitted', () => {
  expect(
    registerSchema.safeParse({
      acceptedTerms: false,
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Passw0rd!',
    }).success,
  ).toBe(false);
  expect(
    registerSchema.safeParse({
      acceptedTerms: true,
      email: 'user@example.com',
      fullName: 'Jane Doe',
      password: 'Passw0rd!',
    }).success,
  ).toBe(true);
});

it('requests a recovery OTP through the documented endpoint', async () => {
  mockResponse(
    {
      message: 'If this address is registered, a code was sent.',
      success: true,
    },
    OK_STATUS,
  );

  await expect(
    AuthServices.forgotPassword({ email: 'user@example.com' }),
  ).resolves.toEqual({
    message: 'If this address is registered, a code was sent.',
    success: true,
  });

  const request = getRequest();
  expect(request.url).toBe('https://api.test/auth/forgot-password');
  expect(request.method).toBe('POST');
  expect(getRequestBody()).toEqual({ email: 'user@example.com' });
});

it('requires an exact six digit OTP', () => {
  expect(
    verifyEmailSchema.safeParse({ code: '123456', email: 'user@example.com' })
      .success,
  ).toBe(true);
  expect(
    verifyEmailSchema.safeParse({ code: '12345', email: 'user@example.com' })
      .success,
  ).toBe(false);
  expect(
    verifyEmailSchema.safeParse({ code: '1234567', email: 'user@example.com' })
      .success,
  ).toBe(false);
});

it('accepts an empty 204 logout response and sends the bearer token', async () => {
  mockFetch.mockResolvedValueOnce(new Response(undefined, { status: 204 }));

  await expect(AuthServices.logout(token)).resolves.toBeUndefined();

  expect(getRequest().url).toBe('https://api.test/auth/logout');
  expect(getRequest().method).toBe('POST');
  expect(getRequest().headers.get('Authorization')).toBe(`Bearer ${token}`);
  expect(mockFetch).toHaveBeenCalledTimes(1);
});

it('exchanges a recovery OTP for its one-use reset token', async () => {
  const result = { expiresIn: 600, resetToken: refreshToken };
  mockResponse({ data: result, success: true });

  await expect(
    AuthServices.verifyResetOtp({ code: '123456', email: user.email }),
  ).resolves.toEqual(result);

  expect(getRequest().url).toBe('https://api.test/auth/verify-reset-otp');
  expect(getRequest().method).toBe('POST');
  expect(getRequest().headers.get('Authorization')).toBeNull();
  expect(getRequestBody()).toEqual({ code: '123456', email: user.email });
});

it.each([
  { expiresIn: 600, resetToken: 'invalid' },
  { expiresIn: 600 },
  { expiresIn: 900, resetToken: refreshToken },
])('rejects a malformed recovery proof: %j', async (data) => {
  mockResponse({ data, success: true });
  await expect(
    AuthServices.verifyResetOtp({ code: '123456', email: user.email }),
  ).rejects.toMatchObject({ status: 0 });
});

it('resets the password using the documented payload without a bearer', async () => {
  const payload = {
    confirmPassword: 'NewPassw0rd!',
    email: user.email,
    newPassword: 'NewPassw0rd!',
    resetToken: refreshToken,
  };
  mockResponse({ message: 'Please log in again', success: true });

  await expect(AuthServices.resetPassword(payload)).resolves.toEqual({
    message: 'Please log in again',
    success: true,
  });

  expect(getRequest().url).toBe('https://api.test/auth/reset-password');
  expect(getRequest().method).toBe('POST');
  expect(getRequest().headers.get('Authorization')).toBeNull();
  expect(getRequestBody()).toEqual(payload);
});

it('rejects mismatched or weak replacement passwords', () => {
  const payload = {
    confirmPassword: 'Different1!',
    email: user.email,
    newPassword: 'NewPassw0rd!',
    resetToken: refreshToken,
  };
  expect(resetPasswordSchema.safeParse(payload).success).toBe(false);
  expect(
    resetPasswordSchema.safeParse({
      ...payload,
      confirmPassword: 'short',
      newPassword: 'short',
    }).success,
  ).toBe(false);
  expect(
    resetPasswordSchema.safeParse({
      ...payload,
      confirmPassword: payload.newPassword,
    }).success,
  ).toBe(true);
});
