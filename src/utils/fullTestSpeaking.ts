import { FullTestExam, SpeakingExam, SpeakingQuestionItem } from '../types';

function sampleQuestionsByPart(
  questions: SpeakingQuestionItem[],
  partNumber: 1 | 2 | 3,
  maxCount: number,
  seed?: string
): SpeakingQuestionItem[] {
  const filtered = questions.filter((q) => q.partNumber === partNumber);
  if (filtered.length <= maxCount) return filtered;

  const copy = [...filtered];
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    for (let i = copy.length - 1; i > 0; i--) {
      hash = (hash * 1664525 + 1013904223) >>> 0;
      const j = hash % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  } else {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  }
  return copy.slice(0, maxCount);
}

/**
 * Pick up to `maxCount` Part 1 questions from a topic (default 3).
 */
export function samplePart1Questions(
  questions: SpeakingQuestionItem[],
  maxCount = 3,
  seed?: string
): SpeakingQuestionItem[] {
  return sampleQuestionsByPart(questions, 1, maxCount, seed);
}

/**
 * Pick up to `maxCount` Part 3 questions from a topic (default 4, IELTS standard 3–4).
 */
export function samplePart3Questions(
  questions: SpeakingQuestionItem[],
  maxCount = 4,
  seed?: string
): SpeakingQuestionItem[] {
  return sampleQuestionsByPart(questions, 3, maxCount, seed);
}

/**
 * Ensure any Full Speaking exam (including older saved ones) caps Part 3 at 4 questions
 * and Part 2 at 1 cue card while keeping deterministic selection per exam.
 */
export function normalizeFullSpeakingExam(exam: SpeakingExam): SpeakingExam {
  if (exam.format !== 'full') return exam;
  const p1 = exam.questions.filter((q) => q.partNumber === 1);
  const p2 = exam.questions.filter((q) => q.partNumber === 2);
  const p3 = exam.questions.filter((q) => q.partNumber === 3);
  if (p3.length <= 4 && p2.length <= 1) return exam;

  const trimmed = [
    ...p1,
    ...p2.slice(0, 1),
    ...samplePart3Questions(p3, 4, `${exam.id}-p3`)
  ].map((q, idx) => ({ ...q, id: idx + 1 }));

  return {
    ...exam,
    questions: trimmed
  };
}

/**
 * Resolve the effective SpeakingExam for a FullTestExam.
 * Supports composing from 3 Part 1 topics (max 3 questions each, 8-9 total) + Part 2 + Part 3,
 * or falling back to a single `speakingId` exam.
 */
export function resolveFullTestSpeaking(
  ft: FullTestExam,
  speakingExams: SpeakingExam[]
): SpeakingExam | undefined {
  const hasComposedParts =
    (ft.speakingPart1Ids && ft.speakingPart1Ids.length > 0) ||
    Boolean(ft.speakingPart2Id) ||
    Boolean(ft.speakingPart3Id);

  if (hasComposedParts) {
    const part1Exams = (ft.speakingPart1Ids || [])
      .map((id) => speakingExams.find((e) => e.id === id))
      .filter((e): e is SpeakingExam => Boolean(e));
    const part2Exam = ft.speakingPart2Id
      ? speakingExams.find((e) => e.id === ft.speakingPart2Id)
      : undefined;
    const part3Exam = ft.speakingPart3Id
      ? speakingExams.find((e) => e.id === ft.speakingPart3Id)
      : undefined;

    const part1Questions = part1Exams
      .flatMap((e, idx) => samplePart1Questions(e.questions, 3, `${ft.id}-${e.id}-${idx}`))
      .slice(0, 9);

    const mergedRaw: SpeakingQuestionItem[] = [
      ...part1Questions,
      ...(part2Exam ? part2Exam.questions.filter((q) => q.partNumber === 2).slice(0, 1) : []),
      ...(part3Exam ? samplePart3Questions(part3Exam.questions, 4, `${ft.id}-${part3Exam.id}-p3`) : [])
    ];

    if (mergedRaw.length > 0) {
      const questions: SpeakingQuestionItem[] = mergedRaw.map((q, idx) => ({
        ...q,
        id: idx + 1
      }));
      const sourceExams = [...part1Exams, part2Exam, part3Exam].filter(
        (e): e is SpeakingExam => Boolean(e)
      );
      const totalMinutes = sourceExams.reduce((sum, e) => sum + (e.defaultMinutes || 0), 0) || 14;
      const p1Names = part1Exams.map((e) => e.title).join(', ');
      return {
        id: ft.speakingId || `composed-${ft.id}`,
        title: p1Names
          ? `${p1Names}${part2Exam ? ` · ${part2Exam.title}` : ''}`
          : part2Exam?.title || part3Exam?.title || ft.title,
        format: 'full',
        source: part1Exams[0]?.source || part2Exam?.source || ft.source || 'Đề trung tâm Cô Hòa',
        partLabel: 'Full 3 Parts',
        tag: 'Full Test CBT',
        defaultMinutes: totalMinutes,
        attemptsCount: ft.attemptsCount,
        questions
      };
    }
  }

  const fallback = speakingExams.find((e) => e.id === ft.speakingId);
  return fallback ? normalizeFullSpeakingExam(fallback) : undefined;
}

const normalizeSpeakingTitle = (title?: string) =>
  (title || '')
    .replace(/\(\s*part\s*[123]\s*\)/gi, '')
    .replace(/[-–—:|]\s*part\s*[123]\b/gi, '')
    .replace(/\bpart\s*[123]\s*[-–—:|]/gi, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();

/**
 * Find a matching Part 3 (or Part 2) exam that shares the same title.
 */
export function findMatchingSpeakingCounterpart(
  sourceId: string,
  targetPartLabel: 'Part 2' | 'Part 3',
  speakingExams: SpeakingExam[]
): SpeakingExam | undefined {
  const source = speakingExams.find((e) => e.id === sourceId);
  if (!source) return undefined;
  const key = normalizeSpeakingTitle(source.title);
  if (!key) return undefined;
  return speakingExams.find(
    (e) => e.partLabel === targetPartLabel && normalizeSpeakingTitle(e.title) === key
  );
}

/**
 * Pick a random Part 2 and its matching-title Part 3 (if available).
 */
export function pickPairedSpeakingP2P3(
  p2Pool: SpeakingExam[],
  p3Pool: SpeakingExam[]
): { p2?: SpeakingExam; p3?: SpeakingExam } {
  if (p2Pool.length === 0) {
    return { p2: undefined, p3: p3Pool[Math.floor(Math.random() * p3Pool.length)] };
  }
  // Prefer Part 2 items that have a matching-title Part 3 in p3Pool
  const pairedP2s = p2Pool.filter((p2) =>
    p3Pool.some((p3) => normalizeSpeakingTitle(p3.title) === normalizeSpeakingTitle(p2.title))
  );
  const chosenP2 =
    pairedP2s.length > 0
      ? pairedP2s[Math.floor(Math.random() * pairedP2s.length)]
      : p2Pool[Math.floor(Math.random() * p2Pool.length)];
  const matchedP3 = p3Pool.find(
    (p3) => normalizeSpeakingTitle(p3.title) === normalizeSpeakingTitle(chosenP2.title)
  );
  return {
    p2: chosenP2,
    p3: matchedP3 || (p3Pool.length > 0 ? p3Pool[Math.floor(Math.random() * p3Pool.length)] : undefined)
  };
}
