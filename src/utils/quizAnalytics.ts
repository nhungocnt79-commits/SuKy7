import type {
  CompletedQuizResult,
  HesitationLevel,
  MasteryVerdictCode,
  Question,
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

export function classifyQuestionHesitation(
  timeSpentSeconds: number,
  answerChanges: number,
  usedHint: boolean
): HesitationLevel {
  if (answerChanges >= 2 || timeSpentSeconds >= 40 || (answerChanges === 1 && timeSpentSeconds >= 28)) {
    return 'high';
  }
  if (answerChanges === 1 || timeSpentSeconds >= 20 || usedHint) {
    return 'moderate';
  }
  return 'confident';
}

export function analyzeQuizBehavior(
  records: QuizAnswerRecord[],
  questions: Question[],
  totalDurationSecondsInput?: number
): QuizBehaviorAnalytics {
  const count = Math.max(1, records.length);
  const sumQuestionTime = records.reduce((acc, r) => acc + Math.max(1, r.timeSpentSeconds), 0);
  const totalDurationSeconds = Math.max(
    sumQuestionTime,
    Math.round(totalDurationSecondsInput ?? sumQuestionTime)
  );
  const averageTimePerQuestion = Math.round(sumQuestionTime / count);

  const nonZeroGaps = records.slice(1).map((r) => Math.max(1, r.gapFromPreviousSeconds));
  const averageGapSeconds =
    nonZeroGaps.length > 0
      ? Math.round(nonZeroGaps.reduce((a, b) => a + b, 0) / nonZeroGaps.length)
      : 0;

  const totalAnswerChanges = records.reduce((acc, r) => acc + r.answerChanges, 0);
  const changedQuestionCount = records.filter((r) => r.answerChanges > 0).length;

  let changedRightToWrongCount = 0;
  let changedWrongToRightCount = 0;
  let confidentCorrectCount = 0;
  let hesitantCorrectCount = 0;

  records.forEach((rec) => {
    const q = questions.find((item) => item.id === rec.questionId);
    if (rec.isCorrect) {
      if (rec.hesitationLevel === 'confident') {
        confidentCorrectCount += 1;
      } else {
        hesitantCorrectCount += 1;
      }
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

  // Composite hesitation score (0..100)
  const changePenalty = Math.min(48, (totalAnswerChanges / count) * 34);
  const slowCount = records.filter((r) => r.timeSpentSeconds >= 25).length;
  const verySlowCount = records.filter((r) => r.timeSpentSeconds >= 40).length;
  const timePenalty = Math.min(38, ((slowCount * 0.6 + verySlowCount * 0.8) / count) * 45);
  const hintCount = records.filter((r) => r.usedHint).length;
  const hintPenalty = Math.min(14, (hintCount / count) * 20);

  const hesitationScore = Math.min(100, Math.max(0, Math.round(changePenalty + timePenalty + hintPenalty)));
  const confidenceScore = 100 - hesitationScore;

  const hesitationLabel: QuizBehaviorAnalytics['hesitationLabel'] =
    hesitationScore <= 25
      ? 'Rất tự tin'
      : hesitationScore <= 55
      ? 'Phân vân nhẹ'
      : 'Phân vân nhiều';

  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy = Math.round((correctCount / count) * 100);

  let verdictCode: MasteryVerdictCode;
  let verdictTitle: string;
  let verdictSummary: string;
  let masteryComment: string;

  if (accuracy >= 80 && hesitationScore <= 25) {
    verdictCode = 'mastered_confident';
    verdictTitle = 'Thành thạo vững chắc';
    verdictSummary = 'Chính xác cao · Phản xạ dứt khoát';
    masteryComment =
      'Bạn nắm rất chắc bản chất kiến thức lịch sử của chủ đề này. Thời gian suy nghĩ giữa các câu đều đặn và hầu như không phải đổi đáp án, cho thấy khả năng ghi nhớ sự kiện và liên hệ nguyên nhân – hệ quả đã bền vững.';
  } else if (accuracy >= 75 && hesitationScore > 25) {
    verdictCode = 'correct_but_hesitant';
    verdictTitle = 'Nắm được kiến thức nhưng còn phân vân';
    verdictSummary = 'Đúng đa số câu · Còn lưỡng lự khi chốt đáp án';
    masteryComment =
      'Bạn đạt kết quả tốt nhưng vẫn tốn khá nhiều thời gian cân nhắc hoặc đổi đáp án nhiều lần ở một số câu. Kiến thức đã hình thành nhưng chưa thật sự phản xạ tự nhiên — nên xem nhanh sơ đồ tư duy để ghi nhớ dứt khoát hơn.';
  } else if (accuracy < 75 && hesitationScore <= 25 && averageTimePerQuestion <= 15) {
    verdictCode = 'fast_but_inaccurate';
    verdictTitle = 'Làm bài nhanh nhưng dễ nhầm chi tiết';
    verdictSummary = 'Ít phân vân · Cần đọc kĩ dữ kiện hơn';
    masteryComment =
      'Bạn chọn đáp án rất nhanh và ít khi đổi lựa chọn, nhưng tỷ lệ câu chưa đúng còn đáng lưu ý. Rất có thể bạn đang nhầm lẫn giữa các mốc thời gian hoặc đọc lướt từ khóa câu hỏi. Hãy chậm lại khoảng 10–15 giây để đối chiếu dữ kiện trước khi chốt đáp án.';
  } else if (accuracy >= 50) {
    verdictCode = 'developing_uncertain';
    verdictTitle = 'Đang hình thành kiến thức, còn lưỡng lự';
    verdictSummary = 'Cần củng cố các ý gây phân vân nhiều nhất';
    masteryComment =
      'Bạn đã nắm được phần kiến thức cơ bản nhưng còn phân vân rõ rệt ở những câu yêu cầu phân tích nguyên nhân hoặc hệ quả. Tập trung ôn lại đúng những tiểu mục có nhiều lần đổi đáp án sẽ giúp độ thành thạo tăng nhanh.';
  } else {
    verdictCode = 'needs_foundation';
    verdictTitle = 'Cần củng cố lại nền tảng kiến thức';
    verdictSummary = 'Mức độ phân vân và tỷ lệ nhầm còn cao';
    masteryComment =
      'Số lần phân vân và thời gian dừng lại ở từng câu cho thấy bạn chưa thật sự chắc chắn về các mốc sự kiện trọng tâm. Bạn nên đọc lại phần tóm tắt kiến thức hoặc sơ đồ tư duy rồi làm lại một lượt ôn tập ngắn 3 câu.';
  }

  // Actionable, specific insights
  const insights: string[] = [];

  // Slowest question insight
  const slowest = [...records].sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)[0];
  if (slowest) {
    const idx = records.findIndex((r) => r.questionId === slowest.questionId) + 1;
    const q = questions.find((item) => item.id === slowest.questionId);
    insights.push(
      `Câu mất nhiều thời gian suy nghĩ nhất là Câu ${idx} (${q?.subTopic || 'Nội dung bài'}): ${formatDurationVi(
        slowest.timeSpentSeconds
      )}${slowest.answerChanges > 0 ? `, đổi đáp án ${slowest.answerChanges} lần` : ''}.`
    );
  }

  // Answer change direction insights
  if (changedRightToWrongCount > 0) {
    insights.push(
      `Có ${changedRightToWrongCount} câu bạn chọn đúng ngay lần đầu nhưng lại đổi sang đáp án sai vì phân vân. Khi đã nắm ý chính, hãy tin vào lựa chọn đầu tiên sau khi đọc kĩ đề.`
    );
  }
  if (changedWrongToRightCount > 0) {
    insights.push(
      `Có ${changedWrongToRightCount} câu việc dừng lại suy nghĩ và đổi đáp án đã giúp bạn sửa từ sai sang đúng — thói quen kiểm tra lại rất hữu ích.`
    );
  }
  if (totalAnswerChanges === 0) {
    insights.push(
      'Bạn không đổi đáp án ở bất kỳ câu nào, thể hiện tâm lý làm bài khá dứt khoát.'
    );
  }

  // Inter-question pacing insight
  if (averageGapSeconds > 0) {
    insights.push(
      `Nhịp chuyển giữa các câu trung bình khoảng ${formatDurationVi(averageGapSeconds)}/chặng, tổng thời gian hoàn thành bài là ${formatDurationVi(totalDurationSeconds)}.`
    );
  }

  // Confident vs hesitant correct breakdown
  if (hesitantCorrectCount > 0 && correctCount > 0) {
    insights.push(
      `Trong ${correctCount} câu làm đúng, có ${confidentCorrectCount} câu trả lời tự tin và ${hesitantCorrectCount} câu trả lời đúng nhưng vẫn còn phân vân (nên ôn lướt lại để nhớ lâu).`
    );
  }

  return {
    totalDurationSeconds,
    averageTimePerQuestion,
    averageGapSeconds,
    totalAnswerChanges,
    changedQuestionCount,
    changedRightToWrongCount,
    changedWrongToRightCount,
    confidentCorrectCount,
    hesitantCorrectCount,
    hesitationScore,
    confidenceScore,
    hesitationLabel,
    verdictCode,
    verdictTitle,
    verdictSummary,
    masteryComment,
    insights,
  };
}

export function createSeedQuizHistoryForStudent(
  studentId: string,
  questions: Question[]
): CompletedQuizResult[] {
  if (studentId !== 'ND03') return [];

  const sampleRecords: QuizAnswerRecord[] = [
    {
      questionId: 'CH_005',
      selectedIndex: 0,
      isCorrect: true,
      timeSpentSeconds: 11,
      gapFromPreviousSeconds: 0,
      answerChanges: 0,
      answerPath: [0],
      usedHint: false,
      hesitationLevel: 'confident',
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
      hesitationLevel: 'confident',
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
      hesitationLevel: 'moderate',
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
      hesitationLevel: 'high',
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
      hesitationLevel: 'high',
    },
  ];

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
      durationMinutes: 3,
      totalDurationSeconds: 165,
      previousMastery: 60,
      newMastery: 75,
      weakSubTopic: 'Hệ quả của các cuộc phát kiến',
      weakCount: 1,
      records: sampleRecords,
      analytics,
      syncedAt: '19:42',
      completedDateLabel: 'Hôm qua · 19:42',
    },
  ];
}
