import type { LearnerStateLabel } from '../types';

export type ChartLearnerState = LearnerStateLabel | 'Chưa làm bài';

export const LEARNER_STATE_COLORS: Record<ChartLearnerState, string> = {
  'Vững kiến thức & Tự tin': '#16a34a',
  'Nắm cơ bản nhưng chưa chắc chắn': '#d97706',
  'Hổng kiến thức & Lúng túng': '#ea580c',
  'Ngộ nhận kiến thức (Hiểu nhầm)': '#7c3aed',
  'Cảnh báo: Chọn bừa / Làm ẩu': '#dc2626',
  'Chưa làm bài': '#94a3b8',
};

export const LEARNER_STATE_BG_STYLES: Record<
  ChartLearnerState,
  { bg: string; text: string; border: string }
> = {
  'Vững kiến thức & Tự tin': {
    bg: '#ecfdf5',
    text: '#15803d',
    border: '#bbf7d0',
  },
  'Nắm cơ bản nhưng chưa chắc chắn': {
    bg: '#fffbeb',
    text: '#b45309',
    border: '#fde68a',
  },
  'Hổng kiến thức & Lúng túng': {
    bg: '#fff7ed',
    text: '#c2410c',
    border: '#fed7aa',
  },
  'Ngộ nhận kiến thức (Hiểu nhầm)': {
    bg: '#f5f3ff',
    text: '#6d28d9',
    border: '#ddd6fe',
  },
  'Cảnh báo: Chọn bừa / Làm ẩu': {
    bg: '#fef2f2',
    text: '#b91c1c',
    border: '#fecaca',
  },
  'Chưa làm bài': {
    bg: '#f8fafc',
    text: '#64748b',
    border: '#e2e8f0',
  },
};

export const LEARNER_STATE_ORDER: LearnerStateLabel[] = [
  'Vững kiến thức & Tự tin',
  'Nắm cơ bản nhưng chưa chắc chắn',
  'Hổng kiến thức & Lúng túng',
  'Ngộ nhận kiến thức (Hiểu nhầm)',
  'Cảnh báo: Chọn bừa / Làm ẩu',
];

export const LEARNER_STATE_SHORT_LABELS: Record<ChartLearnerState, string> = {
  'Vững kiến thức & Tự tin': 'Vững & Tự tin',
  'Nắm cơ bản nhưng chưa chắc chắn': 'Cơ bản chưa chắc',
  'Hổng kiến thức & Lúng túng': 'Hổng & Lúng túng',
  'Ngộ nhận kiến thức (Hiểu nhầm)': 'Ngộ nhận kiến thức',
  'Cảnh báo: Chọn bừa / Làm ẩu': 'Chọn bừa / Làm ẩu',
  'Chưa làm bài': 'Chưa làm bài',
};

export function clampPercent(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function safeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

export function normalizeChartLearnerState(raw?: string | null): ChartLearnerState {
  if (!raw) return 'Chưa làm bài';
  const trimmed = raw.trim();
  if (trimmed in LEARNER_STATE_COLORS) {
    return trimmed as ChartLearnerState;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('chọn bừa') || lower.includes('làm ẩu')) {
    return 'Cảnh báo: Chọn bừa / Làm ẩu';
  }
  if (lower.includes('ngộ nhận') || lower.includes('hiểu nhầm')) {
    return 'Ngộ nhận kiến thức (Hiểu nhầm)';
  }
  if (lower.includes('hổng') || lower.includes('lúng túng') || lower.includes('nền tảng')) {
    return 'Hổng kiến thức & Lúng túng';
  }
  if (lower.includes('cơ bản') || lower.includes('phân vân') || lower.includes('chưa chắc')) {
    return 'Nắm cơ bản nhưng chưa chắc chắn';
  }
  if (lower.includes('vững') || lower.includes('thành thạo')) {
    return 'Vững kiến thức & Tự tin';
  }
  return 'Chưa làm bài';
}

export function getLearnerStateColor(state?: string | null): string {
  return LEARNER_STATE_COLORS[normalizeChartLearnerState(state)];
}
