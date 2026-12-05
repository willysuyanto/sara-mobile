import { getActionPalette } from '@/theme/actions';
import {
  radius,
  semanticColorsDark,
  semanticColorsLight,
  spacing,
  textStyles,
} from '@/theme/tokens';
import type { BorderRadius } from '@/theme/types/borders';

import source from './tokens.tokens.json';

const PILL_RADIUS = 1000;
const BODY_SIZE = 16;
const DISPLAY_SIZE = 36;

describe('Meridian foundations', () => {
  it('preserves the exported theme modes and complete key parity', () => {
    expect(semanticColorsLight).toMatchObject(source.light);
    expect(semanticColorsDark).toMatchObject(source.dark);
    expect(new Set(Object.keys(semanticColorsDark))).toEqual(
      new Set(Object.keys(semanticColorsLight)),
    );
    expect(semanticColorsLight.actionPrimary).toBe('#125e4d');
    expect(semanticColorsDark.actionPrimary).toBe('#52d6b2');
    expect(semanticColorsDark.actionOnPrimary).toBe('#0b1311');
  });

  it('keeps the source scales and supports a typed 1000px pill', () => {
    const pill: BorderRadius['rounded_1000'] = { borderRadius: PILL_RADIUS };
    expect(radius).toEqual(source.radius);
    expect(spacing).toEqual(source.spacing);
    expect(pill.borderRadius).toBe(PILL_RADIUS);
  });

  it('uses exact native font faces and the semantic type scale', () => {
    expect(textStyles.heading1.fontFamily).toBe('SairaSemiBold');
    expect(textStyles.heading4.fontFamily).toBe('SairaMedium');
    expect(textStyles.body).toMatchObject({
      fontFamily: 'SourceSans3Regular',
      fontSize: BODY_SIZE,
      fontWeight: '400',
    });
    expect(textStyles.label.fontFamily).toBe('SourceSans3SemiBold');
    expect(textStyles.display.fontSize).toBe(DISPLAY_SIZE);
    expect(textStyles.bodyPrimary).toEqual(textStyles.body);
    expect(textStyles.labelButton).toEqual(textStyles.button);
    expect(textStyles.completedItem.textDecorationLine).toBe('line-through');
  });

  it.each([semanticColorsLight, semanticColorsDark])(
    'resolves action states for each theme',
    (colors) => {
      expect(getActionPalette(colors, 'primary', false).color).toBe(
        colors.actionOnPrimary,
      );
      expect(
        getActionPalette(colors, 'primary', false, true).backgroundColor,
      ).toBe(colors.actionPrimaryPressed);
      expect(getActionPalette(colors, 'secondary', false).borderColor).toBe(
        colors.borderStrong,
      );
      expect(
        getActionPalette(colors, 'secondary', false, true).backgroundColor,
      ).toBe(colors.bgSubtle);
      expect(getActionPalette(colors, 'tertiary', false).backgroundColor).toBe(
        'transparent',
      );
      expect(
        getActionPalette(colors, 'tertiary', false, true).backgroundColor,
      ).toBe(colors.bgSubtle);
      expect(getActionPalette(colors, 'soft', false).backgroundColor).toBe(
        colors.actionSecondaryBackground,
      );
      expect(
        getActionPalette(colors, 'destructive', false, true),
      ).toMatchObject({
        backgroundColor: colors.statusDangerPressed,
        color: '#ffffff',
      });
      expect(getActionPalette(colors, 'primary', true, true)).toMatchObject({
        backgroundColor: colors.bgDisabled,
        color: colors.textDisabled,
      });
      expect(
        getActionPalette(colors, 'tertiary', true, true).backgroundColor,
      ).toBe('transparent');
    },
  );
});
