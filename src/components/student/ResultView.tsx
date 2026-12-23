import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  RefreshCw,
  Sparkles,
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
  onStartStudyTheory: (topicId: string) => void;
  onStartGuidedSlowReview: (topicId: string, weakSubTopic?: string) => void;
  onStartTargetedReview: (topicId: string, weakSubTopic?: string) => void;
  onStartChallengeMode: (topicId: string) => void;
  onOpenMaterials: () => void;
  onReturnToPath: () => void;
}

export function ResultView({
  studentFirstName,
  topic,
  result,
  questions,
  onBack,
  onStartStudyTheory,
  onStartGuidedSlowReview,
  onStartTargetedReview,
  onStartChallengeMode,
  onOpenMaterials,
  onReturnToPath,
}: ResultViewProps) {
  const [reviewOpen, setReviewOpen] = useState(false);

  const { analytics, records } = result;
  const stateCode = analytics.learnerStateCode;
  const delta = result.newMastery - result.previousMastery;

  // Filtered question lists for deep personalized recommendations (Requirement 4)
  const misconceptionItems = records
    .map((rec, idx) => ({ rec, idx, q: questions.find((item) => item.id === rec.questionId) }))
    .filter((item) => item.rec.behaviorTag === 'Ngộ nhận kiến thức' && item.q);

  const uncertainOrLuckyItems = records
    .map((rec, idx) => ({ rec, idx, q: questions.find((item) => item.id === rec.questionId) }))
    .filter(
      (item) =>
        (item.rec.behaviorTag === 'Đúng nhưng phân vân' ||
          item.rec.behaviorTag === 'Nghi ngờ đoán mò trúng') &&
        item.q
    );

  const knowledgeGapSubTopics = Array.from(
    new Set(
      records
        .filter((r) => !r.isCorrect || r.behaviorTag === 'Đúng nhưng phân vân')
        .map((r) => questions.find((q) => q.id === r.questionId)?.subTopic)
        .filter((s): s is string => Boolean(s))
    )
  );

  // Hero card messaging strictly aligned with learnerState (never praising rapid guessing!)
  const heroMeta = (() => {
    switch (stateCode) {
      case 'rapid_guessing':
        return {
          kicker: 'CẦN ĐIỀU CHỈNH CÁCH LÀM BÀI',
          headline: `Chậm lại một chút nhé, ${studentFirstName}!`,
          badgeBg: 'bg-[#F8EAE4] text-[#9F2D19]',
        };
      case 'misconception':
        return {
          kicker: 'PHÁT HIỆN HIỂU NHẦM KIẾN THỨC',
          headline: `Cùng tháo gỡ vài điểm dễ nhầm, ${studentFirstName}!`,
          badgeBg: 'bg-[#F8EAE4] text-[#B96B3D]',
        };
      case 'knowledge_gap':
        return {
          kicker: 'CẦN CỦNG CỐ NỀN TẢNG',
          headline: `Ôn lại từng ý nhỏ sẽ vững ngay, ${studentFirstName}!`,
          badgeBg: 'bg-[#F8EAE4] text-[#9F2D19]',
        };
      case 'basic_uncertain':
        return {
          kicker: 'NẮM CƠ BẢN · CẦN CHẮC CHẮN HƠN',
          headline: `Khá tốt rồi, cùng làm vững thêm nhé ${studentFirstName}!`,
          badgeBg: 'bg-[#F1E8D8] text-[#705E38]',
        };
      case 'mastered_confident':
      default:
        return {
          kicker: 'VỮNG KIẾN THỨC & TỰ TIN',
          headline: `Xuất sắc, ${studentFirstName}!`,
          badgeBg: 'bg-[#E7EFE9] text-[#135A46]',
        };
    }
  })();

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
            {result.mode === 'review'
              ? 'ÔN TẬP'
              : result.mode === 'challenge'
              ? 'THỬ THÁCH VẬN DỤNG'
              : 'LUYỆN TẬP'}{' '}
            · BÀI {topic.number}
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
            {heroMeta.kicker}
          </p>

          <div className="flex items-center gap-5 mt-3 flex-wrap">
            <span className="text-5xl sm:text-6xl font-bold tracking-tight text-white tabular-nums">
              {result.correctCount}/{result.totalCount}
            </span>
            <div className="text-sm text-[#F1E8D8] leading-relaxed">
              <p>
                câu trả lời đúng (<strong className="text-white">{analytics.accuracyRate}%</strong>)
              </p>
              <p className="tabular-nums">
                Hoàn thành trong {formatDurationVi(result.totalDurationSeconds)} (TB{' '}
                {analytics.avgTimeSec}s/câu)
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white mt-5">{heroMeta.headline}</h2>
        </div>
      </div>

      {/* 3 Clear Separate Core Diagnostic Metrics (Requirement 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-4 sm:p-5 flex flex-col justify-between">
          <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
            Tỷ lệ đúng (accuracyRate)
          </p>
          <p className="text-3xl font-bold text-[#173B30] tabular-nums mt-2">
            {analytics.accuracyRate}%
          </p>
          <p className="text-xs text-[#5E6862] mt-1 tabular-nums">
            {result.correctCount}/{result.totalCount} câu trả lời đúng
          </p>
        </div>

        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-4 sm:p-5 flex flex-col justify-between">
          <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
            Chỉ số nắm chắc thực chất
          </p>
          <p
            className={`text-3xl font-bold tabular-nums mt-2 ${
              analytics.masteryScore >= 75
                ? 'text-[#135A46]'
                : analytics.masteryScore >= 50
                ? 'text-[#705E38]'
                : 'text-[#9F2D19]'
            }`}
          >
            {analytics.masteryScore}%
          </p>
          <p className="text-xs text-[#5E6862] mt-1">
            Tính theo trọng số hành vi (luôn ≤ tỷ lệ đúng)
          </p>
        </div>

        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-4 sm:p-5 flex flex-col justify-between">
          <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
            Trạng thái hành vi
          </p>
          <div className="mt-2">
            <span
              className={`inline-block px-2.5 py-1 rounded-xl text-xs font-bold leading-snug ${heroMeta.badgeBg}`}
            >
              {analytics.learnerState}
            </span>
          </div>
          <p className="text-xs text-[#5E6862] mt-2 tabular-nums">
            {analytics.rapidGuessCount > 0
              ? `${analytics.rapidGuessCount} câu ≤ 5s · Đổi ${analytics.totalAnswerChanges} lần`
              : `TB ${analytics.avgTimeSec}s/câu · Đổi ${analytics.totalAnswerChanges} lần`}
          </p>
        </div>
      </div>

      {/* Topic Mastery Progression Card (70% latest + 30% previous weighted) */}
      <div>
        <h3 className="text-lg font-bold text-[#173B30] mb-3">
          Cập nhật độ thành thạo chủ đề
        </h3>
        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-3 text-2xl sm:text-[26px] font-bold text-[#173B30] tabular-nums">
              <span>{result.previousMastery}%</span>
              <ArrowRight className="w-5 h-5 text-[#173B30]" />
              <span>{result.newMastery}%</span>
            </div>
            <span
              className={`text-sm font-bold tabular-nums ${
                delta > 0
                  ? 'text-[#135A46]'
                  : delta < 0
                  ? 'text-[#9F2D19]'
                  : 'text-[#705E38]'
              }`}
            >
              {delta > 0 ? `+${delta} điểm` : delta < 0 ? `${delta} điểm` : 'Giữ nguyên'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                result.newMastery >= 75
                  ? 'bg-[#135A46]'
                  : result.newMastery >= 50
                  ? 'bg-[#705E38]'
                  : 'bg-[#B96B3D]'
              }`}
              style={{ width: `${result.newMastery}%` }}
            />
          </div>
          <p className="text-xs text-[#5E6862]">
            Điểm thành thạo chủ đề được cập nhật theo trung bình có trọng số (70% phiên mới nhất +
            30% điểm cũ) phản ánh đúng mức độ nắm chắc hiện tại.
          </p>
        </div>
      </div>

      {/* Behavioral & Hesitation Analytics Dashboard */}
      <QuizAnalyticsDashboard result={result} questions={questions} />

      {/* Deep Personalized Adaptive Next Step Card (Requirement 4) */}
      <div>
        <h3 className="text-lg font-bold text-[#173B30] mb-3">
          Lộ trình cá nhân hóa dành riêng cho bạn
        </h3>
        <div
          className={`rounded-[24px] p-5 sm:p-6 space-y-4 border ${
            stateCode === 'rapid_guessing' ||
            stateCode === 'misconception' ||
            stateCode === 'knowledge_gap'
              ? 'bg-[#FDF4EE] border-[#E6C3B3]'
              : 'bg-[#F1E8D8] border-[#E0C88B]/70'
          }`}
        >
          <div className="w-full rounded-xl bg-white px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
            <span
              className={`text-xs font-bold tracking-wider uppercase ${
                stateCode === 'mastered_confident'
                  ? 'text-[#135A46]'
                  : stateCode === 'basic_uncertain'
                  ? 'text-[#705E38]'
                  : 'text-[#9F2D19]'
              }`}
            >
              {analytics.learnerState}
            </span>
            <span className="text-[11px] font-semibold text-[#5E6862]">
              {analytics.adaptiveActionDuration}
            </span>
          </div>

          <h4 className="text-xl font-bold text-[#173B30]">{analytics.adaptiveActionTitle}</h4>
          <p className="text-sm text-[#353024] leading-relaxed">
            {analytics.adaptiveActionDescription}
          </p>

          {/* State 1: Rapid Guessing Warning Details */}
          {stateCode === 'rapid_guessing' && (
            <div className="rounded-2xl bg-white/95 border border-[#E6C3B3] p-4 space-y-2">
              <p className="text-xs font-bold text-[#9F2D19] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Cảnh báo tốc độ chọn: Trung bình chỉ {analytics.avgTimeSec} giây/câu (
                  {analytics.rapidGuessCount}/{result.totalCount} câu chọn trong ≤ 5 giây)
                </span>
              </p>
              <p className="text-xs text-[#4F4337] leading-relaxed">
                Để nhớ lịch sử lớp 7 lâu dài, hãy đọc kỹ <strong>mốc thời gian, tên nhân vật</strong>{' '}
                và <strong>từ khóa nguyên nhân – hệ quả</strong> trước khi chốt đáp án.
              </p>
            </div>
          )}

          {/* State 2: Misconception — list exact confident-but-wrong questions */}
          {stateCode === 'misconception' && misconceptionItems.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#9F2D19]">
                Các câu bạn chọn dứt khoát nhưng bị hiểu nhầm ({misconceptionItems.length} câu):
              </p>
              {misconceptionItems.map(({ rec, idx, q }) =>
                q ? (
                  <div
                    key={rec.questionId}
                    className="rounded-2xl bg-white border border-[#E6C3B3] p-3.5 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-[#705E38]">
                      Câu {idx + 1} · {q.subTopic} ({rec.timeSpentSeconds}s · 0 lần đổi)
                    </p>
                    <p className="text-sm font-bold text-[#173B30]">{q.prompt}</p>
                    <p className="text-xs text-[#9F2D19]">
                      Bạn chọn nhầm: <strong>{q.options[rec.selectedIndex]}</strong>
                    </p>
                    <p className="text-xs text-[#135A46]">
                      Bản chất lịch sử đúng: <strong>{q.options[q.correctIndex]}</strong>
                    </p>
                    <p className="text-xs text-[#4F5953] bg-[#F8F7F2] rounded-xl p-2.5 leading-relaxed">
                      {q.explanation}
                    </p>
                  </div>
                ) : null
              )}
            </div>
          )}

          {/* State 3: Knowledge Gap — suggest breaking down lesson & reviewing mind maps */}
          {stateCode === 'knowledge_gap' && (
            <div className="rounded-2xl bg-white/95 border border-[#E6C3B3] p-4 space-y-2">
              <p className="text-xs font-bold text-[#705E38] uppercase">
                Gợi ý chia nhỏ mục tiêu ôn tập trước khi kiểm tra lại:
              </p>
              <ul className="space-y-1 text-xs text-[#353024]">
                <li>
                  • Bước 1: Mở <strong>Học liệu &amp; Sơ đồ tư duy</strong> để xem lại hệ thống từ
                  khóa chính của Bài {topic.number}.
                </li>
                {knowledgeGapSubTopics.length > 0 && (
                  <li>
                    • Bước 2: Tập trung vào các tiểu mục còn lúng túng:{' '}
                    <strong>{knowledgeGapSubTopics.join(', ')}</strong>.
                  </li>
                )}
                <li>• Bước 3: Làm lại lượt ôn tập ngắn 3 câu có gợi ý để củng cố.</li>
              </ul>
            </div>
          )}

          {/* State 4: Basic Uncertain — filter & list "Đúng nhưng phân vân" & "Nghi ngờ đoán mò trúng" */}
          {stateCode === 'basic_uncertain' && uncertainOrLuckyItems.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#705E38]">
                Xem lại giải thích các câu làm đúng nhưng còn phân vân / đoán mò (
                {uncertainOrLuckyItems.length} câu):
              </p>
              {uncertainOrLuckyItems.map(({ rec, idx, q }) =>
                q ? (
                  <div
                    key={rec.questionId}
                    className="rounded-2xl bg-white border border-[#E0C88B] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#705E38]">
                        Câu {idx + 1} · {q.subTopic}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#F1E8D8] text-[#705E38] text-[11px] font-bold">
                        {rec.behaviorTag} ({rec.timeSpentSeconds}s · đổi {rec.answerChanges} lần)
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#173B30]">{q.prompt}</p>
                    <p className="text-xs text-[#135A46]">
                      Đáp án đúng: <strong>{q.options[q.correctIndex]}</strong>
                    </p>
                    <p className="text-xs text-[#4F5953] bg-[#F8F7F2] rounded-xl p-2.5 leading-relaxed">
                      <strong>Giải thích để nhớ chắc:</strong> {q.explanation}
                    </p>
                  </div>
                ) : null
              )}
            </div>
          )}

          {/* State 5: Mastered & Confident */}
          {stateCode === 'mastered_confident' && (
            <div className="rounded-2xl bg-white/90 border border-[#C3DACB] p-4 flex items-start gap-2.5 text-xs text-[#173B30] leading-relaxed">
              <Sparkles className="w-4 h-4 text-[#135A46] shrink-0 mt-0.5" />
              <span>
                Bạn đã hoàn thành vững vàng Bài {topic.number} với độ chính xác{' '}
                <strong>{analytics.accuracyRate}%</strong> và chỉ số nắm chắc thực chất{' '}
                <strong>{analytics.masteryScore}%</strong>. Chủ đề tiếp theo đã sẵn sàng, hoặc bạn
                có thể chinh phục ngay thử thách Vận dụng cao!
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tailored Action Buttons per Learner State */}
      <div className="space-y-3">
        {stateCode === 'rapid_guessing' && (
          <>
            <button
              type="button"
              onClick={() => onStartStudyTheory(topic.id)}
              className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors px-4"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Ôn lại lý thuyết cốt lõi &amp; Làm chậm có gợi ý</span>
            </button>
            <button
              type="button"
              onClick={() => onStartGuidedSlowReview(topic.id, result.weakSubTopic)}
              className="w-full min-h-[50px] rounded-2xl bg-[#F1E8D8] hover:bg-[#E0C88B]/70 text-[#705E38] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Làm lại chậm rãi có gợi ý ngay (3 câu)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}

        {stateCode === 'misconception' && (
          <button
            type="button"
            onClick={() => onStartGuidedSlowReview(topic.id, result.weakSubTopic)}
            className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Ôn tập sửa lỗi ngộ nhận kiến thức</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {stateCode === 'knowledge_gap' && (
          <>
            <button
              type="button"
              onClick={onOpenMaterials}
              className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              <span>Ôn từ khóa &amp; Sơ đồ tư duy trước khi làm lại</span>
            </button>
            <button
              type="button"
              onClick={() => onStartStudyTheory(topic.id)}
              className="w-full min-h-[50px] rounded-2xl bg-[#F1E8D8] hover:bg-[#E0C88B]/70 text-[#705E38] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Đọc lại từng phần Bài {topic.number}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </>
        )}

        {stateCode === 'basic_uncertain' && (
          <button
            type="button"
            onClick={() => onStartTargetedReview(topic.id, result.weakSubTopic)}
            className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>Củng cố các phần chưa chắc chắn</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {stateCode === 'mastered_confident' && (
          <>
            <button
              type="button"
              onClick={onReturnToPath}
              className="w-full min-h-[54px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Chuyển sang chủ đề tiếp theo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onStartChallengeMode(topic.id)}
              className="w-full min-h-[50px] rounded-2xl bg-[#F1E8D8] hover:bg-[#E0C88B]/70 text-[#705E38] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>Thử thách câu hỏi Vận dụng cao</span>
            </button>
          </>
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
                const trail = (
                  rec.answerPath?.length ? rec.answerPath : [rec.selectedIndex]
                ).map((i) => OPTION_LETTERS[i] ?? '?');
                return (
                  <div
                    key={rec.questionId}
                    className="rounded-2xl bg-white p-4 border border-[#EAE4D6] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#705E38]">
                        Câu {idx + 1} · {q.cognitiveLevel}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-[#F1E8D8] text-[#705E38] text-[11px] font-bold">
                          {rec.behaviorTag}
                        </span>
                        {rec.isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#135A46]">
                            <CheckCircle2 className="w-4 h-4" /> Đúng
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B93822]">
                            <XCircle className="w-4 h-4" /> Sai
                          </span>
                        )}
                      </div>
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
                      <span className="tabular-nums">
                        Trọng số: {rec.masteryWeight.toFixed(1)}
                      </span>
                      {trail.length > 1 && <span>({trail.join(' → ')})</span>}
                    </div>
                    <p className="text-xs text-[#5E6862]">
                      Bạn chọn:{' '}
                      <strong className="text-[#173B30]">{q.options[rec.selectedIndex]}</strong>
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
