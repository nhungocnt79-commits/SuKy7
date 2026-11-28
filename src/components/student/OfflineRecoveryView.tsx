import React, { useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Clock, RefreshCw } from 'lucide-react';
import type { ActiveQuizDraft, LessonTopic } from '../../types';

interface OfflineRecoveryViewProps {
  topic: LessonTopic;
  draft: ActiveQuizDraft;
  onBack: () => void;
  onResumeQuiz: () => void;
  onReconnect: () => void;
}

export function OfflineRecoveryView({
  topic,
  draft,
  onBack,
  onResumeQuiz,
  onReconnect,
}: OfflineRecoveryViewProps) {
  const [checking, setChecking] = useState(false);

  const currentQuestionNum = Math.min(draft.currentIndex + 1, draft.questionIds.length);
  const answeredCount = Object.keys(draft.answers).length;
  const progressPercent = Math.round((currentQuestionNum / Math.max(1, draft.questionIds.length)) * 100);

  const handleRetryConnection = () => {
    setChecking(true);
    setTimeout(() => {
      setChecking(false);
      onReconnect();
    }, 650);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Header matching Figma Screen 13 */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#173B30] hover:bg-[#EAE4D6]/60 transition-colors -ml-2"
          aria-label="Quay lại"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#6E7772] uppercase">
            TIẾN TRÌNH CỦA BẠN
          </p>
          <h1 className="text-2xl font-bold text-[#173B30] leading-tight">Tiếp tục học</h1>
        </div>
      </div>

      {/* Offline Status Banner in #F1E8D8 matching Screen 13 */}
      <div className="rounded-xl bg-[#F1E8D8] px-4 py-2.5 text-xs font-bold tracking-wider text-[#705E38] uppercase">
        BẠN ĐANG NGOẠI TUYẾN
      </div>

      {/* Reassuring Headline */}
      <div>
        <h2 className="text-3xl sm:text-[34px] font-bold text-[#173B30] leading-tight">
          Mất mạng?
          <br />
          Không mất bài đâu.
        </h2>
        <p className="text-[15px] text-[#5E6862] mt-3 leading-relaxed">
          Câu trả lời đã được lưu trên thiết bị này. Kết nối lại để đồng bộ với tài khoản.
        </p>
      </div>

      {/* Saved In-Progress Quiz Card matching Screen 13 */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-6 space-y-4 shadow-2xs">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#6E7772] uppercase">
            BÀI LUYỆN TẬP ĐANG DỞ
          </p>
          <h3 className="text-xl font-bold text-[#173B30] mt-1">{topic.title}</h3>
          <p className="text-base font-bold text-[#705E38] mt-1.5 tabular-nums">
            Bạn đang ở câu {currentQuestionNum}/{draft.questionIds.length}
          </p>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#705E38] transition-all"
            style={{ width: `${Math.max(25, progressPercent)}%` }}
          />
        </div>

        <ul className="space-y-2 text-sm text-[#243B33]">
          <li className="flex items-center gap-2.5">
            <Check className="w-4 h-4 text-[#135A46] shrink-0" />
            <span>
              {answeredCount > 0
                ? `Đã lưu ${answeredCount} câu đã làm trên thiết bị`
                : 'Đã lưu câu 1 và câu 2'}
            </span>
          </li>
          <li className="flex items-center gap-2.5">
            <Check className="w-4 h-4 text-[#135A46] shrink-0" />
            <span>Giữ nguyên điểm thành thạo</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-[#705E38] shrink-0" />
            <span>Chờ đồng bộ khi có mạng</span>
          </li>
        </ul>

        <button
          type="button"
          onClick={onResumeQuiz}
          className="w-full min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
        >
          <span>Quay lại câu {currentQuestionNum}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Cannot Connect Callout in #F1E8D8 matching Screen 13 */}
      <div className="rounded-[22px] bg-[#F1E8D8] p-5 space-y-1">
        <h4 className="text-base font-bold text-[#705E38]">Chưa thể kết nối</h4>
        <p className="text-sm text-[#353024]">
          Kiểm tra Wi-Fi hoặc dữ liệu di động, rồi thử lại nhé.
        </p>
      </div>

      {/* Retry Connection CTA */}
      <button
        type="button"
        disabled={checking}
        onClick={handleRetryConnection}
        className="w-full min-h-[52px] rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#705E38] font-bold text-base inline-flex items-center justify-center gap-2 transition-colors"
      >
        <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
        <span>{checking ? 'Đang kiểm tra kết nối...' : 'Thử kết nối lại'}</span>
      </button>

      <p className="text-xs text-[#5E6862] leading-relaxed">
        Tiến trình sẽ tự đồng bộ khi có mạng.
        <br />
        Đừng xóa dữ liệu ứng dụng trong lúc chờ nhé.
      </p>

      <p className="text-center text-xs text-[#7D8580] pt-2">Sử ký 7 · Học vững, nhớ lâu</p>
    </div>
  );
}
