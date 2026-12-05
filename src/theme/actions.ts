import type { Colors } from '@/theme/types/colors';

export type ActionTone =
  | 'destructive'
  | 'primary'
  | 'secondary'
  | 'soft'
  | 'tertiary';

export const getActionPalette = (
  colors: Colors,
  tone: ActionTone,
  disabled: boolean,
  pressed = false,
) => {
  if (disabled) {
    return {
      backgroundColor: tone === 'tertiary' ? 'transparent' : colors.bgDisabled,
      borderColor: tone === 'tertiary' ? 'transparent' : colors.borderDisabled,
      color: colors.textDisabled,
    };
  }

  switch (tone) {
    case 'destructive': {
      return {
        backgroundColor: pressed
          ? colors.statusDangerPressed
          : colors.statusDanger,
        borderColor: 'transparent',
        color: colors.textOnDanger,
      };
    }
    case 'secondary': {
      return {
        backgroundColor: pressed ? colors.bgSubtle : colors.bgSurface,
        borderColor: colors.borderStrong,
        color: colors.textPrimary,
      };
    }
    case 'soft': {
      return {
        backgroundColor: colors.actionSecondaryBackground,
        borderColor: 'transparent',
        color: colors.actionPrimary,
      };
    }
    case 'tertiary': {
      return {
        backgroundColor: pressed ? colors.bgSubtle : 'transparent',
        borderColor: 'transparent',
        color: colors.actionPrimary,
      };
    }
    default: {
      const backgroundColor = pressed
        ? colors.actionPrimaryPressed
        : colors.actionPrimary;
      return {
        backgroundColor,
        borderColor: backgroundColor,
        color: colors.actionOnPrimary,
      };
    }
  }
};
