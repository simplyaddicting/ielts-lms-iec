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

const cleanAnswerToken = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?]+$/g, '')
    .replace(/\s+/g, ' ');

/**
 * Expand IELTS answer key variants:
 * - Alternatives with "/": e.g. "colour/color", "3/three times", "over/older than 40"
 * - Optional parentheses: e.g. "(amazing) weather" -> ["weather", "amazing weather"]
 * - Optional plural "(s)": e.g. "newspaper(s)" -> ["newspaper", "newspapers"]
 */
function expandIeltsExpectedVariants(rawExpected: string): string[] {
  const results = new Set<string>();

  const expandParens = (str: string): string[] => {
    const match = str.match(/\(([^)]+)\)/);
    if (!match) return [str];
    const withoutParen = str.replace(match[0], '');
    const withContent = str.replace(match[0], match[1]);
    return [...expandParens(withoutParen), ...expandParens(withContent)];
  };

  const parts = rawExpected
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean);

  // Also handle inline word/word inside a phrase (e.g. "over/older than 40" or "3/three times")
  if (parts.length === 2) {
    const leftWords = parts[0].split(/\s+/);
    const rightWords = parts[1].split(/\s+/);
    if (leftWords.length === 1 && rightWords.length > 1) {
      // e.g. "3/three times" -> also accept "3 times"
      parts.push(`${leftWords[0]} ${rightWords.slice(1).join(' ')}`);
    } else if (rightWords.length === 1 && leftWords.length > 1) {
      // e.g. "three times/3" -> also accept "3 times"
      parts.push(`${leftWords.slice(0, -1).join(' ')} ${rightWords[0]}`);
    }
  }

  for (const part of parts) {
    for (const variant of expandParens(part)) {
      const cleaned = cleanAnswerToken(variant);
      if (cleaned) results.add(cleaned);
    }
  }

  return Array.from(results);
}

export function isIeltsTextAnswerMatch(userInput: string, expectedRaw: string): boolean {
  const userCleaned = cleanAnswerToken(userInput);
  if (!userCleaned) return false;
  const variants = expandIeltsExpectedVariants(expectedRaw);
  return variants.includes(userCleaned);
}
