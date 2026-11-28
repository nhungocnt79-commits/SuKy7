import React from 'react';
import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  HelpCircle,
  RefreshCw,
  Timer,
  XCircle,
} from 'lucide-react';
import type { CompletedQuizResult, HesitationLevel, Question } from '../../types';
import { formatDurationVi, OPTION_LETTERS } from '../../utils/quizAnalytics';

interface QuizAnalyticsDashboardProps {
  result: CompletedQuizResult;
  questions: Question[];
  compactHeader?: boolean;
}

const HESITATION_META: Record<
  HesitationLevel,
  { label: string; badgeClass: string; barColor: string }
> = {
  confident: {
    label: 'Tự tin',
    badgeClass: 'bg-[#E7EFE9] text-[#135A46]',
    barColor: '#135A46',
  },
  moderate: {
    label: 'Hơi phân vân',
    badgeClass: 'bg-[#F1E8D8] text-[#705E38]',
    barColor: '#C59A43',
  },
  high: {
    label: 'Phân vân nhiều',
    badgeClass: 'bg-[#F8EAE4] text-[#B96B3D]',
    barColor: '#B96B3D',
  },
};

export function QuizAnalyticsDashboard({
  result,
  questions,
  compactHeader = false,
}: QuizAnalyticsDashboardProps) {
  const { analytics, records } = result;
  const maxQuestionTime = Math.max(15, ...records.map((r) => r.timeSpentSeconds));

  const verdictAccent =
    analytics.verdictCode === 'mastered_confident'
      ? 'bg-[#E7EFE9] text-[#135A46]'
      : analytics.verdictCode === 'correct_but_hesitant' ||
        analytics.verdictCode === 'developing_uncertain'
      ? 'bg-[#F1E8D8] text-[#705E38]'
      : 'bg-[#F8EAE4] text-[#B96B3D]';

  return (
    <div className="space-y-5">
      {!compactHeader && (
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              DASHBOARD PHÂN TÍCH HÀNH VI LÀM BÀI
            </p>
            <h3 className="text-xl font-bold text-[#173B30] mt-0.5">
              Thời gian, độ phân vân & mức nắm kiến thức
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#5E6862]">
            {result.mode === 'review' ? 'Lượt ôn tập' : 'Bài luyện tập'} · Bài {result.topicNumber}
          </span>
        </div>
      )}

      {/* 4 Core Behavioral KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#705E38]">
            <Clock className="w-3.5 h-3.5" />
            <span>Tổng thời gian</span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-[#173B30] tabular-nums leading-tight">
            {formatDurationVi(analytics.totalDurationSeconds)}
          </p>
          <p className="text-[11px] text-[#5E6862] tabular-nums">
            TB {analytics.averageTimePerQuestion} giây / câu
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#705E38]">
            <Timer className="w-3.5 h-3.5" />
            <span>Giữa các câu</span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-[#173B30] tabular-nums leading-tight">
            {analytics.averageGapSeconds > 0
              ? `${analytics.averageGapSeconds} giây`
              : 'Liên tục'}
          </p>
          <p className="text-[11px] text-[#5E6862]">Nhịp chuyển câu trung bình</p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#705E38]">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đổi đáp án</span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-[#173B30] tabular-nums leading-tight">
            {analytics.totalAnswerChanges} lần
          </p>
          <p className="text-[11px] text-[#5E6862] tabular-nums">
            Ở {analytics.changedQuestionCount}/{records.length} câu hỏi
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#705E38]">
            <Activity className="w-3.5 h-3.5" />
            <span>Mức phân vân</span>
          </div>
          <p className="text-lg sm:text-xl font-bold text-[#173B30] leading-tight">
            {analytics.hesitationLabel}
          </p>
          <p className="text-[11px] text-[#135A46] font-semibold tabular-nums">
            Độ tự tin: {analytics.confidenceScore}%
          </p>
        </div>
      </div>

      {/* Mastery & Knowledge Retention Diagnosis Card */}
      <div className="rounded-[24px] bg-[#F1E8D8] border border-[#E0C88B]/70 p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#705E38] text-[#E0C88B] flex items-center justify-center shrink-0 mt-0.5">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
                NHẬN XÉT ĐỘ THÀNH THẠO & NẮM KIẾN THỨC
              </p>
              <h4 className="text-lg sm:text-xl font-bold text-[#173B30] mt-0.5">
                {analytics.verdictTitle}
              </h4>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-xl text-xs font-bold ${verdictAccent} bg-white/90`}>
            {analytics.verdictSummary}
          </span>
        </div>

        <p className="text-sm text-[#2F2A1E] leading-relaxed">{analytics.masteryComment}</p>

        {/* Confidence vs Hesitation Meter */}
        <div className="rounded-2xl bg-white/85 border border-[#E0C88B]/50 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#135A46]">Chỉ số chắc chắn kiến thức</span>
            <span className="text-[#173B30] tabular-nums">{analytics.confidenceScore}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E8E2D2] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${analytics.confidenceScore}%`,
                backgroundColor:
                  analytics.confidenceScore >= 75
                    ? '#135A46'
                    : analytics.confidenceScore >= 45
                    ? '#705E38'
                    : '#B96B3D',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#5E6862] flex-wrap gap-2 pt-0.5">
            <span>
              Đúng &amp; tự tin: <strong className="text-[#135A46]">{analytics.confidentCorrectCount}</strong> câu
            </span>
            <span>
              Đúng nhưng phân vân:{' '}
              <strong className="text-[#705E38]">{analytics.hesitantCorrectCount}</strong> câu
            </span>
            <span>
              Chưa đúng:{' '}
              <strong className="text-[#B96B3D]">{records.length - result.correctCount}</strong> câu
            </span>
          </div>
        </div>

        {/* Specific Behavioral Insights */}
        {analytics.insights.length > 0 && (
          <ul className="space-y-2 pt-1">
            {analytics.insights.map((line, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm text-[#353024] leading-relaxed"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#705E38] shrink-0 mt-2" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Per-Question Timing & Inter-Question Gap Chart */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h4 className="text-base font-bold text-[#173B30]">
              Biểu đồ thời gian làm bài &amp; nhịp giữa các câu
            </h4>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Thanh dài hoặc số lần đổi đáp án cao cho thấy phần kiến thức còn phân vân.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#5E6862]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#135A46]" /> Tự tin
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C59A43]" /> Hơi phân vân
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B96B3D]" /> Phân vân cao
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {records.map((rec, idx) => {
            const q = questions.find((item) => item.id === rec.questionId);
            const meta = HESITATION_META[rec.hesitationLevel];
            const widthPct = Math.max(
              10,
              Math.min(100, Math.round((rec.timeSpentSeconds / maxQuestionTime) * 100))
            );
            const pathLetters = (rec.answerPath?.length ? rec.answerPath : [rec.selectedIndex]).map(
              (optIdx) => OPTION_LETTERS[optIdx] ?? '?'
            );

            return (
              <div key={`${rec.questionId}-${idx}`} className="space-y-1.5">
                {/* Inter-question gap marker between Q(i-1) and Q(i) */}
                {idx > 0 && (
                  <div className="flex items-center gap-2 pl-2 py-0.5 text-[11px] text-[#7D8580]">
                    <span className="h-3.5 w-px bg-[#DFD7C4]" />
                    <span className="tabular-nums">
                      Khoảng chuyển Câu {idx} → Câu {idx + 1}:{' '}
                      <strong className="text-[#705E38]">{rec.gapFromPreviousSeconds} giây</strong>
                    </span>
                  </div>
                )}

                <div className="rounded-2xl bg-[#F8F7F2] border border-[#EFEAE0] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      {rec.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-[#135A46] shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#B96B3D] shrink-0" />
                      )}
                      <span className="text-sm font-bold text-[#173B30] truncate">
                        Câu {idx + 1} · {q?.subTopic || 'Nội dung chủ đề'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-sm font-bold text-[#173B30] tabular-nums">
                        {rec.timeSpentSeconds}s
                      </span>
                    </div>
                  </div>

                  {/* Bar */}
                  <div className="h-2 w-full rounded-full bg-[#E5E3DB] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: rec.isCorrect ? meta.barColor : '#B96B3D',
                      }}
                    />
                  </div>

                  {/* Answer changes & choice trail */}
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#5E6862]">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <RefreshCw className="w-3 h-3 text-[#705E38]" />
                        Đổi đáp án:{' '}
                        <strong className="text-[#173B30]">{rec.answerChanges} lần</strong>
                      </span>

                      {pathLetters.length > 1 && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#705E38]">
                          <span>Lộ trình chọn:</span>
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#173B30]">
                            {pathLetters.map((letter, lIdx) => (
                              <React.Fragment key={lIdx}>
                                {lIdx > 0 && <ArrowRight className="w-3 h-3 text-[#8E9590]" />}
                                <span>{letter}</span>
                              </React.Fragment>
                            ))}
                          </span>
                        </span>
                      )}

                      {rec.usedHint && (
                        <span className="inline-flex items-center gap-1 text-[#705E38]">
                          <HelpCircle className="w-3 h-3" />
                          <span>Có xem gợi ý</span>
                        </span>
                      )}
                    </div>

                    <span
                      className={`font-semibold ${
                        rec.isCorrect ? 'text-[#135A46]' : 'text-[#B96B3D]'
                      }`}
                    >
                      {rec.isCorrect
                        ? rec.hesitationLevel === 'confident'
                          ? 'Nắm vững'
                          : 'Đúng · Nên ôn lại'
                        : 'Chưa đúng'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
