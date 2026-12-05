export const radius = [4, 8, 12, 16, 24, 1000] as const;
export const spacing = [2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

// Retained until existing screen layouts are migrated to Meridian.
export const legacyRadius = [1, 3, 5, 6, 10, 13, 18, 19, 100, 125] as const;
export const legacySpacing = [
  1, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15, 17, 21, 22, 23, 27, 28, 80,
] as const;

export const sizes = {
  avatarLarge: 56,
  avatarMedium: 40,
  avatarSmall: 32,
  avatarXLarge: 72,
  controlComfortable: 52,
  controlLarge: 56,
  controlMedium: 48,
  controlSmall: 40,
  iconLarge: 24,
  iconMedium: 20,
  iconSmall: 16,
  touchTarget: 44,
} as const;
