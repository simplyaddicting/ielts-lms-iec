import { ExamFormat } from '../types';

function lookupBand(rawScoreOutOf40: number, thresholds: [number, number][]): number {
  for (const [minCorrect, band] of thresholds) {
    if (rawScoreOutOf40 >= minCorrect) return band;
  }
  return 2.0;
}

// Official IELTS Academic Reading 40-question conversion table
const ACADEMIC_READING_THRESHOLDS: [number, number][] = [
  [39, 9.0],
  [37, 8.5],
  [35, 8.0],
  [33, 7.5],
  [30, 7.0],
  [27, 6.5],
  [23, 6.0],
  [19, 5.5],
  [15, 5.0],
  [13, 4.5],
  [10, 4.0],
  [8, 3.5],
  [6, 3.0],
  [4, 2.5]
];

// Official IELTS Listening 40-question conversion table
const LISTENING_THRESHOLDS: [number, number][] = [
  [39, 9.0],
  [37, 8.5],
  [35, 8.0],
  [32, 7.5],
  [30, 7.0],
  [26, 6.5],
  [23, 6.0],
  [18, 5.5],
  [16, 5.0],
  [13, 4.5],
  [10, 4.0],
  [8, 3.5],
  [6, 3.0],
  [4, 2.5]
];

export function estimateIeltsSkillBand(
  skill: 'reading' | 'listening',
  correct: number,
  total: number,
  format: ExamFormat = 'single'
): number {
  if (total <= 0) return 0;

  // Use official 40-question IELTS Academic curve for Full Tests (or 35-42 question tests)
  if (format === 'full' || total >= 35) {
    const scaledOutOf40 =
      total === 40 ? correct : Math.round((correct / total) * 40);
    return lookupBand(
      scaledOutOf40,
      skill === 'reading' ? ACADEMIC_READING_THRESHOLDS : LISTENING_THRESHOLDS
    );
  }

  // Proportional band estimation for single Passages / single Parts (e.g. 5–14 questions)
  if (correct === 0) return 3.0;
  const raw = 4.0 + (correct / total) * 5.0;
  return Math.round(raw * 2) / 2;
}
