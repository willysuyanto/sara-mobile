import * as z from 'zod';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const EMAIL_MAX_LENGTH = 254;
const FULL_NAME_MIN_LENGTH = 2;
const FULL_NAME_MAX_LENGTH = 100;
const OTP_LENGTH = 6;
const REFRESH_TOKEN_HEX_LENGTH = 64;
const RESET_TOKEN_LIFETIME_SECONDS = 600;

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*\d)\S+$/i;
const NAME_LETTER_PATTERN = /\p{L}/u;
const OTP_PATTERN = new RegExp(String.raw`^\d{${OTP_LENGTH}}$`, 'u');
const TOKEN_PATTERN = /^[\w+./~-]+=*$/;
const REFRESH_TOKEN_PATTERN = new RegExp(
  String.raw`^[\da-f]{${REFRESH_TOKEN_HEX_LENGTH}}$`,
  'u',
);

/**
 * Zod messages are translation keys resolved through `t()` in the screens, so
 * the schema stays language-agnostic.
 */
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH, 'validation_email_invalid')
  .pipe(z.email('validation_email_invalid'));

const fullName = z
  .string()
  .trim()
  .min(FULL_NAME_MIN_LENGTH, 'validation_fullName_invalid')
  .max(FULL_NAME_MAX_LENGTH, 'validation_fullName_invalid')
  .regex(NAME_LETTER_PATTERN, 'validation_fullName_invalid');

const registrationPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, 'validation_password_invalid')
  .max(PASSWORD_MAX_LENGTH, 'validation_password_invalid')
  .regex(PASSWORD_PATTERN, 'validation_password_invalid');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'validation_password_required'),
});

export const registerSchema = z
  .object({
    acceptedTerms: z.boolean().refine((accepted) => accepted, {
      message: 'validation_terms_required',
    }),
    email,
    fullName,
    password: registrationPassword,
  })
  .transform((values) => ({
    email: values.email,
    fullName: values.fullName,
    password: values.password,
  }));

export const forgotPasswordSchema = z.object({
  email,
});

export const verifyEmailSchema = z.object({
  code: z.string().regex(OTP_PATTERN, 'validation_code_invalid'),
  email,
});

export const resendOtpSchema = z.object({
  email,
});

export const authUserSchema = z.object({
  email: z.email(),
  id: z.number(),
  name: z.string(),
});

export const meUserSchema = authUserSchema.extend({
  emailVerified: z.boolean(),
  phoneNumber: z.string().nullable().optional(),
  photoPath: z.string().nullable().optional(),
  photoUpdatedAt: z.string().nullable().optional(),
});

export const tokenSchema = z.string().regex(TOKEN_PATTERN, 'common_error');

export const refreshTokenSchema = z
  .string()
  .regex(REFRESH_TOKEN_PATTERN, 'common_error');

export const resetPasswordSchema = z
  .object({
    confirmPassword: registrationPassword,
    email,
    newPassword: registrationPassword,
    resetToken: refreshTokenSchema,
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'validation_password_mismatch',
    path: ['confirmPassword'],
  });

export const resetOtpResultSchema = z.object({
  expiresIn: z.literal(RESET_TOKEN_LIFETIME_SECONDS),
  resetToken: refreshTokenSchema,
});

export const sessionTokensSchema = z.object({
  expiresIn: z.number().int().positive(),
  refreshExpiresAt: z.string(),
  refreshToken: refreshTokenSchema,
  sessionId: z.uuid(),
  token: tokenSchema,
});

export const sessionSchema = sessionTokensSchema.extend({
  user: authUserSchema,
});

export type AuthUser = z.infer<typeof authUserSchema>;
export type ForgotPasswordPayload = z.infer<typeof forgotPasswordSchema>;
export type LoginPayload = z.infer<typeof loginSchema>;
export type MeUser = z.infer<typeof meUserSchema>;
export type RegisterPayload = z.infer<typeof registerSchema>;
export type ResendOtpPayload = z.infer<typeof resendOtpSchema>;
export type ResetPasswordPayload = z.infer<typeof resetPasswordSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type SessionTokens = z.infer<typeof sessionTokensSchema>;
export type VerifyEmailPayload = z.infer<typeof verifyEmailSchema>;
