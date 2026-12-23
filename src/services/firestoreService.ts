import { signInAnonymously } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type {
  Account,
  CompletedQuizResult,
  ExamItem,
  FirestoreAnswerLogRecord,
  FirestoreHesitationVi,
  FirestoreMasteryProfileRecord,
  FirestoreSessionRecord,
  HesitationLevel,
  LessonTopic,
  Question,
  TopicProgressState,
} from '../types';
import { OPTION_LETTERS } from '../utils/quizAnalytics';

const MAX_BATCH_SIZE = 400;

export function mapHesitationToVi(level?: HesitationLevel): FirestoreHesitationVi {
  if (level === 'guessing') return 'Đoán mò';
  if (level === 'high') return 'Cao';
  if (level === 'moderate') return 'Trung bình';
  return 'Thấp';
}

export function normalizeHesitationVi(raw: unknown): FirestoreHesitationVi {
  if (raw === 'Đoán mò' || raw === 'Cao' || raw === 'Trung bình' || raw === 'Thấp') {
    return raw;
  }
  return 'Thấp';
}

/**
 * Recursively cleans an object before writing to Firestore so that NO `undefined` values exist.
 * Preserves Firestore FieldValues (e.g. serverTimestamp()), Timestamps, and Dates.
 */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === undefined) {
    return null as unknown as T;
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Date || value instanceof Timestamp) {
    return value;
  }
  // Preserve Firestore FieldValue sentinels (which have _methodName or non-Object prototype)
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== Array.prototype && proto !== null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }

  const cleaned: Record<string, unknown> = {};
  Object.entries(value as Record<string, unknown>).forEach(([key, val]) => {
    cleaned[key] = val === undefined ? null : sanitizeForFirestore(val);
  });
  return cleaned as T;
}

export function getFriendlyFirebaseError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const message =
    error instanceof Error ? error.message : typeof error === 'string' ? error : '';

  if (
    code.includes('permission-denied') ||
    message.toLowerCase().includes('missing or insufficient permissions')
  ) {
    return 'Không có quyền truy cập Firestore (permission-denied). Vui lòng kiểm tra Firestore Security Rules của dự án suky7-alp.';
  }
  if (
    code.includes('unavailable') ||
    code.includes('network-request-failed') ||
    (typeof navigator !== 'undefined' && !navigator.onLine)
  ) {
    return 'Mất kết nối mạng hoặc không thể liên lạc với máy chủ Firebase. Ứng dụng đang chạy an toàn ở chế độ cục bộ.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Đăng nhập ẩn danh (Anonymous Auth) chưa được bật trên Firebase Console. Hệ thống vẫn tiếp tục hoạt động an toàn.';
  }
  if (code.includes('failed-precondition')) {
    return 'Thiếu chỉ mục Firestore cho truy vấn hiện tại. Vui lòng thử lại sau.';
  }
  return message
    ? `Lỗi đồng bộ Firebase: ${message}`
    : 'Không thể kết nối tới Firebase. Vui lòng kiểm tra mạng và thử lại.';
}

export async function ensureAnonymousAuth(): Promise<{ ok: boolean; error?: string }> {
  try {
    if (auth.currentUser) {
      return { ok: true };
    }
    await signInAnonymously(auth);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

function normalizeTimestampToIso(val: unknown, fallbackIso?: string): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate?: unknown }).toDate === 'function'
  ) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return fallbackIso || '';
    }
  }
  if (typeof val === 'string') return val;
  return fallbackIso || '';
}

function mapDocToAccount(id: string, raw: Record<string, unknown>): Account {
  const rawRole = String(raw.role || raw.VaiTro || 'HocSinh');
  const role: Account['role'] =
    rawRole === 'GiaoVien' || rawRole === 'Admin' || rawRole === 'HocSinh'
      ? rawRole
      : 'HocSinh';
  const rawStatus = String(raw.status || raw.TrangThai || 'HoatDong');
  const status: Account['status'] = rawStatus === 'TamKhoa' ? 'TamKhoa' : 'HoatDong';
  const className =
    raw.className && typeof raw.className === 'string' && raw.className.trim()
      ? raw.className
      : undefined;

  return {
    id: String(raw.id || raw.MaND || id),
    username: String(raw.username || raw.TenDangNhap || '').trim(),
    fullName: String(raw.fullName || raw.HoTen || ''),
    email: String(raw.email || raw.Email || ''),
    role,
    className,
    status,
    createdAt: String(raw.createdAt || raw.NgayTao || '2026-09-05'),
  };
}

