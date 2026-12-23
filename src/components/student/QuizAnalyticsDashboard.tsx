import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  HelpCircle,
  RefreshCw,
  Timer,
  XCircle,
} from 'lucide-react';
import type {
  CompletedQuizResult,
  Question,
  QuestionBehaviorTag,
} from '../../types';
import { formatDurationVi, OPTION_LETTERS } from '../../utils/quizAnalytics';

interface QuizAnalyticsDashboardProps {
  result: CompletedQuizResult;
  questions: Question[];
  compactHeader?: boolean;
}

const BEHAVIOR_TAG_META: Record<
  QuestionBehaviorTag,
  { badgeClass: string; barColor: string; weightLabel: string }
> = {
  'Vững kiến thức & Tự tin': {
    badgeClass: 'bg-[#E7EFE9] text-[#135A46]',
    barColor: '#135A46',
    weightLabel: 'Trọng số 1.0',
  },
  'Đúng nhưng phân vân': {
    badgeClass: 'bg-[#F1E8D8] text-[#705E38]',
    barColor: '#C59A43',
    weightLabel: 'Trọng số 0.7',
  },
  'Nghi ngờ đoán mò trúng': {
    badgeClass: 'bg-[#FBF0DC] text-[#9C572E]',
    barColor: '#D48C3B',
    weightLabel: 'Trọng số 0.4',
  },
  'Làm ẩu / Chọn bừa': {
    badgeClass: 'bg-[#F8EAE4] text-[#9F2D19]',
    barColor: '#B93822',
    weightLabel: 'Trọng số 0.0',
  },
  'Ngộ nhận kiến thức': {
    badgeClass: 'bg-[#F8EAE4] text-[#B96B3D]',
    barColor: '#B96B3D',
    weightLabel: 'Trọng số 0.0',
  },
  'Hổng kiến thức & Lúng túng': {
    badgeClass: 'bg-[#F8EAE4] text-[#9F2D19]',
    barColor: '#A8482B',
    weightLabel: 'Trọng số 0.0',
  },
};

