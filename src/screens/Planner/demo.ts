export const PLANNER_SCENARIOS = [
  'landing',
  'clarifying',
  'draft',
  'revised',
  'saved',
  'photo',
  'voice',
  'conflict',
  'error',
] as const;
export type ChatScenario = Exclude<PlannerScenario, 'landing'>;
export type DemoAction =
  | { attachment: 'document' | 'image'; type: 'attach' }
  | {
      attachment?: 'document' | 'image';
      scenario: ChatScenario;
      transcript?: string;
      type: 'reset';
      userText?: string;
    }
  | { id: string; type: 'select' }
  | { reminder?: number; text: string; time?: string; type: 'revise' }
  | { text: string; time?: string; type: 'clarify' }
  | { text: string; transcript: string; type: 'voice' }
  | { text: string; type: 'input' }
  | { text: string; type: 'notes' }
  | { text: string; type: 'save' }
  | { type: 'send' }
  | { type: 'stopListening' };
export type DemoPlan = {
  day: 'friday' | 'monday' | 'today' | 'tomorrow';
  id: string;
  name: 'algorithms' | 'design' | 'presentation' | 'quiz' | 'report';
  notes?: string;
  reminder: number;
  time: string;
};
export type DemoState = {
  editingNotes: boolean;
  history: DemoTurn[];
  input: string;
  listening: boolean;
  plans: DemoPlan[];
  selected: string[];
} & DemoTurn;
export type DemoTurn = {
  attachment?: 'document' | 'image';
  id: number;
  scenario: ChatScenario;
  userText?: string;
};
export type PlannerScenario = (typeof PLANNER_SCENARIOS)[number];

const basePlan: DemoPlan = {
  day: 'tomorrow',
  id: 'demo-algorithms',
  name: 'algorithms',
  reminder: 15,
  time: '10.00',
};
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 1440;

export function createDemoState(
  scenario: ChatScenario,
  userText?: string,
  attachment?: 'document' | 'image',
  transcript = '',
): DemoState {
  let plans: DemoPlan[] = [{ ...basePlan }];
  if (scenario === 'revised' || scenario === 'saved')
    plans = [{ ...basePlan, reminder: 30, time: '19.00' }];
  if (scenario === 'conflict')
    plans = [
      {
        ...basePlan,
        day: 'today',
        id: 'demo-design',
        name: 'design',
        time: '13.00',
      },
    ];
  if (scenario === 'voice')
    plans = [
      {
        ...basePlan,
        id: 'demo-presentation',
        name: 'presentation',
        reminder: 30,
        time: '09.00',
      },
    ];
  if (scenario === 'photo')
    plans = [
      {
        day: 'friday',
        id: 'demo-report',
        name: 'report',
        reminder: 30,
        time: '15.00',
      },
      {
        day: 'monday',
        id: 'demo-quiz',
        name: 'quiz',
        reminder: 15,
        time: '08.00',
      },
    ];
  return {
    attachment: attachment ?? (scenario === 'photo' ? 'image' : undefined),
    editingNotes: false,
    history: [],
    id: 0,
    input: transcript,
    listening: scenario === 'voice',
    plans,
    scenario,
    selected: plans.map((plan) => plan.id),
    userText,
  };
}

function transition(
  state: DemoState,
  scenario: ChatScenario,
  userText?: string,
): DemoState {
  return {
    ...state,
    attachment: undefined,
    history: [
      ...state.history,
      {
        attachment: state.attachment,
        id: state.id,
        scenario: state.scenario,
        userText: state.userText,
      },
    ],
    id: state.id + 1,
    input: '',
    listening: false,
    scenario,
    userText,
  };
}