function mapDocToQuestion(id: string, raw: Record<string, unknown>): Question {
  const opts = Array.isArray(raw.options) ? raw.options.map((x) => String(x ?? '')) : [];
  const options: [string, string, string, string] = [
    opts[0] || '',
    opts[1] || '',
    opts[2] || '',
    opts[3] || '',
  ];
  const levelRaw = String(raw.cognitiveLevel || 'Nhận biết');
  const cognitiveLevel: Question['cognitiveLevel'] =
    levelRaw === 'Thông hiểu' || levelRaw === 'Vận dụng' ? levelRaw : 'Nhận biết';

  return {
    id: String(raw.id || id),
    topicId: String(raw.topicId || 'CD01'),
    topicCode: String(raw.topicCode || raw.topicId || 'CD01'),
    topicName: String(raw.topicName || ''),
    cognitiveLevel,
    subTopic: String(raw.subTopic || raw.topicName || ''),
    prompt: String(raw.prompt || ''),
    options,
    correctIndex: Number(raw.correctIndex ?? 0),
    hint: String(raw.hint || ''),
    explanation: String(raw.explanation || ''),
  };
}

/**
 * Look up a user account in Firestore `users` collection by username.
 * Returns { account, foundInFirestore, error }.
 */
export async function lookupUserInFirestore(username: string): Promise<{
  account: Account | null;
  hasRemoteCollection: boolean;
  error?: string;
}> {
  const cleaned = username.trim().toLowerCase();
  try {
    await ensureAnonymousAuth();
    const usersCol = collection(db, 'users');
    const q = query(usersCol, where('username', '==', cleaned), limit(1));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const first = snap.docs[0];
      return {
        account: mapDocToAccount(first.id, first.data() as Record<string, unknown>),
        hasRemoteCollection: true,
      };
    }

    // Check if `users` collection has any data at all (to distinguish "not seeded yet" vs "wrong username")
    const anySnap = await getDocs(query(usersCol, limit(1)));
    return {
      account: null,
      hasRemoteCollection: !anySnap.empty,
    };
  } catch (error) {
    return {
      account: null,
      hasRemoteCollection: false,
      error: getFriendlyFirebaseError(error),
    };
  }
}

export interface SeedProgress {
  completed: number;
  total: number;
  stage: string;
}

/**
 * Seed initial users, questions, and exams into Firestore using chunked writeBatch (max 400 docs/batch)
 * and merge: true with fixed IDs so duplicate records are never created.
 */
export async function seedInitialDataToFirestore(params: {
  accounts: Account[];
  questions: Question[];
  exams: ExamItem[];
  onProgress?: (progress: SeedProgress) => void;
}): Promise<{
  ok: boolean;
  counts: { users: number; questions: number; exams: number; total: number };
  error?: string;
}> {
  const { accounts, questions, exams, onProgress } = params;
  const operations: Array<{
    collectionName: 'users' | 'questions' | 'exams';
    docId: string;
    data: Record<string, unknown>;
  }> = [];

  accounts.forEach((acc) => {
    operations.push({
      collectionName: 'users',
      docId: acc.id,
      data: sanitizeForFirestore({
        id: acc.id,
        username: acc.username.trim().toLowerCase(),
        fullName: acc.fullName || '',
        email: acc.email || '',
        role: acc.role,
        className: acc.className ?? null,
        status: acc.status,
        createdAt: acc.createdAt || '2026-09-05',
        syncedAt: serverTimestamp(),
      }),
    });
  });

  questions.forEach((q) => {
    operations.push({
      collectionName: 'questions',
      docId: q.id,
      data: sanitizeForFirestore({
        id: q.id,
        topicId: q.topicId,
        topicCode: q.topicCode,
        topicName: q.topicName,
        cognitiveLevel: q.cognitiveLevel,
        subTopic: q.subTopic || '',
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        hint: q.hint || '',
        explanation: q.explanation || '',
        syncedAt: serverTimestamp(),
      }),
    });
  });

  exams.forEach((exam) => {
    operations.push({
      collectionName: 'exams',
      docId: exam.id,
      data: sanitizeForFirestore({
        id: exam.id,
        code: exam.code,
        title: exam.title,
        topicId: exam.topicId,
        semester: exam.semester,
        examType: exam.examType,
        durationMinutes: exam.durationMinutes,
        questionIds: exam.questionIds,
        description: exam.description || '',
        syncedAt: serverTimestamp(),
      }),
    });
  });

  const total = operations.length;
  let completed = 0;

  try {
    const authRes = await ensureAnonymousAuth();
    if (!authRes.ok && authRes.error) {
      // Continue attempt in case Firestore rules allow public/test writes, or surface real Firestore error
    }

    for (let i = 0; i < operations.length; i += MAX_BATCH_SIZE) {
      const chunk = operations.slice(i, i + MAX_BATCH_SIZE);
      const batch = writeBatch(db);
      const stageCol = chunk[0]?.collectionName || 'users';
      onProgress?.({
        completed,
        total,
        stage: `Đang ghi lô dữ liệu vào collection "${stageCol}" (${completed}/${total})...`,
      });

      chunk.forEach((op) => {
        const ref = doc(db, op.collectionName, op.docId);
        batch.set(ref, op.data, { merge: true });
      });

      await batch.commit();
      completed += chunk.length;
      onProgress?.({
        completed,
        total,
        stage: `Đã đồng bộ ${completed}/${total} bản ghi lên Firestore`,
      });
    }

    return {
      ok: true,
      counts: {
        users: accounts.length,
        questions: questions.length,
        exams: exams.length,
        total,
      },
    };
  } catch (error) {
    return {
      ok: false,
      counts: { users: 0, questions: 0, exams: 0, total: 0 },
      error: getFriendlyFirebaseError(error),
    };
  }
}

