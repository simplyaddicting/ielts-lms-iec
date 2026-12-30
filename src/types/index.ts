export type NavSection =
  | 'dashboard'
  | 'reading'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'fulltest'
  | 'review'
  | 'vocabulary'
  | 'paraphrase'
  | 'dictation'
  | 'videos'
  | 'teacher'
  | 'admin';

export type UserRole = 'student' | 'teacher' | 'admin';

export interface ClassGroup {
  id: string;
  name: string;
  description: string;
  teacherId?: string | null;
  createdAt: string;
  studentIds: string[];
}

export interface StudentProgressRow {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  createdAt?: string;
  goals?: UserGoals;
  streakDays: number;
  lastStudyDate?: string;
  scoreHistory: ScoreRecord[];
  updatedAt?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
}

export type ContentKind =
  | 'reading'
  | 'listening'
  | 'writing'
  | 'speaking'
  | 'fulltest'
  | 'vocabulary'
  | 'dictation'
  | 'video';

export type SkillType = 'reading' | 'listening' | 'writing' | 'speaking';

export type ExamFormat = 'single' | 'full';

export type ExamMode = 'practice' | 'mock';

export interface CBTConfig {
  mode: ExamMode;
  durationMinutes: number; // 0 = unlimited in practice mode
  showHints?: boolean;
  shuffleQuestions?: boolean;
}

export interface InProgressAttempt {
  id: string; // `${skill}:${examId}`
  skill: SkillType;
  examId: string;
  examTitle: string;
  config: CBTConfig;
  answers?: Record<number, string>;
  essays?: Record<number, string>;
  speakingNotes?: Record<number, string>;
  speakingFeedbacks?: Record<number, SpeakingAIFeedback>;
  secondsLeft: number;
  activePartIdx: number;
  updatedAt: string;
}

// --- READING ---
export type ReadingQuestionType =
  | 'Matching Headings'
  | 'True - False - Not Given'
  | 'True / False / Not Given'
  | 'Yes - No - Not Given'
  | 'Multiple Choice (One Answer)'
  | 'Multiple Choice'
  | 'Matching Information'
  | 'Matching Features'
  | 'Matching Sentence Endings'
  | 'Classification'
  | 'Multiple Choice (Many Answers)'
  | 'Multiple Choice (Two Answers)'
  | 'Summary Completion (Word Bank)'
  | 'Map, Diagram Label'
  | 'Gap Filling'
  | 'Short Answer'
  | 'Other Types';

export interface ReadingQuestion {
  id: number;
  type: ReadingQuestionType;
  prompt: string;
  options?: string[];
  maxSelect?: number; // e.g., 2 or 3 for Multiple Choice (Many Answers)
  answer: string;
  hint: string;
  explanation: string;
}

export interface ReadingQuestionGroup {
  title: string;
  instruction: string;
  type: ReadingQuestionType;
  legend?: { key: string; text: string }[];
  imageUrl?: string; // For Map, Diagram Label
  questions: ReadingQuestion[];
}

export interface ReadingPart {
  partNumber: number; // 1, 2, 3
  sourceExamId?: string; // Optional link back to original single-passage exam
  title: string;
  subtitle?: string;
  paragraphs: string[];
  questionGroups: ReadingQuestionGroup[];
}

export interface ReadingExam {
  id: string;
  title: string;
  format: ExamFormat;
  source: string;
  passageLabel?: string; // "Passage 1", "Passage 2", "Passage 3", "Full 3 Passages"
  passageNumber?: number;
  questionTypes: ReadingQuestionType[];
  defaultMinutes: number;
  attemptsCount: number;
  coverGradient: string;
  tag: string;
  parts: ReadingPart[];
}

// --- LISTENING ---
export type ListeningQuestionType =
  | 'Gap Filling'
  | 'Note Completion'
  | 'Form Completion'
  | 'Map, Diagram Label'
  | 'Multiple Choice (One Answer)'
  | 'Multiple Choice'
  | 'Matching Information'
  | 'Multiple Choice (Many Answers)'
  | 'Multiple Choice (Two Answers)'
  | 'Matching'
  | 'Other Types';

