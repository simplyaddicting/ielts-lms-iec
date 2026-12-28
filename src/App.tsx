import React, { useState } from 'react';
import { Menu, LogIn } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { SkillLibrary } from './components/SkillLibrary';
import { FullTestLibrary } from './components/FullTestLibrary';
import { FullTestRunner } from './components/cbt/FullTestRunner';
import { ReadingCBT } from './components/cbt/ReadingCBT';
import { ListeningCBT } from './components/cbt/ListeningCBT';
import { WritingCBT } from './components/cbt/WritingCBT';
import { SpeakingCBT } from './components/cbt/SpeakingCBT';
import { VocabularyPractice } from './components/review/VocabularyPractice';
import { ParaphrasePractice } from './components/review/ParaphrasePractice';
import { DictationPractice } from './components/review/DictationPractice';
import { VideoTutorials } from './components/VideoTutorials';
import { AdminCMS } from './components/AdminCMS';
import { TeacherDashboard } from './components/TeacherDashboard';
import { AuthModal } from './components/AuthModal';
import { BrandIdentity } from './components/BrandIdentity';
import { BackgroundGradingToast } from './components/BackgroundGradingToast';
import {
  DeviceCheckModal,
  SESSION_AUDIO_CHECKED_KEY,
  SESSION_MIC_CHECKED_KEY
} from './components/DeviceCheckModal';
import { requestExamFullscreen } from './hooks/useExamProctoring';
import { resolveFullTestSpeaking } from './utils/fullTestSpeaking';
import {
  NavSection,
  SkillType,
  CBTConfig,
  InProgressAttempt,
  ScoreRecord,
  ReadingExam,
  ListeningExam,
  FullTestExam
} from './types';

  const SECTION_ORDER: Record<NavSection, number> = {
  dashboard: 0,
  reading: 1,
  listening: 2,
  writing: 3,
  speaking: 4,
  fulltest: 5,
  review: 6,
  vocabulary: 6,
  paraphrase: 7,
  dictation: 8,
  videos: 9,
  teacher: 10,
  admin: 11
};

