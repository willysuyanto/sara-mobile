import type { ComponentProps, EffectCallback } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { useSession } from '@/hooks/domain/auth/session';
import { ConversationV2 } from '@/hooks/domain/planner/conversationV2';
import { readPending } from '@/hooks/domain/planner/pendingTurn';
import { Paths } from '@/navigation/paths';
import i18n from '@/translations';

import { plannerIds } from '@/tests/fixtures/plannerApi';
import TestAppWrapper from '@/tests/TestAppWrapper';

import PlannerConversationsScreen from './PlannerConversationsScreen';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual<typeof import('@react-navigation/native')>(
    '@react-navigation/native',
  ),
  useFocusEffect: (callback: EffectCallback) => {
    jest
      .requireActual<typeof import('react')>('react')
      .useEffect(callback, [callback]);
  },
}));
jest.mock('@/hooks/domain/planner/conversationV2', () => ({
  ConversationV2: { delete: jest.fn(), list: jest.fn() },
}));
jest.mock('@/hooks/domain/planner/pendingTurn', () => ({
  readPending: jest.fn(),
}));
const PAGE_SIZE = 20;

it('searches loaded titles and opens the selected conversation', async () => {
  const timestamp = new Date().toISOString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  jest.mocked(ConversationV2.list).mockResolvedValue({
    data: [
      {
        createdAt: timestamp,
        idConversation: plannerIds.conversation,
        timeZone: 'Asia/Jakarta',
        title: 'Belajar',
        updatedAt: timestamp,
      },
      {
        createdAt: timestamp,
        idConversation: plannerIds.nextInterpretation,
        timeZone: 'Asia/Jakarta',
        title: 'Rapat',
        updatedAt: yesterday.toISOString(),
      },
    ],
    pagination: { count: 2, limit: PAGE_SIZE, offset: 0 },
    success: true,
  });
  useSession.setState({
    session: {
      status: 'signedIn',
      user: { email: 'jane@example.test', id: 1, name: 'Jane' },
    },
  });
  const navigation = { goBack: jest.fn(), push: jest.fn() };
  const { unmount } = render(
    <PlannerConversationsScreen
      {...({ navigation } as unknown as ComponentProps<
        typeof PlannerConversationsScreen
      >)}
    />,
    { wrapper: TestAppWrapper },
  );
  expect(await screen.findByText('Belajar')).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: /Hari ini ·/ })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: /Kemarin ·/ })).toBeOnTheScreen();
  fireEvent.changeText(
    screen.getByLabelText('Cari percakapan dengan SARA...'),
    'bel',
  );
  expect(screen.queryByText('Rapat')).toBeNull();
  fireEvent.press(screen.getByText('Belajar'));
  expect(navigation.push).toHaveBeenCalledWith(Paths.PlannerChat, {
    conversationId: plannerIds.conversation,
  });
  fireEvent.changeText(
    screen.getByLabelText('Cari percakapan dengan SARA...'),
    '',
  );
  await act(async () => {
    await i18n.changeLanguage('en-EN');
  });
  expect(screen.getByRole('header', { name: /Today ·/ })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: /Yesterday ·/ })).toBeOnTheScreen();
  await act(async () => {
    await i18n.changeLanguage('id-ID');
  });
  fireEvent.press(screen.getByRole('button', { name: 'Hapus chat: Belajar' }));
  expect(screen.getByText('Hapus percakapan?')).toBeOnTheScreen();
  fireEvent.press(screen.getByRole('button', { name: 'Batal' }));
  expect(ConversationV2.delete).not.toHaveBeenCalled();
  jest.mocked(readPending).mockResolvedValueOnce({
    action: 'message',
    clientTurnId: plannerIds.firstItem,
    conversationId: plannerIds.conversation,
    text: 'Belajar',
  });
  fireEvent.press(screen.getByRole('button', { name: 'Hapus chat: Belajar' }));
  fireEvent.press(screen.getByRole('button', { name: 'Hapus chat' }));
  expect(
    await screen.findByText(/Selesaikan atau coba ulang/),
  ).toBeOnTheScreen();
  expect(ConversationV2.delete).not.toHaveBeenCalled();
  jest.mocked(readPending).mockResolvedValueOnce(undefined);
  jest.mocked(ConversationV2.delete).mockResolvedValueOnce(undefined);
  jest.mocked(ConversationV2.list).mockResolvedValueOnce({
    data: [],
    pagination: { count: 0, limit: PAGE_SIZE, offset: 0 },
    success: true,
  });
  fireEvent.press(screen.getByRole('button', { name: 'Hapus chat' }));
  expect(
    await screen.findByText('Tidak ada percakapan ditemukan.'),
  ).toBeOnTheScreen();
  expect(ConversationV2.delete).toHaveBeenCalledWith(plannerIds.conversation);
  fireEvent.press(screen.getByRole('button', { name: 'Percakapan baru' }));
  expect(navigation.push).toHaveBeenLastCalledWith(Paths.PlannerChat, {});
  unmount();
  useSession.setState(useSession.getInitialState());
  await i18n.changeLanguage('id-ID');
});