export interface ListeningQuestion {
  id: number;
  type: ListeningQuestionType;
  prompt: string;
  options?: { key: string; text: string }[];
  maxSelect?: number;
  answer: string;
  hint: string;
  explanation: string;
}

export interface ListeningPart {
  partNumber: number; // 1, 2, 3, 4
  sourceExamId?: string; // Optional link back to original single-part exam
  title: string;
  context: string;
  audioUrl?: string; // Optional real MP3 uploaded by center
  transcript: { speaker: string; text: string }[];
  questionGroups: {
    title: string;
    instruction: string;
    type: ListeningQuestionType;
    legend?: { key: string; text: string }[];
    imageUrl?: string; // For Map, Diagram Label
    questions: ListeningQuestion[];
  }[];
}

export interface ListeningExam {
  id: string;
  title: string;
  format: ExamFormat;
  source: string;
  partLabel: string; // "Part 1", "Full 4 Parts"
  partNumber?: number;
  questionTypes: ListeningQuestionType[];
  defaultMinutes: number;
  attemptsCount: number;
  tag: string;
  parts: ListeningPart[];
}

// --- WRITING ---
export type WritingTaskType = 'Task 1' | 'Task 2';

export type WritingCategory =
  | 'Line Graph'
  | 'Bar Chart'
  | 'Pie Chart'
  | 'Table'
  | 'Mixed'
  | 'Process'
  | 'Map'
  | 'Opinion'
  | 'Discussion'
  | 'Problem & Solution';

export interface WritingChartData {
  kind: 'line' | 'bar' | 'pie' | 'process';
  title: string;
  subtitle?: string;
  xLabels?: string[];
  series?: { name: string; color: string; values: number[] }[];
  pieSlices?: { label: string; value: number; color: string }[];
  processSteps?: string[];
}

export interface WritingTaskItem {
  taskNumber: 1 | 2;
  sourceExamId?: string; // Optional link back to original single-task exam
  minWords: number;
  recommendedMinutes: number;
  category: WritingCategory;
  promptTitle: string;
  promptBody: string;
  chart?: WritingChartData;
  chartImageUrl?: string; // Optional uploaded chart image for Task 1
  hints: {
    outline: string[];
    usefulVocab: string[];
  };
  sampleAnswer: string;
  paraphraseModels: {
    band7: string;
    band8: string;
    keyUpgrades: { original: string; upgraded: string }[];
  };
}

export interface WritingExam {
  id: string;
  title: string;
  format: ExamFormat;
  source: string;
  taskLabel: string; // "Task 1", "Task 2", "Full Writing"
  taskType?: WritingTaskType;
  category: WritingCategory;
  defaultMinutes: number;
  attemptsCount: number;
  tag: string;
  tasks: WritingTaskItem[];
}

// --- REVIEW: VOCABULARY ---
export interface VocabCard {
  id: string;
  word: string;
  pos: string;
  ipa: string;
  meaningVi: string;
  definitionEn: string;
  example: string;
  collocations: string[];
  synonyms?: string[];
  antonyms?: string[];
  bandLevel: string;
}

export interface VocabQuizItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VocabTopic {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  color: string;
  bandRange: string;
  cards: VocabCard[];
  quiz: VocabQuizItem[];
}

// --- REVIEW: DICTATION ---
export interface DictationSentence {
  id: string;
  fullText: string;
  /** Words to blank out (indices or exact tokens) */
  blanks: string[];
  translationVi: string;
  audioUrl?: string; // Optional real MP3 uploaded by center
}

export interface DictationTopic {
  id: string;
  title: string;
  level: string;
  accent: string;
  description: string;
  sentences: DictationSentence[];
}

// --- VIDEO TUTORIALS ---
export type VideoCategory = 'Introduction' | 'Reading' | 'Listening' | 'Writing' | 'Speaking';

