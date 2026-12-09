import type { TextStyle } from 'react-native';

import source from './textStyles.json';

const bodyFamily = 'SourceSans3Regular';

const body = {
  ...source.body,
  fontFamily: bodyFamily,
  fontWeight: '400',
} as const;
const bodySmall = {
  ...source.bodySmall,
  fontFamily: bodyFamily,
  fontWeight: '400',
} as const;
const button = {
  ...source.button,
  fontFamily: 'SairaSemiBold',
  fontWeight: '600',
} as const;
const caption = {
  ...source.caption,
  fontFamily: bodyFamily,
  fontWeight: '400',
} as const;
const codeInput = {
  ...source.codeInput,
  fontFamily: 'SairaMedium',
  fontVariant: ['tabular-nums'] satisfies TextStyle['fontVariant'],
  fontWeight: '500',
} as const;
const display = {
  ...source.display,
  fontFamily: 'SairaSemiBold',
  fontWeight: '600',
} as const;
const heading1 = {
  ...source.heading1,
  fontFamily: 'SairaSemiBold',
  fontWeight: '600',
} as const;
const heading2 = {
  ...source.heading2,
  fontFamily: 'SairaSemiBold',
  fontWeight: '600',
} as const;
const heading3 = {
  ...source.heading3,
  fontFamily: 'SairaSemiBold',
  fontWeight: '600',
} as const;
const heading4 = {
  ...source.heading4,
  fontFamily: 'SairaMedium',
  fontWeight: '500',
} as const;
const label = {
  ...source.label,
  fontFamily: 'SourceSans3SemiBold',
  fontWeight: '600',
} as const;

export const textStyles = {
  accentPrimary: heading2,
  body,
  bodyPrimary: body,
  bodySecondary: bodySmall,
  bodySmall,
  brandCaption: bodySmall,
  button,
  caption,
  captionPrimary: caption,
  captionSecondary: caption,
  captionSmall: caption,
  captionStrong: {
    ...caption,
    fontFamily: 'SourceSans3SemiBold',
    fontWeight: '600',
  },
  codeInput,
  completedItem: { ...heading4, textDecorationLine: 'line-through' },
  display,
  displayBrand: display,
  heading1,
  heading2,
  heading3,
  heading4,
  headingBrand: heading1,
  headingPrimary: heading1,
  headingSecondary: heading2,
  headingTertiary: heading3,
  label,
  labelActive: label,
  labelButton: button,
  labelButtonSmall: label,
  labelControl: label,
  labelLink: label,
  labelMuted: caption,
  labelPrimary: label,
  labelSecondary: label,
  labelStatus: caption,
  overlinePrimary: label,
  overlineSecondary: caption,
  overlineSmall: caption,
  systemSignal: caption,
  titleDisabled: heading4,
  titlePrimary: heading4,
  titleSecondary: heading3,
  wordmark: { ...heading1, letterSpacing: 0.64, lineHeight: 36 },
} as const;

export type TypographyVariant = keyof typeof textStyles;
