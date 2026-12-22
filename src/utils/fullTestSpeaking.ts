import { FullTestExam, SpeakingExam, SpeakingQuestionItem } from '../types';

/**
 * Resolve the effective SpeakingExam for a FullTestExam.
 * Supports composing from 3 Part 1 topics (8-9 questions) + Part 2 + Part 3,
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

    const mergedRaw: SpeakingQuestionItem[] = [
      ...part1Exams.flatMap((e) => e.questions.filter((q) => q.partNumber === 1)),
      ...(part2Exam ? part2Exam.questions.filter((q) => q.partNumber === 2) : []),
      ...(part3Exam ? part3Exam.questions.filter((q) => q.partNumber === 3) : [])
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

  return speakingExams.find((e) => e.id === ft.speakingId);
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
