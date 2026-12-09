const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Same labels and colors as the web app's problem list (problem-list.component.ts).
export const RATINGS = [
  { label: 'Bad', quality: 1, className: 'bad' },
  { label: 'Good', quality: 3, className: 'good' },
  { label: 'Great', quality: 5, className: 'great' },
];

export const DIFFICULTIES = [
  { value: 'easy', letter: 'E' },
  { value: 'medium', letter: 'M' },
  { value: 'hard', letter: 'H' },
];

const CONFIDENCE_LABELS = { none: 'New', low: 'Bad', average: 'Good', high: 'Great' };

export function confidenceLabel(confidence) {
  return CONFIDENCE_LABELS[confidence] ?? 'New';
}

// Sequels like "House Robber II" keep their numerals.
const ROMAN_NUMERALS = new Set(['ii', 'iii', 'iv', 'v', 'vi']);

export function titleFromSlug(slug) {
  return slug
    .split('-')
    .map(word => (ROMAN_NUMERALS.has(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

// "n" or "n log n" is saved as "O(n)" / "O(n log n)"; an answer with brackets is kept as typed.
export function asBigO(answer) {
  return answer.includes('(') ? answer : `O(${answer})`;
}

export function todayIso() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

export function daysUntil(isoDate) {
  const today = new Date(`${todayIso()}T00:00:00`);
  const date = new Date(`${isoDate}T00:00:00`);
  return Math.round((date.getTime() - today.getTime()) / MS_PER_DAY);
}

export function formatShortDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// Same wording as the web app's dashboard (dashboard.component.ts dueLabel).
export function dueLabel(nextReview) {
  const days = daysUntil(nextReview);
  if (days === 0) return 'Today';
  if (days === 1) return 'Due tomorrow';
  return `Due ${formatShortDate(nextReview)}`;
}