function AppShell() {
  const { user, loading } = useAuth();
  const { readingExams, listeningExams, writingExams, speakingExams, fullTests } = useApp();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [slideDir, setSlideDir] = useState<'up' | 'down'>('up');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState('');
  const [pendingVideoId, setPendingVideoId] = useState<string | null>(null);
  const [deviceCheckState, setDeviceCheckState] = useState<{
    open: boolean;
    requireMic: boolean;
    requireSpeaker: boolean;
    examTitle?: string;
    onProceed?: () => void;
  }>({ open: false, requireMic: true, requireSpeaker: true });

  const [activeSession, setActiveSession] = useState<{
    skill: SkillType;
    examId: string;
    config: CBTConfig;
    initialDraft?: InProgressAttempt;
  } | null>(null);
  const [activeFullTest, setActiveFullTest] = useState<{
    fullTestId: string;
    skillOrder: SkillType[];
    customFullTest?: FullTestExam;
  } | null>(null);
  const [activeReviewRecord, setActiveReviewRecord] = useState<ScoreRecord | null>(null);

  const requireSignIn = (message: string) => {
    if (loading) return false;
    if (user) return true;
    setAuthPrompt(message);
    setAuthModalOpen(true);
    return false;
  };

  const handleNavigate = (section: NavSection, videoId?: string) => {
    if (section !== activeSection) {
      const currIdx = SECTION_ORDER[activeSection] ?? 0;
      const nextIdx = SECTION_ORDER[section] ?? 0;
      setSlideDir(nextIdx >= currIdx ? 'up' : 'down');
      setActiveSection(section);
    }
    if (videoId) setPendingVideoId(videoId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartExam = (skill: SkillType, examId: string, config: CBTConfig) => {
    if (!requireSignIn('Đăng nhập hoặc tạo tài khoản để bắt đầu làm bài thi.')) return false;
    const needsMic = skill === 'speaking';
    const needsSpeaker = skill === 'speaking' || skill === 'listening';
    const micChecked = sessionStorage.getItem(SESSION_MIC_CHECKED_KEY) === '1';
    const audioChecked = sessionStorage.getItem(SESSION_AUDIO_CHECKED_KEY) === '1';

    if ((needsMic && !micChecked) || (needsSpeaker && !audioChecked)) {
      const title =
        skill === 'speaking'
          ? speakingExams.find((e) => e.id === examId)?.title
          : listeningExams.find((e) => e.id === examId)?.title;
      setDeviceCheckState({
        open: true,
        requireMic: needsMic,
        requireSpeaker: needsSpeaker,
        examTitle: title || 'Kiểm tra thiết bị trước khi vào bài',
        onProceed: () => {
          setDeviceCheckState((prev) => ({ ...prev, open: false }));
          requestExamFullscreen();
          setActiveSession({ skill, examId, config });
        }
      });
      return true;
    }

    requestExamFullscreen();
    setActiveSession({ skill, examId, config });
    return true;
  };

  const handleStartFullTest = (
    fullTestId: string,
    skillOrder: SkillType[],
    customFullTest?: FullTestExam
  ) => {
    if (!requireSignIn('Đăng nhập hoặc tạo tài khoản để bắt đầu làm bài thi Full Test.')) return false;
    const micChecked = sessionStorage.getItem(SESSION_MIC_CHECKED_KEY) === '1';
    const audioChecked = sessionStorage.getItem(SESSION_AUDIO_CHECKED_KEY) === '1';
    if (!micChecked || !audioChecked) {
      const ft = customFullTest || fullTests.find((f) => f.id === fullTestId);
      setDeviceCheckState({
        open: true,
        requireMic: true,
        requireSpeaker: true,
        examTitle: ft?.title || 'Full Test 4 Kĩ năng',
        onProceed: () => {
          setDeviceCheckState((prev) => ({ ...prev, open: false }));
          requestExamFullscreen();
          setActiveFullTest({ fullTestId, skillOrder, customFullTest });
        }
      });
      return true;
    }
    requestExamFullscreen();
    setActiveFullTest({ fullTestId, skillOrder, customFullTest });
    return true;
  };

  const handleResumeAttempt = (attempt: InProgressAttempt) => {
    if (!requireSignIn('Đăng nhập hoặc tạo tài khoản để tiếp tục bài làm đã lưu.')) return;
    setActiveSession({
      skill: attempt.skill,
      examId: attempt.examId,
      config: attempt.config,
      initialDraft: attempt
    });
  };

  const handleReviewAttempt = (record: ScoreRecord) => {
    setActiveSession(null);
    setActiveReviewRecord(record);
  };

  if (activeReviewRecord) {
    const reviewConfig: CBTConfig = {
      ...(activeReviewRecord.details?.config || {
        mode: activeReviewRecord.mode,
        durationMinutes: 0
      }),
      durationMinutes: 0,
      shuffleQuestions: false
    };

    if (activeReviewRecord.skill === 'reading') {
      const exam = activeReviewRecord.details?.examSnapshot as ReadingExam | undefined;
      const currentExam = exam || readingExams.find((item) => item.id === activeReviewRecord.examId);
      if (currentExam) {
        return (
          <ReadingCBT
            exam={currentExam}
            config={reviewConfig}
            reviewRecord={activeReviewRecord}
            onExit={() => setActiveReviewRecord(null)}
          />
        );
      }
    }

    if (activeReviewRecord.skill === 'listening') {
      const exam = activeReviewRecord.details?.examSnapshot as ListeningExam | undefined;
      const currentExam = exam || listeningExams.find((item) => item.id === activeReviewRecord.examId);
      if (currentExam) {
        return (
          <ListeningCBT
            exam={currentExam}
            config={reviewConfig}
            reviewRecord={activeReviewRecord}
            onExit={() => setActiveReviewRecord(null)}
          />
        );
      }
    }

    return (
      <div className="min-h-screen bg-[#F7F4EE] p-6 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-[#1F1B16]/[0.08] bg-[#FDFBF7] p-6 text-center shadow-card">
          <h2 className="text-lg font-medium text-[#1F1B16]">Không tìm thấy nội dung bài thi</h2>
          <p className="mt-2 text-sm text-[#5E554A]">Bài thi này không còn trong thư viện và lịch sử chưa có bản lưu đề.</p>
          <button
            onClick={() => setActiveReviewRecord(null)}
            className="mt-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] px-4 py-2 text-sm font-medium text-white transition-colors duration-150"
          >
            Về trang trước
          </button>
        </div>
      </div>
    );
  }

  if (activeFullTest) {
    return (
      <FullTestRunner
        fullTestId={activeFullTest.fullTestId}
        skillOrder={activeFullTest.skillOrder}
        customFullTest={activeFullTest.customFullTest}
        onExit={() => setActiveFullTest(null)}
        onNavigateDashboard={() => {
          setActiveFullTest(null);
          handleNavigate('dashboard');
        }}
      />
    );
  }

  if (activeSession) {
    if (activeSession.skill === 'reading') {
      const exam = readingExams.find((e) => e.id === activeSession.examId);
      if (exam) {
        return (
          <ReadingCBT
            exam={exam}
            config={activeSession.config}
            initialDraft={activeSession.initialDraft}
            onExit={() => setActiveSession(null)}
          />
        );
      }
    }
    if (activeSession.skill === 'listening') {
      const exam = listeningExams.find((e) => e.id === activeSession.examId);
      if (exam) {
        return (
          <ListeningCBT
            exam={exam}
            config={activeSession.config}
            initialDraft={activeSession.initialDraft}
            onExit={() => setActiveSession(null)}
          />
        );
      }
    }
    if (activeSession.skill === 'writing') {
      const exam = writingExams.find((e) => e.id === activeSession.examId);
      if (exam) {
        return (
          <WritingCBT
            exam={exam}
            config={activeSession.config}
            initialDraft={activeSession.initialDraft}
            onExit={() => setActiveSession(null)}
          />
        );
      }
    }
    if (activeSession.skill === 'speaking') {
      const exam =
        speakingExams.find((e) => e.id === activeSession.examId) ||
        (activeSession.examId.startsWith('composed-')
          ? (() => {
              const ft = fullTests.find(
                (f) => f.id === activeSession.examId.replace(/^composed-/, '')
              );
              return ft ? resolveFullTestSpeaking(ft, speakingExams) : undefined;
            })()
          : undefined);
      if (exam) {
        return (
          <SpeakingCBT
            exam={exam}
            config={activeSession.config}
            initialDraft={activeSession.initialDraft}
            onExit={() => setActiveSession(null)}
          />
        );
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4EE] flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenAuth={() => {
          setAuthPrompt('');
          setAuthModalOpen(true);
        }}
        onOpenDeviceCheck={() =>
          setDeviceCheckState({
            open: true,
            requireMic: true,
            requireSpeaker: true
          })
        }
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-20 bg-[#FDFBF7]/95 backdrop-blur border-b border-[#1F1B16]/[0.08] px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandIdentity className="h-10 w-[180px]" />
          </div>
          <div className="flex items-center gap-2">
            {!user && (
              <button
                onClick={() => {
                  setAuthPrompt('');
                  setAuthModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                <LogIn className="w-4 h-4" strokeWidth={1.5} /> Đăng nhập
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg bg-[#EFE9DF] text-[#1F1B16] hover:bg-[#E5DDD0] transition-colors duration-150"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto overflow-x-hidden">
          <div
            key={activeSection}
            className={slideDir === 'up' ? 'animate-tiktok-up' : 'animate-tiktok-down'}
          >
            {activeSection === 'dashboard' && (
              <Dashboard
                onNavigate={handleNavigate}
                onResumeAttempt={handleResumeAttempt}
                onReviewAttempt={handleReviewAttempt}
              />
            )}
            {activeSection === 'reading' && (
              <SkillLibrary skill="reading" onStartExam={handleStartExam} />
            )}
            {activeSection === 'listening' && (
              <SkillLibrary skill="listening" onStartExam={handleStartExam} />
            )}
            {activeSection === 'writing' && (
              <SkillLibrary skill="writing" onStartExam={handleStartExam} />
            )}
            {activeSection === 'speaking' && (
              <SkillLibrary skill="speaking" onStartExam={handleStartExam} />
            )}
            {activeSection === 'fulltest' && (
              <FullTestLibrary
                onStartFullTest={handleStartFullTest}
                onStartExam={handleStartExam}
              />
            )}
            {(activeSection === 'vocabulary' || activeSection === 'review') && (
              <VocabularyPractice />
            )}
            {activeSection === 'paraphrase' && <ParaphrasePractice />}
            {activeSection === 'dictation' && <DictationPractice />}
            {activeSection === 'videos' && (
              <VideoTutorials
                initialVideoId={pendingVideoId}
                onClearInitialVideo={() => setPendingVideoId(null)}
              />
            )}
            {activeSection === 'teacher' && (
              <TeacherDashboard onReviewAttempt={handleReviewAttempt} />
            )}
            {activeSection === 'admin' && <AdminCMS />}
          </div>
        </main>
      </div>

      <AuthModal
        open={authModalOpen}
        prompt={authPrompt}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthPrompt('');
        }}
      />

      <DeviceCheckModal
        open={deviceCheckState.open}
        requireMic={deviceCheckState.requireMic}
        requireSpeaker={deviceCheckState.requireSpeaker}
        examTitle={deviceCheckState.examTitle}
        onClose={() => setDeviceCheckState((prev) => ({ ...prev, open: false }))}
        onProceed={deviceCheckState.onProceed}
      />

      <BackgroundGradingToast onGoDashboard={() => handleNavigate('dashboard')} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </AuthProvider>
  );
}
