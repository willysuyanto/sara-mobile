import { DarkTheme, DefaultTheme } from '@react-navigation/native';

import {
  legacyRadius,
  legacySpacing,
  radius,
  semanticColorsDark,
  semanticColorsLight,
  spacing,
} from '@/theme/tokens';
import type { ThemeConfiguration } from '@/theme/types/config';

export const enum Variant {
  DARK = 'dark',
}

const colorsLight = {
  ...semanticColorsLight,
} as const;

const colorsDark = {
  ...semanticColorsDark,
} as const;

const fontSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 80] as const;

const gutters = [...spacing, ...legacySpacing] as const;

export const config = {
  backgrounds: colorsLight,
  borders: {
    colors: colorsLight,
    radius: [...radius, ...legacyRadius],
    widths: [1, 2],
  },
  colors: colorsLight,
  fonts: {
    colors: colorsLight,
    sizes: fontSizes,
  },
  gutters,
  navigationColors: {
    ...DefaultTheme.colors,
    background: colorsLight.bgCanvas,
    border: colorsLight.borderSubtle,
    card: colorsLight.bgSurface,
    notification: colorsLight.statusDanger,
    primary: colorsLight.actionPrimary,
    text: colorsLight.textPrimary,
  },
  variants: {
    dark: {
      backgrounds: colorsDark,
      borders: {
        colors: colorsDark,
      },
      colors: colorsDark,
      fonts: {
        colors: colorsDark,
      },
      navigationColors: {
        ...DarkTheme.colors,
        background: colorsDark.bgCanvas,
        border: colorsDark.borderSubtle,
        card: colorsDark.bgSurface,
        notification: colorsDark.statusDanger,
        primary: colorsDark.actionPrimary,
        text: colorsDark.textPrimary,
      },
    },
  },
} as const satisfies ThemeConfiguration;
