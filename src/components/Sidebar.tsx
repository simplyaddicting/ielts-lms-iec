import React, { useState } from 'react';
import {
  Home,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Layers,
  Sparkles,
  Repeat2,
  Mic2,
  PlaySquare,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Flame,
  X,
  ShieldCheck,
  LogIn,
  LogOut
} from 'lucide-react';
import { NavSection } from '../types';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAuth: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  onOpenAuth
}) => {
  const { streakDays, goals } = useApp();
  const { user, signOut } = useAuth();
  const [skillsOpen, setSkillsOpen] = useState(true);
  const [reviewOpen, setReviewOpen] = useState(true);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleNav = (section: NavSection) => {
    onSelect(section);
    onCloseMobile();
  };

  const isSkillActive = ['reading', 'listening', 'writing', 'speaking'].includes(activeSection);
  const isReviewActive = ['review', 'vocabulary', 'paraphrase', 'dictation'].includes(activeSection);

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-brand-100/80 w-64 select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-brand-100/70 flex items-center justify-between">
        <button
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-3 text-left group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-500 flex items-center justify-center text-white shadow-glow-purple group-hover:scale-105 transition-transform">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <div className="font-extrabold text-[15px] tracking-tight text-brand-950 leading-tight">
              IELTS <span className="text-accent-500">Cô Hòa</span>
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Luyện thi chuẩn CBT
            </div>
          </div>
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-700"
          aria-label="Đóng menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        {/* Trang chủ */}
        <button
          onClick={() => handleNav('dashboard')}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeSection === 'dashboard'
              ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-glow-purple'
              : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span>Trang chủ</span>
        </button>

        {/* Kĩ năng */}
        <div className="pt-1">
          <button
            onClick={() => setSkillsOpen(!skillsOpen)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isSkillActive
                ? 'bg-brand-50 text-brand-800'
                : 'text-slate-600 hover:bg-brand-50/70 hover:text-brand-800'
            }`}
          >
            <span className="flex items-center gap-3">
              <Layers className="w-[18px] h-[18px] text-brand-600" />
              <span>Kĩ năng</span>
            </span>
            {skillsOpen ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <div
            className={`grid transition-all duration-300 ease-out ${
              skillsOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden ml-4 pl-3 border-l-2 border-brand-100 space-y-1">
              {[
                { id: 'reading' as NavSection, label: 'Reading', icon: BookOpen },
                { id: 'listening' as NavSection, label: 'Listening', icon: Headphones },
                { id: 'writing' as NavSection, label: 'Writing', icon: PenTool },
                { id: 'speaking' as NavSection, label: 'Speaking', icon: Mic }
              ].map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-accent-500 text-white shadow-glow-orange font-semibold translate-x-1'
                        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800 hover:translate-x-0.5'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ôn tập */}
        <div className="pt-1">
          <button
            onClick={() => setReviewOpen(!reviewOpen)}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              isReviewActive
                ? 'bg-brand-50 text-brand-800'
                : 'text-slate-600 hover:bg-brand-50/70 hover:text-brand-800'
            }`}
          >
            <span className="flex items-center gap-3">
              <Sparkles className="w-[18px] h-[18px] text-accent-500" />
              <span>Ôn tập</span>
            </span>
            {reviewOpen ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <div
            className={`grid transition-all duration-300 ease-out ${
              reviewOpen ? 'grid-rows-[1fr] opacity-100 mt-1' : 'grid-rows-[0fr] opacity-0'
            }`}
          >
            <div className="overflow-hidden ml-4 pl-3 border-l-2 border-brand-100 space-y-1">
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
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-accent-500 text-white shadow-glow-orange font-semibold translate-x-1'
                        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800 hover:translate-x-0.5'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Video hướng dẫn */}
        <div className="pt-1">
          <button
            onClick={() => handleNav('videos')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeSection === 'videos'
                ? 'bg-gradient-to-r from-brand-600 to-brand-700 text-white shadow-glow-purple'
                : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'
            }`}
          >
            <PlaySquare className="w-[18px] h-[18px]" />
            <span>Video hướng dẫn</span>
          </button>
        </div>

        {/* Admin CMS (chỉ hiện khi đăng nhập quyền Admin / Giáo viên) */}
        {user?.role === 'admin' && (
          <div className="pt-2 mt-2 border-t border-brand-100">
            <button
              onClick={() => handleNav('admin')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
                activeSection === 'admin'
                  ? 'bg-gradient-to-r from-accent-500 to-accent-600 text-white shadow-glow-orange'
                  : 'bg-accent-50 text-accent-700 hover:bg-accent-100'
              }`}
            >
              <ShieldCheck className="w-[18px] h-[18px]" />
              <span>Quản trị CMS</span>
            </button>
          </div>
        )}
      </nav>

      {/* Bottom Account & Goal Panel */}
      <div className="p-3.5 border-t border-brand-100/80 space-y-2.5">
        {/* Mini Goal Strip */}
        <div className="rounded-xl bg-gradient-to-r from-brand-900 to-brand-700 px-3.5 py-2.5 text-white flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-brand-200 font-semibold">
              Mục tiêu
            </div>
            <div className="text-base font-extrabold leading-tight">
              Band {goals.overall.toFixed(1)}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-bold bg-accent-500 px-2.5 py-1 rounded-full">
            <Flame className="w-3.5 h-3.5" />
            {streakDays} ngày
          </span>
        </div>

        {/* Account Box */}
        {user ? (
          <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-600 to-accent-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                {user.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-brand-950 truncate">{user.fullName}</div>
                <div className="text-[10px] font-semibold text-brand-600">
                  {user.role === 'admin' ? 'Giáo viên / Admin' : 'Học viên'}
                </div>
              </div>
            </div>
            <button
              onClick={() => setLogoutConfirmOpen(true)}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-white hover:text-rose-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => {
              onCloseMobile();
              onOpenAuth();
            }}
            className="w-full py-2.5 px-3.5 rounded-xl bg-white border-2 border-brand-200 hover:border-brand-500 hover:bg-brand-50 text-brand-800 font-bold text-xs flex items-center justify-center gap-2 transition-all"
          >
            <LogIn className="w-4 h-4 text-accent-500" />
            Đăng nhập / Đăng ký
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
            className="fixed inset-0 bg-brand-950/50 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}

      {/* Confirm Logout Popup */}
      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-brand-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-brand-100 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <LogOut className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-brand-950">
                Bạn muốn đăng xuất tài khoản?
              </h3>
              {user && (
                <p className="text-xs text-slate-500 mt-1">
                  Đang đăng nhập với <strong>{user.email}</strong>
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={() => setLogoutConfirmOpen(false)}
                className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                onClick={async () => {
                  setLogoutConfirmOpen(false);
                  onCloseMobile();
                  await signOut();
                }}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm"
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
