import type { TextProps as RNTextProperties } from 'react-native';

import type { TypographyVariant } from '@/theme/tokens';
import type { Colors } from '@/theme/types/colors';

import Text from '@/components/atoms/Text/Text';

type Properties = {
  readonly color?: ({} & string) | keyof Colors;
  readonly segments: readonly Segment[];
  readonly variant?: TypographyVariant;
} & Omit<RNTextProperties, 'children'>;

type Segment = {
  readonly color?: ({} & string) | keyof Colors;
  readonly text: string;
  readonly variant?: TypographyVariant;
};

function RichText({
  color = undefined,
  segments,
  variant = undefined,
  ...props
}: Properties) {
  return (
    <Text {...props} color={color} variant={variant}>
      {segments.map((segment) => (
        <Text
          {...(segment.color === undefined ? {} : { color: segment.color })}
          key={segment.text}
          {...(segment.variant === undefined
            ? {}
            : { variant: segment.variant })}
        >
          {segment.text}
        </Text>
      ))}
    </Text>
  );
}

export default RichText;
