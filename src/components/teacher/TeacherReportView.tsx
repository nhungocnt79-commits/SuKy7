import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Check,
  Clock,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Search,
  Send,
  X,
} from 'lucide-react';
import { LESSON_TOPICS } from '../../data/curriculum';
import type {
  Account,
  FirestoreSessionRecord,
  StudentPerformanceProfile,
} from '../../types';
import { formatDurationVi } from '../../utils/quizAnalytics';
import type { FirebaseSeedUiState } from './TeacherUsersView';

interface TeacherReportViewProps {
  isAdmin?: boolean;
  accounts: Account[];
  profiles: Record<string, StudentPerformanceProfile>;
  liveSessions?: FirestoreSessionRecord[];
  firebaseError?: string;
  onSendSupportSuggestion: (studentId: string, text: string) => void;
  onSeedFirebase?: () => void;
  seedState?: FirebaseSeedUiState;
  onOpenAnalyticsExport?: () => void;
}

type MasteryBandFilter = 'all' | 'strong' | 'progress' | 'support';

export function TeacherReportView({
  isAdmin = false,
  accounts,
  profiles,
  liveSessions = [],
  firebaseError = '',
  onSendSupportSuggestion,
  onSeedFirebase,
  seedState,
  onOpenAnalyticsExport,
}: TeacherReportViewProps) {
  const [selectedClass, setSelectedClass] = useState<'7A' | '7B' | '7C' | 'all'>('7A');
  const [selectedSemester, setSelectedSemester] = useState<'HK1' | 'HK2'>('HK1');
  const [bandFilter, setBandFilter] = useState<MasteryBandFilter>('all');
  const [studentSearch, setStudentSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(10);

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [supportNote, setSupportNote] = useState('');
  const [noteSent, setNoteSent] = useState(false);
  const [exported, setExported] = useState(false);

  const classStudents = useMemo(() => {
    return accounts
      .filter((a) => a.role === 'HocSinh')
      .filter((a) => (selectedClass === 'all' ? true : a.className === selectedClass))
      .map((student) => {
        const profile = profiles[student.id] || {
          studentId: student.id,
          className: student.className || '7A',
          overallMastery: 65,
          completedLessons: 1,
          totalLessons: 5,
          weeklyMinutes: 28,
          streakDays: 2,
          levelScores: { nhanBiet: 74, thongHieu: 64, vanDung: 54 },
          suggestedReviewTopic: 'Xã hội phong kiến Tây Âu',
          topicMastery: { CD01: 68, CD02: 60 },
          recentActivity: [],
        };
        return { account: student, profile };
      });
  }, [accounts, profiles, selectedClass]);

  const filteredClassStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return classStudents.filter(({ account, profile }) => {
      const isBehaviorRisk =
        profile.latestLearnerState === 'Cảnh báo: Chọn bừa / Làm ẩu' ||
        profile.latestLearnerState === 'Hổng kiến thức & Lúng túng' ||
        profile.latestLearnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)';
      const matchesBand =
        bandFilter === 'all' ||
        (bandFilter === 'strong' && profile.overallMastery >= 80 && !isBehaviorRisk) ||
        (bandFilter === 'progress' &&
          profile.overallMastery >= 50 &&
          profile.overallMastery < 80 &&
          !isBehaviorRisk) ||
        (bandFilter === 'support' && (profile.overallMastery < 50 || isBehaviorRisk));
      const matchesQuery =
        !q ||
        account.fullName.toLowerCase().includes(q) ||
        account.username.toLowerCase().includes(q) ||
        account.id.toLowerCase().includes(q);
      return matchesBand && matchesQuery;
    });
  }, [classStudents, bandFilter, studentSearch]);

  const displayedStudents = filteredClassStudents.slice(0, visibleCount);
  const remainingStudents = Math.max(0, filteredClassStudents.length - displayedStudents.length);

  const avgMastery = useMemo(() => {
    if (classStudents.length === 0) return 0;
    const sum = classStudents.reduce((acc, s) => acc + s.profile.overallMastery, 0);
    return Math.round(sum / classStudents.length);
  }, [classStudents]);

  const needSupportStudents = useMemo(
    () =>
      classStudents.filter(
        (s) =>
          s.profile.overallMastery < 50 ||
          s.profile.latestLearnerState === 'Cảnh báo: Chọn bừa / Làm ẩu' ||
          s.profile.latestLearnerState === 'Hổng kiến thức & Lúng túng' ||
          s.profile.latestLearnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)'
      ),
    [classStudents]
  );

  // Real-time behavior risk alerts from live sessions & student profiles (Requirement 5)
  const behaviorAlertStudents = useMemo(() => {
    const classStudentIds = new Set(classStudents.map((s) => s.account.id));
    const alerts: Array<{
      userId: string;
      studentName: string;
      className: string;
      learnerState: string;
      accuracyRate: number;
      masteryScore: number;
      avgTimeSec: number;
      rapidGuessCount: number;
      topicId?: string;
    }> = [];
    const seen = new Set<string>();

    const isAlertState = (state?: string) =>
      state === 'Cảnh báo: Chọn bừa / Làm ẩu' ||
      state === 'Hổng kiến thức & Lúng túng' ||
      state === 'Ngộ nhận kiến thức (Hiểu nhầm)';

    liveSessions.forEach((sess) => {
      if (selectedClass !== 'all' && sess.className !== selectedClass) return;
      if (seen.has(sess.userId)) return;
      if (isAlertState(sess.learnerState)) {
        seen.add(sess.userId);
        alerts.push({
          userId: sess.userId,
          studentName: sess.studentName,
          className: sess.className || '7A',
          learnerState: sess.learnerState,
          accuracyRate: sess.accuracyRate,
          masteryScore: sess.masteryScore,
          avgTimeSec: sess.avgTimeSec,
          rapidGuessCount: sess.rapidGuessCount,
          topicId: sess.topicId,
        });
      }
    });

    classStudents.forEach(({ account, profile }) => {
      if (!classStudentIds.has(account.id) || seen.has(account.id)) return;
      if (isAlertState(profile.latestLearnerState)) {
        seen.add(account.id);
        alerts.push({
          userId: account.id,
          studentName: account.fullName,
          className: account.className || '7A',
          learnerState: profile.latestLearnerState || '',
          accuracyRate: profile.latestAccuracyRate ?? profile.overallMastery,
          masteryScore: profile.overallMastery,
          avgTimeSec: profile.latestAvgTimeSec ?? 0,
          rapidGuessCount: profile.latestRapidGuessCount ?? 0,
        });
      }
    });

    return alerts;
  }, [liveSessions, classStudents, selectedClass]);

  const levelAverages = useMemo(() => {
    if (classStudents.length === 0) {
      return { nhanBiet: 78, thongHieu: 65, vanDung: 52 };
    }
    const nb = Math.round(
      classStudents.reduce((a, s) => a + s.profile.levelScores.nhanBiet, 0) / classStudents.length
    );
    const th = Math.round(
      classStudents.reduce((a, s) => a + s.profile.levelScores.thongHieu, 0) / classStudents.length
    );
    const vd = Math.round(
      classStudents.reduce((a, s) => a + s.profile.levelScores.vanDung, 0) / classStudents.length
    );
    return { nhanBiet: nb, thongHieu: th, vanDung: vd };
  }, [classStudents]);

  const priorityStudent = needSupportStudents[0] || classStudents[0];
  const inspected = classStudents.find((s) => s.account.id === selectedStudentId);

  const getStatusInfo = (mastery: number, learnerState?: string) => {
    if (learnerState === 'Cảnh báo: Chọn bừa / Làm ẩu') {
      return { label: 'Cảnh báo: Chọn bừa / Làm ẩu', color: 'text-[#9F2D19] font-bold' };
    }
    if (learnerState === 'Hổng kiến thức & Lúng túng') {
      return { label: 'Hổng kiến thức & Lúng túng', color: 'text-[#9F2D19] font-semibold' };
    }
    if (learnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)') {
      return { label: 'Ngộ nhận kiến thức', color: 'text-[#B96B3D] font-semibold' };
    }
    if (learnerState === 'Nắm cơ bản nhưng chưa chắc chắn') {
      return { label: 'Nắm cơ bản · Chưa chắc', color: 'text-[#705E38] font-medium' };
    }
    if (mastery >= 80) return { label: 'Vững vàng', color: 'text-[#135A46] font-medium' };
    if (mastery >= 50) return { label: 'Đang tiến bộ', color: 'text-[#5E6862]' };
    return { label: 'Cần hỗ trợ', color: 'text-[#B96B3D] font-semibold' };
  };

  const handleExportCsv = () => {
    const header =
      'MaND,TenDangNhap,HoTen,Email,Lop,TrangThaiTaiKhoan,ThanhThao(%),TrangThaiHanhVi,GoiYOnTap\n';
    const rows = classStudents
      .map(
        ({ account, profile }) =>
          `${account.id},${account.username},"${account.fullName}",${account.email},${
            account.className || '7A'
          },${account.status},${profile.overallMastery},"${
            getStatusInfo(profile.overallMastery, profile.latestLearnerState).label
          }","${profile.suggestedReviewTopic}"`
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bao-cao-lop-${selectedClass}-${selectedSemester}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExported(true);
    setTimeout(() => setExported(false), 2600);
  };

  const handleOpenStudentDetail = (studentId: string) => {
    const target = classStudents.find((s) => s.account.id === studentId);
    setSelectedStudentId(studentId);
    setNoteSent(false);
    if (target?.profile.latestLearnerState === 'Cảnh báo: Chọn bừa / Làm ẩu') {
      setSupportNote(
        `Cô nhận thấy con chọn đáp án hơi nhanh (TB ${target.profile.latestAvgTimeSec || 4}s/câu) nên dễ bỏ sót dữ kiện. Con hãy đọc lại phần lý thuyết cốt lõi rồi làm chậm có gợi ý nhé!`
      );
    } else if (target?.profile.latestLearnerState === 'Hổng kiến thức & Lúng túng') {
      setSupportNote(
        `Con nên xem lại Sơ đồ tư duy phần "${target.profile.suggestedReviewTopic}" để hệ thống hóa từ khóa trước khi làm lại 3 câu củng cố nhé!`
      );
    } else {
      setSupportNote(
        target
          ? `Gợi ý con ôn nhanh phần "${target.profile.suggestedReviewTopic}" (khoảng 5 phút) rồi thử lại 3 câu củng cố nhé!`
          : ''
      );
    }
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !supportNote.trim()) return;
    onSendSupportSuggestion(selectedStudentId, supportNote.trim());
    setNoteSent(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter Row matching Screens 12 & 14 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <select
              aria-label="Chọn lớp học"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value as '7A' | '7B' | '7C' | 'all');
                setVisibleCount(10);
              }}
              className="appearance-none min-h-[44px] rounded-xl bg-[#705E38] lg:bg-white text-white lg:text-[#173B30] border border-transparent lg:border-[#EAE4D6] font-semibold text-sm pl-4 pr-9 focus:outline-none focus:ring-2 focus:ring-[#705E38]/40 cursor-pointer"
            >
              <option value="7A" className="text-[#173B30] bg-white">
                Lớp 7A
              </option>
              <option value="7B" className="text-[#173B30] bg-white">
                Lớp 7B
              </option>
              <option value="7C" className="text-[#173B30] bg-white">
                Lớp 7C
              </option>
              <option value="all" className="text-[#173B30] bg-white">
                Toàn khối 7
              </option>
            </select>
            <ArrowDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white lg:text-[#173B30]" />
          </div>

          <div className="relative">
            <select
              aria-label="Chọn học kì"
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value as 'HK1' | 'HK2')}
              className="appearance-none min-h-[44px] rounded-xl bg-[#E7EFE9] lg:bg-white text-[#705E38] lg:text-[#173B30] border border-transparent lg:border-[#EAE4D6] font-semibold text-sm pl-4 pr-9 focus:outline-none focus:ring-2 focus:ring-[#705E38]/40 cursor-pointer"
            >
              <option value="HK1" className="text-[#173B30] bg-white">
                Học kì I
              </option>
              <option value="HK2" className="text-[#173B30] bg-white">
                Học kì II (Sắp mở)
              </option>
            </select>
            <ArrowDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#705E38] lg:text-[#173B30]" />
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {onOpenAnalyticsExport && (
            <button
              type="button"
              onClick={onOpenAnalyticsExport}
              className="min-h-[44px] px-4 rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#135A46] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Xuất dữ liệu phân tích (CSV)</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="hidden lg:inline-flex min-h-[44px] px-5 rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white text-sm font-semibold items-center gap-2 transition-colors whitespace-nowrap"
          >
            {exported ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            <span>{exported ? 'Đã xuất CSV' : 'Xuất báo cáo'}</span>
          </button>
        </div>
      </div>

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

      {/* Admin One-Click Seed Data Panel on Report View */}
      {isAdmin && onSeedFirebase && (
        <div className="rounded-[22px] bg-[#F1E8D8] border border-[#E0C88B]/80 p-4 sm:p-5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
                ĐỒNG BỘ CƠ SỞ DỮ LIỆU GỐC (QTV)
              </p>
              <p className="text-sm text-[#3E3726] mt-0.5">
                Khởi tạo 1 lần toàn bộ tài khoản, câu hỏi và đề kiểm tra lên Cloud Firestore.
              </p>
            </div>
            <button
              type="button"
              disabled={seedState?.status === 'running'}
              onClick={onSeedFirebase}
              className="shrink-0 min-h-[44px] px-4 rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] disabled:opacity-65 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {seedState?.status === 'running' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4 text-[#E0C88B]" />
              )}
              <span>
                {seedState?.status === 'running'
                  ? 'Đang đồng bộ...'
                  : 'Đồng bộ dữ liệu gốc lên Firebase'}
              </span>
            </button>
          </div>
          {seedState && seedState.status !== 'idle' && (
            <div
              className={`rounded-xl px-3.5 py-2 text-xs font-medium flex items-center gap-2 ${
                seedState.status === 'error'
                  ? 'bg-[#F8EAE4] text-[#8C3F1E] border border-[#E6C3B3]'
                  : seedState.status === 'success'
                  ? 'bg-[#E7EFE9] text-[#135A46] border border-[#C3DACB]'
                  : 'bg-white/90 text-[#705E38] border border-[#E0C88B]'
              }`}
            >
              {seedState.status === 'running' && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              {seedState.status === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
              {seedState.status === 'error' && <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              <span>{seedState.message}</span>
            </div>
          )}
        </div>
      )}

      {/* Real-time Behavior Risk Alerts for "Chọn bừa / Làm ẩu" & "Hổng kiến thức" (Requirement 5) */}
      {behaviorAlertStudents.length > 0 && (
        <div className="rounded-[24px] bg-[#FDF4EE] border border-[#E6B8A2] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#B93822] text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold tracking-wider text-[#9F2D19] uppercase">
                  CẢNH BÁO HÀNH VI THỜI GIAN THỰC ({behaviorAlertStudents.length} HỌC SINH)
                </p>
                <p className="text-xs text-[#6B3B24]">
                  Phát hiện học sinh có dấu hiệu Chọn bừa / Làm ẩu, Ngộ nhận hoặc Hổng kiến thức
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {behaviorAlertStudents.slice(0, 6).map((alert) => {
              const isRapid = alert.learnerState === 'Cảnh báo: Chọn bừa / Làm ẩu';
              const topic = alert.topicId
                ? LESSON_TOPICS.find((t) => t.id === alert.topicId)
                : undefined;
              return (
                <button
                  key={alert.userId}
                  type="button"
                  onClick={() => handleOpenStudentDetail(alert.userId)}
                  className="text-left rounded-2xl bg-white border border-[#E6C3B3] hover:border-[#B93822] p-3.5 transition-colors space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#173B30] truncate">
                      {alert.studentName}{' '}
                      <span className="text-xs font-medium text-[#6E7772]">
                        (Lớp {alert.className})
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                        isRapid
                          ? 'bg-[#B93822] text-white'
                          : 'bg-[#F8EAE4] text-[#9F2D19]'
                      }`}
                    >
                      {isRapid ? 'Chọn bừa / Làm ẩu' : alert.learnerState}
                    </span>
                  </div>
                  <p className="text-xs text-[#5E6862] tabular-nums flex items-center gap-3 flex-wrap">
                    <span>
                      Đúng: <strong className="text-[#173B30]">{alert.accuracyRate}%</strong>
                    </span>
                    <span>
                      Nắm chắc: <strong className="text-[#9F2D19]">{alert.masteryScore}%</strong>
                    </span>
                    {alert.avgTimeSec > 0 && <span>TB {alert.avgTimeSec}s/câu</span>}
                    {alert.rapidGuessCount > 0 && (
                      <span className="text-[#9F2D19] font-semibold">
                        {alert.rapidGuessCount} câu ≤ 5s
                      </span>
                    )}
                    {topic && <span>· Bài {topic.number}</span>}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 KPI Stat Cards matching Screens 12 & 14 */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-[22px] bg-[#705E38] p-4 sm:p-5 text-white flex flex-col justify-between min-h-[118px]">
          <p className="text-xs font-medium text-[#F1E8D8]/85 hidden sm:block">Học sinh</p>
          <p className="text-3xl sm:text-4xl font-bold tabular-nums">{classStudents.length}</p>
          <p className="text-xs text-[#F1E8D8]/90 mt-1">
            {selectedClass === 'all' ? 'Toàn khối 7' : `Lớp ${selectedClass}`}
          </p>
        </div>

        <div className="rounded-[22px] bg-white border border-[#EAE4D6] p-4 sm:p-5 flex flex-col justify-between min-h-[118px]">
          <p className="text-xs font-medium text-[#173B30] hidden sm:block">
            Thành thạo trung bình
          </p>
          <p className="text-3xl sm:text-4xl font-bold text-[#173B30] tabular-nums">
            {avgMastery}%
          </p>
          <p className="text-xs text-[#5E6862] mt-1">
            <span className="sm:hidden">Thành thạo TB</span>
            <span className="hidden sm:inline">Tổng quan học kì I</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setBandFilter((prev) => (prev === 'support' ? 'all' : 'support'))}
          className={`text-left rounded-[22px] bg-[#F1E8D8] p-4 sm:p-5 flex flex-col justify-between min-h-[118px] transition-all border ${
            bandFilter === 'support' ? 'border-[#B96B3D]' : 'border-transparent'
          }`}
        >
          <p className="text-xs font-semibold text-[#705E38] hidden sm:block">
            Học sinh cần hỗ trợ
          </p>
          <p className="text-3xl sm:text-4xl font-bold text-[#9C572E] tabular-nums">
            {needSupportStudents.length}
          </p>
          <p className="text-xs text-[#8D5A36] mt-1">
            <span className="sm:hidden">Cần hỗ trợ</span>
            <span className="hidden sm:inline">Mức thành thạo dưới 50%</span>
          </p>
        </button>
      </div>

      {/* Middle 2-Column Split on Desktop (Screen 14) / Stacked on Mobile (Screen 12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Mastery by Cognitive Level (Desktop Screen 14) + Per-student Bars on Mobile */}
        <div className="lg:col-span-7 rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-[#173B30]">
              <span className="lg:hidden">Mức thành thạo từng học sinh</span>
              <span className="hidden lg:inline">Thành thạo theo mức độ</span>
            </h2>
            <span className="lg:hidden text-xs text-[#6E7772] tabular-nums">
              {displayedStudents.length}/{filteredClassStudents.length} HS
            </span>
          </div>

          {/* Mobile view: Student progress bars matching Screen 12 */}
          <div className="space-y-4 lg:hidden">
            {displayedStudents.map(({ account, profile }) => {
              const isLow = profile.overallMastery < 50;
              return (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => handleOpenStudentDetail(account.id)}
                  className="w-full text-left space-y-1.5 group"
                >
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-medium text-[#173B30] group-hover:text-[#705E38]">
                      {account.fullName}
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        isLow ? 'text-[#B96B3D]' : 'text-[#705E38]'
                      }`}
                    >
                      {profile.overallMastery}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isLow ? 'bg-[#B96B3D]' : 'bg-[#705E38]'
                      }`}
                      style={{ width: `${profile.overallMastery}%` }}
                    />
                  </div>
                </button>
              );
            })}
            <p className="text-xs font-medium text-[#9C572E] pt-1">
              Dưới 50%: cần hỗ trợ thêm
            </p>
          </div>

          {/* Desktop view: Cognitive Levels matching Screen 14 */}
          <div className="hidden lg:block space-y-5 pt-1">
            {[
              { label: 'Nhận biết', value: levelAverages.nhanBiet },
              { label: 'Thông hiểu', value: levelAverages.thongHieu },
              { label: 'Vận dụng', value: levelAverages.vanDung },
            ].map((row) => (
              <div key={row.label} className="space-y-2">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-[#173B30]">{row.label}</span>
                  <span className="font-bold text-[#705E38] tabular-nums">{row.value}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#E5E6E1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#705E38] transition-all duration-500"
                    style={{ width: `${row.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Student Card in #F1E8D8 matching Screens 12 & 14 */}
        {priorityStudent && (
          <div className="lg:col-span-5 rounded-[24px] bg-[#F1E8D8] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#173B30]">
                {needSupportStudents.length > 0
                  ? `${needSupportStudents.length} học sinh cần bạn hỗ trợ`
                  : 'Ưu tiên theo dõi hôm nay'}
              </h2>
              <p className="text-lg font-bold text-[#173B30]">
                {priorityStudent.account.fullName}
              </p>
              <p className="text-sm text-[#3E3726] leading-relaxed">
                Thành thạo{' '}
                <strong className="tabular-nums">{priorityStudent.profile.overallMastery}%</strong>
                <br />
                Cần ôn: {priorityStudent.profile.suggestedReviewTopic}.
              </p>

              {needSupportStudents.length > 1 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {needSupportStudents.slice(0, 4).map(({ account, profile }) => (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => handleOpenStudentDetail(account.id)}
                      className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-xs font-medium text-[#705E38]"
                    >
                      {account.fullName.split(' ').slice(-2).join(' ')} ({profile.overallMastery}%)
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleOpenStudentDetail(priorityStudent.account.id)}
              className="w-full min-h-[50px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>Xem chi tiết học sinh</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Student Progress Table with Search & Mastery Filter (Desktop & Tablet) */}
      <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#173B30]">
            Tiến bộ học sinh ({filteredClassStudents.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'all', label: 'Tất cả' },
                { key: 'strong', label: 'Vững vàng' },
                { key: 'progress', label: 'Đang tiến bộ' },
                { key: 'support', label: 'Cần hỗ trợ' },
              ] as { key: MasteryBandFilter; label: string }[]
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setBandFilter(f.key);
                  setVisibleCount(10);
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  bandFilter === f.key
                    ? 'bg-[#705E38] text-white'
                    : 'bg-[#F8F7F2] text-[#5E6862] hover:text-[#173B30]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#7D8580] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={studentSearch}
            onChange={(e) => {
              setStudentSearch(e.target.value);
              setVisibleCount(10);
            }}
            placeholder="Tìm học sinh theo tên, mã ND hoặc tài khoản..."
            className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#EAE4D6] pl-10 pr-4 text-sm text-[#173B30]"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#E7EFE9] text-[#173B30] text-xs font-bold">
                <th className="py-3 px-4 rounded-l-xl">Học sinh</th>
                <th className="py-3 px-4 hidden sm:table-cell">Lớp</th>
                <th className="py-3 px-4">Thành thạo</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 rounded-r-xl text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE1] text-sm">
              {displayedStudents.map(({ account, profile }) => {
                const status = getStatusInfo(profile.overallMastery, profile.latestLearnerState);
                return (
                  <tr key={account.id} className="hover:bg-[#F8F7F2] transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#173B30]">{account.fullName}</p>
                      <p className="text-xs text-[#6E7772]">
                        {account.id} · {account.username}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-[#5E6862] hidden sm:table-cell">
                      {account.className || '7A'}
                    </td>
                    <td
                      className={`py-3.5 px-4 font-bold tabular-nums ${
                        profile.overallMastery < 50 ? 'text-[#B96B3D]' : 'text-[#705E38]'
                      }`}
                    >
                      {profile.overallMastery}%
                    </td>
                    <td className={`py-3.5 px-4 ${status.color}`}>{status.label}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenStudentDetail(account.id)}
                        className="text-xs font-semibold text-[#135A46] hover:text-[#705E38] inline-flex items-center gap-1"
                      >
                        <span>Xem</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {remainingStudents > 0 && (
          <div className="flex items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 15)}
              className="text-sm font-semibold text-[#705E38] hover:text-[#5B4B2C] inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <span>Xem thêm {Math.min(15, remainingStudents)} học sinh</span>
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setVisibleCount(filteredClassStudents.length)}
              className="text-xs font-medium text-[#5E6862] hover:text-[#173B30]"
            >
              Xem tất cả ({filteredClassStudents.length})
            </button>
          </div>
        )}
      </div>

      {/* Real-time Student Submissions Feed from Firestore `sessions` */}
      {liveSessions.length > 0 && (
        <div className="rounded-[24px] bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-3.5">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <h2 className="text-lg sm:text-xl font-bold text-[#173B30]">
              Bài nộp mới nhất ({liveSessions.length})
            </h2>
            <span className="text-xs font-semibold text-[#135A46]">
              Cập nhật tự động khi học sinh nộp bài
            </span>
          </div>

          <div className="divide-y divide-[#F0ECE1]">
            {liveSessions.slice(0, 8).map((sess) => {
              const topic = LESSON_TOPICS.find((t) => t.id === sess.topicId);
              const isRapidAlert = sess.learnerState === 'Cảnh báo: Chọn bừa / Làm ẩu';
              const isGapOrMisconception =
                sess.learnerState === 'Hổng kiến thức & Lúng túng' ||
                sess.learnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)';
              const stateBadgeClass = isRapidAlert
                ? 'bg-[#B93822] text-white'
                : isGapOrMisconception
                ? 'bg-[#F8EAE4] text-[#9F2D19]'
                : sess.learnerState === 'Nắm cơ bản nhưng chưa chắc chắn'
                ? 'bg-[#F1E8D8] text-[#705E38]'
                : 'bg-[#E7EFE9] text-[#135A46]';
              return (
                <div
                  key={sess.sessionId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-bold text-[#173B30]">{sess.studentName}</p>
                      <span className="text-xs text-[#6E7772]">
                        Lớp {sess.className || '7A'} · {topic ? `Bài ${topic.number}` : sess.topicId}
                      </span>
                      {sess.learnerState && (
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${stateBadgeClass}`}
                        >
                          {sess.learnerState}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5E6862] mt-0.5 flex items-center gap-3 flex-wrap tabular-nums">
                      <span>
                        Đúng {sess.correctCount}/{sess.totalQuestions} (
                        <strong>{sess.accuracyRate}%</strong>)
                      </span>
                      <span>
                        Nắm chắc:{' '}
                        <strong
                          className={
                            sess.masteryScore < 50 ? 'text-[#9F2D19]' : 'text-[#135A46]'
                          }
                        >
                          {sess.masteryScore}%
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#705E38]" />
                        {formatDurationVi(sess.totalTimeSec || 1)} (TB {sess.avgTimeSec}s/câu)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-[#705E38]" />
                        Đổi {sess.totalAnswerChanges ?? 0} lần
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenStudentDetail(sess.userId)}
                    className="self-start sm:self-center text-xs font-semibold text-[#135A46] hover:text-[#705E38] inline-flex items-center gap-1 shrink-0"
                  >
                    <span>Xem học sinh</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Export Button matching Screen 12 */}
      <div className="lg:hidden space-y-2.5">
        <button
          type="button"
          onClick={handleExportCsv}
          className="w-full min-h-[52px] rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#705E38] font-bold text-base inline-flex items-center justify-center gap-2 transition-colors"
        >
          {exported ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>{exported ? 'Đã tải file báo cáo CSV' : 'Xuất báo cáo'}</span>
        </button>
      </div>

      <p className="text-xs text-[#6E7772] inline-flex items-center gap-1.5">
        <Check className="w-3.5 h-3.5 text-[#135A46]" />
        <span>Tiến trình tự động lưu · Điểm thành thạo được giữ nguyên qua các lần học lại.</span>
      </p>

      {/* Student Detail & Adaptive Support Modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-[26px] bg-[#F8F7F2] border border-[#EAE4D6] shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
            <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#705E38] uppercase">
                  Học sinh · Lớp {inspected.account.className || '7A'}
                </p>
                <h3 className="text-xl font-bold text-[#173B30]">{inspected.account.fullName}</h3>
                <p className="text-xs text-[#5E6862]">
                  {inspected.account.username} · {inspected.account.id} · {inspected.account.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {inspected.profile.latestLearnerState && (
                <div
                  className={`rounded-2xl p-3.5 border text-xs space-y-1 ${
                    inspected.profile.latestLearnerState === 'Cảnh báo: Chọn bừa / Làm ẩu' ||
                    inspected.profile.latestLearnerState === 'Hổng kiến thức & Lúng túng' ||
                    inspected.profile.latestLearnerState === 'Ngộ nhận kiến thức (Hiểu nhầm)'
                      ? 'bg-[#FDF4EE] border-[#E6B8A2] text-[#8C2B19]'
                      : 'bg-[#E7EFE9] border-[#C3DACB] text-[#173B30]'
                  }`}
                >
                  <p className="font-bold uppercase tracking-wider">
                    Chẩn đoán hành vi mới nhất: {inspected.profile.latestLearnerState}
                  </p>
                  <p className="tabular-nums">
                    Tỷ lệ đúng: <strong>{inspected.profile.latestAccuracyRate ?? inspected.profile.overallMastery}%</strong> ·
                    Nắm chắc: <strong>{inspected.profile.overallMastery}%</strong>
                    {inspected.profile.latestAvgTimeSec
                      ? ` · TB ${inspected.profile.latestAvgTimeSec}s/câu`
                      : ''}
                    {inspected.profile.latestRapidGuessCount
                      ? ` · ${inspected.profile.latestRapidGuessCount} câu ≤ 5s`
                      : ''}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#705E38] text-white p-3.5">
                  <p className="text-[11px] text-[#E0C88B]">Thành thạo</p>
                  <p className="text-2xl font-bold tabular-nums mt-0.5">
                    {inspected.profile.overallMastery}%
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-3.5">
                  <p className="text-[11px] text-[#5E6862]">Thời gian tuần</p>
                  <p className="text-2xl font-bold text-[#173B30] tabular-nums mt-0.5">
                    {inspected.profile.weeklyMinutes}p
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F1E8D8] p-3.5">
                  <p className="text-[11px] text-[#705E38]">Chuỗi học</p>
                  <p className="text-2xl font-bold text-[#705E38] tabular-nums mt-0.5">
                    {inspected.profile.streakDays} ngày
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-[#EAE4D6] p-4 space-y-3">
                <h4 className="text-sm font-bold text-[#173B30]">Mức thành thạo theo bài học</h4>
                {LESSON_TOPICS.slice(0, 3).map((topic) => {
                  const score = inspected.profile.topicMastery[topic.id] ?? 0;
                  return (
                    <div key={topic.id} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#173B30]">{topic.title}</span>
                        <span className="font-bold text-[#705E38] tabular-nums">
                          {score > 0 ? `${score}%` : 'Chưa học'}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E5E6E1] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            score > 0 && score < 50 ? 'bg-[#B96B3D]' : 'bg-[#135A46]'
                          }`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendNote} className="rounded-2xl bg-[#F1E8D8] p-4 space-y-3">
                <h4 className="text-sm font-bold text-[#705E38]">
                  Gửi gợi ý ôn tập tới học sinh
                </h4>
                <textarea
                  rows={3}
                  value={supportNote}
                  onChange={(e) => {
                    setSupportNote(e.target.value);
                    setNoteSent(false);
                  }}
                  className="w-full rounded-xl bg-white border border-[#E5DEC9] p-3 text-sm text-[#173B30] focus:outline-none focus:ring-2 focus:ring-[#705E38]/40"
                />
                <button
                  type="submit"
                  className="w-full min-h-[44px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  {noteSent ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã gửi gợi ý thành công!</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Gửi gợi ý ôn tập</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
