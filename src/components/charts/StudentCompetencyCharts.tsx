import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, BarChart3, Compass, Radar as RadarIcon, TrendingUp } from 'lucide-react';
import { LESSON_TOPICS } from '../../data/curriculum';
import type {
  FirestoreMasteryProfileRecord,
  FirestoreSessionRecord,
} from '../../types';
import {
  clampPercent,
  getLearnerStateColor,
  LEARNER_STATE_BG_STYLES,
  LEARNER_STATE_COLORS,
  LEARNER_STATE_ORDER,
  LEARNER_STATE_SHORT_LABELS,
  normalizeChartLearnerState,
  safeNumber,
  type ChartLearnerState,
} from '../../utils/chartTheme';

export interface StudentCompetencyChartsProps {
  userId: string;
  studentName?: string;
  className?: string;
  masteryProfiles: FirestoreMasteryProfileRecord[];
  sessions: FirestoreSessionRecord[];
  onStartPractice?: () => void;
  compact?: boolean;
}

interface TopicChartRow {
  topicId: string;
  shortLabel: string;
  topicName: string;
  accuracyRate: number;
  masteryScore: number;
  learnerState: ChartLearnerState;
  hasAttempt: boolean;
}

interface SessionTrendRow {
  attemptLabel: string;
  sessionId: string;
  topicLabel: string;
  topicName: string;
  dateLabel: string;
  accuracyRate: number;
  masteryScore: number;
  gap: number;
  avgTimeSec: number;
  learnerState: ChartLearnerState;
}

function formatShortDate(iso?: string): string {
  if (!iso) return 'Gần đây';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Gần đây';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month} · ${hh}:${mm}`;
}

