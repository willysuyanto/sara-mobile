import type { ReactNode } from 'react';

import { View } from 'react-native';

import { useTheme } from '@/theme';

import { BrandLogo } from '@/components/atoms';

type Properties = {
  readonly trailing?: ReactNode;
};

function BrandHeader({ trailing = undefined }: Properties) {
  const { layout } = useTheme();

  return (
    <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
      <BrandLogo size="sm" />
      {trailing}
    </View>
  );
}

export default BrandHeader;
