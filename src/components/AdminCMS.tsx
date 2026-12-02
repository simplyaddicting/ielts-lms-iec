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
  Upload,
  Download,
  Cloud,
  HardDrive,
  CheckCircle2,
  FileUp
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { uploadMediaFile } from '../lib/supabase';
import {
  ContentKind,
  ReadingExam,
  ListeningExam,
  WritingExam,
  SpeakingExam,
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
import {
  downloadTextFile,
  READING_TEMPLATE,
  LISTENING_TEMPLATE,
  VOCAB_CSV_TEMPLATE,
  DICTATION_TEMPLATE,
  parseReadingImportText,
  parseListeningImportText,
  parseVocabCsv,
  parseDictationImportText,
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
    vocabTopics,
    dictationTopics,
    videoLessons,
    saveContentItem,
    deleteContentItem,
    exportContentJson,
    importContentJson
  } = useApp();

  const [activeTab, setActiveTab] = useState<ContentKind>('reading');
  const [toast, setToast] = useState('');
  const [uploading, setUploading] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // --- READING FORM STATE ---
  const [rTitle, setRTitle] = useState('');
  const [rFormat] = useState<'single' | 'full'>('single');
  const [rPassage, setRPassage] = useState('Passage 1');
  const [rParagraphs, setRParagraphs] = useState('');
  const [rGroups, setRGroups] = useState<BuiltQuestionGroup[]>([]);
  // Full Reading Builder (combine from single passages)
  const [rFullTitle, setRFullTitle] = useState('');
  const [rFullP1, setRFullP1] = useState('');
  const [rFullP2, setRFullP2] = useState('');
  const [rFullP3, setRFullP3] = useState('');

  // --- LISTENING FORM STATE ---
  const [lTitle, setLTitle] = useState('');
  const [lPartLabel, setLPartLabel] = useState('Part 1');
  const [lAudioUrl, setLAudioUrl] = useState('');
  const [lTranscriptText, setLTranscriptText] = useState('');
  const [lGroups, setLGroups] = useState<BuiltQuestionGroup[]>([]);
  // Full Listening Builder
  const [lFullTitle, setLFullTitle] = useState('');
  const [lFullParts, setLFullParts] = useState<string[]>(['', '', '', '']);

  // --- WRITING FORM STATE ---
  const [wTitle, setWTitle] = useState('');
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
  const [wFullT1, setWFullT1] = useState('');
  const [wFullT2, setWFullT2] = useState('');

  // --- SPEAKING FORM STATE ---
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

  // --- VOCAB FORM STATE ---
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
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<VideoCategory>('Reading');
  const [vidDuration, setVidDuration] = useState('15:00');
  const [vidInstructor, setVidInstructor] = useState('Cô Hòa IELTS');
  const [vidUrl, setVidUrl] = useState('');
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

  // --- SAVE HANDLERS ---
  const handleSaveReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim() || !rParagraphs.trim() || rGroups.length === 0) {
      notify('Vui lòng nhập tiêu đề, đoạn văn và bấm "Lưu nhóm" ít nhất 1 nhóm câu hỏi.');
      return;
    }
    let qCounter = 1;
    const questionGroups = rGroups.map((grp) => {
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

    const newExam: ReadingExam = {
      id: `read-custom-${Date.now()}`,
      title: rTitle.trim(),
      format: rFormat,
      source: 'Đề trung tâm Cô Hòa',
      passageLabel: rFormat === 'full' ? 'Full 3 Passages' : rPassage,
      questionTypes: Array.from(new Set(rGroups.map((g) => g.type as ReadingQuestionType))),
      defaultMinutes: rFormat === 'full' ? 60 : 20,
      attemptsCount: 1,
      coverGradient: 'from-brand-700 via-brand-600 to-accent-500',
      tag: 'Đề mới đăng',
      parts: [
        {
          partNumber: 1,
          title: rTitle.trim(),
          paragraphs: rParagraphs
            .split(/\n+/)
            .map((p) => p.trim())
            .filter(Boolean),
          questionGroups
        }
      ]
    };
    await saveContentItem('reading', newExam);
    setRTitle('');
    setRParagraphs('');
    setRGroups([]);
    notify('Đã đăng đề Reading mới lên hệ thống!');
  };

  const handleSaveListening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lTitle.trim() || lGroups.length === 0) {
      notify('Vui lòng nhập tiêu đề và bấm "Lưu nhóm" ít nhất 1 nhóm câu hỏi Listening.');
      return;
    }
    const lines = lTranscriptText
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

    let qCounter = 1;
    const questionGroups = lGroups.map((grp) => {
      const startNum = qCounter;
      const qs = grp.questions.map((q) => {
        const opts = q.options
          ? q.options.map((optStr) => {
              const m = optStr.match(/^([A-H])[.)\s]+(.*)$/i);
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

    const newExam: ListeningExam = {
      id: `list-custom-${Date.now()}`,
      title: lTitle.trim(),
      format: 'single',
      source: 'Đề trung tâm Cô Hòa',
      partLabel: lPartLabel,
      questionTypes: Array.from(new Set(lGroups.map((g) => g.type as ListeningQuestionType))),
      defaultMinutes: 10,
      attemptsCount: 1,
      tag: 'Đề mới đăng',
      parts: [
        {
          partNumber: 1,
          title: lTitle.trim(),
          context: 'Audio bài nghe do trung tâm IELTS Cô Hòa đăng tải.',
          audioUrl: lAudioUrl || undefined,
          transcript: lines.length > 0 ? lines : [{ speaker: 'Audio', text: 'Nghe file MP3 đính kèm để trả lời câu hỏi.' }],
          questionGroups
        }
      ]
    };
    await saveContentItem('listening', newExam);
    setLTitle('');
    setLAudioUrl('');
    setLTranscriptText('');
    setLGroups([]);
    notify('Đã đăng đề Listening mới lên hệ thống!');
  };

  const handleSaveWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wTitle.trim() || !wPromptBody.trim()) {
      notify('Vui lòng nhập tiêu đề và nội dung đề bài Writing.');
      return;
    }
    const newExam: WritingExam = {
      id: `write-custom-${Date.now()}`,
      title: wTitle.trim(),
      format: 'single',
      source: 'Đề trung tâm Cô Hòa',
      taskLabel: `Task ${wTaskNum}`,
      taskType: wTaskNum === 1 ? 'Task 1' : 'Task 2',
      category: wCategory,
      defaultMinutes: wTaskNum === 1 ? 20 : 40,
      attemptsCount: 1,
      tag: wCategory,
      tasks: [
        {
          taskNumber: wTaskNum,
          minWords: wTaskNum === 1 ? 150 : 250,
          recommendedMinutes: wTaskNum === 1 ? 20 : 40,
          category: wCategory,
          promptTitle: wTitle.trim(),
          promptBody: wPromptBody.trim(),
          chartImageUrl: wChartImageUrl || undefined,
          hints: {
            outline: wOutlineText
              ? wOutlineText.split(/\n+/).filter(Boolean)
              : ['Introduction: Paraphrase đề bài.', 'Body 1 & Body 2: Phân tích chi tiết.', 'Conclusion / Overview.'],
            usefulVocab: ['illustrate', 'substantially', 'notable trend', 'in contrast']
          },
          sampleAnswer: wSample.trim() || 'Bài mẫu đang được giáo viên cập nhật.',
          paraphraseModels: {
            band7: wPara7.trim() || wPromptBody.trim(),
            band8: wPara8.trim() || wPara7.trim() || wPromptBody.trim(),
            keyUpgrades: [{ original: 'shows / believes', upgraded: 'illustrates / contends' }]
          }
        }
      ]
    };
    await saveContentItem('writing', newExam);
    setWTitle('');
    setWPromptBody('');
    setWChartImageUrl('');
    setWOutlineText('');
    setWSample('');
    setWPara7('');
    setWPara8('');
    notify('Đã đăng đề Writing (đồng bộ tự động sang mục Paraphrase)!');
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
      source: 'Đề trung tâm Cô Hòa',
      passageLabel: `Full ${combinedParts.length} Passages`,
      questionTypes: allTypes,
      defaultMinutes: 60,
      attemptsCount: 1,
      coverGradient: 'from-brand-900 via-brand-700 to-accent-600',
      tag: 'Full Test CBT',
      parts: combinedParts
    };
    await saveContentItem('reading', fullExam);
    setRFullTitle('');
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
      source: 'Đề trung tâm Cô Hòa',
      partLabel: `Full ${combinedParts.length} Parts`,
      questionTypes: allTypes,
      defaultMinutes: 32,
      attemptsCount: 1,
      tag: 'Full Test CBT',
      parts: combinedParts
    };
    await saveContentItem('listening', fullExam);
    setLFullTitle('');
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
      source: 'Đề trung tâm Cô Hòa',
      taskLabel: 'Full Writing (T1 + T2)',
      category: t1Exam.tasks[0].category,
      defaultMinutes: 60,
      attemptsCount: 1,
      tag: 'Full Test CBT',
      tasks: [
        { ...t1Exam.tasks[0], taskNumber: 1 },
        { ...t2Exam.tasks[0], taskNumber: 2 }
      ]
    };
    await saveContentItem('writing', fullExam);
    setWFullTitle('');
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
      id: `speak-custom-${Date.now()}`,
      title: sTitle.trim(),
      format: sPartLabel === 'Full 3 Parts' ? 'full' : 'single',
      source: sSource.trim() || 'Đề trung tâm Cô Hòa',
      partLabel: sPartLabel,
      tag: sTag.trim() || 'Đề thường gặp',
      defaultMinutes: sMinutes || 5,
      attemptsCount: 1,
      questions: sQuestions.map((q, idx) => ({
        id: idx + 1,
        ...q
      }))
    };
    await saveContentItem('speaking', newExam);
    setSTitle('');
    setSQuestions([]);
    setSqText('');
    setSqCueBullets('');
    setSqSample('');
    notify('Đã đăng đề Speaking mới lên hệ thống!');
  };

  const handleSaveVocab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vTopicTitle.trim() || vCards.length === 0) {
      notify('Vui lòng nhập tên chủ đề và thêm ít nhất 1 thẻ từ vựng.');
      return;
    }
    const topicId = `vocab-custom-${Date.now()}`;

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
            // Deterministic rotation so correct answer isn't always A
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
      iconName: 'BookOpen',
      color: 'from-brand-700 to-accent-500',
      bandRange: 'Band 6.5 – 8.0',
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
    await saveContentItem('vocabulary', newTopic);
    setVTopicTitle('');
    setVSubtitle('');
    setVCards([]);
    setVQuizItems([]);
    notify(`Đã thêm bộ Từ vựng (${vCards.length} thẻ + ${builtQuiz.length} câu bài tập)!`);
  };

  const handleSaveDictation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle.trim() || dSentences.length === 0) {
      notify('Vui lòng nhập tên chủ đề và thêm ít nhất 1 câu nghe chính tả.');
      return;
    }
    const topicId = `dict-custom-${Date.now()}`;
    const newTopic: DictationTopic = {
      id: topicId,
      title: dTitle.trim(),
      level: dLevel,
      accent: 'Center Audio / English',
      description: 'Bài luyện nghe chép chính tả đục lỗ do trung tâm đăng tải.',
      sentences: dSentences.map((s, idx) => ({
        id: `${topicId}-s${idx}`,
        ...s
      }))
    };
    await saveContentItem('dictation', newTopic);
    setDTitle('');
    setDSentences([]);
    notify('Đã đăng bài Nghe chính tả mới thành công!');
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidTitle.trim()) {
      notify('Vui lòng nhập tiêu đề video.');
      return;
    }
    const newVid: VideoLesson = {
      id: `vid-custom-${Date.now()}`,
      title: vidTitle.trim(),
      category: vidCategory,
      duration: vidDuration || '12:00',
      instructor: vidInstructor || 'Cô Hòa IELTS',
      description: vidDesc.trim() || 'Video hướng dẫn chiến thuật làm bài IELTS.',
      thumbnailGradient: 'from-brand-800 via-brand-600 to-accent-500',
      keyTakeaways: vidTakeaways
        ? vidTakeaways.split(/\n+/).filter(Boolean)
        : ['Xem kỹ ví dụ minh họa và áp dụng ngay vào phòng thi CBT.'],
      embedUrl: vidUrl.trim() || undefined
    };
    await saveContentItem('video', newVid);
    setVidTitle('');
    setVidUrl('');
    setVidDesc('');
    setVidTakeaways('');
    notify('Đã đăng Video hướng dẫn mới (hiện ngay ở Trang chủ & Video)!');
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
    { id: 'vocabulary', label: 'Từ vựng', icon: Layers, count: vocabTopics.length },
    { id: 'dictation', label: 'Nghe chính tả', icon: Mic2, count: dictationTopics.length },
    { id: 'video', label: 'Video', icon: PlaySquare, count: videoLessons.length }
  ];

  const previewTokens = dSentenceText.trim() ? dSentenceText.trim().split(/\s+/) : [];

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
      </div>

      {/* TAB 1: READING */}
      {activeTab === 'reading' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveReading}
            className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">Thêm đề Reading mới</h2>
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
                        if (parsed.title) setRTitle(parsed.title);
                        if (parsed.passageLabel) setRPassage(parsed.passageLabel);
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
              Đăng đề Reading lên hệ thống
            </button>
          </form>

          {/* Existing Reading List + Full Test Builder */}
          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullReading} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Reading (60 phút)</h3>
              <p className="text-[11px] text-slate-600">Chọn 2–3 bài lẻ có sẵn để ghép thành Full Test chuẩn CBT (tự đánh lại số câu liên tục).</p>
              <input value={rFullTitle} onChange={(e) => setRFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Test 02] Cam 19)" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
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
              <h3 className="font-bold text-sm text-brand-950">Danh sách đề Reading ({readingExams.length})</h3>
              <div className="space-y-2 max-h-[380px] overflow-y-auto">
                {readingExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2 hover:bg-brand-50/40">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.passageLabel} · {e.source}</div>
                    </div>
                    <button
                      onClick={() => deleteContentItem('reading', e.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Xóa đề"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
              <h2 className="font-extrabold text-base text-brand-950">Thêm đề Listening mới (Hỗ trợ file MP3)</h2>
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
                        if (parsed.title) setLTitle(parsed.title);
                        if (parsed.partLabel) setLPartLabel(parsed.partLabel);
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
              Đăng đề Listening lên hệ thống
            </button>
          </form>

          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullListening} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Listening (32 phút)</h3>
              <p className="text-[11px] text-slate-600">Chọn 2–4 bài lẻ Listening có sẵn để ghép thành Full Test chuẩn CBT.</p>
              <input value={lFullTitle} onChange={(e) => setLFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Listening 02])" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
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
              <h3 className="font-bold text-sm text-brand-950">Danh sách đề Listening ({listeningExams.length})</h3>
              <div className="space-y-2">
                {listeningExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.partLabel} · {e.parts[0]?.audioUrl ? 'Có file MP3' : 'Giọng đọc tự động'}</div>
                    </div>
                    <button onClick={() => deleteContentItem('listening', e.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
            <h2 className="font-extrabold text-base text-brand-950">Thêm đề Writing (Tự động đồng bộ mục Paraphrase)</h2>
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
                {(['Line Graph', 'Bar Chart', 'Pie Chart', 'Process', 'Opinion', 'Discussion', 'Problem & Solution'] as WritingCategory[]).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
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
              Đăng đề Writing lên hệ thống
            </button>
          </form>

          <div className="xl:col-span-5 space-y-5">
            <form onSubmit={handleCreateFullWriting} className="rounded-2xl bg-gradient-to-br from-brand-50 to-accent-50 p-5 border border-brand-200 shadow-card space-y-3">
              <h3 className="font-extrabold text-sm text-brand-950">Ghép Full đề Writing (60 phút)</h3>
              <p className="text-[11px] text-slate-600">Chọn 1 đề Task 1 + 1 đề Task 2 có sẵn để ghép thành Full Writing Test.</p>
              <input value={wFullTitle} onChange={(e) => setWFullTitle(e.target.value)} placeholder="Tên Full Test (VD: [Full Writing 02])" className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-xs font-semibold" required />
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
              <h3 className="font-bold text-sm text-brand-950">Kho đề Writing ({writingExams.length})</h3>
              <div className="space-y-2">
                {writingExams.map((e) => (
                  <div key={e.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-brand-950 truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-400">{e.taskLabel} · {e.category}</div>
                    </div>
                    <button onClick={() => deleteContentItem('writing', e.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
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
            <h2 className="font-extrabold text-base text-brand-950">Thêm đề Speaking mới (Part 1 / Part 2 / Part 3 / Full)</h2>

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
              Đăng đề Speaking lên hệ thống
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <h3 className="font-bold text-sm text-brand-950">Kho đề Speaking ({speakingExams.length})</h3>
            <div className="space-y-2 max-h-[520px] overflow-y-auto">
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
                  <button
                    onClick={() => deleteContentItem('speaking', e.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: VOCABULARY */}
      {activeTab === 'vocabulary' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveVocab} className="xl:col-span-7 rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-base text-brand-950">Thêm chủ đề Từ vựng Flashcard mới</h2>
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
              Lưu chủ đề Từ vựng
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <h3 className="font-bold text-sm text-brand-950">Chủ đề Từ vựng ({vocabTopics.length})</h3>
            <div className="space-y-2">
              {vocabTopics.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-brand-950">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.cards.length} flashcards · {t.quiz.length} câu quiz</div>
                  </div>
                  <button onClick={() => deleteContentItem('vocabulary', t.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              <h2 className="font-extrabold text-base text-brand-950">Thêm bài Nghe chép chính tả đục lỗ</h2>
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
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              Đăng chủ đề Nghe chính tả
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <h3 className="font-bold text-sm text-brand-950">Chủ đề Nghe chính tả ({dictationTopics.length})</h3>
            <div className="space-y-2">
              {dictationTopics.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-brand-950">{t.title}</div>
                    <div className="text-[11px] text-slate-400">{t.level} · {t.sentences.length} câu</div>
                  </div>
                  <button onClick={() => deleteContentItem('dictation', t.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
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
            <h2 className="font-extrabold text-base text-brand-950">Thêm Video hướng dẫn mới (YouTube / MP4)</h2>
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
            <textarea rows={2} value={vidDesc} onChange={(e) => setVidDesc(e.target.value)} placeholder="Mô tả nội dung bài giảng..." className="w-full rounded-xl border border-slate-200 p-3 text-xs" />
            <textarea rows={2} value={vidTakeaways} onChange={(e) => setVidTakeaways(e.target.value)} placeholder="Điểm trọng tâm (mỗi ý 1 dòng)..." className="w-full rounded-xl border border-slate-200 p-3 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple">
              Đăng Video hướng dẫn
            </button>
          </form>

          <div className="xl:col-span-5 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-3">
            <h3 className="font-bold text-sm text-brand-950">Kho Video hướng dẫn ({videoLessons.length})</h3>
            <div className="space-y-2 max-h-[460px] overflow-y-auto">
              {videoLessons.map((v) => (
                <div key={v.id} className="p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brand-950 truncate">{v.title}</div>
                    <div className="text-[11px] text-slate-400">{v.category} · {v.duration}</div>
                  </div>
                  <button onClick={() => deleteContentItem('video', v.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
