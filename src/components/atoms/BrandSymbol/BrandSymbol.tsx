import type { SvgProps } from 'react-native-svg';

import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

type Properties = {
  readonly size?: number;
  readonly tone?: 'monochrome' | 'primary' | 'reversed';
} & SvgProps;

const DEFAULT_SIZE = 36;

function BrandSymbol({
  size = DEFAULT_SIZE,
  tone = 'primary',
  ...props
}: Properties) {
  const { colors } = useTheme();
  const fill =
    tone === 'reversed'
      ? colors.brandReversed
      : tone === 'monochrome'
        ? colors.brandMonochrome
        : colors.actionPrimary;

  return (
    <Svg {...props} fill="none" height={size} viewBox="0 0 64 64" width={size}>
      <Path
        d="M4 29.7 28 21.6 60 35.7v.6l-24 8.1L4 30.3Z"
        fill={
          tone === 'reversed'
            ? colors.brandFoldReversed
            : tone === 'monochrome'
              ? colors.brandFoldMonochrome
              : colors.brandFold
        }
      />
      <Path
        d="M4 29V19.5C4 9.2 11.5 4 23 4h35c1.6 0 2 .6 2 2.2 0 3.6-4.3 6.8-14 9.8L4 29Z"
        fill={fill}
      />
      <Path
        d="M60 33.5V43c0 10.3-7.5 15.5-19 15.5H6c-1.6 0-2-.6-2-2.2 0-3.6 4.3-6.8 14-9.8l42-13Z"
        fill={fill}
      />
    </Svg>
  );
}

export default BrandSymbol;
