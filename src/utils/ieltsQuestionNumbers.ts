type NumberedQuestion = {
  id: number;
  type: string;
  maxSelect?: number;
  answer: string;
};

export function questionWidth(question: NumberedQuestion): number {
  if (question.type !== 'Multiple Choice (Many Answers)' && question.type !== 'Multiple Choice (Two Answers)') return 1;
  const answers = new Set(question.answer.split(',').map((answer) => answer.trim()).filter(Boolean)).size;
  return Math.max(2, Math.floor(question.maxSelect || 0), answers);
}

export function buildQuestionNumbers(parts: { questionGroups: { questions: NumberedQuestion[] }[] }[]) {
  const numbers = new Map<number, { start: number; end: number }>();
  let next = 1;
  for (const part of parts) {
    for (const group of part.questionGroups) {
      for (const question of group.questions) {
        const end = next + questionWidth(question) - 1;
        numbers.set(question.id, { start: next, end });
        next = end + 1;
      }
    }
  }
  return numbers;
}

export function formatQuestionNumber(range?: { start: number; end: number }): string {
  if (!range) return '';
  return range.start === range.end ? String(range.start) : `${range.start}–${range.end}`;
}

export function formatGroupTitle(
  title: string,
  questions: NumberedQuestion[],
  numbers: Map<number, { start: number; end: number }>
): string {
  if (!questions.length || !/^Questions?\s+\d+(?:\s*[-–—]\s*\d+)?$/i.test(title.trim())) return title;
  const first = numbers.get(questions[0].id);
  const last = numbers.get(questions[questions.length - 1].id);
  if (!first || !last) return title;
  return `${first.start === last.end ? 'Question' : 'Questions'} ${formatQuestionNumber({ start: first.start, end: last.end })}`;
}

/**
 * Remove accidental leading question numbers imported from .txt files
 * (e.g. "18 According to...", "19. What is...", "Q20) ..."),
 * while preserving real data numbers like "1990 was..." or "20 percent...".
 */
export function stripLeadingQuestionNumber(prompt: string): string {
  return prompt
    .replace(/^(?:Q(?:uestion)?\s*)?(?:[1-9]|[1-3]\d|40)(?:\s*[.):\-]\s*|\s+(?=[A-Z]))/, '')
    .trimStart();
}
