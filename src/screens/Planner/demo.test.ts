import type { DemoAction } from './demo';

import { createDemoState, plannerDemoReducer, reminderClock } from './demo';

it('clarifies, revises and confirms the same draft without losing its identity or notes', () => {
  let state = createDemoState('clarifying', 'Belajar besok');
  const actions: DemoAction[] = [
    { text: 'Jam 10', time: '10.00', type: 'clarify' },
    { text: 'Jam 19', time: '19.00', type: 'revise' },
    { text: 'Bawa buku', type: 'notes' },
    { type: 'send' },
    { text: 'Oke, simpan jadwalnya ya!', type: 'input' },
    { type: 'send' },
  ];
  for (const action of actions) state = plannerDemoReducer(state, action);
  expect(state.scenario).toBe('saved');
  expect(state.plans[0]).toMatchObject({
    id: 'demo-algorithms',
    notes: 'Bawa buku',
    time: '19.00',
  });
  expect(state.history[0].userText).toBe('Belajar besok');
  expect(new Set(state.history.map((turn) => turn.id)).size).toBe(
    state.history.length,
  );
  expect(plannerDemoReducer(state, { text: 'Oke', type: 'save' })).toBe(state);
});

it('saves only selected photo drafts and refuses an empty selection', () => {
  let state = createDemoState('photo');
  state = plannerDemoReducer(state, { id: 'demo-report', type: 'select' });
  expect(
    plannerDemoReducer(state, { text: 'Simpan', type: 'save' }).plans.map(
      (plan) => plan.id,
    ),
  ).toEqual(['demo-quiz']);
  state = plannerDemoReducer(state, { id: 'demo-quiz', type: 'select' });
  expect(plannerDemoReducer(state, { text: 'Simpan', type: 'save' })).toBe(
    state,
  );
});

it('keeps conflict data on save-anyway and changes only the time for an alternative', () => {
  const state = createDemoState('conflict');
  expect(
    plannerDemoReducer(state, { text: 'Tetap simpan', type: 'save' }).plans,
  ).toEqual(state.plans);
  expect(
    plannerDemoReducer(state, { text: '14.30', time: '14.30', type: 'revise' })
      .plans[0],
  ).toEqual({ ...state.plans[0], time: '14.30' });
});

it('preserves voice transcription and draft details when stopping listening', () => {
  const state = createDemoState('voice', undefined, undefined, 'Bawa slide');
  expect(plannerDemoReducer(state, { type: 'send' })).toBe(state);
  const stopped = plannerDemoReducer(state, { type: 'stopListening' });
  expect(stopped.input).toBe('Bawa slide');
  expect(stopped.plans).toEqual(state.plans);
  expect(stopped.listening).toBe(false);
});

it('retains the failed message in history when retry succeeds', () => {
  const state = createDemoState('error', 'Pesan asli');
  const retried = plannerDemoReducer(state, {
    text: 'Pesan asli',
    type: 'clarify',
  });
  expect(retried.history[0]).toMatchObject({
    scenario: 'error',
    userText: 'Pesan asli',
  });
  expect(retried.plans).toEqual(state.plans);
});

it('keeps whitespace sends inert and wraps reminders across midnight', () => {
  const state = { ...createDemoState('draft'), input: '  \n ' };
  expect(plannerDemoReducer(state, { type: 'send' })).toBe(state);
  expect(
    reminderClock({ ...state.plans[0], reminder: 15, time: '00.05' }),
  ).toBe('23.50');
});

it('keeps pending drafts and unique selections across repeated sample attachments', () => {
  const initial = createDemoState('revised');
  const first = plannerDemoReducer(initial, {
    attachment: 'image',
    type: 'attach',
  });
  const second = plannerDemoReducer(first, {
    attachment: 'document',
    type: 'attach',
  });
  expect(second.plans[0]).toEqual(initial.plans[0]);
  expect(new Set(second.plans.map((plan) => plan.id)).size).toBe(
    second.plans.length,
  );
  expect(second.selected).toEqual(second.plans.map((plan) => plan.id));
});

it('appends the local transcript without discarding typed text or an existing draft', () => {
  const initial = { ...createDemoState('draft'), input: 'Bawa buku' };
  const voice = plannerDemoReducer(initial, {
    text: 'Catatan suara',
    transcript: 'dan slide',
    type: 'voice',
  });
  expect(voice.input).toBe('Bawa buku dan slide');
  expect(voice.plans).toEqual(initial.plans);
  const stopped = plannerDemoReducer(voice, { type: 'stopListening' });
  expect(plannerDemoReducer(stopped, { type: 'send' }).plans[0].notes).toBe(
    'Bawa buku dan slide',
  );
});
