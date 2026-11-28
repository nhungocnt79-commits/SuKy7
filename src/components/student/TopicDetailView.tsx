import React from 'react';
import { ArrowRight, Check, ChevronLeft } from 'lucide-react';
import type { LessonTopic, TopicProgressState } from '../../types';

interface TopicDetailViewProps {
  topic: LessonTopic;
  progress: TopicProgressState;
  questionCount: number;
  onBack: () => void;
  onStartStudy: () => void;
  onStartPractice: () => void;
  onStartReview: () => void;
}

export function TopicDetailView({
  topic,
  progress,
  questionCount,
  onBack,
  onStartStudy,
  onStartPractice,
  onStartReview,
}: TopicDetailViewProps) {
  const isCompleted = progress.status === 'completed';
  const savedPart = Math.min(Math.max(1, progress.completedParts), topic.parts.length);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Top Sub-page Bar matching Figma Screen 03 */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#173B30] hover:bg-[#EAE4D6]/60 transition-colors -ml-2"
          aria-label="Quay lại lộ trình"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#6E7772] uppercase">
            LỘ TRÌNH · CHƯƠNG {topic.chapterNumber}
          </p>
          <h1 className="text-2xl font-bold text-[#173B30] leading-tight">
            {isCompleted ? 'Chủ đề đã hoàn thành' : 'Chủ đề đang học'}
          </h1>
        </div>
      </div>

      {/* Topic Status Banner */}
      <div className="rounded-xl bg-[#E7EFE9] px-4 py-2.5 text-xs font-bold tracking-wider text-[#135A46] uppercase">
        BÀI {topic.number} · {isCompleted ? `THÀNH THẠO ${progress.mastery}%` : 'CHỦ ĐỀ ĐANG HỌC'}
      </div>

      {/* Title & Intro */}
      <div>
        <h2 className="text-3xl sm:text-4xl font-bold text-[#173B30] leading-[1.15]">
          {topic.title}
        </h2>
        <p className="text-base text-[#5E6862] mt-3 leading-relaxed">{topic.description}</p>
      </div>

      {/* 3 Numbered Step Cards matching Screen 03 */}
      <div className="space-y-3.5">
        <button
          type="button"
          onClick={onStartStudy}
          className="w-full text-left rounded-[22px] bg-[#E7EFE9] hover:bg-[#DFEAE2] p-5 flex items-center gap-5 transition-colors"
        >
          <span className="text-2xl font-bold text-[#135A46] w-7 text-center tabular-nums">1</span>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-[#173B30]">Học bài</h3>
            <p className="text-sm text-[#5E6862] mt-0.5">
              {topic.parts.length} phần ngắn · Khoảng {topic.estimatedMinutes} phút
            </p>
            <p className="text-xs font-bold text-[#135A46] mt-1.5">
              {progress.completedParts >= topic.parts.length ? 'Đã học xong' : 'Đang học'}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onStartPractice}
          className="w-full text-left rounded-[22px] bg-white hover:bg-[#FCFBF8] border border-[#EAE4D6] p-5 flex items-center gap-5 transition-colors"
        >
          <span className="text-2xl font-bold text-[#135A46] w-7 text-center tabular-nums">2</span>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-[#173B30]">Luyện tập</h3>
            <p className="text-sm text-[#5E6862] mt-0.5">
              {Math.min(5, Math.max(3, questionCount))} câu hỏi phù hợp với bạn
            </p>
            <p className="text-xs font-bold text-[#135A46] mt-1.5">Kế tiếp</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onStartReview}
          className="w-full text-left rounded-[22px] bg-white hover:bg-[#FCFBF8] border border-[#EAE4D6] p-5 flex items-center gap-5 transition-colors"
        >
          <span className="text-2xl font-bold text-[#135A46] w-7 text-center tabular-nums">3</span>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-[#173B30]">Ôn tập</h3>
            <p className="text-sm text-[#5E6862] mt-0.5">
              {progress.weakSubTopic
                ? `Củng cố: ${progress.weakSubTopic}`
                : 'Củng cố phần chưa vững'}
            </p>
            <p className="text-xs font-bold text-[#135A46] mt-1.5">Sau luyện tập</p>
          </div>
        </button>
      </div>

      {/* Learning Outcomes Box */}
      <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-5">
        <h3 className="text-base font-bold text-[#173B30] mb-3">Sau bài này, bạn sẽ...</h3>
        <ul className="space-y-2 text-sm text-[#35443E]">
          {topic.objectives.map((obj, idx) => (
            <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#705E38] shrink-0" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Primary Action CTA */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onStartStudy}
          className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
        >
          <span>{progress.completedParts > 0 ? 'Tiếp tục học bài' : 'Bắt đầu học bài'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-xs text-[#5E6862] inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-[#135A46]" />
          <span>
            Đã lưu ở phần {savedPart}/{topic.parts.length}. Bạn không cần học lại.
          </span>
        </p>
      </div>

      <p className="text-center text-xs text-[#7D8580] pt-4">Sử ký 7 · Học vững, nhớ lâu</p>
    </div>
  );
}
