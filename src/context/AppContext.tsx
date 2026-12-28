import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  ScoreRecord,
  UserGoals,
  ReadingExam,
  ListeningExam,
  WritingExam,
  SpeakingExam,
  FullTestExam,
  VocabTopic,
  DictationTopic,
  VideoLesson,
  ContentKind,
  InProgressAttempt,
  AIUsageStats,
  WritingAIFeedback,
  SpeakingAIFeedback,
  ExamMode,
  VocabCard,
  WritingChartData
} from '../types';
import { gradeSpeakingWithAI, gradeWritingWithAI } from '../lib/aiClient';
import { READING_EXAMS } from '../data/readingExams';
import { LISTENING_EXAMS } from '../data/listeningExams';
import { WRITING_EXAMS } from '../data/writingExams';
import { SPEAKING_EXAMS } from '../data/speakingExams';
import { FULL_TESTS } from '../data/fullTests';
import { VOCAB_TOPICS } from '../data/vocabularyData';
import { DICTATION_TOPICS } from '../data/dictationData';
import { VIDEO_LESSONS } from '../data/videoData';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface UserProgressState {
  goals: UserGoals;
  streakDays: number;
  lastStudyDate: string;
  scoreHistory: ScoreRecord[];
  watchedVideoIds: string[];
  learnedVocabIds: string[];
  reviewVocabIds: string[];
  aiUsage: AIUsageStats;
  writingReviews: Record<string, WritingAIFeedback>;
  savedVocabCards: VocabCard[];
}

interface ContentLibraryState {
  readingExams: ReadingExam[];
  listeningExams: ListeningExam[];
  writingExams: WritingExam[];
  speakingExams: SpeakingExam[];
  fullTests: FullTestExam[];
  vocabTopics: VocabTopic[];
  dictationTopics: DictationTopic[];
  videoLessons: VideoLesson[];
}

export interface BackgroundSpeakingJobItem {
  questionId: number;
  questionIndex: number;
  partNumber: 1 | 2 | 3;
  question: string;
  cueBullets?: string[];
  audioBlob: Blob;
  durationSeconds: number;
}

export interface BackgroundWritingJobItem {
  taskNumber: 1 | 2;
  category: string;
  promptTitle: string;
  promptBody: string;
  essay: string;
  wordCount: number;
  chart?: WritingChartData;
  chartImageUrl?: string;
}

export interface BackgroundGradingJob {
  id: string;
  skill: 'speaking' | 'writing';
  examId: string;
  examTitle: string;
  total: number;
  completed: number;
  failed: number;
  status: 'running' | 'done';
  feedbacks: Record<number, SpeakingAIFeedback>;
  writingFeedbacks: Record<number, WritingAIFeedback>;
  errors: Record<number, string>;
  startedAt: string;
}

interface AppContextValue extends UserProgressState, ContentLibraryState {
  inProgressAttempts: InProgressAttempt[];
  gradingJobs: BackgroundGradingJob[];
  enqueueSpeakingGradingJob: (params: {
    examId: string;
    examTitle: string;
    mode: ExamMode;
    totalQuestionsInExam: number;
    items: BackgroundSpeakingJobItem[];
  }) => string;
  enqueueWritingGradingJob: (params: {
    examId: string;
    examTitle: string;
    mode: ExamMode;
    totalTasksInExam: number;
    items: BackgroundWritingJobItem[];
  }) => string;
  dismissGradingJob: (jobId: string) => void;
  saveInProgressAttempt: (attempt: InProgressAttempt) => void;
  removeInProgressAttempt: (id: string) => void;
  updateGoals: (goals: UserGoals) => void;
  addScoreRecord: (record: Omit<ScoreRecord, 'id' | 'date'>) => void;
  toggleWatchedVideo: (videoId: string) => void;
  markVideoWatched: (videoId: string) => void;
  markVocabStatus: (cardId: string, status: 'learned' | 'review') => void;
  addSavedVocabCard: (card: VocabCard) => void;
  updateSavedVocabCard: (card: VocabCard) => void;
  deleteSavedVocabCard: (cardId: string) => void;
  // Step 3A: AI Usage & Cached Writing Feedback
  recordAIUsage: () => void;
  saveWritingReview: (reviewKey: string, feedback: WritingAIFeedback) => void;
  // Admin CMS actions
  saveContentItem: (kind: ContentKind, item: any) => Promise<void>;
  deleteContentItem: (kind: ContentKind, id: string) => Promise<void>;
  exportContentJson: () => string;
  importContentJson: (raw: string) => { ok: boolean; error?: string };
}

const CONTENT_LOCAL_KEY = 'ielts_co_hoa_custom_content_v1';

const getTodayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const createDefaultProgress = (isDemoStudent: boolean): UserProgressState => ({
  goals: {
    overall: 7.5,
    reading: 8.0,
    listening: 8.0,
    writing: 7.0,
    speaking: 7.0,
    examDate: '2027-03-15'
  },
  streakDays: isDemoStudent ? 7 : 1,
  lastStudyDate: getTodayStr(),
  scoreHistory: isDemoStudent
    ? [
        { id: 's1', skill: 'reading', examTitle: 'Passage 1: Urban Vertical Farming', band: 6.0, correctCount: 6, totalQuestions: 8, date: '2026-11-10', mode: 'practice' },
        { id: 's2', skill: 'listening', examTitle: 'Part 1: Community Sports', band: 6.5, correctCount: 4, totalQuestions: 5, date: '2026-11-13', mode: 'practice' },
        { id: 's3', skill: 'writing', examTitle: 'Task 1: Advertising Spend', band: 6.0, wordCount: 172, date: '2026-11-16', mode: 'practice' },
        { id: 's4', skill: 'reading', examTitle: 'Passage 2: Bilingual Brain', band: 7.0, correctCount: 5, totalQuestions: 6, date: '2026-11-19', mode: 'mock' },
        { id: 's5', skill: 'listening', examTitle: 'Full Test 01 (Demo)', band: 7.5, correctCount: 5, totalQuestions: 6, date: '2026-11-22', mode: 'mock' },
        { id: 's6', skill: 'writing', examTitle: 'Task 2: Remote Work', band: 6.5, wordCount: 278, date: '2026-11-25', mode: 'practice' }
      ]
    : [],
  watchedVideoIds: isDemoStudent ? ['vid-intro-1', 'vid-read-1'] : [],
  learnedVocabIds: isDemoStudent ? ['env-1', 'tech-1'] : [],
  reviewVocabIds: isDemoStudent ? ['env-2'] : [],
  aiUsage: {
    date: getTodayStr(),
    usedToday: 0,
    totalUsed: 0
  },
  writingReviews: {},
  savedVocabCards: []
});

const DEFAULT_CONTENT: ContentLibraryState = {
  readingExams: READING_EXAMS,
  listeningExams: LISTENING_EXAMS,
  writingExams: WRITING_EXAMS,
  speakingExams: SPEAKING_EXAMS,
  fullTests: FULL_TESTS,
  vocabTopics: VOCAB_TOPICS,
  dictationTopics: DICTATION_TOPICS,
  videoLessons: VIDEO_LESSONS
};

const KIND_TO_KEY: Record<ContentKind, keyof ContentLibraryState> = {
  reading: 'readingExams',
  listening: 'listeningExams',
  writing: 'writingExams',
  speaking: 'speakingExams',
  fulltest: 'fullTests',
  vocabulary: 'vocabTopics',
  dictation: 'dictationTopics',
  video: 'videoLessons'
};

