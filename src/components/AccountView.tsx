import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Share2, WifiOff, X } from 'lucide-react';
import { HERO_BANNER_SRC } from '../data/curriculum';
import type { Account, UserRole } from '../types';
import { DongSonSunIcon, HistoricalBanner } from './VnIcons';

interface AccountViewProps {
  role: UserRole;
  account: Account;
  onNavigate: (tabId: string) => void;
  onLogout: () => void;
  onOpenOfflineDemo?: () => void;
}

export function AccountView({
  role,
  account,
  onNavigate,
  onLogout,
  onOpenOfflineDemo,
}: AccountViewProps) {
  const [activeModal, setActiveModal] = useState<'about' | 'feedback' | 'share' | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const roleBadge =
    account.role === 'Admin'
      ? 'QUẢN TRỊ VIÊN'
      : role === 'teacher'
      ? 'GIÁO VIÊN'
      : 'HỌC SINH';

  const roleSubline =
    account.role === 'Admin'
      ? 'Quản trị hệ thống · Toàn quyền tài khoản'
      : role === 'teacher'
      ? `Phụ trách lớp ${account.className || '7A'} · Khối 7`
      : `Lớp ${account.className || '7A'} · Học kì I`;

  const quickLinks =
    role === 'teacher'
      ? [
          { label: 'Báo cáo lớp học', target: 'report' },
          { label: 'Học liệu', target: 'materials' },
          { label: 'Người dùng', target: 'users' },
          { label: 'Ngân hàng câu hỏi', target: 'questions' },
        ]
      : [
          { label: 'Lộ trình học của tôi', target: 'path' },
          { label: 'Kho học liệu & Sơ đồ tư duy', target: 'materials' },
          { label: 'Năng lực & Ôn tập cá nhân', target: 'competency' },
        ];

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackSent(true);
    setFeedbackText('');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Brown Profile Card matching Figma Screen 09 */}
      <div className="relative overflow-hidden rounded-[24px] bg-[#705E38] p-6 text-white shadow-xs">
        <div className="pointer-events-none absolute -right-8 -bottom-8 opacity-15 text-[#E0C88B]">
          <DongSonSunIcon className="w-40 h-40" />
        </div>
        <div className="relative z-10">
          <div className="w-full rounded-xl bg-[#E0C88B] px-3.5 py-2 mb-5">
            <span className="text-xs font-bold tracking-wider text-[#173B30]">{roleBadge}</span>
          </div>
          <h2 className="text-2xl font-bold text-white">{account.fullName}</h2>
          <p className="text-sm text-[#F1E8D8]/90 mt-2">
            {account.username} · {account.id} · {account.email}
          </p>
          <p className="text-sm text-[#F1E8D8]/85 mt-0.5">
            {roleSubline} · Tạo ngày {account.createdAt}
          </p>
        </div>
      </div>

      {/* Role-Specific Management / Shortcut List */}
      <div>
        <h3 className="text-lg font-bold text-[#173B30] mb-3">
          {role === 'teacher' ? 'Quản lý giảng dạy' : 'Tiện ích học tập'}
        </h3>
        <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE1] shadow-2xs border border-[#EAE4D6]/60 overflow-hidden">
          {quickLinks.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F7F2] transition-colors"
            >
              <span className="text-base font-semibold text-[#173B30]">{item.label}</span>
              <ArrowRight className="w-4 h-4 text-[#135A46]" />
            </button>
          ))}
          {role === 'student' && onOpenOfflineDemo && (
            <button
              type="button"
              onClick={onOpenOfflineDemo}
              className="w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F1E8D8]/60 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 text-base font-semibold text-[#705E38]">
                <WifiOff className="w-4 h-4" />
                <span>Kiểm tra chế độ mất mạng & khôi phục bài</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#705E38]" />
            </button>
          )}
        </div>
      </div>

      {/* Secondary App Utilities Card */}
      <div className="rounded-[24px] bg-white divide-y divide-[#F0ECE1] shadow-2xs border border-[#EAE4D6]/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setActiveModal('about')}
          className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F7F2] transition-colors"
        >
          <span className="text-[15px] font-medium text-[#173B30]">Giới thiệu Sử ký 7</span>
          <ArrowRight className="w-4 h-4 text-[#135A46]" />
        </button>
        <button
          type="button"
          onClick={() => {
            setFeedbackSent(false);
            setActiveModal('feedback');
          }}
          className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F7F2] transition-colors"
        >
          <span className="text-[15px] font-medium text-[#173B30]">Gửi góp ý</span>
          <ArrowRight className="w-4 h-4 text-[#135A46]" />
        </button>
        <button
          type="button"
          onClick={() => setActiveModal('share')}
          className="w-full min-h-[54px] px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#F8F7F2] transition-colors"
        >
          <span className="text-[15px] font-medium text-[#173B30]">Chia sẻ ứng dụng</span>
          <ArrowRight className="w-4 h-4 text-[#135A46]" />
        </button>
      </div>

      {/* Logout Button matching Figma Screen 09 */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[52px] rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#135A46] font-semibold text-base transition-colors"
      >
        Đăng xuất
      </button>

      <p className="text-xs text-[#6E7772] pt-1">Phiên bản 1.0 · Lịch sử lớp 7, học kì I</p>

      {/* Modals for About / Feedback / Share */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-xl border border-[#EAE4D6]">
            <div className="flex items-start justify-between gap-3 mb-4">
              <h3 className="text-lg font-bold text-[#173B30]">
                {activeModal === 'about'
                  ? 'Giới thiệu Sử ký 7'
                  : activeModal === 'feedback'
                  ? 'Gửi góp ý cải tiến'
                  : 'Chia sẻ Sử ký 7'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal === 'about' && (
              <div className="space-y-4">
                <HistoricalBanner
                  src={HERO_BANNER_SRC}
                  alt="Sử ký 7 — Học vững, nhớ lâu"
                  className="h-40"
                />
                <p className="text-sm text-[#4F5953] leading-relaxed">
                  <strong>Sử ký 7</strong> là nền tảng học tập thích ứng cá nhân hóa môn Lịch sử lớp
                  7 (Học kì I), được thiết kế lấy người học làm trung tâm — giúp học sinh học từng
                  phần ngắn, tự động lưu tiến trình ngay cả khi ngoại tuyến, nhận lộ trình củng cố
                  riêng và hỗ trợ giáo viên theo dõi lớp học sát sao.
                </p>
              </div>
            )}

            {activeModal === 'feedback' && (
              <div>
                {feedbackSent ? (
                  <div className="rounded-2xl bg-[#E7EFE9] p-5 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-[#135A46] mx-auto" />
                    <p className="font-semibold text-[#173B30]">Cảm ơn góp ý của bạn!</p>
                    <p className="text-sm text-[#4F5953]">
                      Đội ngũ Sử ký 7 đã ghi nhận để hoàn thiện trải nghiệm học Lịch sử tốt hơn.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitFeedback} className="space-y-3">
                    <textarea
                      rows={4}
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Chia sẻ cảm nhận hoặc đề xuất học liệu, câu hỏi bạn muốn bổ sung..."
                      className="w-full rounded-2xl bg-[#F8F7F2] border border-[#E5DEC9] p-3.5 text-sm text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
                    />
                    <button
                      type="submit"
                      className="w-full min-h-[46px] rounded-xl bg-[#705E38] text-white font-semibold text-sm hover:bg-[#5B4B2C]"
                    >
                      Gửi góp ý
                    </button>
                  </form>
                )}
              </div>
            )}

            {activeModal === 'share' && (
              <div className="space-y-4">
                <p className="text-sm text-[#4F5953] leading-relaxed">
                  Mời bạn học hoặc đồng nghiệp cùng trải nghiệm nền tảng học Lịch sử lớp 7 thích
                  ứng.
                </p>
                <div className="rounded-2xl bg-[#F1E8D8] p-3.5 text-xs font-mono text-[#705E38] break-all">
                  {typeof window !== 'undefined' ? window.location.href : 'https://suky7.edu.vn'}
                </div>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full min-h-[46px] rounded-xl bg-[#705E38] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#5B4B2C]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{copiedShare ? 'Đã sao chép liên kết!' : 'Sao chép liên kết'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
