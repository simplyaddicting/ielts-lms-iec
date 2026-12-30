import React, { useState, useEffect } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  ShieldCheck,
  GraduationCap,
  Cloud,
  HardDrive,
  KeyRound,
  ArrowLeft,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  open: boolean;
  prompt?: string;
  initialMode?: 'login' | 'register';
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  prompt,
  initialMode = 'login',
  onClose
}) => {
  const {
    signIn,
    signUp,
    resetPassword,
    updatePassword,
    isCloudMode,
    isRecoveryMode,
    clearRecoveryMode
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'new_password'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && !isRecoveryMode) {
      setMode(initialMode);
      setError('');
      setInfo('');
    }
  }, [open, initialMode, isRecoveryMode]);

  useEffect(() => {
    if (isRecoveryMode) {
      setMode('new_password');
      setError('');
      setInfo('');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [isRecoveryMode]);

  const isVisible = open || isRecoveryMode;
  if (!isVisible) return null;

  const handleClose = () => {
    if (isRecoveryMode) clearRecoveryMode();
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError('');
    setInfo('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);

    if (mode === 'login') {
      const res = await signIn(email, password);
      if (res.error) setError(res.error);
      else handleClose();
    } else if (mode === 'register') {
      const res = await signUp(fullName, email, password, 'student');
      if (res.error) {
        setError(res.error);
      } else if (res.signedIn) {
        handleClose();
      } else {
        setInfo(res.message || 'Đăng ký thành công!');
      }
    } else if (mode === 'forgot') {
      const res = await resetPassword(email);
      if (res.error) setError(res.error);
      else setInfo(res.message || 'Đã gửi email đặt lại mật khẩu!');
    } else if (mode === 'new_password') {
      if (password !== confirmPassword) {
        setError('Mật khẩu nhập lại không khớp.');
        setSubmitting(false);
        return;
      }
      const res = await updatePassword(password);
      if (res.error) setError(res.error);
      else handleClose();
    }

    setSubmitting(false);
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setError('');
    setSubmitting(true);
    const res = await signIn(demoEmail, demoPass);
    setSubmitting(false);
    if (res.error) setError(res.error);
    else handleClose();
  };

  const titleText =
    mode === 'login'
      ? 'Đăng nhập IELTS Cô Hòa'
      : mode === 'register'
      ? 'Tạo tài khoản Học viên'
      : mode === 'forgot'
      ? 'Khôi phục mật khẩu'
      : 'Đặt mật khẩu mới';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
      <div className="bg-[#FDFBF7] rounded-2xl max-w-md w-full p-6 shadow-floating border border-[#1F1B16]/[0.08] relative">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16] transition-colors duration-150"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {/* Brand + Mode Indicator */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-[#EFE9DF] text-[#5B21B6] border border-[#1F1B16]/[0.08] flex items-center justify-center shrink-0">
            {mode === 'forgot' || mode === 'new_password' ? (
              <KeyRound className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <GraduationCap className="w-5 h-5" strokeWidth={1.5} />
            )}
          </div>
          <div>
            <h2 className="text-[16px] font-medium text-[#1F1B16]">{titleText}</h2>
            <div className="inline-flex items-center gap-1.5 text-[12px] text-[#7B7266]">
              {isCloudMode ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-[#16A34A]" strokeWidth={1.5} /> Kết nối Supabase Cloud
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} /> Chế độ Local Demo
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mode Tabs (only for Login / Register) */}
        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06] mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
              className={`py-1.5 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                mode === 'login' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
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
              className={`py-1.5 rounded-md text-[13px] font-medium transition-colors duration-150 ${
                mode === 'register' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
              }`}
            >
              Đăng ký mới
            </button>
          </div>
        )}

        {prompt && (mode === 'login' || mode === 'register') && (
          <p className="mb-4 rounded-lg border border-[#1F1B16]/[0.1] bg-[#F7F4EE] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#1F1B16]">
            {prompt}
          </p>
        )}

        {mode === 'forgot' && (
          <p className="text-[13px] text-[#5E554A] mb-4 leading-relaxed">
            Nhập địa chỉ email bạn đã đăng ký. Hệ thống sẽ gửi liên kết đặt lại mật khẩu vào hộp thư của bạn.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-[12px] font-medium text-[#5E554A] mb-1">Họ và tên</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] text-[14px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
              </div>
            </div>
          )}

          {mode !== 'new_password' && (
            <div>
              <label className="block text-[12px] font-medium text-[#5E554A] mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@domain.com"
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] text-[14px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[12px] font-medium text-[#5E554A]">
                  {mode === 'new_password' ? 'Mật khẩu mới' : 'Mật khẩu'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setInfo('');
                    }}
                    className="text-[12px] font-medium text-[#5B21B6] hover:underline"
                  >
                    Quên mật khẩu?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full h-10 pl-9 pr-10 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] text-[14px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#7B7266] hover:text-[#1F1B16] hover:bg-[#EFE9DF] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                </button>
              </div>
            </div>
          )}

          {mode === 'new_password' && (
            <div>
              <label className="block text-[12px] font-medium text-[#5E554A] mb-1">
                Nhập lại mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full h-10 pl-9 pr-10 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] text-[14px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#7B7266] hover:text-[#1F1B16] hover:bg-[#EFE9DF] transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.5} /> : <Eye className="w-4 h-4" strokeWidth={1.5} />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-[#DC2626]/[0.08] border border-[#DC2626]/20 px-3 py-2.5 text-[13px] text-[#DC2626]">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg bg-[#16A34A]/[0.08] border border-[#16A34A]/20 px-3 py-2.5 text-[13px] text-[#16A34A]">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white font-medium text-[14px] transition-colors duration-150 disabled:opacity-50"
          >
            {submitting
              ? 'Đang xử lý...'
              : mode === 'login'
              ? 'Đăng nhập'
              : mode === 'register'
              ? 'Tạo tài khoản'
              : mode === 'forgot'
              ? 'Gửi email đặt lại mật khẩu'
              : 'Lưu mật khẩu mới'}
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
              className="w-full py-2 text-[13px] font-medium text-[#5E554A] hover:text-[#1F1B16] inline-flex items-center justify-center gap-1.5 transition-colors duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> Quay lại đăng nhập
            </button>
          )}
        </form>

        {/* Quick Demo Accounts (only shown in Local Mode) */}
        {!isCloudMode && (mode === 'login' || mode === 'register') && (
          <div className="mt-5 pt-4 border-t border-[#1F1B16]/[0.08]">
            <div className="text-[12px] font-medium text-[#7B7266] mb-2.5">
              Đăng nhập nhanh để dùng thử
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickLogin('admin@ieltscohoa.vn', 'admin123')}
                className="p-2.5 rounded-xl border border-[#1F1B16]/[0.1] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-left transition-colors duration-150"
              >
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#1F1B16]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#5B21B6] shrink-0" strokeWidth={1.5} /> Admin
                </div>
                <div className="text-[11px] text-[#7B7266] mt-0.5 truncate">
                  CMS & Bảng điểm
                </div>
              </button>
              <button
                type="button"
                onClick={() => quickLogin('giaovien@ieltscohoa.vn', 'teacher123')}
                className="p-2.5 rounded-xl border border-[#1F1B16]/[0.1] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-left transition-colors duration-150"
              >
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#1F1B16]">
                  <GraduationCap className="w-3.5 h-3.5 text-[#4338CA] shrink-0" strokeWidth={1.5} /> Giáo viên
                </div>
                <div className="text-[11px] text-[#7B7266] mt-0.5 truncate">
                  Xem bảng điểm
                </div>
              </button>
              <button
                type="button"
                onClick={() => quickLogin('hocvien@ieltscohoa.vn', '123456')}
                className="p-2.5 rounded-xl border border-[#1F1B16]/[0.1] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-left transition-colors duration-150"
              >
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#1F1B16]">
                  <User className="w-3.5 h-3.5 text-[#5E554A] shrink-0" strokeWidth={1.5} /> Học viên
                </div>
                <div className="text-[11px] text-[#7B7266] mt-0.5 truncate">
                  Làm bài & tiến độ
                </div>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
