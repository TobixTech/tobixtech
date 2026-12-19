export type InboxCategory = 'exams' | 'school' | 'study';

export type InboxItem = Readonly<{
  id: string;
  category: InboxCategory;
  date: string;
  title: string;
  body: string;
  action: Readonly<{ kind: 'guide' } | { kind: 'external'; url: string }>;
}>;

export type InboxState = Readonly<{
  version: 1;
  categories: Readonly<Record<InboxCategory, boolean>>;
  readIds: readonly string[];
}>;

export const inboxCategories = ['exams', 'school', 'study'] as const;
export const inboxCategoryLabels: Record<InboxCategory, string> = {
  exams: 'Exam notices',
  school: 'School updates',
  study: 'Study updates',
};

/** Public notices bundled for this pilot. No credentials or background requests. */
export const pilotInboxItems: readonly InboxItem[] = [
  {
    id: 'study-acc105-guide',
    category: 'study',
    date: '2026-12-06',
    title: 'ACC 105 study guide is ready',
    body: 'Open Financial System in Nigeria and save the chapters for offline reading.',
    action: { kind: 'guide' },
  },
  {
    id: 'school-part-time-results-dec04',
    category: 'school',
    date: '2026-12-04',
    title: 'FUOYE part-time admission results',
    body: 'The FUOYE admissions portal posted an update for part-time applicants on 4 December.',
    action: { kind: 'external', url: 'https://tobixfuoye.com.ng/news#part-time-admission' },
  },
  {
    id: 'school-dec-closure-2026',
    category: 'school',
    date: '2026-11-26',
    title: 'December break and online classes',
    body: 'Campus closes 16 December. Online classes run 18 January to 8 February, with in-person teaching resuming 9 February 2027.',
    action: { kind: 'external', url: 'https://tobixfuoye.com.ng/news' },
  },
];

const knownIds = new Set(pilotInboxItems.map(item => item.id));

export function initialInbox(): InboxState {
  return { version: 1, categories: { exams: true, school: true, study: true }, readIds: [] };
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

export function parseInboxState(value: unknown): InboxState {
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return initialInbox();
    }
  }
  const saved = record(value);
  if (saved?.version !== 1) return initialInbox();
  const categories = { ...initialInbox().categories };
  const rawCategories = record(saved.categories);
  for (const category of inboxCategories) {
    if (typeof rawCategories?.[category] === 'boolean') {
      categories[category] = rawCategories[category];
    }
  }
  const readIds = Array.isArray(saved.readIds)
    ? [...new Set(saved.readIds.filter((id): id is string => typeof id === 'string' && knownIds.has(id)))]
    : [];
  return { version: 1, categories, readIds };
}

export function visibleInbox(state: InboxState): readonly InboxItem[] {
  return pilotInboxItems.filter(item => state.categories[item.category]);
}

export function unreadInbox(state: InboxState): number {
  const read = new Set(state.readIds);
  return visibleInbox(state).filter(item => !read.has(item.id)).length;
}

export function markInboxRead(state: InboxState, id: string): InboxState {
  if (!knownIds.has(id) || state.readIds.includes(id)) return state;
  return { ...state, readIds: [...state.readIds, id] };
}

/** Only marks notices currently visible. Paused categories keep the student’s read history. */
export function markAllInboxRead(state: InboxState): InboxState {
  const ids = new Set(state.readIds);
  for (const item of visibleInbox(state)) ids.add(item.id);
  return ids.size === state.readIds.length ? state : { ...state, readIds: [...ids] };
}

export function toggleInboxCategory(state: InboxState, category: InboxCategory): InboxState {
  return { ...state, categories: { ...state.categories, [category]: !state.categories[category] } };
}
