import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Clock,
  HelpCircle,
  RefreshCw,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { ActiveQuizDraft, LessonTopic, Question } from '../../types';
import { formatClockSeconds, OPTION_LETTERS } from '../../utils/quizAnalytics';

interface PracticeViewProps {
  topic: LessonTopic;
  draft: ActiveQuizDraft;
  questions: Question[];
  onBack: () => void;
  onUpdateDraft: (nextDraft: ActiveQuizDraft) => void;
  onFinishQuiz: (finalDraft: ActiveQuizDraft) => void;
  onSimulateOffline: () => void;
}

export function PracticeView({
  topic,
  draft,
  questions,
  onBack,
  onUpdateDraft,
  onFinishQuiz,
  onSimulateOffline,
}: PracticeViewProps) {
  const [showHint, setShowHint] = useState(false);
  const [checkedCurrent, setCheckedCurrent] = useState(false);
  const [liveQuestionSeconds, setLiveQuestionSeconds] = useState(0);

  const orderedQuestions = draft.questionIds
    .map((id) => questions.find((q) => q.id === id))
    .filter((q): q is Question => Boolean(q));

  const safeIndex = Math.min(draft.currentIndex, Math.max(0, orderedQuestions.length - 1));
  const currentQuestion = orderedQuestions[safeIndex];
  const currentQuestionId = currentQuestion?.id || '';

  // Track exact timestamp when current question started being viewed
  const questionStartRef = useRef<number>(Date.now());
  const baseSavedQuestionSeconds = currentQuestionId
    ? draft.questionTimeSeconds?.[currentQuestionId] ?? 0
    : 0;

  // Reset local timer whenever moving to a new question
  useEffect(() => {
    questionStartRef.current = Date.now();
    setLiveQuestionSeconds(baseSavedQuestionSeconds);
  }, [currentQuestionId, baseSavedQuestionSeconds]);

  // Tick live timer every second while question is active (not yet checked)
  useEffect(() => {
    if (!currentQuestionId || checkedCurrent) return;
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - questionStartRef.current) / 1000);
      setLiveQuestionSeconds(baseSavedQuestionSeconds + elapsed);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [currentQuestionId, checkedCurrent, baseSavedQuestionSeconds]);

  if (!currentQuestion) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <p className="text-base text-[#5E6862]">Chưa có câu hỏi luyện tập cho chủ đề này.</p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[46px] px-6 rounded-2xl bg-[#705E38] text-white font-semibold text-sm"
        >
          Quay lại chủ đề
        </button>
      </div>
    );
  }

  const selectedOption = draft.answers[currentQuestion.id];
  const hasSelection = selectedOption !== undefined;
  const isCorrect = hasSelection && selectedOption === currentQuestion.correctIndex;
  const progressPercent = Math.round(((safeIndex + 1) / orderedQuestions.length) * 100);
  const isLastQuestion = safeIndex === orderedQuestions.length - 1;
  const currentChangeCount = draft.answerChanges?.[currentQuestion.id] ?? 0;

  // Compute total active elapsed seconds across all questions so far
  const otherQuestionsSeconds = Object.entries(draft.questionTimeSeconds || {})
    .filter(([qId]) => qId !== currentQuestion.id)
    .reduce((sum, [, sec]) => sum + sec, 0);
  const liveTotalSeconds = otherQuestionsSeconds + liveQuestionSeconds;

  const formatNow = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const getUpdatedQuestionSeconds = () => {
    const elapsed = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    return baseSavedQuestionSeconds + elapsed;
  };

  const handleSelectOption = (index: number) => {
    if (checkedCurrent) return;
    const prevSelected = draft.answers[currentQuestion.id];
    const existingPath = draft.answerPaths?.[currentQuestion.id] || [];
    const existingChanges = draft.answerChanges?.[currentQuestion.id] ?? 0;

    let nextChanges = existingChanges;
    let nextPath = existingPath;

    if (prevSelected === undefined) {
      nextPath = [index];
    } else if (prevSelected !== index) {
      nextChanges = existingChanges + 1;
      nextPath = [...existingPath, index];
    }

    // Record inter-question gap on first answer interaction for Q2..QN
    const existingGap = draft.questionGapSeconds?.[currentQuestion.id];
    let nextGaps = draft.questionGapSeconds || {};
    if (safeIndex > 0 && existingGap === undefined && draft.lastCheckedAt) {
      const gapSec = Math.max(1, Math.round((Date.now() - draft.lastCheckedAt) / 1000));
      nextGaps = {
        ...nextGaps,
        [currentQuestion.id]: gapSec,
      };
    }

    onUpdateDraft({
      ...draft,
      answers: {
        ...draft.answers,
        [currentQuestion.id]: index,
      },
      answerChanges: {
        ...(draft.answerChanges || {}),
        [currentQuestion.id]: nextChanges,
      },
      answerPaths: {
        ...(draft.answerPaths || {}),
        [currentQuestion.id]: nextPath,
      },
      questionGapSeconds: nextGaps,
      savedAt: formatNow(),
    });
  };

  const handleToggleHint = () => {
    const nextOpen = !showHint;
    setShowHint(nextOpen);
    if (nextOpen && !draft.usedHints?.[currentQuestion.id]) {
      onUpdateDraft({
        ...draft,
        usedHints: {
          ...(draft.usedHints || {}),
          [currentQuestion.id]: true,
        },
        savedAt: formatNow(),
      });
    }
  };

  const handlePauseAndBack = () => {
    if (!checkedCurrent) {
      onUpdateDraft({
        ...draft,
        questionTimeSeconds: {
          ...(draft.questionTimeSeconds || {}),
          [currentQuestion.id]: getUpdatedQuestionSeconds(),
        },
        savedAt: formatNow(),
      });
    }
    onBack();
  };

  const handlePrimaryAction = () => {
    if (!hasSelection) return;
    if (!checkedCurrent) {
      const finalSec = getUpdatedQuestionSeconds();
      const nowMs = Date.now();
      const nextGaps = { ...(draft.questionGapSeconds || {}) };
      if (safeIndex > 0 && nextGaps[currentQuestion.id] === undefined && draft.lastCheckedAt) {
        nextGaps[currentQuestion.id] = Math.max(1, Math.round((nowMs - draft.lastCheckedAt) / 1000));
      } else if (safeIndex === 0) {
        nextGaps[currentQuestion.id] = 0;
      }

      const updatedDraft: ActiveQuizDraft = {
        ...draft,
        questionTimeSeconds: {
          ...(draft.questionTimeSeconds || {}),
          [currentQuestion.id]: finalSec,
        },
        questionGapSeconds: nextGaps,
        lastCheckedAt: nowMs,
        savedAt: formatNow(),
      };
      onUpdateDraft(updatedDraft);
      setLiveQuestionSeconds(finalSec);
      setCheckedCurrent(true);
      return;
    }

    if (isLastQuestion) {
      onFinishQuiz(draft);
    } else {
      setCheckedCurrent(false);
      setShowHint(false);
      onUpdateDraft({
        ...draft,
        currentIndex: safeIndex + 1,
        savedAt: formatNow(),
      });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      {/* Top Bar matching Figma Screen 05 */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handlePauseAndBack}
            className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#173B30] hover:bg-[#EAE4D6]/60 transition-colors -ml-2"
            aria-label="Tạm dừng và quay lại"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#6E7772] uppercase">
              BÀI {topic.number} · {topic.shortTitle}
            </p>
            <h1 className="text-2xl font-bold text-[#173B30] leading-tight">
              {draft.mode === 'review'
                ? draft.guidedSlowMode
                  ? 'Ôn tập chậm có gợi ý'
                  : 'Ôn tập củng cố'
                : draft.mode === 'challenge'
                ? 'Thử thách Vận dụng cao'
                : 'Luyện tập'}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onSimulateOffline}
          className="min-h-[40px] px-3 rounded-xl bg-[#F1E8D8] hover:bg-[#E0C88B]/60 text-[#705E38] text-xs font-semibold inline-flex items-center gap-1.5"
          title="Trải nghiệm màn hình mất mạng & khôi phục"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Thử mất mạng</span>
        </button>
      </div>

      {draft.guidedSlowMode && (
        <div className="rounded-2xl bg-[#F1E8D8] border border-[#E0C88B] px-4 py-3 text-xs sm:text-sm text-[#4A3E24] leading-relaxed">
          <strong className="text-[#705E38]">Chế độ làm chậm có gợi ý:</strong> Hãy dành ít nhất{' '}
          <strong>10 giây</strong> đọc kỹ mốc sự kiện và bấm <em>Xem gợi ý</em> nếu còn phân vân
          trước khi chốt đáp án nhé.
        </div>
      )}

      {/* Progress Row: Câu 3/5 + Live Timer + ✓ Đã lưu */}
      <div>
        <div className="flex items-center justify-between gap-2 text-sm mb-2 flex-wrap">
          <span className="font-bold text-[#173B30] tabular-nums">
            Câu {safeIndex + 1}/{orderedQuestions.length}
          </span>
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-semibold text-[#705E38] bg-[#F1E8D8] px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5 tabular-nums"
              title="Tổng thời gian làm bài đang được ghi nhận"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{formatClockSeconds(liveTotalSeconds)}</span>
            </span>
            {currentChangeCount > 0 && (
              <span className="text-xs font-semibold text-[#705E38] inline-flex items-center gap-1 tabular-nums">
                <RefreshCw className="w-3 h-3" />
                <span>Đổi {currentChangeCount} lần</span>
              </span>
            )}
            <span className="text-xs font-semibold text-[#135A46] inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>Đã lưu</span>
            </span>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#135A46] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Cognitive Level Strip */}
      <div className="rounded-xl bg-[#E7EFE9] px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold tracking-wider text-[#135A46] uppercase">
        <span>{currentQuestion.cognitiveLevel} · CHỌN 1 ĐÁP ÁN</span>
        <span className="tabular-nums font-semibold text-[#173B30]/80">
          Câu này: {formatClockSeconds(liveQuestionSeconds)}
        </span>
      </div>

      {/* Question Prompt */}
      <div>
        <h2 className="text-2xl sm:text-[26px] font-bold text-[#173B30] leading-snug">
          {currentQuestion.prompt}
        </h2>
        <p className="text-sm text-[#5E6862] mt-2">Đọc kĩ câu hỏi rồi chọn câu trả lời nhé.</p>
      </div>

      {/* 4 Option Cards matching Screen 05 */}
      <div className="space-y-3">
        {currentQuestion.options.map((opt, idx) => {
          const isSelected = selectedOption === idx;
          const isOptionCorrect = idx === currentQuestion.correctIndex;

          let cardClass = 'bg-white border-transparent hover:border-[#D9D2C0] text-[#173B30]';
          if (checkedCurrent) {
            if (isOptionCorrect) {
              cardClass = 'bg-[#E7EFE9] border-[#135A46] text-[#173B30]';
            } else if (isSelected && !isOptionCorrect) {
              cardClass = 'bg-[#F8EAE4] border-[#B96B3D] text-[#5C2B16]';
            } else {
              cardClass = 'bg-white/70 border-transparent text-[#6E7772]';
            }
          } else if (isSelected) {
            cardClass = 'bg-[#E7EFE9] border-[#135A46] text-[#173B30]';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectOption(idx)}
              className={`w-full min-h-[60px] rounded-2xl border-2 px-4 py-3.5 text-left flex items-center gap-4 transition-all ${cardClass}`}
            >
              <span className="w-6 flex items-center justify-center shrink-0">
                {checkedCurrent && isOptionCorrect ? (
                  <Check className="w-5 h-5 text-[#135A46] stroke-[2.5]" />
                ) : checkedCurrent && isSelected && !isOptionCorrect ? (
                  <XCircle className="w-5 h-5 text-[#B96B3D]" />
                ) : isSelected ? (
                  <span className="w-3.5 h-3.5 rounded-full bg-[#135A46]" />
                ) : (
                  <span className="text-base font-bold text-[#135A46]">
                    {OPTION_LETTERS[idx]}
                  </span>
                )}
              </span>
              <span className={`text-[15px] leading-snug ${isSelected ? 'font-semibold' : ''}`}>
                {opt}
              </span>
            </button>
          );
        })}
      </div>

      {/* Hint Toggle */}
      <div>
        <button
          type="button"
          onClick={handleToggleHint}
          className="text-sm font-semibold text-[#135A46] hover:text-[#705E38] inline-flex items-center gap-1.5 min-h-[40px]"
        >
          <HelpCircle className="w-4 h-4" />
          <span>{showHint ? 'Ẩn gợi ý' : 'Cần trợ giúp? Xem gợi ý'}</span>
        </button>

        {showHint && (
          <div className="mt-2 rounded-2xl bg-[#F1E8D8] p-4 text-sm text-[#4A3E24] leading-relaxed">
            <span className="font-bold text-[#705E38]">Gợi ý: </span>
            {currentQuestion.hint}
          </div>
        )}
      </div>

      {/* Instant Feedback Box after checking */}
      {checkedCurrent && (
        <div
          className={`rounded-2xl p-4 border ${
            isCorrect
              ? 'bg-[#E7EFE9] border-[#BBD4C4] text-[#173B30]'
              : 'bg-[#F1E8D8] border-[#E0C88B] text-[#4A3E24]'
          }`}
        >
          <p className="text-sm font-bold mb-1">
            {isCorrect
              ? 'Chính xác! Bạn nắm rất chắc ý này.'
              : 'Chưa đúng rồi — xem nhanh giải thích nhé:'}
          </p>
          <p className="text-sm leading-relaxed">{currentQuestion.explanation}</p>
        </div>
      )}

      {/* Primary Action CTA */}
      <div className="space-y-2.5">
        <button
          type="button"
          disabled={!hasSelection}
          onClick={handlePrimaryAction}
          className={`w-full min-h-[54px] rounded-2xl font-semibold text-base transition-all inline-flex items-center justify-center gap-2 ${
            hasSelection
              ? 'bg-[#705E38] hover:bg-[#5B4B2C] text-white'
              : 'bg-[#CFC8B6] text-white/80 cursor-not-allowed'
          }`}
        >
          <span>
            {!checkedCurrent
              ? 'Kiểm tra đáp án'
              : isLastQuestion
              ? 'Xem kết quả & phân tích'
              : 'Câu tiếp theo'}
          </span>
          {checkedCurrent && <ArrowRight className="w-4 h-4" />}
        </button>

        <p className="text-xs text-[#5E6862]">
          Bạn có thể tạm dừng. Thời gian và bài làm sẽ được giữ lại.
        </p>
      </div>

      <p className="text-center text-xs text-[#7D8580] pt-2">Sử ký 7 · Học vững, nhớ lâu</p>
    </div>
  );
}
