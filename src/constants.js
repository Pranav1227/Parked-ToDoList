export const CATEGORIES = [
  'Idea',
  'Pending Work',
  'Bug',
  'Integration',
  'Personal',
];

export const CATEGORY_COLORS = {
  Idea: {
    light: '#FFF1A8',
    dark: '#F5E795', // slightly reduced saturation paper on dark desk
    border: '#E8D988',
    label: 'Idea',
  },
  'Pending Work': {
    light: '#FFD9B8',
    dark: '#F3CCA8',
    border: '#E8C09B',
    label: 'Pending Work',
  },
  Bug: {
    light: '#F7C5C5',
    dark: '#EDB8B8',
    border: '#E2A9A9',
    label: 'Bug',
  },
  Integration: {
    light: '#CDE7F0',
    dark: '#BDDCE6',
    border: '#AECDD7',
    label: 'Integration',
  },
  Personal: {
    light: '#D6EBCB',
    dark: '#C8DEBE',
    border: '#B6D1AA',
    label: 'Personal',
  },
};

export const PRIORITIES = ['High', 'Medium', 'Low'];

export const PRIORITY_CONFIG = {
  High: {
    label: 'High',
    color: '#C2410C',
    bgColor: 'rgba(194, 65, 12, 0.12)',
    borderColor: 'rgba(194, 65, 12, 0.28)',
  },
  Medium: {
    label: 'Medium',
    color: '#C58A1B',
    bgColor: 'rgba(197, 138, 27, 0.12)',
    borderColor: 'rgba(197, 138, 27, 0.28)',
  },
  Low: {
    label: 'Low',
    color: '#6B7280',
    bgColor: 'rgba(107, 114, 128, 0.12)',
    borderColor: 'rgba(107, 114, 128, 0.28)',
  },
};

export const STATUSES = ['Pending', 'In Progress', 'Done'];

// 8 fixed muted neutral project dot colors working across light and dark themes
export const PROJECT_COLORS = [
  { id: 'stone', label: 'Stone', dot: '#78716C' },
  { id: 'slate', label: 'Slate', dot: '#64748B' },
  { id: 'steel', label: 'Steel', dot: '#5E81AC' },
  { id: 'pine', label: 'Pine', dot: '#4D7C5F' },
  { id: 'ochre', label: 'Ochre', dot: '#B8860B' },
  { id: 'rust', label: 'Rust', dot: '#B25E46' },
  { id: 'plum', label: 'Plum', dot: '#8D6A8E' },
  { id: 'teal', label: 'Teal', dot: '#40807A' },
];

export const DEFAULT_PROJECTS = [];

// Deterministic rotation between -1.4deg and +1.4deg fixed per note id
export function getNoteRotation(id) {
  let hash = 0;
  const str = String(id || 'default');
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  const rem = (Math.abs(hash) % 270) / 100 - 1.35;
  return Number(rem.toFixed(2));
}

// New users start with a clean empty desk
export const INITIAL_NOTES = [];

export const BOARD_STYLES = [
  { id: 'paper', label: 'Warm Paper' },
  { id: 'dots', label: 'Dot Grid' },
  { id: 'grid', label: 'Graph Grid' },
  { id: 'cork', label: 'Cork Desk' },
];

export const NOTE_TEMPLATES = [
  {
    id: 'bug',
    label: 'Bug Report',
    category: 'Bug',
    priority: 'High',
    details: 'Steps to reproduce:\n1. \n\nExpected:\n\nActual:',
    subtasks: ['Reproduce locally', 'Inspect logs / stack trace', 'Verify fix & add test'],
  },
  {
    id: 'integration',
    label: 'PR / Integration',
    category: 'Integration',
    priority: 'Medium',
    details: 'Scope & endpoints:\n- ',
    subtasks: ['Review contract & types', 'Test edge cases', 'Check mobile & dark theme'],
  },
  {
    id: 'meeting',
    label: 'Follow-up',
    category: 'Pending Work',
    priority: 'Medium',
    details: 'Key decisions & owners:\n- ',
    subtasks: ['Send summary notes', 'Confirm owner & deadline'],
  },
];
