import type { PlannerScenario } from './demo';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

import { Lucide } from '@react-native-vector-icons/lucide/static';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  View,
} from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps, RootTabParamList } from '@/navigation/types';
import { useTheme } from '@/theme';
import { sizes } from '@/theme/tokens';

import { AssetByVariant, BrandLogo, Text } from '@/components/atoms';
import { ChatComposer, PromptSuggestionPill } from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import PlannerMediaOverlays from './PlannerMediaOverlays';
import PlannerPreviewMenu from './PlannerPreviewMenu';
import usePlannerMedia from './usePlannerMedia';

type Properties = CompositeScreenProps<
  BottomTabScreenProps<RootTabParamList, Paths.Sara>,
  RootScreenProps<Paths.Dashboard>
>;
const HERO_HEIGHT = 132;
const HERO_WIDTH = 236;
const HEADER_HEIGHT = 60;
const CONVERSATION_CHIP_HEIGHT = 36;
const SUGGESTIONS = [
  { icon: 'calendar', id: 'review' },
  { icon: 'sparkles', id: 'meeting' },
  { icon: 'image', id: 'photo' },
] as const;

function PlannerScreen({ navigation }: Properties) {
  const { t } = useTranslation();
  const { backgrounds, borders, colors, gutters, layout } = useTheme();
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState(false);
  const media = usePlannerMedia(navigation);
  const open = (message?: string) => {
    Keyboard.dismiss();
    navigation.navigate(Paths.PlannerChat, {
      media: media.take(),
      message,
    });
  };
  const choose = (next: PlannerScenario) => {
    if (__DEV__ && next !== 'landing')
      navigation.navigate(Paths.PlannerPreview, { scenario: next });
  };
  return (
    <SafeScreen
      edges={['left', 'right', 'top']}
      style={backgrounds.backgroundPrimary}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={layout.flex_1}
        testID="planner-landing-keyboard-view"
      >
        <View
          style={[
            layout.row,
            layout.itemsCenter,
            layout.justifyBetween,
            gutters.paddingHorizontal_24,
            gutters.paddingVertical_12,
            { minHeight: HEADER_HEIGHT },
          ]}
        >
          <BrandLogo size="sm" />
          <Pressable
            accessibilityHint={__DEV__ ? t('planning.review.hint') : undefined}
            accessibilityLabel={t('planning.conversations.label')}
            accessibilityRole="button"
            onLongPress={
              __DEV__
                ? () => {
                    Keyboard.dismiss();
                    setReview(true);
                  }
                : undefined
            }
            onPress={() => {
              Keyboard.dismiss();
              navigation.navigate(Paths.PlannerConversations);
            }}
            style={[layout.justifyCenter, { minHeight: sizes.touchTarget }]}
            testID="planner-review-trigger"
          >
            {({ pressed }) => (
              <View
                style={[
                  layout.row,
                  layout.itemsCenter,
                  gutters.gap_8,
                  gutters.paddingHorizontal_12,
                  borders.rounded_1000,
                  {
                    backgroundColor: pressed
                      ? colors.actionSecondaryBackground
                      : colors.bgSubtle,
                    minHeight: CONVERSATION_CHIP_HEIGHT,
                  },
                ]}
              >
                <Lucide
                  accessible={false}
                  color={colors.actionPrimary}
                  name="message-circle"
                  size={sizes.iconSmall}
                />
                <Text color="actionPrimary" variant="captionStrong">
                  {t('planning.conversations.label')}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={[
            gutters.paddingHorizontal_24,
            gutters.paddingTop_4,
            gutters.gap_12,
            { flexGrow: 1 },
          ]}
          keyboardShouldPersistTaps="handled"
          style={layout.flex_1}
          testID="planner-landing-content"
        >
          <View style={layout.flex_1} />
          <View style={[layout.itemsCenter, gutters.gap_8]}>
            <AssetByVariant
              accessible={false}
              path="planning-agent-hero"
              resizeMode="contain"
              style={{
                height: HERO_HEIGHT,
                maxWidth: '100%',
                width: HERO_WIDTH,
              }}
              variantOverride="default"
            />
            <Text
              accessibilityRole="header"
              style={{ textAlign: 'center' }}
              variant="heading2"
            >
              {t('main_flow.planner.title')}
            </Text>
            <Text
              color="textSupporting"
              style={{ textAlign: 'center' }}
              variant="bodySmall"
            >
              {t('main_flow.planner.subtitle')}
            </Text>
          </View>
          <View style={layout.flex_1} />
          <View style={gutters.gap_8}>
            <Text color="textSupporting" variant="captionStrong">
              {t('main_flow.planner.suggestionsHeading')}
            </Text>
            {SUGGESTIONS.map((suggestion) => (
              <PromptSuggestionPill
                disabled={media.busy || media.recording}
                icon={suggestion.icon}
                key={suggestion.id}
                label={t(`main_flow.planner.suggestions.${suggestion.id}`)}
                onPress={() => {
                  if (suggestion.id === 'photo') {
                    Keyboard.dismiss();
                    media.openSheet();
                  } else {
                    setDraft(t(`planning.api.prompts.${suggestion.id}`));
                  }
                }}
              />
            ))}
          </View>
        </ScrollView>
        <View
          style={[
            gutters.paddingHorizontal_24,
            gutters.paddingVertical_12,
            gutters.gap_8,
          ]}
          testID="planner-landing-footer"
        >
          <ChatComposer
            {...media.composer}
            disabled={media.busy}
            onAttach={() => {
              media.openSheet();
            }}
            onChangeText={setDraft}
            onImage={() => {
              media.openSheet();
            }}
            onRemoveAttachment={() => {
              media.remove();
            }}
            onSend={() => {
              if (media.asset || draft.trim()) {
                open(draft.trim() || undefined);
                setDraft('');
              }
            }}
            onVoice={() => {
              void media.voice();
            }}
            placeholder={t('main_flow.planner.placeholder')}
            value={draft}
          />
        </View>
      </KeyboardAvoidingView>
      <PlannerPreviewMenu
        onClose={() => {
          setReview(false);
        }}
        onSelect={choose}
        visible={review}
      />
      <PlannerMediaOverlays media={media} />
    </SafeScreen>
  );
}

export default PlannerScreen;