// shortcut: deterministic UI-review transitions, not an NLP engine; replace with server intents in phase 2.
export function plannerDemoReducer(
  state: DemoState,
  action: DemoAction,
): DemoState {
  switch (action.type) {
    case 'attach': {
      const photo = createDemoState('photo');
      const keepDrafts = ['conflict', 'draft', 'photo', 'revised'].includes(
        state.scenario,
      );
      const added = photo.plans.map((plan) => ({
        ...plan,
        id: `${plan.id}-${state.id + 1}`,
      }));
      return {
        ...transition(state, 'photo', state.input.trim() || undefined),
        attachment: action.attachment,
        plans: [...(keepDrafts ? state.plans : []), ...added],
        selected: [
          ...(keepDrafts ? state.selected : []),
          ...added.map((plan) => plan.id),
        ],
      };
    }
    case 'clarify': {
      return {
        ...transition(state, 'draft', action.text),
        plans: state.plans.map((plan, index) =>
          index === 0 ? { ...plan, time: action.time ?? plan.time } : plan,
        ),
      };
    }
    case 'input': {
      return { ...state, input: action.text };
    }
    case 'notes': {
      return { ...state, editingNotes: true, input: action.text };
    }
    case 'reset': {
      return createDemoState(
        action.scenario,
        action.userText,
        action.attachment,
        action.transcript,
      );
    }
    case 'revise': {
      return {
        ...transition(state, 'revised', action.text),
        plans: state.plans.map((plan, index) =>
          index === 0
            ? {
                ...plan,
                reminder: action.reminder ?? plan.reminder,
                time: action.time ?? plan.time,
              }
            : plan,
        ),
      };
    }
    case 'save': {
      if (
        state.scenario === 'saved' ||
        state.selected.length === 0 ||
        !['conflict', 'draft', 'photo', 'revised'].includes(state.scenario)
      )
        return state;
      return {
        ...transition(state, 'saved', action.text),
        plans: state.plans.filter((plan) => state.selected.includes(plan.id)),
      };
    }
    case 'select': {
      return state.scenario === 'saved'
        ? state
        : {
            ...state,
            selected: state.selected.includes(action.id)
              ? state.selected.filter((id) => id !== action.id)
              : [...state.selected, action.id],
          };
    }
    case 'send': {
      const text = state.input.trim();
      if (!text || state.listening) return state;
      const confirmation = text
        .toLowerCase()
        .replaceAll(/[!,.]+/g, '')
        .trim();
      if (
        [
          'ok',
          'oke',
          'oke simpan',
          'oke simpan jadwalnya ya',
          'save',
          'save all',
          'simpan',
          'simpan semua',
          'ya',
          'ya simpan',
          'yes',
        ].includes(confirmation)
      ) {
        return plannerDemoReducer(state, { text, type: 'save' });
      }
      if (state.scenario === 'saved')
        return {
          ...transition(state, 'clarifying', text),
          plans: [{ ...basePlan }],
          selected: [basePlan.id],
        };
      if (state.scenario === 'voice')
        return {
          ...transition(state, 'draft', text),
          plans: state.plans.map((plan, index) =>
            index === 0 ? { ...plan, notes: text } : plan,
          ),
        };
      if (['clarifying', 'error'].includes(state.scenario))
        return transition(state, 'draft', text);
      return {
        ...transition(state, 'revised', text),
        editingNotes: false,
        plans: state.plans.map((plan, index) =>
          index === 0
            ? {
                ...plan,
                ...(state.editingNotes
                  ? { notes: text }
                  : { reminder: 30, time: '19.00' }),
              }
            : plan,
        ),
      };
    }
    case 'stopListening': {
      return { ...state, listening: false };
    }
    case 'voice': {
      const voice = createDemoState('voice');
      const keepDrafts = ['conflict', 'draft', 'photo', 'revised'].includes(
        state.scenario,
      );
      return {
        ...transition(state, 'voice', action.text),
        input: [state.input, action.transcript].filter(Boolean).join(' '),
        listening: true,
        plans: keepDrafts ? state.plans : voice.plans,
        selected: keepDrafts ? state.selected : voice.selected,
      };
    }
  }
}

export function reminderClock(plan: DemoPlan) {
  const [hours = 0, minutes = 0] = plan.time.split('.').map(Number);
  const total =
    (((hours * MINUTES_PER_HOUR + minutes - plan.reminder) % MINUTES_PER_DAY) +
      MINUTES_PER_DAY) %
    MINUTES_PER_DAY;
  return `${String(Math.floor(total / MINUTES_PER_HOUR)).padStart(2, '0')}.${String(total % MINUTES_PER_HOUR).padStart(2, '0')}`;
}
