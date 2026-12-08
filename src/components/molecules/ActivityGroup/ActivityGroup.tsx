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
  readonly onToggle?: (id: string) => void;
};

const DIVIDER_HEIGHT = 1;
const DIVIDER_INSET = 16;

function ActivityGroup({ items, onToggle = undefined }: Properties) {
  const { colors } = useTheme();

  return (
    <Card style={{ gap: 0, overflow: 'hidden', padding: 0 }}>
      {items.map((item, index) => (
        <View key={item.id}>
          <ActivityCard
            done={item.done}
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
                marginLeft: DIVIDER_INSET,
              }}
            />
          ) : undefined}
        </View>
      ))}
    </Card>
  );
}

export default ActivityGroup;