export function QuizAnalyticsDashboard({
  result,
  questions,
  compactHeader = false,
}: QuizAnalyticsDashboardProps) {
  const { analytics, records } = result;
  const maxQuestionTime = Math.max(15, ...records.map((r) => r.timeSpentSeconds));

  const isWarningState =
    analytics.learnerStateCode === 'rapid_guessing' ||
    analytics.learnerStateCode === 'misconception' ||
    analytics.learnerStateCode === 'knowledge_gap';

  const stateBadgeClass =
    analytics.learnerStateCode === 'mastered_confident'
      ? 'bg-[#E7EFE9] text-[#135A46] border border-[#C3DACB]'
      : analytics.learnerStateCode === 'basic_uncertain'
      ? 'bg-white/95 text-[#705E38] border border-[#E0C88B]'
      : 'bg-[#F8EAE4] text-[#9F2D19] border border-[#E6C3B3]';

  const masteryBarColor =
    analytics.masteryScore >= 75
      ? '#135A46'
      : analytics.masteryScore >= 50
      ? '#705E38'
      : '#B96B3D';

  return (
    <div className="space-y-5">
      {!compactHeader && (
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              DASHBOARD PHÂN TÍCH HÀNH VI LÀM BÀI
            </p>
            <h3 className="text-xl font-bold text-[#173B30] mt-0.5">
              Thời gian, độ phân vân &amp; chỉ số nắm chắc thực chất
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#5E6862]">
            {result.mode === 'review'
              ? 'Lượt ôn tập'
              : result.mode === 'challenge'
              ? 'Thử thách vận dụng'
              : 'Bài luyện tập'}{' '}
            · Bài {result.topicNumber}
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
          <p
            className={`text-[11px] tabular-nums ${
              analytics.avgTimeSec <= 5 ? 'text-[#9F2D19] font-semibold' : 'text-[#5E6862]'
            }`}
          >
            TB {analytics.avgTimeSec} giây / câu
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
          <p className="text-[11px] text-[#5E6862]">
            {analytics.rapidGuessCount > 0
              ? `${analytics.rapidGuessCount}/${records.length} câu ≤ 5 giây`
              : 'Nhịp chuyển câu ổn định'}
          </p>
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
            Ở {analytics.changedQuestionCount}/{records.length} câu (TB {analytics.avgAnswerChanges})
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#705E38]">
            <Activity className="w-3.5 h-3.5" />
            <span>Nắm chắc thực chất</span>
          </div>
          <p
            className={`text-lg sm:text-xl font-bold tabular-nums leading-tight ${
              analytics.masteryScore >= 75
                ? 'text-[#135A46]'
                : analytics.masteryScore >= 50
                ? 'text-[#705E38]'
                : 'text-[#9F2D19]'
            }`}
          >
            {analytics.masteryScore}%
          </p>
          <p className="text-[11px] text-[#5E6862] tabular-nums">
            Tỷ lệ đúng: <strong className="text-[#173B30]">{analytics.accuracyRate}%</strong>
          </p>
        </div>
      </div>

      {/* Mastery & Knowledge Retention Diagnosis Card */}
      <div
        className={`rounded-[24px] border p-5 sm:p-6 space-y-4 ${
          isWarningState
            ? 'bg-[#FDF4EE] border-[#E6C3B3]'
            : 'bg-[#F1E8D8] border-[#E0C88B]/70'
        }`}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isWarningState
                  ? 'bg-[#B93822] text-white'
                  : 'bg-[#705E38] text-[#E0C88B]'
              }`}
            >
              {isWarningState ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Brain className="w-5 h-5" />
              )}
            </div>
            <div>
              <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
                CHẨN ĐOÁN TRẠNG THÁI HỌC TẬP
              </p>
              <h4
                className={`text-lg sm:text-xl font-bold mt-0.5 ${
                  isWarningState ? 'text-[#8C2B19]' : 'text-[#173B30]'
                }`}
              >
                {analytics.learnerState}
              </h4>
            </div>
          </div>

          <span className={`px-3 py-1 rounded-xl text-xs font-bold ${stateBadgeClass}`}>
            {analytics.verdictSummary}
          </span>
        </div>

        <p className="text-sm text-[#2F2A1E] leading-relaxed">{analytics.masteryComment}</p>

        {/* Genuine Mastery Score vs Accuracy Rate Meter */}
        <div className="rounded-2xl bg-white/90 border border-[#E0C88B]/50 p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold flex-wrap gap-2">
            <span className="text-[#173B30]">
              Chỉ số nắm chắc thực chất (masteryScore ≤ tỷ lệ đúng)
            </span>
            <span className="text-[#173B30] tabular-nums">
              <strong style={{ color: masteryBarColor }}>{analytics.masteryScore}%</strong> / Tỷ lệ
              đúng {analytics.accuracyRate}%
            </span>
          </div>
          <div className="relative h-2.5 w-full rounded-full bg-[#E8E2D2] overflow-hidden">
            {/* Ghost bar showing raw accuracyRate */}
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#D8D1BE] transition-all duration-500"
              style={{ width: `${analytics.accuracyRate}%` }}
            />
            {/* Foreground bar showing true weighted masteryScore */}
            <div
              className="relative h-full rounded-full transition-all duration-500"
              style={{
                width: `${analytics.masteryScore}%`,
                backgroundColor: masteryBarColor,
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#5E6862] flex-wrap gap-2 pt-0.5">
            <span>
              Vững &amp; tự tin:{' '}
              <strong className="text-[#135A46]">{analytics.confidentCorrectCount}</strong>
            </span>
            <span>
              Đúng nhưng phân vân:{' '}
              <strong className="text-[#705E38]">{analytics.hesitantCorrectCount}</strong>
            </span>
            <span>
              Đoán mò trúng:{' '}
              <strong className="text-[#9C572E]">{analytics.luckyGuessCorrectCount}</strong>
            </span>
            <span>
              Chưa đúng:{' '}
              <strong className="text-[#9F2D19]">
                {records.length - result.correctCount}
              </strong>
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
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${
                    isWarningState ? 'bg-[#B93822]' : 'bg-[#705E38]'
                  }`}
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Per-Question Timing, Behavior Tag & Mastery Weight Chart */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h4 className="text-base font-bold text-[#173B30]">
              Chi tiết hành vi từng câu hỏi &amp; trọng số nắm chắc
            </h4>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Kết hợp độ chính xác, thời gian trả lời và số lần đổi đáp án để đánh giá thực chất.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-[#5E6862] flex-wrap">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#135A46]" /> Vững (1.0)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C59A43]" /> Phân vân (0.7)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D48C3B]" /> Đoán mò trúng (0.4)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B93822]" /> Sai (0.0)
            </span>
          </div>
        </div>

        <div className="space-y-3">
          {records.map((rec, idx) => {
            const q = questions.find((item) => item.id === rec.questionId);
            const meta =
              BEHAVIOR_TAG_META[rec.behaviorTag] ||
              BEHAVIOR_TAG_META['Hổng kiến thức & Lúng túng'];
            const widthPct = Math.max(
              8,
              Math.min(100, Math.round((rec.timeSpentSeconds / maxQuestionTime) * 100))
            );
            const pathLetters = (
              rec.answerPath?.length ? rec.answerPath : [rec.selectedIndex]
            ).map((optIdx) => OPTION_LETTERS[optIdx] ?? '?');

            return (
              <div key={`${rec.questionId}-${idx}`} className="space-y-1.5">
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
                        <XCircle className="w-4 h-4 text-[#B93822] shrink-0" />
                      )}
                      <span className="text-sm font-bold text-[#173B30] truncate">
                        Câu {idx + 1} · {q?.subTopic || 'Nội dung chủ đề'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {rec.behaviorTag}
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
                        backgroundColor: meta.barColor,
                      }}
                    />
                  </div>

                  {/* Answer changes, hesitation level & mastery weight */}
                  <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#5E6862]">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <RefreshCw className="w-3 h-3 text-[#705E38]" />
                        Đổi đáp án:{' '}
                        <strong className="text-[#173B30]">{rec.answerChanges} lần</strong>
                      </span>

                      <span className="text-[#5E6862]">
                        Phân vân:{' '}
                        <strong className="text-[#173B30]">{rec.questionHesitationVi}</strong>
                      </span>

                      {pathLetters.length > 1 && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#705E38]">
                          <span>Lộ trình:</span>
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
                      className={`font-semibold tabular-nums ${
                        rec.masteryWeight >= 1
                          ? 'text-[#135A46]'
                          : rec.masteryWeight > 0
                          ? 'text-[#705E38]'
                          : 'text-[#B93822]'
                      }`}
                    >
                      {meta.weightLabel}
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
