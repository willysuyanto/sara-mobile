import type { ImageSourcePropType } from 'react-native';

import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Avatar, IconButton, Text } from '@/components/atoms';

type Properties = {
  readonly email: string;
  readonly initials: string;
  readonly name: string;
  readonly onEdit?: () => void;
  readonly source?: ImageSourcePropType;
};

function ProfileCard({
  email,
  initials,
  name,
  onEdit = undefined,
  source = undefined,
}: Properties) {
  const { t } = useTranslation();
  const { borders, colors, gutters, layout } = useTheme();

  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        borders.rounded_16,
        gutters.padding_16,
        gutters.gap_12,
        {
          backgroundColor: colors.bgSurface,
          borderColor: colors.borderSubtle,
          borderWidth: 1,
          overflow: 'hidden',
        },
      ]}
    >
      <AssetByVariant
        accessible={false}
        path="botanical-accent"
        resizeMode="contain"
        style={{
          bottom: -8,
          height: 72,
          opacity: 0.5,
          position: 'absolute',
          right: 24,
          width: 96,
        }}
      />

      <Avatar initials={initials} size="lg" source={source} />

      <View style={[layout.flex_1, gutters.gap_4]}>
        <Text variant="heading4">{name}</Text>
        <Text color="textSupporting" variant="bodySmall">
          {email}
        </Text>
      </View>

      {onEdit ? (
        <IconButton
          accessibilityLabel={t('main_flow.common.editProfile')}
          icon="pencil"
          onPress={onEdit}
          shape="circle"
          variant="soft"
        />
      ) : undefined}
    </View>
  );
}

export default ProfileCard;
