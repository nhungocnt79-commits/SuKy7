import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Database,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  buildAnswerLogsCsv,
  buildCombinedAnalyticsCsv,
  buildMasteryProfilesCsv,
  buildSessionsCsv,
  downloadUtf8Csv,
  fetchAnalyticsFromFirestore,
  type AnalyticsExportBundle,
} from '../../services/firestoreService';

interface FirebaseAnalyticsExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function FirebaseAnalyticsExportModal({
  isOpen,
  onClose,
}: FirebaseAnalyticsExportModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bundle, setBundle] = useState<AnalyticsExportBundle | null>(null);
  const [downloadedKey, setDownloadedKey] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    const res = await fetchAnalyticsFromFirestore();
    if (res.ok && res.data) {
      setBundle(res.data);
    } else {
      setError(res.error || 'Không thể tải dữ liệu phân tích từ Firestore.');
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      setDownloadedKey('');
      void loadData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const dateStamp = new Date().toISOString().slice(0, 10);

  const handleDownload = (key: 'combined' | 'sessions' | 'answer_logs' | 'mastery_profiles') => {
    if (!bundle) return;
    if (key === 'combined') {
      downloadUtf8Csv(
        `suky7_phan_tich_tong_hop_${dateStamp}.csv`,
        buildCombinedAnalyticsCsv(bundle)
      );
    } else if (key === 'sessions') {
      downloadUtf8Csv(`suky7_sessions_${dateStamp}.csv`, buildSessionsCsv(bundle.sessions));
    } else if (key === 'answer_logs') {
      downloadUtf8Csv(
        `suky7_answer_logs_${dateStamp}.csv`,
        buildAnswerLogsCsv(bundle.answerLogs)
      );
    } else {
      downloadUtf8Csv(
        `suky7_mastery_profiles_${dateStamp}.csv`,
        buildMasteryProfilesCsv(bundle.masteryProfiles)
      );
    }
    setDownloadedKey(key);
    window.setTimeout(() => setDownloadedKey((curr) => (curr === key ? '' : curr)), 2400);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="analytics-export-title"
    >
      <div className="w-full max-w-lg rounded-[26px] bg-[#F8F7F2] border border-[#EAE4D6] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              KHOA HỌC DỮ LIỆU GIÁO DỤC · FIRESTORE
            </p>
            <h3 id="analytics-export-title" className="text-xl font-bold text-[#173B30] mt-0.5">
              Xuất dữ liệu phân tích (CSV)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862] hover:text-[#173B30]"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {loading ? (
            <div className="rounded-2xl bg-white border border-[#EAE4D6] p-8 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-[#705E38] animate-spin" />
              <p className="text-sm font-semibold text-[#173B30]">
                Đang tải dữ liệu trực tiếp từ Cloud Firestore...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-[#F8EAE4] border border-[#E6C3B3] p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-[#8C3F1E]">
                <AlertCircle className="w-5 h-5 shrink-0 text-[#B96B3D] mt-0.5" />
                <p className="leading-relaxed">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => void loadData()}
                className="min-h-[40px] px-4 rounded-xl bg-white text-xs font-semibold text-[#705E38] border border-[#E0C88B] inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử tải lại</span>
              </button>
            </div>
          ) : bundle ? (
            <>
              {/* Live Firestore Collection Counts */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-3.5 text-center">
                  <p className="text-2xl font-bold text-[#705E38] tabular-nums">
                    {bundle.sessions.length}
                  </p>
                  <p className="text-[11px] font-semibold text-[#5E6862] mt-0.5">sessions</p>
                </div>
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-3.5 text-center">
                  <p className="text-2xl font-bold text-[#135A46] tabular-nums">
                    {bundle.answerLogs.length}
                  </p>
                  <p className="text-[11px] font-semibold text-[#5E6862] mt-0.5">answer_logs</p>
                </div>
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-3.5 text-center">
                  <p className="text-2xl font-bold text-[#173B30] tabular-nums">
                    {bundle.masteryProfiles.length}
                  </p>
                  <p className="text-[11px] font-semibold text-[#5E6862] mt-0.5">
                    mastery_profiles
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#5E6862] leading-relaxed">
                Tất cả tệp CSV đều có mã hóa <strong>UTF-8 BOM</strong>, mở trực tiếp bằng Excel
                hoặc Python (Pandas) không bị lỗi tiếng Việt.
              </p>

              {/* Primary Combined Dataset Download */}
              <button
                type="button"
                onClick={() => handleDownload('combined')}
                disabled={bundle.answerLogs.length === 0}
                className="w-full min-h-[50px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                {downloadedKey === 'combined' ? (
                  <Check className="w-4 h-4 text-[#E0C88B]" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4 text-[#E0C88B]" />
                )}
                <span>
                  {downloadedKey === 'combined'
                    ? 'Đã tải bảng tổng hợp CSV!'
                    : 'Tải bảng tổng hợp phân tích (ghép 3 collection)'}
                </span>
              </button>

              {/* Individual Collection Exports */}
              <div className="space-y-2.5">
                {(
                  [
                    {
                      key: 'answer_logs' as const,
                      title: 'answer_logs.csv',
                      desc: 'Chi tiết từng câu: isCorrect, timeSpentSec, answerChanges, hesitationLevel, behaviorTag, masteryWeight',
                      count: bundle.answerLogs.length,
                    },
                    {
                      key: 'sessions' as const,
                      title: 'sessions.csv',
                      desc: 'Phiên làm bài: accuracyRate, masteryScore, learnerState, rapidGuessCount, avgTimeSec, tổng thời gian',
                      count: bundle.sessions.length,
                    },
                    {
                      key: 'mastery_profiles' as const,
                      title: 'mastery_profiles.csv',
                      desc: 'Hồ sơ thành thạo có trọng số (70/30): masteryScore, accuracyRate, learnerState, rapidGuessCount, avgTimeSec',
                      count: bundle.masteryProfiles.length,
                    },
                  ]
                ).map((item) => (
                  <div
                    key={item.key}
                    className="rounded-2xl bg-white border border-[#EAE4D6] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#173B30] flex items-center gap-1.5">
                        <Database className="w-3.5 h-3.5 text-[#705E38] shrink-0" />
                        <span>{item.title}</span>
                        <span className="text-xs font-semibold text-[#135A46] tabular-nums">
                          ({item.count} dòng)
                        </span>
                      </p>
                      <p className="text-xs text-[#5E6862] mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(item.key)}
                      className="shrink-0 min-h-[38px] px-3.5 rounded-xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-xs font-semibold text-[#135A46] inline-flex items-center gap-1.5"
                    >
                      {downloadedKey === item.key ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Đã tải</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải CSV</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
