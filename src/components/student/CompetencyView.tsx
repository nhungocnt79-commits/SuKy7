import React, { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Clock, RefreshCw, TrendingUp } from 'lucide-react';
import { LESSON_TOPICS } from '../../data/curriculum';
import type { CompletedQuizResult, Question, TopicProgressState } from '../../types';
import { formatDurationVi } from '../../utils/quizAnalytics';
import { DongSonSunIcon } from '../VnIcons';
import { QuizAnalyticsDashboard } from './QuizAnalyticsDashboard';

interface CompetencyViewProps {
  progressMap: Record<string, TopicProgressState>;
  quizHistory: CompletedQuizResult[];
  questions: Question[];
  onStartReview: (topicId: string, weakSubTopic?: string) => void;
  onOpenTopic: (topicId: string) => void;
  onOpenCharts?: () => void;
}

export function CompetencyView({
  progressMap,
  quizHistory,
  questions,
  onStartReview,
  onOpenTopic,
  onOpenCharts,
}: CompetencyViewProps) {
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>(quizHistory[0]?.id || '');

  const completedCount = LESSON_TOPICS.filter(
    (t) => progressMap[t.id]?.status === 'completed'
  ).length;
  const activeTopic =
    LESSON_TOPICS.find((t) => progressMap[t.id]?.status === 'in_progress') || LESSON_TOPICS[1];
  const activeMastery = progressMap[activeTopic.id]?.mastery ?? 75;
  const weakConcept =
    progressMap[activeTopic.id]?.weakSubTopic || 'Hệ quả của các cuộc phát kiến';

  const assessedTopics = LESSON_TOPICS.filter((t) => (progressMap[t.id]?.mastery ?? 0) > 0);

  const selectedAttempt = useMemo(() => {
    if (quizHistory.length === 0) return null;
    return quizHistory.find((item) => item.id === selectedHistoryId) || quizHistory[0];
  }, [quizHistory, selectedHistoryId]);

  const aggregateStats = useMemo(() => {
    if (quizHistory.length === 0) return null;
    const totalSeconds = quizHistory.reduce(
      (sum, item) => sum + item.analytics.totalDurationSeconds,
      0
    );
    const totalChanges = quizHistory.reduce(
      (sum, item) => sum + item.analytics.totalAnswerChanges,
      0
    );
    const avgMasteryScore = Math.round(
      quizHistory.reduce(
        (sum, item) => sum + (item.analytics.masteryScore ?? item.masteryScore ?? 0),
        0
      ) / quizHistory.length
    );
    return {
      attemptCount: quizHistory.length,
      avgDurationSeconds: Math.round(totalSeconds / quizHistory.length),
      totalChanges,
      avgMasteryScore,
    };
  }, [quizHistory]);

  const getMasteryLabel = (score: number) => {
    if (score >= 80) return 'Vững vàng';
    if (score >= 50) return 'Đang tiến bộ';
    return 'Cần củng cố';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Brown Summary Card matching Figma Screen 07 */}
      <div className="relative overflow-hidden rounded-[26px] bg-[#705E38] p-6 sm:p-7 text-white shadow-xs">
        <div className="pointer-events-none absolute -right-10 -bottom-10 opacity-15 text-[#E0C88B]">
          <DongSonSunIcon className="w-48 h-48" />
        </div>
        <div className="relative z-10">
          <p className="text-xs font-bold tracking-wider text-[#E0C88B] uppercase">
            BẠN ĐÃ LÀM ĐƯỢC
          </p>
          <h2 className="text-3xl font-bold text-white leading-tight mt-2">
            Mỗi bước nhỏ,
            <br />
            một tiến bộ mới.
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 mt-6">
            <div>
              <p className="text-2xl font-bold text-white tabular-nums">
                {completedCount}/{LESSON_TOPICS.length}
              </p>
              <p className="text-sm font-medium text-[#F1E8D8]/90 mt-0.5">bài hoàn thành</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#E0C88B] tabular-nums">{activeMastery}%</p>
              <p className="text-sm font-medium text-[#E0C88B] mt-0.5">chủ đề đang học</p>
            </div>
            {aggregateStats && (
              <div>
                <p className="text-2xl font-bold text-white tabular-nums">
                  {aggregateStats.avgMasteryScore}%
                </p>
                <p className="text-sm font-medium text-[#F1E8D8]/90 mt-0.5">nắm chắc TB</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick entry to Biểu đồ năng lực của tôi */}
      {onOpenCharts && (
        <button
          type="button"
          onClick={onOpenCharts}
          className="w-full rounded-[22px] bg-[#E7EFE9] hover:bg-[#DCE7DF] border border-[#C3DACB] p-4 sm:p-5 flex items-center justify-between gap-3 transition-colors text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#135A46] text-white flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-[#173B30]">
                Xem Biểu đồ năng lực của tôi
              </p>
              <p className="text-xs text-[#4F5953]">
                So sánh chỉ số nắm chắc thực chất, tỷ lệ đúng theo từng chủ đề và tiến bộ qua các
                lần làm bài.
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#135A46] shrink-0" />
        </button>
      )}

      {/* Mastery by Topic matching Screen 07 */}
      <div>
        <h3 className="text-xl font-bold text-[#173B30] mb-3.5">Năng lực theo chủ đề</h3>
        <div className="space-y-3.5">
          {assessedTopics.map((topic) => {
            const mastery = progressMap[topic.id]?.mastery ?? 0;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onOpenTopic(topic.id)}
                className="w-full text-left rounded-[22px] bg-white border border-[#EAE4D6] hover:border-[#705E38]/40 p-5 space-y-2.5 transition-colors"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-base font-bold text-[#173B30]">{topic.title}</span>
                  <span className="text-xl font-bold text-[#135A46] tabular-nums">{mastery}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#135A46] transition-all duration-500"
                    style={{ width: `${mastery}%` }}
                  />
                </div>
                <p className="text-xs text-[#5E6862]">{getMasteryLabel(mastery)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Persistent Behavior & Hesitation Analytics Dashboard Section */}
      <div className="space-y-4 pt-1">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#705E38]" />
            <h3 className="text-xl font-bold text-[#173B30]">
              Dashboard phân tích bài làm &amp; mức độ phân vân
            </h3>
          </div>
          {aggregateStats && (
            <span className="text-xs font-semibold text-[#705E38] bg-[#F1E8D8] px-3 py-1 rounded-xl tabular-nums">
              {aggregateStats.attemptCount} lượt đã lưu
            </span>
          )}
        </div>

        {quizHistory.length === 0 ? (
          <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-6 text-center space-y-2">
            <p className="text-base font-bold text-[#173B30]">Chưa có dữ liệu bài làm nào</p>
            <p className="text-sm text-[#5E6862]">
              Sau khi hoàn thành một lượt Luyện tập hoặc Ôn tập, hệ thống sẽ tự động lưu tổng thời
              gian, khoảng thời gian giữa các câu, số lần đổi đáp án và đưa ra nhận xét độ thành thạo
              tại đây.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Attempt Selector List */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {quizHistory.map((item) => {
                const isSelected = selectedAttempt?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedHistoryId(item.id)}
                    className={`shrink-0 text-left rounded-2xl px-4 py-3 border transition-all min-w-[235px] ${
                      isSelected
                        ? 'bg-[#705E38] text-white border-[#705E38]'
                        : 'bg-white text-[#173B30] border-[#EAE4D6] hover:border-[#705E38]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider">
                      <span className={isSelected ? 'text-[#E0C88B]' : 'text-[#135A46]'}>
                        {item.mode === 'review'
                          ? 'Ôn tập'
                          : item.mode === 'challenge'
                          ? 'Thử thách'
                          : 'Luyện tập'}{' '}
                        · Bài {item.topicNumber}
                      </span>
                      <span className="tabular-nums">
                        {item.analytics.accuracyRate}% đúng · {item.analytics.masteryScore}% chắc
                      </span>
                    </div>
                    <p className="text-sm font-bold mt-1 truncate">{item.topicTitle}</p>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 truncate ${
                        isSelected ? 'text-[#E0C88B]' : 'text-[#705E38]'
                      }`}
                    >
                      {item.analytics.learnerState}
                    </p>
                    <div
                      className={`flex items-center gap-3 text-[11px] mt-1.5 tabular-nums ${
                        isSelected ? 'text-[#F1E8D8]' : 'text-[#5E6862]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDurationVi(item.analytics.totalDurationSeconds)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <RefreshCw className="w-3 h-3" />
                        Đổi {item.analytics.totalAnswerChanges} lần
                      </span>
                    </div>
                    <p
                      className={`text-[10px] mt-1 ${
                        isSelected ? 'text-[#E0C88B]/90' : 'text-[#8E9590]'
                      }`}
                    >
                      {item.completedDateLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            {selectedAttempt && (
              <QuizAnalyticsDashboard
                result={selectedAttempt}
                questions={questions}
                compactHeader={true}
              />
            )}
          </div>
        )}
      </div>

      {/* Adaptive Reinforcement Card in #F1E8D8 matching Screen 07 */}
      <div className="rounded-[24px] bg-[#F1E8D8] p-6 space-y-3">
        <h3 className="text-xl font-bold text-[#173B30]">Đến lúc củng cố rồi!</h3>
        <div className="text-sm text-[#353024] space-y-0.5">
          <p className="font-semibold">{weakConcept}</p>
          <p>3 câu dành riêng cho bạn · 5 phút</p>
        </div>
        <button
          type="button"
          onClick={() => onStartReview(activeTopic.id, weakConcept)}
          className="mt-2 w-full min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
        >
          <span>Bắt đầu ôn tập</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs text-[#5E6862] leading-relaxed">
        Điểm thành thạo được giữ nguyên khi học lại.
        <br />
        Chủ đề chưa học sẽ chưa được đánh giá.
      </p>
    </div>
  );
}
