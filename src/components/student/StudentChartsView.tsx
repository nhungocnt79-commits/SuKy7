import React from 'react';
import { AlertCircle } from 'lucide-react';
import type {
  Account,
  FirestoreMasteryProfileRecord,
  FirestoreSessionRecord,
} from '../../types';
import { StudentCompetencyCharts } from '../charts/StudentCompetencyCharts';

interface StudentChartsViewProps {
  account: Account;
  masteryProfiles: FirestoreMasteryProfileRecord[];
  sessions: FirestoreSessionRecord[];
  firebaseError?: string;
  onStartPractice: () => void;
}

export function StudentChartsView({
  account,
  masteryProfiles,
  sessions,
  firebaseError = '',
  onStartPractice,
}: StudentChartsViewProps) {
  // Double-layer strict isolation: filter strictly by logged-in student's userId
  const ownMasteryProfiles = masteryProfiles.filter((m) => m.userId === account.id);
  const ownSessions = sessions.filter((s) => s.userId === account.id);

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="rounded-[22px] bg-[#F1E8D8] border border-[#E0C88B]/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
            HỒ SƠ BIỂU ĐỒ CÁ NHÂN · {account.fullName}
          </p>
          <p className="text-sm text-[#3E3726] mt-0.5">
            Chỉ hiển thị dữ liệu học tập của riêng bạn ({account.id} · Lớp{' '}
            {account.className || '7A'}), tự động cập nhật sau mỗi bài làm.
          </p>
        </div>
      </div>

      {firebaseError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F8EAE4] border border-[#E6C3B3] px-4 py-3 text-xs sm:text-sm text-[#8C3F1E] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B96B3D] mt-0.5" />
          <span>{firebaseError}</span>
        </div>
      )}

      <StudentCompetencyCharts
        userId={account.id}
        studentName={account.fullName}
        className={account.className}
        masteryProfiles={ownMasteryProfiles}
        sessions={ownSessions}
        onStartPractice={onStartPractice}
      />
    </div>
  );
}