export interface VideoLesson {
  id: string;
  title: string;
  category: VideoCategory;
  duration: string;
  instructor: string;
  description: string;
  thumbnailGradient: string;
  keyTakeaways: string[];
  embedUrl?: string;
}

// --- USER PROGRESS & REVIEW HISTORY ---
export interface ScoreRecordDetails {
  config?: CBTConfig;
  examSnapshot?: ReadingExam | ListeningExam;
  essay?: string;
  taskNumber?: 1 | 2;
  promptTitle?: string;
  writingFeedback?: WritingAIFeedback;
  questionItems?: {
    questionId: number;
    sectionTitle: string;
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
    correct: boolean;
    pointsEarned?: number;
    pointsPossible?: number;
    options?: string[];
  }[];
  speakingItems?: {
    questionId: number;
    partNumber: 1 | 2 | 3;
    question: string;
    feedback: SpeakingAIFeedback;
  }[];
}

export interface ScoreRecord {
  id: string;
  skill: SkillType;
  examId?: string;
  examTitle: string;
  band: number;
  correctCount?: number;
  totalQuestions?: number;
  wordCount?: number;
  date: string; // YYYY-MM-DD
  mode: ExamMode;
  details?: ScoreRecordDetails;
}

export interface UserGoals {
  overall: number;
  reading: number;
  listening: number;
  writing: number;
  speaking?: number;
  examDate: string; // YYYY-MM-DD
}

// --- SPEAKING ---
export type SpeakingPartLabel = 'Part 1' | 'Part 2' | 'Part 3' | 'Full 3 Parts';

export interface SpeakingQuestionItem {
  id: number;
  partNumber: 1 | 2 | 3;
  question: string;
  cueBullets?: string[]; // For Part 2 Cue Card ("You should say:")
  prepSeconds?: number; // e.g., 60 for Part 2
  speakSeconds: number; // e.g., 45 for Part 1, 120 for Part 2, 60 for Part 3
  sampleAnswer: string;
}

export interface SpeakingExam {
  id: string;
  title: string;
  format: ExamFormat;
  source: string;
  partLabel: SpeakingPartLabel;
  tag: string; // e.g., "Đề thường gặp", "Đề mới quý này", "Full Test"
  defaultMinutes: number;
  attemptsCount: number;
  questions: SpeakingQuestionItem[];
}

export interface SpeakingPronunciationNote {
  wordOrPhrase: string;
  issueVi: string;
  tipVi: string;
}

export interface SpeakingWordPronunciation {
  word: string;
  ipa?: string;
  stress?: string; // e.g., "en-VI-ron-ment"
  status: 'good' | 'minor' | 'error';
  noteVi?: string;
}

export interface SpeakingAIFeedback {
  overallBand: number;
  modelUsed: string;
  transcript: string;
  criteria: {
    fluencyCoherence: WritingCriterionScore;
    lexicalResource: WritingCriterionScore;
    grammaticalRange: WritingCriterionScore;
    pronunciation: WritingCriterionScore;
  };
  overallSummaryVi: string;
  actionPlanVi: string[];
  pronunciationNotes: SpeakingPronunciationNote[];
  wordAnalysis?: SpeakingWordPronunciation[];
  corrections: { original: string; improved: string; issueVi: string }[];
  upgradedAnswer: string;
  gradedAt: string;
}

// --- STEP 3A: AI GRADING & FEEDBACK ---
export interface WritingCriterionScore {
  band: number;
  commentVi: string;
  strengths: string[];
  weaknesses: string[];
}

export interface WritingCorrectionItem {
  original: string;
  improved: string;
  issueVi: string;
  category: 'Grammar' | 'Vocabulary' | 'Coherence' | 'Task';
}

export interface WritingAIFeedback {
  overallBand: number;
  modelUsed: string;
  criteria: {
    taskResponse: WritingCriterionScore; // TA for Task 1, TR for Task 2
    coherenceCohesion: WritingCriterionScore;
    lexicalResource: WritingCriterionScore;
    grammaticalRange: WritingCriterionScore;
  };
  overallSummaryVi: string;
  actionPlanVi: string[];
  corrections: WritingCorrectionItem[];
  upgradedParagraph: string;
  gradedAt: string;
}

