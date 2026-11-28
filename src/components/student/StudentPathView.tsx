import React from 'react';
import { ArrowRight, Check, HeartHandshake, Lock } from 'lucide-react';
import { HERITAGE_MAP_SRC, LESSON_TOPICS } from '../../data/curriculum';
import type { CompanionMessage, LessonTopic, TopicProgressState } from '../../types';
import { DongSonSunIcon, HistoricalBanner } from '../VnIcons';

interface StudentPathViewProps {
  studentFirstName: string;
  progressMap: Record<string, TopicProgressState>;
  messages: CompanionMessage[];
  onOpenTopic: (topicId: string) => void;
  onContinueActive: (topicId: string) => void;
}

export function StudentPathView({
  studentFirstName,
  progressMap,
  messages,
  onOpenTopic,
  onContinueActive,
}: StudentPathViewProps) {
  const completedCount = LESSON_TOPICS.filter(
    (t) => progressMap[t.id]?.status === 'completed'
  ).length;
  const totalCount = LESSON_TOPICS.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  const activeTopic: LessonTopic =
    LESSON_TOPICS.find((t) => progressMap[t.id]?.status === 'in_progress') || LESSON_TOPICS[0];
  const activeProgress = progressMap[activeTopic.id] || {
    topicId: activeTopic.id,
    status: 'in_progress',
    completedParts: 2,
    mastery: 75,
    lastSavedAt: '19:42',
  };

  const chapters = [
    {
      number: 1,
      title: 'Tây Âu từ thế kỉ V đến nửa đầu thế kỉ XVI',
      subtitle: 'CHƯƠNG 1',
      topics: LESSON_TOPICS.filter((t) => t.chapterNumber === 1),
    },
    {
      number: 2,
      title: 'Trung Quốc và Ấn Độ thời trung đại',
      subtitle: 'CHƯƠNG 2 · TRUNG QUỐC VÀ ẤN ĐỘ',
      topics: LESSON_TOPICS.filter((t) => t.chapterNumber === 2),
    },
  ];

  const latestMessage = messages[0];

  return (
    <div className="space-y-7">
      {/* Greeting */}
      <div>
        <h2 className="text-3xl sm:text-[34px] font-bold text-[#173B30] tracking-tight">
          Chào {studentFirstName}!
        </h2>
        <p className="text-[15px] text-[#5E6862] mt-1">Hôm nay mình khám phá điều gì nhỉ?</p>
      </div>

      {/* Hero Split on Desktop / Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Signature #705E38 Continue Learning Hero Card matching Screen 02 */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-[26px] bg-[#705E38] p-6 sm:p-7 text-white flex flex-col justify-between shadow-xs">
          <div className="pointer-events-none absolute -right-10 -top-10 opacity-15 text-[#E0C88B]">
            <DongSonSunIcon className="w-48 h-48" />
          </div>

          <div className="relative z-10">
            <p className="text-xs font-semibold tracking-wider text-[#E0C88B] uppercase">
              ĐANG HỌC · CHƯƠNG {activeTopic.chapterNumber}
            </p>
            <h3 className="text-2xl sm:text-[26px] font-bold text-white mt-2.5 leading-snug">
              {activeTopic.title}
            </h3>
            <p className="text-sm text-[#F1E8D8]/90 mt-2">
              Bài {activeTopic.number} · Đã học {activeProgress.completedParts}/
              {activeTopic.parts.length} phần · Còn{' '}
              {Math.max(2, (activeTopic.parts.length - activeProgress.completedParts) * 3 + 2)} phút
            </p>
          </div>

          <button
            type="button"
            onClick={() => onContinueActive(activeTopic.id)}
            className="relative z-10 mt-6 w-full min-h-[52px] rounded-2xl bg-[#E0C88B] hover:bg-[#D7BC77] active:scale-[0.99] text-[#173B30] font-bold text-[15px] transition-all inline-flex items-center justify-center gap-2"
          >
            <span>Tiếp tục học</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right companion card on Desktop (Heritage Map + Encouragement) */}
        <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
          <HistoricalBanner
            src={HERITAGE_MAP_SRC}
            alt="Bản đồ hải trình lịch sử và thương cảng Đại Việt"
            caption="Kết nối kiến thức: Hải trình thế kỉ XV–XVI & thương cảng Đại Việt"
            className="h-44 lg:flex-1 border border-[#EAE4D6]"
          />

          {latestMessage && (
            <div className="rounded-2xl bg-[#F1E8D8] p-4 border border-[#E0C88B]/50">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#705E38]">
                  <HeartHandshake className="w-4 h-4" />
                  <span>{latestMessage.fromName}</span>
                </span>
                <span className="text-[11px] text-[#7A6B4D]">{latestMessage.createdAt}</span>
              </div>
              <p className="text-xs sm:text-[13px] text-[#3E3726] leading-relaxed">
                “{latestMessage.content}”
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Overall Progress Bar matching Screen 02 */}
      <div>
        <div className="flex items-baseline justify-between gap-3 mb-2.5">
          <h3 className="text-xl font-bold text-[#173B30]">Lộ trình của bạn</h3>
          <span className="text-sm font-semibold text-[#135A46] tabular-nums">
            {completedCount}/{totalCount} bài hoàn thành
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#705E38] transition-all duration-500"
            style={{ width: `${Math.max(18, progressPercent)}%` }}
          />
        </div>
      </div>

      {/* Chapters & Topic Nodes */}
      <div className="space-y-8">
        {chapters.map((chapter) => (
          <section key={chapter.number} className="space-y-3.5">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#5E6862] uppercase">
                {chapter.subtitle}
              </p>
              <h4 className="text-2xl font-bold text-[#173B30] mt-1 leading-snug max-w-xl">
                {chapter.title}
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3.5">
              {chapter.topics.map((topic) => {
                const state = progressMap[topic.id];
                const status = state?.status || 'locked';
                const isCompleted = status === 'completed';
                const isInProgress = status === 'in_progress';
                const isLocked = status === 'locked';

                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => onOpenTopic(topic.id)}
                    className={`w-full text-left rounded-[22px] p-4 sm:p-5 flex items-center gap-4 transition-all border ${
                      isCompleted
                        ? 'bg-[#E7EFE9]/90 border-[#D9E6DC] hover:bg-[#E1ECE4]'
                        : isInProgress
                        ? 'bg-white border-[#E5DEC9] shadow-2xs hover:border-[#705E38]/50'
                        : 'bg-[#F0EFEA] border-transparent hover:bg-[#EAE8E1]'
                    }`}
                  >
                    {/* Status Circle matching Screen 02 */}
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 font-bold text-base tabular-nums ${
                        isCompleted
                          ? 'bg-[#DDE8E0] text-[#135A46]'
                          : isInProgress
                          ? 'bg-[#E0C88B] text-[#173B30]'
                          : 'bg-[#E2E5E0] text-[#5E6862]'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-5 h-5 stroke-[2.5]" />
                      ) : (
                        String(topic.number).padStart(2, '0')
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h5
                          className={`text-base sm:text-[17px] font-bold truncate ${
                            isLocked ? 'text-[#5E6862]' : 'text-[#173B30]'
                          }`}
                        >
                          {topic.title}
                        </h5>
                        {isLocked && <Lock className="w-4 h-4 text-[#8C948F] shrink-0" />}
                      </div>
                      <p className="text-xs sm:text-sm text-[#5E6862] mt-1">
                        {isCompleted
                          ? `Đã hoàn thành · Thành thạo ${state.mastery}%`
                          : isInProgress
                          ? state.completedParts >= topic.parts.length
                            ? 'Đang học · Bước tiếp theo: Luyện tập'
                            : `Đang học · Đã xem ${state.completedParts}/${topic.parts.length} phần · Bước tiếp theo: Luyện tập`
                          : `Tiếp theo · Hoàn thành Bài ${topic.number - 1} để mở (nhấn để xem trước)`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
