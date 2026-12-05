import React, { useState } from 'react';
import { Menu, LogIn } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { SkillLibrary } from './components/SkillLibrary';
import { ReadingCBT } from './components/cbt/ReadingCBT';
import { ListeningCBT } from './components/cbt/ListeningCBT';
import { WritingCBT } from './components/cbt/WritingCBT';
import { SpeakingCBT } from './components/cbt/SpeakingCBT';
import { VocabularyPractice } from './components/review/VocabularyPractice';
import { ParaphrasePractice } from './components/review/ParaphrasePractice';
import { DictationPractice } from './components/review/DictationPractice';
import { VideoTutorials } from './components/VideoTutorials';
import { AdminCMS } from './components/AdminCMS';
import { AuthModal } from './components/AuthModal';
import { BrandIdentity } from './components/BrandIdentity';
import {
  NavSection,
  SkillType,
  CBTConfig,
  InProgressAttempt,
  ScoreRecord,
  ReadingExam,
  ListeningExam
} from './types';

const SECTION_ORDER: Record<NavSection, number> = {
  dashboard: 0,
  reading: 1,
  listening: 2,
  writing: 3,
  speaking: 4,
  review: 5,
  vocabulary: 5,
  paraphrase: 6,
  dictation: 7,
  videos: 8,
  admin: 9
};

function AppShell() {
  const { user, loading } = useAuth();
  const { readingExams, listeningExams, writingExams, speakingExams } = useApp();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [slideDir, setSlideDir] = useState<'up' | 'down'>('up');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState('');
  const [pendingVideoId, setPendingVideoId] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<{
    skill: SkillType;
    examId: string;
    config: CBTConfig;
    initialDraft?: InProgressAttempt;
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
    setActiveSession({ skill, examId, config });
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
      <div className="min-h-screen bg-[#F8F7FC] p-6 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-brand-100 bg-white p-6 text-center shadow-card">
          <h2 className="text-lg font-extrabold text-brand-950">Không tìm thấy nội dung bài thi</h2>
          <p className="mt-2 text-sm text-slate-500">Bài thi này không còn trong thư viện và lịch sử chưa có bản lưu đề.</p>
          <button onClick={() => setActiveReviewRecord(null)} className="mt-5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white">
            Về trang trước
          </button>
        </div>
      </div>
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
      const exam = speakingExams.find((e) => e.id === activeSession.examId);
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
    <div className="min-h-screen bg-[#F8F7FC] flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenAuth={() => {
          setAuthPrompt('');
          setAuthModalOpen(true);
        }}
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header className="lg:hidden sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-brand-100 px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandIdentity className="h-11 w-[190px]" />
          </div>
          <div className="flex items-center gap-2">
            {!user && (
              <button
                onClick={() => {
                  setAuthPrompt('');
                  setAuthModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <LogIn className="w-3.5 h-3.5" /> Đăng nhập
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-xl bg-brand-50 text-brand-700"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Workspace with TikTok-style vertical slide animation */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto overflow-x-hidden">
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
