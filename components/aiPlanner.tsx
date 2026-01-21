// plannerBrain.ts
export type PlannerContext = {
  streakDays?: number;
  tasksToday?: number;
  nextEvent?: { title: string; time: string } | null;
};

export type PlannerAction =
  | { type: 'CREATE_TASK'; title: string; list?: string; due?: string }
  | { type: 'START_FOCUS'; minutes?: number; lock?: boolean }
  | { type: 'OPEN_PAGE'; page: 'Goals' | 'Calendar' | 'PlanDay' | 'QuickCapture' }
  | { type: 'SET_REMINDER'; title: string; when: string }
  | { type: 'NONE' };

export type KBEntry = {
  id: string;
  tags: string[];
  patterns: RegExp[];            // <-- this is the "filter"
  answer: (ctx: PlannerContext, q: string) => string;
  action?: (ctx: PlannerContext, q: string) => PlannerAction;
  followups?: string[];          // suggested chips
};

export const QA_KB: KBEntry[] = [
  {
    id: 'focus-what',
    tags: ['focus', 'today', 'plan'],
    patterns: [/focus/i, /what.*(focus|do)/i, /(plan|today)/i],
    answer: (ctx) => {
      const next = ctx.nextEvent ? ` You have "${ctx.nextEvent.title}" at ${ctx.nextEvent.time}.` : '';
      return `Try a 25–5 focus block on your top task.${next} Want me to start a 25-minute session with Focus Lock?`;
    },
    action: () => ({ type: 'START_FOCUS', minutes: 25, lock: true }),
    followups: ['Start 25m focus', 'Show my tasks', 'Open calendar'],
  },
  {
    id: 'streak-how',
    tags: ['streak', 'consistency'],
    patterns: [/streak/i, /(keep|grow).*(streak|consistency)/i],
    answer: (ctx) => `Your current streak is ${ctx.streakDays ?? 1} days. Keep it alive with one focused session today.`,
    followups: ['Start 20m now', 'Remind me tonight'],
    action: () => ({ type: 'NONE' }),
  },
  {
    id: 'summary-progress',
    tags: ['summary', 'progress', 'goals'],
    patterns: [/summary|summari|progress|how am i doing/i],
    answer: (ctx) => {
      const t = ctx.tasksToday ?? 0;
      return `Today you completed ${t} task${t === 1 ? '' : 's'}. Focus + 1 more task will put you ahead of schedule.`;
    },
    followups: ['Plan next 3 steps', 'Show goals', 'Start focus'],
    action: () => ({ type: 'OPEN_PAGE', page: 'Goals' }),
  },
  {
    id: 'add-task',
    tags: ['task', 'add', 'capture'],
    patterns: [/(add|create|new).*(task|todo)/i, /capture/i],
    answer: () => `Sure — I’ll add it to your Inbox. Want a due date for today?`,
    action: (_ctx, q) => {
      const title = q.replace(/^(add|create)\s*/i, '').trim() || 'New Task';
      return { type: 'CREATE_TASK', title, list: 'Inbox', due: 'Today' };
    },
    followups: ['Due today', 'No due date', 'Add to Study'],
  },
  {
    id: 'plan-day',
    tags: ['plan', 'schedule', 'agenda'],
    patterns: [/plan (my )?day/i, /(agenda|schedule)/i],
    answer: () => `Here’s a quick plan: 1) 25m focus on top task, 2) one admin task, 3) 30m movement. Want me to schedule these?`,
    action: () => ({ type: 'OPEN_PAGE', page: 'PlanDay' }),
    followups: ['Schedule it', 'Swap tasks', 'Open calendar'],
  },
  {
    id: 'notifications',
    tags: ['notify', 'reminder', 'notifications'],
    patterns: [/remind|notification|notify/i],
    answer: () => `I can send smart reminders. When should I ping you — 8pm today or tomorrow morning?`,
    action: () => ({ type: 'SET_REMINDER', title: 'Daily review', when: 'today 20:00' }),
    followups: ['Today 20:00', 'Tomorrow 09:00', 'Weekly'],
  },
  {
    id: 'focus-lock',
    tags: ['lock', 'blocking', 'focus'],
    patterns: [/lock.*app|block.*(apps|social)/i, /(focus).*lock/i],
    answer: () => `Focus Lock can block distracting apps during sessions. Want it enabled for the next timer?`,
    action: () => ({ type: 'START_FOCUS', minutes: 20, lock: true }),
    followups: ['Enable lock', 'Start 20m', 'Learn more'],
  },
  {
    id: 'security',
    tags: ['security', 'privacy', 'data'],
    patterns: [/secure|privacy|data|local-first|aws/i],
    answer: () =>
      `Your data is local-first (AsyncStorage) with optional AWS sync (Cognito + DynamoDB + S3). You can export or stay offline — your choice.`,
    followups: ['Export data', 'Enable sync', 'Stay offline'],
    action: () => ({ type: 'NONE' }),
  },
  {
    id: 'goals-open',
    tags: ['goals'],
    patterns: [/goals|achievements/i],
    answer: () => `Opening your goals. Which goal do you want to push today — Study, Health, or Career?`,
    action: () => ({ type: 'OPEN_PAGE', page: 'Goals' }),
    followups: ['Study', 'Health', 'Career'],
  },
  {
    id: 'calendar-open',
    tags: ['calendar'],
    patterns: [/calendar|events|agenda/i],
    answer: (ctx) => {
      return ctx.nextEvent
        ? `Next up: "${ctx.nextEvent.title}" at ${ctx.nextEvent.time}. Want to plan a focus block before it?`
        : `Your calendar is clear — perfect time for a focus block.`;
    },
    action: () => ({ type: 'OPEN_PAGE', page: 'Calendar' }),
    followups: ['Start focus', 'Add event', 'Plan day'],
  },
];

export function routePlannerReply(
  ctx: PlannerContext,
  q: string
): { answer: string; action: PlannerAction; followups?: string[] } {

  const text = q.trim();
  const normalized = text.toLowerCase();

  if (!text) {
    return {
      answer: "How can I help you with your planning?",
      action: { type: 'NONE' },
    };
  }

  for (const entry of QA_KB) {
    for (const pattern of entry.patterns) {
      if (pattern.test(normalized)) {
        const answer = entry.answer(ctx, text);
        const action = entry.action ? entry.action(ctx, text) : { type: 'NONE' };
        return {
          answer,
          action,
          followups: entry.followups,
        };
      }
    }
  }

  return {
    answer:
      "I'm not sure about that. I can help with goals, streaks, focus mode, reminders, tasks and planning. Try asking something else.",
    action: { type: 'NONE' },
  };
}