export function StudentCompetencyCharts({
  userId,
  studentName,
  className,
  masteryProfiles,
  sessions,
  onStartPractice,
  compact = false,
}: StudentCompetencyChartsProps) {
  const [topicChartMode, setTopicChartMode] = useState<'bar' | 'radar'>('bar');

  // Strict per-student isolation: NEVER display data belonging to any other userId
  const myMasteryProfiles = useMemo(
    () => masteryProfiles.filter((m) => m.userId === userId),
    [masteryProfiles, userId]
  );

  const mySessions = useMemo(
    () =>
      sessions
        .filter((s) => s.userId === userId)
        .sort((a, b) => (a.createdAtIso || '').localeCompare(b.createdAtIso || '')),
    [sessions, userId]
  );

  // Build Chart 1 dataset across curriculum topics
  const topicData = useMemo<TopicChartRow[]>(() => {
    const profileByTopic = new Map<string, FirestoreMasteryProfileRecord>();
    myMasteryProfiles.forEach((p) => {
      if (p.topicId) {
        profileByTopic.set(p.topicId, p);
      }
    });

    // Latest session per topic as fallback if mastery_profile is missing accuracyRate/learnerState
    const latestSessionByTopic = new Map<string, FirestoreSessionRecord>();
    mySessions.forEach((s) => {
      if (s.topicId) {
        latestSessionByTopic.set(s.topicId, s);
      }
    });

    const knownIds = new Set(LESSON_TOPICS.map((t) => t.id));
    const extraTopicIds = Array.from(
      new Set([
        ...myMasteryProfiles.map((p) => p.topicId),
        ...mySessions.map((s) => s.topicId),
      ])
    ).filter((id) => id && !knownIds.has(id));

    const baseTopics = [
      ...LESSON_TOPICS.map((t) => ({
        id: t.id,
        shortLabel: `Bài ${t.number}`,
        title: t.title,
      })),
      ...extraTopicIds.map((id) => {
        const prof = profileByTopic.get(id);
        return {
          id,
          shortLabel: id,
          title: prof?.topicTitle || id,
        };
      }),
    ];

    return baseTopics.map((t) => {
      const prof = profileByTopic.get(t.id);
      const sess = latestSessionByTopic.get(t.id);
      const hasAttempt = Boolean(
        sess || (prof && (safeNumber(prof.mastery) > 0 || safeNumber(prof.accuracyRate) > 0 || prof.learnerState))
      );

      if (!hasAttempt) {
        return {
          topicId: t.id,
          shortLabel: t.shortLabel,
          topicName: t.title,
          accuracyRate: 0,
          masteryScore: 0,
          learnerState: 'Chưa làm bài',
          hasAttempt: false,
        };
      }

      const acc = clampPercent(
        prof && safeNumber(prof.accuracyRate) > 0
          ? prof.accuracyRate
          : sess?.accuracyRate ?? prof?.mastery ?? 0
      );
      const rawMastery = clampPercent(
        prof ? prof.masteryScore ?? prof.mastery : sess?.masteryScore ?? 0
      );
      const masteryScore = acc > 0 ? Math.min(acc, rawMastery) : rawMastery;
      const learnerState = normalizeChartLearnerState(
        prof?.learnerState || sess?.learnerState || ''
      );

      return {
        topicId: t.id,
        shortLabel: t.shortLabel,
        topicName: prof?.topicTitle || t.title,
        accuracyRate: acc,
        masteryScore,
        learnerState,
        hasAttempt: true,
      };
    });
  }, [myMasteryProfiles, mySessions]);

  // Build Chart 2 dataset: ascending sessions over time
  const sessionTrendData = useMemo<SessionTrendRow[]>(() => {
    return mySessions.map((s, idx) => {
      const topic = LESSON_TOPICS.find((t) => t.id === s.topicId);
      const acc = clampPercent(s.accuracyRate ?? s.score);
      const mast = Math.min(acc, clampPercent(s.masteryScore ?? acc));
      return {
        attemptLabel: `Lần ${idx + 1}`,
        sessionId: s.sessionId,
        topicLabel: topic ? `Bài ${topic.number}` : s.topicId || 'Chủ đề',
        topicName: topic ? topic.title : s.topicId || 'Lịch sử 7',
        dateLabel: formatShortDate(s.createdAtIso),
        accuracyRate: acc,
        masteryScore: mast,
        gap: Math.max(0, acc - mast),
        avgTimeSec: Math.max(0, Number(safeNumber(s.avgTimeSec, 0).toFixed(1))),
        learnerState: normalizeChartLearnerState(s.learnerState || s.verdictTitle),
      };
    });
  }, [mySessions]);

  const assessedTopics = topicData.filter((t) => t.hasAttempt);
  const hasAnyData = assessedTopics.length > 0 || sessionTrendData.length > 0;

  // Summary metrics
  const summary = useMemo(() => {
    if (!hasAnyData) {
      return {
        avgMastery: 0,
        avgAccuracy: 0,
        latestState: 'Chưa làm bài' as ChartLearnerState,
      };
    }
    const source =
      assessedTopics.length > 0
        ? assessedTopics
        : sessionTrendData.map((s) => ({
            masteryScore: s.masteryScore,
            accuracyRate: s.accuracyRate,
          }));
    const avgMastery = clampPercent(
      source.reduce((sum, item) => sum + item.masteryScore, 0) / Math.max(1, source.length)
    );
    const avgAccuracy = clampPercent(
      source.reduce((sum, item) => sum + item.accuracyRate, 0) / Math.max(1, source.length)
    );
    const latestSession = sessionTrendData[sessionTrendData.length - 1];
    const latestState: ChartLearnerState =
      latestSession?.learnerState ||
      assessedTopics[assessedTopics.length - 1]?.learnerState ||
      'Chưa làm bài';
    return { avgMastery, avgAccuracy, latestState };
  }, [hasAnyData, assessedTopics, sessionTrendData]);

  // Empty state when student has not done any quiz yet
  if (!hasAnyData) {
    return (
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#F1E8D8] text-[#705E38] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <div className="space-y-1.5 max-w-md mx-auto">
          <h3 className="text-lg sm:text-xl font-bold text-[#173B30]">
            {studentName ? `${studentName} chưa có dữ liệu bài làm` : 'Bạn chưa có dữ liệu biểu đồ năng lực'}
          </h3>
          <p className="text-sm text-[#5E6862] leading-relaxed">
            Hãy hoàn thành ít nhất một bài luyện tập hoặc ôn tập Lịch sử 7 để hệ thống vẽ biểu đồ
            chỉ số nắm chắc thực chất, tỷ lệ đúng và tiến bộ theo thời gian thực.
          </p>
        </div>
        {onStartPractice && (
          <button
            type="button"
            onClick={onStartPractice}
            className="min-h-[48px] px-6 rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>Đi tới lộ trình làm bài</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }

  const latestStyle = LEARNER_STATE_BG_STYLES[summary.latestState];

  return (
    <div className={compact ? 'space-y-5' : 'space-y-6'}>
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-[20px] bg-[#705E38] text-white p-4 flex flex-col justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#E0C88B]">
            Chỉ số nắm chắc thực chất TB
          </p>
          <p className="text-3xl font-bold tabular-nums mt-1.5">{summary.avgMastery}%</p>
          <p className="text-xs text-[#F1E8D8]/85 mt-1">
            {assessedTopics.length}/{LESSON_TOPICS.length} chủ đề đã đánh giá
            {className ? ` · Lớp ${className}` : ''}
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 flex flex-col justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#705E38]">
            Tỷ lệ chính xác TB
          </p>
          <p className="text-3xl font-bold text-[#173B30] tabular-nums mt-1.5">
            {summary.avgAccuracy}%
          </p>
          <p className="text-xs text-[#5E6862] mt-1 tabular-nums">
            {sessionTrendData.length} phiên làm bài đã ghi nhận
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4 flex flex-col justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#705E38]">
            Trạng thái năng lực gần nhất
          </p>
          <div className="mt-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold border"
              style={{
                backgroundColor: latestStyle.bg,
                color: latestStyle.text,
                borderColor: latestStyle.border,
              }}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: LEARNER_STATE_COLORS[summary.latestState] }}
              />
              <span>{summary.latestState}</span>
            </span>
          </div>
          <p className="text-xs text-[#5E6862] mt-2">
            Đồng bộ thời gian thực từ Cloud Firestore
          </p>
        </div>
      </div>

      {/* CHART 1: Competency by History 7 Topic (Grouped Bar or Radar) */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#705E38] uppercase">
              BIỂU ĐỒ 1 · THEO CHỦ ĐỀ LỊCH SỬ 7
            </p>
            <h3 className="text-lg font-bold text-[#173B30] mt-0.5">
              Năng lực theo chủ đề: Nắm chắc thực chất vs Tỷ lệ đúng
            </h3>
          </div>

          <div className="inline-flex rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTopicChartMode('bar')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                topicChartMode === 'bar'
                  ? 'bg-[#705E38] text-white'
                  : 'text-[#5E6862] hover:text-[#173B30]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Cột nhóm</span>
            </button>
            <button
              type="button"
              onClick={() => setTopicChartMode('radar')}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                topicChartMode === 'radar'
                  ? 'bg-[#705E38] text-white'
                  : 'text-[#5E6862] hover:text-[#173B30]'
              }`}
            >
              <RadarIcon className="w-3.5 h-3.5" />
              <span>Radar</span>
            </button>
          </div>
        </div>

        <div className="w-full h-[290px] sm:h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            {topicChartMode === 'bar' ? (
              <BarChart
                data={topicData}
                margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                barGap={6}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#173B30', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#EAE4D6' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#5E6862', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F8F7F2' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0].payload as TopicChartRow;
                    const stateColor = getLearnerStateColor(row.learnerState);
                    return (
                      <div className="rounded-2xl bg-white border border-[#EAE4D6] shadow-lg p-3.5 text-xs space-y-1.5 max-w-[260px]">
                        <p className="font-bold text-[#173B30] text-sm leading-snug">
                          {row.shortLabel}: {row.topicName}
                        </p>
                        {row.hasAttempt ? (
                          <>
                            <div className="flex items-center justify-between gap-4 pt-1">
                              <span className="text-[#5E6862]">Tỷ lệ đúng (accuracyRate):</span>
                              <strong className="text-[#173B30] tabular-nums">
                                {row.accuracyRate}%
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[#5E6862]">Nắm chắc (masteryScore):</span>
                              <strong
                                className="tabular-nums"
                                style={{ color: stateColor }}
                              >
                                {row.masteryScore}%
                              </strong>
                            </div>
                            <div className="pt-1.5 border-t border-[#F0ECE1] flex items-center gap-1.5">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: stateColor }}
                              />
                              <span className="font-semibold" style={{ color: stateColor }}>
                                {row.learnerState}
                              </span>
                            </div>
                          </>
                        ) : (
                          <p className="text-[#64748b] italic">Chưa làm bài ở chủ đề này</p>
                        )}
                      </div>
                    );
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) => (
                    <span className="text-[#3E3726] font-medium">{value}</span>
                  )}
                />
                <Bar
                  dataKey="accuracyRate"
                  name="Tỷ lệ chính xác (%)"
                  fill="#E0C88B"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={34}
                />
                <Bar
                  dataKey="masteryScore"
                  name="Chỉ số nắm chắc thực chất (%)"
                  fill="#705E38"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={34}
                >
                  {topicData.map((entry) => (
                    <Cell
                      key={entry.topicId}
                      fill={
                        entry.hasAttempt
                          ? getLearnerStateColor(entry.learnerState)
                          : '#cbd5e1'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={topicData}>
                <PolarGrid stroke="#E5DEC9" />
                <PolarAngleAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#173B30', fontSize: 12, fontWeight: 600 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#6E7772', fontSize: 10 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0].payload as TopicChartRow;
                    const stateColor = getLearnerStateColor(row.learnerState);
                    return (
                      <div className="rounded-2xl bg-white border border-[#EAE4D6] shadow-lg p-3 text-xs space-y-1 max-w-[240px]">
                        <p className="font-bold text-[#173B30]">{row.topicName}</p>
                        <p className="text-[#5E6862]">
                          Tỷ lệ đúng: <strong className="text-[#173B30]">{row.accuracyRate}%</strong>
                        </p>
                        <p className="text-[#5E6862]">
                          Nắm chắc: <strong style={{ color: stateColor }}>{row.masteryScore}%</strong>
                        </p>
                        <p className="font-semibold" style={{ color: stateColor }}>
                          {row.learnerState}
                        </p>
                      </div>
                    );
                  }}
                />
                <Radar
                  name="Tỷ lệ chính xác (%)"
                  dataKey="accuracyRate"
                  stroke="#C8A85B"
                  fill="#E0C88B"
                  fillOpacity={0.35}
                  strokeWidth={2}
                />
                <Radar
                  name="Chỉ số nắm chắc thực chất (%)"
                  dataKey="masteryScore"
                  stroke="#705E38"
                  fill="#705E38"
                  fillOpacity={0.45}
                  strokeWidth={2.5}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </RadarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* 5-State Color Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[#F0ECE1] text-[11px] text-[#5E6862]">
          <span className="font-semibold text-[#705E38]">Màu cột nắm chắc theo trạng thái:</span>
          {LEARNER_STATE_ORDER.map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: LEARNER_STATE_COLORS[st] }}
              />
              <span>{LEARNER_STATE_SHORT_LABELS[st]}</span>
            </span>
          ))}
        </div>
      </div>

      {/* CHART 2: Progress Over Attempts (LineChart) */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#705E38] uppercase">
              BIỂU ĐỒ 2 · TIẾN BỘ THEO THỜI GIAN
            </p>
            <h3 className="text-lg font-bold text-[#173B30] mt-0.5 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#705E38]" />
              <span>Tiến bộ năng lực qua các lần làm bài</span>
            </h3>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Đường nét liền đậm là <strong>Chỉ số nắm chắc (masteryScore)</strong>, đường nét đứt là{' '}
              <strong>Tỷ lệ chính xác (accuracyRate)</strong>. Khoảng cách càng hẹp chứng tỏ hiểu bài
              càng vững.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#705E38] bg-[#F1E8D8] px-3 py-1 rounded-xl tabular-nums">
            {sessionTrendData.length} phiên làm bài
          </span>
        </div>

        {sessionTrendData.length === 0 ? (
          <div className="rounded-2xl bg-[#F8F7F2] border border-[#EFEAE0] p-6 text-center text-sm text-[#5E6862]">
            Chưa có lịch sử phiên làm bài (sessions) trên Firestore. Hoàn thành một bài luyện tập để
            theo dõi biểu đồ tiến bộ theo từng lần làm bài.
          </div>
        ) : (
          <div className="w-full h-[280px] sm:h-[310px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={sessionTrendData}
                margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" vertical={false} />
                <XAxis
                  dataKey="attemptLabel"
                  tick={{ fill: '#173B30', fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: '#EAE4D6' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: '#5E6862', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0].payload as SessionTrendRow;
                    const stateColor = getLearnerStateColor(row.learnerState);
                    return (
                      <div className="rounded-2xl bg-white border border-[#EAE4D6] shadow-lg p-3.5 text-xs space-y-1.5 max-w-[270px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#173B30] text-sm">
                            {row.attemptLabel} · {row.topicLabel}
                          </span>
                          <span className="text-[11px] text-[#6E7772]">{row.dateLabel}</span>
                        </div>
                        <p className="text-[#5E6862] font-medium">{row.topicName}</p>
                        <div className="space-y-1 pt-1 border-t border-[#F0ECE1]">
                          <div className="flex justify-between gap-4">
                            <span className="text-[#5E6862]">Tỷ lệ chính xác (nét đứt):</span>
                            <strong className="text-[#135A46] tabular-nums">
                              {row.accuracyRate}%
                            </strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[#5E6862]">Chỉ số nắm chắc (nét liền):</span>
                            <strong className="tabular-nums" style={{ color: stateColor }}>
                              {row.masteryScore}%
                            </strong>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-[#5E6862]">Khoảng cách (Đúng - Chắc):</span>
                            <strong className="text-[#705E38] tabular-nums">{row.gap}%</strong>
                          </div>
                          {row.avgTimeSec > 0 && (
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5E6862]">TB thời gian/câu:</span>
                              <strong className="text-[#173B30] tabular-nums">
                                {row.avgTimeSec} giây
                              </strong>
                            </div>
                          )}
                        </div>
                        <div className="pt-1.5 border-t border-[#F0ECE1] flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: stateColor }}
                          />
                          <span className="font-semibold" style={{ color: stateColor }}>
                            {row.learnerState}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                  formatter={(value) => (
                    <span className="text-[#3E3726] font-medium">{value}</span>
                  )}
                />
                <Line
                  type="monotone"
                  dataKey="accuracyRate"
                  name="Tỷ lệ chính xác (%)"
                  stroke="#135A46"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={{ r: 4, fill: '#135A46', stroke: '#ffffff', strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="masteryScore"
                  name="Chỉ số nắm chắc thực chất (%)"
                  stroke="#705E38"
                  strokeWidth={3}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    if (typeof cx !== 'number' || typeof cy !== 'number') return <g />;
                    const color = getLearnerStateColor(
                      (payload as SessionTrendRow)?.learnerState
                    );
                    return (
                      <circle
                        key={`dot-${cx}-${cy}`}
                        cx={cx}
                        cy={cy}
                        r={5}
                        fill={color}
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    );
                  }}
                  activeDot={{ r: 7, strokeWidth: 2, stroke: '#ffffff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
