import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthUser, UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface LocalAccountRecord extends AuthUser {
  password: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isCloudMode: boolean;
  isRecoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    role?: UserRole
  ) => Promise<{ error?: string; message?: string; signedIn?: boolean }>;
  resetPassword: (email: string) => Promise<{ error?: string; message?: string }>;
  updatePassword: (newPassword: string) => Promise<{ error?: string; message?: string }>;
  clearRecoveryMode: () => void;
  signOut: () => Promise<void>;
}

const LOCAL_ACCOUNTS_KEY = 'ielts_co_hoa_local_accounts_v1';
const LOCAL_SESSION_KEY = 'ielts_co_hoa_local_session_v1';

const DEFAULT_LOCAL_ACCOUNTS: LocalAccountRecord[] = [
  {
    id: 'local-admin-1',
    email: 'admin@ieltscohoa.vn',
    password: 'admin123',
    fullName: 'Cô Hòa (Quản trị / Admin)',
    role: 'admin'
  },
  {
    id: 'local-teacher-1',
    email: 'giaovien@ieltscohoa.vn',
    password: 'teacher123',
    fullName: 'Thầy Minh (Giáo viên)',
    role: 'teacher'
  },
  {
    id: 'local-student-1',
    email: 'hocvien@ieltscohoa.vn',
    password: '123456',
    fullName: 'Nguyễn Minh Anh',
    role: 'student'
  }
];

function getLocalAccounts(): LocalAccountRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalAccountRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(DEFAULT_LOCAL_ACCOUNTS));
  return DEFAULT_LOCAL_ACCOUNTS;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);

  useEffect(() => {
    if (supabase) {
      const client = supabase;
      const loadProfile = async (uid: string, email: string, fallbackName?: string) => {
        try {
          const { data } = await client
            .from('profiles')
            .select('id, email, full_name, role')
            .eq('id', uid)
            .single();
          if (data) {
            setUser((prev) =>
              prev &&
              prev.id === data.id &&
              prev.email === data.email &&
              prev.fullName === data.full_name &&
              prev.role === (data.role as UserRole)
                ? prev
                : {
                    id: data.id,
                    email: data.email,
                    fullName: data.full_name,
                    role: data.role as UserRole
                  }
            );
            return;
          }
        } catch {
          // fallback below
        }
        setUser((prev) =>
          prev && prev.id === uid
            ? prev
            : {
                id: uid,
                email,
                fullName: fallbackName || email.split('@')[0],
                role: 'student'
              }
        );
      };

      client.auth.getSession().then(async ({ data }) => {
        if (data.session?.user) {
          const u = data.session.user;
          await loadProfile(u.id, u.email || '', u.user_metadata?.full_name);
        }
        setLoading(false);
      });

      const { data: listener } = client.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setIsRecoveryMode(true);
        }
        if (session?.user) {
          const u = session.user;
          // Set immediate basic user so signInWithPassword never deadlocks on Supabase Auth lock
          setUser((prev) =>
            prev && prev.id === u.id
              ? prev
              : {
                  id: u.id,
                  email: u.email || '',
                  fullName: u.user_metadata?.full_name || (u.email || '').split('@')[0],
                  role: 'student'
                }
          );
          // Defer profile query outside auth lock
          setTimeout(() => {
            loadProfile(u.id, u.email || '', u.user_metadata?.full_name);
          }, 0);
        } else {
          setUser(null);
        }
      });

      return () => {
        listener.subscription.unsubscribe();
      };
    } else {
      // Local Mode session restore
      getLocalAccounts();
      try {
        const saved = localStorage.getItem(LOCAL_SESSION_KEY);
        if (saved) {
          setUser(JSON.parse(saved) as AuthUser);
        }
      } catch {
        // ignore
      }
      setLoading(false);
    }
  }, []);

  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (supabase) {
      try {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password
        });
        if (error) return { error: error.message };
        return {};
      } catch (err: any) {
        return { error: err?.message || 'Lỗi kết nối khi đăng nhập.' };
      }
    }

    // Local Mode
    const accounts = getLocalAccounts();
    const match = accounts.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    );
    if (!match) {
      return { error: 'Email hoặc mật khẩu không đúng. Thử dùng tài khoản Demo bên dưới.' };
    }
    const authUser: AuthUser = {
      id: match.id,
      email: match.email,
      fullName: match.fullName,
      role: match.role
    };
    setUser(authUser);
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    return {};
  };

  const signUp = async (
    fullName: string,
    email: string,
    password: string,
    role: UserRole = 'student'
  ): Promise<{ error?: string; message?: string; signedIn?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!fullName.trim() || !cleanEmail || password.length < 6) {
      return { error: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu từ 6 ký tự.' };
    }

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), role: 'student' }
        }
      });
      if (error) return { error: error.message };
      if (data.session) {
        return { message: 'Đăng ký thành công!', signedIn: true };
      }
      return {
        message: 'Đăng ký thành công! Vui lòng kiểm tra hộp thư email để xác nhận tài khoản.',
        signedIn: false
      };
    }

    // Local Mode
    const accounts = getLocalAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { error: 'Email này đã được đăng ký.' };
    }
    const newAcc: LocalAccountRecord = {
      id: `local-user-${Date.now()}`,
      email: cleanEmail,
      password,
      fullName: fullName.trim(),
      role
    };
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify([...accounts, newAcc]));
    const authUser: AuthUser = {
      id: newAcc.id,
      email: newAcc.email,
      fullName: newAcc.fullName,
      role: newAcc.role
    };
    setUser(authUser);
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(authUser));
    return { message: 'Tạo tài khoản thành công!', signedIn: true };
  };

  const resetPassword = async (email: string): Promise<{ error?: string; message?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return { error: 'Vui lòng nhập email đã đăng ký.' };
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin
      });
      if (error) return { error: error.message };
      return {
        message: 'Đã gửi email đặt lại mật khẩu! Vui lòng kiểm tra hộp thư (kể cả mục Spam) và bấm vào liên kết.'
      };
    }
    return {
      message: 'Đang ở chế độ Local Demo (chỉ gửi email thật khi kết nối Supabase Cloud).'
    };
  };

  const updatePassword = async (newPassword: string): Promise<{ error?: string; message?: string }> => {
    if (newPassword.length < 6) {
      return { error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    }
    if (supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { error: error.message };
      setIsRecoveryMode(false);
      return { message: 'Đổi mật khẩu thành công!' };
    }
    setIsRecoveryMode(false);
    return { message: 'Đổi mật khẩu thành công!' };
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(LOCAL_SESSION_KEY);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isCloudMode: isSupabaseConfigured,
        isRecoveryMode,
        signIn,
        signUp,
        resetPassword,
        updatePassword,
        clearRecoveryMode: () => setIsRecoveryMode(false),
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
