import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AppShell, type NavItem } from './components/AppShell';
import { LoginView } from './components/LoginView';
import { CompetencyView } from './components/student/CompetencyView';
import { LessonStudyView } from './components/student/LessonStudyView';
import { MaterialsView } from './components/student/MaterialsView';
import { OfflineRecoveryView } from './components/student/OfflineRecoveryView';
import { PracticeView } from './components/student/PracticeView';
import { ResultView } from './components/student/ResultView';
import { StudentChartsView } from './components/student/StudentChartsView';
import { StudentPathView } from './components/student/StudentPathView';
import { TopicDetailView } from './components/student/TopicDetailView';
import { FirebaseAnalyticsExportModal } from './components/teacher/FirebaseAnalyticsExportModal';
import { TeacherCompetencyChartsView } from './components/teacher/TeacherCompetencyChartsView';
import { TeacherQuestionBankView } from './components/teacher/TeacherQuestionBankView';
import { TeacherReportView } from './components/teacher/TeacherReportView';
import { TeacherUsersView, type FirebaseSeedUiState } from './components/teacher/TeacherUsersView';
import {
  INITIAL_EXAMS,
  INITIAL_QUESTIONS,
  LEARNING_MATERIALS,
  LESSON_TOPICS,
} from './data/curriculum';
import {
  createInitialProgressForStudent,
  INITIAL_ACCOUNTS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  STUDENT_PROFILES,
} from './data/users';
import {
  batchUpsertAccountsToFirestore,
  deleteAccountFromFirestore,
  deleteQuestionFromFirestore,
  ensureAnonymousAuth,
  getFriendlyFirebaseError,
  saveQuizSubmissionToFirestore,
  seedInitialDataToFirestore,
  subscribeToMasteryProfiles,
  subscribeToQuestions,
  subscribeToSessions,
  subscribeToStudentMasteryProfiles,
  subscribeToStudentSessions,
  subscribeToUsers,
  upsertAccountToFirestore,
  upsertMasteryProfileToFirestore,
  upsertQuestionToFirestore,
} from './services/firestoreService';
import {
  analyzeQuizBehavior,
  computeWeightedTopicMastery,
  createSeedQuizHistoryForStudent,
  evaluateQuestionBehavior,
  normalizeCompletedQuizResult,
} from './utils/quizAnalytics';
import type {
  Account,
  ActiveQuizDraft,
  CompanionMessage,
  CompletedQuizResult,
  FirestoreMasteryProfileRecord,
  FirestoreSessionRecord,
  LearnerStateLabel,
  MaterialItem,
  NotificationItem,
  Question,
  QuizAnswerRecord,
  StudentPerformanceProfile,
  TopicProgressState,
  UserRole,
} from './types';

type StudentSubView = 'none' | 'topic-detail' | 'study' | 'practice' | 'result' | 'offline';

