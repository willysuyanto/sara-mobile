import type { PlannerSuggestion } from '@/mocks/mainFlow';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, ScrollView, View } from 'react-native';

import { useTheme } from '@/theme';

import { AssetByVariant, Text } from '@/components/atoms';
import {
  BrandHeader,
  ChatComposer,
  PromptSuggestionPill,
} from '@/components/molecules';
import { SafeScreen } from '@/components/templates';

import { plannerSuggestions } from '@/mocks/mainFlow';

type Properties = {
  readonly suggestions?: readonly PlannerSuggestion[];
};

const HERO_HEIGHT = 192;

function PlannerScreen({ suggestions = plannerSuggestions }: Properties) {
  const { t } = useTranslation();
  const { backgrounds, gutters, layout } = useTheme();
  const [draft, setDraft] = useState('');

  const send = () => {
    Alert.alert(t('main_flow.common.unavailable'));
  };

  return (
    <SafeScreen
      edges={['left', 'right', 'top']}
      style={backgrounds.backgroundPrimary}
    >
      <KeyboardAvoidingView behavior="padding" style={layout.flex_1}>
        <ScrollView
          contentContainerStyle={[
            gutters.paddingHorizontal_24,
            gutters.paddingBottom_32,
            gutters.paddingTop_16,
            { gap: 24 },
          ]}
          keyboardShouldPersistTaps="always"
          showsVerticalScrollIndicator={false}
        >
          <BrandHeader
            trailing={
              <Text color="actionPrimary" variant="label">
                {t('main_flow.planner.role')}
              </Text>
            }
          />

          <View style={[layout.itemsCenter, gutters.gap_8]}>
            <AssetByVariant
              accessible={false}
              path="planning-agent-hero"
              resizeMode="contain"
              style={{ height: HERO_HEIGHT, width: '100%' }}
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
              variant="body"
            >
              {t('main_flow.planner.subtitle')}
            </Text>
          </View>

          {suggestions.length > 0 ? (
            <View style={gutters.gap_8}>
              <Text
                color="textSupporting"
                style={{ textTransform: 'uppercase' }}
                variant="caption"
              >
                {t('main_flow.planner.suggestionsHeading')}
              </Text>
              {suggestions.map((suggestion) => (
                <PromptSuggestionPill
                  icon={suggestion.icon}
                  key={suggestion.id}
                  label={t(`main_flow.planner.suggestions.${suggestion.id}`)}
                  onPress={() => {
                    setDraft(
                      t(`main_flow.planner.suggestions.${suggestion.id}`),
                    );
                  }}
                />
              ))}
            </View>
          ) : undefined}

          <View style={gutters.gap_8}>
            <ChatComposer
              onChangeText={setDraft}
              onSend={send}
              placeholder={t('main_flow.planner.placeholder')}
              value={draft}
            />
            <Text
              color="textSupporting"
              style={{ textAlign: 'center' }}
              variant="caption"
            >
              {t('main_flow.planner.trust')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

export default PlannerScreen;
