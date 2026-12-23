import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { LESSON_TOPICS } from '../../data/curriculum';
import type {
  Account,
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
import { StudentCompetencyCharts } from '../charts/StudentCompetencyCharts';

interface TeacherCompetencyChartsViewProps {
  accounts: Account[];
  masteryProfiles: FirestoreMasteryProfileRecord[];
  sessions: FirestoreSessionRecord[];
  firebaseError?: string;
}

interface StudentChartRow {
  userId: string;
  studentName: string;
  shortName: string;
  username: string;
  className: string;
  hasData: boolean;
  accuracyRate: number;
  masteryScore: number;
  avgTimeSec: number;
  sessionCount: number;
  learnerState: ChartLearnerState;
}

const PAGE_SIZE = 20;

export function TeacherCompetencyChartsView({
  accounts,
  masteryProfiles,
  sessions,
  firebaseError = '',
}: TeacherCompetencyChartsViewProps) {
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyAssessed, setOnlyAssessed] = useState<boolean>(false);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [drilldownStudentId, setDrilldownStudentId] = useState<string | null>(null);

  const studentAccounts = useMemo(
    () => accounts.filter((a) => a.role === 'HocSinh'),
    [accounts]
  );

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    studentAccounts.forEach((s) => {
      if (s.className && s.className.trim()) set.add(s.className.trim());
    });
    return Array.from(set).sort();
  }, [studentAccounts]);

  // Compute real-time sanitized metrics per student respecting `selectedTopic`
  const allStudentRows = useMemo<StudentChartRow[]>(() => {
    const profilesByUser = new Map<string, FirestoreMasteryProfileRecord[]>();
    masteryProfiles.forEach((p) => {
      if (!p.userId) return;
      if (selectedTopic !== 'all' && p.topicId !== selectedTopic) return;
      const arr = profilesByUser.get(p.userId) || [];
      arr.push(p);
      profilesByUser.set(p.userId, arr);
    });

    const sessionsByUser = new Map<string, FirestoreSessionRecord[]>();
    sessions.forEach((s) => {
      if (!s.userId) return;
      if (selectedTopic !== 'all' && s.topicId !== selectedTopic) return;
      const arr = sessionsByUser.get(s.userId) || [];
      arr.push(s);
      sessionsByUser.set(s.userId, arr);
    });

    return studentAccounts.map((acc) => {
      const userProfs = (profilesByUser.get(acc.id) || []).sort((a, b) =>
        (b.updatedAtIso || '').localeCompare(a.updatedAtIso || '')
      );
      const userSess = (sessionsByUser.get(acc.id) || []).sort((a, b) =>
        (b.createdAtIso || '').localeCompare(a.createdAtIso || '')
      );

      const assessedProfs = userProfs.filter(
        (p) =>
          safeNumber(p.mastery) > 0 ||
          safeNumber(p.masteryScore) > 0 ||
          safeNumber(p.accuracyRate) > 0 ||
          Boolean(p.learnerState)
      );

      const hasData = assessedProfs.length > 0 || userSess.length > 0;
      const nameParts = acc.fullName.trim().split(/\s+/);
      const shortName =
        nameParts.length >= 2
          ? `${nameParts.slice(-2).join(' ')} (${acc.className || '7A'})`
          : acc.fullName;

      if (!hasData) {
        return {
          userId: acc.id,
          studentName: acc.fullName,
          shortName,
          username: acc.username,
          className: acc.className || '7A',
          hasData: false,
          accuracyRate: 0,
          masteryScore: 0,
          avgTimeSec: 0,
          sessionCount: 0,
          learnerState: 'Chưa làm bài',
        };
      }

      // Compute accuracyRate safely
      let accuracyRate = 0;
      if (userSess.length > 0) {
        const sumAcc = userSess.reduce((sum, s) => sum + clampPercent(s.accuracyRate ?? s.score), 0);
        accuracyRate = clampPercent(sumAcc / userSess.length);
      } else if (assessedProfs.length > 0) {
        const sumAcc = assessedProfs.reduce(
          (sum, p) =>
            sum + clampPercent(safeNumber(p.accuracyRate) > 0 ? p.accuracyRate : p.mastery),
          0
        );
        accuracyRate = clampPercent(sumAcc / assessedProfs.length);
      }

      // Compute masteryScore safely (clamped 0..100 and <= accuracyRate when accuracy > 0)
      let masteryScore = 0;
      if (assessedProfs.length > 0) {
        const sumMast = assessedProfs.reduce(
          (sum, p) => sum + clampPercent(p.masteryScore ?? p.mastery),
          0
        );
        masteryScore = clampPercent(sumMast / assessedProfs.length);
      } else if (userSess.length > 0) {
        const sumMast = userSess.reduce(
          (sum, s) => sum + clampPercent(s.masteryScore ?? s.accuracyRate),
          0
        );
        masteryScore = clampPercent(sumMast / userSess.length);
      }
      if (accuracyRate > 0) {
        masteryScore = Math.min(accuracyRate, masteryScore);
      }

      // Compute avgTimeSec safely
      let avgTimeSec = 0;
      if (userSess.length > 0) {
        const validTimes = userSess.map((s) => safeNumber(s.avgTimeSec, 0)).filter((t) => t > 0);
        if (validTimes.length > 0) {
          avgTimeSec = Number(
            (validTimes.reduce((a, b) => a + b, 0) / validTimes.length).toFixed(1)
          );
        }
      } else if (assessedProfs.length > 0) {
        const validTimes = assessedProfs
          .map((p) => safeNumber(p.avgTimeSec, 0))
          .filter((t) => t > 0);
        if (validTimes.length > 0) {
          avgTimeSec = Number(
            (validTimes.reduce((a, b) => a + b, 0) / validTimes.length).toFixed(1)
          );
        }
      }

      const newestStateRaw =
        userSess[0]?.learnerState ||
        userSess[0]?.verdictTitle ||
        assessedProfs[0]?.learnerState ||
        '';

      let learnerState = normalizeChartLearnerState(newestStateRaw);
      // Fallback classification if legacy Firestore record has score/mastery without learnerState string
      if (learnerState === 'Chưa làm bài' && hasData) {
        if (accuracyRate >= 80 && masteryScore >= 75) {
          learnerState = 'Vững kiến thức & Tự tin';
        } else if (accuracyRate >= 60) {
          learnerState = 'Nắm cơ bản nhưng chưa chắc chắn';
        } else {
          learnerState = 'Hổng kiến thức & Lúng túng';
        }
      }

      return {
        userId: acc.id,
        studentName: acc.fullName,
        shortName,
        username: acc.username,
        className: acc.className || '7A',
        hasData: true,
        accuracyRate,
        masteryScore,
        avgTimeSec,
        sessionCount: userSess.length,
        learnerState,
      };
    });
  }, [studentAccounts, masteryProfiles, sessions, selectedTopic]);

  // Apply Class, LearnerState, Search, and onlyAssessed filters
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStudentRows.filter((row) => {
      if (selectedClass !== 'all' && row.className !== selectedClass) return false;
      if (onlyAssessed && !row.hasData) return false;
      if (selectedState !== 'all' && row.learnerState !== selectedState) return false;
      if (
        q &&
        !row.studentName.toLowerCase().includes(q) &&
        !row.username.toLowerCase().includes(q) &&
        !row.userId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allStudentRows, selectedClass, onlyAssessed, selectedState, searchQuery]);

  const assessedFilteredRows = useMemo(
    () => filteredRows.filter((r) => r.hasData),
    [filteredRows]
  );

  // KPI aggregates
  const kpis = useMemo(() => {
    const total = filteredRows.length;
    const assessedCount = assessedFilteredRows.length;
    const avgMastery =
      assessedCount > 0
        ? clampPercent(
            assessedFilteredRows.reduce((s, r) => s + r.masteryScore, 0) / assessedCount
          )
        : 0;
    const avgAccuracy =
      assessedCount > 0
        ? clampPercent(
            assessedFilteredRows.reduce((s, r) => s + r.accuracyRate, 0) / assessedCount
          )
        : 0;
    const urgentCount = assessedFilteredRows.filter(
      (r) =>
        r.learnerState === 'Cảnh báo: Chọn bừa / Làm ẩu' ||
        r.learnerState === 'Hổng kiến thức & Lúng túng' ||
        r.learnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)'
    ).length;
    return { total, assessedCount, avgMastery, avgAccuracy, urgentCount };
  }, [filteredRows, assessedFilteredRows]);

  // Chart 1: Distribution of the 5 learnerStates (+ Chưa làm bài if present)
  const distributionData = useMemo(() => {
    const counts = new Map<ChartLearnerState, number>();
    LEARNER_STATE_ORDER.forEach((st) => counts.set(st, 0));
    if (!onlyAssessed) {
      counts.set('Chưa làm bài', 0);
    }

    filteredRows.forEach((row) => {
      counts.set(row.learnerState, (counts.get(row.learnerState) ?? 0) + 1);
    });

    const total = Math.max(1, filteredRows.length);
    const statesToShow: ChartLearnerState[] = onlyAssessed
      ? [...LEARNER_STATE_ORDER]
      : [...LEARNER_STATE_ORDER, 'Chưa làm bài'];

    return statesToShow.map((st) => {
      const count = counts.get(st) ?? 0;
      return {
        state: st,
        shortLabel: LEARNER_STATE_SHORT_LABELS[st],
        count,
        percent: Math.round((count / total) * 100),
        color: LEARNER_STATE_COLORS[st],
      };
    });
  }, [filteredRows, onlyAssessed]);

  const nonZeroPieData = useMemo(
    () => distributionData.filter((d) => d.count > 0),
    [distributionData]
  );

  // Chart 2: Scatter data (only assessed students so coordinates are real)
  const scatterData = useMemo(
    () =>
      assessedFilteredRows.map((r) => ({
        ...r,
        z: 100,
      })),
    [assessedFilteredRows]
  );

  // Chart 3: Sorted & paginated ranking list
  const sortedRankingRows = useMemo(() => {
    const list = [...filteredRows];
    list.sort((a, b) => {
      // Push unassessed to the bottom when sorting by score so assessed students compare cleanly
      if (a.hasData !== b.hasData) return a.hasData ? -1 : 1;
      return sortOrder === 'asc'
        ? a.masteryScore - b.masteryScore
        : b.masteryScore - a.masteryScore;
    });
    return list;
  }, [filteredRows, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(sortedRankingRows.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRankingRows = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sortedRankingRows.slice(start, start + PAGE_SIZE);
  }, [sortedRankingRows, safePage]);

  const drilldownStudent = useMemo(
    () => studentAccounts.find((s) => s.id === drilldownStudentId) || null,
    [studentAccounts, drilldownStudentId]
  );

  const resetPage = () => setCurrentPage(1);

  return (
    <div className="space-y-6">
      {/* Safe Firebase warning banner if offline or permission-denied */}
      {firebaseError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F8EAE4] border border-[#E6C3B3] px-4 py-3 text-xs sm:text-sm text-[#8C3F1E] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B96B3D] mt-0.5" />
          <span>{firebaseError}</span>
        </div>
      )}

      {/* Top Quick Filter Bar + Quick Student Drill-down Selector */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#705E38] uppercase">
            <Filter className="w-4 h-4" />
            <span>Bộ lọc thời gian thực · Cloud Firestore</span>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-[#173B30] bg-[#F8F7F2] border border-[#EAE4D6] px-3 py-1.5 rounded-xl">
            <input
              type="checkbox"
              checked={onlyAssessed}
              onChange={(e) => {
                setOnlyAssessed(e.target.checked);
                if (e.target.checked && selectedState === 'Chưa làm bài') {
                  setSelectedState('all');
                }
                resetPage();
              }}
              className="accent-[#705E38] w-4 h-4 rounded"
            />
            <span>Chỉ hiển thị học sinh đã làm bài</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Class Filter */}
          <select
            aria-label="Lọc theo lớp"
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              resetPage();
            }}
            className="min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] px-3.5 text-sm font-medium text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
          >
            <option value="all">Tất cả các lớp</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                Lớp {cls}
              </option>
            ))}
          </select>

          {/* Topic Filter */}
          <select
            aria-label="Lọc theo chủ đề"
            value={selectedTopic}
            onChange={(e) => {
              setSelectedTopic(e.target.value);
              resetPage();
            }}
            className="min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] px-3.5 text-sm font-medium text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
          >
            <option value="all">Tất cả chủ đề</option>
            {LESSON_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                Bài {t.number}: {t.shortTitle}
              </option>
            ))}
          </select>

          {/* Learner State Filter */}
          <select
            aria-label="Lọc theo trạng thái hành vi"
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              resetPage();
            }}
            className="min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] px-3.5 text-sm font-medium text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
          >
            <option value="all">Tất cả trạng thái</option>
            {LEARNER_STATE_ORDER.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
            {!onlyAssessed && <option value="Chưa làm bài">Chưa làm bài</option>}
          </select>

          {/* Search Student Name */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#7D8580] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                resetPage();
              }}
              placeholder="Tìm tên, mã học sinh..."
              className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] pl-9 pr-3 text-sm text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
            />
          </div>
        </div>

        {/* Quick Drill-down Student Selector */}
        <div className="pt-2 border-t border-[#F0ECE1] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-[#5E6862] inline-flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-[#705E38]" />
            <span>Xem biểu đồ chi tiết 1 học sinh:</span>
          </span>
          <select
            aria-label="Chọn nhanh học sinh để xem biểu đồ chi tiết"
            value={drilldownStudentId || ''}
            onChange={(e) => {
              if (e.target.value) setDrilldownStudentId(e.target.value);
            }}
            className="min-h-[40px] sm:min-w-[280px] rounded-xl bg-[#F1E8D8] border border-[#E0C88B] px-3.5 text-xs sm:text-sm font-semibold text-[#4A3E24] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
          >
            <option value="">-- Chọn nhanh học sinh để phân tích --</option>
            {filteredRows.map((row) => (
              <option key={row.userId} value={row.userId}>
                {row.studentName} ({row.className}) —{' '}
                {row.hasData ? `Nắm chắc ${row.masteryScore}%` : 'Chưa làm bài'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-[20px] bg-[#705E38] text-white p-4">
          <p className="text-[11px] font-semibold text-[#E0C88B] uppercase tracking-wider">
            Học sinh theo bộ lọc
          </p>
          <p className="text-3xl font-bold tabular-nums mt-1">{kpis.total}</p>
          <p className="text-xs text-[#F1E8D8]/85 mt-0.5 tabular-nums">
            {kpis.assessedCount} đã làm bài · {Math.max(0, kpis.total - kpis.assessedCount)} chưa làm
          </p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4">
          <p className="text-[11px] font-semibold text-[#705E38] uppercase tracking-wider">
            Nắm chắc TB (masteryScore)
          </p>
          <p className="text-3xl font-bold text-[#173B30] tabular-nums mt-1">
            {kpis.assessedCount > 0 ? `${kpis.avgMastery}%` : '—'}
          </p>
          <p className="text-xs text-[#5E6862] mt-0.5">Tính trên học sinh đã có bài</p>
        </div>

        <div className="rounded-[20px] bg-white border border-[#EAE4D6] p-4">
          <p className="text-[11px] font-semibold text-[#705E38] uppercase tracking-wider">
            Tỷ lệ đúng TB (accuracy)
          </p>
          <p className="text-3xl font-bold text-[#135A46] tabular-nums mt-1">
            {kpis.assessedCount > 0 ? `${kpis.avgAccuracy}%` : '—'}
          </p>
          <p className="text-xs text-[#5E6862] mt-0.5">Độ chính xác trung bình</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedState((prev) =>
              prev === 'Cảnh báo: Chọn bừa / Làm ẩu' ? 'all' : 'Cảnh báo: Chọn bừa / Làm ẩu'
            );
            resetPage();
          }}
          className="text-left rounded-[20px] bg-[#FDF4EE] border border-[#E6B8A2] hover:border-[#dc2626] p-4 transition-colors"
        >
          <p className="text-[11px] font-semibold text-[#9F2D19] uppercase tracking-wider">
            Nhóm cần hỗ trợ / cảnh báo
          </p>
          <p className="text-3xl font-bold text-[#dc2626] tabular-nums mt-1">{kpis.urgentCount}</p>
          <p className="text-xs text-[#8C3F1E] mt-0.5">Chọn bừa, hổng kiến thức, ngộ nhận</p>
        </button>
      </div>

      {/* OVERVIEW CHARTS 1 & 2 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* CHART 1: Distribution of 5 Learner States (Donut + Breakdown) */}
        <div className="lg:col-span-5 rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#705E38] uppercase">
              BIỂU ĐỒ TỔNG QUAN 1
            </p>
            <h2 className="text-lg font-bold text-[#173B30] mt-0.5">
              Phân bố 5 trạng thái năng lực
            </h2>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Bấm vào từng nhóm để lọc nhanh danh sách học sinh tương ứng.
            </p>
          </div>

          {nonZeroPieData.length === 0 ? (
            <div className="h-[210px] rounded-2xl bg-[#F8F7F2] flex items-center justify-center text-sm text-[#5E6862]">
              Không có học sinh nào khớp bộ lọc.
            </div>
          ) : (
            <div className="w-full h-[215px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroPieData}
                    dataKey="count"
                    nameKey="state"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={2}
                    onClick={(entry) => {
                      const raw = entry as { state?: string; payload?: { state?: string } };
                      const clickedState = raw?.payload?.state ?? raw?.state;
                      if (clickedState) {
                        setSelectedState((prev) => (prev === clickedState ? 'all' : clickedState));
                        resetPage();
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {nonZeroPieData.map((entry) => (
                      <Cell key={entry.state} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const item = payload[0].payload as (typeof distributionData)[number];
                      return (
                        <div className="rounded-xl bg-white border border-[#EAE4D6] shadow-lg p-3 text-xs space-y-1">
                          <p className="font-bold" style={{ color: item.color }}>
                            {item.state}
                          </p>
                          <p className="text-[#173B30] tabular-nums">
                            <strong>{item.count}</strong> học sinh ({item.percent}%)
                          </p>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Breakdown list with counts & % */}
          <div className="space-y-1.5">
            {distributionData.map((item) => {
              const isSelected = selectedState === item.state;
              return (
                <button
                  key={item.state}
                  type="button"
                  onClick={() => {
                    setSelectedState((prev) => (prev === item.state ? 'all' : item.state));
                    resetPage();
                  }}
                  className={`w-full rounded-xl px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors border ${
                    isSelected
                      ? 'bg-[#F1E8D8] border-[#705E38]'
                      : 'bg-[#F8F7F2] border-transparent hover:border-[#EAE4D6]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-semibold text-[#173B30] truncate">{item.state}</span>
                  </span>
                  <span className="font-bold text-[#173B30] tabular-nums shrink-0">
                    {item.count} HS ({item.percent}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CHART 2: Class Diagnostic Matrix (ScatterChart) */}
        <div className="lg:col-span-7 rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#705E38] uppercase">
              BIỂU ĐỒ TỔNG QUAN 2 · MA TRẬN CHẨN ĐOÁN TOÀN LỚP
            </p>
            <h2 className="text-lg font-bold text-[#173B30] mt-0.5">
              Tỷ lệ đúng (X) vs Chỉ số nắm chắc thực chất (Y)
            </h2>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Mỗi chấm là 1 học sinh đã làm bài. <strong>Bấm trực tiếp vào chấm</strong> để mở biểu
              đồ chi tiết của học sinh đó.
            </p>
          </div>

          {scatterData.length === 0 ? (
            <div className="flex-1 min-h-[280px] rounded-2xl bg-[#F8F7F2] border border-[#EFEAE0] p-6 flex flex-col items-center justify-center text-center space-y-2">
              <Users className="w-7 h-7 text-[#705E38]/70" />
              <p className="text-sm font-bold text-[#173B30]">
                Chưa có học sinh nào hoàn thành bài làm theo bộ lọc hiện tại
              </p>
              <p className="text-xs text-[#5E6862] max-w-sm">
                Khi học sinh nộp bài luyện tập hoặc ôn tập, chấm chẩn đoán sẽ xuất hiện tự động theo
                thời gian thực tại đây.
              </p>
            </div>
          ) : (
            <div className="w-full h-[310px] sm:h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 14, right: 18, left: -8, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" />
                  <XAxis
                    type="number"
                    dataKey="accuracyRate"
                    name="Tỷ lệ đúng"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#5E6862', fontSize: 11 }}
                    label={{
                      value: 'Tỷ lệ chính xác (accuracyRate %)',
                      position: 'insideBottom',
                      offset: -8,
                      fill: '#705E38',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="masteryScore"
                    name="Chỉ số nắm chắc"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#5E6862', fontSize: 11 }}
                    label={{
                      value: 'Nắm chắc (%)',
                      angle: -90,
                      position: 'insideLeft',
                      offset: 16,
                      fill: '#705E38',
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                  <ZAxis type="number" dataKey="z" range={[70, 120]} />
                  {/* Threshold guides: x=60 (pass), y=75 (confident mastery) */}
                  <ReferenceLine x={60} stroke="#d97706" strokeDasharray="4 4" strokeOpacity={0.7} />
                  <ReferenceLine y={75} stroke="#16a34a" strokeDasharray="4 4" strokeOpacity={0.7} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: '#705E38' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const st = payload[0].payload as StudentChartRow;
                      const color = getLearnerStateColor(st.learnerState);
                      return (
                        <div className="rounded-2xl bg-white border border-[#EAE4D6] shadow-xl p-3.5 text-xs space-y-1.5 max-w-[260px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#173B30] text-sm">
                              {st.studentName}
                            </span>
                            <span className="text-[11px] font-semibold text-[#705E38] bg-[#F1E8D8] px-2 py-0.5 rounded-lg">
                              Lớp {st.className}
                            </span>
                          </div>
                          <div className="space-y-1 pt-1 border-t border-[#F0ECE1] tabular-nums">
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5E6862]">Tỷ lệ đúng:</span>
                              <strong className="text-[#173B30]">{st.accuracyRate}%</strong>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5E6862]">Chỉ số nắm chắc:</span>
                              <strong style={{ color }}>{st.masteryScore}%</strong>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-[#5E6862]">Thời gian TB:</span>
                              <strong className="text-[#173B30]">
                                {st.avgTimeSec > 0 ? `${st.avgTimeSec} giây/câu` : 'Chưa rõ'}
                              </strong>
                            </div>
                          </div>
                          <div className="pt-1.5 border-t border-[#F0ECE1] flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            <span className="font-semibold" style={{ color }}>
                              {st.learnerState}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#135A46] font-semibold pt-0.5">
                            Bấm vào chấm để xem biểu đồ chi tiết →
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Scatter
                    name="Học sinh"
                    data={scatterData}
                    onClick={(point) => {
                      const clicked = point as unknown as StudentChartRow | undefined;
                      if (clicked?.userId) {
                        setDrilldownStudentId(clicked.userId);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {scatterData.map((entry) => (
                      <Cell
                        key={entry.userId}
                        fill={getLearnerStateColor(entry.learnerState)}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-[#5E6862] pt-1 border-t border-[#F0ECE1]">
            <span>Đường dọc nét đứt: ngưỡng 60% đúng · Đường ngang nét đứt: ngưỡng 75% nắm chắc</span>
            <span className="font-semibold text-[#705E38] tabular-nums">
              {scatterData.length} học sinh trên biểu đồ
            </span>
          </div>
        </div>
      </div>

      {/* OVERVIEW CHART 3: Horizontal Ranked BarChart of Mastery Score per Student */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-[#705E38] uppercase">
              BIỂU ĐỒ TỔNG QUAN 3 · XẾP HẠNG TỪNG HỌC SINH
            </p>
            <h2 className="text-lg font-bold text-[#173B30] mt-0.5">
              Xếp hạng chỉ số nắm chắc thực chất ({sortedRankingRows.length} học sinh)
            </h2>
            <p className="text-xs text-[#5E6862] mt-0.5">
              Bấm vào thanh điểm của bất kỳ học sinh nào để mở chi tiết chủ đề và tiến bộ theo thời
              gian.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
                resetPage();
              }}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#F1E8D8] hover:bg-[#E0C88B]/70 text-[#705E38] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
              <span>
                Sắp xếp: {sortOrder === 'asc' ? 'Thấp → Cao (Cần hỗ trợ trước)' : 'Cao → Thấp'}
              </span>
            </button>
          </div>
        </div>

        {paginatedRankingRows.length === 0 ? (
          <div className="rounded-2xl bg-[#F8F7F2] p-8 text-center text-sm text-[#5E6862]">
            Không tìm thấy học sinh phù hợp với điều kiện lọc.
          </div>
        ) : (
          <div className="max-h-[480px] overflow-y-auto pr-1">
            <div style={{ height: Math.max(240, paginatedRankingRows.length * 42) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={paginatedRankingRows}
                  layout="vertical"
                  margin={{ top: 6, right: 78, left: 6, bottom: 6 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFEAE0" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: '#5E6862', fontSize: 11 }}
                    axisLine={{ stroke: '#EAE4D6' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    width={158}
                    tick={{ fill: '#173B30', fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F8F7F2' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const row = payload[0].payload as StudentChartRow;
                      const color = getLearnerStateColor(row.learnerState);
                      return (
                        <div className="rounded-2xl bg-white border border-[#EAE4D6] shadow-lg p-3.5 text-xs space-y-1 max-w-[260px]">
                          <p className="font-bold text-[#173B30] text-sm">
                            {row.studentName} · Lớp {row.className}
                          </p>
                          {row.hasData ? (
                            <>
                              <p className="text-[#5E6862] tabular-nums">
                                Chỉ số nắm chắc:{' '}
                                <strong style={{ color }}>{row.masteryScore}%</strong> · Tỷ lệ đúng:{' '}
                                <strong className="text-[#173B30]">{row.accuracyRate}%</strong>
                              </p>
                              <p className="font-semibold" style={{ color }}>
                                {row.learnerState}
                              </p>
                            </>
                          ) : (
                            <p className="text-[#64748b] italic">Chưa làm bài</p>
                          )}
                          <p className="text-[10px] text-[#135A46] font-semibold pt-0.5">
                            Bấm để xem biểu đồ chi tiết học sinh →
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="masteryScore"
                    name="Chỉ số nắm chắc (%)"
                    radius={[0, 8, 8, 0]}
                    barSize={24}
                    onClick={(entry) => {
                      const row = entry as unknown as StudentChartRow | undefined;
                      if (row?.userId) {
                        setDrilldownStudentId(row.userId);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {paginatedRankingRows.map((entry) => (
                      <Cell
                        key={entry.userId}
                        fill={
                          entry.hasData
                            ? getLearnerStateColor(entry.learnerState)
                            : '#cbd5e1'
                        }
                      />
                    ))}
                    <LabelList
                      dataKey="masteryScore"
                      position="right"
                      content={(props) => {
                        const { x, y, width, height, index } = props;
                        if (
                          typeof x !== 'number' ||
                          typeof y !== 'number' ||
                          typeof width !== 'number' ||
                          typeof height !== 'number' ||
                          typeof index !== 'number'
                        ) {
                          return null;
                        }
                        const row = paginatedRankingRows[index];
                        if (!row) return null;
                        return (
                          <text
                            x={x + width + 8}
                            y={y + height / 2 + 4}
                            fill={row.hasData ? '#173B30' : '#64748b'}
                            fontSize={11}
                            fontWeight={600}
                          >
                            {row.hasData ? `${row.masteryScore}%` : 'Chưa làm bài'}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#F0ECE1] flex-wrap">
            <p className="text-xs text-[#5E6862] tabular-nums">
              Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, sortedRankingRows.length)} /{' '}
              {sortedRankingRows.length} học sinh (Trang {safePage}/{totalPages})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] px-3 rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] disabled:opacity-45 text-xs font-semibold text-[#173B30] inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px] px-3 rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] disabled:opacity-45 text-xs font-semibold text-[#173B30] inline-flex items-center gap-1"
              >
                <span>Sau</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DRILL-DOWN MODAL: Full StudentCompetencyCharts for Selected Student */}
      {drilldownStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-drilldown-title"
        >
          <div className="w-full max-w-4xl max-h-[92vh] rounded-[26px] bg-[#F8F7F2] border border-[#EAE4D6] shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
                  PHÂN TÍCH CHI TIẾT HỌC SINH · LỚP {drilldownStudent.className || '7A'}
                </p>
                <h3
                  id="student-drilldown-title"
                  className="text-xl font-bold text-[#173B30] truncate mt-0.5"
                >
                  {drilldownStudent.fullName}
                </h3>
                <p className="text-xs text-[#5E6862]">
                  {drilldownStudent.id} · {drilldownStudent.username} · {drilldownStudent.email}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Chuyển nhanh sang học sinh khác"
                  value={drilldownStudent.id}
                  onChange={(e) => setDrilldownStudentId(e.target.value)}
                  className="hidden sm:block min-h-[38px] max-w-[200px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] px-3 text-xs font-semibold text-[#173B30]"
                >
                  {filteredRows.map((row) => (
                    <option key={row.userId} value={row.userId}>
                      {row.studentName} ({row.className})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setDrilldownStudentId(null)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] hover:bg-[#EAE4D6]/60 flex items-center justify-center text-[#5E6862]"
                  aria-label="Đóng cửa sổ chi tiết"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto">
              <StudentCompetencyCharts
                userId={drilldownStudent.id}
                studentName={drilldownStudent.fullName}
                className={drilldownStudent.className}
                masteryProfiles={masteryProfiles}
                sessions={sessions}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
