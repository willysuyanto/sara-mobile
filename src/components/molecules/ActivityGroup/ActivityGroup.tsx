import { View } from 'react-native';

import { useTheme } from '@/theme';

import ActivityCard from '@/components/molecules/ActivityCard/ActivityCard';
import Card from '@/components/molecules/Card/Card';

type Properties = {
  readonly items: readonly {
    readonly done: boolean;
    readonly id: string;
    readonly reminded: boolean;
    readonly time: string;
    readonly title: string;
  }[];
  readonly onPress?: (id: string) => void;
  readonly onToggle?: (id: string) => void;
  readonly pendingIds?: readonly string[];
};

const DIVIDER_HEIGHT = 1;
const NO_PENDING_IDS: readonly string[] = [];

function ActivityGroup({
  items,
  onPress = undefined,
  onToggle = undefined,
  pendingIds = NO_PENDING_IDS,
}: Properties) {
  const { colors } = useTheme();

  return (
    <Card style={{ gap: 0, overflow: 'hidden', padding: 0 }}>
      {items.map((item, index) => (
        <View key={item.id}>
          <ActivityCard
            busy={pendingIds.includes(item.id)}
            done={item.done}
            onPress={
              onPress === undefined
                ? undefined
                : () => {
                    onPress(item.id);
                  }
            }
            onToggle={
              onToggle === undefined
                ? undefined
                : () => {
                    onToggle(item.id);
                  }
            }
            reminded={item.reminded}
            time={item.time}
            title={item.title}
          />
          {index < items.length - 1 ? (
            <View
              style={{
                backgroundColor: colors.borderSubtle,
                height: DIVIDER_HEIGHT,
              }}
              testID="activity-divider"
            />
          ) : undefined}
        </View>
      ))}
    </Card>
  );
}

export default ActivityGroup;
