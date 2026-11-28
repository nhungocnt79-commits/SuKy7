import React, { useState } from 'react';
import { ArrowRight, Check, ChevronLeft } from 'lucide-react';
import type { LessonTopic } from '../../types';
import { KhueVanCacIcon } from '../VnIcons';

interface LessonStudyViewProps {
  topic: LessonTopic;
  initialPartIndex: number;
  lastSavedAt: string;
  onBack: () => void;
  onSavePartProgress: (completedParts: number) => void;
  onGoToPractice: () => void;
  onGoToReview: () => void;
}

export function LessonStudyView({
  topic,
  initialPartIndex,
  lastSavedAt,
  onBack,
  onSavePartProgress,
  onGoToPractice,
  onGoToReview,
}: LessonStudyViewProps) {
  const safeInitial = Math.min(Math.max(0, initialPartIndex), topic.parts.length - 1);
  const [partIndex, setPartIndex] = useState(safeInitial);
  const [savedTime, setSavedTime] = useState(lastSavedAt || '19:42');

  const part = topic.parts[partIndex];
  const progressWidth = Math.round(((partIndex + 1) / topic.parts.length) * 100);
  const isLastPart = partIndex >= topic.parts.length - 1;

  const formatNow = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleNext = () => {
    const nowStr = formatNow();
    setSavedTime(nowStr);
    onSavePartProgress(Math.max(partIndex + 1, 1));
    if (isLastPart) {
      onGoToPractice();
    } else {
      setPartIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Top Bar matching Figma Screen 04 */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#173B30] hover:bg-[#EAE4D6]/60 transition-colors -ml-2"
          aria-label="Quay lại chủ đề"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#6E7772] uppercase">
            BÀI {topic.number} · {topic.shortTitle}
          </p>
          <h1 className="text-2xl font-bold text-[#173B30] leading-tight">Học bài</h1>
        </div>
      </div>

      {/* 3-Stage Stepper matching Screen 04 */}
      <div>
        <div className="grid grid-cols-3 text-sm mb-2.5">
          <span className="font-bold text-[#135A46]">1 Học bài</span>
          <button
            type="button"
            onClick={onGoToPractice}
            className="text-center text-[#6E7772] hover:text-[#173B30] font-medium"
          >
            2 Luyện tập
          </button>
          <button
            type="button"
            onClick={onGoToReview}
            className="text-right text-[#6E7772] hover:text-[#173B30] font-medium"
          >
            3 Ôn tập
          </button>
        </div>
        <div className="h-2 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#135A46] transition-all duration-300"
            style={{ width: `${Math.max(33, progressWidth)}%` }}
          />
        </div>
      </div>

      {/* Part selector & reading kicker */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wider text-[#5E6862] uppercase">
          PHẦN {part.partNumber}/{topic.parts.length} · {part.readMinutes} PHÚT ĐỌC
        </p>
        <div className="flex items-center gap-1.5">
          {topic.parts.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPartIndex(idx)}
              className={`min-w-[32px] h-7 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                idx === partIndex
                  ? 'bg-[#705E38] text-white'
                  : 'bg-[#E7EFE9] text-[#135A46] hover:bg-[#DCE7DF]'
              }`}
              aria-label={`Phần ${p.partNumber}`}
            >
              {p.partNumber}
            </button>
          ))}
        </div>
      </div>

      {/* Part Headline */}
      <h2 className="text-3xl font-bold text-[#173B30] leading-tight">{part.title}</h2>

      {/* Signature #705E38 Milestone Card matching Screen 04 */}
      {part.milestones && part.milestones.length > 0 && (
        <div className="rounded-[24px] bg-[#705E38] p-6 text-white shadow-xs">
          <p className="text-xs font-bold tracking-wider text-[#E0C88B] uppercase mb-4">
            {part.milestonesTitle || 'DẤU MỐC CẦN NHỚ'}
          </p>
          <div className="space-y-4">
            {part.milestones.map((m, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-3 items-baseline">
                <span className="col-span-4 sm:col-span-3 text-xl sm:text-2xl font-bold text-[#E0C88B] tabular-nums">
                  {m.year}
                </span>
                <span className="col-span-8 sm:col-span-9 text-[15px] text-white/95 leading-relaxed">
                  {m.event}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Explanatory Prose */}
      <div className="space-y-2.5">
        <h3 className="text-xl font-bold text-[#173B30]">{part.sectionHeading}</h3>
        <p className="text-base text-[#293A34] leading-[1.7]">{part.body}</p>
      </div>

      {/* Quick Memory Box in #F1E8D8 matching Screen 04 */}
      <div className="rounded-[22px] bg-[#F1E8D8] p-5">
        <h4 className="text-base font-bold text-[#173B30] mb-1.5">{part.quickNoteTitle}</h4>
        <p className="text-[15px] text-[#353024] leading-relaxed">{part.quickNote}</p>
      </div>

      {/* Optional Vietnamese History Connection */}
      {part.vnConnection && (
        <div className="rounded-[22px] bg-[#E7EFE9]/80 border border-[#D4E2D8] p-5 flex items-start gap-3.5">
          <KhueVanCacIcon className="w-7 h-7 text-[#705E38] shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase mb-1">
              Liên hệ Lịch sử Việt Nam
            </p>
            <p className="text-sm text-[#243B33] leading-relaxed">{part.vnConnection}</p>
          </div>
        </div>
      )}

      {/* Auto-save indicator + Primary CTA */}
      <div className="space-y-3 pt-1">
        <p className="text-xs text-[#5E6862] inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 text-[#135A46]" />
          <span>Đã lưu phần đang đọc lúc {savedTime}</span>
        </p>

        <button
          type="button"
          onClick={handleNext}
          className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base transition-colors inline-flex items-center justify-center gap-2"
        >
          <span>
            {isLastPart ? 'Đã hiểu · Bắt đầu luyện tập' : 'Đã hiểu · Sang phần tiếp theo'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <p className="text-center text-xs text-[#7D8580] pt-2">Sử ký 7 · Học vững, nhớ lâu</p>
    </div>
  );
}
