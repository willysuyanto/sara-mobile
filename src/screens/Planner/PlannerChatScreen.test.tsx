import type { ComponentProps } from 'react';

import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import Toast from 'react-native-toast-message';

import { useSession } from '@/hooks/domain/auth/session';
import { ConversationV2 } from '@/hooks/domain/planner/conversationV2';
import { Paths } from '@/navigation/paths';

import {
  plannerCommand,
  plannerIds,
  plannerPreviewFixture,
  plannerSavedFixture,
} from '@/tests/fixtures/plannerApi';
import TestAppWrapper from '@/tests/TestAppWrapper';

import PlannerChatScreen from './PlannerChatScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  usePreventRemove: jest.fn(),
}));
jest.mock('@/hooks/domain/planner/conversationV2', () => ({
  ConversationV2: { detail: jest.fn(), turn: jest.fn() },
}));
jest.mock('@/hooks/domain/planner/pendingTurn', () => ({
  clearPending: jest.fn(),
  newTurnId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  readPending: jest.fn(),
  writePending: jest.fn(),
}));
jest.mock('@/hooks/domain/planner/plannerService', () => ({
  PlannerServices: { extract: jest.fn() },
  plannerTimeZone: () => 'Asia/Jakarta',
}));
const unsubscribe = () => {};
const SAVE_TOAST_DURATION = 3000;
const navigation = {
  addListener: jest.fn(() => unsubscribe),
  dispatch: jest.fn(),
  goBack: jest.fn(),
  navigate: jest.fn(),
};

it('renders a reopened draft and sends a revision as a message', async () => {
  const preview = plannerPreviewFixture();
  jest.mocked(ConversationV2.detail).mockResolvedValue({
    createdAt: new Date().toISOString(),
    draft: { ...preview, options: [], state: 'READY', version: 1 },
    idConversation: plannerIds.conversation,
    items: [],
    messages: [
      {
        content: { reply: 'Ini drafnya' },
        createdAt: new Date().toISOString(),
        idMessage: '1',
        role: 'ASSISTANT',
      },
    ],
    saved: [],
    timeZone: 'Asia/Jakarta',
    title: 'Belajar',
    updatedAt: new Date().toISOString(),
  });
  useSession.setState({
    session: {
      status: 'signedIn',
      user: { email: 'jane@example.test', id: 1, name: 'Jane' },
    },
  });
  render(
    <PlannerChatScreen
      {...({
        navigation,
        route: {
          key: 'chat',
          name: Paths.PlannerChat,
          params: { conversationId: plannerIds.conversation },
        },
      } as unknown as ComponentProps<typeof PlannerChatScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );
  expect(await screen.findByText('Ini drafnya')).toBeOnTheScreen();
  expect(
    screen.getByRole('header', { name: 'Belajar algoritma' }),
  ).toBeOnTheScreen();
  fireEvent.changeText(screen.getByTestId('planner-input'), plannerCommand);
  fireEvent.press(screen.getByRole('button', { name: 'Kirim rencana' }));
  await waitFor(() => {
    expect(ConversationV2.turn).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'message',
        conversationId: plannerIds.conversation,
        text: plannerCommand,
      }),
      expect.anything(),
    );
  });
  useSession.setState(useSession.getInitialState());
});

it('shows a timed success toast after a confirmed save', async () => {
  const toast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
  const draft = {
    ...plannerPreviewFixture(),
    options: [],
    state: 'READY' as const,
    version: 1,
  };
  jest.mocked(ConversationV2.detail).mockResolvedValue({
    createdAt: new Date().toISOString(),
    draft,
    idConversation: plannerIds.conversation,
    items: [],
    messages: [],
    saved: [],
    timeZone: 'Asia/Jakarta',
    title: 'Belajar',
    updatedAt: new Date().toISOString(),
  });
  jest.mocked(ConversationV2.turn).mockResolvedValue({
    conversationId: plannerIds.conversation,
    draft: { ...draft, state: 'CONFIRMED' },
    items: [],
    replayed: false,
    reply: 'Sudah disimpan',
    saved: [plannerSavedFixture],
    serverTime: new Date().toISOString(),
    status: 'saved',
    turnId: plannerIds.firstItem,
  });
  useSession.setState({
    session: {
      status: 'signedIn',
      user: { email: 'jane@example.test', id: 1, name: 'Jane' },
    },
  });
  render(
    <PlannerChatScreen
      {...({
        navigation,
        route: {
          key: 'chat',
          name: Paths.PlannerChat,
          params: { conversationId: plannerIds.conversation },
        },
      } as unknown as ComponentProps<typeof PlannerChatScreen>)}
    />,
    { wrapper: TestAppWrapper },
  );
  fireEvent.press(
    await screen.findByRole('button', { name: 'Simpan ke jadwal' }),
  );
  await waitFor(() => {
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        autoHide: true,
        type: 'success',
        visibilityTime: SAVE_TOAST_DURATION,
      }),
    );
  });
  toast.mockRestore();
  useSession.setState(useSession.getInitialState());
});