/**
 * Save completed student quiz session, per-question answer_logs, and updated mastery_profiles to Firestore.
 */
export async function saveQuizSubmissionToFirestore(params: {
  account: Account;
  topic: LessonTopic;
  result: CompletedQuizResult;
  questions: Question[];
  updatedTopicProgress: TopicProgressState;
  examId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { account, topic, result, questions, updatedTopicProgress, examId } = params;

  try {
    await ensureAnonymousAuth();
    const nowIso = new Date().toISOString();
    const sessionId = result.id;
    const accuracyRate = Number(
      result.analytics?.accuracyRate ??
        result.accuracyRate ??
        Math.round((result.correctCount / Math.max(1, result.totalCount)) * 100)
    );
    const masteryScore = Math.min(
      accuracyRate,
      Number(result.analytics?.masteryScore ?? result.masteryScore ?? 0)
    );
    const learnerState = String(
      result.analytics?.learnerState ?? result.learnerState ?? ''
    );
    const rapidGuessCount = Math.max(
      0,
      Math.round(result.analytics?.rapidGuessCount ?? 0)
    );
    const avgTimeSec = Number(result.analytics?.avgTimeSec ?? 0);

    const sessionDoc: FirestoreSessionRecord = sanitizeForFirestore({
      sessionId,
      userId: account.id,
      studentName: account.fullName || '',
      className: account.className || '7A',
      topicId: topic.id,
      examId: examId || `EX_${topic.id}`,
      sessionType:
        result.mode === 'review' ? 'review' : result.mode === 'challenge' ? 'exam' : 'practice',
      score: accuracyRate,
      accuracyRate,
      masteryScore,
      learnerState,
      rapidGuessCount,
      avgTimeSec,
      totalQuestions: result.totalCount,
      correctCount: result.correctCount,
      totalTimeSec: Math.max(1, Math.round(result.totalDurationSeconds || 0)),
      averageGapSec: Math.max(0, Math.round(result.analytics?.averageGapSeconds ?? 0)),
      totalAnswerChanges: Math.max(0, Math.round(result.analytics?.totalAnswerChanges ?? 0)),
      hesitationLevel: normalizeHesitationVi(result.analytics?.hesitationLabel),
      confidenceScore: masteryScore,
      verdictTitle: learnerState,
      createdAt: serverTimestamp(),
      createdAtIso: nowIso,
    });

    const masteryId = `${account.id}_${topic.id}`;
    const masteryDoc: FirestoreMasteryProfileRecord = sanitizeForFirestore({
      id: masteryId,
      userId: account.id,
      studentName: account.fullName || '',
      className: account.className || '7A',
      topicId: topic.id,
      topicTitle: topic.title || '',
      status: updatedTopicProgress.status || 'in_progress',
      completedParts: Number(updatedTopicProgress.completedParts ?? 0),
      mastery: Number(updatedTopicProgress.mastery ?? masteryScore),
      masteryScore: Number(updatedTopicProgress.mastery ?? masteryScore),
      accuracyRate,
      learnerState,
      rapidGuessCount,
      avgTimeSec,
      weakSubTopic: updatedTopicProgress.weakSubTopic ?? null,
      lastSavedAt: updatedTopicProgress.lastSavedAt || '',
      updatedAt: serverTimestamp(),
      updatedAtIso: nowIso,
    });

    const batch = writeBatch(db);
    batch.set(doc(db, 'sessions', sessionId), sessionDoc, { merge: true });
    batch.set(doc(db, 'mastery_profiles', masteryId), masteryDoc, { merge: true });

    result.records.forEach((rec, index) => {
      const q = questions.find((item) => item.id === rec.questionId);
      const selectedLetter = OPTION_LETTERS[rec.selectedIndex] ?? 'A';
      const correctLetter = q ? OPTION_LETTERS[q.correctIndex] ?? 'A' : '';
      const logId = `${sessionId}_${String(index + 1).padStart(2, '0')}_${rec.questionId}`;

      const logDoc: FirestoreAnswerLogRecord = sanitizeForFirestore({
        logId,
        sessionId,
        userId: account.id,
        questionId: rec.questionId,
        topicId: topic.id,
        selectedAnswer: selectedLetter,
        correctAnswer: correctLetter,
        isCorrect: Boolean(rec.isCorrect),
        timeSpentSec: Math.max(1, Math.round(rec.timeSpentSeconds ?? 1)),
        gapFromPreviousSec: Math.max(0, Math.round(rec.gapFromPreviousSeconds ?? 0)),
        answerChanges: Math.max(0, Math.round(rec.answerChanges ?? 0)),
        hesitationLevel: normalizeHesitationVi(
          rec.questionHesitationVi || mapHesitationToVi(rec.hesitationLevel)
        ),
        behaviorTag: rec.behaviorTag || '',
        masteryWeight: Number(rec.masteryWeight ?? 0),
        usedHint: Boolean(rec.usedHint),
        createdAt: serverTimestamp(),
        createdAtIso: nowIso,
      });

      batch.set(doc(db, 'answer_logs', logId), logDoc, { merge: true });
    });

    await batch.commit();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

/**
 * Sync student lesson-part progress to `mastery_profiles`.
 */
export async function upsertMasteryProfileToFirestore(params: {
  account: Account;
  topic: LessonTopic;
  progress: TopicProgressState;
}): Promise<{ ok: boolean; error?: string }> {
  const { account, topic, progress } = params;
  try {
    await ensureAnonymousAuth();
    const masteryId = `${account.id}_${topic.id}`;
    const payload: FirestoreMasteryProfileRecord = sanitizeForFirestore({
      id: masteryId,
      userId: account.id,
      studentName: account.fullName || '',
      className: account.className || '7A',
      topicId: topic.id,
      topicTitle: topic.title || '',
      status: progress.status || 'in_progress',
      completedParts: Number(progress.completedParts ?? 0),
      mastery: Number(progress.mastery ?? 0),
      masteryScore: Number(progress.mastery ?? 0),
      accuracyRate: Number(progress.accuracyRate ?? 0),
      learnerState: progress.learnerState || '',
      rapidGuessCount: Number(progress.rapidGuessCount ?? 0),
      avgTimeSec: Number(progress.avgTimeSec ?? 0),
      weakSubTopic: progress.weakSubTopic ?? null,
      lastSavedAt: progress.lastSavedAt || '',
      updatedAt: serverTimestamp(),
      updatedAtIso: new Date().toISOString(),
    });
    await setDoc(doc(db, 'mastery_profiles', masteryId), payload, { merge: true });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

export async function upsertAccountToFirestore(
  account: Account
): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureAnonymousAuth();
    await setDoc(
      doc(db, 'users', account.id),
      sanitizeForFirestore({
        id: account.id,
        username: account.username.trim().toLowerCase(),
        fullName: account.fullName || '',
        email: account.email || '',
        role: account.role,
        className: account.className ?? null,
        status: account.status,
        createdAt: account.createdAt || new Date().toISOString().slice(0, 10),
        syncedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

export async function batchUpsertAccountsToFirestore(
  accounts: Account[]
): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureAnonymousAuth();
    for (let i = 0; i < accounts.length; i += MAX_BATCH_SIZE) {
      const chunk = accounts.slice(i, i + MAX_BATCH_SIZE);
      const batch = writeBatch(db);
      chunk.forEach((acc) => {
        batch.set(
          doc(db, 'users', acc.id),
          sanitizeForFirestore({
            id: acc.id,
            username: acc.username.trim().toLowerCase(),
            fullName: acc.fullName || '',
            email: acc.email || '',
            role: acc.role,
            className: acc.className ?? null,
            status: acc.status,
            createdAt: acc.createdAt || '2026-09-05',
            syncedAt: serverTimestamp(),
          }),
          { merge: true }
        );
      });
      await batch.commit();
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

export async function deleteAccountFromFirestore(
  accountId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureAnonymousAuth();
    await deleteDoc(doc(db, 'users', accountId));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

export async function upsertQuestionToFirestore(
  question: Question
): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureAnonymousAuth();
    await setDoc(
      doc(db, 'questions', question.id),
      sanitizeForFirestore({
        id: question.id,
        topicId: question.topicId,
        topicCode: question.topicCode,
        topicName: question.topicName,
        cognitiveLevel: question.cognitiveLevel,
        subTopic: question.subTopic || '',
        prompt: question.prompt,
        options: question.options,
        correctIndex: question.correctIndex,
        hint: question.hint || '',
        explanation: question.explanation || '',
        syncedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

export async function deleteQuestionFromFirestore(
  questionId: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    await ensureAnonymousAuth();
    await deleteDoc(doc(db, 'questions', questionId));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

// ============================================================================
// REAL-TIME ONSNAPSHOT SUBSCRIPTIONS
// ============================================================================

export function subscribeToUsers(
  onData: (accounts: Account[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      if (snapshot.empty) return;
      const list = snapshot.docs
        .map((d) => mapDocToAccount(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const na = Number(a.id.replace(/\D/g, '')) || 0;
          const nb = Number(b.id.replace(/\D/g, '')) || 0;
          return na - nb;
        });
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

export function subscribeToQuestions(
  onData: (questions: Question[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'questions'),
    (snapshot) => {
      if (snapshot.empty) return;
      const list = snapshot.docs
        .map((d) => mapDocToQuestion(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.id.localeCompare(b.id));
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

function mapDocToSession(id: string, raw: Record<string, unknown>): FirestoreSessionRecord {
  const totalQuestions = Number(raw.totalQuestions ?? 0);
  const correctCount = Number(raw.correctCount ?? 0);
  const totalTimeSec = Number(raw.totalTimeSec ?? 0);
  const rawAcc =
    raw.accuracyRate !== undefined
      ? Number(raw.accuracyRate)
      : Number(
          raw.score ?? (totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0)
        );
  const accuracyRate = Number.isFinite(rawAcc) ? Math.max(0, Math.min(100, Math.round(rawAcc))) : 0;
  const rawMastery = raw.masteryScore !== undefined ? Number(raw.masteryScore) : accuracyRate;
  const masteryScore = Number.isFinite(rawMastery)
    ? Math.max(0, Math.min(accuracyRate, Math.round(rawMastery)))
    : 0;
  const rawAvg =
    raw.avgTimeSec !== undefined
      ? Number(raw.avgTimeSec)
      : totalQuestions > 0
      ? Number((totalTimeSec / totalQuestions).toFixed(1))
      : 0;
  const avgTimeSec = Number.isFinite(rawAvg) ? Math.max(0, rawAvg) : 0;

  return {
    sessionId: String(raw.sessionId || id),
    userId: String(raw.userId || ''),
    studentName: String(raw.studentName || ''),
    className: String(raw.className || '7A'),
    topicId: String(raw.topicId || 'CD01'),
    examId: String(raw.examId || ''),
    sessionType:
      raw.sessionType === 'review' || raw.sessionType === 'exam' ? raw.sessionType : 'practice',
    score: Number.isFinite(Number(raw.score)) ? Number(raw.score) : accuracyRate,
    accuracyRate,
    masteryScore,
    learnerState: String(raw.learnerState || raw.verdictTitle || ''),
    rapidGuessCount: Number.isFinite(Number(raw.rapidGuessCount)) ? Number(raw.rapidGuessCount) : 0,
    avgTimeSec,
    totalQuestions: Number.isFinite(totalQuestions) ? totalQuestions : 0,
    correctCount: Number.isFinite(correctCount) ? correctCount : 0,
    totalTimeSec: Number.isFinite(totalTimeSec) ? totalTimeSec : 0,
    averageGapSec: Number.isFinite(Number(raw.averageGapSec)) ? Number(raw.averageGapSec) : 0,
    totalAnswerChanges: Number.isFinite(Number(raw.totalAnswerChanges))
      ? Number(raw.totalAnswerChanges)
      : 0,
    hesitationLevel: normalizeHesitationVi(raw.hesitationLevel),
    confidenceScore: masteryScore,
    verdictTitle: String(raw.verdictTitle || raw.learnerState || ''),
    createdAtIso: normalizeTimestampToIso(raw.createdAt, String(raw.createdAtIso || '')),
  };
}

function mapDocToMasteryProfile(
  id: string,
  raw: Record<string, unknown>
): FirestoreMasteryProfileRecord {
  const statusRaw = String(raw.status || 'in_progress');
  const status: FirestoreMasteryProfileRecord['status'] =
    statusRaw === 'completed' || statusRaw === 'locked' ? statusRaw : 'in_progress';
  const rawMastery = Number(raw.mastery ?? raw.masteryScore ?? 0);
  const mastery = Number.isFinite(rawMastery)
    ? Math.max(0, Math.min(100, Math.round(rawMastery)))
    : 0;
  const rawAcc = Number(raw.accuracyRate ?? 0);
  const accuracyRate = Number.isFinite(rawAcc)
    ? Math.max(0, Math.min(100, Math.round(rawAcc)))
    : 0;
  return {
    id: String(raw.id || id),
    userId: String(raw.userId || ''),
    studentName: String(raw.studentName || ''),
    className: String(raw.className || '7A'),
    topicId: String(raw.topicId || ''),
    topicTitle: String(raw.topicTitle || ''),
    status,
    completedParts: Number.isFinite(Number(raw.completedParts)) ? Number(raw.completedParts) : 0,
    mastery,
    masteryScore: Number.isFinite(Number(raw.masteryScore))
      ? Math.max(0, Math.min(100, Math.round(Number(raw.masteryScore))))
      : mastery,
    accuracyRate,
    learnerState: String(raw.learnerState || ''),
    rapidGuessCount: Number.isFinite(Number(raw.rapidGuessCount)) ? Number(raw.rapidGuessCount) : 0,
    avgTimeSec: Number.isFinite(Number(raw.avgTimeSec)) ? Number(raw.avgTimeSec) : 0,
    weakSubTopic: raw.weakSubTopic ? String(raw.weakSubTopic) : null,
    lastSavedAt: String(raw.lastSavedAt || ''),
    updatedAtIso: normalizeTimestampToIso(raw.updatedAt, String(raw.updatedAtIso || '')),
  };
}

export function subscribeToSessions(
  onData: (sessions: FirestoreSessionRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'sessions'), orderBy('createdAt', 'desc'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToSession(d.id, d.data() as Record<string, unknown>)
      );
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

/**
 * Student-isolated real-time subscription: queries ONLY sessions belonging to `userId`.
 * Sorts client-side by `createdAtIso` to avoid requiring a custom Firestore composite index.
 */
export function subscribeToStudentSessions(
  userId: string,
  onData: (sessions: FirestoreSessionRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'sessions'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToSession(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

export function subscribeToMasteryProfiles(
  onData: (profiles: FirestoreMasteryProfileRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'mastery_profiles'),
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToMasteryProfile(d.id, d.data() as Record<string, unknown>)
      );
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

/**
 * Student-isolated real-time subscription: queries ONLY mastery_profiles belonging to `userId`.
 */
export function subscribeToStudentMasteryProfiles(
  userId: string,
  onData: (profiles: FirestoreMasteryProfileRecord[]) => void,
  onError?: (message: string) => void
): Unsubscribe {
  const q = query(collection(db, 'mastery_profiles'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToMasteryProfile(d.id, d.data() as Record<string, unknown>)
      );
      onData(list);
    },
    (error) => {
      onError?.(getFriendlyFirebaseError(error));
    }
  );
}

// ============================================================================
// EDUCATIONAL DATA SCIENCE CSV EXPORT FROM FIRESTORE
// ============================================================================

export interface AnalyticsExportBundle {
  sessions: FirestoreSessionRecord[];
  answerLogs: FirestoreAnswerLogRecord[];
  masteryProfiles: FirestoreMasteryProfileRecord[];
}

export async function fetchAnalyticsFromFirestore(): Promise<{
  ok: boolean;
  data?: AnalyticsExportBundle;
  error?: string;
}> {
  try {
    await ensureAnonymousAuth();
    const [sessionsSnap, logsSnap, masterySnap] = await Promise.all([
      getDocs(collection(db, 'sessions')),
      getDocs(collection(db, 'answer_logs')),
      getDocs(collection(db, 'mastery_profiles')),
    ]);

    const sessions: FirestoreSessionRecord[] = sessionsSnap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const totalQuestions = Number(raw.totalQuestions ?? 0);
      const correctCount = Number(raw.correctCount ?? 0);
      const totalTimeSec = Number(raw.totalTimeSec ?? 0);
      const accuracyRate =
        raw.accuracyRate !== undefined
          ? Number(raw.accuracyRate)
          : Number(raw.score ?? (totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0));
      const masteryScore = Math.min(
        accuracyRate,
        raw.masteryScore !== undefined ? Number(raw.masteryScore) : accuracyRate
      );
      const avgTimeSec =
        raw.avgTimeSec !== undefined
          ? Number(raw.avgTimeSec)
          : totalQuestions > 0
          ? Number((totalTimeSec / totalQuestions).toFixed(1))
          : 0;
      return {
        sessionId: String(raw.sessionId || d.id),
        userId: String(raw.userId || ''),
        studentName: String(raw.studentName || ''),
        className: String(raw.className || ''),
        topicId: String(raw.topicId || ''),
        examId: String(raw.examId || ''),
        sessionType:
          raw.sessionType === 'review' || raw.sessionType === 'exam'
            ? raw.sessionType
            : 'practice',
        score: Number(raw.score ?? accuracyRate),
        accuracyRate,
        masteryScore,
        learnerState: String(raw.learnerState || raw.verdictTitle || ''),
        rapidGuessCount: Number(raw.rapidGuessCount ?? 0),
        avgTimeSec,
        totalQuestions,
        correctCount,
        totalTimeSec,
        averageGapSec: Number(raw.averageGapSec ?? 0),
        totalAnswerChanges: Number(raw.totalAnswerChanges ?? 0),
        hesitationLevel: normalizeHesitationVi(raw.hesitationLevel),
        confidenceScore: masteryScore,
        verdictTitle: String(raw.verdictTitle || raw.learnerState || ''),
        createdAtIso: normalizeTimestampToIso(raw.createdAt, String(raw.createdAtIso || '')),
      };
    });

    const answerLogs: FirestoreAnswerLogRecord[] = logsSnap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const isCorrect = Boolean(raw.isCorrect);
      return {
        logId: String(raw.logId || d.id),
        sessionId: String(raw.sessionId || ''),
        userId: String(raw.userId || ''),
        questionId: String(raw.questionId || ''),
        topicId: String(raw.topicId || ''),
        selectedAnswer: String(raw.selectedAnswer || ''),
        correctAnswer: String(raw.correctAnswer || ''),
        isCorrect,
        timeSpentSec: Number(raw.timeSpentSec ?? 0),
        gapFromPreviousSec: Number(raw.gapFromPreviousSec ?? 0),
        answerChanges: Number(raw.answerChanges ?? 0),
        hesitationLevel: normalizeHesitationVi(raw.hesitationLevel),
        behaviorTag: String(raw.behaviorTag || ''),
        masteryWeight:
          raw.masteryWeight !== undefined ? Number(raw.masteryWeight) : isCorrect ? 1 : 0,
        usedHint: Boolean(raw.usedHint),
        createdAtIso: normalizeTimestampToIso(raw.createdAt, String(raw.createdAtIso || '')),
      };
    });

    const masteryProfiles: FirestoreMasteryProfileRecord[] = masterySnap.docs.map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const statusRaw = String(raw.status || 'in_progress');
      const status: FirestoreMasteryProfileRecord['status'] =
        statusRaw === 'completed' || statusRaw === 'locked' ? statusRaw : 'in_progress';
      const mastery = Number(raw.mastery ?? raw.masteryScore ?? 0);
      return {
        id: String(raw.id || d.id),
        userId: String(raw.userId || ''),
        studentName: String(raw.studentName || ''),
        className: String(raw.className || ''),
        topicId: String(raw.topicId || ''),
        topicTitle: String(raw.topicTitle || ''),
        status,
        completedParts: Number(raw.completedParts ?? 0),
        mastery,
        masteryScore: Number(raw.masteryScore ?? mastery),
        accuracyRate: Number(raw.accuracyRate ?? 0),
        learnerState: String(raw.learnerState || ''),
        rapidGuessCount: Number(raw.rapidGuessCount ?? 0),
        avgTimeSec: Number(raw.avgTimeSec ?? 0),
        weakSubTopic: raw.weakSubTopic ? String(raw.weakSubTopic) : null,
        lastSavedAt: String(raw.lastSavedAt || ''),
        updatedAtIso: normalizeTimestampToIso(raw.updatedAt, String(raw.updatedAtIso || '')),
      };
    });

    // Sort newest first
    sessions.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    answerLogs.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    masteryProfiles.sort((a, b) => (b.updatedAtIso || '').localeCompare(a.updatedAtIso || ''));

    return {
      ok: true,
      data: { sessions, answerLogs, masteryProfiles },
    };
  } catch (error) {
    return { ok: false, error: getFriendlyFirebaseError(error) };
  }
}

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSessionsCsv(sessions: FirestoreSessionRecord[]): string {
  const headers = [
    'sessionId',
    'userId',
    'studentName',
    'className',
    'topicId',
    'examId',
    'sessionType',
    'score',
    'accuracyRate',
    'masteryScore',
    'learnerState',
    'rapidGuessCount',
    'avgTimeSec',
    'totalQuestions',
    'correctCount',
    'totalTimeSec',
    'averageGapSec',
    'totalAnswerChanges',
    'hesitationLevel',
    'createdAt',
  ];
  const rows = sessions.map((s) =>
    [
      s.sessionId,
      s.userId,
      s.studentName,
      s.className,
      s.topicId,
      s.examId,
      s.sessionType,
      s.score,
      s.accuracyRate,
      s.masteryScore,
      s.learnerState,
      s.rapidGuessCount,
      s.avgTimeSec,
      s.totalQuestions,
      s.correctCount,
      s.totalTimeSec,
      s.averageGapSec ?? 0,
      s.totalAnswerChanges ?? 0,
      s.hesitationLevel ?? 'Thấp',
      s.createdAtIso ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildAnswerLogsCsv(logs: FirestoreAnswerLogRecord[]): string {
  const headers = [
    'sessionId',
    'userId',
    'questionId',
    'topicId',
    'selectedAnswer',
    'correctAnswer',
    'isCorrect',
    'timeSpentSec',
    'gapFromPreviousSec',
    'answerChanges',
    'hesitationLevel',
    'behaviorTag',
    'masteryWeight',
    'usedHint',
    'createdAt',
  ];
  const rows = logs.map((l) =>
    [
      l.sessionId,
      l.userId,
      l.questionId,
      l.topicId,
      l.selectedAnswer,
      l.correctAnswer,
      l.isCorrect,
      l.timeSpentSec,
      l.gapFromPreviousSec ?? 0,
      l.answerChanges,
      l.hesitationLevel,
      l.behaviorTag,
      l.masteryWeight,
      l.usedHint ?? false,
      l.createdAtIso ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildMasteryProfilesCsv(profiles: FirestoreMasteryProfileRecord[]): string {
  const headers = [
    'id',
    'userId',
    'studentName',
    'className',
    'topicId',
    'topicTitle',
    'status',
    'completedParts',
    'mastery',
    'masteryScore',
    'accuracyRate',
    'learnerState',
    'rapidGuessCount',
    'avgTimeSec',
    'weakSubTopic',
    'lastSavedAt',
    'updatedAt',
  ];
  const rows = profiles.map((p) =>
    [
      p.id,
      p.userId,
      p.studentName,
      p.className,
      p.topicId,
      p.topicTitle,
      p.status,
      p.completedParts,
      p.mastery,
      p.masteryScore,
      p.accuracyRate,
      p.learnerState,
      p.rapidGuessCount,
      p.avgTimeSec,
      p.weakSubTopic ?? '',
      p.lastSavedAt,
      p.updatedAtIso ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

/**
 * Joined analytical dataset ready for Excel/Python (Pandas): joins answer_logs with session & mastery context.
 */
export function buildCombinedAnalyticsCsv(bundle: AnalyticsExportBundle): string {
  const sessionById = new Map<string, FirestoreSessionRecord>();
  bundle.sessions.forEach((s) => sessionById.set(s.sessionId, s));

  const masteryByKey = new Map<string, FirestoreMasteryProfileRecord>();
  bundle.masteryProfiles.forEach((m) => masteryByKey.set(`${m.userId}_${m.topicId}`, m));

  const headers = [
    'sessionId',
    'userId',
    'studentName',
    'className',
    'topicId',
    'examId',
    'sessionType',
    'accuracyRate',
    'masteryScore',
    'learnerState',
    'rapidGuessCount',
    'avgTimeSec',
    'sessionTotalTimeSec',
    'questionId',
    'selectedAnswer',
    'correctAnswer',
    'isCorrect',
    'timeSpentSec',
    'gapFromPreviousSec',
    'answerChanges',
    'hesitationLevel',
    'behaviorTag',
    'masteryWeight',
    'usedHint',
    'topicMastery',
    'topicStatus',
    'createdAt',
  ];

  const rows = bundle.answerLogs.map((log) => {
    const sess = sessionById.get(log.sessionId);
    const mast = masteryByKey.get(`${log.userId}_${log.topicId}`);
    return [
      log.sessionId,
      log.userId,
      sess?.studentName ?? mast?.studentName ?? '',
      sess?.className ?? mast?.className ?? '',
      log.topicId,
      sess?.examId ?? '',
      sess?.sessionType ?? '',
      sess?.accuracyRate ?? '',
      sess?.masteryScore ?? '',
      sess?.learnerState ?? '',
      sess?.rapidGuessCount ?? '',
      sess?.avgTimeSec ?? '',
      sess?.totalTimeSec ?? '',
      log.questionId,
      log.selectedAnswer,
      log.correctAnswer,
      log.isCorrect,
      log.timeSpentSec,
      log.gapFromPreviousSec ?? 0,
      log.answerChanges,
      log.hesitationLevel,
      log.behaviorTag,
      log.masteryWeight,
      log.usedHint ?? false,
      mast?.mastery ?? '',
      mast?.status ?? '',
      log.createdAtIso ?? sess?.createdAtIso ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export function downloadUtf8Csv(filename: string, csvContent: string): void {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
