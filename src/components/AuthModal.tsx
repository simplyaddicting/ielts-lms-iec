import React, { useState } from 'react';
import { X, Mail, Lock, User, ShieldCheck, GraduationCap, Cloud, HardDrive } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const { signIn, signUp, isCloudMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    if (mode === 'login') {
      const res = await signIn(email, password);
      if (res.error) setError(res.error);
      else onClose();
    } else {
      const res = await signUp(fullName, email, password, 'student');
      if (res.error) setError(res.error);
      else {
        setInfo(res.message || 'Đăng ký thành công!');
        if (!isCloudMode) onClose();
      }
    }
    setSubmitting(false);
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError('');
    setSubmitting(true);
    const res = await signIn(demoEmail, demoPass);
    setSubmitting(false);
    if (res.error) setError(res.error);
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-950/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-brand-100 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Brand + Mode Indicator */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-700 to-accent-500 text-white flex items-center justify-center shadow-glow-purple">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              {mode === 'login' ? 'Đăng nhập IELTS Cô Hòa' : 'Tạo tài khoản Học viên'}
            </h2>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              {isCloudMode ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-500" /> Kết nối Supabase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-accent-500" /> Chế độ Local Demo (chưa cần cấu hình)
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 bg-brand-50 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfo('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              mode === 'login' ? 'bg-brand-600 text-white shadow-sm' : 'text-brand-800'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setInfo('');
            }}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              mode === 'register' ? 'bg-accent-500 text-white shadow-sm' : 'text-brand-800'
            }`}
          >
            Đăng ký mới
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Họ và tên</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Trần Gia Huy"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Mật khẩu</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm shadow-glow-purple hover:opacity-95 disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
              ? 'Đăng nhập ngay'
              : 'Tạo tài khoản'}
          </button>
        </form>

        {/* Quick Demo Accounts (only shown in Local Mode) */}
        {!isCloudMode && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Đăng nhập nhanh để dùng thử
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => quickLogin('admin@ieltscohoa.vn', 'admin123')}
                className="p-2.5 rounded-xl border border-brand-200 bg-brand-50/70 hover:bg-brand-100 text-left transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-brand-800">
                  <ShieldCheck className="w-4 h-4 text-accent-500" /> Giáo viên / Admin
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                  Mở khóa trang Admin CMS
                </div>
              </button>
              <button
                type="button"
                onClick={() => quickLogin('hocvien@ieltscohoa.vn', '123456')}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-left transition-colors"
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                  <User className="w-4 h-4 text-brand-600" /> Học viên mẫu
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                  Lưu tiến trình học riêng
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