const STORAGE_KEYS = {
  PROGRESS_BY_STUDENT: 'suky7_progress_by_student_v3',
  DRAFT_BY_STUDENT: 'suky7_quiz_draft_by_student_v4',
  QUIZ_HISTORY_BY_STUDENT: 'suky7_quiz_history_by_student_v4',
  QUESTIONS: 'suky7_questions_v3',
  MATERIALS: 'suky7_materials_v4',
  ACCOUNTS: 'suky7_accounts_v3',
  MESSAGES: 'suky7_messages_v3',
};

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  // Authentication & Role State
  const [session, setSession] = useState<{ role: UserRole; account: Account } | null>(null);

  // Persistent App Data (101 CSDL accounts, Question Bank, Materials, Per-student Progress)
  const [accounts, setAccounts] = useState<Account[]>(() =>
    safeReadStorage(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS)
  );
  const [questions, setQuestions] = useState<Question[]>(() =>
    safeReadStorage(STORAGE_KEYS.QUESTIONS, INITIAL_QUESTIONS)
  );
  const [materials, setMaterials] = useState<MaterialItem[]>(() =>
    safeReadStorage(STORAGE_KEYS.MATERIALS, LEARNING_MATERIALS)
  );
  const [progressByStudent, setProgressByStudent] = useState<
    Record<string, Record<string, TopicProgressState>>
  >(() =>
    safeReadStorage(STORAGE_KEYS.PROGRESS_BY_STUDENT, {
      ND03: createInitialProgressForStudent('ND03'),
    })
  );
  const [draftsByStudent, setDraftsByStudent] = useState<
    Record<string, ActiveQuizDraft | null>
  >(() => safeReadStorage(STORAGE_KEYS.DRAFT_BY_STUDENT, {}));
  const [quizHistoryByStudent, setQuizHistoryByStudent] = useState<
    Record<string, CompletedQuizResult[]>
  >(() =>
    safeReadStorage(STORAGE_KEYS.QUIZ_HISTORY_BY_STUDENT, {
      ND03: createSeedQuizHistoryForStudent('ND03', INITIAL_QUESTIONS),
    })
  );
  const [messages, setMessages] = useState<CompanionMessage[]>(() =>
    safeReadStorage(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [profiles] = useState<Record<string, StudentPerformanceProfile>>(STUDENT_PROFILES);

  // Navigation State per Role
  const [activeTab, setActiveTab] = useState<string>('path');
  const [studentSubView, setStudentSubView] = useState<StudentSubView>('none');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('CD02');

  const [lastResult, setLastResult] = useState<CompletedQuizResult | null>(null);
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // Firebase real-time state & Admin/Teacher controls
  const [remoteSessions, setRemoteSessions] = useState<FirestoreSessionRecord[]>([]);
  const [remoteMasteryProfiles, setRemoteMasteryProfiles] = useState<
    FirestoreMasteryProfileRecord[]
  >([]);
  const [firebaseSyncError, setFirebaseSyncError] = useState<string>('');
  const [analyticsExportOpen, setAnalyticsExportOpen] = useState<boolean>(false);
  const [seedState, setSeedState] = useState<FirebaseSeedUiState>({
    status: 'idle',
    message: '',
    completed: 0,
    total: 0,
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 3600);
  };

  // Sync changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS_BY_STUDENT, JSON.stringify(progressByStudent));
    } catch {}
  }, [progressByStudent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DRAFT_BY_STUDENT, JSON.stringify(draftsByStudent));
    } catch {}
  }, [draftsByStudent]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.QUIZ_HISTORY_BY_STUDENT,
        JSON.stringify(quizHistoryByStudent)
      );
    } catch {}
  }, [quizHistoryByStudent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.QUESTIONS, JSON.stringify(questions));
    } catch {}
  }, [questions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MATERIALS, JSON.stringify(materials));
    } catch {}
  }, [materials]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
    } catch {}
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));
    } catch {}
  }, [messages]);

  // Listen to native browser offline/online events
  useEffect(() => {
    const handleOffline = () => {
      setIsOfflineSimulated(true);
      if (session?.role === 'student') {
        setStudentSubView('offline');
      }
    };
    const handleOnline = () => {
      setIsOfflineSimulated(false);
      setFirebaseSyncError('');
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [session?.role]);

  // Real-time Firestore `onSnapshot` subscriptions with clean unsubscribe
  useEffect(() => {
    if (!session) return;

    let cancelled = false;
    const unsubscribers: Array<() => void> = [];

    const startListeners = async () => {
      try {
        await ensureAnonymousAuth();
        if (cancelled) return;

        const handleSyncError = (msg: string) => {
          if (!cancelled) {
            setFirebaseSyncError(msg);
          }
        };

        // Sync live question bank for all roles
        unsubscribers.push(
          subscribeToQuestions((remoteQuestions) => {
            if (!cancelled && remoteQuestions.length > 0) {
              setQuestions(remoteQuestions);
              setFirebaseSyncError('');
            }
          }, handleSyncError)
        );

        // Role-scoped real-time Firestore listeners (strict isolation for Students!)
        if (session.role === 'student') {
          const myUserId = session.account.id;
          unsubscribers.push(
            subscribeToStudentMasteryProfiles(
              myUserId,
              (myDocs) => {
                if (cancelled) return;
                setRemoteMasteryProfiles(myDocs);
                setFirebaseSyncError('');

                if (myDocs.length > 0) {
                  setProgressByStudent((prev) => {
                    const base =
                      prev[myUserId] || createInitialProgressForStudent(myUserId);
                    const nextMap = { ...base };
                    myDocs.forEach((docItem) => {
                      if (!docItem.topicId) return;
                      const existing = nextMap[docItem.topicId];
                      nextMap[docItem.topicId] = {
                        topicId: docItem.topicId,
                        status: docItem.status,
                        completedParts: Math.max(
                          existing?.completedParts ?? 0,
                          docItem.completedParts
                        ),
                        mastery: Number(
                          docItem.mastery ?? docItem.masteryScore ?? existing?.mastery ?? 0
                        ),
                        accuracyRate:
                          docItem.accuracyRate > 0 ? docItem.accuracyRate : existing?.accuracyRate,
                        learnerState:
                          (docItem.learnerState as LearnerStateLabel) || existing?.learnerState,
                        rapidGuessCount: docItem.rapidGuessCount ?? existing?.rapidGuessCount,
                        avgTimeSec: docItem.avgTimeSec ?? existing?.avgTimeSec,
                        lastSavedAt: docItem.lastSavedAt || existing?.lastSavedAt || '',
                        weakSubTopic: docItem.weakSubTopic ?? existing?.weakSubTopic,
                      };
                    });
                    return { ...prev, [myUserId]: nextMap };
                  });
                }
              },
              handleSyncError
            )
          );

          unsubscribers.push(
            subscribeToStudentSessions(
              myUserId,
              (mySessions) => {
                if (!cancelled) {
                  setRemoteSessions(mySessions);
                  setFirebaseSyncError('');
                }
              },
              handleSyncError
            )
          );
        } else {
          // Teacher & Admin real-time subscriptions to ALL `users`, `mastery_profiles`, and `sessions`
          unsubscribers.push(
            subscribeToMasteryProfiles((remoteList) => {
              if (!cancelled) {
                setRemoteMasteryProfiles(remoteList);
                setFirebaseSyncError('');
              }
            }, handleSyncError)
          );

          unsubscribers.push(
            subscribeToUsers((remoteUsers) => {
              if (!cancelled && remoteUsers.length > 0) {
                setAccounts(remoteUsers);
                setFirebaseSyncError('');
              }
            }, handleSyncError)
          );

          unsubscribers.push(
            subscribeToSessions((liveSess) => {
              if (!cancelled) {
                setRemoteSessions(liveSess);
                setFirebaseSyncError('');
              }
            }, handleSyncError)
          );
        }
      } catch (error) {
        if (!cancelled) {
          setFirebaseSyncError(getFriendlyFirebaseError(error));
        }
      }
    };

    void startListeners();

    return () => {
      cancelled = true;
      unsubscribers.forEach((unsub) => {
        try {
          unsub();
        } catch {}
      });
    };
  }, [session?.role, session?.account.id]);

  // Active student's isolated progress & quiz draft
  const activeStudentId = session?.role === 'student' ? session.account.id : 'ND03';
  const currentStudentProgress = useMemo<Record<string, TopicProgressState>>(
    () => progressByStudent[activeStudentId] || createInitialProgressForStudent(activeStudentId),
    [progressByStudent, activeStudentId]
  );
  const currentQuizDraft = draftsByStudent[activeStudentId] || null;
  const currentStudentQuizHistory = useMemo<CompletedQuizResult[]>(() => {
    const rawList =
      quizHistoryByStudent[activeStudentId] ??
      createSeedQuizHistoryForStudent(activeStudentId, questions);
    return rawList.map((item) => normalizeCompletedQuizResult(item, questions));
  }, [quizHistoryByStudent, activeStudentId, questions]);

  const setCurrentQuizDraft = (draft: ActiveQuizDraft | null) => {
    setDraftsByStudent((prev) => ({
      ...prev,
      [activeStudentId]: draft,
    }));
  };

  // Merge local progress + real-time Firestore `mastery_profiles` & `sessions` into Teacher/Admin class profiles
  const liveProfiles = useMemo<Record<string, StudentPerformanceProfile>>(() => {
    const merged: Record<string, StudentPerformanceProfile> = {};
    Object.entries(profiles).forEach(([id, prof]) => {
      merged[id] = {
        ...prof,
        topicMastery: { ...prof.topicMastery },
        levelScores: { ...prof.levelScores },
      };
    });

    // 1. Merge local per-student progress
    Object.entries(progressByStudent).forEach(([studentId, map]) => {
      const base = merged[studentId];
      if (!base) return;
      const assessedEntries = LESSON_TOPICS.map((t) => map[t.id]).filter(
        (item): item is TopicProgressState => Boolean(item && (item.mastery > 0 || item.learnerState))
      );
      const completedCount = LESSON_TOPICS.filter((t) => map[t.id]?.status === 'completed').length;
      const avg =
        assessedEntries.length > 0
          ? Math.round(
              assessedEntries.reduce((a, b) => a + b.mastery, 0) / assessedEntries.length
            )
          : base.overallMastery;
      const weakEntry = LESSON_TOPICS.map((t) => map[t.id]?.weakSubTopic).find(Boolean);
      const latestWithState = assessedEntries.find((item) => Boolean(item.learnerState));
      const topicMastery: Record<string, number> = { ...base.topicMastery };
      LESSON_TOPICS.forEach((t) => {
        if (map[t.id] && (map[t.id].mastery > 0 || map[t.id].learnerState)) {
          topicMastery[t.id] = map[t.id].mastery;
        }
      });

      merged[studentId] = {
        ...base,
        overallMastery: avg,
        latestAccuracyRate: latestWithState?.accuracyRate ?? base.latestAccuracyRate,
        latestLearnerState: latestWithState?.learnerState ?? base.latestLearnerState,
        latestRapidGuessCount: latestWithState?.rapidGuessCount ?? base.latestRapidGuessCount,
        latestAvgTimeSec: latestWithState?.avgTimeSec ?? base.latestAvgTimeSec,
        completedLessons: completedCount,
        suggestedReviewTopic: weakEntry || base.suggestedReviewTopic,
        topicMastery,
      };
    });

    // 2. Merge real-time Firestore `mastery_profiles` (trusting latest weighted mastery, NOT Math.max)
    const remoteByStudent = new Map<string, FirestoreMasteryProfileRecord[]>();
    remoteMasteryProfiles.forEach((rec) => {
      if (!rec.userId) return;
      const list = remoteByStudent.get(rec.userId) || [];
      list.push(rec);
      remoteByStudent.set(rec.userId, list);
    });

    remoteByStudent.forEach((records, studentId) => {
      const base = merged[studentId] || {
        studentId,
        className: records[0]?.className || '7A',
        overallMastery: 0,
        completedLessons: 0,
        totalLessons: LESSON_TOPICS.length,
        weeklyMinutes: 20,
        streakDays: 1,
        levelScores: { nhanBiet: 70, thongHieu: 65, vanDung: 55 },
        suggestedReviewTopic: 'Xã hội phong kiến Tây Âu',
        topicMastery: { CD01: 0, CD02: 0, CD03: 0, CD04: 0, CD05: 0 },
        recentActivity: [],
      };

      const sortedRecs = [...records].sort((a, b) =>
        (b.updatedAtIso || '').localeCompare(a.updatedAtIso || '')
      );
      const topicMastery: Record<string, number> = { ...base.topicMastery };
      let latestWeak = base.suggestedReviewTopic;

      sortedRecs.forEach((r) => {
        if (r.topicId) {
          topicMastery[r.topicId] = Number(r.mastery ?? r.masteryScore ?? 0);
        }
        if (r.weakSubTopic && latestWeak === base.suggestedReviewTopic) {
          latestWeak = r.weakSubTopic;
        }
      });

      const newestRec = sortedRecs.find((r) => Boolean(r.learnerState)) || sortedRecs[0];
      const remoteCompleted = sortedRecs.filter((r) => r.status === 'completed').length;
      const assessedScores = Object.values(topicMastery).filter((v) => v > 0);
      const computedAvg =
        assessedScores.length > 0
          ? Math.round(assessedScores.reduce((a, b) => a + b, 0) / assessedScores.length)
          : sortedRecs.length > 0
          ? Number(sortedRecs[0].mastery ?? 0)
          : base.overallMastery;

      merged[studentId] = {
        ...base,
        overallMastery: computedAvg,
        latestAccuracyRate:
          newestRec && newestRec.accuracyRate > 0
            ? newestRec.accuracyRate
            : base.latestAccuracyRate,
        latestLearnerState:
          (newestRec?.learnerState as LearnerStateLabel) || base.latestLearnerState,
        latestRapidGuessCount: newestRec?.rapidGuessCount ?? base.latestRapidGuessCount,
        latestAvgTimeSec: newestRec?.avgTimeSec ?? base.latestAvgTimeSec,
        completedLessons: remoteCompleted,
        suggestedReviewTopic: latestWeak,
        topicMastery,
        levelScores: {
          nhanBiet: Math.min(100, Math.round(computedAvg + 8)),
          thongHieu: computedAvg,
          vanDung: Math.max(0, Math.round(computedAvg - 10)),
        },
      };
    });

    // 3. Reflect real-time `sessions` (newest first from Firestore query) for immediate behavior alerts
    const seenSessionStudent = new Set<string>();
    remoteSessions.forEach((sess) => {
      const target = merged[sess.userId];
      if (!target) return;
      const addedMin = Math.max(1, Math.round((sess.totalTimeSec || 60) / 60));
      target.weeklyMinutes = Math.max(target.weeklyMinutes, addedMin + 15);
      if (!seenSessionStudent.has(sess.userId)) {
        seenSessionStudent.add(sess.userId);
        if (sess.learnerState) {
          target.latestLearnerState = sess.learnerState as LearnerStateLabel;
        }
        target.latestAccuracyRate = sess.accuracyRate;
        target.latestRapidGuessCount = sess.rapidGuessCount;
        target.latestAvgTimeSec = sess.avgTimeSec;
      }
    });

    return merged;
  }, [profiles, progressByStudent, remoteMasteryProfiles, remoteSessions]);

  // Login & Logout handlers (clear remote caches on account switch to guarantee isolation)
  const handleLogin = (role: UserRole, account: Account) => {
    setRemoteMasteryProfiles([]);
    setRemoteSessions([]);
    setFirebaseSyncError('');
    if (role === 'student' && !progressByStudent[account.id]) {
      setProgressByStudent((prev) => ({
        ...prev,
        [account.id]: createInitialProgressForStudent(account.id),
      }));
    }
    setSession({ role, account });
    setStudentSubView('none');
    setIsOfflineSimulated(false);
    if (role === 'student') {
      setActiveTab('path');
    } else {
      setActiveTab('report');
    }
  };

  const handleLogout = () => {
    setSession(null);
    setRemoteMasteryProfiles([]);
    setRemoteSessions([]);
    setStudentSubView('none');
    setIsOfflineSimulated(false);
  };

  // Build adaptive question list for a topic
  const createQuizDraft = (
    topicId: string,
    mode: 'practice' | 'review' | 'challenge',
    weakSubTopic?: string,
    guidedSlowMode = false
  ): ActiveQuizDraft => {
    const topicQuestions = questions.filter((q) => q.topicId === topicId);
    let selected: Question[] = [];

    if (mode === 'review') {
      const targeted = weakSubTopic
        ? topicQuestions.filter((q) =>
            q.subTopic.toLowerCase().includes(weakSubTopic.toLowerCase())
          )
        : [];
      const fallback = topicQuestions.filter((q) => !targeted.includes(q));
      selected = [...targeted, ...fallback].slice(0, 3);
    } else if (mode === 'challenge') {
      const levelPriority = { 'Vận dụng': 1, 'Thông hiểu': 2, 'Nhận biết': 3 };
      selected = [...topicQuestions]
        .sort((a, b) => levelPriority[a.cognitiveLevel] - levelPriority[b.cognitiveLevel])
        .slice(0, 5);
    } else {
      const levelOrder = { 'Nhận biết': 1, 'Thông hiểu': 2, 'Vận dụng': 3 };
      selected = [...topicQuestions]
        .sort((a, b) => levelOrder[a.cognitiveLevel] - levelOrder[b.cognitiveLevel])
        .slice(0, 5);
    }

    if (selected.length === 0) {
      selected = questions.slice(0, 3);
    }

    return {
      topicId,
      mode,
      guidedSlowMode,
      reviewSubTopic: weakSubTopic,
      questionIds: selected.map((q) => q.id),
      currentIndex: 0,
      answers: {},
      answerChanges: {},
      answerPaths: {},
      questionTimeSeconds: {},
      questionGapSeconds: {},
      usedHints: {},
      startedAt: Date.now(),
      savedAt: formatCurrentTime(),
    };
  };

  const handleOpenTopic = (topicId: string) => {
    setSelectedTopicId(topicId);
    setStudentSubView('topic-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartStudy = (topicId: string) => {
    setSelectedTopicId(topicId);
    setStudentSubView('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPractice = (
    topicId: string,
    mode: 'practice' | 'review' | 'challenge' = 'practice',
    weakSubTopic?: string,
    guidedSlowMode = false
  ) => {
    setSelectedTopicId(topicId);
    if (
      !guidedSlowMode &&
      currentQuizDraft &&
      currentQuizDraft.topicId === topicId &&
      currentQuizDraft.mode === mode &&
      currentQuizDraft.currentIndex < currentQuizDraft.questionIds.length
    ) {
      setStudentSubView('practice');
    } else {
      const nextDraft = createQuizDraft(topicId, mode, weakSubTopic, guidedSlowMode);
      setCurrentQuizDraft(nextDraft);
      setStudentSubView('practice');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSavePartProgress = (topicId: string, completedParts: number) => {
    const nowStr = formatCurrentTime();
    const existingMap =
      progressByStudent[activeStudentId] || createInitialProgressForStudent(activeStudentId);
    const current = existingMap[topicId] || {
      topicId,
      status: 'in_progress' as const,
      completedParts: 0,
      mastery: 0,
      lastSavedAt: nowStr,
    };
    const nextProgress: TopicProgressState = {
      ...current,
      status: current.status === 'locked' ? 'in_progress' : current.status,
      completedParts: Math.max(current.completedParts, completedParts),
      lastSavedAt: nowStr,
    };

    setProgressByStudent((prev) => {
      const studentMap = prev[activeStudentId] || createInitialProgressForStudent(activeStudentId);
      return {
        ...prev,
        [activeStudentId]: {
          ...studentMap,
          [topicId]: nextProgress,
        },
      };
    });

    if (session?.role === 'student') {
      const topic = LESSON_TOPICS.find((t) => t.id === topicId);
      if (topic) {
        void upsertMasteryProfileToFirestore({
          account: session.account,
          topic,
          progress: nextProgress,
        }).then((res) => {
          if (!res.ok && res.error) {
            setFirebaseSyncError(res.error);
          }
        });
      }
    }
  };

  const handleFinishQuiz = (finalDraft: ActiveQuizDraft) => {
    const topic = LESSON_TOPICS.find((t) => t.id === finalDraft.topicId) || LESSON_TOPICS[1];
    const records: QuizAnswerRecord[] = finalDraft.questionIds.map((qId, idx) => {
      const q = questions.find((item) => item.id === qId);
      const selectedIndex = finalDraft.answers[qId] ?? 0;
      const isCorrect = q ? selectedIndex === q.correctIndex : false;
      const timeSpentSeconds = Math.max(1, finalDraft.questionTimeSeconds?.[qId] ?? 10);
      const gapFromPreviousSeconds =
        idx === 0 ? 0 : Math.max(1, finalDraft.questionGapSeconds?.[qId] ?? 4);
      const answerChanges = finalDraft.answerChanges?.[qId] ?? 0;
      const answerPath =
        finalDraft.answerPaths?.[qId]?.length
          ? finalDraft.answerPaths[qId]
          : [selectedIndex];
      const usedHint = Boolean(finalDraft.usedHints?.[qId]);
      const behaviorEval = evaluateQuestionBehavior(isCorrect, timeSpentSeconds, answerChanges);

      return {
        questionId: qId,
        selectedIndex,
        isCorrect,
        timeSpentSeconds,
        gapFromPreviousSeconds,
        answerChanges,
        answerPath,
        usedHint,
        hesitationLevel: behaviorEval.hesitationLevel,
        questionHesitationVi: behaviorEval.questionHesitationVi,
        behaviorTag: behaviorEval.behaviorTag,
        masteryWeight: behaviorEval.masteryWeight,
      };
    });

    const correctCount = records.filter((r) => r.isCorrect).length;
    const totalCount = records.length;
    const wrongRecords = records.filter((r) => !r.isCorrect);
    const uncertainRecords = records.filter(
      (r) =>
        r.behaviorTag === 'Đúng nhưng phân vân' || r.behaviorTag === 'Nghi ngờ đoán mò trúng'
    );
    const focusRecord = wrongRecords[0] || uncertainRecords[0];
    const focusQ = focusRecord
      ? questions.find((q) => q.id === focusRecord.questionId)
      : undefined;

    const sumActiveSeconds = records.reduce(
      (sum, r) => sum + r.timeSpentSeconds + r.gapFromPreviousSeconds,
      0
    );
    const wallSeconds = Math.max(1, Math.round((Date.now() - finalDraft.startedAt) / 1000));
    const totalDurationSeconds =
      wallSeconds <= sumActiveSeconds * 3 ? Math.max(sumActiveSeconds, wallSeconds) : sumActiveSeconds;
    const elapsedMin = Math.max(1, Math.round(totalDurationSeconds / 60));
    const syncedAt = formatCurrentTime();
    const analytics = analyzeQuizBehavior(records, questions, totalDurationSeconds);

    // Requirement 2: Weighted update (70% latest masteryScore + 30% previous topic mastery)
    const currentProgress = currentStudentProgress[topic.id];
    const previousTopicMastery = currentProgress?.mastery ?? 0;
    const hasPriorAttempt =
      previousTopicMastery > 0 ||
      currentStudentQuizHistory.some((h) => h.topicId === topic.id);
    const computedNewMastery = computeWeightedTopicMastery(
      previousTopicMastery,
      analytics.masteryScore,
      hasPriorAttempt
    );

    const result: CompletedQuizResult = {
      id: `QR-${Date.now()}`,
      topicId: topic.id,
      topicTitle: topic.title,
      topicNumber: topic.number,
      mode: finalDraft.mode,
      correctCount,
      totalCount,
      accuracyRate: analytics.accuracyRate,
      masteryScore: analytics.masteryScore,
      learnerState: analytics.learnerState,
      durationMinutes: elapsedMin,
      totalDurationSeconds: analytics.totalDurationSeconds,
      previousMastery: previousTopicMastery,
      newMastery: computedNewMastery,
      weakSubTopic: focusQ?.subTopic,
      weakCount: wrongRecords.length,
      records,
      analytics,
      syncedAt,
      completedDateLabel: `Hôm nay · ${syncedAt}`,
    };

    const shouldComplete =
      analytics.learnerStateCode === 'mastered_confident' ||
      (computedNewMastery >= 80 && analytics.masteryScore >= 75);
    const updatedTopicProgress: TopicProgressState = {
      topicId: topic.id,
      status: shouldComplete ? 'completed' : 'in_progress',
      completedParts: Math.max(currentProgress?.completedParts ?? 0, topic.parts.length),
      mastery: computedNewMastery,
      accuracyRate: analytics.accuracyRate,
      learnerState: analytics.learnerState,
      rapidGuessCount: analytics.rapidGuessCount,
      avgTimeSec: analytics.avgTimeSec,
      lastSavedAt: syncedAt,
      weakSubTopic: focusQ?.subTopic,
    };

    setProgressByStudent((prev) => {
      const studentMap = {
        ...(prev[activeStudentId] || createInitialProgressForStudent(activeStudentId)),
      };
      studentMap[topic.id] = updatedTopicProgress;
      if (computedNewMastery >= 75 && analytics.masteryScore >= 60) {
        const nextTopic = LESSON_TOPICS.find((t) => t.number === topic.number + 1);
        if (nextTopic && studentMap[nextTopic.id]?.status === 'locked') {
          studentMap[nextTopic.id] = {
            ...studentMap[nextTopic.id],
            status: 'in_progress',
          };
        }
      }
      return { ...prev, [activeStudentId]: studentMap };
    });

    setQuizHistoryByStudent((prev) => {
      const existing =
        prev[activeStudentId] ?? createSeedQuizHistoryForStudent(activeStudentId, questions);
      return {
        ...prev,
        [activeStudentId]: [result, ...existing].slice(0, 20),
      };
    });

    // Real-time persistence to Firestore: `sessions`, `answer_logs`, and `mastery_profiles`
    if (session?.role === 'student') {
      void saveQuizSubmissionToFirestore({
        account: session.account,
        topic,
        result,
        questions,
        updatedTopicProgress,
        examId: `EX_${topic.id}`,
      }).then((res) => {
        if (res.ok) {
          setFirebaseSyncError('');
          showToast('Đã đồng bộ kết quả & nhật ký làm bài lên Firebase!');
        } else if (res.error) {
          setFirebaseSyncError(res.error);
          showToast('Đã lưu cục bộ — chưa đồng bộ được lên Firebase (kiểm tra mạng/quyền).');
        }
      });
    }

    setLastResult(result);
    setCurrentQuizDraft(null);
    setStudentSubView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOfflineMode = () => {
    setIsOfflineSimulated(true);
    if (!currentQuizDraft) {
      const sampleDraft = createQuizDraft('CD02', 'practice');
      sampleDraft.currentIndex = Math.min(2, Math.max(0, sampleDraft.questionIds.length - 1));
      if (sampleDraft.questionIds[0]) sampleDraft.answers[sampleDraft.questionIds[0]] = 0;
      if (sampleDraft.questionIds[1]) sampleDraft.answers[sampleDraft.questionIds[1]] = 2;
      setCurrentQuizDraft(sampleDraft);
      setSelectedTopicId('CD02');
    }
    setStudentSubView('offline');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReconnectFromOffline = () => {
    setIsOfflineSimulated(false);
    setStudentSubView(currentQuizDraft ? 'practice' : 'none');
    showToast('Đã kết nối lại và đồng bộ tiến trình học tập!');
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Account CRUD & CSV Import handlers (synced to Firestore `users`)
  const handleAddAccount = (newAcc: Account) => {
    setAccounts((prev) => [newAcc, ...prev]);
    showToast(`Đã thêm tài khoản ${newAcc.fullName}`);
    void upsertAccountToFirestore(newAcc).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  const handleUpdateAccount = (updated: Account) => {
    setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    if (session?.account.id === updated.id) {
      setSession({ ...session, account: updated });
    }
    showToast(`Đã cập nhật tài khoản ${updated.fullName}`);
    void upsertAccountToFirestore(updated).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  const handleDeleteAccount = (accountId: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    showToast(`Đã xóa tài khoản ${accountId}`);
    void deleteAccountFromFirestore(accountId).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  const handleImportAccounts = (imported: Account[]) => {
    setAccounts((prev) => {
      const byUsername = new Map<string, Account>();
      prev.forEach((a) => byUsername.set(a.username.toLowerCase(), a));
      imported.forEach((a) => byUsername.set(a.username.toLowerCase(), a));
      return Array.from(byUsername.values());
    });
    showToast(`Đã nhập và đồng bộ ${imported.length} tài khoản từ CSV`);
    void batchUpsertAccountsToFirestore(imported).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  // Question CRUD handlers (synced to Firestore `questions`)
  const handleAddQuestion = (newQ: Question) => {
    setQuestions((prev) => [newQ, ...prev]);
    showToast(`Đã lưu câu hỏi ${newQ.id} vào ngân hàng`);
    void upsertQuestionToFirestore(newQ).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  const handleUpdateQuestion = (updatedQ: Question) => {
    setQuestions((prev) => prev.map((q) => (q.id === updatedQ.id ? updatedQ : q)));
    showToast(`Đã cập nhật câu hỏi ${updatedQ.id}`);
    void upsertQuestionToFirestore(updatedQ).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  const handleDeleteQuestion = (questionId: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    showToast(`Đã xóa câu hỏi ${questionId}`);
    void deleteQuestionFromFirestore(questionId).then((res) => {
      if (!res.ok && res.error) setFirebaseSyncError(res.error);
    });
  };

  // Admin 1-Click Seed Data to Firestore (`users`, `questions`, `exams`)
  const handleSeedFirebase = async () => {
    if (seedState.status === 'running') return;
    setSeedState({
      status: 'running',
      message: 'Đang khởi tạo kết nối và chuẩn bị lô dữ liệu gốc...',
      completed: 0,
      total: accounts.length + questions.length + INITIAL_EXAMS.length,
    });

    const res = await seedInitialDataToFirestore({
      accounts,
      questions,
      exams: INITIAL_EXAMS,
      onProgress: (p) => {
        setSeedState({
          status: 'running',
          message: p.stage,
          completed: p.completed,
          total: p.total,
        });
      },
    });

    if (res.ok) {
      setFirebaseSyncError('');
      setSeedState({
        status: 'success',
        message: `Đồng bộ hoàn tất! Đã ghi ${res.counts.users} tài khoản, ${res.counts.questions} câu hỏi và ${res.counts.exams} đề kiểm tra lên Firestore (không trùng lặp).`,
        completed: res.counts.total,
        total: res.counts.total,
      });
      showToast('Đã đồng bộ toàn bộ dữ liệu gốc lên Firebase!');
    } else {
      const errMsg = res.error || 'Không thể đồng bộ dữ liệu gốc lên Firebase.';
      setFirebaseSyncError(errMsg);
      setSeedState({
        status: 'error',
        message: errMsg,
        completed: 0,
        total: 0,
      });
      showToast('Đồng bộ Firebase gặp lỗi — vui lòng xem thông báo chi tiết.');
    }
  };

  // Materials add & update handlers
  const handleAddMaterial = (newMat: MaterialItem) => {
    setMaterials((prev) => [newMat, ...prev]);
    showToast(`Đã thêm học liệu ${newMat.id}`);
  };

  const handleUpdateMaterial = (updatedMat: MaterialItem) => {
    setMaterials((prev) => prev.map((m) => (m.id === updatedMat.id ? updatedMat : m)));
    showToast(`Đã cập nhật học liệu ${updatedMat.id}`);
  };

  const handleTeacherSendSupport = (studentId: string, content: string) => {
    const newMsg: CompanionMessage = {
      id: `MSG-${Date.now()}`,
      fromRole: 'teacher',
      fromName: session?.account.fullName || 'Cô Nguyễn Khánh Ngọc',
      toStudentId: studentId,
      content,
      createdAt: `Hôm nay · ${formatCurrentTime()}`,
      tag: 'Gợi ý ôn tập',
    };
    setMessages((prev) => [newMsg, ...prev]);
    setNotifications((prev) => [
      {
        id: `N-${Date.now()}`,
        title: 'Gợi ý ôn tập mới từ giáo viên',
        body: content,
        time: formatCurrentTime(),
        read: false,
        roleScope: 'student',
      },
      ...prev,
    ]);
    showToast('Đã gửi gợi ý ôn tập tới học sinh!');
  };

  // Render Login Screen if unauthenticated
  if (!session) {
    return <LoginView accounts={accounts} onLogin={handleLogin} />;
  }

  const { role, account } = session;
  const studentFirstName = account.fullName.split(' ').slice(-2).join(' ');
  const activeTopic =
    LESSON_TOPICS.find((t) => t.id === selectedTopicId) || LESSON_TOPICS[1];
  const activeTopicProgress =
    currentStudentProgress[activeTopic.id] ||
    createInitialProgressForStudent(activeStudentId)[activeTopic.id];

  const studentNav: NavItem[] = [
    { id: 'path', label: 'Lộ trình', sidebarLabel: 'Lộ trình học', icon: 'path' },
    { id: 'materials', label: 'Học liệu', sidebarLabel: 'Kho học liệu', icon: 'materials' },
    { id: 'competency', label: 'Năng lực', sidebarLabel: 'Năng lực & Ôn tập', icon: 'stats' },
    {
      id: 'student-charts',
      label: 'Biểu đồ',
      sidebarLabel: 'Biểu đồ năng lực của tôi',
      icon: 'charts',
    },
    { id: 'account', label: 'Thêm', sidebarLabel: 'Tài khoản', icon: 'more' },
  ];

  const teacherNav: NavItem[] = [
    { id: 'users', label: 'Người dùng', sidebarLabel: 'Người dùng', icon: 'users' },
    { id: 'questions', label: 'Câu hỏi', sidebarLabel: 'Ngân hàng câu hỏi', icon: 'questions' },
    { id: 'report', label: 'Báo cáo', sidebarLabel: 'Báo cáo lớp học', icon: 'stats' },
    {
      id: 'competency-charts',
      label: 'Biểu đồ',
      sidebarLabel: 'Biểu đồ năng lực học sinh',
      icon: 'charts',
    },
    { id: 'account', label: 'Thêm', sidebarLabel: 'Tài khoản', icon: 'more' },
  ];

  const teacherSidebarExtra: NavItem[] = [
    { id: 'curriculum-preview', label: 'Lộ trình học', icon: 'path' },
    { id: 'materials', label: 'Học liệu', icon: 'materials' },
  ];

  const isInStudentFlow = role === 'student' && studentSubView !== 'none';

  // Dynamic Header Copy
  let headerKicker = 'LỊCH SỬ 7 · HỌC KÌ I';
  let headerTitle = 'Lộ trình học';
  let headerSubtitle: string | undefined;

  if (role === 'student') {
    if (activeTab === 'materials') {
      headerKicker = 'HỌC THEO CÁCH CỦA BẠN';
      headerTitle = 'Kho học liệu';
    } else if (activeTab === 'competency') {
      headerKicker = 'MỖI NGÀY TIẾN BỘ MỘT CHÚT';
      headerTitle = 'Năng lực của tôi';
    } else if (activeTab === 'student-charts') {
      headerKicker = 'PHÂN TÍCH NĂNG LỰC CÁ NHÂN';
      headerTitle = 'Biểu đồ năng lực của tôi';
      headerSubtitle = 'Theo dõi chỉ số nắm chắc thực chất và tiến bộ qua từng lần làm bài.';
    } else if (activeTab === 'account') {
      headerKicker = 'KHÔNG GIAN HỌC SINH';
      headerTitle = 'Tài khoản';
    }
  } else {
    headerKicker =
      account.role === 'Admin' ? 'KHÔNG GIAN QUẢN TRỊ VIÊN' : 'KHÔNG GIAN GIÁO VIÊN';
    if (activeTab === 'report') {
      headerTitle = 'Báo cáo lớp học';
      headerSubtitle = 'Theo dõi tiến bộ, hỗ trợ đúng lúc.';
    } else if (activeTab === 'competency-charts') {
      headerTitle = 'Biểu đồ năng lực học sinh';
      headerSubtitle = 'Phân tích trực quan trạng thái hành vi và tiến bộ toàn khối theo thời gian thực.';
    } else if (activeTab === 'users') {
      headerTitle = 'Người dùng';
    } else if (activeTab === 'questions') {
      headerTitle = 'Ngân hàng câu hỏi';
    } else if (activeTab === 'materials') {
      headerTitle = 'Kho học liệu';
    } else if (activeTab === 'curriculum-preview') {
      headerTitle = 'Lộ trình học kì I';
    } else {
      headerTitle = 'Tài khoản';
    }
  }

  const studentMessages = messages.filter((m) => m.toStudentId === account.id);

  // Full-screen Focused Student Subviews (Screens 03, 04, 05, 06, 13)
  if (isInStudentFlow) {
    return (
      <div className="min-h-screen bg-[#F8F7F2] px-4 sm:px-6 lg:px-8 py-4">
        {studentSubView === 'topic-detail' && (
          <TopicDetailView
            topic={activeTopic}
            progress={activeTopicProgress}
            questionCount={questions.filter((q) => q.topicId === activeTopic.id).length}
            onBack={() => setStudentSubView('none')}
            onStartStudy={() => handleStartStudy(activeTopic.id)}
            onStartPractice={() => handleStartPractice(activeTopic.id, 'practice')}
            onStartReview={() =>
              handleStartPractice(activeTopic.id, 'review', activeTopicProgress.weakSubTopic)
            }
          />
        )}

        {studentSubView === 'study' && (
          <LessonStudyView
            topic={activeTopic}
            initialPartIndex={Math.min(
              activeTopicProgress.completedParts > 0 ? activeTopicProgress.completedParts - 1 : 0,
              activeTopic.parts.length - 1
            )}
            lastSavedAt={activeTopicProgress.lastSavedAt}
            onBack={() => setStudentSubView('topic-detail')}
            onSavePartProgress={(parts) => handleSavePartProgress(activeTopic.id, parts)}
            onGoToPractice={() => handleStartPractice(activeTopic.id, 'practice')}
            onGoToReview={() =>
              handleStartPractice(activeTopic.id, 'review', activeTopicProgress.weakSubTopic)
            }
          />
        )}

        {studentSubView === 'practice' && currentQuizDraft && (
          <PracticeView
            topic={activeTopic}
            draft={currentQuizDraft}
            questions={questions}
            onBack={() => setStudentSubView('topic-detail')}
            onUpdateDraft={(next) => setCurrentQuizDraft(next)}
            onFinishQuiz={handleFinishQuiz}
            onSimulateOffline={handleOpenOfflineMode}
          />
        )}

        {studentSubView === 'result' && lastResult && (
          <ResultView
            studentFirstName={studentFirstName}
            topic={activeTopic}
            result={lastResult}
            questions={questions}
            onBack={() => setStudentSubView('topic-detail')}
            onStartStudyTheory={(tid) => handleStartStudy(tid)}
            onStartGuidedSlowReview={(tid, weak) => handleStartPractice(tid, 'review', weak, true)}
            onStartTargetedReview={(tid, weak) => handleStartPractice(tid, 'review', weak, false)}
            onStartChallengeMode={(tid) => handleStartPractice(tid, 'challenge')}
            onOpenMaterials={() => {
              setStudentSubView('none');
              setActiveTab('materials');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onReturnToPath={() => {
              setStudentSubView('none');
              setActiveTab('path');
            }}
          />
        )}

        {studentSubView === 'offline' && currentQuizDraft && (
          <OfflineRecoveryView
            topic={
              LESSON_TOPICS.find((t) => t.id === currentQuizDraft.topicId) || activeTopic
            }
            draft={currentQuizDraft}
            onBack={() => {
              setIsOfflineSimulated(false);
              setStudentSubView('none');
            }}
            onResumeQuiz={() => setStudentSubView('practice')}
            onReconnect={handleReconnectFromOffline}
          />
        )}

        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-6 right-4 lg:right-6 z-50 rounded-2xl bg-[#173B30] text-white px-4 py-3 text-sm font-medium shadow-lg inline-flex items-center gap-2 max-w-md"
          >
            <CheckCircle2 className="w-4 h-4 text-[#E0C88B] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <AppShell
        role={role}
        account={account}
        activeTab={activeTab}
        headerKicker={headerKicker}
        headerTitle={headerTitle}
        headerSubtitle={headerSubtitle}
        navItems={role === 'teacher' ? teacherNav : studentNav}
        sidebarExtraItems={role === 'teacher' ? teacherSidebarExtra : []}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setStudentSubView('none');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLogout={handleLogout}
        notifications={notifications}
        onMarkAllRead={handleMarkAllRead}
        isOfflineSimulated={isOfflineSimulated}
        onToggleOffline={role === 'student' ? handleOpenOfflineMode : undefined}
      >
        {/* STUDENT VIEWS */}
        {role === 'student' && activeTab === 'path' && (
          <StudentPathView
            studentFirstName={studentFirstName}
            progressMap={currentStudentProgress}
            messages={studentMessages}
            onOpenTopic={handleOpenTopic}
            onContinueActive={handleOpenTopic}
          />
        )}

        {role === 'student' && activeTab === 'materials' && (
          <MaterialsView materials={materials} onOpenTopic={handleOpenTopic} />
        )}

        {role === 'student' && activeTab === 'competency' && (
          <CompetencyView
            progressMap={currentStudentProgress}
            quizHistory={currentStudentQuizHistory}
            questions={questions}
            onStartReview={(tid, weak) => handleStartPractice(tid, 'review', weak)}
            onOpenTopic={handleOpenTopic}
            onOpenCharts={() => {
              setActiveTab('student-charts');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {role === 'student' && activeTab === 'student-charts' && (() => {
          const ownRemoteSessions = remoteSessions.filter((s) => s.userId === account.id);
          const remoteSessIds = new Set(ownRemoteSessions.map((s) => s.sessionId));
          const localRealSessions: FirestoreSessionRecord[] = (
            quizHistoryByStudent[account.id] || []
          )
            .filter((item) => !item.id.startsWith('QR-SEED-') && !remoteSessIds.has(item.id))
            .map((item) => ({
              sessionId: item.id,
              userId: account.id,
              studentName: account.fullName,
              className: account.className || '7A',
              topicId: item.topicId,
              examId: `EX_${item.topicId}`,
              sessionType:
                item.mode === 'review' ? 'review' : item.mode === 'challenge' ? 'exam' : 'practice',
              score: item.analytics.accuracyRate,
              accuracyRate: item.analytics.accuracyRate,
              masteryScore: item.analytics.masteryScore,
              learnerState: item.analytics.learnerState,
              rapidGuessCount: item.analytics.rapidGuessCount,
              avgTimeSec: item.analytics.avgTimeSec,
              totalQuestions: item.totalCount,
              correctCount: item.correctCount,
              totalTimeSec: item.analytics.totalDurationSeconds,
              averageGapSec: item.analytics.averageGapSeconds,
              totalAnswerChanges: item.analytics.totalAnswerChanges,
              hesitationLevel: item.analytics.hesitationLabel,
              confidenceScore: item.analytics.masteryScore,
              verdictTitle: item.analytics.learnerState,
              createdAtIso: new Date(
                Number(item.id.replace('QR-', '')) || Date.now()
              ).toISOString(),
            }));

          const ownRemoteProfiles = remoteMasteryProfiles.filter((m) => m.userId === account.id);
          const remoteTopicIds = new Set(ownRemoteProfiles.map((m) => m.topicId));
          const localRealProfiles: FirestoreMasteryProfileRecord[] = Object.values(
            progressByStudent[account.id] || {}
          )
            .filter((p) => Boolean(p.learnerState) && !remoteTopicIds.has(p.topicId))
            .map((p) => {
              const topic = LESSON_TOPICS.find((t) => t.id === p.topicId);
              return {
                id: `${account.id}_${p.topicId}`,
                userId: account.id,
                studentName: account.fullName,
                className: account.className || '7A',
                topicId: p.topicId,
                topicTitle: topic?.title || p.topicId,
                status: p.status,
                completedParts: p.completedParts,
                mastery: p.mastery,
                masteryScore: p.mastery,
                accuracyRate: p.accuracyRate ?? p.mastery,
                learnerState: p.learnerState || '',
                rapidGuessCount: p.rapidGuessCount ?? 0,
                avgTimeSec: p.avgTimeSec ?? 0,
                weakSubTopic: p.weakSubTopic ?? null,
                lastSavedAt: p.lastSavedAt,
              };
            });

          return (
            <StudentChartsView
              account={account}
              masteryProfiles={[...ownRemoteProfiles, ...localRealProfiles]}
              sessions={[...ownRemoteSessions, ...localRealSessions]}
              firebaseError={firebaseSyncError}
              onStartPractice={() => {
                setActiveTab('path');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          );
        })()}

        {role === 'student' && activeTab === 'account' && (
          <AccountView
            role="student"
            account={account}
            onNavigate={(tab) => setActiveTab(tab)}
            onLogout={handleLogout}
            onOpenOfflineDemo={handleOpenOfflineMode}
          />
        )}

        {/* TEACHER & ADMIN VIEWS */}
        {role === 'teacher' && activeTab === 'report' && (
          <TeacherReportView
            isAdmin={account.role === 'Admin'}
            accounts={accounts}
            profiles={liveProfiles}
            liveSessions={remoteSessions}
            firebaseError={firebaseSyncError}
            onSendSupportSuggestion={handleTeacherSendSupport}
            onSeedFirebase={handleSeedFirebase}
            seedState={seedState}
            onOpenAnalyticsExport={() => setAnalyticsExportOpen(true)}
          />
        )}

        {role === 'teacher' && activeTab === 'competency-charts' && (
          <TeacherCompetencyChartsView
            accounts={accounts}
            masteryProfiles={remoteMasteryProfiles}
            sessions={remoteSessions}
            firebaseError={firebaseSyncError}
          />
        )}

        {role === 'teacher' && activeTab === 'users' && (
          <TeacherUsersView
            currentUserId={account.id}
            isAdmin={account.role === 'Admin'}
            accounts={accounts}
            onAddAccount={handleAddAccount}
            onUpdateAccount={handleUpdateAccount}
            onDeleteAccount={handleDeleteAccount}
            onImportAccounts={handleImportAccounts}
            onSeedFirebase={handleSeedFirebase}
            seedState={seedState}
            onOpenAnalyticsExport={() => setAnalyticsExportOpen(true)}
          />
        )}

        {role === 'teacher' && activeTab === 'questions' && (
          <TeacherQuestionBankView
            questions={questions}
            onAddQuestion={handleAddQuestion}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
          />
        )}

        {role === 'teacher' && activeTab === 'materials' && (
          <MaterialsView
            materials={materials}
            canManage={true}
            onAddMaterial={handleAddMaterial}
            onUpdateMaterial={handleUpdateMaterial}
          />
        )}

        {role === 'teacher' && activeTab === 'curriculum-preview' && (
          <div className="space-y-4 max-w-3xl">
            <div className="rounded-2xl bg-[#F1E8D8] p-4 text-sm text-[#4A3E24]">
              Chế độ xem trước lộ trình chương trình <strong>Lịch sử lớp 7 · Học kì I</strong> dành
              cho giáo viên.
            </div>
            <div className="space-y-3">
              {LESSON_TOPICS.map((topic) => (
                <div
                  key={topic.id}
                  className="rounded-[22px] bg-white border border-[#EAE4D6] p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-bold text-[#705E38] uppercase">
                      Chương {topic.chapterNumber} · Bài {topic.number} ({topic.code})
                    </p>
                    <h3 className="text-lg font-bold text-[#173B30] mt-0.5">{topic.title}</h3>
                    <p className="text-sm text-[#5E6862] mt-1">{topic.description}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#135A46] shrink-0 whitespace-nowrap">
                    {topic.parts.length} phần ·{' '}
                    {questions.filter((q) => q.topicId === topic.id).length} câu hỏi
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {role === 'teacher' && activeTab === 'account' && (
          <AccountView
            role="teacher"
            account={account}
            onNavigate={(tab) => setActiveTab(tab)}
            onLogout={handleLogout}
          />
        )}
      </AppShell>

      {/* Firestore Analytics CSV Export Modal (QTV & GV) */}
      <FirebaseAnalyticsExportModal
        isOpen={analyticsExportOpen}
        onClose={() => setAnalyticsExportOpen(false)}
      />

      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-2xl bg-[#173B30] text-white px-4 py-3 text-sm font-medium shadow-lg inline-flex items-center gap-2 max-w-md"
        >
          <CheckCircle2 className="w-4 h-4 text-[#E0C88B] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
