import React, { useState } from 'react';
import {
  Home,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Layers,
  Repeat2,
  Mic2,
  PlaySquare,
  ChevronDown,
  ChevronRight,
  Flame,
  X,
  ShieldCheck,
  LogIn,
  LogOut,
  BookmarkCheck,
  ClipboardCheck,
  GraduationCap,
  SlidersHorizontal,
  QrCode,
  Globe
} from 'lucide-react';
import { NavSection } from '../types';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { getPlanDisplayName } from '../utils/subscriptionConfig';
import { BrandIdentity } from './BrandIdentity';
import { SKILL_PALETTE, REVIEW_PALETTE } from '../utils/skillTheme';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAuth: () => void;
  onOpenDeviceCheck: () => void;
  onOpenUpgrade: () => void;
  onGoLanding: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  onOpenAuth,
  onOpenDeviceCheck,
  onOpenUpgrade,
  onGoLanding
}) => {
  const { streakDays, goals } = useApp();
  const { user, signOut } = useAuth();
  const { settings, effectivePlanId, subscription } = useSubscription();
  const [skillsOpen, setSkillsOpen] = useState(true);
  const [reviewOpen, setReviewOpen] = useState(true);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleNav = (section: NavSection) => {
    onSelect(section);
    onCloseMobile();
  };

  const isSkillActive = ['reading', 'listening', 'writing', 'speaking', 'fulltest'].includes(activeSection);
  const isReviewActive = ['review', 'vocabulary', 'paraphrase', 'dictation'].includes(activeSection);

  const navRowBase =
    'w-full h-9 flex items-center gap-2.5 px-3 rounded-lg text-[14px] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]';

  const content = (
    <div className="flex flex-col h-full bg-[#FDFBF7] border-r border-[#1F1B16]/[0.08] w-64 select-none">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[#1F1B16]/[0.08] flex items-center justify-between">
        <button
          onClick={() => handleNav('dashboard')}
          className="flex min-w-0 flex-1 items-center justify-center focus:outline-none"
        >
          <BrandIdentity className="h-12 w-full max-w-[208px]" />
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#5E554A] hover:bg-[#EFE9DF] hover:text-[#1F1B16] transition-colors duration-150"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {/* Trang chủ */}
        <button
          onClick={() => handleNav('dashboard')}
          className={`${navRowBase} ${
            activeSection === 'dashboard'
              ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium border border-[#1F1B16]/[0.08]'
              : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
          }`}
        >
          <Home
            className={`w-4 h-4 shrink-0 ${
              activeSection === 'dashboard' ? 'text-[#5B21B6]' : 'text-[#7B7266]'
            }`}
            strokeWidth={1.5}
          />
          <span>Trang chủ</span>
        </button>

        {/* Kĩ năng */}
        <div className="pt-4">
          <button
            onClick={() => setSkillsOpen(!skillsOpen)}
            className={`w-full h-9 flex items-center justify-between px-3 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
              isSkillActive
                ? 'text-[#1F1B16]'
                : 'text-[#7B7266] hover:text-[#1F1B16] hover:bg-[#EFE9DF]/50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 shrink-0 text-[#7B7266]" strokeWidth={1.5} />
              <span>Kĩ năng</span>
            </span>
            {skillsOpen ? (
              <ChevronDown className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
            )}
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              skillsOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden ml-3 pl-3 border-l border-[#1F1B16]/[0.08] space-y-1">
              {[
                { id: 'reading' as const, label: 'Reading', icon: BookOpen },
                { id: 'listening' as const, label: 'Listening', icon: Headphones },
                { id: 'writing' as const, label: 'Writing', icon: PenTool },
                { id: 'speaking' as const, label: 'Speaking', icon: Mic }
              ].map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const p = SKILL_PALETTE[item.id];
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    style={
                      active
                        ? { backgroundColor: p.softBg, color: p.textOnSoft, borderColor: p.softBorder }
                        : undefined
                    }
                    className={`${navRowBase} ${
                      active
                        ? 'font-medium border'
                        : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
                    }`}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: active ? p.ink : '#7B7266' }}
                      strokeWidth={1.5}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {/* Full Test (4 skills LRWS) */}
              <button
                onClick={() => handleNav('fulltest')}
                className={`${navRowBase} ${
                  activeSection === 'fulltest'
                    ? 'font-medium border bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/20'
                    : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
                }`}
              >
                <ClipboardCheck
                  className="w-4 h-4 shrink-0"
                  style={{ color: activeSection === 'fulltest' ? '#DC2626' : '#7B7266' }}
                  strokeWidth={1.5}
                />
                <span>Full Test</span>
              </button>
            </div>
          </div>
        </div>

        {/* Ôn tập */}
        <div className="pt-4">
          <button
            onClick={() => setReviewOpen(!reviewOpen)}
            className={`w-full h-9 flex items-center justify-between px-3 rounded-lg text-[13px] font-medium transition-colors duration-150 ${
              isReviewActive
                ? 'text-[#1F1B16]'
                : 'text-[#7B7266] hover:text-[#1F1B16] hover:bg-[#EFE9DF]/50'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <BookmarkCheck className="w-4 h-4 shrink-0 text-[#7B7266]" strokeWidth={1.5} />
              <span>Ôn tập</span>
            </span>
            {reviewOpen ? (
              <ChevronDown className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
            ) : (
              <ChevronRight className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
            )}
          </button>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              reviewOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden ml-3 pl-3 border-l border-[#1F1B16]/[0.08] space-y-1">
              {[
                { id: 'vocabulary' as NavSection, label: 'Từ vựng', icon: BookOpen },
                { id: 'paraphrase' as NavSection, label: 'Paraphrase', icon: Repeat2 },
                { id: 'dictation' as NavSection, label: 'Nghe chính tả', icon: Mic2 }
              ].map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    style={
                      active
                        ? { backgroundColor: REVIEW_PALETTE.softBg, color: REVIEW_PALETTE.textOnSoft }
                        : undefined
                    }
                    className={`${navRowBase} ${
                      active
                        ? 'font-medium border border-[#3F6212]/20'
                        : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
                    }`}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: active ? REVIEW_PALETTE.ink : '#7B7266' }}
                      strokeWidth={1.5}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Video hướng dẫn */}
        <div className="pt-4">
          <button
            onClick={() => handleNav('videos')}
            className={`${navRowBase} ${
              activeSection === 'videos'
                ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium border border-[#1F1B16]/[0.08]'
                : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
            }`}
          >
            <PlaySquare
              className={`w-4 h-4 shrink-0 ${
                activeSection === 'videos' ? 'text-[#5B21B6]' : 'text-[#7B7266]'
              }`}
              strokeWidth={1.5}
            />
            <span>Video hướng dẫn</span>
          </button>
        </div>

        {/* Teacher Portal & Admin CMS */}
        {(user?.role === 'teacher' || user?.role === 'admin') && (
          <div className="pt-4 mt-4 border-t border-[#1F1B16]/[0.08] space-y-1">
            <button
              onClick={() => handleNav('teacher')}
              className={`${navRowBase} ${
                activeSection === 'teacher'
                  ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium border border-[#1F1B16]/[0.08]'
                  : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
              }`}
            >
              <GraduationCap
                className={`w-4 h-4 shrink-0 ${
                  activeSection === 'teacher' ? 'text-[#5B21B6]' : 'text-[#7B7266]'
                }`}
                strokeWidth={1.5}
              />
              <span>Bảng điểm học viên</span>
            </button>

            {user?.role === 'admin' && (
              <button
                onClick={() => handleNav('admin')}
                className={`${navRowBase} ${
                  activeSection === 'admin'
                    ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium border border-[#1F1B16]/[0.08]'
                    : 'text-[#5E554A] font-normal hover:bg-[#EFE9DF]/60 hover:text-[#1F1B16]'
                }`}
              >
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    activeSection === 'admin' ? 'text-[#5B21B6]' : 'text-[#7B7266]'
                  }`}
                  strokeWidth={1.5}
                />
                <span>Quản trị CMS</span>
              </button>
            )}
          </div>
        )}
      </nav>

      {/* Bottom Account & Goal Panel */}
      <div className="p-4 border-t border-[#1F1B16]/[0.08] space-y-2">
        {/* Subscription Plan Strip (for students) */}
        {(!user || user.role === 'student') && (
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenUpgrade();
            }}
            className="w-full rounded-xl bg-[#F7F4EE] hover:bg-[#EFE9DF] border border-[#5B21B6]/20 px-3 py-2 text-left transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#7B7266]">Gói đang dùng</span>
              <QrCode className="w-3.5 h-3.5 text-[#5B21B6]" strokeWidth={1.5} />
            </div>
            <div className="text-[12px] font-medium text-[#1F1B16] truncate mt-0.5">
              {getPlanDisplayName(effectivePlanId, settings)}
            </div>
            <div className="text-[11px] text-[#5B21B6] mt-0.5">
              {effectivePlanId === 'free'
                ? subscription.freeFullTestUsed
                  ? 'Nâng cấp gói / Nhập mã →'
                  : 'Còn 1 Full Test miễn phí · Nâng cấp →'
                : subscription.isLifetime
                  ? 'Quyền nội bộ không giới hạn'
                  : subscription.expiresAt
                    ? `Hết hạn: ${subscription.expiresAt.slice(0, 10)}`
                    : 'Gia hạn / Đổi gói →'}
            </div>
          </button>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenDeviceCheck();
            }}
            className="h-8 flex items-center justify-center gap-1.5 px-2 rounded-lg text-[12px] text-[#5E554A] hover:bg-[#EFE9DF]/70 hover:text-[#1F1B16] border border-[#1F1B16]/[0.08] bg-[#F7F4EE]/70 transition-colors"
            title="Cài đặt Mic & Tai nghe"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#7B7266] shrink-0" strokeWidth={1.5} />
            <span className="truncate">Mic / Loa</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onGoLanding();
            }}
            className="h-8 flex items-center justify-center gap-1.5 px-2 rounded-lg text-[12px] text-[#5E554A] hover:bg-[#EFE9DF]/70 hover:text-[#1F1B16] border border-[#1F1B16]/[0.08] bg-[#F7F4EE]/70 transition-colors"
            title="Về trang giới thiệu & bảng giá"
          >
            <Globe className="w-3.5 h-3.5 text-[#7B7266] shrink-0" strokeWidth={1.5} />
            <span className="truncate">Trang chủ</span>
          </button>
        </div>

        {/* Mini Goal Strip */}
        <div className="rounded-xl bg-[#EEF2FF]/70 border border-[#4338CA]/15 px-3 py-2.5 flex items-center justify-between">
          <div>
            <div className="text-[12px] text-[#5E554A]">Mục tiêu</div>
            <div className="text-[15px] font-medium text-[#3730A3] font-mono tabular-nums leading-tight mt-0.5">
              Band {goals.overall.toFixed(1)}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] border border-[#B45309]/20 text-[12px] font-mono tabular-nums">
            <Flame className="w-3.5 h-3.5 text-[#B45309]" strokeWidth={1.5} />
            {streakDays} ngày
          </span>
        </div>

        {/* Account Box */}
        {user ? (
          <div className="rounded-xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EFE9DF] text-[#1F1B16] font-medium text-xs flex items-center justify-center shrink-0 border border-[#1F1B16]/[0.08]">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#1F1B16] truncate">{user.fullName}</div>
                <div className="text-[12px] text-[#7B7266]">
                  {user.role === 'admin'
                    ? 'Quản trị viên'
                    : user.role === 'teacher'
                      ? 'Giáo viên'
                      : 'Học viên'}
                </div>
              </div>
            </div>
            <button
              onClick={() => setLogoutConfirmOpen(true)}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#DC2626] transition-colors duration-150"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              onCloseMobile();
              onOpenAuth();
            }}
            className="w-full h-9 px-3 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white font-medium text-[13px] flex items-center justify-center gap-2 transition-colors duration-150"
          >
            <LogIn className="w-4 h-4" strokeWidth={1.5} />
            Đăng nhập
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F1B16]/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}

      {/* Confirm Logout Popup */}
      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
          <div className="bg-[#FDFBF7] rounded-2xl max-w-sm w-full p-6 shadow-floating border border-[#1F1B16]/[0.08] text-center space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#DC2626]/10 text-[#DC2626] flex items-center justify-center mx-auto">
              <LogOut className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-base font-medium text-[#1F1B16]">
                Bạn muốn đăng xuất tài khoản?
              </h3>
              {user && (
                <p className="text-[13px] text-[#5E554A] mt-1">
                  Đang đăng nhập với <span className="font-medium text-[#1F1B16]">{user.email}</span>
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                onClick={() => setLogoutConfirmOpen(false)}
                className="h-9 rounded-lg bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1F1B16] text-[13px] font-medium transition-colors duration-150"
              >
                Hủy
              </button>
              <button
                onClick={async () => {
                  setLogoutConfirmOpen(false);
                  onCloseMobile();
                  await signOut();
                }}
                className="h-9 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-medium transition-colors duration-150"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
