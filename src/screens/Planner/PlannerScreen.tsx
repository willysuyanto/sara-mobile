import type { ChatScenario, PlannerScenario } from './demo';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';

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

import { AssetByVariant, BrandLogo, Button, Text } from '@/components/atoms';
import { ChatComposer, PromptSuggestionPill } from '@/components/molecules';
import { BottomSheet } from '@/components/organisms';
import { SafeScreen } from '@/components/templates';

import PlannerPreviewMenu from './PlannerPreviewMenu';

type Properties = CompositeScreenProps<
  BottomTabScreenProps<RootTabParamList, Paths.Sara>,
  RootScreenProps<Paths.Dashboard>
>;
const HERO_HEIGHT = 132;
const HERO_WIDTH = 236;
const HEADER_HEIGHT = 60;
const SUGGESTIONS = [
  { icon: 'calendar', id: 'review' },
  { icon: 'sparkles', id: 'meeting' },
  { icon: 'image', id: 'photo' },
] as const;

function PlannerScreen({ navigation }: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters, layout } = useTheme();
  const [draft, setDraft] = useState('');
  const [scenario, setScenario] = useState<ChatScenario>('clarifying');
  const [review, setReview] = useState(false);
  const [attachmentSheet, setAttachmentSheet] = useState(false);
  const open = (
    next: ChatScenario,
    attachment?: 'document' | 'image',
    message?: string,
  ) => {
    if (!__DEV__) return;
    Keyboard.dismiss();
    setAttachmentSheet(false);
    navigation.navigate(Paths.PlannerChat, {
      attachment,
      message,
      scenario: next,
    });
  };
  const choose = (next: PlannerScenario) => {
    if (next !== 'landing') open(next);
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
            disabled={!__DEV__}
            onLongPress={() => {
              Keyboard.dismiss();
              setReview(true);
            }}
            testID="planner-review-trigger"
          >
            <Text color="actionPrimary" variant="captionStrong">
              {t('main_flow.planner.role')}
            </Text>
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
                disabled={!__DEV__}
                icon={suggestion.icon}
                key={suggestion.id}
                label={t(`main_flow.planner.suggestions.${suggestion.id}`)}
                onPress={() => {
                  if (suggestion.id === 'photo') {
                    Keyboard.dismiss();
                    setAttachmentSheet(true);
                  } else {
                    setDraft(
                      t(`main_flow.planner.suggestions.${suggestion.id}`),
                    );
                    setScenario(
                      suggestion.id === 'meeting' ? 'conflict' : 'clarifying',
                    );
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
            disabled={!__DEV__}
            onAttach={() => {
              Keyboard.dismiss();
              setAttachmentSheet(true);
            }}
            onChangeText={setDraft}
            onImage={() => {
              Keyboard.dismiss();
              setAttachmentSheet(true);
            }}
            onSend={() => {
              if (draft.trim()) open(scenario, undefined, draft.trim());
            }}
            onVoice={() => {
              open('voice');
            }}
            placeholder={t('main_flow.planner.placeholder')}
            value={draft}
          />
          {__DEV__ ? undefined : (
            <Text
              color="textSupporting"
              style={{ textAlign: 'center' }}
              variant="caption"
            >
              {t('planning.review.releaseNotice')}
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
      <PlannerPreviewMenu
        onClose={() => {
          setReview(false);
        }}
        onSelect={choose}
        visible={review}
      />
      <BottomSheet
        onClose={() => {
          setAttachmentSheet(false);
        }}
        title={t('planning.attachTitle')}
        visible={attachmentSheet}
      >
        <Text color="textSupporting" variant="bodySmall">
          {t('planning.review.notice')}
        </Text>
        <Button
          label={t('planning.samplePhoto')}
          onPress={() => {
            open('photo', 'image');
          }}
          variant="secondary"
        />
        <Button
          label={t('planning.sampleDocument')}
          onPress={() => {
            open('photo', 'document');
          }}
          variant="secondary"
        />
      </BottomSheet>
    </SafeScreen>
  );
}

export default PlannerScreen;
