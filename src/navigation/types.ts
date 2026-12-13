import type { NavigatorScreenParams } from '@react-navigation/native';
import type { StackScreenProps } from '@react-navigation/stack';

import type { Paths } from '@/navigation/paths';

import type { ChatScenario } from '@/screens/Planner/demo';
import type { PlannerMedia } from '@/screens/Planner/media';

export type RootScreenProps<
  S extends keyof RootStackParamList = keyof RootStackParamList,
> = StackScreenProps<RootStackParamList, S>;

export type RootStackParamList = {
  [Paths.ActivityCreate]: undefined;
  [Paths.ActivityDetail]: { id: number };
  [Paths.ActivityEdit]: { id: number };
  [Paths.ChangePassword]: undefined;
  [Paths.Dashboard]: NavigatorScreenParams<RootTabParamList> | undefined;
  [Paths.EditProfile]: undefined;
  [Paths.ForgotPassword]: undefined;
  [Paths.Landing]: undefined;
  [Paths.Login]: { email?: string } | undefined;
  [Paths.Notifications]: undefined;
  [Paths.PlannerChat]:
    | {
        conversationId?: string;
        media?: PlannerMedia;
        message?: string;
      }
    | undefined;
  [Paths.PlannerConversations]: undefined;
  [Paths.PlannerPreview]: {
    attachment?: 'document' | 'image';
    message?: string;
    scenario: ChatScenario;
  };
  [Paths.Register]: undefined;
  [Paths.Security]: undefined;
  [Paths.VerifyEmail]: { email: string; message?: string };
};

export type RootTabParamList = {
  [Paths.Aktivitas]: undefined;
  [Paths.Beranda]: undefined;
  [Paths.Pengaturan]: undefined;
  [Paths.Riwayat]: undefined;
  [Paths.Sara]: undefined;
};
