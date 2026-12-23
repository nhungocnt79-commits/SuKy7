import type {
  CompletedQuizResult,
  FirestoreHesitationVi,
  HesitationLevel,
  LearnerStateCode,
  LearnerStateLabel,
  Question,
  QuestionBehaviorTag,
  QuizAnswerRecord,
  QuizBehaviorAnalytics,
} from '../types';

export const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function formatDurationVi(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins} phút ${secs} giây`;
}

export function formatClockSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface QuestionBehaviorEvaluation {
  behaviorTag: QuestionBehaviorTag;
  masteryWeight: number;
  questionHesitationVi: FirestoreHesitationVi;
  hesitationLevel: HesitationLevel;
}

/**
 * Requirement 1: Strict per-question behavior classification matrix combining
 * `isCorrect`, `timeSpentSec`, and `answerChanges`.
 */
export function evaluateQuestionBehavior(
  isCorrect: boolean,
  timeSpentSec: number,
  answerChanges: number
): QuestionBehaviorEvaluation {
  const safeTime = Math.max(0, Number(timeSpentSec) || 0);
  const safeChanges = Math.max(0, Math.round(Number(answerChanges) || 0));

  if (isCorrect) {
    if (safeTime <= 5) {
      return {
        behaviorTag: 'Nghi ngờ đoán mò trúng',
        masteryWeight: 0.4,
        questionHesitationVi: 'Đoán mò',
        hesitationLevel: 'guessing',
      };
    }
    if (safeTime > 5 && safeTime <= 40 && safeChanges === 0) {
      return {
        behaviorTag: 'Vững kiến thức & Tự tin',
        masteryWeight: 1.0,
        questionHesitationVi: 'Thấp',
        hesitationLevel: 'confident',
      };
    }
    return {
      behaviorTag: 'Đúng nhưng phân vân',
      masteryWeight: 0.7,
      questionHesitationVi: 'Cao',
      hesitationLevel: 'high',
    };
  }

  // isCorrect === false -> masteryWeight ALWAYS 0
  if (safeTime <= 5) {
    return {
      behaviorTag: 'Làm ẩu / Chọn bừa',
      masteryWeight: 0,
      questionHesitationVi: 'Đoán mò',
      hesitationLevel: 'guessing',
    };
  }
  if (safeTime > 5 && safeChanges === 0) {
    return {
      behaviorTag: 'Ngộ nhận kiến thức',
      masteryWeight: 0,
      questionHesitationVi: 'Thấp',
      hesitationLevel: 'confident',
    };
  }
  return {
    behaviorTag: 'Hổng kiến thức & Lúng túng',
    masteryWeight: 0,
    questionHesitationVi: 'Cao',
    hesitationLevel: 'high',
  };
}

/**
 * Backfill / normalize a QuizAnswerRecord (helpful for older localStorage records).
 */
export function normalizeAnswerRecord(rec: QuizAnswerRecord): QuizAnswerRecord {
  const evalRes = evaluateQuestionBehavior(
    rec.isCorrect,
    rec.timeSpentSeconds,
    rec.answerChanges
  );
  return {
    ...rec,
    behaviorTag: evalRes.behaviorTag,
    masteryWeight: evalRes.masteryWeight,
    questionHesitationVi: evalRes.questionHesitationVi,
    hesitationLevel: evalRes.hesitationLevel,
  };
}

/**
 * Requirement 2: Weighted update for topic mastery_profiles across multiple attempts
 * (70% latest session masteryScore + 30% previous topic mastery).
 */
export function computeWeightedTopicMastery(
  previousMastery: number,
  latestSessionMasteryScore: number,
  hasPriorAttempt: boolean
): number {
  const clampedNew = Math.max(0, Math.min(100, Math.round(latestSessionMasteryScore)));
  if (!hasPriorAttempt || previousMastery <= 0) {
    return clampedNew;
  }
  const clampedPrev = Math.max(0, Math.min(100, Math.round(previousMastery)));
  return Math.max(0, Math.min(100, Math.round(0.7 * clampedNew + 0.3 * clampedPrev)));
}

/**
 * Requirement 2 & 3: Compute `accuracyRate`, `masteryScore` (strictly <= accuracyRate),
 * `rapidGuessCount`, `avgTimeSec`, and prioritized `learnerState` diagnosis.
 */
export function analyzeQuizBehavior(
  rawRecords: QuizAnswerRecord[],
  questions: Question[],
  totalDurationSecondsInput?: number
): QuizBehaviorAnalytics {
  const records = rawRecords.map(normalizeAnswerRecord);
  const count = Math.max(1, records.length);

  const sumQuestionTime = records.reduce(
    (acc, r) => acc + Math.max(1, r.timeSpentSeconds),
    0
  );
  const totalDurationSeconds = Math.max(
    sumQuestionTime,
    Math.round(totalDurationSecondsInput ?? sumQuestionTime)
  );
  const avgTimeSec = Number((sumQuestionTime / count).toFixed(1));
  const averageTimePerQuestion = Math.round(sumQuestionTime / count);

  const nonZeroGaps = records.slice(1).map((r) => Math.max(1, r.gapFromPreviousSeconds));
  const averageGapSeconds =
    nonZeroGaps.length > 0
      ? Math.round(nonZeroGaps.reduce((a, b) => a + b, 0) / nonZeroGaps.length)
      : 0;

  const totalAnswerChanges = records.reduce((acc, r) => acc + r.answerChanges, 0);
  const avgAnswerChanges = Number((totalAnswerChanges / count).toFixed(2));
  const changedQuestionCount = records.filter((r) => r.answerChanges > 0).length;

  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracyRate = Math.round((correctCount / count) * 100);

  const totalMasteryWeight = records.reduce((acc, r) => acc + r.masteryWeight, 0);
  const rawMasteryScore = Math.round((totalMasteryWeight / count) * 100);
  // HARD CONSTRAINT: masteryScore can NEVER exceed accuracyRate
  const masteryScore = Math.max(0, Math.min(accuracyRate, rawMasteryScore));

  const rapidGuessCount = records.filter((r) => r.timeSpentSeconds <= 5).length;
  const rapidGuessRate = Number((rapidGuessCount / count).toFixed(3));

  let changedRightToWrongCount = 0;
  let changedWrongToRightCount = 0;
  let confidentCorrectCount = 0;
  let hesitantCorrectCount = 0;
  let luckyGuessCorrectCount = 0;
  let rapidGuessWrongCount = 0;
  let misconceptionWrongCount = 0;
  let knowledgeGapWrongCount = 0;

  records.forEach((rec) => {
    const q = questions.find((item) => item.id === rec.questionId);
    switch (rec.behaviorTag) {
      case 'Vững kiến thức & Tự tin':
        confidentCorrectCount += 1;
        break;
      case 'Đúng nhưng phân vân':
        hesitantCorrectCount += 1;
        break;
      case 'Nghi ngờ đoán mò trúng':
        luckyGuessCorrectCount += 1;
        break;
      case 'Làm ẩu / Chọn bừa':
        rapidGuessWrongCount += 1;
        break;
      case 'Ngộ nhận kiến thức':
        misconceptionWrongCount += 1;
        break;
      case 'Hổng kiến thức & Lúng túng':
        knowledgeGapWrongCount += 1;
        break;
    }

    if (q && rec.answerPath.length >= 2) {
      const firstChoice = rec.answerPath[0];
      const finalChoice = rec.answerPath[rec.answerPath.length - 1];
      if (firstChoice === q.correctIndex && finalChoice !== q.correctIndex) {
        changedRightToWrongCount += 1;
      } else if (firstChoice !== q.correctIndex && finalChoice === q.correctIndex) {
        changedWrongToRightCount += 1;
      }
    }
  });

  // Requirement 3: Strict Priority Order for learnerState
  let learnerStateCode: LearnerStateCode;
  let learnerState: LearnerStateLabel;
  let hesitationLabel: FirestoreHesitationVi;
  let verdictSummary: string;
  let masteryComment: string;
  let adaptiveActionTitle: string;
  let adaptiveActionDescription: string;
  let adaptiveActionDuration: string;

  if (rapidGuessRate >= 0.5 && accuracyRate < 60) {
    // Priority 1: Rapid Guessing / Careless (NEVER use "Tự tin")
    learnerStateCode = 'rapid_guessing';
    learnerState = 'Cảnh báo: Chọn bừa / Làm ẩu';
    hesitationLabel = 'Đoán mò';
    verdictSummary = `Chọn quá nhanh (${avgTimeSec}s/câu) · Đúng ${accuracyRate}%`;
    masteryComment = `Cảnh báo: Thời gian làm bài trung bình chỉ ${avgTimeSec} giây/câu (${rapidGuessCount}/${count} câu chọn trong ≤ 5 giây) và tỷ lệ đúng mới đạt ${accuracyRate}% (chỉ số nắm chắc thực chất ${masteryScore}%). Tốc độ chọn quá nhanh cho thấy bạn chưa kịp đọc kỹ mốc sự kiện và từ khóa lịch sử nên dễ chọn theo cảm tính.`;
    adaptiveActionTitle = 'Đọc kỹ mốc sự kiện & Làm chậm có gợi ý';
    adaptiveActionDescription =
      'Hãy quay lại đọc phần tóm tắt kiến thức cốt lõi, sau đó luyện tập chậm lại tối thiểu 10–15 giây mỗi câu và tận dụng nút gợi ý khi chưa chắc chắn.';
    adaptiveActionDuration = 'Khoảng 5–7 phút · Có hướng dẫn từng bước';
  } else if (accuracyRate < 60 && rapidGuessRate < 0.5 && avgAnswerChanges < 1) {
    // Priority 2: Misconception (decisive but wrong)
    learnerStateCode = 'misconception';
    learnerState = 'Ngộ nhận kiến thức (Hiểu nhầm)';
    hesitationLabel = 'Thấp';
    verdictSummary = `Chốt dứt khoát nhưng nhầm ${count - correctCount}/${count} câu`;
    masteryComment = `Bạn dành thời gian đọc đề và chốt đáp án khá dứt khoát (trung bình ${avgAnswerChanges} lần đổi/câu), nhưng tỷ lệ đúng chỉ đạt ${accuracyRate}% và chỉ số nắm chắc là ${masteryScore}%. Đây là dấu hiệu của ngộ nhận kiến thức — bạn đang nhớ nhầm hoặc hiểu sai bản chất sự kiện lịch sử.`;
    adaptiveActionTitle = 'Sửa lỗi hiểu nhầm tư duy lịch sử';
    adaptiveActionDescription =
      'Xem kỹ danh sách các câu ngộ nhận bên dưới để đối chiếu lý do mình chọn nhầm với giải thích chuẩn, rồi làm lại lượt ôn tập ngắn để ghi đè trí nhớ chính xác.';
    adaptiveActionDuration = 'Khoảng 5 phút · Sửa đúng chỗ hiểu nhầm';
  } else if (accuracyRate < 60) {
    // Priority 3: Knowledge Gap & Confusion
    learnerStateCode = 'knowledge_gap';
    learnerState = 'Hổng kiến thức & Lúng túng';
    hesitationLabel = 'Cao';
    verdictSummary = `Tỷ lệ đúng ${accuracyRate}% · Lúng túng & đổi đáp án nhiều`;
    masteryComment = `Tỷ lệ đúng mới đạt ${accuracyRate}% (chỉ số nắm chắc ${masteryScore}%) kèm số lần đổi đáp án cao (${totalAnswerChanges} lần) hoặc dừng lại suy nghĩ lâu. Điều này cho thấy phần kiến thức nền tảng của chủ đề này còn bị hổng và chưa có sự liên kết rõ ràng.`;
    adaptiveActionTitle = 'Chia nhỏ bài học & Ôn lại từ khóa / Sơ đồ tư duy';
    adaptiveActionDescription =
      'Không cần vội kiểm tra lại ngay — hãy ôn lại từng tiểu mục qua sơ đồ tư duy và ghi nhớ các mốc sự kiện trọng tâm trước khi làm lại 3 câu củng cố.';
    adaptiveActionDuration = 'Khoảng 6 phút · Ôn nền tảng trước khi làm lại';
  } else if (accuracyRate >= 80 && masteryScore >= 75 && rapidGuessRate < 0.3) {
    // Priority 5: Mastered & Confident (strictly gated)
    learnerStateCode = 'mastered_confident';
    learnerState = 'Vững kiến thức & Tự tin';
    hesitationLabel = 'Thấp';
    verdictSummary = `Đúng ${accuracyRate}% · Nắm chắc ${masteryScore}%`;
    masteryComment = `Xuất sắc! Bạn đạt tỷ lệ đúng ${accuracyRate}% và chỉ số nắm chắc thực chất ${masteryScore}% với nhịp làm bài đều đặn (${avgTimeSec} giây/câu, ${confidentCorrectCount}/${count} câu trả lời vững vàng). Bạn đã hiểu sâu bản chất sự kiện và sẵn sàng nâng cao tư duy lịch sử.`;
    adaptiveActionTitle = 'Sẵn sàng chuyển chủ đề mới hoặc thử thách Vận dụng cao';
    adaptiveActionDescription =
      'Bạn đã làm chủ kiến thức cốt lõi của bài học này. Hãy bước tiếp sang chủ đề kế tiếp trên lộ trình hoặc thử sức với bộ câu hỏi Vận dụng cao.';
    adaptiveActionDuration = 'Đã mở khóa chủ đề tiếp theo';
  } else {
    // Priority 4: Basic Understanding but Uncertain (accuracyRate >= 60 && (masteryScore < 75 || not meeting P5))
    learnerStateCode = 'basic_uncertain';
    learnerState = 'Nắm cơ bản nhưng chưa chắc chắn';
    hesitationLabel = rapidGuessCount > 0 && hesitantCorrectCount === 0 ? 'Đoán mò' : 'Cao';
    verdictSummary = `Đúng ${accuracyRate}% · Nắm chắc thực chất ${masteryScore}%`;
    masteryComment = `Bạn trả lời đúng ${accuracyRate}% số câu, nhưng chỉ số nắm chắc thực chất mới đạt ${masteryScore}% do vẫn có ${hesitantCorrectCount} câu làm đúng nhưng phân vân và ${luckyGuessCorrectCount} câu nghi ngờ đoán mò trúng. Hãy xem lại phần giải thích của những câu này để chuyển kiến thức từ "nhớ mơ hồ" sang "nắm vững thực sự".`;
    adaptiveActionTitle = 'Xem lại giải thích các câu phân vân & đoán mò trúng';
    adaptiveActionDescription =
      'Dù bạn đã chọn đúng đáp án cuối cùng, việc ôn nhanh lại lập luận lịch sử của các câu phân vân hoặc chọn quá nhanh sẽ giúp bạn không bị mất điểm khi gặp câu hỏi biến thể.';
    adaptiveActionDuration = 'Khoảng 4 phút · Củng cố độ chắc chắn';
  }

  // Hesitation score aligned with actual behavior (0..100)
  const highHesCount = records.filter((r) => r.questionHesitationVi === 'Cao').length;
  const guessRatioPenalty = rapidGuessRate * 50;
  const hesitationScore = Math.min(
    100,
    Math.max(
      0,
      Math.round((highHesCount / count) * 65 + Math.min(35, avgAnswerChanges * 20) + guessRatioPenalty)
    )
  );

  // Actionable, accurate insights without ever falsely praising guessing
  const insights: string[] = [];

  if (rapidGuessCount > 0) {
    insights.push(
      `Có ${rapidGuessCount}/${count} câu bạn chốt đáp án trong ≤ 5 giây (${luckyGuessCorrectCount} câu nghi ngờ đoán mò trúng, ${rapidGuessWrongCount} câu làm ẩu / chọn bừa). Hãy đọc trọn vẹn câu hỏi ít nhất 8–10 giây trước khi chọn.`
    );
  }

  if (misconceptionWrongCount > 0) {
    insights.push(
      `Phát hiện ${misconceptionWrongCount} câu "Ngộ nhận kiến thức" (suy nghĩ trên 5 giây, không đổi đáp án nhưng sai) — cần đối chiếu lại giải thích để sửa hiểu nhầm.`
    );
  }

  if (knowledgeGapWrongCount > 0) {
    insights.push(
      `Có ${knowledgeGapWrongCount} câu "Hổng kiến thức & Lúng túng" (đổi đáp án nhiều lần vẫn sai), cho thấy cần ôn lại sơ đồ tư duy của tiểu mục liên quan.`
    );
  }

  if (hesitantCorrectCount > 0) {
    insights.push(
      `Trong ${correctCount} câu đúng, có ${hesitantCorrectCount} câu bạn trả lời đúng nhưng vẫn phân vân (trọng số nắm chắc 0.7) — xem lại giải thích để nhớ dứt khoát hơn.`
    );
  }

  if (changedRightToWrongCount > 0) {
    insights.push(
      `Có ${changedRightToWrongCount} câu bạn chọn đúng ngay lần đầu nhưng lại đổi sang đáp án sai.`
    );
  }
  if (changedWrongToRightCount > 0) {
    insights.push(
      `Có ${changedWrongToRightCount} câu việc kiểm tra lại đã giúp bạn sửa từ sai sang đúng.`
    );
  }

  const slowest = [...records].sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)[0];
  if (slowest && slowest.timeSpentSeconds > 5) {
    const idx = records.findIndex((r) => r.questionId === slowest.questionId) + 1;
    const q = questions.find((item) => item.id === slowest.questionId);
    insights.push(
      `Câu suy nghĩ lâu nhất là Câu ${idx} (${q?.subTopic || 'Nội dung bài'}): ${formatDurationVi(
        slowest.timeSpentSeconds
      )}${slowest.answerChanges > 0 ? `, đổi đáp án ${slowest.answerChanges} lần` : ''}.`
    );
  }

  return {
    totalDurationSeconds,
    averageTimePerQuestion,
    avgTimeSec,
    averageGapSeconds,
    totalAnswerChanges,
    avgAnswerChanges,
    changedQuestionCount,
    changedRightToWrongCount,
    changedWrongToRightCount,
    rapidGuessCount,
    rapidGuessRate,
    accuracyRate,
    masteryScore,
    confidentCorrectCount,
    hesitantCorrectCount,
    luckyGuessCorrectCount,
    rapidGuessWrongCount,
    misconceptionWrongCount,
    knowledgeGapWrongCount,
    hesitationScore,
    confidenceScore: masteryScore,
    hesitationLabel,
    learnerState,
    learnerStateCode,
    verdictCode: learnerStateCode,
    verdictTitle: learnerState,
    verdictSummary,
    masteryComment,
    adaptiveActionTitle,
    adaptiveActionDescription,
    adaptiveActionDuration,
    insights,
  };
}

/**
 * Normalize historical CompletedQuizResult loaded from localStorage so older records
 * immediately obey the new strict evaluation matrix & never show broken "100% Tự tin".
 */
export function normalizeCompletedQuizResult(
  result: CompletedQuizResult,
  questions: Question[]
): CompletedQuizResult {
  const normalizedRecords = (result.records || []).map(normalizeAnswerRecord);
  const analytics = analyzeQuizBehavior(
    normalizedRecords,
    questions,
    result.totalDurationSeconds
  );
  return {
    ...result,
    accuracyRate: analytics.accuracyRate,
    masteryScore: analytics.masteryScore,
    learnerState: analytics.learnerState,
    records: normalizedRecords,
    analytics,
  };
}

export function createSeedQuizHistoryForStudent(
  studentId: string,
  questions: Question[]
): CompletedQuizResult[] {
  if (studentId !== 'ND03') return [];

  const rawSample: Array<{
    questionId: string;
    selectedIndex: number;
    isCorrect: boolean;
    timeSpentSeconds: number;
    gapFromPreviousSeconds: number;
    answerChanges: number;
    answerPath: number[];
    usedHint: boolean;
  }> = [
    {
      questionId: 'CH_005',
      selectedIndex: 0,
      isCorrect: true,
      timeSpentSeconds: 11,
      gapFromPreviousSeconds: 0,
      answerChanges: 0,
      answerPath: [0],
      usedHint: false,
    },
    {
      questionId: 'CH_003',
      selectedIndex: 2,
      isCorrect: true,
      timeSpentSeconds: 14,
      gapFromPreviousSeconds: 5,
      answerChanges: 0,
      answerPath: [2],
      usedHint: false,
    },
    {
      questionId: 'CH_006',
      selectedIndex: 1,
      isCorrect: true,
      timeSpentSeconds: 26,
      gapFromPreviousSeconds: 9,
      answerChanges: 1,
      answerPath: [0, 1],
      usedHint: false,
    },
    {
      questionId: 'CH_008',
      selectedIndex: 1,
      isCorrect: true,
      timeSpentSeconds: 31,
      gapFromPreviousSeconds: 11,
      answerChanges: 1,
      answerPath: [2, 1],
      usedHint: true,
    },
    {
      questionId: 'CH_009',
      selectedIndex: 2,
      isCorrect: false,
      timeSpentSeconds: 44,
      gapFromPreviousSeconds: 14,
      answerChanges: 2,
      answerPath: [1, 0, 2],
      usedHint: true,
    },
  ];

  const sampleRecords: QuizAnswerRecord[] = rawSample.map((item) => {
    const ev = evaluateQuestionBehavior(
      item.isCorrect,
      item.timeSpentSeconds,
      item.answerChanges
    );
    return {
      ...item,
      hesitationLevel: ev.hesitationLevel,
      questionHesitationVi: ev.questionHesitationVi,
      behaviorTag: ev.behaviorTag,
      masteryWeight: ev.masteryWeight,
    };
  });

  const analytics = analyzeQuizBehavior(sampleRecords, questions, 165);

  return [
    {
      id: 'QR-SEED-ND03-CD02',
      topicId: 'CD02',
      topicTitle: 'Các cuộc phát kiến địa lí',
      topicNumber: 2,
      mode: 'practice',
      correctCount: 4,
      totalCount: 5,
      accuracyRate: analytics.accuracyRate,
      masteryScore: analytics.masteryScore,
      learnerState: analytics.learnerState,
      durationMinutes: 3,
      totalDurationSeconds: 165,
      previousMastery: 55,
      newMastery: computeWeightedTopicMastery(55, analytics.masteryScore, true),
      weakSubTopic: 'Hệ quả của các cuộc phát kiến',
      weakCount: 1,
      records: sampleRecords,
      analytics,
      syncedAt: '19:42',
      completedDateLabel: 'Hôm qua · 19:42',
    },
  ];
}
