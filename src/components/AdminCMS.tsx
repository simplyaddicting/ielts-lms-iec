import React, { useState } from 'react';
import {
  ShieldCheck,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Layers,
  Mic2,
  PlaySquare,
  Plus,
  Trash2,
  Pencil,
  X,
  Upload,
  Download,
  Cloud,
  HardDrive,
  CheckCircle2,
  FileUp,
  ClipboardCheck,
  Shuffle,
  CreditCard
} from 'lucide-react';
import { SubscriptionAdminPanel } from './SubscriptionAdminPanel';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { uploadMediaFile, uploadVideoFile } from '../lib/supabase';
import {
  ContentKind,
  ReadingExam,
  ListeningExam,
  WritingExam,
  SpeakingExam,
  FullTestExam,
  SpeakingPartLabel,
  SpeakingQuestionItem,
  VocabTopic,
  DictationTopic,
  VideoLesson,
  ReadingQuestionType,
  ListeningQuestionType,
  WritingCategory,
  VideoCategory
} from '../types';
import { QuestionGroupBuilder, BuiltQuestionGroup } from './QuestionGroupBuilder';
import { ListeningBulkRelabelModal } from './ListeningBulkRelabelModal';
import { ListeningBulkUploadModal } from './ListeningBulkUploadModal';
import { ListeningDuplicateCleanupModal } from './ListeningDuplicateCleanupModal';
import { ContentBulkUploadModal, BulkUploadKind } from './ContentBulkUploadModal';
import {
  resolveFullTestSpeaking,
  findMatchingSpeakingCounterpart,
  pickPairedSpeakingP2P3,
  samplePart1Questions,
  samplePart3Questions
} from '../utils/fullTestSpeaking';
import {
  downloadTextFile,
  READING_TEMPLATE,
  LISTENING_TEMPLATE,
  VOCAB_CSV_TEMPLATE,
  DICTATION_TEMPLATE,
  SPEAKING_TEMPLATE,
  parseReadingImportText,
  parseListeningImportText,
  parseVocabCsv,
  parseDictationImportText,
  parseSpeakingImportText,
  ParsedVocabCard,
  lookupPhraseIpa
} from '../utils/bulkImport';

