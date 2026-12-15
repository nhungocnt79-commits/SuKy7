import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, HelpCircle, Loader2, X } from 'lucide-react';
import { HERO_BANNER_SRC } from '../data/curriculum';
import { ensureAnonymousAuth, lookupUserInFirestore } from '../services/firestoreService';
import type { Account, UserRole } from '../types';
import { BrandSeal, DongSonSunIcon, HistoricalBanner, KhueVanCacIcon } from './VnIcons';

interface LoginViewProps {
  accounts: Account[];
  onLogin: (role: UserRole, account: Account) => void;
}

const ROLE_PRESETS: Record<UserRole, { label: string; defaultUsername: string }> = {
  student: {
    label: 'Học sinh',
    defaultUsername: 'hs_huylhg',
  },
  teacher: {
    label: 'Giáo viên',
    defaultUsername: 'gv_ngoc',
  },
};

const SYSTEM_LOGIN_PASSWORD = 'suky72026';

export function LoginView({ accounts, onLogin }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');
  const [username, setUsername] = useState<string>(ROLE_PRESETS.student.defaultUsername);
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [hasPasswordError, setHasPasswordError] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showForgotModal, setShowForgotModal] = useState<boolean>(false);

  const handleRoleChange = (role: UserRole) => {
    setSelectedRole(role);
    setUsername(ROLE_PRESETS[role].defaultUsername);
    setErrorMessage('');
    setHasPasswordError(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setHasPasswordError(false);
    setErrorMessage('');

    const cleaned = username.trim().toLowerCase();
    if (!cleaned) {
      setErrorMessage('Vui lòng nhập tên đăng nhập.');
      return;
    }
    if (!password) {
      setHasPasswordError(true);
      setErrorMessage('Vui lòng nhập mật khẩu.');
      return;
    }
    if (password !== SYSTEM_LOGIN_PASSWORD) {
      setHasPasswordError(true);
      setErrorMessage('Mật khẩu chưa chính xác');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Initialize Firebase Anonymous Auth session (safe fallback if offline/disabled)
      await ensureAnonymousAuth();

      // 2. Check Firestore `users` collection first; fallback to local accounts if not seeded or offline
      let matched: Account | undefined;
      const remoteLookup = await lookupUserInFirestore(cleaned);
      if (remoteLookup.account) {
        matched = remoteLookup.account;
      } else {
        matched = accounts.find((acc) => acc.username.toLowerCase() === cleaned);
      }

      if (!matched) {
        setErrorMessage(
          'Không tìm thấy tên đăng nhập trong hệ thống. Vui lòng kiểm tra lại tài khoản được cấp.'
        );
        return;
      }

      if (matched.status === 'TamKhoa') {
        setErrorMessage(
          'Tài khoản này hiện đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên.'
        );
        return;
      }

      if (selectedRole === 'student' && matched.role !== 'HocSinh') {
        setErrorMessage(
          'Tài khoản này thuộc quyền Giáo viên / Quản trị viên. Vui lòng chuyển sang mục Giáo viên để đăng nhập.'
        );
        return;
      }

      if (selectedRole === 'teacher' && matched.role === 'HocSinh') {
        setErrorMessage(
          'Tài khoản này thuộc vai trò Học sinh. Vui lòng chuyển sang mục Học sinh để đăng nhập.'
        );
        return;
      }

      onLogin(selectedRole, matched);
    } catch {
      const localMatch = accounts.find((acc) => acc.username.toLowerCase() === cleaned);
      if (!localMatch) {
        setErrorMessage(
          'Không tìm thấy tên đăng nhập trong hệ thống. Vui lòng kiểm tra lại tài khoản được cấp.'
        );
        return;
      }
      if (localMatch.status === 'TamKhoa') {
        setErrorMessage(
          'Tài khoản này hiện đang bị tạm khóa. Vui lòng liên hệ giáo viên hoặc quản trị viên.'
        );
        return;
      }
      if (selectedRole === 'student' && localMatch.role !== 'HocSinh') {
        setErrorMessage(
          'Tài khoản này thuộc quyền Giáo viên / Quản trị viên. Vui lòng chuyển sang mục Giáo viên để đăng nhập.'
        );
        return;
      }
      if (selectedRole === 'teacher' && localMatch.role === 'HocSinh') {
        setErrorMessage(
          'Tài khoản này thuộc vai trò Học sinh. Vui lòng chuyển sang mục Học sinh để đăng nhập.'
        );
        return;
      }
      onLogin(selectedRole, localMatch);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#173B30] flex flex-col justify-center">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left / Top Hero Column */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <BrandSeal size="md" />
                <div>
                  <p className="text-xs font-medium text-[#8C7B5B] tracking-wide">
                    Bắt đầu hành trình
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#705E38] leading-tight">
                    Sử ký 7
                  </h1>
                </div>
              </div>

              {/* Signature #705E38 Hero Card matching Figma Screen 01 */}
              <div className="relative overflow-hidden rounded-[24px] bg-[#705E38] p-6 sm:p-8 text-white shadow-sm">
                <div className="pointer-events-none absolute -right-10 -bottom-10 opacity-15 text-[#E0C88B]">
                  <DongSonSunIcon className="w-56 h-56" />
                </div>

                <div className="relative z-10">
                  <div className="w-full rounded-xl bg-[#E0C88B] px-4 py-2.5 flex items-center justify-between mb-6">
                    <span className="text-xs sm:text-sm font-bold tracking-wider text-[#5B4B2C]">
                      LỊCH SỬ 7
                    </span>
                    <KhueVanCacIcon className="w-5 h-5 text-[#5B4B2C]" />
                  </div>

                  <h2 className="text-3xl sm:text-4xl font-bold leading-[1.18] tracking-tight text-white mb-4">
                    Hiểu chuyện xưa
                    <br />
                    Vững bước nay
                  </h2>
                  <p className="text-sm sm:text-base text-[#E0C88B] leading-relaxed max-w-md">
                    Hành trình học Lịch sử được thiết kế riêng cho bạn
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Heritage Illustration Card */}
            <div className="hidden lg:block">
              <HistoricalBanner
                src={HERO_BANNER_SRC}
                alt="Minh họa di sản Khuê Văn Các, trống đồng Đông Sơn và hải trình lịch sử"
                caption="Nền tảng học tập thích ứng cá nhân hóa · Lịch sử lớp 7, Học kì I"
                className="h-52 border border-[#E0C88B]/40"
              />
            </div>
          </div>

          {/* Right / Bottom Login Form Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="lg:bg-white lg:rounded-[28px] lg:p-8 lg:shadow-sm lg:border lg:border-[#E8E2D4]">
              <h2 className="text-2xl sm:text-[26px] font-bold text-[#705E38] mb-5">
                Chào mừng bạn trở lại!
              </h2>

              {/* 2-Role Selector matching Figma Screen 01: Học sinh / Giáo viên */}
              <div
                role="tablist"
                aria-label="Chọn đối tượng người dùng"
                className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#E7EFE9] mb-6"
              >
                {(['student', 'teacher'] as UserRole[]).map((role) => {
                  const active = selectedRole === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleRoleChange(role)}
                      className={`min-h-[46px] px-3 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-[#705E38] shadow-xs'
                          : 'text-[#8B8675] hover:text-[#705E38]'
                      }`}
                    >
                      {ROLE_PRESETS[role].label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-sm font-semibold text-[#705E38] mb-2"
                  >
                    Tên đăng nhập
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      setErrorMessage('');
                    }}
                    placeholder={ROLE_PRESETS[selectedRole].defaultUsername}
                    className="w-full min-h-[50px] rounded-2xl bg-white lg:bg-[#F8F7F2] border border-[#E5DEC9] px-4 text-base text-[#173B30] placeholder:text-[#9CA39F] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40 focus:border-[#705E38]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-semibold text-[#705E38] mb-2"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setErrorMessage('');
                        setHasPasswordError(false);
                      }}
                      placeholder="Nhập mật khẩu đăng nhập"
                      aria-invalid={hasPasswordError}
                      className={`w-full min-h-[50px] rounded-2xl bg-white lg:bg-[#F8F7F2] border pl-4 pr-20 text-base text-[#173B30] placeholder:text-[#9CA39F] focus:outline-none focus:ring-2 ${
                        hasPasswordError
                          ? 'border-[#B96B3D] focus:ring-[#B96B3D]/30 focus:border-[#B96B3D]'
                          : 'border-[#E5DEC9] focus:ring-[#705E38]/40 focus:border-[#705E38]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] px-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#173B30] hover:text-[#705E38] rounded-xl"
                    >
                      {showPassword ? (
                        <>
                          <EyeOff className="w-4 h-4" />
                          <span>Ẩn</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4" />
                          <span>Hiện</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#F8EAE4] border border-[#E6C3B3] px-3.5 py-2.5 text-sm font-medium text-[#8C3F1E] flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-[#B96B3D]" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] active:scale-[0.99] disabled:opacity-75 text-white font-semibold text-base transition-all inline-flex items-center justify-center gap-2 shadow-xs"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang xác thực...</span>
                    </>
                  ) : (
                    <>
                      <span>Đăng nhập</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-sm font-medium text-[#757A76] hover:text-[#705E38] inline-flex items-center gap-1.5 min-h-[40px] px-3"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Quên mật khẩu?</span>
                </button>
              </div>
            </div>

            <p
              className="mt-7 text-center text-lg italic text-[#705E38]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Lộ trình thông minh - Vững vàng lịch sử
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
        >
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-xl border border-[#EAE4D6]">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-semibold text-[#705E38]">Hỗ trợ đăng nhập</p>
                <h3 id="forgot-modal-title" className="text-xl font-bold text-[#173B30] mt-0.5">
                  Quên mật khẩu tài khoản
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862] hover:text-[#173B30]"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#5E6862] leading-relaxed">
              Vui lòng liên hệ giáo viên bộ môn Lịch sử hoặc quản trị viên nhà trường để được cấp lại
              mật khẩu đăng nhập vào hệ thống Sử ký 7.
            </p>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="mt-5 w-full min-h-[46px] rounded-xl bg-[#705E38] text-white font-semibold text-sm hover:bg-[#5B4B2C]"
            >
              Đã hiểu, quay lại đăng nhập
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
