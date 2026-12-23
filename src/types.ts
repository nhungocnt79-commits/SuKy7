export type UserRole = 'student' | 'teacher';

export type AccountRoleLabel = 'GiaoVien' | 'Admin' | 'HocSinh';

export interface Account {
  id: string; // MaND e.g. ND01
  username: string; // TenDangNhap
  fullName: string; // HoTen
  email: string;
  role: AccountRoleLabel;
  className?: string; // e.g. 7A, 7B
  status: 'HoatDong' | 'TamKhoa';
  createdAt: string;
}

export type CognitiveLevel = 'Nhận biết' | 'Thông hiểu' | 'Vận dụng';

export interface HistoricalMilestone {
  year: string;
  event: string;
}

export interface LessonPart {
  id: string;
  partNumber: number;
  readMinutes: number;
  title: string;
  milestonesTitle?: string;
  milestones?: HistoricalMilestone[];
  sectionHeading: string;
  body: string;
  quickNoteTitle: string;
  quickNote: string;
  vnConnection?: string;
}

export interface Question {
  id: string; // CH_001
  topicId: string; // CD01
  topicCode: string;
  topicName: string;
  cognitiveLevel: CognitiveLevel;
  subTopic: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface LessonTopic {
  id: string; // CD01
  code: string; // CD01
  number: number; // 1, 2, 3...
  chapterNumber: number;
  chapterTitle: string;
  title: string;
  shortTitle: string;
  description: string;
  estimatedMinutes: number;
  objectives: string[];
  parts: LessonPart[];
}

export interface MaterialDocumentSection {
  heading: string;
  paragraphs: string[];
}

export interface MaterialItem {
  id: string; // HL01
  type: 'Tóm tắt' | 'Sơ đồ tư duy' | 'Hệ thống kiến thức';
  filterKey: 'summary' | 'mindmap' | 'system';
  topicId: string;
  lessonLabel: string;
  title: string;
  durationLabel: string;
  externalUrl?: string;
  externalUrlLabel?: string;
  documentFileUrl?: string;
  documentSections?: MaterialDocumentSection[];
  summaryPoints: string[];
  mindMapBranches?: {
    title: string;
    items: string[];
  }[];
  vnHeritageNote?: string;
}

export type HesitationLevel = 'confident' | 'moderate' | 'high' | 'guessing';

export type QuestionBehaviorTag =
  | 'Nghi ngờ đoán mò trúng'
  | 'Vững kiến thức & Tự tin'
  | 'Đúng nhưng phân vân'
  | 'Làm ẩu / Chọn bừa'
  | 'Ngộ nhận kiến thức'
  | 'Hổng kiến thức & Lúng túng';

export type FirestoreHesitationVi = 'Thấp' | 'Trung bình' | 'Cao' | 'Đoán mò';

export type LearnerStateCode =
  | 'rapid_guessing'
  | 'misconception'
  | 'knowledge_gap'
  | 'basic_uncertain'
  | 'mastered_confident';

export type LearnerStateLabel =
  | 'Cảnh báo: Chọn bừa / Làm ẩu'
  | 'Ngộ nhận kiến thức (Hiểu nhầm)'
  | 'Hổng kiến thức & Lúng túng'
  | 'Nắm cơ bản nhưng chưa chắc chắn'
  | 'Vững kiến thức & Tự tin';

export type MasteryVerdictCode = LearnerStateCode;

export interface QuizAnswerRecord {
  questionId: string;
  selectedIndex: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
  gapFromPreviousSeconds: number;
  answerChanges: number;
  answerPath: number[];
  usedHint: boolean;
  hesitationLevel: HesitationLevel;
  questionHesitationVi: FirestoreHesitationVi;
  behaviorTag: QuestionBehaviorTag;
  masteryWeight: number;
}

export interface ActiveQuizDraft {
  topicId: string;
  mode: 'practice' | 'review' | 'challenge';
  guidedSlowMode?: boolean;
  reviewSubTopic?: string;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, number>;
  answerChanges: Record<string, number>;
  answerPaths: Record<string, number[]>;
  questionTimeSeconds: Record<string, number>;
  questionGapSeconds: Record<string, number>;
  usedHints: Record<string, boolean>;
  lastCheckedAt?: number;
  startedAt: number;
  savedAt: string;
}

export interface QuizBehaviorAnalytics {
  totalDurationSeconds: number;
  averageTimePerQuestion: number;
  avgTimeSec: number;
  averageGapSeconds: number;
  totalAnswerChanges: number;
  avgAnswerChanges: number;
  changedQuestionCount: number;
  changedRightToWrongCount: number;
  changedWrongToRightCount: number;
  rapidGuessCount: number;
  rapidGuessRate: number;
  accuracyRate: number; // 0..100
  masteryScore: number; // 0..100, strictly <= accuracyRate
  confidentCorrectCount: number;
  hesitantCorrectCount: number;
  luckyGuessCorrectCount: number;
  rapidGuessWrongCount: number;
  misconceptionWrongCount: number;
  knowledgeGapWrongCount: number;
  hesitationScore: number; // 0..100
  confidenceScore: number; // aligned with genuine masteryScore (0..100)
  hesitationLabel: FirestoreHesitationVi;
  learnerState: LearnerStateLabel;
  learnerStateCode: LearnerStateCode;
  verdictCode: MasteryVerdictCode;
  verdictTitle: string;
  verdictSummary: string;
  masteryComment: string;
  adaptiveActionTitle: string;
  adaptiveActionDescription: string;
  adaptiveActionDuration: string;
  insights: string[];
}

export interface CompletedQuizResult {
  id: string;
  topicId: string;
  topicTitle: string;
  topicNumber: number;
  mode: 'practice' | 'review' | 'challenge';
  correctCount: number;
  totalCount: number;
  accuracyRate: number;
  masteryScore: number;
  learnerState: LearnerStateLabel;
  durationMinutes: number;
  totalDurationSeconds: number;
  previousMastery: number;
  newMastery: number;
  weakSubTopic?: string;
  weakCount: number;
  records: QuizAnswerRecord[];
  analytics: QuizBehaviorAnalytics;
  syncedAt: string;
  completedDateLabel: string;
}

export interface TopicProgressState {
  topicId: string;
  status: 'completed' | 'in_progress' | 'locked';
  completedParts: number; // 0..3
  mastery: number; // 0..100
  accuracyRate?: number;
  learnerState?: LearnerStateLabel;
  rapidGuessCount?: number;
  avgTimeSec?: number;
  lastSavedAt: string;
  weakSubTopic?: string;
}

export interface StudentPerformanceProfile {
  studentId: string;
  className: string;
  overallMastery: number;
  latestAccuracyRate?: number;
  latestLearnerState?: LearnerStateLabel;
  latestRapidGuessCount?: number;
  latestAvgTimeSec?: number;
  completedLessons: number;
  totalLessons: number;
  weeklyMinutes: number;
  streakDays: number;
  levelScores: {
    nhanBiet: number;
    thongHieu: number;
    vanDung: number;
  };
  suggestedReviewTopic: string;
  topicMastery: Record<string, number>;
  recentActivity: {
    id: string;
    date: string;
    title: string;
    scoreLabel: string;
    delta: string;
  }[];
}

export interface CompanionMessage {
  id: string;
  fromRole: 'teacher';
  fromName: string;
  toStudentId: string;
  content: string;
  createdAt: string;
  tag: 'Gợi ý ôn tập';
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  roleScope: UserRole | 'all';
}

export interface ExamItem {
  id: string;
  code: string;
  title: string;
  topicId: string;
  semester: string;
  examType: 'practice' | 'review' | 'midterm' | 'final';
  durationMinutes: number;
  questionIds: string[];
  description: string;
}

export interface FirestoreSessionRecord {
  sessionId: string;
  userId: string;
  studentName: string;
  className: string;
  topicId: string;
  examId: string;
  sessionType: 'practice' | 'review' | 'exam';
  score: number;
  accuracyRate: number;
  masteryScore: number;
  learnerState: LearnerStateLabel | string;
  rapidGuessCount: number;
  avgTimeSec: number;
  totalQuestions: number;
  correctCount: number;
  totalTimeSec: number;
  averageGapSec?: number;
  totalAnswerChanges?: number;
  hesitationLevel?: FirestoreHesitationVi;
  confidenceScore?: number;
  verdictTitle?: string;
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface FirestoreAnswerLogRecord {
  logId?: string;
  sessionId: string;
  userId: string;
  questionId: string;
  topicId: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  timeSpentSec: number;
  gapFromPreviousSec?: number;
  answerChanges: number;
  hesitationLevel: FirestoreHesitationVi;
  behaviorTag: QuestionBehaviorTag | string;
  masteryWeight: number;
  usedHint?: boolean;
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface FirestoreMasteryProfileRecord {
  id: string;
  userId: string;
  studentName: string;
  className: string;
  topicId: string;
  topicTitle: string;
  status: 'completed' | 'in_progress' | 'locked';
  completedParts: number;
  mastery: number;
  masteryScore: number;
  accuracyRate: number;
  learnerState: LearnerStateLabel | string;
  rapidGuessCount: number;
  avgTimeSec: number;
  weakSubTopic: string | null;
  lastSavedAt: string;
  updatedAt?: unknown;
  updatedAtIso?: string;
}

