import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  PlaySquare,
  Check,
  QrCode,
  KeyRound,
  ClipboardCheck,
  Clock,
  Volume2,
  Menu,
  X,
  LogIn,
  UserPlus,
  LogOut,
  ChevronDown,
  LayoutDashboard
} from 'lucide-react';
import { PaidPlanId, PlanDurationMonths } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { BrandIdentity } from './BrandIdentity';
import {
  PAID_PLAN_ORDER,
  formatVnd,
  getPlanDisplayName,
  getPlanPrice
} from '../utils/subscriptionConfig';

interface LandingPageProps {
  onGoDashboard: (targetSection?: 'dashboard' | 'fulltest' | 'videos') => void;
  onOpenAuth: (prompt?: string, mode?: 'login' | 'register') => void;
  onOpenCheckout: (planId: PaidPlanId, months: PlanDurationMonths, tab?: 'qr' | 'code') => void;
}

type RevealVariant = 'up' | 'left' | 'right' | 'pop';

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  delayMs?: number;
  className?: string;
}

/**
 * Scroll-linked bidirectional reveal:
 * - Fades / slides / pops IN smoothly when entering viewport.
 * - Gently resets OUT when scrolled back below the viewport so re-scrolling replays cleanly.
 */
const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  variant = 'up',
  delayMs = 0,
  className = ''
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
          } else if (entry.boundingClientRect.top > window.innerHeight * 0.95) {
            setVisible(false);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenClass =
    variant === 'left'
      ? 'reveal-hidden-left'
      : variant === 'right'
        ? 'reveal-hidden-right'
        : variant === 'pop'
          ? 'reveal-hidden-pop'
          : 'reveal-hidden-up';

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${visible ? delayMs : 0}ms` }}
      className={`reveal-base ${variant === 'pop' ? 'reveal-pop' : ''} ${
        visible ? 'reveal-visible' : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
};

type PreviewTab = 'speaking' | 'writing' | 'cbt';

const SAMPLE_WORDS = [
  {
    word: 'sustainable',
    ipa: '/səˈsteɪ.nə.bəl/',
    note: 'Phát âm rõ ràng, nhấn đúng âm tiết thứ 2',
    tone: 'good' as const
  },
  {
    word: 'transport',
    ipa: '/ˈtræn.spɔːt/',
    note: 'Âm đầu và âm cuối /t/ chuẩn xác',
    tone: 'good' as const
  },
  {
    word: 'in-VI-ron-ment',
    ipa: '/ɪnˈvaɪ.rən.mənt/',
    note: 'Cần nhấn mạnh âm tiết VI và bật rõ âm đuôi /t/',
    tone: 'error' as const
  },
  {
    word: 'developed',
    ipa: '/dɪˈvel.əpt/',
    note: 'Đuôi -ed đọc là /t/, tránh bỏ âm cuối khi nói nhanh',
    tone: 'minor' as const
  }
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onGoDashboard,
  onOpenAuth,
  onOpenCheckout
}) => {
  const { user, signOut } = useAuth();
  const { settings, effectivePlanId } = useSubscription();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountMenuOpen]);

  // Scroll progress bar + elevated header state
  const [scrollProgress, setScrollProgress] = useState(0);
  const [headerScrolled, setHeaderScrolled] = useState(false);

  // Interactive Hero Preview state
  const [previewTab, setPreviewTab] = useState<PreviewTab>('speaking');
  const [activeWordIdx, setActiveWordIdx] = useState(2);
  const [animatedOverall, setAnimatedOverall] = useState(0);

  // Per-plan selected billing duration on pricing cards
  const [selectedDurations, setSelectedDurations] = useState<Record<PaidPlanId, PlanDurationMonths>>({
    combo_all: 3,
    four_skills: 3,
    video_study: 3,
    writing_only: 3,
    speaking_only: 3
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setHeaderScrolled(y > 12);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Smooth count-up for hero overall band score (0.0 -> 7.0)
  useEffect(() => {
    const target = 7.0;
    const durationMs = 850;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedOverall(eased * target);
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleStartFreeTrial = () => {
    if (!user) {
      onOpenAuth(
        'Tạo tài khoản miễn phí để làm ngay 1 bài Full Test 4 kĩ năng và xem 1 video hướng dẫn.',
        'register'
      );
      return;
    }
    onGoDashboard('fulltest');
  };

  const userRoleOrPlanLabel = user
    ? user.role === 'admin'
      ? 'Quản trị viên'
      : user.role === 'teacher'
        ? 'Giáo viên'
        : getPlanDisplayName(effectivePlanId, settings)
    : '';

  const activeWord = SAMPLE_WORDS[activeWordIdx];

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1F1B16] flex flex-col">
      {/* Quiet Sticky Header with Scroll Progress Indicator */}
      <header
        className={`sticky top-0 z-30 backdrop-blur transition-[background-color,box-shadow,border-color] duration-200 border-b ${
          headerScrolled
            ? 'bg-[#FDFBF7]/95 border-[#1F1B16]/[0.12] shadow-sm'
            : 'bg-[#FDFBF7]/85 border-[#1F1B16]/[0.06]'
        }`}
      >
        <div
          aria-hidden="true"
          className="h-[2px] bg-[#5B21B6] origin-left transition-transform duration-75"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />

        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="/" className="flex items-center shrink-0 focus:outline-none">
            <BrandIdentity className="h-11 w-[190px]" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[14px] text-[#5E554A]">
            <a href="#tinh-nang" className="hover:text-[#1F1B16] transition-colors duration-150">
              Tính năng phòng thi
            </a>
            <a href="#lo-trinh" className="hover:text-[#1F1B16] transition-colors duration-150">
              Quy trình học thử
            </a>
            <a href="#bang-gia" className="hover:text-[#1F1B16] transition-colors duration-150">
              Bảng giá gói học
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => onGoDashboard('dashboard')}
                  className="group h-9 px-3.5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150"
                >
                  <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
                  Vào góc học tập
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.5} />
                </button>

                {/* Logged-in User Avatar & Account Menu */}
                <div ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((v) => !v)}
                    aria-expanded={accountMenuOpen}
                    aria-haspopup="menu"
                    className="h-9 pl-1.5 pr-2.5 rounded-lg bg-[#F7F4EE] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] inline-flex items-center gap-2 transition-colors duration-150"
                  >
                    <span className="relative w-6 h-6 rounded-md bg-[#5B21B6] text-white text-[12px] font-medium flex items-center justify-center shrink-0">
                      {user.fullName.charAt(0).toUpperCase()}
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A34A] ring-2 ring-[#F7F4EE]"
                      />
                    </span>
                    <span className="text-left leading-tight max-w-[132px]">
                      <span className="block text-[12px] font-medium text-[#1F1B16] truncate">
                        {user.fullName}
                      </span>
                      <span className="block text-[10px] text-[#7B7266] truncate">
                        {userRoleOrPlanLabel}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#7B7266] transition-transform duration-150 ${
                        accountMenuOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={1.5}
                    />
                  </button>

                  {accountMenuOpen && (
                    <div
                      role="menu"
                      className="animate-landing-drawer absolute right-0 mt-2 w-64 rounded-xl bg-[#FDFBF7] border border-[#1F1B16]/[0.12] shadow-floating p-2 space-y-1 z-40"
                    >
                      <div className="px-3 py-2 border-b border-[#1F1B16]/[0.08]">
                        <div className="text-[13px] font-medium text-[#1F1B16] truncate">
                          {user.fullName}
                        </div>
                        <div className="text-[11px] text-[#7B7266] truncate">{user.email}</div>
                        <div className="mt-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#EEF2FF] text-[#3730A3] text-[11px] font-medium">
                          {userRoleOrPlanLabel}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onGoDashboard('dashboard');
                        }}
                        className="w-full h-9 px-3 rounded-lg text-left text-[13px] text-[#1F1B16] hover:bg-[#EFE9DF] inline-flex items-center gap-2 transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                        Vào góc học tập (/dashboard)
                      </button>

                      {user.role === 'student' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenCheckout('combo_all', 3, 'qr');
                          }}
                          className="w-full h-9 px-3 rounded-lg text-left text-[13px] text-[#1F1B16] hover:bg-[#EFE9DF] inline-flex items-center gap-2 transition-colors"
                        >
                          <QrCode className="w-4 h-4 text-[#5E554A]" strokeWidth={1.5} />
                          Nâng cấp gói / Nhập mã
                        </button>
                      )}

                      <div className="pt-1 border-t border-[#1F1B16]/[0.08]">
                        <button
                          type="button"
                          onClick={async () => {
                            setAccountMenuOpen(false);
                            await signOut();
                          }}
                          className="w-full h-9 px-3 rounded-lg text-left text-[13px] text-[#DC2626] hover:bg-[#FEF2F2] inline-flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-4 h-4" strokeWidth={1.5} />
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('', 'login')}
                  className="h-9 px-3.5 rounded-lg border border-[#1F1B16]/[0.14] bg-[#FDFBF7] hover:bg-[#EFE9DF] active:scale-[0.98] text-[13px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150"
                >
                  <LogIn className="w-4 h-4 text-[#5E554A]" strokeWidth={1.5} />
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('', 'register')}
                  className="group h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-[13px] font-medium inline-flex items-center gap-1.5 transition-[background-color,transform] duration-150"
                >
                  <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                  Đăng ký
                </button>
              </>
            )}
          </div>

          {/* Mobile Quick Auth Status + Menu Toggle */}
          <div className="md:hidden flex items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className="h-9 pl-1.5 pr-2.5 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] inline-flex items-center gap-1.5"
                title={user.fullName}
              >
                <span className="relative w-6 h-6 rounded-md bg-[#5B21B6] text-white text-[11px] font-medium flex items-center justify-center">
                  {user.fullName.charAt(0).toUpperCase()}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#16A34A] ring-2 ring-[#F7F4EE]"
                  />
                </span>
                <span className="text-[12px] font-medium text-[#1F1B16] max-w-[84px] truncate">
                  {user.fullName.split(' ').slice(-1)[0]}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('', 'login')}
                className="h-9 px-3 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                Đăng nhập
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="p-2 rounded-lg text-[#1F1B16] hover:bg-[#EFE9DF] active:scale-95 transition-[background-color,transform] duration-150"
              aria-label="Mở menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden animate-landing-drawer border-t border-[#1F1B16]/[0.08] bg-[#FDFBF7] px-4 py-4 space-y-3 text-[14px]">
            {user && (
              <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-3 flex items-center gap-3">
                <div className="relative w-9 h-9 rounded-lg bg-[#5B21B6] text-white text-[13px] font-medium flex items-center justify-center shrink-0">
                  {user.fullName.charAt(0).toUpperCase()}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#16A34A] ring-2 ring-[#F7F4EE]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-[#1F1B16] truncate">
                    {user.fullName}
                  </div>
                  <div className="text-[11px] text-[#7B7266] truncate">
                    {user.email} · {userRoleOrPlanLabel}
                  </div>
                </div>
              </div>
            )}

            <a
              href="#tinh-nang"
              onClick={() => setMobileNavOpen(false)}
              className="block py-1.5 text-[#5E554A] hover:text-[#1F1B16]"
            >
              Tính năng phòng thi
            </a>
            <a
              href="#lo-trinh"
              onClick={() => setMobileNavOpen(false)}
              className="block py-1.5 text-[#5E554A] hover:text-[#1F1B16]"
            >
              Quy trình học thử
            </a>
            <a
              href="#bang-gia"
              onClick={() => setMobileNavOpen(false)}
              className="block py-1.5 text-[#5E554A] hover:text-[#1F1B16]"
            >
              Bảng giá gói học
            </a>
            <div className="pt-2 border-t border-[#1F1B16]/[0.08] flex items-center gap-2.5">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onGoDashboard('dashboard');
                    }}
                    className="flex-1 h-10 rounded-lg bg-[#5B21B6] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
                    Vào góc học tập
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileNavOpen(false);
                      await signOut();
                    }}
                    className="h-10 px-3.5 rounded-lg border border-[#DC2626]/25 bg-[#FEF2F2] text-[#DC2626] text-[13px] font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    Thoát
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('', 'login');
                    }}
                    className="flex-1 h-10 rounded-lg border border-[#1F1B16]/[0.14] bg-[#F7F4EE] text-[#1F1B16] text-[13px] font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <LogIn className="w-4 h-4" strokeWidth={1.5} />
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('', 'register');
                    }}
                    className="flex-1 h-10 rounded-lg bg-[#5B21B6] text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                    Đăng ký
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 overflow-x-clip">
        {/* Asymmetric Split Hero with Staggered Entrance */}
        <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-6 space-y-6">
              <div
                style={{ animationDelay: '40ms' }}
                className="animate-landing-pop inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#EFE9DF] border border-[#1F1B16]/[0.08] text-[12px] font-mono text-[#5E554A]"
              >
                IELTS Cô Hòa · Phòng thi máy tính CBT
              </div>

              <h1
                style={{ animationDelay: '110ms' }}
                className="animate-landing-fade-up text-[32px] sm:text-[42px] leading-[1.14] font-medium tracking-[-0.02em] text-[#1F1B16]"
              >
                Luyện thi IELTS 4 kĩ năng trên giao diện thi máy thật, chấm điểm chi tiết từng câu
              </h1>

              <p
                style={{ animationDelay: '190ms' }}
                className="animate-landing-fade-up text-[15px] sm:text-[16px] leading-[1.6] text-[#5E554A] max-w-xl"
              >
                Tạo tài khoản để làm thử miễn phí 1 bài Full Test đủ 4 kĩ năng L-R-W-S cùng 1 video chiến thuật của trung tâm. Xem kết quả thực tế trước khi chọn gói học phù hợp với nhu cầu của bạn.
              </p>

              <div
                style={{ animationDelay: '270ms' }}
                className="animate-landing-fade-up flex flex-wrap items-center gap-3 pt-1"
              >
                <button
                  type="button"
                  onClick={handleStartFreeTrial}
                  className="group h-11 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] active:scale-[0.98] text-white text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150"
                >
                  Làm Full Test miễn phí
                  <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-1" strokeWidth={1.5} />
                </button>
                <a
                  href="#bang-gia"
                  className="h-11 px-5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] active:scale-[0.98] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[14px] font-medium inline-flex items-center gap-2 transition-[background-color,transform] duration-150"
                >
                  Xem các gói học
                </a>
              </div>

              <div
                style={{ animationDelay: '350ms' }}
                className="animate-landing-fade-up pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#7B7266]"
              >
                <span>Miễn phí 1 Full Test 4 kĩ năng</span>
                <span>1 Video hướng dẫn xem trước</span>
                <span>Mở khóa nhanh qua VietQR</span>
              </div>
            </div>

            {/* Right Moment: Interactive IELTS Score Sheet & Pronunciation Preview */}
            <div style={{ animationDelay: '180ms' }} className="lg:col-span-6 animate-landing-slide-left">
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.1] shadow-card overflow-hidden transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-floating">
                {/* Preview Top Chrome */}
                <div className="px-5 py-3.5 bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[13px] font-medium text-[#1F1B16]">
                    <ClipboardCheck className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                    Phiếu điểm Full Test CBT · Mẫu kết quả thực tế
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-mono tabular-nums text-[#5E554A]">
                    <Clock className="w-3.5 h-3.5 text-[#7B7266]" strokeWidth={1.5} />
                    02:45:00
                  </span>
                </div>

                {/* Overall + 4 Skill Scores */}
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#1F1B16]/[0.08]">
                    <div>
                      <div className="text-[12px] text-[#7B7266]">Điểm tổng hợp 4 kĩ năng</div>
                      <div className="text-[15px] font-medium text-[#1F1B16] mt-0.5">
                        Full Test 01 — Academic CBT
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#7B7266]">Overall Band</div>
                      <div className="text-[32px] leading-none font-mono font-medium tabular-nums text-[#5B21B6]">
                        {animatedOverall.toFixed(1)}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Listening', band: '7.5', meta: '33/40 câu', accent: 'border-t-[#B45309]', delay: '260ms' },
                      { label: 'Reading', band: '7.0', meta: '31/40 câu', accent: 'border-t-[#4338CA]', delay: '320ms' },
                      { label: 'Writing', band: '6.5', meta: '4 tiêu chí', accent: 'border-t-[#0F766E]', delay: '380ms' },
                      { label: 'Speaking', band: '7.0', meta: 'Phát âm từ', accent: 'border-t-[#BE123C]', delay: '440ms' }
                    ].map((s) => (
                      <div
                        key={s.label}
                        style={{ animationDelay: s.delay }}
                        className={`animate-landing-pop rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] border-t-2 ${s.accent} p-3 transition-[transform,border-color] duration-200 hover:-translate-y-0.5`}
                      >
                        <div className="text-[12px] text-[#5E554A]">{s.label}</div>
                        <div className="text-[20px] font-mono font-medium tabular-nums text-[#1F1B16] mt-1">
                          {s.band}
                        </div>
                        <div className="text-[11px] font-mono text-[#7B7266]">{s.meta}</div>
                      </div>
                    ))}
                  </div>

                  {/* Interactive Detail Tabs inside Preview Card */}
                  <div className="space-y-3">
                    <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06] text-[12px]">
                      {(
                        [
                          { id: 'speaking', label: 'Speaking · Phát âm' },
                          { id: 'writing', label: 'Writing · Sửa lỗi' },
                          { id: 'cbt', label: 'CBT · Reading/Listening' }
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setPreviewTab(t.id)}
                          className={`px-2.5 py-1 rounded-md font-medium transition-[background-color,color] duration-150 ${
                            previewTab === t.id
                              ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                              : 'text-[#5E554A] hover:text-[#1F1B16]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {previewTab === 'speaking' && (
                      <div
                        key="tab-speaking"
                        className="animate-landing-price rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium text-[#1F1B16] inline-flex items-center gap-1.5">
                            <Volume2 className="w-3.5 h-3.5 text-[#5B21B6]" strokeWidth={1.5} />
                            Bấm từng từ để xem trọng âm & IPA
                          </span>
                          <span className="font-mono text-[#7B7266]">Part 2 · 01:52</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[12px] font-mono">
                          {SAMPLE_WORDS.map((w, idx) => {
                            const selected = idx === activeWordIdx;
                            const toneClass =
                              w.tone === 'good'
                                ? 'bg-[#F0FDF4] text-[#166534] border-[#16A34A]/25'
                                : w.tone === 'error'
                                  ? 'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/25'
                                  : 'bg-[#FFFBEB] text-[#92400E] border-[#B45309]/25';
                            return (
                              <button
                                key={w.word}
                                type="button"
                                onClick={() => setActiveWordIdx(idx)}
                                className={`px-2.5 py-1 rounded border transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 active:scale-95 ${toneClass} ${
                                  selected ? 'ring-2 ring-[#5B21B6]/40' : ''
                                }`}
                              >
                                {w.word}
                              </button>
                            );
                          })}
                        </div>
                        <div
                          key={activeWord.word}
                          className="animate-landing-price text-[12px] text-[#5E554A] pt-1 border-t border-[#1F1B16]/[0.06] flex flex-wrap items-center justify-between gap-2"
                        >
                          <span>{activeWord.note}</span>
                          <span className="font-mono text-[#5B21B6]">{activeWord.ipa}</span>
                        </div>
                      </div>
                    )}

                    {previewTab === 'writing' && (
                      <div
                        key="tab-writing"
                        className="animate-landing-price rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2 text-[12px]"
                      >
                        <div className="flex items-center justify-between font-medium text-[#1F1B16]">
                          <span>Writing Task 1 · Line Graph (178 từ)</span>
                          <span className="font-mono text-[#0F766E]">TA 7 · CC 7 · LR 6 · GRA 6</span>
                        </div>
                        <div className="text-[#991B1B] line-through">
                          The chart show that people use more car in 2010.
                        </div>
                        <div className="text-[#166534] font-medium">
                          → The graph illustrates a sharp increase in private car usage in 2010.
                        </div>
                      </div>
                    )}

                    {previewTab === 'cbt' && (
                      <div
                        key="tab-cbt"
                        className="animate-landing-price rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2 text-[12px] text-[#5E554A]"
                      >
                        <div className="font-medium text-[#1F1B16]">
                          Mô phỏng phòng thi máy tính chuẩn IDP / BC
                        </div>
                        <p>
                          Chia đôi màn hình kéo giãn, giữ nguyên highlight khi đổi Passage, kéo thả Matching Headings và cảnh báo tự động ở mốc 15 phút & 5 phút.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Student Journey (Staggered Pop / Slide Up on Scroll) */}
        <section id="lo-trinh" className="border-y border-[#1F1B16]/[0.08] bg-[#FDFBF7]">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <ScrollReveal variant="up" className="max-w-2xl mb-8">
              <h2 className="text-[24px] sm:text-[28px] font-medium text-[#1F1B16]">
                Trải nghiệm đầy đủ trước khi quyết định đăng ký
              </h2>
              <p className="text-[14px] text-[#5E554A] mt-1.5">
                Bốn bước đơn giản từ lúc tạo tài khoản đến khi mở khóa toàn bộ kho đề trong Dashboard.
              </p>
            </ScrollReveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: 'Tạo tài khoản miễn phí',
                  desc: 'Đăng ký nhanh bằng email trong 30 giây, lưu trọn lịch sử làm bài và biểu đồ tiến độ.'
                },
                {
                  step: '02',
                  title: 'Làm 1 Full Test & xem 1 Video',
                  desc: 'Trải nghiệm trọn vẹn 1 đề Full Test 4 kĩ năng chuẩn CBT và xem trước 1 video bài giảng.'
                },
                {
                  step: '03',
                  title: 'Nhận điểm & tự đánh giá',
                  desc: 'Xem điểm Band từng kĩ năng, bài sửa Writing 4 tiêu chí và phân tích phát âm Speaking.'
                },
                {
                  step: '04',
                  title: 'Chọn gói & quét VietQR',
                  desc: 'Mua đúng gói bạn cần qua mã QR ngân hàng của trung tâm hoặc nhập mã kích hoạt để học tiếp.'
                }
              ].map((item, idx) => (
                <ScrollReveal key={item.step} variant="pop" delayMs={idx * 85}>
                  <div className="h-full rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-5 space-y-2.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-[#5B21B6]/30 hover:shadow-card">
                    <div className="text-[13px] font-mono font-medium text-[#5B21B6]">
                      Bước {item.step}
                    </div>
                    <div className="text-[15px] font-medium text-[#1F1B16]">{item.title}</div>
                    <p className="text-[13px] text-[#5E554A] leading-relaxed">{item.desc}</p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Integrated Features (Alternating Slide-Left / Slide-Right Reveals) */}
        <section id="tinh-nang" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <ScrollReveal variant="up" className="max-w-2xl mb-10">
            <h2 className="text-[24px] sm:text-[28px] font-medium text-[#1F1B16]">
              Mọi công cụ cần thiết cho một kì thi IELTS chuẩn máy tính
            </h2>
            <p className="text-[14px] text-[#5E554A] mt-1.5">
              Thiết kế bám sát thao tác thi CBT thật tại IDP và British Council, giúp bạn làm quen áp lực thời gian ngay tại nhà.
            </p>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                icon: BookOpen,
                color: 'text-[#4338CA]',
                topBorder: 'border-t-[#4338CA]',
                title: 'Reading & Listening chuẩn phòng thi CBT',
                desc: 'Chia đôi màn hình kéo giãn linh hoạt, bôi đen highlight giữ nguyên khi đổi Passage, kéo thả Matching Headings / Map Diagram, khóa tua audio trong chế độ Thi thử và cảnh báo mốc 15 phút, 5 phút.',
                variant: 'left' as const,
                delay: 0
              },
              {
                icon: PenTool,
                color: 'text-[#0F766E]',
                topBorder: 'border-t-[#0F766E]',
                title: 'Chấm Writing Task 1 & Task 2 chi tiết',
                desc: 'Đủ các dạng Line, Bar, Pie, Table, Mixed, Process, Map và Essay. Đọc trực tiếp biểu đồ/hình ảnh đề bài, chấm theo 4 tiêu chí IELTS, chỉ rõ lỗi từng câu và viết lại đoạn nâng cấp Band 8.0.',
                variant: 'right' as const,
                delay: 80
              },
              {
                icon: Mic,
                color: 'text-[#BE123C]',
                topBorder: 'border-t-[#BE123C]',
                title: 'Speaking xuyên suốt & sửa phát âm từng từ',
                desc: 'Tự đọc câu hỏi, đếm ngược 5 giây suy nghĩ, 1 phút nháp Part 2 và tự động ghi âm nối tiếp. Chấm song song nền không lo mất bài, hiển thị IPA, trọng âm và lỗi âm đuôi cho từng từ đã nói.',
                variant: 'left' as const,
                delay: 120
              },
              {
                icon: PlaySquare,
                color: 'text-[#B45309]',
                topBorder: 'border-t-[#B45309]',
                title: 'Video hướng dẫn & Bộ công cụ Ôn tập nền tảng',
                desc: 'Hệ thống bài giảng chiến thuật 4 kĩ năng do giáo viên trung tâm biên soạn, kết hợp Flashcard Từ vựng học thuật, luyện Paraphrase và Nghe chính tả (Dictation) giúp củng cố nền tảng mỗi ngày.',
                variant: 'right' as const,
                delay: 200
              }
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <ScrollReveal key={feat.title} variant={feat.variant} delayMs={feat.delay}>
                  <div
                    className={`group h-full rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] border-t-2 ${feat.topBorder} p-6 space-y-3 shadow-card transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-floating`}
                  >
                    <div className="flex items-center gap-2.5 text-[16px] font-medium text-[#1F1B16]">
                      <Icon
                        className={`w-4 h-4 ${feat.color} transition-transform duration-200 group-hover:scale-110`}
                        strokeWidth={1.5}
                      />
                      {feat.title}
                    </div>
                    <p className="text-[14px] text-[#5E554A] leading-relaxed">{feat.desc}</p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* Subscription Plans (Pop-in Cards + Animated Price Switch) */}
        <section id="bang-gia" className="border-t border-[#1F1B16]/[0.08] bg-[#FDFBF7]">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
            <ScrollReveal
              variant="up"
              className="flex flex-col md:flex-row md:items-end justify-between gap-4"
            >
              <div className="max-w-2xl">
                <h2 className="text-[24px] sm:text-[28px] font-medium text-[#1F1B16]">
                  Bảng giá các gói học linh hoạt theo nhu cầu
                </h2>
                <p className="text-[14px] text-[#5E554A] mt-1.5">
                  Chọn đúng kĩ năng bạn cần cải thiện hoặc gói Combo trọn bộ. Thanh toán trực tiếp bằng VietQR ngân hàng trung tâm hoặc kích hoạt bằng mã.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenCheckout('combo_all', 3, 'code')}
                className="h-9 px-3.5 rounded-lg bg-[#F7F4EE] hover:bg-[#EFE9DF] active:scale-[0.98] border border-[#1F1B16]/[0.12] text-[13px] font-medium text-[#1F1B16] inline-flex items-center gap-2 self-start md:self-auto transition-[background-color,transform] duration-150"
              >
                <KeyRound className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                Đã có mã kích hoạt?
              </button>
            </ScrollReveal>

            {/* Top Row: 3 Main Plans */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {PAID_PLAN_ORDER.slice(0, 3).map((pid, idx) => {
                const plan = settings.plans[pid];
                const duration = selectedDurations[pid];
                const price = getPlanPrice(plan, duration);
                const monthly = Math.round(price / duration);
                const isHighlight = Boolean(plan.highlighted);

                return (
                  <ScrollReveal key={pid} variant="pop" delayMs={idx * 90}>
                    <div
                      className={`h-full rounded-2xl p-6 flex flex-col justify-between gap-6 border transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-floating ${
                        isHighlight
                          ? 'bg-[#F7F4EE] border-[#5B21B6] border-t-4 shadow-card'
                          : 'bg-[#F7F4EE] border-[#1F1B16]/[0.09] hover:border-[#1F1B16]/20'
                      }`}
                    >
                      <div className="space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-[18px] font-medium text-[#1F1B16]">{plan.name}</h3>
                            <p className="text-[13px] text-[#5E554A] mt-1">{plan.tagline}</p>
                          </div>
                          {plan.badge && (
                            <span className="px-2.5 py-1 rounded-md bg-[#EEF2FF] text-[#3730A3] text-[11px] font-medium shrink-0">
                              {plan.badge}
                            </span>
                          )}
                        </div>

                        {/* Duration Selector */}
                        <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06]">
                          {plan.allowedDurations.map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() =>
                                setSelectedDurations((prev) => ({ ...prev, [pid]: m }))
                              }
                              className={`px-3 py-1 rounded-md text-[12px] font-medium transition-[background-color,color,transform] duration-150 active:scale-95 ${
                                duration === m
                                  ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                                  : 'text-[#5E554A] hover:text-[#1F1B16]'
                              }`}
                            >
                              {m} tháng
                            </button>
                          ))}
                        </div>

                        <div key={`${pid}-${duration}`} className="animate-landing-price">
                          <div className="text-[28px] font-mono font-medium tabular-nums text-[#1F1B16]">
                            {formatVnd(price)}
                          </div>
                          <div className="text-[12px] font-mono text-[#7B7266]">
                            ~{formatVnd(monthly)} / tháng · thanh toán 1 lần cho {duration} tháng
                          </div>
                        </div>

                        <ul className="space-y-2.5 pt-2 border-t border-[#1F1B16]/[0.08]">
                          {plan.features.map((feat, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-[13px] text-[#5E554A]"
                            >
                              <Check
                                className="w-4 h-4 text-[#5B21B6] shrink-0 mt-0.5"
                                strokeWidth={1.75}
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenCheckout(pid, duration, 'qr')}
                        className={`h-10 w-full rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 active:scale-[0.98] ${
                          isHighlight
                            ? 'bg-[#5B21B6] hover:bg-[#4C1D95] text-white'
                            : 'bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.14] text-[#1F1B16]'
                        }`}
                      >
                        <QrCode className="w-4 h-4" strokeWidth={1.5} />
                        Đăng ký gói {duration} tháng
                      </button>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>

            {/* Bottom Row: 2 Single-Skill AI Plans */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {PAID_PLAN_ORDER.slice(3).map((pid, idx) => {
                const plan = settings.plans[pid];
                const duration = selectedDurations[pid];
                const price = getPlanPrice(plan, duration);
                const monthly = Math.round(price / duration);

                return (
                  <ScrollReveal key={pid} variant={idx === 0 ? 'left' : 'right'} delayMs={idx * 90}>
                    <div className="h-full rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.09] hover:border-[#1F1B16]/20 p-6 flex flex-col justify-between gap-5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:shadow-floating">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <h3 className="text-[17px] font-medium text-[#1F1B16]">{plan.name}</h3>
                            <p className="text-[13px] text-[#5E554A] mt-0.5">{plan.tagline}</p>
                          </div>

                          <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06] shrink-0">
                            {plan.allowedDurations.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() =>
                                  setSelectedDurations((prev) => ({ ...prev, [pid]: m }))
                                }
                                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-[background-color,color,transform] duration-150 active:scale-95 ${
                                  duration === m
                                    ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                                    : 'text-[#5E554A] hover:text-[#1F1B16]'
                                }`}
                              >
                                {m}T
                              </button>
                            ))}
                          </div>
                        </div>

                        <div
                          key={`${pid}-${duration}`}
                          className="animate-landing-price flex items-baseline gap-3"
                        >
                          <span className="text-[24px] font-mono font-medium tabular-nums text-[#1F1B16]">
                            {formatVnd(price)}
                          </span>
                          <span className="text-[12px] font-mono text-[#7B7266]">
                            (~{formatVnd(monthly)}/tháng)
                          </span>
                        </div>

                        <ul className="space-y-2 pt-2 border-t border-[#1F1B16]/[0.08]">
                          {plan.features.map((feat, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-[13px] text-[#5E554A]"
                            >
                              <Check
                                className="w-4 h-4 text-[#5B21B6] shrink-0 mt-0.5"
                                strokeWidth={1.75}
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenCheckout(pid, duration, 'qr')}
                        className="h-10 w-full rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] active:scale-[0.98] border border-[#1F1B16]/[0.14] text-[#1F1B16] text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-[background-color,transform] duration-150"
                      >
                        <QrCode className="w-4 h-4" strokeWidth={1.5} />
                        Chọn {plan.shortName} · {duration} tháng
                      </button>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1F1B16]/[0.08] bg-[#F7F4EE]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#5E554A]">
          <div className="flex items-center gap-3">
            <Headphones className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
            <span>Hệ thống luyện thi IELTS Cô Hòa (IEC) · Giao diện thi máy tính chuẩn CBT</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onGoDashboard('videos')}
              className="hover:text-[#1F1B16] transition-colors"
            >
              Xem 1 Video học thử
            </button>
            <button
              type="button"
              onClick={() => onGoDashboard('dashboard')}
              className="font-medium text-[#5B21B6] hover:underline"
            >
              Vào /dashboard →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