export const AdminCMS: React.FC = () => {
  const { user, isCloudMode } = useAuth();
  const {
    readingExams,
    listeningExams,
    writingExams,
    speakingExams,
    fullTests,
    vocabTopics,
    dictationTopics,
    videoLessons,
    saveContentItem,
    deleteContentItem,
    exportContentJson,
    importContentJson
  } = useApp();

  const [activeTab, setActiveTab] = useState<ContentKind | 'subscriptions'>('reading');
  const [toast, setToast] = useState('');
  const [uploading, setUploading] = useState(false);
  const [relabelModalOpen, setRelabelModalOpen] = useState(false);
  const [bulkUploadModalOpen, setBulkUploadModalOpen] = useState(false);
  const [dupCleanupModalOpen, setDupCleanupModalOpen] = useState(false);
  const [contentBulkKind, setContentBulkKind] = useState<BulkUploadKind | null>(null);

  // Full Test form state
  const [ftEditing, setFtEditing] = useState<FullTestExam | null>(null);
  const [ftTitle, setFtTitle] = useState('');
  const [ftSource, setFtSource] = useState('Đề trung tâm Cô Hòa');
  const [ftReadingId, setFtReadingId] = useState('');
  const [ftListeningId, setFtListeningId] = useState('');
  const [ftWritingId, setFtWritingId] = useState('');
  const [ftSpeakingId, setFtSpeakingId] = useState('');
  const [ftSpeakingComposeMode, setFtSpeakingComposeMode] = useState<'compose' | 'full'>('compose');
  const [ftSpP1A, setFtSpP1A] = useState('');
  const [ftSpP1B, setFtSpP1B] = useState('');
  const [ftSpP1C, setFtSpP1C] = useState('');
  const [ftSpP2, setFtSpP2] = useState('');
  const [ftSpP3, setFtSpP3] = useState('');

  const fullReadingExams = readingExams.filter((e) => e.parts.length >= 3);
  const fullListeningExams = listeningExams.filter((e) => e.parts.length >= 4);
  const fullWritingExams = writingExams.filter((e) => e.tasks.length >= 2);
  const fullSpeakingExams = speakingExams.filter(
    (e) =>
      e.partLabel === 'Full 3 Parts' ||
      (e.questions.some((q) => q.partNumber === 1) &&
        e.questions.some((q) => q.partNumber === 2) &&
        e.questions.some((q) => q.partNumber === 3))
  );

  const spPart1List = speakingExams.filter((e) => e.partLabel === 'Part 1');
  const spPart2List = speakingExams.filter((e) => e.partLabel === 'Part 2');
  const spPart3List = speakingExams.filter((e) => e.partLabel === 'Part 3');

  const resetFullTestForm = () => {
    setFtEditing(null);
    setFtTitle('');
    setFtSource('Đề trung tâm Cô Hòa');
    setFtReadingId(fullReadingExams[0]?.id || '');
    setFtListeningId(fullListeningExams[0]?.id || '');
    setFtWritingId(fullWritingExams[0]?.id || '');
    setFtSpeakingId(fullSpeakingExams[0]?.id || '');
    setFtSpeakingComposeMode('compose');
    setFtSpP1A(spPart1List[0]?.id || '');
    setFtSpP1B(spPart1List[1]?.id || spPart1List[0]?.id || '');
    setFtSpP1C(spPart1List[2]?.id || spPart1List[0]?.id || '');
    const initP2 = spPart2List[0]?.id || '';
    const matchedInitP3 = initP2 ? findMatchingSpeakingCounterpart(initP2, 'Part 3', spPart3List) : undefined;
    setFtSpP2(initP2);
    setFtSpP3(matchedInitP3?.id || spPart3List[0]?.id || '');
  };

  const startEditFullTest = (ft: FullTestExam) => {
    setFtEditing(ft);
    setFtTitle(ft.title);
    setFtSource(ft.source || 'Đề trung tâm Cô Hòa');
    setFtReadingId(ft.readingId);
    setFtListeningId(ft.listeningId);
    setFtWritingId(ft.writingId);
    setFtSpeakingId(ft.speakingId);
    if (ft.speakingPart1Ids && ft.speakingPart1Ids.length > 0) {
      setFtSpeakingComposeMode('compose');
      setFtSpP1A(ft.speakingPart1Ids[0] || '');
      setFtSpP1B(ft.speakingPart1Ids[1] || '');
      setFtSpP1C(ft.speakingPart1Ids[2] || '');
      setFtSpP2(ft.speakingPart2Id || '');
      setFtSpP3(ft.speakingPart3Id || '');
    } else {
      setFtSpeakingComposeMode('full');
    }
  };

  const handleRandomFullReading = () => {
    const usedTitles = new Set(
      readingExams
        .filter((x) => x.format === 'full')
        .flatMap((x) => x.parts.map((p) => p.title.trim().toLowerCase()))
    );
    const singles = readingExams.filter((x) => x.format === 'single');
    const unused = singles.filter(
      (x) =>
        !usedTitles.has(x.title.trim().toLowerCase()) &&
        !usedTitles.has((x.parts[0]?.title || '').trim().toLowerCase())
    );
    const pool = unused.length >= 3 ? unused : unused.length > 0 ? unused : singles;
    const pickFor = (label: string, excludeIds: Set<string>) => {
      const byLabel = pool.filter((x) => !excludeIds.has(x.id) && x.passageLabel === label);
      const anyAvail = pool.filter((x) => !excludeIds.has(x.id));
      const src = byLabel.length > 0 ? byLabel : anyAvail;
      if (src.length === 0) return '';
      const chosen = src[Math.floor(Math.random() * src.length)];
      excludeIds.add(chosen.id);
      return chosen.id;
    };
    const picked = new Set<string>();
    const p1 = pickFor('Passage 1', picked);
    const p2 = pickFor('Passage 2', picked);
    const p3 = pickFor('Passage 3', picked);
    setRFullP1(p1);
    setRFullP2(p2);
    setRFullP3(p3);
    if (!rFullTitle.trim()) {
      setRFullTitle(`[Full Reading] Ngẫu nhiên ${readingExams.filter((x) => x.format === 'full').length + 1}`);
    }
    if (unused.length < 3) {
      notify(
        unused.length === 0
          ? 'Tất cả bài lẻ Reading đều đã nằm trong Full Test khác; đã chọn ngẫu nhiên từ kho hiện có.'
          : `Đã ưu tiên chọn các bài chưa trùng (${unused.length} bài mới).`
      );
    } else {
      notify('Đã chọn ngẫu nhiên 3 Passage chưa trùng với các Full Test khác!');
    }
  };

  const handleRandomFullListening = () => {
    const usedTitles = new Set(
      listeningExams
        .filter((x) => x.format === 'full')
        .flatMap((x) => x.parts.map((p) => p.title.trim().toLowerCase()))
    );
    const singles = listeningExams.filter((x) => x.format === 'single');
    const unused = singles.filter(
      (x) =>
        !usedTitles.has(x.title.trim().toLowerCase()) &&
        !usedTitles.has((x.parts[0]?.title || '').trim().toLowerCase())
    );
    const pool = unused.length >= 4 ? unused : unused.length > 0 ? unused : singles;
    const picked = new Set<string>();
    const nextParts = [1, 2, 3, 4].map((num) => {
      const byPart = pool.filter(
        (x) => !picked.has(x.id) && (x.partLabel === `Part ${num}` || x.partNumber === num)
      );
      const anyAvail = pool.filter((x) => !picked.has(x.id));
      const src = byPart.length > 0 ? byPart : anyAvail;
      if (src.length === 0) return '';
      const chosen = src[Math.floor(Math.random() * src.length)];
      picked.add(chosen.id);
      return chosen.id;
    });
    setLFullParts(nextParts);
    if (!lFullTitle.trim()) {
      setLFullTitle(`[Full Listening] Ngẫu nhiên ${listeningExams.filter((x) => x.format === 'full').length + 1}`);
    }
    notify(
      unused.length >= 4
        ? 'Đã chọn ngẫu nhiên 4 Part chưa trùng với các Full Test khác!'
        : 'Đã chọn ngẫu nhiên các Part Listening hiện có (ưu tiên bài chưa trùng).'
    );
  };

  const handleRandomFullWriting = () => {
    const usedPrompts = new Set(
      writingExams
        .filter((x) => x.format === 'full')
        .flatMap((x) => x.tasks.map((t) => t.promptTitle.trim().toLowerCase()))
    );
    const t1All = writingExams.filter((x) => x.format === 'single' && x.taskType === 'Task 1');
    const t2All = writingExams.filter((x) => x.format === 'single' && x.taskType === 'Task 2');
    const t1Unused = t1All.filter((x) => !usedPrompts.has((x.tasks[0]?.promptTitle || '').trim().toLowerCase()));
    const t2Unused = t2All.filter((x) => !usedPrompts.has((x.tasks[0]?.promptTitle || '').trim().toLowerCase()));
    const t1Pool = t1Unused.length > 0 ? t1Unused : t1All;
    const t2Pool = t2Unused.length > 0 ? t2Unused : t2All;
    if (t1Pool.length > 0) setWFullT1(t1Pool[Math.floor(Math.random() * t1Pool.length)].id);
    if (t2Pool.length > 0) setWFullT2(t2Pool[Math.floor(Math.random() * t2Pool.length)].id);
    if (!wFullTitle.trim()) {
      setWFullTitle(`[Full Writing] Ngẫu nhiên ${writingExams.filter((x) => x.format === 'full').length + 1}`);
    }
    notify('Đã chọn ngẫu nhiên cặp Task 1 + Task 2 (ưu tiên bài chưa trùng)!');
  };

  const handleRandomFullSpeaking = () => {
    const usedQs = new Set(
      speakingExams
        .filter((x) => x.format === 'full')
        .flatMap((x) => x.questions.map((q) => q.question.trim().toLowerCase()))
    );
    const getPool = (part: string) => {
      const all = speakingExams.filter((x) => x.format === 'single' && x.partLabel === part);
      const unused = all.filter((x) =>
        x.questions.every((q) => !usedQs.has(q.question.trim().toLowerCase()))
      );
      return unused.length > 0 ? unused : all;
    };
    const p1Pool = getPool('Part 1');
    const p2Pool = getPool('Part 2');
    const p3Pool = getPool('Part 3');
    const shuffledP1 = [...p1Pool].sort(() => Math.random() - 0.5);
    setSFullP1A(shuffledP1[0]?.id || '');
    setSFullP1B(shuffledP1[1]?.id || shuffledP1[0]?.id || '');
    setSFullP1C(shuffledP1[2]?.id || shuffledP1[0]?.id || '');
    const { p2, p3 } = pickPairedSpeakingP2P3(p2Pool, p3Pool);
    setSFullP2(p2?.id || '');
    setSFullP3(p3?.id || '');
    if (!sFullTitle.trim()) {
      setSFullTitle(`[Full Speaking] Ngẫu nhiên ${speakingExams.filter((x) => x.format === 'full').length + 1}`);
    }
    notify('Đã chọn ngẫu nhiên 3 chủ đề Part 1 + cặp Part 2 & Part 3 cùng chủ đề (ưu tiên bài chưa trùng)!');
  };

  const handleRandomFullTest4Skills = () => {
    const usedR = new Set(fullTests.map((ft) => ft.readingId));
    const usedL = new Set(fullTests.map((ft) => ft.listeningId));
    const usedW = new Set(fullTests.map((ft) => ft.writingId));
    const usedS = new Set(
      fullTests.flatMap((ft) =>
        [ft.speakingId, ...(ft.speakingPart1Ids || []), ft.speakingPart2Id, ft.speakingPart3Id].filter(
          (id): id is string => Boolean(id)
        )
      )
    );
    const pickOne = <T extends { id: string }>(all: T[], used: Set<string>) => {
      const unused = all.filter((x) => !used.has(x.id));
      const pool = unused.length > 0 ? unused : all;
      return pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)].id : '';
    };
    setFtReadingId(pickOne(fullReadingExams, usedR));
    setFtListeningId(pickOne(fullListeningExams, usedL));
    setFtWritingId(pickOne(fullWritingExams, usedW));
    if (ftSpeakingComposeMode === 'compose') {
      const unusedP1 = spPart1List.filter((x) => !usedS.has(x.id));
      const p1Pool = unusedP1.length >= 3 ? unusedP1 : spPart1List;
      const shuffledP1 = [...p1Pool].sort(() => Math.random() - 0.5);
      if (shuffledP1[0]) setFtSpP1A(shuffledP1[0].id);
      if (shuffledP1[1]) setFtSpP1B(shuffledP1[1].id);
      if (shuffledP1[2]) setFtSpP1C(shuffledP1[2].id);
      const unusedP2 = spPart2List.filter((x) => !usedS.has(x.id));
      const unusedP3 = spPart3List.filter((x) => !usedS.has(x.id));
      const { p2, p3 } = pickPairedSpeakingP2P3(
        unusedP2.length > 0 ? unusedP2 : spPart2List,
        unusedP3.length > 0 ? unusedP3 : spPart3List
      );
      setFtSpP2(p2?.id || '');
      setFtSpP3(p3?.id || '');
    } else {
      setFtSpeakingId(pickOne(fullSpeakingExams, usedS));
    }
    if (!ftTitle.trim()) {
      setFtTitle(`Full Test ${String(fullTests.length + 1).padStart(2, '0')} (Ngẫu nhiên)`);
    }
    notify('Đã chọn ngẫu nhiên 4 kĩ năng (Part 2 & Part 3 tự động đi cặp cùng chủ đề)!');
  };

  const saveItemSafely = async (kind: Parameters<typeof saveContentItem>[0], item: any): Promise<boolean> => {
    try {
      await saveContentItem(kind, item);
      return true;
    } catch (err: any) {
      notify(err?.message || 'Không thể lưu dữ liệu lên Supabase. Vui lòng thử lại.');
      return false;
    }
  };

  const handleSaveFullTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const rId = ftReadingId || fullReadingExams[0]?.id || '';
    const lId = ftListeningId || fullListeningExams[0]?.id || '';
    const wId = ftWritingId || fullWritingExams[0]?.id || '';
    const sId = ftSpeakingId || fullSpeakingExams[0]?.id || '';
    if (!ftTitle.trim() || !rId || !lId || !wId || (!sId && ftSpeakingComposeMode === 'full')) {
      notify('Vui lòng nhập tên Full Test và chọn đủ 4 đề Full (Reading 3 bài, Listening 4 parts, Writing 2 tasks, Speaking 3 phần).');
      return;
    }
    const p1Ids =
      ftSpeakingComposeMode === 'compose'
        ? [
            ftSpP1A || spPart1List[0]?.id,
            ftSpP1B || spPart1List[1]?.id || spPart1List[0]?.id,
            ftSpP1C || spPart1List[2]?.id || spPart1List[0]?.id
          ].filter((v): v is string => Boolean(v))
        : undefined;
    const item: FullTestExam = {
      id: ftEditing?.id || `full-test-${Date.now()}`,
      title: ftTitle.trim(),
      readingId: rId,
      listeningId: lId,
      writingId: wId,
      speakingId: sId,
      ...(ftSpeakingComposeMode === 'compose'
        ? {
            speakingPart1Ids: p1Ids,
            speakingPart2Id: ftSpP2 || spPart2List[0]?.id,
            speakingPart3Id: ftSpP3 || spPart3List[0]?.id
          }
        : {}),
      source: ftSource.trim() || 'Đề trung tâm Cô Hòa',
      tag: 'Full 4 Kĩ năng Chuẩn CBT',
      attemptsCount: ftEditing?.attemptsCount ?? 0
    };
    if (!(await saveItemSafely('fulltest', item))) return;
    notify(ftEditing ? 'Đã cập nhật đề Full Test!' : 'Đã tạo đề Full Test mới!');
    resetFullTestForm();
  };

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleDeleteContentItem = async (kind: ContentKind, id: string) => {
    try {
      await deleteContentItem(kind, id);
      notify('Đã xóa nội dung.');
    } catch (err: any) {
      notify(err?.message || 'Không thể xóa nội dung. Vui lòng thử lại.');
    }
  };

  // --- READING FORM STATE ---
  const [rEditingExam, setREditingExam] = useState<ReadingExam | null>(null);
  const [rPartsDraft, setRPartsDraft] = useState<ReadingExam['parts']>([]);
  const [rEditPartIdx, setREditPartIdx] = useState(0);
  const [rPartTitle, setRPartTitle] = useState('');
  const [rSyncToFull, setRSyncToFull] = useState(true);
  const [rTitle, setRTitle] = useState('');
  const [rSource, setRSource] = useState('Not specified');
  const [rFormat] = useState<'single' | 'full'>('single');
  const [rPassage, setRPassage] = useState('Passage 1');
  const [rParagraphs, setRParagraphs] = useState('');
  const [rGroups, setRGroups] = useState<BuiltQuestionGroup[]>([]);
  // Full Reading Builder (combine from single passages)
  const [rFullTitle, setRFullTitle] = useState('');
  const [rFullSource, setRFullSource] = useState('Not specified');
  const [rFullP1, setRFullP1] = useState('');
  const [rFullP2, setRFullP2] = useState('');
  const [rFullP3, setRFullP3] = useState('');

  // --- LISTENING FORM STATE ---
  const [lEditingExam, setLEditingExam] = useState<ListeningExam | null>(null);
  const [lPartsDraft, setLPartsDraft] = useState<ListeningExam['parts']>([]);
  const [lEditPartIdx, setLEditPartIdx] = useState(0);
  const [lPartTitle, setLPartTitle] = useState('');
  const [lSyncToFull, setLSyncToFull] = useState(true);
  const [lTitle, setLTitle] = useState('');
  const [lSource, setLSource] = useState('Not specified');
  const [lPartLabel, setLPartLabel] = useState('Part 1');
  const [lAudioUrl, setLAudioUrl] = useState('');
  const [lTranscriptText, setLTranscriptText] = useState('');
  const [lGroups, setLGroups] = useState<BuiltQuestionGroup[]>([]);
  // Full Listening Builder
  const [lFullTitle, setLFullTitle] = useState('');
  const [lFullSource, setLFullSource] = useState('Not specified');
  const [lFullParts, setLFullParts] = useState<string[]>(['', '', '', '']);

  // --- WRITING FORM STATE ---
  const [wEditingExam, setWEditingExam] = useState<WritingExam | null>(null);
  const [wTasksDraft, setWTasksDraft] = useState<WritingExam['tasks']>([]);
  const [wEditTaskIdx, setWEditTaskIdx] = useState(0);
  const [wPromptTitle, setWPromptTitle] = useState('');
  const [wSyncToFull, setWSyncToFull] = useState(true);
  const [wTitle, setWTitle] = useState('');
  const [wSource, setWSource] = useState('Not specified');
  const [wTaskNum, setWTaskNum] = useState<1 | 2>(1);
  const [wCategory, setWCategory] = useState<WritingCategory>('Line Graph');
  const [wPromptBody, setWPromptBody] = useState('');
  const [wChartImageUrl, setWChartImageUrl] = useState('');
  const [wOutlineText, setWOutlineText] = useState('');
  const [wSample, setWSample] = useState('');
  const [wPara7, setWPara7] = useState('');
  const [wPara8, setWPara8] = useState('');
  // Full Writing Builder
  const [wFullTitle, setWFullTitle] = useState('');
  const [wFullSource, setWFullSource] = useState('Not specified');
  const [wFullT1, setWFullT1] = useState('');
  const [wFullT2, setWFullT2] = useState('');

  // --- SPEAKING FORM STATE ---
  const [sEditingExam, setSEditingExam] = useState<SpeakingExam | null>(null);
  const [sTitle, setSTitle] = useState('');
  const [sPartLabel, setSPartLabel] = useState<SpeakingPartLabel>('Part 1');
  const [sTag, setSTag] = useState('Đề thường gặp');
  const [sSource, setSSource] = useState('Đề trung tâm Cô Hòa');
  const [sMinutes, setSMinutes] = useState<number>(5);
  const [sqPart, setSqPart] = useState<1 | 2 | 3>(1);
  const [sqText, setSqText] = useState('');
  const [sqCueBullets, setSqCueBullets] = useState('');
  const [sqSample, setSqSample] = useState('');
  const [sQuestions, setSQuestions] = useState<Omit<SpeakingQuestionItem, 'id'>[]>([]);
  // Full Speaking Builder (3 Part 1 topics + Part 2 + Part 3)
  const [sFullTitle, setSFullTitle] = useState('');
  const [sFullP1A, setSFullP1A] = useState('');
  const [sFullP1B, setSFullP1B] = useState('');
  const [sFullP1C, setSFullP1C] = useState('');
  const [sFullP2, setSFullP2] = useState('');
  const [sFullP3, setSFullP3] = useState('');

  // --- VOCAB FORM STATE ---
  const [vEditingTopic, setVEditingTopic] = useState<VocabTopic | null>(null);
  const [vTopicTitle, setVTopicTitle] = useState('');
  const [vSubtitle, setVSubtitle] = useState('');
  const [vWord, setVWord] = useState('');
  const [vPos, setVPos] = useState('ADJ.');
  const [vIpa, setVIpa] = useState('');
  const [vMeaning, setVMeaning] = useState('');
  const [vExample, setVExample] = useState('');
  const [vCards, setVCards] = useState<ParsedVocabCard[]>([]);
  const [vSheetPasteOpen, setVSheetPasteOpen] = useState(false);
  const [vSheetRaw, setVSheetRaw] = useState('');
  const [vIpaLoading, setVIpaLoading] = useState(false);
  const [vIpaProgress, setVIpaProgress] = useState('');
  // Vocab Mini Quiz Builder
  const [vQuizPrompt, setVQuizPrompt] = useState('');
  const [vQuizOpts, setVQuizOpts] = useState(['', '', '', '']);
  const [vQuizCorrect, setVQuizCorrect] = useState(0);
  const [vQuizExplain, setVQuizExplain] = useState('');
  const [vQuizItems, setVQuizItems] = useState<
    { question: string; options: string[]; correctIndex: number; explanation: string }[]
  >([]);

  // --- DICTATION FORM STATE ---
  const [dEditingTopic, setDEditingTopic] = useState<DictationTopic | null>(null);
  const [dTitle, setDTitle] = useState('');
  const [dLevel, setDLevel] = useState('Band 6.0 – 7.0');
  const [dSentenceText, setDSentenceText] = useState('');
  const [dSelectedBlanks, setDSelectedBlanks] = useState<string[]>([]);
  const [dTranslation, setDTranslation] = useState('');
  const [dAudioUrl, setDAudioUrl] = useState('');
  const [dSentences, setDSentences] = useState<
    { fullText: string; blanks: string[]; translationVi: string; audioUrl?: string }[]
  >([]);

  // --- VIDEO FORM STATE ---
  const [vidEditingLesson, setVidEditingLesson] = useState<VideoLesson | null>(null);
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<VideoCategory>('Reading');
  const [vidDuration, setVidDuration] = useState('15:00');
  const [vidInstructor, setVidInstructor] = useState('Cô Hòa IELTS');
  const [vidUrl, setVidUrl] = useState('');
  const [vidFileInputKey, setVidFileInputKey] = useState(0);
  const [vidDesc, setVidDesc] = useState('');
  const [vidTakeaways, setVidTakeaways] = useState('');

  if (user?.role !== 'admin') {
    return (
      <div className="rounded-3xl bg-white p-10 border border-brand-100 text-center max-w-lg mx-auto mt-10 shadow-card">
        <ShieldCheck className="w-12 h-12 text-accent-500 mx-auto mb-3" />
        <h2 className="text-xl font-extrabold text-brand-950">Khu vực dành cho Giáo viên / Admin</h2>
        <p className="text-sm text-slate-500 mt-2">
          Vui lòng đăng nhập bằng tài khoản Quản trị viên để thêm đề thi, từ vựng, bài nghe chính tả và video hướng dẫn.
        </p>
      </div>
    );
  }

  const handleUpload = async (
    file: File | undefined,
    folder: 'audio' | 'images',
    onDone: (url: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadMediaFile(file, folder);
      onDone(url);
      notify(`Đã tải lên thành công: ${file.name}`);
    } catch (err: any) {
      notify(err?.message || 'Lỗi tải file.');
    } finally {
      setUploading(false);
    }
  };

  const handleVideoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 500 * 1024 * 1024) {
      notify('Video vượt quá giới hạn 500 MB. Hãy nén video rồi thử lại.');
      setVidFileInputKey((key) => key + 1);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadVideoFile(file);
      setVidUrl(url);
      notify(`Đã tải video lên: ${file.name}`);
    } catch (err: any) {
      notify(err?.message || 'Lỗi tải video.');
    } finally {
      setUploading(false);
      setVidFileInputKey((key) => key + 1);
    }
  };

  // --- EDIT & SYNC HELPERS ---
  const normMatchKey = (s?: string) => (s || '').trim().toLowerCase();

  const readingPartToBuiltGroups = (part?: ReadingExam['parts'][number]): BuiltQuestionGroup[] =>
    part
      ? part.questionGroups.map((g, gIdx) => ({
          id: `edit-rg-${Date.now()}-${part.partNumber}-${gIdx}`,
          type: g.type,
          instruction: g.instruction,
          legend: g.legend,
          imageUrl: g.imageUrl,
          questions: g.questions.map((q) => ({
            prompt: q.prompt,
            options: q.options,
            maxSelect: q.maxSelect,
            answer: q.answer,
            explanation: q.explanation
          }))
        }))
      : [];

  const builtGroupsToReadingGroups = (groups: BuiltQuestionGroup[]): ReadingExam['parts'][number]['questionGroups'] => {
    let qCounter = 1;
    return groups.map((grp) => {
      const startNum = qCounter;
      const qs = grp.questions.map((q) => ({
        id: qCounter++,
        type: grp.type as ReadingQuestionType,
        prompt: q.prompt,
        options: q.options,
        maxSelect: q.maxSelect,
        answer: q.answer,
        hint: 'Đọc kỹ từ khóa trong câu hỏi và đối chiếu đoạn văn.',
        explanation: q.explanation || `Đáp án chuẩn: ${q.answer}`
      }));
      const endNum = qCounter - 1;
      return {
        title: startNum === endNum ? `Question ${startNum}` : `Questions ${startNum}–${endNum}`,
        instruction: grp.instruction,
        type: grp.type as ReadingQuestionType,
        legend: grp.legend,
        imageUrl: grp.imageUrl,
        questions: qs
      };
    });
  };

  const renumberReadingParts = (parts: ReadingExam['parts']): ReadingExam['parts'] => {
    let qCounter = 1;
    return parts.map((p, idx) => ({
      ...p,
      partNumber: idx + 1,
      questionGroups: p.questionGroups.map((g) => {
        const start = qCounter;
        const qs = g.questions.map((q) => ({ ...q, id: qCounter++ }));
        const end = qCounter - 1;
        return {
          ...g,
          title: start === end ? `Question ${start}` : `Questions ${start}–${end}`,
          questions: qs
        };
      })
    }));
  };

  const listeningPartToBuiltGroups = (part?: ListeningExam['parts'][number]): BuiltQuestionGroup[] =>
    part
      ? part.questionGroups.map((g, gIdx) => ({
          id: `edit-lg-${Date.now()}-${part.partNumber}-${gIdx}`,
          type: g.type,
          instruction: g.instruction,
          legend: g.legend,
          imageUrl: g.imageUrl,
          questions: g.questions.map((q) => ({
            prompt: q.prompt,
            options: q.options
              ? q.options.map((o) =>
                  o.key && o.key !== o.text ? `${o.key}. ${o.text}` : o.text
                )
              : undefined,
            maxSelect: q.maxSelect,
            answer: q.answer,
            explanation: q.explanation
          }))
        }))
      : [];

  const builtGroupsToListeningGroups = (groups: BuiltQuestionGroup[]): ListeningExam['parts'][number]['questionGroups'] => {
    let qCounter = 1;
    return groups.map((grp) => {
      const startNum = qCounter;
      const qs = grp.questions.map((q) => {
        const opts = q.options
          ? q.options.map((optStr) => {
              const m = optStr.match(/^([A-Z])[.)\s]+(.*)$/i);
              return m ? { key: m[1].toUpperCase(), text: m[2].trim() } : { key: optStr, text: optStr };
            })
          : undefined;
        return {
          id: qCounter++,
          type: grp.type as ListeningQuestionType,
          prompt: q.prompt,
          options: opts,
          maxSelect: q.maxSelect,
          answer: q.answer,
          hint: 'Chú ý nghe kỹ từ khóa liên quan.',
          explanation: q.explanation || `Đáp án đúng: ${q.answer}`
        };
      });
      const endNum = qCounter - 1;
      return {
        title: startNum === endNum ? `Question ${startNum}` : `Questions ${startNum}–${endNum}`,
        instruction: grp.instruction,
        type: grp.type as ListeningQuestionType,
        legend: grp.legend,
        imageUrl: grp.imageUrl,
        questions: qs
      };
    });
  };

  const renumberListeningParts = (parts: ListeningExam['parts']): ListeningExam['parts'] => {
    let qCounter = 1;
    return parts.map((p, idx) => ({
      ...p,
      partNumber: idx + 1,
      questionGroups: p.questionGroups.map((g) => {
        const start = qCounter;
        const qs = g.questions.map((q) => ({ ...q, id: qCounter++ }));
        const end = qCounter - 1;
        return {
          ...g,
          title: start === end ? `Question ${start}` : `Questions ${start}–${end}`,
          questions: qs
        };
      })
    }));
  };

  const parseTranscriptLines = (text: string) => {
    const lines = text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line) => {
        const idx = line.indexOf(':');
        if (idx > 0 && idx < 25) {
          return { speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() };
        }
        return { speaker: 'Speaker', text: line };
      });
    return lines.length > 0
      ? lines
      : [{ speaker: 'Audio', text: 'Nghe file MP3 đính kèm để trả lời câu hỏi.' }];
  };

  const findFullReadingsContaining = (singleExam: ReadingExam) => {
    const keys = new Set(
      [normMatchKey(singleExam.title), normMatchKey(singleExam.parts[0]?.title)].filter(Boolean)
    );
    return readingExams.filter(
      (ex) =>
        ex.format === 'full' &&
        ex.id !== singleExam.id &&
        ex.parts.some(
          (p) => p.sourceExamId === singleExam.id || keys.has(normMatchKey(p.title))
        )
    );
  };

  const findFullListeningsContaining = (singleExam: ListeningExam) => {
    const keys = new Set(
      [normMatchKey(singleExam.title), normMatchKey(singleExam.parts[0]?.title)].filter(Boolean)
    );
    return listeningExams.filter(
      (ex) =>
        ex.format === 'full' &&
        ex.id !== singleExam.id &&
        ex.parts.some(
          (p) => p.sourceExamId === singleExam.id || keys.has(normMatchKey(p.title))
        )
    );
  };

  const findFullWritingsContaining = (singleExam: WritingExam) => {
    const keys = new Set(
      [normMatchKey(singleExam.title), normMatchKey(singleExam.tasks[0]?.promptTitle)].filter(Boolean)
    );
    return writingExams.filter(
      (ex) =>
        ex.format === 'full' &&
        ex.id !== singleExam.id &&
        ex.tasks.some(
          (t) => t.sourceExamId === singleExam.id || keys.has(normMatchKey(t.promptTitle))
        )
    );
  };

  const resetReadingForm = () => {
    setREditingExam(null);
    setRPartsDraft([]);
    setREditPartIdx(0);
    setRPartTitle('');
    setRSyncToFull(true);
    setRTitle('');
    setRSource('Not specified');
    setRPassage('Passage 1');
    setRParagraphs('');
    setRGroups([]);
  };

  const loadReadingPartToForm = (part?: ReadingExam['parts'][number]) => {
    setRPartTitle(part?.title || '');
    setRParagraphs(part ? part.paragraphs.join('\n\n') : '');
    setRGroups(readingPartToBuiltGroups(part));
  };

  const commitCurrentReadingPartInto = (
    parts: ReadingExam['parts'],
    idx: number,
    fallbackTitle: string
  ): ReadingExam['parts'] => {
    const base = parts[idx];
    const builtPart: ReadingExam['parts'][number] = {
      ...base,
      partNumber: idx + 1,
      title: (parts.length > 1 ? rPartTitle.trim() : fallbackTitle.trim()) || base?.title || fallbackTitle.trim(),
      paragraphs: rParagraphs
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
      questionGroups: builtGroupsToReadingGroups(rGroups)
    };
    return parts.map((p, i) => (i === idx ? builtPart : p));
  };

  const switchReadingEditPart = (nextIdx: number) => {
    if (nextIdx === rEditPartIdx || nextIdx < 0 || nextIdx >= rPartsDraft.length) return;
    const updated = commitCurrentReadingPartInto(rPartsDraft, rEditPartIdx, rTitle);
    setRPartsDraft(updated);
    setREditPartIdx(nextIdx);
    loadReadingPartToForm(updated[nextIdx]);
  };

  const startEditReading = (exam: ReadingExam) => {
    setREditingExam(exam);
    setRPartsDraft(exam.parts);
    setREditPartIdx(0);
    setRSyncToFull(true);
    setRTitle(exam.title);
    setRSource(exam.source?.trim() || 'Not specified');
    setRPassage(exam.passageLabel || 'Passage 1');
    loadReadingPartToForm(exam.parts[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetListeningForm = () => {
    setLEditingExam(null);
    setLPartsDraft([]);
    setLEditPartIdx(0);
    setLPartTitle('');
    setLSyncToFull(true);
    setLTitle('');
    setLSource('Not specified');
    setLPartLabel('Part 1');
    setLAudioUrl('');
    setLTranscriptText('');
    setLGroups([]);
  };

  const loadListeningPartToForm = (part?: ListeningExam['parts'][number]) => {
    setLPartTitle(part?.title || '');
    setLAudioUrl(part?.audioUrl || '');
    setLTranscriptText(
      part ? part.transcript.map((line) => `${line.speaker}: ${line.text}`).join('\n') : ''
    );
    setLGroups(listeningPartToBuiltGroups(part));
  };

  const commitCurrentListeningPartInto = (
    parts: ListeningExam['parts'],
    idx: number,
    fallbackTitle: string
  ): ListeningExam['parts'] => {
    const base = parts[idx];
    const builtPart: ListeningExam['parts'][number] = {
      ...base,
      partNumber: idx + 1,
      title: (parts.length > 1 ? lPartTitle.trim() : fallbackTitle.trim()) || base?.title || fallbackTitle.trim(),
      context: base?.context || 'Audio bài nghe do trung tâm IELTS Cô Hòa đăng tải.',
      audioUrl: lAudioUrl || undefined,
      transcript: parseTranscriptLines(lTranscriptText),
      questionGroups: builtGroupsToListeningGroups(lGroups)
    };
    return parts.map((p, i) => (i === idx ? builtPart : p));
  };

  const switchListeningEditPart = (nextIdx: number) => {
    if (nextIdx === lEditPartIdx || nextIdx < 0 || nextIdx >= lPartsDraft.length) return;
    const updated = commitCurrentListeningPartInto(lPartsDraft, lEditPartIdx, lTitle);
    setLPartsDraft(updated);
    setLEditPartIdx(nextIdx);
    loadListeningPartToForm(updated[nextIdx]);
  };

  const startEditListening = (exam: ListeningExam) => {
    setLEditingExam(exam);
    setLPartsDraft(exam.parts);
    setLEditPartIdx(0);
    setLSyncToFull(true);
    setLTitle(exam.title);
    setLSource(exam.source?.trim() || 'Not specified');
    setLPartLabel(exam.partLabel || 'Part 1');
    loadListeningPartToForm(exam.parts[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetWritingForm = () => {
    setWEditingExam(null);
    setWTasksDraft([]);
    setWEditTaskIdx(0);
    setWPromptTitle('');
    setWSyncToFull(true);
    setWTitle('');
    setWSource('Not specified');
    setWTaskNum(1);
    setWCategory('Line Graph');
    setWPromptBody('');
    setWChartImageUrl('');
    setWOutlineText('');
    setWSample('');
    setWPara7('');
    setWPara8('');
  };

  const loadWritingTaskToForm = (task?: WritingExam['tasks'][number]) => {
    if (!task) return;
    setWTaskNum(task.taskNumber);
    setWCategory(task.category);
    setWPromptTitle(task.promptTitle || '');
    setWPromptBody(task.promptBody);
    setWChartImageUrl(task.chartImageUrl || '');
    setWOutlineText(task.hints.outline.join('\n'));
    setWSample(task.sampleAnswer);
    setWPara7(task.paraphraseModels.band7);
    setWPara8(task.paraphraseModels.band8);
  };

  const commitCurrentWritingTaskInto = (
    tasks: WritingExam['tasks'],
    idx: number,
    fallbackTitle: string
  ): WritingExam['tasks'] => {
    const existing = tasks[idx];
    const builtTask: WritingExam['tasks'][number] = {
      ...existing,
      taskNumber: wTaskNum,
      minWords: wTaskNum === 1 ? 150 : 250,
      recommendedMinutes: wTaskNum === 1 ? 20 : 40,
      category: wCategory,
      promptTitle:
        (tasks.length > 1 ? wPromptTitle.trim() : fallbackTitle.trim()) ||
        existing?.promptTitle ||
        fallbackTitle.trim(),
      promptBody: wPromptBody.trim(),
      chart: existing?.chart,
      chartImageUrl: wChartImageUrl || undefined,
      hints: {
        outline: wOutlineText
          ? wOutlineText.split(/\n+/).filter(Boolean)
          : ['Introduction: Paraphrase đề bài.', 'Body 1 & Body 2: Phân tích chi tiết.', 'Conclusion / Overview.'],
        usefulVocab: existing?.hints?.usefulVocab || ['illustrate', 'substantially', 'notable trend', 'in contrast']
      },
      sampleAnswer: wSample.trim() || 'Bài mẫu đang được giáo viên cập nhật.',
      paraphraseModels: {
        band7: wPara7.trim() || wPromptBody.trim(),
        band8: wPara8.trim() || wPara7.trim() || wPromptBody.trim(),
        keyUpgrades: existing?.paraphraseModels?.keyUpgrades || [
          { original: 'shows / believes', upgraded: 'illustrates / contends' }
        ]
      }
    };
    return tasks.map((t, i) => (i === idx ? builtTask : t));
  };

  const switchWritingEditTask = (nextIdx: number) => {
    if (nextIdx === wEditTaskIdx || nextIdx < 0 || nextIdx >= wTasksDraft.length) return;
    const updated = commitCurrentWritingTaskInto(wTasksDraft, wEditTaskIdx, wTitle);
    setWTasksDraft(updated);
    setWEditTaskIdx(nextIdx);
    loadWritingTaskToForm(updated[nextIdx]);
  };

  const startEditWriting = (exam: WritingExam) => {
    setWEditingExam(exam);
    setWTasksDraft(exam.tasks);
    setWEditTaskIdx(0);
    setWSyncToFull(true);
    setWTitle(exam.title);
    setWSource(exam.source?.trim() || 'Not specified');
    loadWritingTaskToForm(exam.tasks[0]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetSpeakingForm = () => {
    setSEditingExam(null);
    setSTitle('');
    setSPartLabel('Part 1');
    setSTag('Đề thường gặp');
    setSSource('Đề trung tâm Cô Hòa');
    setSMinutes(5);
    setSqPart(1);
    setSqText('');
    setSqCueBullets('');
    setSqSample('');
    setSQuestions([]);
  };

  const startEditSpeaking = (exam: SpeakingExam) => {
    setSEditingExam(exam);
    setSTitle(exam.title);
    setSPartLabel(exam.partLabel);
    setSTag(exam.tag);
    setSSource(exam.source);
    setSMinutes(exam.defaultMinutes);
    setSqPart(exam.partLabel === 'Part 2' ? 2 : exam.partLabel === 'Part 3' ? 3 : 1);
    setSQuestions(exam.questions.map(({ id: _id, ...rest }) => rest));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetVocabForm = () => {
    setVEditingTopic(null);
    setVTopicTitle('');
    setVSubtitle('');
    setVCards([]);
    setVQuizItems([]);
  };

  const startEditVocab = (topic: VocabTopic) => {
    setVEditingTopic(topic);
    setVTopicTitle(topic.title);
    setVSubtitle(topic.subtitle);
    setVCards(
      topic.cards.map((c) => ({
        word: c.word,
        pos: c.pos,
        ipa: c.ipa,
        meaningVi: c.meaningVi,
        definitionEn: c.definitionEn,
        example: c.example,
        synonyms: c.synonyms,
        antonyms: c.antonyms
      }))
    );
    setVQuizItems(
      topic.quiz.map((q) => ({
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation
      }))
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetDictationForm = () => {
    setDEditingTopic(null);
    setDTitle('');
    setDLevel('Band 6.0 – 7.0');
    setDSentenceText('');
    setDSelectedBlanks([]);
    setDTranslation('');
    setDAudioUrl('');
    setDSentences([]);
  };

  const startEditDictation = (topic: DictationTopic) => {
    setDEditingTopic(topic);
    setDTitle(topic.title);
    setDLevel(topic.level);
    setDSentences(
      topic.sentences.map((s) => ({
        fullText: s.fullText,
        blanks: s.blanks,
        translationVi: s.translationVi,
        audioUrl: s.audioUrl
      }))
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetVideoForm = () => {
    setVidEditingLesson(null);
    setVidTitle('');
    setVidCategory('Reading');
    setVidDuration('15:00');
    setVidInstructor('Cô Hòa IELTS');
    setVidUrl('');
    setVidFileInputKey((key) => key + 1);
    setVidDesc('');
    setVidTakeaways('');
  };

  const startEditVideo = (lesson: VideoLesson) => {
    setVidEditingLesson(lesson);
    setVidTitle(lesson.title);
    setVidCategory(lesson.category);
    setVidDuration(lesson.duration);
    setVidInstructor(lesson.instructor);
    setVidUrl(lesson.embedUrl || '');
    setVidDesc(lesson.description);
    setVidTakeaways(lesson.keyTakeaways.join('\n'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- SAVE HANDLERS ---
  const handleSaveReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim() || !rParagraphs.trim() || rGroups.length === 0) {
      notify('Vui lòng nhập tiêu đề, đoạn văn và bấm "Lưu nhóm" ít nhất 1 nhóm câu hỏi.');
      return;
    }

    const rawParts =
      rEditingExam && rPartsDraft.length > 0
        ? commitCurrentReadingPartInto(rPartsDraft, rEditPartIdx, rTitle)
        : [
            {
              partNumber: 1,
              title: rTitle.trim(),
              paragraphs: rParagraphs
                .split(/\n+/)
                .map((p) => p.trim())
                .filter(Boolean),
              questionGroups: builtGroupsToReadingGroups(rGroups)
            }
          ];

    const finalParts = renumberReadingParts(rawParts);
    const allQuestionTypes = Array.from(
      new Set(finalParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
    );

    const newExam: ReadingExam = {
      id: rEditingExam?.id || `read-custom-${Date.now()}`,
      title: rTitle.trim(),
      format: rEditingExam?.format || rFormat,
      source: rSource.trim() || 'Not specified',
      passageLabel: rEditingExam
        ? rEditingExam.format === 'full'
          ? rEditingExam.passageLabel
          : rPassage
        : rFormat === 'full'
        ? 'Full 3 Passages'
        : rPassage,
      questionTypes: allQuestionTypes,
      defaultMinutes: rEditingExam?.defaultMinutes || (rFormat === 'full' ? 60 : 20),
      attemptsCount: rEditingExam?.attemptsCount || 1,
      coverGradient: rEditingExam?.coverGradient || 'from-brand-700 via-brand-600 to-accent-500',
      tag: rEditingExam?.tag || 'Đề mới đăng',
      parts: finalParts
    };
    if (!(await saveItemSafely('reading', newExam))) return;

    let syncedFullCount = 0;
    if (rEditingExam && rEditingExam.format === 'single' && rSyncToFull && finalParts[0]) {
      const oldKeys = new Set(
        [normMatchKey(rEditingExam.title), normMatchKey(rEditingExam.parts[0]?.title)].filter(Boolean)
      );
      const targets = findFullReadingsContaining(rEditingExam);
      for (const fullEx of targets) {
        const nextParts = renumberReadingParts(
          fullEx.parts.map((p) =>
            p.sourceExamId === rEditingExam.id || oldKeys.has(normMatchKey(p.title))
              ? {
                  ...finalParts[0],
                  partNumber: p.partNumber,
                  sourceExamId: newExam.id
                }
              : p
          )
        );
        const nextTypes = Array.from(
          new Set(nextParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
        );
        if (
          await saveItemSafely('reading', {
            ...fullEx,
            questionTypes: nextTypes,
            parts: nextParts
          })
        ) {
          syncedFullCount++;
        }
      }
    }

    const wasEditing = Boolean(rEditingExam);
    resetReadingForm();
    notify(
      wasEditing
        ? syncedFullCount > 0
          ? `Đã cập nhật đề Reading và tự động đồng bộ vào ${syncedFullCount} đề Full chứa bài này!`
          : 'Đã cập nhật đề Reading thành công!'
        : 'Đã đăng đề Reading mới lên hệ thống!'
    );
  };

  const handleSaveListening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTitle.trim() || lGroups.length === 0) {
      notify('Vui lòng nhập tiêu đề và bấm "Lưu nhóm" ít nhất 1 nhóm câu hỏi Listening.');
      return;
    }

    if (!lEditingExam) {
      const dup = listeningExams.find(
        (ex) =>
          ex.title.trim().toLowerCase() === lTitle.trim().toLowerCase() &&
          ex.partLabel.trim().toLowerCase() === lPartLabel.trim().toLowerCase()
      );
      if (dup && !window.confirm(`Đã có đề "${dup.title}" (${dup.partLabel}) trên hệ thống. Bạn vẫn muốn đăng thêm bản mới?`)) {
        return;
      }
    }

    const rawParts =
      lEditingExam && lPartsDraft.length > 0
        ? commitCurrentListeningPartInto(lPartsDraft, lEditPartIdx, lTitle)
        : [
            {
              partNumber: 1,
              title: lTitle.trim(),
              context: 'Audio bài nghe do trung tâm IELTS Cô Hòa đăng tải.',
              audioUrl: lAudioUrl || undefined,
              transcript: parseTranscriptLines(lTranscriptText),
              questionGroups: builtGroupsToListeningGroups(lGroups)
            }
          ];

    const finalParts = renumberListeningParts(rawParts);
    const allQuestionTypes = Array.from(
      new Set(finalParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
    );

    const newExam: ListeningExam = {
      id: lEditingExam?.id || `list-custom-${Date.now()}`,
      title: lTitle.trim(),
      format: lEditingExam?.format || 'single',
      source: lSource.trim() || 'Not specified',
      partLabel: lEditingExam?.format === 'full' ? lEditingExam.partLabel : lPartLabel,
      questionTypes: allQuestionTypes,
      defaultMinutes: lEditingExam?.defaultMinutes || 10,
      attemptsCount: lEditingExam?.attemptsCount || 1,
      tag: lEditingExam?.tag || 'Đề mới đăng',
      parts: finalParts
    };
    if (!(await saveItemSafely('listening', newExam))) return;

    let syncedFullCount = 0;
    if (lEditingExam && lEditingExam.format === 'single' && lSyncToFull && finalParts[0]) {
      const oldKeys = new Set(
        [normMatchKey(lEditingExam.title), normMatchKey(lEditingExam.parts[0]?.title)].filter(Boolean)
      );
      const targets = findFullListeningsContaining(lEditingExam);
      for (const fullEx of targets) {
        const nextParts = renumberListeningParts(
          fullEx.parts.map((p) =>
            p.sourceExamId === lEditingExam.id || oldKeys.has(normMatchKey(p.title))
              ? {
                  ...finalParts[0],
                  partNumber: p.partNumber,
                  sourceExamId: newExam.id
                }
              : p
          )
        );
        const nextTypes = Array.from(
          new Set(nextParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
        );
        if (
          await saveItemSafely('listening', {
            ...fullEx,
            questionTypes: nextTypes,
            parts: nextParts
          })
        ) {
          syncedFullCount++;
        }
      }
    }

    const wasEditing = Boolean(lEditingExam);
    resetListeningForm();
    notify(
      wasEditing
        ? syncedFullCount > 0
          ? `Đã cập nhật đề Listening và tự động đồng bộ vào ${syncedFullCount} đề Full chứa bài này!`
          : 'Đã cập nhật đề Listening thành công!'
        : 'Đã đăng đề Listening mới lên hệ thống!'
    );
  };

  const handleSaveWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wTitle.trim() || !wPromptBody.trim()) {
      notify('Vui lòng nhập tiêu đề và nội dung đề bài Writing.');
      return;
    }

    const finalTasks =
      wEditingExam && wTasksDraft.length > 0
        ? commitCurrentWritingTaskInto(wTasksDraft, wEditTaskIdx, wTitle)
        : commitCurrentWritingTaskInto(
            [
              {
                taskNumber: wTaskNum,
                minWords: wTaskNum === 1 ? 150 : 250,
                recommendedMinutes: wTaskNum === 1 ? 20 : 40,
                category: wCategory,
                promptTitle: wTitle.trim(),
                promptBody: wPromptBody.trim(),
                hints: { outline: [], usefulVocab: [] },
                sampleAnswer: '',
                paraphraseModels: { band7: '', band8: '', keyUpgrades: [] }
              }
            ],
            0,
            wTitle
          );

    const newExam: WritingExam = {
      id: wEditingExam?.id || `write-custom-${Date.now()}`,
      title: wTitle.trim(),
      format: wEditingExam?.format || 'single',
      source: wSource.trim() || 'Not specified',
      taskLabel: wEditingExam?.format === 'full' ? wEditingExam.taskLabel : `Task ${wTaskNum}`,
      taskType: wEditingExam?.format === 'full' ? undefined : wTaskNum === 1 ? 'Task 1' : 'Task 2',
      category: finalTasks[0]?.category || wCategory,
      defaultMinutes: wEditingExam?.defaultMinutes || (wTaskNum === 1 ? 20 : 40),
      attemptsCount: wEditingExam?.attemptsCount || 1,
      tag: wEditingExam?.tag || finalTasks[0]?.category || wCategory,
      tasks: finalTasks
    };
    if (!(await saveItemSafely('writing', newExam))) return;

    let syncedFullCount = 0;
    if (wEditingExam && wEditingExam.format === 'single' && wSyncToFull && finalTasks[0]) {
      const oldKeys = new Set(
        [normMatchKey(wEditingExam.title), normMatchKey(wEditingExam.tasks[0]?.promptTitle)].filter(Boolean)
      );
      const targets = findFullWritingsContaining(wEditingExam);
      for (const fullEx of targets) {
        const nextTasks = fullEx.tasks.map((t) =>
          t.sourceExamId === wEditingExam.id || oldKeys.has(normMatchKey(t.promptTitle))
            ? {
                ...finalTasks[0],
                taskNumber: t.taskNumber,
                sourceExamId: newExam.id
              }
            : t
        );
        if (
          await saveItemSafely('writing', {
            ...fullEx,
            category: nextTasks[0]?.category || fullEx.category,
            tasks: nextTasks
          })
        ) {
          syncedFullCount++;
        }
      }
    }

    const wasEditing = Boolean(wEditingExam);
    resetWritingForm();
    notify(
      wasEditing
        ? syncedFullCount > 0
          ? `Đã cập nhật đề Writing và tự động đồng bộ vào ${syncedFullCount} đề Full chứa bài này!`
          : 'Đã cập nhật đề Writing thành công!'
        : 'Đã đăng đề Writing (đồng bộ tự động sang mục Paraphrase)!'
    );
  };

  // --- FULL TEST COMBINER HANDLERS ---
  const handleCreateFullReading = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenIds = [rFullP1, rFullP2, rFullP3].filter(Boolean);
    if (!rFullTitle.trim() || chosenIds.length < 2) {
      notify('Vui lòng nhập tên Full Test và chọn ít nhất 2 Passage từ danh sách bài lẻ.');
      return;
    }
    let qCounter = 1;
    const combinedParts = chosenIds
      .map((id, idx) => {
        const src = readingExams.find((ex) => ex.id === id);
        if (!src || !src.parts[0]) return null;
        const p = src.parts[0];
        return {
          ...p,
          sourceExamId: src.id,
          partNumber: idx + 1,
          questionGroups: p.questionGroups.map((g) => {
            const start = qCounter;
            const qs = g.questions.map((q) => ({ ...q, id: qCounter++ }));
            const end = qCounter - 1;
            return {
              ...g,
              title: start === end ? `Question ${start}` : `Questions ${start}–${end}`,
              questions: qs
            };
          })
        };
      })
      .filter(Boolean) as ReadingExam['parts'];

    const allTypes = Array.from(
      new Set(combinedParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
    );
    const fullExam: ReadingExam = {
      id: `read-full-custom-${Date.now()}`,
      title: rFullTitle.trim(),
      format: 'full',
      source: rFullSource.trim() || 'Not specified',
      passageLabel: `Full ${combinedParts.length} Passages`,
      questionTypes: allTypes,
      defaultMinutes: 60,
      attemptsCount: 1,
      coverGradient: 'from-brand-900 via-brand-700 to-accent-600',
      tag: 'Full Test CBT',
      parts: combinedParts
    };
    if (!(await saveItemSafely('reading', fullExam))) return;
    setRFullTitle('');
    setRFullSource('Not specified');
    setRFullP1('');
    setRFullP2('');
    setRFullP3('');
    notify('Đã tạo Full đề Reading thành công!');
  };

  const handleCreateFullListening = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenIds = lFullParts.filter(Boolean);
    if (!lFullTitle.trim() || chosenIds.length < 2) {
      notify('Vui lòng nhập tên Full Test và chọn ít nhất 2 Part từ danh sách bài lẻ.');
      return;
    }
    let qCounter = 1;
    const combinedParts = chosenIds
      .map((id, idx) => {
        const src = listeningExams.find((ex) => ex.id === id);
        if (!src || !src.parts[0]) return null;
        const p = src.parts[0];
        return {
          ...p,
          sourceExamId: src.id,
          partNumber: idx + 1,
          questionGroups: p.questionGroups.map((g) => {
            const start = qCounter;
            const qs = g.questions.map((q) => ({ ...q, id: qCounter++ }));
            const end = qCounter - 1;
            return {
              ...g,
              title: start === end ? `Question ${start}` : `Questions ${start}–${end}`,
              questions: qs
            };
          })
        };
      })
      .filter(Boolean) as ListeningExam['parts'];

    const allTypes = Array.from(
      new Set(combinedParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
    );
    const fullExam: ListeningExam = {
      id: `list-full-custom-${Date.now()}`,
      title: lFullTitle.trim(),
      format: 'full',
      source: lFullSource.trim() || 'Not specified',
      partLabel: `Full ${combinedParts.length} Parts`,
      questionTypes: allTypes,
      defaultMinutes: 32,
      attemptsCount: 1,
      tag: 'Full Test CBT',
      parts: combinedParts
    };
    if (!(await saveItemSafely('listening', fullExam))) return;
    setLFullTitle('');
    setLFullSource('Not specified');
    setLFullParts(['', '', '', '']);
    notify('Đã tạo Full đề Listening thành công!');
  };

  const handleCreateFullWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    const t1Exam = writingExams.find((ex) => ex.id === wFullT1);
    const t2Exam = writingExams.find((ex) => ex.id === wFullT2);
    if (!wFullTitle.trim() || !t1Exam || !t2Exam) {
      notify('Vui lòng nhập tên Full Test và chọn đủ 1 đề Task 1 + 1 đề Task 2.');
      return;
    }
    const fullExam: WritingExam = {
      id: `write-full-custom-${Date.now()}`,
      title: wFullTitle.trim(),
      format: 'full',
      source: wFullSource.trim() || 'Not specified',
      taskLabel: 'Full Writing (T1 + T2)',
      category: t1Exam.tasks[0].category,
      defaultMinutes: 60,
      attemptsCount: 1,
      tag: 'Full Test CBT',
      tasks: [
        { ...t1Exam.tasks[0], taskNumber: 1, sourceExamId: t1Exam.id },
        { ...t2Exam.tasks[0], taskNumber: 2, sourceExamId: t2Exam.id }
      ]
    };
    if (!(await saveItemSafely('writing', fullExam))) return;
    setWFullTitle('');
    setWFullSource('Not specified');
    setWFullT1('');
    setWFullT2('');
    notify('Đã tạo Full đề Writing (Task 1 + Task 2) thành công!');
  };

  const handleSaveSpeaking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sTitle.trim() || sQuestions.length === 0) {
      notify('Vui lòng nhập tên đề Speaking và thêm ít nhất 1 câu hỏi.');
      return;
    }
    const newExam: SpeakingExam = {
      id: sEditingExam?.id || `speak-custom-${Date.now()}`,
      title: sTitle.trim(),
      format: sPartLabel === 'Full 3 Parts' ? 'full' : 'single',
      source: sSource.trim() || 'Đề trung tâm Cô Hòa',
      partLabel: sPartLabel,
      tag: sTag.trim() || 'Đề thường gặp',
      defaultMinutes: sMinutes || 5,
      attemptsCount: sEditingExam?.attemptsCount || 1,
      questions: sQuestions.map((q, idx) => ({
        id: idx + 1,
        ...q
      }))
    };
    if (!(await saveItemSafely('speaking', newExam))) return;
    const wasEditing = Boolean(sEditingExam);
    resetSpeakingForm();
    notify(wasEditing ? 'Đã cập nhật đề Speaking thành công!' : 'Đã đăng đề Speaking mới lên hệ thống!');
  };

  const handleCreateFullSpeaking = async (e: React.FormEvent) => {
    e.preventDefault();
    const p1Ids = [sFullP1A, sFullP1B, sFullP1C].filter(Boolean);
    const chosenIds = [...p1Ids, sFullP2, sFullP3].filter(Boolean);
    if (!sFullTitle.trim() || chosenIds.length < 3) {
      notify('Vui lòng nhập tên Full Test Speaking và chọn đủ 3 chủ đề Part 1 + Part 2 + Part 3.');
      return;
    }
    let qCounter = 1;
    const combinedQuestions: SpeakingQuestionItem[] = [];
    const part1Picked = p1Ids
      .flatMap((id) => {
        const src = speakingExams.find((ex) => ex.id === id);
        return src ? samplePart1Questions(src.questions, 3) : [];
      })
      .slice(0, 9);
    part1Picked.forEach((q) => {
      combinedQuestions.push({ ...q, id: qCounter++ });
    });

    if (sFullP2) {
      const src2 = speakingExams.find((ex) => ex.id === sFullP2);
      if (src2) {
        src2.questions.slice(0, 1).forEach((q) => {
          combinedQuestions.push({ ...q, id: qCounter++ });
        });
      }
    }
    if (sFullP3) {
      const src3 = speakingExams.find((ex) => ex.id === sFullP3);
      if (src3) {
        samplePart3Questions(src3.questions, 4).forEach((q) => {
          combinedQuestions.push({ ...q, id: qCounter++ });
        });
      }
    }

    const fullExam: SpeakingExam = {
      id: `speak-full-custom-${Date.now()}`,
      title: sFullTitle.trim(),
      format: 'full',
      source: 'Đề trung tâm Cô Hòa',
      partLabel: 'Full 3 Parts',
      tag: 'Full Test CBT',
      defaultMinutes: 14,
      attemptsCount: 1,
      questions: combinedQuestions
    };
    if (!(await saveItemSafely('speaking', fullExam))) return;
    setSFullTitle('');
    setSFullP1A('');
    setSFullP1B('');
    setSFullP1C('');
    setSFullP2('');
    setSFullP3('');
    notify(`Đã tạo Full đề Speaking (${combinedQuestions.length} câu hỏi) thành công!`);
  };

  const handleSaveVocab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vTopicTitle.trim() || vCards.length === 0) {
      notify('Vui lòng nhập tên chủ đề và thêm ít nhất 1 thẻ từ vựng.');
      return;
    }
    const topicId = vEditingTopic?.id || `vocab-custom-${Date.now()}`;

    // Use teacher's custom quiz questions if provided; otherwise smart-generate distractors from other cards
    const builtQuiz =
      vQuizItems.length > 0
        ? vQuizItems.map((q, idx) => ({
            id: `${topicId}-q${idx}`,
            ...q
          }))
        : vCards.slice(0, Math.min(5, vCards.length)).map((c, idx) => {
            const distractors = vCards
              .filter((_, i) => i !== idx)
              .map((other) => other.meaningVi)
              .slice(0, 3);
            while (distractors.length < 3) {
              distractors.push(`Nghĩa khác ${distractors.length + 1}`);
            }
            const opts = [c.meaningVi, ...distractors];
            const shift = idx % opts.length;
            const rotated = [...opts.slice(shift), ...opts.slice(0, shift)];
            const correctIdx = rotated.indexOf(c.meaningVi);
            return {
              id: `${topicId}-q${idx}`,
              question: `Nghĩa tiếng Việt chính xác của từ "${c.word}" (${c.pos}) là gì?`,
              options: rotated,
              correctIndex: correctIdx,
              explanation: `${c.word} (${c.pos}) có nghĩa là: ${c.meaningVi}.`
            };
          });

    const newTopic: VocabTopic = {
      id: topicId,
      title: vTopicTitle.trim(),
      subtitle: vSubtitle.trim() || 'Bộ từ vựng học thuật do trung tâm biên soạn',
      iconName: vEditingTopic?.iconName || 'BookOpen',
      color: vEditingTopic?.color || 'from-brand-700 to-accent-500',
      bandRange: vEditingTopic?.bandRange || 'Band 6.5 – 8.0',
      cards: vCards.map((c, idx) => ({
        id: `${topicId}-c${idx}`,
        word: c.word,
        pos: c.pos,
        ipa: c.ipa || '',
        meaningVi: c.meaningVi,
        definitionEn: c.definitionEn || c.meaningVi,
        example: c.example || '',
        collocations: c.synonyms && c.synonyms.length > 0 ? c.synonyms : [c.word.toLowerCase()],
        synonyms: c.synonyms,
        antonyms: c.antonyms,
        bandLevel: 'Band 7.0+'
      })),
      quiz: builtQuiz
    };
    if (!(await saveItemSafely('vocabulary', newTopic))) return;
    const wasEditing = Boolean(vEditingTopic);
    resetVocabForm();
    notify(
      wasEditing
        ? 'Đã cập nhật chủ đề Từ vựng thành công!'
        : `Đã thêm bộ Từ vựng (${vCards.length} thẻ + ${builtQuiz.length} câu bài tập)!`
    );
  };

  const handleSaveDictation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle.trim() || dSentences.length === 0) {
      notify('Vui lòng nhập tên chủ đề và thêm ít nhất 1 câu nghe chính tả.');
      return;
    }
    const topicId = dEditingTopic?.id || `dict-custom-${Date.now()}`;
    const newTopic: DictationTopic = {
      id: topicId,
      title: dTitle.trim(),
      level: dLevel,
      accent: dEditingTopic?.accent || 'Center Audio / English',
      description: dEditingTopic?.description || 'Bài luyện nghe chép chính tả đục lỗ do trung tâm đăng tải.',
      sentences: dSentences.map((s, idx) => ({
        id: `${topicId}-s${idx}`,
        ...s
      }))
    };
    if (!(await saveItemSafely('dictation', newTopic))) return;
    const wasEditing = Boolean(dEditingTopic);
    resetDictationForm();
    notify(wasEditing ? 'Đã cập nhật bài Nghe chính tả thành công!' : 'Đã đăng bài Nghe chính tả mới thành công!');
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidTitle.trim()) {
      notify('Vui lòng nhập tiêu đề video.');
      return;
    }
    const newVid: VideoLesson = {
      id: vidEditingLesson?.id || `vid-custom-${Date.now()}`,
      title: vidTitle.trim(),
      category: vidCategory,
      duration: vidDuration || '12:00',
      instructor: vidInstructor || 'Cô Hòa IELTS',
      description: vidDesc.trim() || 'Video hướng dẫn chiến thuật làm bài IELTS.',
      thumbnailGradient: vidEditingLesson?.thumbnailGradient || 'from-brand-800 via-brand-600 to-accent-500',
      keyTakeaways: vidTakeaways
        ? vidTakeaways.split(/\n+/).filter(Boolean)
        : ['Xem kỹ ví dụ minh họa và áp dụng ngay vào phòng thi CBT.'],
      embedUrl: vidUrl.trim() || undefined
    };
    if (!(await saveItemSafely('video', newVid))) return;
    const wasEditing = Boolean(vidEditingLesson);
    resetVideoForm();
    notify(
      wasEditing
        ? 'Đã cập nhật Video hướng dẫn thành công!'
        : 'Đã đăng Video hướng dẫn mới (hiện ngay ở Trang chủ & Video)!'
    );
  };

  const handleExport = () => {
    const blob = new Blob([exportContentJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ielts-co-hoa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importContentJson(String(reader.result));
      notify(res.ok ? 'Đã nhập dữ liệu sao lưu thành công!' : res.error || 'Lỗi nhập file.');
    };
    reader.readAsText(file);
  };

  const tabs: { id: ContentKind; label: string; icon: React.FC<{ className?: string }>; count: number }[] = [
    { id: 'reading', label: 'Reading', icon: BookOpen, count: readingExams.length },
    { id: 'listening', label: 'Listening', icon: Headphones, count: listeningExams.length },
    { id: 'writing', label: 'Writing', icon: PenTool, count: writingExams.length },
    { id: 'speaking', label: 'Speaking', icon: Mic, count: speakingExams.length },
    { id: 'fulltest', label: 'Full Test', icon: ClipboardCheck, count: fullTests.length },
    { id: 'vocabulary', label: 'Từ vựng', icon: Layers, count: vocabTopics.length },
    { id: 'dictation', label: 'Nghe chính tả', icon: Mic2, count: dictationTopics.length },
    { id: 'video', label: 'Video', icon: PlaySquare, count: videoLessons.length }
  ];

  const previewTokens = dSentenceText.trim() ? dSentenceText.trim().split(/\s+/) : [];

  const renderEditingBanner = (title: string | undefined, onCancel: () => void) =>
    title ? (
      <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-900">
        <span className="truncate font-bold">
          Đang chỉnh sửa: <span className="text-brand-800">{title}</span>
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-[11px] font-bold shrink-0"
        >
          <X className="w-3.5 h-3.5" /> Hủy sửa
        </button>
      </div>
    ) : null;

  const renderItemActions = (onEdit: () => void, onDelete: () => void) => (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-50"
        title="Chỉnh sửa"
      >
        <Pencil className="w-3.5 h-3.5" /> Sửa
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
        title="Xóa"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-100 text-brand-800 text-xs font-extrabold mb-1.5">
            <ShieldCheck className="w-4 h-4 text-accent-500" />
            Admin CMS — Quản trị nội dung trung tâm
          </div>
          <h1 className="text-2xl font-extrabold text-brand-950">
            Đăng tải Đề thi, Từ vựng, Audio & Video
          </h1>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
            {isCloudMode ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                <Cloud className="w-4 h-4" /> Đang đồng bộ trực tiếp với Supabase Cloud
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-accent-600 font-bold">
                <HardDrive className="w-4 h-4" /> Chế độ Local Mode (Thêm xong thấy ngay · Dán key .env để đồng bộ Cloud)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-200 text-xs font-bold text-brand-800 hover:bg-brand-50"
          >
            <Download className="w-4 h-4" /> Xuất JSON
          </button>
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-200 text-xs font-bold text-brand-800 hover:bg-brand-50">
            <FileUp className="w-4 h-4" /> Nhập JSON
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => handleImport(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="rounded-xl bg-emerald-600 text-white px-4 py-3 text-xs font-bold flex items-center gap-2 shadow-lg">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* 6 Content Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                active
                  ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white border-brand-600 shadow-glow-purple'
                  : 'bg-white text-slate-600 border-brand-100 hover:border-brand-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                  active ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-700'
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
        <button
          onClick={() => setActiveTab('subscriptions')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
            activeTab === 'subscriptions'
              ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white border-brand-600 shadow-glow-purple'
              : 'bg-white text-slate-600 border-brand-100 hover:border-brand-300'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Gói học & Thanh toán
        </button>
      </div>

      {activeTab === 'subscriptions' && <SubscriptionAdminPanel />}

      {/* TAB 1: READING */}
      {activeTab === 'reading' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveReading}
            className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {rEditingExam ? 'Chỉnh sửa đề Reading' : 'Thêm đề Reading mới'}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('mau-de-reading.txt', READING_TEMPLATE)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Tải mẫu (.txt)
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-[11px] font-bold">
                  <FileUp className="w-3.5 h-3.5" /> Nhập từ file
                  <input
                    type="file"
                    accept=".txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const parsed = parseReadingImportText(String(reader.result));
                        if (parsed.title) {
                          if (rPartsDraft.length > 1) setRPartTitle(parsed.title);
                          else setRTitle(parsed.title);
                        }
                        if (parsed.source && rPartsDraft.length <= 1) setRSource(parsed.source);
                        if (parsed.passageLabel && rPartsDraft.length <= 1) setRPassage(parsed.passageLabel);
                        if (parsed.paragraphsText) setRParagraphs(parsed.paragraphsText);
                        if (parsed.groups.length > 0) setRGroups(parsed.groups);
                        notify(`Đã nhập xong ${parsed.groups.length} nhóm câu hỏi Reading từ file!`);
                      };
                      reader.readAsText(f, 'UTF-8');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            {renderEditingBanner(rEditingExam?.title, resetReadingForm)}
            {rEditingExam && rEditingExam.format === 'single' && (() => {
              const linkedFulls = findFullReadingsContaining(rEditingExam);
              if (linkedFulls.length === 0) return null;
              return (
                <label className="flex items-start gap-2.5 rounded-xl bg-brand-50/80 border border-brand-200 px-3.5 py-2.5 text-xs text-brand-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rSyncToFull}
                    onChange={(e) => setRSyncToFull(e.target.checked)}
                    className="mt-0.5 accent-brand-600 rounded"
                  />
                  <span>
                    <strong>Tự động đồng bộ vào {linkedFulls.length} đề Full đang chứa bài này:</strong>{' '}
                    {linkedFulls.map((f) => f.title).join(', ')}
                  </span>
                </label>
              );
            })()}
            {rEditingExam && rPartsDraft.length > 1 && (
              <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-brand-900">
                    Đang sửa đề Full Reading ({rPartsDraft.length} Passages) — Chọn Passage muốn chỉnh sửa:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {rPartsDraft.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => switchReadingEditPart(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          idx === rEditPartIdx
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'bg-white border border-brand-200 text-brand-800 hover:bg-brand-100'
                        }`}
                      >
                        Passage {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Tiêu đề riêng của Passage {rEditPartIdx + 1}
                  </label>
                  <input
                    value={rPartTitle}
                    onChange={(e) => setRPartTitle(e.target.value)}
                    placeholder={`Tiêu đề Passage ${rEditPartIdx + 1}`}
                    className="w-full rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Tên bài đọc</label>
                <input
                  value={rTitle}
                  onChange={(e) => setRTitle(e.target.value)}
                  placeholder="VD: The Future of Solar Aviation"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Passage</label>
                <select
                  value={rPassage}
                  onChange={(e) => setRPassage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  <option>Passage 1</option>
                  <option>Passage 2</option>
                  <option>Passage 3</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nguồn đề</label>
              <input value={rSource} onChange={(e) => setRSource(e.target.value)} placeholder="VD: Cambridge 19 Test 1, IELTS 17, Đề trung tâm Cô Hòa" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <p className="mt-1 text-[11px] text-slate-500">Đề được gom theo nguồn này. Dùng cùng cách viết cho mọi bài thuộc cùng một bộ đề. Có thể nhập nguồn mới.</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Nội dung bài đọc (mỗi đoạn xuống 1 dòng)
              </label>
              <textarea
                rows={4}
                value={rParagraphs}
                onChange={(e) => setRParagraphs(e.target.value)}
                placeholder="Dán các đoạn văn bài đọc tại đây..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed"
                required
              />
            </div>

            {/* Multi-Type Question Group Builder */}
            <QuestionGroupBuilder mode="reading" groups={rGroups} onChange={setRGroups} />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple"
            >
              {rEditingExam ? 'Lưu thay đổi đề Reading' : 'Đăng đề Reading lên hệ thống'}
            </button>
          </form>

          {/* Existing Reading List + Full Test Builder */}
          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullReading} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Reading (60 phút)</h3>
                <button
                  type="button"
                  onClick={handleRandomFullReading}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-brand-100 border border-brand-300 text-brand-700 text-[11px] font-bold shrink-0"
                  title="Chọn ngẫu nhiên 3 Passage chưa trùng với Full Test khác"
                >
                  <Shuffle className="w-3 h-3" /> Chọn ngẫu nhiên
                </button>
              </div>
              <p className="text-[11px] text-slate-600">Chọn 2–3 bài lẻ có sẵn để ghép thành Full Test chuẩn CBT (tự đánh lại số câu liên tục).</p>
              <input value={rFullTitle} onChange={(e) => setRFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Test 02] Cam 19)" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
              <input value={rFullSource} onChange={(e) => setRFullSource(e.target.value)} placeholder="Nguồn đề (VD: Cambridge 19)" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs" />
              {[
                { label: 'Passage 1', val: rFullP1, set: setRFullP1 },
                { label: 'Passage 2', val: rFullP2, set: setRFullP2 },
                { label: 'Passage 3', val: rFullP3, set: setRFullP3 }
              ].map((slot) => (
                <select key={slot.label} value={slot.val} onChange={(e) => slot.set(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium">
                  <option value="">-- Chọn {slot.label} --</option>
                  {readingExams.filter((x) => x.format === 'single').map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.title}</option>
                  ))}
                </select>
              ))}
              <button type="submit" className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">
                + Tạo Full đề Reading
              </button>
            </form>

            <div className="rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-brand-950">Danh sách đề Reading ({readingExams.length})</h3>
                <button
                  type="button"
                  onClick={() => setContentBulkKind('reading')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
                >
                  <FileUp className="w-3.5 h-3.5" /> Bulk Upload
                </button>
              </div>
              <div className="space-y-2 max-h-[380px] overflow-y-auto">
                {readingExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2 hover:bg-brand-50/40">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.passageLabel} · {e.source?.trim() || 'Not specified'}</div>
                    </div>
                    {renderItemActions(
                      () => startEditReading(e),
                      () => {
                        if (rEditingExam?.id === e.id) resetReadingForm();
                        void handleDeleteContentItem('reading', e.id);
                      }
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LISTENING */}
      {activeTab === 'listening' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveListening}
            className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {lEditingExam ? 'Chỉnh sửa đề Listening' : 'Thêm đề Listening mới (Hỗ trợ file MP3)'}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('mau-de-listening.txt', LISTENING_TEMPLATE)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Tải mẫu (.txt)
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-[11px] font-bold">
                  <FileUp className="w-3.5 h-3.5" /> Nhập từ file
                  <input
                    type="file"
                    accept=".txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const parsed = parseListeningImportText(String(reader.result));
                        if (parsed.title) {
                          if (lPartsDraft.length > 1) setLPartTitle(parsed.title);
                          else setLTitle(parsed.title);
                        }
                        if (parsed.source && lPartsDraft.length <= 1) setLSource(parsed.source);
                        if (parsed.partLabel && lPartsDraft.length <= 1) setLPartLabel(parsed.partLabel);
                        if (parsed.transcriptText) setLTranscriptText(parsed.transcriptText);
                        if (parsed.groups.length > 0) setLGroups(parsed.groups);
                        notify(`Đã nhập xong ${parsed.groups.length} nhóm câu hỏi Listening từ file!`);
                      };
                      reader.readAsText(f, 'UTF-8');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            {renderEditingBanner(lEditingExam?.title, resetListeningForm)}
            {lEditingExam && lEditingExam.format === 'single' && (() => {
              const linkedFulls = findFullListeningsContaining(lEditingExam);
              if (linkedFulls.length === 0) return null;
              return (
                <label className="flex items-start gap-2.5 rounded-xl bg-brand-50/80 border border-brand-200 px-3.5 py-2.5 text-xs text-brand-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lSyncToFull}
                    onChange={(e) => setLSyncToFull(e.target.checked)}
                    className="mt-0.5 accent-brand-600 rounded"
                  />
                  <span>
                    <strong>Tự động đồng bộ vào {linkedFulls.length} đề Full đang chứa bài này:</strong>{' '}
                    {linkedFulls.map((f) => f.title).join(', ')}
                  </span>
                </label>
              );
            })()}
            {lEditingExam && lPartsDraft.length > 1 && (
              <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-brand-900">
                    Đang sửa đề Full Listening ({lPartsDraft.length} Parts) — Chọn Part muốn chỉnh sửa:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {lPartsDraft.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => switchListeningEditPart(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          idx === lEditPartIdx
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'bg-white border border-brand-200 text-brand-800 hover:bg-brand-100'
                        }`}
                      >
                        Part {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Tiêu đề riêng của Part {lEditPartIdx + 1}
                  </label>
                  <input
                    value={lPartTitle}
                    onChange={(e) => setLPartTitle(e.target.value)}
                    placeholder={`Tiêu đề Part ${lEditPartIdx + 1}`}
                    className="w-full rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Tiêu đề bài nghe</label>
                <input
                  value={lTitle}
                  onChange={(e) => setLTitle(e.target.value)}
                  placeholder="VD: Part 1: Hotel Booking Enquiry"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Part</label>
                <select
                  value={lPartLabel}
                  onChange={(e) => setLPartLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
                >
                  <option>Part 1</option>
                  <option>Part 2</option>
                  <option>Part 3</option>
                  <option>Part 4</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nguồn đề</label>
              <input value={lSource} onChange={(e) => setLSource(e.target.value)} placeholder="VD: Cambridge 19 Test 1, IELTS 17, Đề trung tâm Cô Hòa" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <p className="mt-1 text-[11px] text-slate-500">Nhập tên bộ sách/kỳ thi hoặc nguồn tự biên soạn. Các bài có cùng tên nguồn sẽ nằm chung bộ lọc.</p>
            </div>

            {/* MP3 Upload */}
            <div className="rounded-xl bg-accent-50/70 border border-accent-200 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-accent-900">File Audio MP3 (hoặc dán link MP3)</label>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-500 text-white text-xs font-bold">
                  <Upload className="w-3.5 h-3.5" /> {uploading ? 'Đang tải...' : 'Upload MP3'}
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'audio', setLAudioUrl)}
                  />
                </label>
              </div>
              <input
                value={lAudioUrl}
                onChange={(e) => setLAudioUrl(e.target.value)}
                placeholder="URL file MP3 (để trống nếu muốn dùng giọng đọc tự động từ Transcript)"
                className="w-full rounded-lg border border-accent-200 bg-white px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Transcript (mỗi lời thoại 1 dòng, dạng: Speaker: nội dung)
              </label>
              <textarea
                rows={3}
                value={lTranscriptText}
                onChange={(e) => setLTranscriptText(e.target.value)}
                placeholder="Receptionist: Good morning, how can I help you?"
                className="w-full rounded-xl border border-slate-200 p-3 text-xs"
              />
            </div>

            {/* Multi-Type Listening Question Group Builder */}
            <QuestionGroupBuilder mode="listening" groups={lGroups} onChange={setLGroups} />

            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              {lEditingExam ? 'Lưu thay đổi đề Listening' : 'Đăng đề Listening lên hệ thống'}
            </button>
          </form>

          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullListening} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Listening (32 phút)</h3>
                <button
                  type="button"
                  onClick={handleRandomFullListening}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-brand-100 border border-brand-300 text-brand-700 text-[11px] font-bold shrink-0"
                  title="Chọn ngẫu nhiên 4 Part chưa trùng với Full Test khác"
                >
                  <Shuffle className="w-3 h-3" /> Chọn ngẫu nhiên
                </button>
              </div>
              <p className="text-[11px] text-slate-600">Chọn 2–4 bài lẻ Listening có sẵn để ghép thành Full Test chuẩn CBT.</p>
              <input value={lFullTitle} onChange={(e) => setLFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Listening 02])" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
              <input value={lFullSource} onChange={(e) => setLFullSource(e.target.value)} placeholder="Nguồn đề (VD: Cambridge 19)" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs" />
              {[0, 1, 2, 3].map((idx) => (
                <select
                  key={idx}
                  value={lFullParts[idx]}
                  onChange={(e) =>
                    setLFullParts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="">-- Chọn Part {idx + 1} --</option>
                  {listeningExams.filter((x) => x.format === 'single').map((ex) => (
                    <option key={ex.id} value={ex.id}>{ex.title}</option>
                  ))}
                </select>
              ))}
              <button type="submit" className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">
                + Tạo Full đề Listening
              </button>
            </form>

            <div className="rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-brand-950">Danh sách đề Listening ({listeningExams.length})</h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBulkUploadModalOpen(true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
                  >
                    <FileUp className="w-3.5 h-3.5" /> Bulk Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setRelabelModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold"
                  >
                    Sửa nhãn hàng loạt
                  </button>
                  <button
                    type="button"
                    onClick={() => setDupCleanupModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-bold"
                  >
                    Xóa đề trùng
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {listeningExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.partLabel} · {e.source?.trim() || 'Not specified'} · {e.parts[0]?.audioUrl ? 'Có file MP3' : 'Giọng đọc tự động'}</div>
                    </div>
                    {renderItemActions(
                      () => startEditListening(e),
                      () => {
                        if (lEditingExam?.id === e.id) resetListeningForm();
                        void handleDeleteContentItem('listening', e.id);
                      }
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WRITING */}
      {activeTab === 'writing' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveWriting} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <h2 className="font-extrabold text-base text-brand-950">
              {wEditingExam ? 'Chỉnh sửa đề Writing' : 'Thêm đề Writing (Tự động đồng bộ mục Paraphrase)'}
            </h2>
            {renderEditingBanner(wEditingExam?.title, resetWritingForm)}
            {wEditingExam && wEditingExam.format === 'single' && (() => {
              const linkedFulls = findFullWritingsContaining(wEditingExam);
              if (linkedFulls.length === 0) return null;
              return (
                <label className="flex items-start gap-2.5 rounded-xl bg-brand-50/80 border border-brand-200 px-3.5 py-2.5 text-xs text-brand-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wSyncToFull}
                    onChange={(e) => setWSyncToFull(e.target.checked)}
                    className="mt-0.5 accent-brand-600 rounded"
                  />
                  <span>
                    <strong>Tự động đồng bộ vào {linkedFulls.length} đề Full đang chứa bài này:</strong>{' '}
                    {linkedFulls.map((f) => f.title).join(', ')}
                  </span>
                </label>
              );
            })()}
            {wEditingExam && wTasksDraft.length > 1 && (
              <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-brand-900">
                    Đang sửa đề Full Writing ({wTasksDraft.length} Tasks) — Chọn Task muốn chỉnh sửa:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {wTasksDraft.map((t, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => switchWritingEditTask(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          idx === wEditTaskIdx
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'bg-white border border-brand-200 text-brand-800 hover:bg-brand-100'
                        }`}
                      >
                        Task {t.taskNumber}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Tiêu đề riêng của Task {wTaskNum}
                  </label>
                  <input
                    value={wPromptTitle}
                    onChange={(e) => setWPromptTitle(e.target.value)}
                    placeholder={`Tiêu đề Task ${wTaskNum}`}
                    className="w-full rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={wTitle}
                onChange={(e) => setWTitle(e.target.value)}
                placeholder="Tiêu đề ngắn gọn"
                className="sm:col-span-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                required
              />
              <select
                value={wTaskNum}
                onChange={(e) => setWTaskNum(Number(e.target.value) as 1 | 2)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                <option value={1}>Task 1 (150+ từ)</option>
                <option value={2}>Task 2 (250+ từ)</option>
              </select>
              <select
                value={wCategory}
                onChange={(e) => setWCategory(e.target.value as WritingCategory)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                {(['Line Graph', 'Bar Chart', 'Pie Chart', 'Table', 'Mixed', 'Process', 'Map', 'Opinion', 'Discussion', 'Problem & Solution'] as WritingCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Nguồn đề</label>
              <input value={wSource} onChange={(e) => setWSource(e.target.value)} placeholder="VD: Cambridge 19 Test 1, IELTS 17, Đề trung tâm Cô Hòa" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <p className="mt-1 text-[11px] text-slate-500">Trường này dùng để gom đề Writing theo nguồn. Hãy nhập cùng một tên nguồn cho các đề cùng bộ.</p>
            </div>

            <textarea
              rows={3}
              value={wPromptBody}
              onChange={(e) => setWPromptBody(e.target.value)}
              placeholder="Nội dung đầy đủ của đề bài Writing..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
              required
            />

            {wTaskNum === 1 && (
              <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-brand-900">
                  Ảnh biểu đồ Task 1 {wChartImageUrl ? '(Đã tải lên ✓)' : '(Tùy chọn)'}
                </div>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold">
                  <Upload className="w-3.5 h-3.5" /> Tải ảnh biểu đồ
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUpload(e.target.files?.[0], 'images', setWChartImageUrl)}
                  />
                </label>
              </div>
            )}

            <textarea
              rows={2}
              value={wOutlineText}
              onChange={(e) => setWOutlineText(e.target.value)}
              placeholder="Gợi ý dàn ý (mỗi ý 1 dòng)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
            <textarea
              rows={3}
              value={wSample}
              onChange={(e) => setWSample(e.target.value)}
              placeholder="Bài mẫu tham khảo Band 7.5 – 8.0..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={wPara7}
                onChange={(e) => setWPara7(e.target.value)}
                placeholder="Câu Paraphrase mẫu Band 7.0"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                value={wPara8}
                onChange={(e) => setWPara8(e.target.value)}
                placeholder="Câu Paraphrase mẫu Band 8.0+"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              {wEditingExam ? 'Lưu thay đổi đề Writing' : 'Đăng đề Writing lên hệ thống'}
            </button>
          </form>

          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullWriting} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Writing (60 phút)</h3>
                <button
                  type="button"
                  onClick={handleRandomFullWriting}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-brand-100 border border-brand-300 text-brand-700 text-[11px] font-bold shrink-0"
                  title="Chọn ngẫu nhiên Task 1 + Task 2 chưa trùng với Full Test khác"
                >
                  <Shuffle className="w-3 h-3" /> Chọn ngẫu nhiên
                </button>
              </div>
              <p className="text-[11px] text-slate-600">Chọn 1 đề Task 1 + 1 đề Task 2 có sẵn để ghép thành Full Writing Test.</p>
              <input value={wFullTitle} onChange={(e) => setWFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Writing 02])" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
              <input value={wFullSource} onChange={(e) => setWFullSource(e.target.value)} placeholder="Nguồn đề (VD: Cambridge 19)" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs" />
              <select value={wFullT1} onChange={(e) => setWFullT1(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" required>
                <option value="">-- Chọn đề Task 1 --</option>
                {writingExams.filter((x) => x.format === 'single' && x.taskType === 'Task 1').map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title}</option>
                ))}
              </select>
              <select value={wFullT2} onChange={(e) => setWFullT2(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" required>
                <option value="">-- Chọn đề Task 2 --</option>
                {writingExams.filter((x) => x.format === 'single' && x.taskType === 'Task 2').map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.title}</option>
                ))}
              </select>
              <button type="submit" className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold">
                + Tạo Full đề Writing
              </button>
            </form>

            <div className="rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-brand-950">Kho đề Writing ({writingExams.length})</h3>
                <button
                  type="button"
                  onClick={() => setContentBulkKind('writing')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
                >
                  <FileUp className="w-3.5 h-3.5" /> Bulk Upload
                </button>
              </div>
              <div className="space-y-2">
                {writingExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.taskLabel} · {e.category}</div>
                    </div>
                    {renderItemActions(
                      () => startEditWriting(e),
                      () => {
                        if (wEditingExam?.id === e.id) resetWritingForm();
                        void handleDeleteContentItem('writing', e.id);
                      }
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3B: SPEAKING */}
      {activeTab === 'speaking' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSpeaking}
            className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {sEditingExam ? 'Chỉnh sửa đề Speaking' : 'Thêm đề Speaking mới (Part 1 / Part 2 / Part 3 / Full)'}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('mau-de-speaking.txt', SPEAKING_TEMPLATE)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Tải mẫu (.txt)
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-[11px] font-bold">
                  <FileUp className="w-3.5 h-3.5" /> Nhập từ file
                  <input
                    type="file"
                    accept=".txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const parsed = parseSpeakingImportText(String(reader.result));
                        if (parsed.title) setSTitle(parsed.title);
                        setSPartLabel(parsed.partLabel);
                        setSTag(parsed.tag);
                        setSSource(parsed.source);
                        setSMinutes(parsed.defaultMinutes);
                        if (parsed.questions.length > 0) setSQuestions(parsed.questions);
                        notify(`Đã nhập xong ${parsed.questions.length} câu hỏi Speaking từ file!`);
                      };
                      reader.readAsText(f, 'UTF-8');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            {renderEditingBanner(sEditingExam?.title, resetSpeakingForm)}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={sTitle}
                onChange={(e) => setSTitle(e.target.value)}
                placeholder="Tên chủ đề (VD: Hobbies & Free Time)"
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                required
              />
              <select
                value={sPartLabel}
                onChange={(e) => {
                  const val = e.target.value as SpeakingPartLabel;
                  setSPartLabel(val);
                  if (val === 'Part 1') {
                    setSqPart(1);
                    setSMinutes(5);
                  } else if (val === 'Part 2') {
                    setSqPart(2);
                    setSMinutes(4);
                  } else if (val === 'Part 3') {
                    setSqPart(3);
                    setSMinutes(6);
                  } else {
                    setSMinutes(14);
                  }
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
              >
                <option value="Part 1">Part 1</option>
                <option value="Part 2">Part 2 (Cue Card)</option>
                <option value="Part 3">Part 3</option>
                <option value="Full 3 Parts">Full 3 Parts</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={sTag}
                onChange={(e) => setSTag(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="Đề thường gặp">Đề thường gặp</option>
                <option value="Đề mới quý này">Đề mới quý này</option>
                <option value="Thảo luận chuyên sâu">Thảo luận chuyên sâu</option>
                <option value="Full Test CBT">Full Test CBT</option>
              </select>
              <input
                value={sSource}
                onChange={(e) => setSSource(e.target.value)}
                placeholder="Nguồn đề (VD: Forecast Quý 4 / Cô Hòa)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={2}
                max={30}
                value={sMinutes}
                onChange={(e) => setSMinutes(Number(e.target.value) || 5)}
                placeholder="Thời lượng (phút)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              />
            </div>

            {/* Question Builder */}
            <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-brand-900">
                  Thêm câu hỏi vào đề ({sQuestions.length} câu đã thêm)
                </div>
                <select
                  value={sqPart}
                  onChange={(e) => setSqPart(Number(e.target.value) as 1 | 2 | 3)}
                  className="rounded-lg border border-brand-200 bg-white px-2.5 py-1 text-xs font-bold text-brand-800"
                >
                  <option value={1}>Part 1 (45s)</option>
                  <option value={2}>Part 2 — Cue Card (60s prep + 2m)</option>
                  <option value={3}>Part 3 (60s)</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={sqText}
                onChange={(e) => setSqText(e.target.value)}
                placeholder={
                  sqPart === 2
                    ? 'Đề Cue Card (VD: Describe a book that had a strong influence on you.)'
                    : 'Nhập câu hỏi tiếng Anh của giám khảo...'
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />

              {sqPart === 2 && (
                <textarea
                  rows={4}
                  value={sqCueBullets}
                  onChange={(e) => setSqCueBullets(e.target.value)}
                  placeholder={'Các ý gợi ý trên Cue Card (You should say — mỗi ý 1 dòng):\nWhat the book was\nWhen you read it\nWhat it was about\nAnd explain why it influenced you'}
                  className="w-full rounded-lg border border-accent-200 bg-white px-3 py-2 text-xs"
                />
              )}

              <textarea
                rows={2}
                value={sqSample}
                onChange={(e) => setSqSample(e.target.value)}
                placeholder="Bài nói mẫu tham khảo Band 8.0+ (tùy chọn)..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />

              <button
                type="button"
                onClick={() => {
                  if (!sqText.trim()) {
                    notify('Vui lòng nhập nội dung câu hỏi trước khi thêm.');
                    return;
                  }
                  const bullets =
                    sqPart === 2
                      ? sqCueBullets
                          .split(/\n+/)
                          .map((b) => b.trim())
                          .filter(Boolean)
                      : undefined;
                  setSQuestions((prev) => [
                    ...prev,
                    {
                      partNumber: sqPart,
                      question: sqText.trim(),
                      cueBullets: bullets && bullets.length > 0 ? bullets : undefined,
                      prepSeconds: sqPart === 2 ? 60 : undefined,
                      speakSeconds: sqPart === 2 ? 120 : sqPart === 3 ? 60 : 45,
                      sampleAnswer: sqSample.trim() || 'Bài nói mẫu tham khảo đang được giáo viên cập nhật.'
                    }
                  ]);
                  setSqText('');
                  setSqCueBullets('');
                  setSqSample('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi này
              </button>

              {sQuestions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-brand-100">
                  {sQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] bg-white px-3 py-2 rounded-lg border border-brand-100 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-extrabold text-brand-700 mr-1.5">
                          Q{idx + 1} (Part {q.partNumber}):
                        </span>
                        <span className="text-slate-700">{q.question}</span>
                        {q.cueBullets && q.cueBullets.length > 0 && (
                          <div className="text-[10px] text-accent-700 mt-0.5">
                            Cue Card: {q.cueBullets.length} gợi ý
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setSQuestions((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 font-bold shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple"
            >
              {sEditingExam ? 'Lưu thay đổi đề Speaking' : 'Đăng đề Speaking lên hệ thống'}
            </button>
          </form>

          <div className="xl:col-span-5 space-y-5">
            <form
              onSubmit={handleCreateFullSpeaking}
              className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Speaking (14 phút)</h3>
                <button
                  type="button"
                  onClick={handleRandomFullSpeaking}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-brand-100 border border-brand-300 text-brand-700 text-[11px] font-bold shrink-0"
                  title="Chọn ngẫu nhiên Part 1 + Part 2 + Part 3 chưa trùng với Full Test khác"
                >
                  <Shuffle className="w-3 h-3" /> Chọn ngẫu nhiên
                </button>
              </div>
              <p className="text-[11px] text-slate-600">
                Chọn 3 chủ đề Part 1 (8–9 câu) + Part 2 (Cue Card) + Part 3 có sẵn để ghép thành 1 đề Full 3 Parts hoàn chỉnh.
              </p>
              <input
                value={sFullTitle}
                onChange={(e) => setSFullTitle(e.target.value)}
                placeholder="Tên Full Test (VD: [Full Speaking 02] Education)"
                className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold"
                required
              />
              {[
                {
                  label: 'Part 1 — Chủ đề 1',
                  val: sFullP1A,
                  onPick: (id: string) => setSFullP1A(id),
                  filterPart: 'Part 1'
                },
                {
                  label: 'Part 1 — Chủ đề 2',
                  val: sFullP1B,
                  onPick: (id: string) => setSFullP1B(id),
                  filterPart: 'Part 1'
                },
                {
                  label: 'Part 1 — Chủ đề 3',
                  val: sFullP1C,
                  onPick: (id: string) => setSFullP1C(id),
                  filterPart: 'Part 1'
                },
                {
                  label: 'Part 2 (Cue Card)',
                  val: sFullP2,
                  onPick: (id: string) => {
                    setSFullP2(id);
                    const matched = findMatchingSpeakingCounterpart(id, 'Part 3', speakingExams);
                    if (matched) setSFullP3(matched.id);
                  },
                  filterPart: 'Part 2'
                },
                {
                  label: 'Part 3 (tự ghép cùng chủ đề P2)',
                  val: sFullP3,
                  onPick: (id: string) => {
                    setSFullP3(id);
                    const matched = findMatchingSpeakingCounterpart(id, 'Part 2', speakingExams);
                    if (matched) setSFullP2(matched.id);
                  },
                  filterPart: 'Part 3'
                }
              ].map((slot) => (
                <select
                  key={slot.label}
                  value={slot.val}
                  onChange={(e) => slot.onPick(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <option value="">-- Chọn {slot.label} --</option>
                  {speakingExams
                    .filter((x) => x.format === 'single' && x.partLabel === slot.filterPart)
                    .map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({ex.questions.length} câu)
                      </option>
                    ))}
                </select>
              ))}
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold"
              >
                + Tạo Full đề Speaking
              </button>
            </form>

            <div className="rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-brand-950">Kho đề Speaking ({speakingExams.length})</h3>
                <button
                  type="button"
                  onClick={() => setContentBulkKind('speaking')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
                >
                  <FileUp className="w-3.5 h-3.5" /> Bulk Upload
                </button>
              </div>
              <div className="space-y-2 max-h-[380px] overflow-y-auto">
                {speakingExams.map((e) => (
                  <div
                    key={e.id}
                    className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {e.partLabel} · {e.questions.length} câu hỏi · {e.defaultMinutes} phút
                      </div>
                    </div>
                    {renderItemActions(
                      () => startEditSpeaking(e),
                      () => {
                        if (sEditingExam?.id === e.id) resetSpeakingForm();
                        void handleDeleteContentItem('speaking', e.id);
                      }
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: FULL TEST (LRWS BUNDLE) */}
      {activeTab === 'fulltest' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveFullTest} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {ftEditing ? 'Chỉnh sửa đề Full Test (4 Kĩ năng)' : 'Ghép đề Full Test mới (L · R · W · S)'}
              </h2>
              <button
                type="button"
                onClick={handleRandomFullTest4Skills}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-700 text-xs font-bold"
                title="Chọn ngẫu nhiên các đề chưa nằm trong Full Test khác"
              >
                <Shuffle className="w-3.5 h-3.5" /> Chọn ngẫu nhiên 4 kĩ năng
              </button>
            </div>
            {renderEditingBanner(ftEditing?.title, resetFullTestForm)}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={ftTitle}
                onChange={(e) => setFtTitle(e.target.value)}
                placeholder="Tên đề Full Test (VD: Full Test 04: Environment & Tech)"
                className="sm:col-span-2 rounded-xl border border-brand-200 bg-brand-50/40 px-3.5 py-2.5 text-sm font-medium text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <input
                value={ftSource}
                onChange={(e) => setFtSource(e.target.value)}
                placeholder="Nguồn đề (VD: Đề trung tâm Cô Hòa)"
                className="sm:col-span-2 rounded-xl border border-brand-200 bg-brand-50/40 px-3.5 py-2.5 text-sm text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">1. Đề Listening (đủ 4 Parts)</label>
                <select
                  value={ftListeningId || fullListeningExams[0]?.id || ''}
                  onChange={(e) => setFtListeningId(e.target.value)}
                  className="w-full rounded-xl border border-brand-200 bg-brand-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                >
                  {fullListeningExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.parts.length} parts · {ex.defaultMinutes}p)
                    </option>
                  ))}
                  {fullListeningExams.length === 0 && (
                    <option value="">Chưa có đề Listening đủ 4 Parts</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">2. Đề Reading (đủ 3 Passages)</label>
                <select
                  value={ftReadingId || fullReadingExams[0]?.id || ''}
                  onChange={(e) => setFtReadingId(e.target.value)}
                  className="w-full rounded-xl border border-brand-200 bg-brand-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                >
                  {fullReadingExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.parts.length} passages · {ex.defaultMinutes}p)
                    </option>
                  ))}
                  {fullReadingExams.length === 0 && (
                    <option value="">Chưa có đề Reading đủ 3 Passages</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">3. Đề Writing (đủ 2 Tasks)</label>
                <select
                  value={ftWritingId || fullWritingExams[0]?.id || ''}
                  onChange={(e) => setFtWritingId(e.target.value)}
                  className="w-full rounded-xl border border-brand-200 bg-brand-50/40 px-3 py-2 text-xs font-semibold text-brand-950"
                >
                  {fullWritingExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.tasks.length} tasks · {ex.defaultMinutes}p)
                    </option>
                  ))}
                  {fullWritingExams.length === 0 && (
                    <option value="">Chưa có đề Writing đủ 2 Tasks</option>
                  )}
                </select>
              </div>
              <div className="sm:col-span-2 rounded-xl border border-brand-200 bg-brand-50/30 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    4. Đề Speaking (Chuẩn Full: 3 chủ đề Part 1 + Part 2 + Part 3)
                  </label>
                  <div className="inline-flex bg-white p-0.5 rounded-lg border border-brand-200">
                    <button
                      type="button"
                      onClick={() => setFtSpeakingComposeMode('compose')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        ftSpeakingComposeMode === 'compose'
                          ? 'bg-brand-600 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Ghép 3 Part 1 + P2 + P3
                    </button>
                    <button
                      type="button"
                      onClick={() => setFtSpeakingComposeMode('full')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${
                        ftSpeakingComposeMode === 'full'
                          ? 'bg-brand-600 text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      Chọn đề Full có sẵn
                    </button>
                  </div>
                </div>

                {ftSpeakingComposeMode === 'compose' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">Part 1 — Chủ đề 1</span>
                      <select
                        value={ftSpP1A || spPart1List[0]?.id || ''}
                        onChange={(e) => setFtSpP1A(e.target.value)}
                        className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        {spPart1List.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title} ({ex.questions.length} câu)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">Part 1 — Chủ đề 2</span>
                      <select
                        value={ftSpP1B || spPart1List[1]?.id || spPart1List[0]?.id || ''}
                        onChange={(e) => setFtSpP1B(e.target.value)}
                        className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        {spPart1List.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title} ({ex.questions.length} câu)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">Part 1 — Chủ đề 3</span>
                      <select
                        value={ftSpP1C || spPart1List[2]?.id || spPart1List[0]?.id || ''}
                        onChange={(e) => setFtSpP1C(e.target.value)}
                        className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        {spPart1List.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title} ({ex.questions.length} câu)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1">
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">Part 2 — Cue Card</span>
                      <select
                        value={ftSpP2 || spPart2List[0]?.id || ''}
                        onChange={(e) => {
                          const id = e.target.value;
                          setFtSpP2(id);
                          const matched = findMatchingSpeakingCounterpart(id, 'Part 3', spPart3List);
                          if (matched) setFtSpP3(matched.id);
                        }}
                        className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        {spPart2List.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">Part 3 — Thảo luận chuyên sâu (tự ghép cùng chủ đề P2)</span>
                      <select
                        value={ftSpP3 || spPart3List[0]?.id || ''}
                        onChange={(e) => {
                          const id = e.target.value;
                          setFtSpP3(id);
                          const matched = findMatchingSpeakingCounterpart(id, 'Part 2', spPart2List);
                          if (matched) setFtSpP2(matched.id);
                        }}
                        className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-950"
                      >
                        {spPart3List.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.title} ({ex.questions.length} câu)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <select
                    value={ftSpeakingId || fullSpeakingExams[0]?.id || ''}
                    onChange={(e) => setFtSpeakingId(e.target.value)}
                    className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold text-brand-950"
                  >
                    {fullSpeakingExams.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({ex.questions.length} câu · đủ 3 Parts)
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {(() => {
              const rM = readingExams.find((x) => x.id === (ftReadingId || readingExams[0]?.id))?.defaultMinutes || 0;
              const lM = listeningExams.find((x) => x.id === (ftListeningId || listeningExams[0]?.id))?.defaultMinutes || 0;
              const wM = writingExams.find((x) => x.id === (ftWritingId || writingExams[0]?.id))?.defaultMinutes || 0;
              const sM = speakingExams.find((x) => x.id === (ftSpeakingId || speakingExams[0]?.id))?.defaultMinutes || 0;
              return (
                <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-2.5 text-xs font-bold text-brand-800">
                  Tổng thời gian tự động tính: {lM + rM + wM + sM} phút (L {lM}p + R {rM}p + W {wM}p + S {sM}p)
                </div>
              );
            })()}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm"
            >
              {ftEditing ? 'Cập nhật đề Full Test' : 'Đăng đề Full Test lên hệ thống'}
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-2.5">
            <h3 className="font-extrabold text-sm text-brand-950">Kho đề Full Test ({fullTests.length})</h3>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {fullTests.map((ft) => {
                const r = readingExams.find((x) => x.id === ft.readingId);
                const l = listeningExams.find((x) => x.id === ft.listeningId);
                const w = writingExams.find((x) => x.id === ft.writingId);
                const s = resolveFullTestSpeaking(ft, speakingExams);
                const mins = (r?.defaultMinutes || 0) + (l?.defaultMinutes || 0) + (w?.defaultMinutes || 0) + (s?.defaultMinutes || 0);
                return (
                  <div key={ft.id} className="p-3 rounded-xl border border-brand-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{ft.title}</div>
                      <div className="text-[11px] text-slate-500">
                        Speaking: {s?.questions.length || 0} câu · L/R/W/S
                      </div>
                    </div>
                    {renderItemActions(
                      () => startEditFullTest(ft),
                      () => {
                        if (ftEditing?.id === ft.id) resetFullTestForm();
                        void handleDeleteContentItem('fulltest', ft.id);
                      }
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VOCABULARY */}
      {activeTab === 'vocabulary' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveVocab} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {vEditingTopic ? 'Chỉnh sửa chủ đề Từ vựng' : 'Thêm chủ đề Từ vựng Flashcard mới'}
              </h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setVSheetPasteOpen((o) => !o)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold"
                >
                  Dán từ Google Sheets
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile('mau-tu-vung.csv', VOCAB_CSV_TEMPLATE, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Tải mẫu (.csv)
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-[11px] font-bold">
                  <FileUp className="w-3.5 h-3.5" /> Nhập CSV
                  <input
                    type="file"
                    accept=".csv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const cards = parseVocabCsv(String(reader.result));
                        if (cards.length > 0) {
                          setVCards((prev) => [...prev, ...cards]);
                          notify(`Đã nhập thành công ${cards.length} thẻ từ vựng từ file!`);
                        } else {
                          notify('Không đọc được từ nào — vui lòng kiểm tra định dạng CSV.');
                        }
                      };
                      reader.readAsText(f, 'UTF-8');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            {renderEditingBanner(vEditingTopic?.title, resetVocabForm)}

            {vSheetPasteOpen && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
                <div className="text-xs font-extrabold text-emerald-900">
                  Copy trực tiếp các dòng từ Google Sheets (Ctrl+C) rồi dán vào đây (Ctrl+V):
                </div>
                <div className="text-[11px] text-emerald-800">
                  Tự động nhận diện đúng bảng <strong>5 cột Google Sheets của bạn</strong> (<code>Từ vựng | Định nghĩa TA | Nghĩa TV | Đồng nghĩa | Trái nghĩa</code>) hoặc mẫu <code>Word | POS | IPA | Nghĩa | Ví dụ</code>.
                </div>
                <textarea
                  rows={4}
                  value={vSheetRaw}
                  onChange={(e) => setVSheetRaw(e.target.value)}
                  placeholder="Dán dữ liệu bảng Google Sheets tại đây..."
                  className="w-full rounded-lg border border-emerald-200 bg-white p-2.5 text-xs font-mono"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVSheetPasteOpen(false);
                      setVSheetRaw('');
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-white"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cards = parseVocabCsv(vSheetRaw);
                      if (cards.length > 0) {
                        setVCards((prev) => [...prev, ...cards]);
                        setVSheetRaw('');
                        setVSheetPasteOpen(false);
                        notify(`Đã dán thành công ${cards.length} từ từ Google Sheets!`);
                      } else {
                        notify('Không nhận diện được dòng nào — hãy copy ít nhất 2 cột (Từ + Nghĩa).');
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    Nhập ngay
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={vTopicTitle}
                onChange={(e) => setVTopicTitle(e.target.value)}
                placeholder="Tên chủ đề (VD: Health & Nutrition)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                required
              />
              <input
                value={vSubtitle}
                onChange={(e) => setVSubtitle(e.target.value)}
                placeholder="Mô tả ngắn..."
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-brand-900">
                  Thêm thẻ từ vựng ({vCards.length} từ)
                </div>
                {vCards.length > 0 && (
                  <button
                    type="button"
                    disabled={vIpaLoading}
                    onClick={async () => {
                      setVIpaLoading(true);
                      const updated = [...vCards];
                      let filled = 0;
                      for (let i = 0; i < updated.length; i++) {
                        if (!updated[i].ipa || updated[i].ipa === '/.../') {
                          setVIpaProgress(`${i + 1}/${updated.length}`);
                          const ipa = await lookupPhraseIpa(updated[i].word);
                          if (ipa) {
                            updated[i] = { ...updated[i], ipa };
                            filled++;
                          }
                        }
                      }
                      setVCards(updated);
                      setVIpaLoading(false);
                      setVIpaProgress('');
                      notify(`Đã tự động điền phiên âm IPA cho ${filled} từ/cụm từ!`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold disabled:opacity-60"
                  >
                    {vIpaLoading ? `Đang tra IPA (${vIpaProgress})...` : 'Tự động lấy IPA'}
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input value={vWord} onChange={(e) => setVWord(e.target.value)} placeholder="Từ tiếng Anh" className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold" />
                <input value={vPos} onChange={(e) => setVPos(e.target.value)} placeholder="Loại từ (ADJ.)" className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
                <input value={vIpa} onChange={(e) => setVIpa(e.target.value)} placeholder="Phiên âm IPA" className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" />
              </div>
              <input value={vMeaning} onChange={(e) => setVMeaning(e.target.value)} placeholder="Nghĩa tiếng Việt" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
              <div className="flex gap-2">
                <input value={vExample} onChange={(e) => setVExample(e.target.value)} placeholder="Câu ví dụ IELTS..." className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                <button
                  type="button"
                  onClick={() => {
                    if (!vWord.trim() || !vMeaning.trim()) return;
                    setVCards((p) => [...p, { word: vWord.trim(), pos: vPos.trim(), ipa: vIpa.trim(), meaningVi: vMeaning.trim(), example: vExample.trim() }]);
                    setVWord('');
                    setVIpa('');
                    setVMeaning('');
                    setVExample('');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-bold"
                >
                  + Thêm từ
                </button>
              </div>
              {vCards.map((c, i) => (
                <div key={i} className="text-[11px] bg-white px-3 py-1.5 rounded-lg border border-brand-100 flex justify-between gap-2">
                  <span className="truncate">
                    <strong>{c.word}</strong> ({c.pos})
                    {c.ipa && <span className="text-brand-600 font-mono mx-1">{c.ipa}</span>}
                    — {c.meaningVi}
                  </span>
                  <button type="button" onClick={() => setVCards((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500 shrink-0">×</button>
                </div>
              ))}
            </div>

            {/* Mini Quiz Builder for Vocabulary */}
            <div className="rounded-xl bg-accent-50/60 border border-accent-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-accent-900">
                  Thêm câu bài tập ngắn — Mini Quiz ({vQuizItems.length} câu)
                </div>
                <span className="text-[10px] text-slate-500">
                  (Nếu bỏ trống, hệ thống tự tạo trắc nghiệm từ danh sách từ ở trên)
                </span>
              </div>
              <input
                value={vQuizPrompt}
                onChange={(e) => setVQuizPrompt(e.target.value)}
                placeholder="Câu hỏi bài tập (VD: Governments need policies to ________ climate risks.)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {['A', 'B', 'C', 'D'].map((lbl, idx) => (
                  <div key={lbl} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVQuizCorrect(idx)}
                      title="Chọn làm đáp án đúng"
                      className={`w-7 h-7 rounded-lg text-xs font-extrabold shrink-0 border ${
                        vQuizCorrect === idx
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-500 border-slate-200'
                      }`}
                    >
                      {lbl}
                    </button>
                    <input
                      value={vQuizOpts[idx]}
                      onChange={(e) =>
                        setVQuizOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder={`Đáp án ${lbl}`}
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={vQuizExplain}
                  onChange={(e) => setVQuizExplain(e.target.value)}
                  placeholder="Giải thích đáp án (tùy chọn)"
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const cleanOpts = vQuizOpts.map((o) => o.trim());
                    if (!vQuizPrompt.trim() || cleanOpts.some((o) => !o)) {
                      notify('Vui lòng nhập câu hỏi và đủ 4 đáp án A, B, C, D.');
                      return;
                    }
                    setVQuizItems((p) => [
                      ...p,
                      {
                        question: vQuizPrompt.trim(),
                        options: cleanOpts,
                        correctIndex: vQuizCorrect,
                        explanation: vQuizExplain.trim() || `Đáp án đúng là ${cleanOpts[vQuizCorrect]}.`
                      }
                    ]);
                    setVQuizPrompt('');
                    setVQuizOpts(['', '', '', '']);
                    setVQuizCorrect(0);
                    setVQuizExplain('');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-xs font-bold shrink-0"
                >
                  + Thêm câu bài tập
                </button>
              </div>
              {vQuizItems.map((q, i) => (
                <div key={i} className="text-[11px] bg-white px-3 py-1.5 rounded-lg border border-accent-200 flex justify-between items-center gap-2">
                  <span className="truncate">
                    <strong>Câu {i + 1}:</strong> {q.question} →{' '}
                    <strong className="text-emerald-700">
                      {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                    </strong>
                  </span>
                  <button type="button" onClick={() => setVQuizItems((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500 font-bold">×</button>
                </div>
              ))}
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              {vEditingTopic ? 'Lưu thay đổi chủ đề Từ vựng' : 'Lưu chủ đề Từ vựng'}
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-brand-950">Chủ đề Từ vựng ({vocabTopics.length})</h3>
              <button
                type="button"
                onClick={() => setContentBulkKind('vocabulary')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
              >
                <FileUp className="w-3.5 h-3.5" /> Bulk Upload
              </button>
            </div>
            <div className="space-y-2">
              {vocabTopics.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-950 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.cards.length} flashcards · {t.quiz.length} câu quiz</div>
                  </div>
                  {renderItemActions(
                    () => startEditVocab(t),
                    () => {
                      if (vEditingTopic?.id === t.id) resetVocabForm();
                      void handleDeleteContentItem('vocabulary', t.id);
                    }
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: DICTATION */}
      {activeTab === 'dictation' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveDictation} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">
                {dEditingTopic ? 'Chỉnh sửa bài Nghe chính tả' : 'Thêm bài Nghe chép chính tả đục lỗ'}
              </h2>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => downloadTextFile('mau-nghe-chinh-ta.txt', DICTATION_TEMPLATE)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-bold"
                >
                  <Download className="w-3.5 h-3.5" /> Tải mẫu (.txt)
                </button>
                <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-[11px] font-bold">
                  <FileUp className="w-3.5 h-3.5" /> Nhập từ file
                  <input
                    type="file"
                    accept=".txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const parsed = parseDictationImportText(String(reader.result));
                        if (parsed.title) setDTitle(parsed.title);
                        if (parsed.level) setDLevel(parsed.level);
                        if (parsed.sentences.length > 0) {
                          setDSentences((prev) => [...prev, ...parsed.sentences]);
                          notify(`Đã nhập thành công ${parsed.sentences.length} câu nghe chính tả!`);
                        } else {
                          notify('Chưa thấy câu hợp lệ — nhớ bọc từ đục lỗ trong dấu [từ].');
                        }
                      };
                      reader.readAsText(f, 'UTF-8');
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
            {renderEditingBanner(dEditingTopic?.title, resetDictationForm)}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="Tên chủ đề (VD: Airport Announcements)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" required />
              <input value={dLevel} onChange={(e) => setDLevel(e.target.value)} placeholder="Trình độ (Band 6.0 – 7.0)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </div>

            <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-4 space-y-3">
              <div className="text-xs font-extrabold text-brand-900">Tạo câu đục lỗ ({dSentences.length} câu đã thêm)</div>
              <input
                value={dSentenceText}
                onChange={(e) => {
                  setDSentenceText(e.target.value);
                  setDSelectedBlanks([]);
                }}
                placeholder="Nhập câu tiếng Anh đầy đủ..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
              />
              {previewTokens.length > 0 && (
                <div>
                  <div className="text-[11px] text-slate-500 mb-1.5">Bấm vào các từ muốn đục lỗ:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {previewTokens.map((tk, i) => {
                      const clean = tk.replace(/[.,?!]/g, '');
                      const selected = dSelectedBlanks.includes(clean);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            setDSelectedBlanks((p) =>
                              p.includes(clean) ? p.filter((x) => x !== clean) : [...p, clean]
                            )
                          }
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            selected
                              ? 'bg-accent-500 text-white border-accent-500'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {tk}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <input value={dTranslation} onChange={(e) => setDTranslation(e.target.value)} placeholder="Dịch nghĩa tiếng Việt" className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs" />
                <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-brand-200 text-xs font-bold text-brand-700">
                  <Upload className="w-3.5 h-3.5" /> {dAudioUrl ? 'MP3 ✓' : 'MP3'}
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0], 'audio', setDAudioUrl)} />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!dSentenceText.trim() || dSelectedBlanks.length === 0) return;
                    setDSentences((p) => [
                      ...p,
                      {
                        fullText: dSentenceText.trim(),
                        blanks: dSelectedBlanks,
                        translationVi: dTranslation.trim() || dSentenceText.trim(),
                        audioUrl: dAudioUrl || undefined
                      }
                    ]);
                    setDSentenceText('');
                    setDSelectedBlanks([]);
                    setDTranslation('');
                    setDAudioUrl('');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-brand-600 text-white text-xs font-bold"
                >
                  + Thêm câu
                </button>
              </div>
              {dSentences.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-brand-100 max-h-48 overflow-y-auto">
                  {dSentences.map((s, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] bg-white px-3 py-1.5 rounded-lg border border-brand-100 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        <strong>Câu {idx + 1}:</strong> {s.fullText}{' '}
                        <span className="text-accent-600">[{s.blanks.join(', ')}]</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDSentences((p) => p.filter((_, i) => i !== idx))}
                        className="text-rose-500 font-bold shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              {dEditingTopic ? 'Lưu thay đổi Nghe chính tả' : 'Đăng chủ đề Nghe chính tả'}
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-brand-950">Chủ đề Nghe chính tả ({dictationTopics.length})</h3>
              <button
                type="button"
                onClick={() => setContentBulkKind('dictation')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
              >
                <FileUp className="w-3.5 h-3.5" /> Bulk Upload
              </button>
            </div>
            <div className="space-y-2">
              {dictationTopics.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-950 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.level} · {t.sentences.length} câu</div>
                  </div>
                  {renderItemActions(
                    () => startEditDictation(t),
                    () => {
                      if (dEditingTopic?.id === t.id) resetDictationForm();
                      void handleDeleteContentItem('dictation', t.id);
                    }
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: VIDEO */}
      {activeTab === 'video' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveVideo} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <h2 className="font-extrabold text-base text-brand-950">
              {vidEditingLesson ? 'Chỉnh sửa Video hướng dẫn' : 'Thêm Video hướng dẫn mới (YouTube / MP4)'}
            </h2>
            {renderEditingBanner(vidEditingLesson?.title, resetVideoForm)}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input value={vidTitle} onChange={(e) => setVidTitle(e.target.value)} placeholder="Tiêu đề bài giảng" className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold" required />
              <select value={vidCategory} onChange={(e) => setVidCategory(e.target.value as VideoCategory)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">
                <option value="Introduction">Introduction</option>
                <option value="Reading">Reading</option>
                <option value="Listening">Listening</option>
                <option value="Writing">Writing</option>
                <option value="Speaking">Speaking</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={vidInstructor} onChange={(e) => setVidInstructor(e.target.value)} placeholder="Giảng viên" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
              <input value={vidDuration} onChange={(e) => setVidDuration(e.target.value)} placeholder="Thời lượng (VD: 16:20)" className="rounded-xl border border-slate-200 px-3 py-2 text-xs" />
            </div>
            <input
              value={vidUrl}
              onChange={(e) => setVidUrl(e.target.value)}
              placeholder="Dán link YouTube (https://www.youtube.com/watch?v=...) hoặc link MP4"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
            />
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-brand-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-800">
                <FileUp className="h-4 w-4" />
                {uploading ? 'Đang tải video lên...' : 'Chọn và tải video MP4'}
                <input
                  key={vidFileInputKey}
                  type="file"
                  accept="video/mp4,.mp4"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(e) => handleVideoUpload(e.target.files?.[0])}
                />
              </label>
              <p className="mt-2 text-[11px] text-slate-500">
                File tối đa 500 MB. Tải xong, link video sẽ tự điền vào ô phía trên.
              </p>
              {vidUrl && <p className="mt-1 truncate text-[11px] text-emerald-700">Đã có video/link: {vidUrl}</p>}
            </div>
            <textarea rows={2} value={vidDesc} onChange={(e) => setVidDesc(e.target.value)} placeholder="Mô tả nội dung bài giảng..." className="w-full rounded-xl border border-slate-200 p-3 text-xs" />
            <textarea rows={2} value={vidTakeaways} onChange={(e) => setVidTakeaways(e.target.value)} placeholder="Điểm trọng tâm (mỗi ý 1 dòng)..." className="w-full rounded-xl border border-slate-200 p-3 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              {vidEditingLesson ? 'Lưu thay đổi Video' : 'Đăng Video hướng dẫn'}
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-brand-950">Kho Video hướng dẫn ({videoLessons.length})</h3>
              <button
                type="button"
                onClick={() => setContentBulkKind('video')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold"
              >
                <FileUp className="w-3.5 h-3.5" /> Bulk Upload
              </button>
            </div>
            <div className="space-y-2 max-h-[460px] overflow-y-auto">
              {videoLessons.map((v) => (
                <div key={v.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-950 truncate">{v.title}</div>
                    <div className="text-[11px] text-slate-400">{v.category} · {v.duration}</div>
                  </div>
                  {renderItemActions(
                    () => startEditVideo(v),
                    () => {
                      if (vidEditingLesson?.id === v.id) resetVideoForm();
                      void handleDeleteContentItem('video', v.id);
                    }
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ListeningBulkRelabelModal
        open={relabelModalOpen}
        exams={listeningExams}
        onClose={() => setRelabelModalOpen(false)}
        onSaveExam={(exam) => saveContentItem('listening', exam)}
        onDoneNotice={notify}
      />

      <ListeningBulkUploadModal
        open={bulkUploadModalOpen}
        existingExams={listeningExams}
        onClose={() => setBulkUploadModalOpen(false)}
        onSaveExam={(exam) => saveContentItem('listening', exam)}
        onDoneNotice={notify}
      />

      <ListeningDuplicateCleanupModal
        open={dupCleanupModalOpen}
        exams={listeningExams}
        onClose={() => setDupCleanupModalOpen(false)}
        onDeleteExam={(id) => deleteContentItem('listening', id)}
        onDoneNotice={notify}
      />

      {contentBulkKind && (
        <ContentBulkUploadModal
          open={Boolean(contentBulkKind)}
          kind={contentBulkKind}
          existingTitles={
            contentBulkKind === 'reading'
              ? readingExams.map((e) => e.title)
              : contentBulkKind === 'writing'
                ? writingExams.map((e) => e.title)
                : contentBulkKind === 'speaking'
                  ? speakingExams.map((e) => e.title)
                  : contentBulkKind === 'vocabulary'
                    ? vocabTopics.map((e) => e.title)
                    : contentBulkKind === 'dictation'
                      ? dictationTopics.map((e) => e.title)
                      : videoLessons.map((e) => e.title)
          }
          onClose={() => setContentBulkKind(null)}
          onSaveItem={saveContentItem}
          onDoneNotice={notify}
        />
      )}
    </div>
  );
};
