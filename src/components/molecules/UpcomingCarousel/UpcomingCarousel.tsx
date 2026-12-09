import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import { CarouselIndicator } from '@/components/atoms';
import {
  EmptyState,
  SectionHeader,
  UpcomingCard,
} from '@/components/molecules';

export type UpcomingItem = {
  readonly emphasized: boolean;
  readonly id: string;
  readonly meta: string;
  readonly reminded: boolean;
  readonly status: string;
  readonly subtitle: string;
  readonly title: string;
};

type Properties = {
  readonly items: readonly UpcomingItem[];
  readonly onPressItem?: (item: UpcomingItem) => void;
  readonly onSeeAll?: () => void;
};

const CARD_STEP = 288;
const EDGE_PADDING = 24;

function UpcomingCarousel({
  items,
  onPressItem = undefined,
  onSeeAll = undefined,
}: Properties) {
  const { t } = useTranslation();
  const { gutters } = useTheme();
  const [active, setActive] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / CARD_STEP);
    setActive(Math.max(0, Math.min(items.length - 1, next)));
  };
  const renderCard = (item: UpcomingItem, fullWidth = false) => (
    <UpcomingCard
      emphasized={item.emphasized}
      fullWidth={fullWidth}
      key={item.id}
      meta={item.meta}
      onPress={
        onPressItem === undefined
          ? undefined
          : () => {
              onPressItem(item);
            }
      }
      reminded={item.reminded}
      status={item.status}
      subtitle={item.subtitle}
      title={item.title}
    />
  );

  if (items.length === 0) {
    return (
      <View style={gutters.paddingHorizontal_24}>
        <SectionHeader
          actionLabel={t('main_flow.common.seeAll')}
          onActionPress={onSeeAll}
          title={t('main_flow.dashboard.upcoming')}
        />
        <EmptyState
          description={t('main_flow.empty.upcomingBody')}
          icon="calendar-plus"
          title={t('main_flow.empty.upcomingTitle')}
        />
      </View>
    );
  }

  return (
    <View style={[gutters.gap_4]}>
      <View style={gutters.paddingHorizontal_24}>
        <SectionHeader
          actionLabel={t('main_flow.common.seeAll')}
          onActionPress={onSeeAll}
          title={t('main_flow.dashboard.upcoming')}
        />
      </View>

      {items.length === 1 ? (
        <View
          style={[
            gutters.paddingHorizontal_24,
            gutters.paddingTop_4,
            gutters.paddingBottom_12,
          ]}
          testID="upcoming-single-card"
        >
          {items.map((item) => renderCard(item, true))}
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              gutters.gap_12,
              {
                paddingBottom: 12,
                paddingHorizontal: EDGE_PADDING,
                paddingTop: 4,
              },
            ]}
            decelerationRate="fast"
            horizontal
            onMomentumScrollEnd={handleScroll}
            showsHorizontalScrollIndicator={false}
            snapToInterval={CARD_STEP}
            testID="upcoming-carousel"
          >
            {items.map((item) => renderCard(item))}
          </ScrollView>

          <CarouselIndicator active={active} count={items.length} />
        </>
      )}
    </View>
  );
}

export default UpcomingCarousel;