function mergeById<T extends { id: string }>(defaults: T[], overrides: T[], deletedIds: string[]): T[] {
  const map = new Map<string, T>();
  defaults.forEach((item) => {
    if (!deletedIds.includes(item.id)) map.set(item.id, item);
  });
  overrides.forEach((item) => {
    if (!deletedIds.includes(item.id)) map.set(item.id, item);
  });
  return Array.from(map.values());
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const progressStorageKey = `ielts_co_hoa_progress_${user?.id || 'guest'}`;
  const draftsStorageKey = `ielts_co_hoa_drafts_${user?.id || 'guest'}`;

  const [progress, setProgress] = useState<UserProgressState>(() =>
    createDefaultProgress(true)
  );
  const [content, setContent] = useState<ContentLibraryState>(DEFAULT_CONTENT);
  const [inProgressAttempts, setInProgressAttempts] = useState<InProgressAttempt[]>([]);
  const [gradingJobs, setGradingJobs] = useState<BackgroundGradingJob[]>([]);
  const inProgressRef = useRef<InProgressAttempt[]>([]);
  const latestProgressRef = useRef<UserProgressState>(progress);
  const syncInFlightRef = useRef(false);
  const syncPendingRef = useRef(false);
  const syncScheduledRef = useRef(false);

  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  // Warn only if user tries to close the entire browser tab while background AI grading is still running
  useEffect(() => {
    const hasRunning = gradingJobs.some((j) => j.status === 'running');
    if (!hasRunning) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [gradingJobs]);
  useEffect(() => {
    inProgressRef.current = inProgressAttempts;
  }, [inProgressAttempts]);

  const syncDraftsToCloud = useCallback(
    (nextDrafts: InProgressAttempt[]) => {
      try {
        localStorage.setItem(draftsStorageKey, JSON.stringify(nextDrafts));
      } catch {
        // ignore
      }
      if (supabase && user) {
        supabase
          .from('user_progress')
          .update({
            in_progress_attempts: nextDrafts,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id)
          .then(() => {});
      }
    },
    [draftsStorageKey, user]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftsStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as InProgressAttempt[];
        inProgressRef.current = parsed;
        setInProgressAttempts(parsed);
      } else {
        inProgressRef.current = [];
        setInProgressAttempts([]);
      }
    } catch {
      inProgressRef.current = [];
      setInProgressAttempts([]);
    }
  }, [draftsStorageKey]);

  const saveInProgressAttempt = useCallback(
    (attempt: InProgressAttempt) => {
      setInProgressAttempts((prev) => {
        const next = [attempt, ...prev.filter((a) => a.id !== attempt.id)];
        inProgressRef.current = next;
        syncDraftsToCloud(next);
        return next;
      });
    },
    [syncDraftsToCloud]
  );

  const removeInProgressAttempt = useCallback(
    (id: string) => {
      setInProgressAttempts((prev) => {
        const next = prev.filter((a) => a.id !== id);
        inProgressRef.current = next;
        syncDraftsToCloud(next);
        return next;
      });
    },
    [syncDraftsToCloud]
  );

  // 1. Load per-user progress whenever user changes
  useEffect(() => {
    let cancelled = false;
    const isDemo = !user || user.id === 'local-student-1' || user.id === 'local-admin-1';

    const applyDailyStreak = (p: UserProgressState): { next: UserProgressState; changed: boolean } => {
      const today = getTodayStr();
      if (p.lastStudyDate === today) return { next: p, changed: false };
      const [ly, lm, ld] = (p.lastStudyDate || today).split('-').map(Number);
      const [ny, nm, nd] = today.split('-').map(Number);
      const lastUtc = Date.UTC(ly, lm - 1, ld);
      const nowUtc = Date.UTC(ny, nm - 1, nd);
      const diffDays = Math.round((nowUtc - lastUtc) / (1000 * 60 * 60 * 24));
      return {
        changed: true,
        next: {
          ...p,
          streakDays: diffDays === 1 ? p.streakDays + 1 : diffDays > 1 ? 1 : p.streakDays,
          lastStudyDate: today
        }
      };
    };

    const syncProgressToCloud = (p: UserProgressState) => {
      try {
        localStorage.setItem(progressStorageKey, JSON.stringify(p));
      } catch {
        // ignore
      }
      if (supabase && user) {
        const basePayload = {
          user_id: user.id,
          goals: p.goals,
          streak_days: p.streakDays,
          last_study_date: p.lastStudyDate,
          score_history: p.scoreHistory,
          watched_video_ids: p.watchedVideoIds,
          learned_vocab_ids: p.learnedVocabIds,
          review_vocab_ids: p.reviewVocabIds,
          updated_at: new Date().toISOString()
        };
        supabase
          .from('user_progress')
          .upsert({
            ...basePayload,
            ai_usage: p.aiUsage,
            writing_reviews: p.writingReviews,
            saved_vocab_cards: p.savedVocabCards,
            in_progress_attempts: inProgressRef.current
          })
          .then(({ error }) => {
            // Fallback if SQL migration columns haven't been added yet
            if (error) {
              supabase?.from('user_progress').upsert(basePayload).then(() => {});
            }
          });
      }
    };

    const normalizeAIUsage = (usage?: AIUsageStats): AIUsageStats => {
      const today = getTodayStr();
      if (!usage) return { date: today, usedToday: 0, totalUsed: 0 };
      return {
        date: today,
        usedToday: usage.date === today ? usage.usedToday || 0 : 0,
        totalUsed: usage.totalUsed || 0
      };
    };

    const loadProgress = async () => {
      if (supabase && user) {
        const { data } = await supabase
          .from('user_progress')
          .select('*')
          .eq('user_id', user.id)
          .single();
        if (!cancelled) {
          if (data) {
            const loaded: UserProgressState = {
              goals: data.goals || createDefaultProgress(false).goals,
              streakDays: data.streak_days || 1,
              lastStudyDate: data.last_study_date || getTodayStr(),
              scoreHistory: data.score_history || [],
              watchedVideoIds: data.watched_video_ids || [],
              learnedVocabIds: data.learned_vocab_ids || [],
              reviewVocabIds: data.review_vocab_ids || [],
              aiUsage: normalizeAIUsage(data.ai_usage),
              writingReviews: data.writing_reviews || {},
              savedVocabCards: data.saved_vocab_cards || []
            };
            const { next, changed } = applyDailyStreak(loaded);
            setProgress(next);
            if (Array.isArray(data.in_progress_attempts)) {
              const cloudDrafts = data.in_progress_attempts as InProgressAttempt[];
              inProgressRef.current = cloudDrafts;
              setInProgressAttempts(cloudDrafts);
              try {
                localStorage.setItem(draftsStorageKey, JSON.stringify(cloudDrafts));
              } catch {
                // ignore
              }
            }
            if (changed) syncProgressToCloud(next);
          } else {
            const fresh = createDefaultProgress(false);
            setProgress(fresh);
            syncProgressToCloud(fresh);
          }
        }
        return;
      }

      // Local Mode per-user progress
      try {
        const raw = localStorage.getItem(progressStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as UserProgressState;
          const merged: UserProgressState = {
            ...createDefaultProgress(false),
            ...parsed,
            aiUsage: normalizeAIUsage(parsed.aiUsage),
            writingReviews: parsed.writingReviews || {},
            savedVocabCards: parsed.savedVocabCards || []
          };
          const { next, changed } = applyDailyStreak(merged);
          if (!cancelled) {
            setProgress(next);
            if (changed) syncProgressToCloud(next);
          }
          return;
        }
      } catch {
        // ignore
      }
      if (!cancelled) {
        const initial = createDefaultProgress(isDemo);
        setProgress(initial);
        if (user) syncProgressToCloud(initial);
      }
    };

    loadProgress();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, progressStorageKey]);

  // Serialize Supabase user_progress upserts so parallel AI workers never overwrite newer scoreHistory with older snapshots
  const flushProgressToCloud = useCallback(async () => {
    if (!supabase || !user) return;
    if (syncInFlightRef.current) {
      syncPendingRef.current = true;
      return;
    }
    syncInFlightRef.current = true;
    try {
      do {
        syncPendingRef.current = false;
        const snapshot = latestProgressRef.current;
        const basePayload = {
          user_id: user.id,
          goals: snapshot.goals,
          streak_days: snapshot.streakDays,
          last_study_date: snapshot.lastStudyDate,
          score_history: snapshot.scoreHistory,
          watched_video_ids: snapshot.watchedVideoIds,
          learned_vocab_ids: snapshot.learnedVocabIds,
          review_vocab_ids: snapshot.reviewVocabIds,
          updated_at: new Date().toISOString()
        };
        const { error } = await supabase.from('user_progress').upsert({
          ...basePayload,
          ai_usage: snapshot.aiUsage,
          writing_reviews: snapshot.writingReviews,
          saved_vocab_cards: snapshot.savedVocabCards,
          in_progress_attempts: inProgressRef.current
        });
        if (error) {
          await supabase.from('user_progress').upsert(basePayload);
        }
      } while (syncPendingRef.current);
    } finally {
      syncInFlightRef.current = false;
    }
  }, [user]);

  // Persist user progress using functional updater + serialized cloud sync (no side effects inside setState updater)
  const updateProgress = useCallback(
    (updater: (prev: UserProgressState) => UserProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        latestProgressRef.current = next;
        return next;
      });
      if (!syncScheduledRef.current) {
        syncScheduledRef.current = true;
        queueMicrotask(() => {
          syncScheduledRef.current = false;
          try {
            localStorage.setItem(progressStorageKey, JSON.stringify(latestProgressRef.current));
          } catch {
            // ignore
          }
          void flushProgressToCloud();
        });
      }
    },
    [progressStorageKey, flushProgressToCloud]
  );

  // 2. Load dynamic CMS content (Supabase paginated beyond 1000 rows, or LocalStorage merged with defaults)
  useEffect(() => {
    const loadContent = async () => {
      if (supabase) {
        const data: any[] = [];
        const PAGE_SIZE = 1000;
        for (let from = 0; ; from += PAGE_SIZE) {
          const { data: page, error } = await supabase
            .from('content_items')
            .select('id, kind, payload')
            .order('created_at', { ascending: false })
            .order('id', { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
          if (error) {
            console.error('Failed to load content_items page:', error.message);
            break;
          }
          if (!page || page.length === 0) break;
          data.push(...page);
          if (page.length < PAGE_SIZE) break;
        }
        if (data.length > 0) {
          let localDeletedIds: string[] = [];
          try {
            const localSaved = JSON.parse(localStorage.getItem(CONTENT_LOCAL_KEY) || '{}');
            if (Array.isArray(localSaved.deletedIds)) localDeletedIds = localSaved.deletedIds;
          } catch {
            // Ignore malformed local content cache.
          }
          const grouped: Record<ContentKind, any[]> = {
            reading: [],
            listening: [],
            writing: [],
            speaking: [],
            fulltest: [],
            vocabulary: [],
            dictation: [],
            video: []
          };
          const cloudDeletedIds: string[] = data
            .filter((row: any) => row.payload?._deleted === true)
            .map((row: any) => row.id);
          const deletedIds = [...new Set([...cloudDeletedIds, ...localDeletedIds])];
          data.forEach((row: any) => {
            if (row.payload?._deleted !== true && grouped[row.kind as ContentKind]) {
              grouped[row.kind as ContentKind].push(row.payload);
            }
          });
          setContent({
            readingExams: mergeById(READING_EXAMS, grouped.reading, deletedIds),
            listeningExams: mergeById(LISTENING_EXAMS, grouped.listening, deletedIds),
            writingExams: mergeById(WRITING_EXAMS, grouped.writing, deletedIds),
            speakingExams: mergeById(SPEAKING_EXAMS, grouped.speaking, deletedIds),
            fullTests: mergeById(FULL_TESTS, grouped.fulltest, deletedIds),
            vocabTopics: mergeById(VOCAB_TOPICS, grouped.vocabulary, deletedIds),
            dictationTopics: mergeById(DICTATION_TOPICS, grouped.dictation, deletedIds),
            videoLessons: mergeById(VIDEO_LESSONS, grouped.video, deletedIds)
          });

          // Carry forward deletions made by older app versions, which only saved them locally.
          if (user?.role === 'admin' && localDeletedIds.length > 0) {
            const kindById = new Map<string, ContentKind>();
            const defaultsByKind: Record<ContentKind, any[]> = {
              reading: READING_EXAMS,
              listening: LISTENING_EXAMS,
              writing: WRITING_EXAMS,
              speaking: SPEAKING_EXAMS,
              fulltest: FULL_TESTS,
              vocabulary: VOCAB_TOPICS,
              dictation: DICTATION_TOPICS,
              video: VIDEO_LESSONS
            };
            Object.entries(defaultsByKind).forEach(([kind, items]) => {
              items.forEach((item) => kindById.set(item.id, kind as ContentKind));
            });
            Object.entries(grouped).forEach(([kind, items]) => {
              items.forEach((item) => kindById.set(item.id, kind as ContentKind));
            });
            const pendingTombstones = localDeletedIds
              .filter((id) => !cloudDeletedIds.includes(id) && kindById.has(id))
              .map((id) => supabase!.from('content_items').upsert({
                id,
                kind: kindById.get(id),
                payload: { id, _deleted: true },
                created_by: user.id,
                updated_at: new Date().toISOString()
              }));
            await Promise.all(pendingTombstones);
          }
          return;
        }
      }

      try {
        const raw = localStorage.getItem(CONTENT_LOCAL_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as {
            overrides: Partial<ContentLibraryState>;
            deletedIds: string[];
          };
          const del = saved.deletedIds || [];
          setContent({
            readingExams: mergeById(READING_EXAMS, saved.overrides?.readingExams || [], del),
            listeningExams: mergeById(LISTENING_EXAMS, saved.overrides?.listeningExams || [], del),
            writingExams: mergeById(WRITING_EXAMS, saved.overrides?.writingExams || [], del),
            speakingExams: mergeById(SPEAKING_EXAMS, saved.overrides?.speakingExams || [], del),
            fullTests: mergeById(FULL_TESTS, saved.overrides?.fullTests || [], del),
            vocabTopics: mergeById(VOCAB_TOPICS, saved.overrides?.vocabTopics || [], del),
            dictationTopics: mergeById(DICTATION_TOPICS, saved.overrides?.dictationTopics || [], del),
            videoLessons: mergeById(VIDEO_LESSONS, saved.overrides?.videoLessons || [], del)
          });
        }
      } catch {
        // ignore
      }
    };
    loadContent();
  }, [user?.id, user?.role]);

  const persistLocalContent = (nextContent: ContentLibraryState, extraDeletedId?: string) => {
    try {
      const existing = JSON.parse(
        localStorage.getItem(CONTENT_LOCAL_KEY) || '{"overrides":{},"deletedIds":[]}'
      );
      const activeIds = new Set(Object.values(nextContent).flatMap((items: any[]) => items.map((item) => item.id)));
      const deletedIds: string[] = (Array.isArray(existing.deletedIds) ? existing.deletedIds : [])
        .filter((id: string) => !activeIds.has(id));
      if (extraDeletedId && !deletedIds.includes(extraDeletedId)) {
        deletedIds.push(extraDeletedId);
      }
      localStorage.setItem(
        CONTENT_LOCAL_KEY,
        JSON.stringify({ overrides: nextContent, deletedIds })
      );
    } catch {
      // ignore
    }
  };

  const saveContentItem = async (kind: ContentKind, item: any) => {
    const key = KIND_TO_KEY[kind];
    if (supabase) {
      if (user?.role !== 'admin') {
        throw new Error('Chỉ tài khoản Quản trị viên (Admin) mới có quyền lưu nội dung lên Supabase.');
      }
      const { error } = await supabase.from('content_items').upsert({
        id: item.id,
        kind,
        payload: item,
        created_by: user.id,
        updated_at: new Date().toISOString()
      });
      if (error) {
        throw new Error(`Không thể lưu lên Supabase: ${error.message}`);
      }
    }

    setContent((prev) => {
      const list = prev[key] as any[];
      const exists = list.some((x) => x.id === item.id);
      const updatedList = exists
        ? list.map((x) => (x.id === item.id ? item : x))
        : [item, ...list];
      const next = { ...prev, [key]: updatedList };
      persistLocalContent(next);
      return next;
    });
  };

  const deleteContentItem = async (kind: ContentKind, id: string) => {
    const key = KIND_TO_KEY[kind];
    const isBuiltInDefault = (DEFAULT_CONTENT[key] as { id: string }[]).some((x) => x.id === id);
    if (supabase && user?.role === 'admin') {
      if (isBuiltInDefault) {
        const { error } = await supabase.from('content_items').upsert({
          id,
          kind,
          payload: { id, _deleted: true },
          created_by: user.id,
          updated_at: new Date().toISOString()
        });
        if (error) throw new Error(`Không thể lưu trạng thái xóa: ${error.message}`);
      } else {
        const { error } = await supabase.from('content_items').delete().eq('id', id);
        if (error) throw new Error(`Không thể xóa khỏi Supabase: ${error.message}`);
      }
    }

    setContent((prev) => {
      const updatedList = (prev[key] as any[]).filter((x) => x.id !== id);
      const next = { ...prev, [key]: updatedList };
      persistLocalContent(next, isBuiltInDefault ? id : undefined);
      return next;
    });
  };

  const exportContentJson = () => JSON.stringify(content, null, 2);

  const importContentJson = (raw: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(raw) as Partial<ContentLibraryState>;
      const next: ContentLibraryState = {
        readingExams: parsed.readingExams || content.readingExams,
        listeningExams: parsed.listeningExams || content.listeningExams,
        writingExams: parsed.writingExams || content.writingExams,
        speakingExams: parsed.speakingExams || content.speakingExams,
        fullTests: parsed.fullTests || content.fullTests,
        vocabTopics: parsed.vocabTopics || content.vocabTopics,
        dictationTopics: parsed.dictationTopics || content.dictationTopics,
        videoLessons: parsed.videoLessons || content.videoLessons
      };
      setContent(next);
      persistLocalContent(next);
      return { ok: true };
    } catch {
      return { ok: false, error: 'File JSON không đúng định dạng.' };
    }
  };

  // Progress mutators
  const updateGoals = (goals: UserGoals) => {
    updateProgress((prev) => ({ ...prev, goals }));
  };

  const addScoreRecord = useCallback(
    (record: Omit<ScoreRecord, 'id' | 'date'>) => {
      const newRec: ScoreRecord = {
        ...record,
        id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: getTodayStr()
      };
      updateProgress((prev) => ({
        ...prev,
        lastStudyDate: getTodayStr(),
        scoreHistory: [...prev.scoreHistory, newRec]
      }));
    },
    [updateProgress]
  );

  const toggleWatchedVideo = (videoId: string) => {
    updateProgress((prev) => {
      const exists = prev.watchedVideoIds.includes(videoId);
      return {
        ...prev,
        watchedVideoIds: exists
          ? prev.watchedVideoIds.filter((id) => id !== videoId)
          : [...prev.watchedVideoIds, videoId]
      };
    });
  };

  const markVideoWatched = (videoId: string) => {
    updateProgress((prev) => {
      if (prev.watchedVideoIds.includes(videoId)) return prev;
      return {
        ...prev,
        watchedVideoIds: [...prev.watchedVideoIds, videoId]
      };
    });
  };

  const markVocabStatus = (cardId: string, status: 'learned' | 'review') => {
    updateProgress((prev) => {
      const learned = prev.learnedVocabIds.filter((id) => id !== cardId);
      const review = prev.reviewVocabIds.filter((id) => id !== cardId);
      if (status === 'learned') learned.push(cardId);
      else review.push(cardId);
      return {
        ...prev,
        learnedVocabIds: learned,
        reviewVocabIds: review
      };
    });
  };

  const addSavedVocabCard = (card: VocabCard) => {
    updateProgress((prev) => {
      const duplicate = prev.savedVocabCards.some(
        (saved) => saved.word.trim().toLocaleLowerCase() === card.word.trim().toLocaleLowerCase()
      );
      if (duplicate) return prev;
      return { ...prev, savedVocabCards: [...prev.savedVocabCards, card] };
    });
  };

  const deleteSavedVocabCard = (cardId: string) => {
    updateProgress((prev) => ({
      ...prev,
      savedVocabCards: prev.savedVocabCards.filter((card) => card.id !== cardId),
      learnedVocabIds: prev.learnedVocabIds.filter((id) => id !== cardId),
      reviewVocabIds: prev.reviewVocabIds.filter((id) => id !== cardId)
    }));
  };

  const updateSavedVocabCard = (card: VocabCard) => {
    updateProgress((prev) => ({
      ...prev,
      savedVocabCards: prev.savedVocabCards.map((saved) => saved.id === card.id ? card : saved)
    }));
  };

  const recordAIUsage = useCallback(() => {
    const today = getTodayStr();
    updateProgress((prev) => {
      const prevUsedToday = prev.aiUsage?.date === today ? prev.aiUsage.usedToday : 0;
      return {
        ...prev,
        aiUsage: {
          date: today,
          usedToday: prevUsedToday + 1,
          totalUsed: (prev.aiUsage?.totalUsed || 0) + 1
        }
      };
    });
  }, [updateProgress]);

  const dismissGradingJob = useCallback((jobId: string) => {
    setGradingJobs((prev) => prev.filter((j) => j.id !== jobId));
  }, []);

  const enqueueSpeakingGradingJob = useCallback(
    (params: {
      examId: string;
      examTitle: string;
      mode: ExamMode;
      totalQuestionsInExam: number;
      items: BackgroundSpeakingJobItem[];
    }): string => {
      const jobId = `sp-job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (params.items.length === 0) return jobId;

      const initialJob: BackgroundGradingJob = {
        id: jobId,
        skill: 'speaking',
        examId: params.examId,
        examTitle: params.examTitle,
        total: params.items.length,
        completed: 0,
        failed: 0,
        status: 'running',
        feedbacks: {},
        writingFeedbacks: {},
        errors: {},
        startedAt: new Date().toISOString()
      };
      setGradingJobs((prev) => [initialJob, ...prev.filter((j) => j.status === 'running')]);

      // Run parallel worker pool (concurrency = 3) so batch grading finishes ~3x faster and survives navigation/exit
      const queue = [...params.items];
      const concurrency = Math.min(3, queue.length);

      const runWorker = async () => {
        while (queue.length > 0) {
          const item = queue.shift();
          if (!item) break;
          try {
            const fb = await gradeSpeakingWithAI({
              partNumber: item.partNumber,
              topicTitle: params.examTitle,
              question: item.question,
              cueBullets: item.cueBullets,
              audioBlob: item.audioBlob,
              durationSeconds: item.durationSeconds
            });
            const today = getTodayStr();
            const newRec: ScoreRecord = {
              id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              date: today,
              skill: 'speaking',
              examId: params.examId,
              examTitle:
                params.totalQuestionsInExam > 1
                  ? `${params.examTitle} (Câu ${item.questionIndex + 1})`
                  : params.examTitle,
              band: fb.overallBand,
              mode: params.mode,
              details: {
                speakingItems: [
                  {
                    questionId: item.questionId,
                    partNumber: item.partNumber,
                    question: item.question,
                    feedback: fb
                  }
                ]
              }
            };
            updateProgress((prev) => {
              const prevUsedToday = prev.aiUsage?.date === today ? prev.aiUsage.usedToday : 0;
              return {
                ...prev,
                lastStudyDate: today,
                aiUsage: {
                  date: today,
                  usedToday: prevUsedToday + 1,
                  totalUsed: (prev.aiUsage?.totalUsed || 0) + 1
                },
                scoreHistory: [...prev.scoreHistory, newRec]
              };
            });
            setGradingJobs((prev) =>
              prev.map((j) =>
                j.id === jobId
                  ? {
                      ...j,
                      completed: j.completed + 1,
                      feedbacks: { ...j.feedbacks, [item.questionId]: fb }
                    }
                  : j
              )
            );
          } catch (err: any) {
            const msg = err?.message || 'Không thể chấm Speaking bằng AI lúc này.';
            setGradingJobs((prev) =>
              prev.map((j) =>
                j.id === jobId
                  ? {
                      ...j,
                      failed: j.failed + 1,
                      errors: { ...j.errors, [item.questionId]: msg }
                    }
                  : j
              )
            );
          }
        }
      };

      void Promise.all(Array.from({ length: concurrency }, () => runWorker())).then(() => {
        setGradingJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: 'done' } : j))
        );
      });

      return jobId;
    },
    [updateProgress]
  );

  const enqueueWritingGradingJob = useCallback(
    (params: {
      examId: string;
      examTitle: string;
      mode: ExamMode;
      totalTasksInExam: number;
      items: BackgroundWritingJobItem[];
    }): string => {
      const jobId = `wr-job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      if (params.items.length === 0) return jobId;

      const initialJob: BackgroundGradingJob = {
        id: jobId,
        skill: 'writing',
        examId: params.examId,
        examTitle: params.examTitle,
        total: params.items.length,
        completed: 0,
        failed: 0,
        status: 'running',
        feedbacks: {},
        writingFeedbacks: {},
        errors: {},
        startedAt: new Date().toISOString()
      };
      setGradingJobs((prev) => [initialJob, ...prev.filter((j) => j.status === 'running')]);

      const runTask = async (item: BackgroundWritingJobItem) => {
        try {
          const fb = await gradeWritingWithAI({
            taskNumber: item.taskNumber,
            category: item.category,
            promptTitle: item.promptTitle,
            promptBody: item.promptBody,
            essay: item.essay,
            chart: item.chart,
            chartImageUrl: item.chartImageUrl
          });
          const today = getTodayStr();
          const newRec: ScoreRecord = {
            id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            date: today,
            skill: 'writing',
            examId: params.examId,
            examTitle:
              params.totalTasksInExam > 1
                ? `${params.examTitle} (Task ${item.taskNumber})`
                : params.examTitle,
            band: fb.overallBand,
            wordCount: item.wordCount,
            mode: params.mode,
            details: {
              essay: item.essay,
              taskNumber: item.taskNumber,
              promptTitle: item.promptTitle,
              writingFeedback: fb
            }
          };
          updateProgress((prev) => {
            const prevUsedToday = prev.aiUsage?.date === today ? prev.aiUsage.usedToday : 0;
            return {
              ...prev,
              lastStudyDate: today,
              aiUsage: {
                date: today,
                usedToday: prevUsedToday + 1,
                totalUsed: (prev.aiUsage?.totalUsed || 0) + 1
              },
              writingReviews: {
                ...prev.writingReviews,
                [`${params.examId}:task${item.taskNumber}`]: fb
              },
              scoreHistory: [...prev.scoreHistory, newRec]
            };
          });
          setGradingJobs((prev) =>
            prev.map((j) =>
              j.id === jobId
                ? {
                    ...j,
                    completed: j.completed + 1,
                    writingFeedbacks: { ...j.writingFeedbacks, [item.taskNumber]: fb }
                  }
                : j
            )
          );
        } catch (err: any) {
          const msg = err?.message || 'Không thể chấm AI phần Writing lúc này.';
          setGradingJobs((prev) =>
            prev.map((j) =>
              j.id === jobId
                ? {
                    ...j,
                    failed: j.failed + 1,
                    errors: { ...j.errors, [item.taskNumber]: msg }
                  }
                : j
            )
          );
        }
      };

      void Promise.all(params.items.map((item) => runTask(item))).then(() => {
        setGradingJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, status: 'done' } : j))
        );
      });

      return jobId;
    },
    [updateProgress]
  );

  const saveWritingReview = (reviewKey: string, feedback: WritingAIFeedback) => {
    const today = getTodayStr();
    updateProgress((prev) => {
      const prevUsedToday = prev.aiUsage?.date === today ? prev.aiUsage.usedToday : 0;
      return {
        ...prev,
        aiUsage: {
          date: today,
          usedToday: prevUsedToday + 1,
          totalUsed: (prev.aiUsage?.totalUsed || 0) + 1
        },
        writingReviews: {
          ...prev.writingReviews,
          [reviewKey]: feedback
        }
      };
    });
  };

  return (
    <AppContext.Provider
      value={{
        ...progress,
        ...content,
        inProgressAttempts,
        gradingJobs,
        enqueueSpeakingGradingJob,
        enqueueWritingGradingJob,
        dismissGradingJob,
        saveInProgressAttempt,
        removeInProgressAttempt,
        updateGoals,
        addScoreRecord,
        toggleWatchedVideo,
        markVideoWatched,
        markVocabStatus,
        addSavedVocabCard,
        updateSavedVocabCard,
        deleteSavedVocabCard,
        recordAIUsage,
        saveWritingReview,
        saveContentItem,
        deleteContentItem,
        exportContentJson,
        importContentJson
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