export interface ParaphraseAIFeedback {
  scoreOutOf10: number;
  estimatedBand: number;
  meaningPreserved: boolean;
  modelUsed: string;
  feedbackVi: string;
  issues: { original: string; fix: string; reasonVi: string }[];
  improvedFromYours: string;
  alternativeBand8: string;
}

export interface AIUsageStats {
  date: string; // YYYY-MM-DD (local date)
  usedToday: number;
  totalUsed: number;
}

// --- FULL TEST (LRWS BUNDLE) ---
export interface FullTestExam {
  id: string;
  title: string;
  readingId: string;
  listeningId: string;
  writingId: string;
  speakingId: string;
  speakingPart1Ids?: string[];
  speakingPart2Id?: string;
  speakingPart3Id?: string;
  source?: string;
  tag?: string;
  attemptsCount: number;
}

export type FullTestStepResult =
  | {
      skill: 'reading';
      examTitle: string;
      correctCount: number;
      totalQuestions: number;
      band: number;
    }
  | {
      skill: 'listening';
      examTitle: string;
      correctCount: number;
      totalQuestions: number;
      band: number;
    }
  | {
      skill: 'writing';
      examId: string;
      examTitle: string;
      essays: Record<number, string>;
      tasks: WritingTaskItem[];
    }
  | {
      skill: 'speaking';
      examId: string;
      examTitle: string;
      questions: SpeakingQuestionItem[];
      recordings: Record<number, { blob: Blob; durationSec: number }>;
      notes: Record<number, string>;
    };

export interface FullTestStepMeta {
  stepIndex: number;
  totalSteps: number;
  testTitle: string;
  isLastStep: boolean;
  onFinishStep: (result?: FullTestStepResult) => void;
}

// --- SUBSCRIPTIONS, VIETQR & ACTIVATION CODES ---
export type SubscriptionPlanId =
  | 'free'
  | 'video_study'
  | 'writing_only'
  | 'speaking_only'
  | 'four_skills'
  | 'combo_all';

export type PaidPlanId = Exclude<SubscriptionPlanId, 'free'>;
export type PlanDurationMonths = 1 | 3 | 6;

export interface PlanPricingConfig {
  id: PaidPlanId;
  name: string;
  shortName: string;
  tagline: string;
  badge?: string;
  highlighted?: boolean;
  allowedDurations: PlanDurationMonths[];
  prices: Partial<Record<PlanDurationMonths, number>>; // VND
  features: string[];
}

export interface BankTransferConfig {
  bankId: string; // VietQR bank code, e.g. 'MB', 'VCB', 'TCB', 'ACB', 'BIDV', 'TPB', 'VPB'
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferPrefix: string; // e.g. 'IEC'
}

export interface SubscriptionSettings {
  bank: BankTransferConfig;
  plans: Record<PaidPlanId, PlanPricingConfig>;
}

export interface UserSubscription {
  userId: string;
  planId: SubscriptionPlanId;
  expiresAt?: string | null; // ISO string, null if lifetime or free
  isLifetime?: boolean;
  freeFullTestUsed: boolean;
  grantedBy?: string;
  updatedAt?: string;
}

export type PaymentOrderStatus = 'pending' | 'paid' | 'rejected';

export interface PaymentOrder {
  id: string;
  orderCode: string; // e.g. IEC849201
  userId: string;
  userEmail: string;
  userName: string;
  planId: PaidPlanId;
  months: PlanDurationMonths;
  amountVnd: number;
  status: PaymentOrderStatus;
  note?: string;
  createdAt: string;
  paidAt?: string | null;
}

export interface ActivationCode {
  id: string;
  code: string; // e.g. IEC-COMBO6-8A4F
  planId: PaidPlanId;
  months: PlanDurationMonths;
  isLifetime?: boolean;
  maxUses: number;
  usedCount: number;
  note?: string;
  createdAt: string;
}
