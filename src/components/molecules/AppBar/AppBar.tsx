import { View } from 'react-native';

import { useTheme } from '@/theme';

import { BrandLogo } from '@/components/atoms';
import Avatar from '@/components/atoms/Avatar/Avatar';

type Properties = { readonly initials?: string };

function AppBar({ initials = 'A' }: Properties) {
  const { layout } = useTheme();

  return (
    <View style={[layout.row, layout.itemsCenter, layout.justifyBetween]}>
      <BrandLogo />
      <Avatar initials={initials} />
    </View>
  );
}

export default AppBar;
