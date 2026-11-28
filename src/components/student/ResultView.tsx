import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import type { CompletedQuizResult, LessonTopic, Question } from '../../types';
import { formatDurationVi, OPTION_LETTERS } from '../../utils/quizAnalytics';
import { DongSonSunIcon } from '../VnIcons';
import { QuizAnalyticsDashboard } from './QuizAnalyticsDashboard';

interface ResultViewProps {
  studentFirstName: string;
  topic: LessonTopic;
  result: CompletedQuizResult;
  questions: Question[];
  onBack: () => void;
  onStartTargetedReview: (topicId: string, weakSubTopic?: string) => void;
  onReturnToPath: () => void;
}

export function ResultView({
  studentFirstName,
  topic,
  result,
  questions,
  onBack,
  onStartTargetedReview,
  onReturnToPath,
}: ResultViewProps) {
  const [reviewOpen, setReviewOpen] = useState(false);

  const delta = Math.max(0, result.newMastery - result.previousMastery);
  const isPerfect = result.correctCount === result.totalCount;

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      {/* Top Bar matching Screen 06 */}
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
            {result.mode === 'review' ? 'ÔN TẬP' : 'LUYỆN TẬP'} · BÀI {topic.number}
          </p>
          <h1 className="text-2xl font-bold text-[#173B30] leading-tight">Kết quả của bạn</h1>
        </div>
      </div>

      {/* Signature #705E38 Score Card matching Screen 06 */}
      <div className="relative overflow-hidden rounded-[26px] bg-[#705E38] p-6 sm:p-7 text-white shadow-xs">
        <div className="pointer-events-none absolute -right-10 -bottom-10 opacity-15 text-[#E0C88B]">
          <DongSonSunIcon className="w-48 h-48" />
        </div>
        <div className="relative z-10">
          <p className="text-xs font-bold tracking-wider text-[#E0C88B] uppercase">
            {isPerfect ? 'XUẤT SẮC!' : 'BẠN ĐANG TIẾN BỘ!'}
          </p>

          <div className="flex items-center gap-5 mt-3">
            <span className="text-5xl sm:text-6xl font-bold tracking-tight text-white tabular-nums">
              {result.correctCount}/{result.totalCount}
            </span>
            <div className="text-sm text-[#F1E8D8] leading-relaxed">
              <p>câu trả lời đúng</p>
              <p className="tabular-nums">
                Hoàn thành trong {formatDurationVi(result.totalDurationSeconds)}
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mt-5">
            {isPerfect ? `Tuyệt vời, ${studentFirstName}!` : `Rất tốt, ${studentFirstName}!`}
          </h2>
        </div>
      </div>

      {/* Topic Mastery Progression Card */}
      <div>
        <h3 className="text-lg font-bold text-[#173B30] mb-3">Thành thạo chủ đề</h3>
        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-3 text-2xl sm:text-[26px] font-bold text-[#173B30] tabular-nums">
              <span>{result.previousMastery}%</span>
              <ArrowRight className="w-5 h-5 text-[#173B30]" />
              <span>{result.newMastery}%</span>
            </div>
            <span className="text-sm font-bold text-[#135A46] tabular-nums">
              +{delta} điểm
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#135A46] transition-all duration-500"
              style={{ width: `${result.newMastery}%` }}
            />
          </div>
          <p className="text-xs text-[#5E6862]">
            Điểm đã được lưu. Ôn lại không làm mất điểm.
          </p>
        </div>
      </div>

      {/* Behavioral & Hesitation Analytics Dashboard */}
      <QuizAnalyticsDashboard result={result} questions={questions} />

      {/* Adaptive Next Step Recommendation in #F1E8D8 matching Screen 06 */}
      <div>
        <h3 className="text-lg font-bold text-[#173B30] mb-3">Bước tiếp theo dành cho bạn</h3>
        <div className="rounded-[24px] bg-[#F1E8D8] p-5 space-y-3">
          <div className="w-full rounded-xl bg-white px-3.5 py-2">
            <span className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              {isPerfect && result.analytics.hesitationScore <= 25
                ? 'SẴN SÀNG BƯỚC TIẾP'
                : isPerfect
                ? 'ÔN NHẸ ĐỂ NHỚ CHẮC'
                : 'CẦN CỦNG CỐ'}
            </span>
          </div>
          <h4 className="text-xl font-bold text-[#173B30]">
            {isPerfect && result.analytics.hesitationScore <= 25
              ? 'Bạn đã nắm vững chủ đề này'
              : isPerfect
              ? 'Đúng toàn bộ nhưng vẫn còn đôi chỗ phân vân'
              : result.weakSubTopic || 'Hệ quả của các cuộc phát kiến'}
          </h4>
          <p className="text-sm text-[#353024] leading-relaxed">
            {isPerfect && result.analytics.hesitationScore <= 25
              ? 'Toàn bộ câu hỏi đều chính xác và trả lời tự tin! Bạn có thể quay về lộ trình để mở khóa bài học tiếp theo.'
              : isPerfect
              ? 'Bạn đã trả lời đúng hết nhưng thời gian dừng lại hoặc số lần đổi đáp án còn cao ở một vài câu. Xem nhanh lại sơ đồ tư duy sẽ giúp bạn ghi nhớ thật vững.'
              : `Bạn còn nhầm ở ${result.weakCount} câu về phần này. Ôn nhanh phần này rồi thử 3 câu tương tự nhé.`}
          </p>
          <p className="text-xs font-semibold text-[#705E38]">
            {isPerfect
              ? 'Đã mở khóa chủ đề tiếp theo trong lộ trình'
              : 'Khoảng 5 phút · Không cần học lại cả bài'}
          </p>
        </div>
      </div>

      {/* Action Buttons matching Screen 06 */}
      <div className="space-y-3">
        {isPerfect ? (
          <button
            type="button"
            onClick={onReturnToPath}
            className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Về lộ trình học tiếp</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStartTargetedReview(topic.id, result.weakSubTopic)}
            className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Ôn phần chưa vững</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setReviewOpen(true)}
          className="w-full min-h-[52px] rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#135A46] font-semibold text-base transition-colors"
        >
          Xem lại chi tiết {result.totalCount} câu trả lời
        </button>

        <p className="text-xs text-[#5E6862] inline-flex items-center gap-1.5 pt-1">
          <Check className="w-3.5 h-3.5 text-[#135A46]" />
          <span>Đã lưu kết quả &amp; dữ liệu phân tích lúc {result.syncedAt}</span>
        </p>
      </div>

      <p className="text-center text-xs text-[#7D8580] pt-2">Sử ký 7 · Học vững, nhớ lâu</p>

      {/* Answer Review Modal */}
      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl max-h-[85vh] rounded-[24px] bg-[#F8F7F2] flex flex-col shadow-xl overflow-hidden border border-[#EAE4D6]">
            <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#705E38]">Chi tiết bài làm</p>
                <h3 className="text-lg font-bold text-[#173B30]">
                  Xem lại {result.records.length} câu trả lời
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5">
              {result.records.map((rec, idx) => {
                const q = questions.find((item) => item.id === rec.questionId);
                if (!q) return null;
                const trail = (rec.answerPath?.length ? rec.answerPath : [rec.selectedIndex]).map(
                  (i) => OPTION_LETTERS[i] ?? '?'
                );
                return (
                  <div
                    key={rec.questionId}
                    className="rounded-2xl bg-white p-4 border border-[#EAE4D6] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#705E38]">
                        Câu {idx + 1} · {q.cognitiveLevel}
                      </span>
                      {rec.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#135A46]">
                          <CheckCircle2 className="w-4 h-4" /> Đúng
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B96B3D]">
                          <XCircle className="w-4 h-4" /> Cần ôn lại
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#173B30]">{q.prompt}</p>
                    <div className="flex items-center gap-3 flex-wrap text-[11px] font-semibold text-[#705E38] bg-[#F8F7F2] rounded-xl px-3 py-1.5">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" /> {rec.timeSpentSeconds} giây
                      </span>
                      {idx > 0 && (
                        <span className="tabular-nums">
                          Khoảng chuyển câu: {rec.gapFromPreviousSeconds}s
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <RefreshCw className="w-3 h-3" /> Đổi {rec.answerChanges} lần
                      </span>
                      {trail.length > 1 && <span>({trail.join(' → ')})</span>}
                    </div>
                    <p className="text-xs text-[#5E6862]">
                      Bạn chọn: <strong className="text-[#173B30]">{q.options[rec.selectedIndex]}</strong>
                    </p>
                    {!rec.isCorrect && (
                      <p className="text-xs text-[#135A46]">
                        Đáp án đúng: <strong>{q.options[q.correctIndex]}</strong>
                      </p>
                    )}
                    <p className="text-xs text-[#4F5953] bg-[#F1E8D8]/70 rounded-xl p-2.5 leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
