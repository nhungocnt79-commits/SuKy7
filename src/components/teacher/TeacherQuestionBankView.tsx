import React, { useMemo, useState } from 'react';
import { ArrowDown, Check, CheckCircle2, Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { LESSON_TOPICS } from '../../data/curriculum';
import type { CognitiveLevel, Question } from '../../types';

interface TeacherQuestionBankViewProps {
  questions: Question[];
  onAddQuestion: (question: Question) => void;
  onUpdateQuestion: (question: Question) => void;
  onDeleteQuestion: (questionId: string) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function TeacherQuestionBankView({
  questions,
  onAddQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
}: TeacherQuestionBankViewProps) {
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [showAll, setShowAll] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [isEditingSelected, setIsEditingSelected] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [exportedCsv, setExportedCsv] = useState(false);

  // Form state for new question
  const [newTopicId, setNewTopicId] = useState('CD02');
  const [newLevel, setNewLevel] = useState<CognitiveLevel>('Thông hiểu');
  const [newPrompt, setNewPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [newHint, setNewHint] = useState('');

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      const matchesTopic = topicFilter === 'all' || item.topicId === topicFilter;
      const matchesLevel = levelFilter === 'all' || item.cognitiveLevel === levelFilter;
      const matchesSearch =
        !q ||
        item.prompt.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.topicName.toLowerCase().includes(q);
      return matchesTopic && matchesLevel && matchesSearch;
    });
  }, [questions, search, topicFilter, levelFilter]);

  const distinctTopics = useMemo(
    () => new Set(filteredQuestions.map((q) => q.topicId)).size,
    [filteredQuestions]
  );

  const visibleQuestions = showAll ? filteredQuestions : filteredQuestions.slice(0, 5);
  const remainingCount = Math.max(0, filteredQuestions.length - visibleQuestions.length);

  const handleCreateQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim() || !optA.trim() || !optB.trim()) return;
    const topic = LESSON_TOPICS.find((t) => t.id === newTopicId) || LESSON_TOPICS[0];
    const maxNum = questions.reduce((max, item) => {
      const n = Number(item.id.replace(/\D/g, '')) || 0;
      return Math.max(max, n);
    }, questions.length);
    const created: Question = {
      id: `CH_${String(maxNum + 1).padStart(3, '0')}`,
      topicId: topic.id,
      topicCode: topic.code,
      topicName: topic.title,
      cognitiveLevel: newLevel,
      subTopic: topic.title,
      prompt: newPrompt.trim(),
      options: [
        optA.trim(),
        optB.trim(),
        optC.trim() || 'Cả hai phương án trên.',
        optD.trim() || 'Không có phương án nào đúng.',
      ],
      correctIndex,
      hint: newHint.trim() || 'Xem lại phần ghi nhớ nhanh của bài học tương ứng.',
      explanation: `Đáp án chính xác là phương án ${OPTION_LABELS[correctIndex]}.`,
    };
    onAddQuestion(created);
    setNewPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setNewHint('');
    setShowAddModal(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuestion) return;
    const topic = LESSON_TOPICS.find((t) => t.id === selectedQuestion.topicId) || LESSON_TOPICS[0];
    onUpdateQuestion({
      ...selectedQuestion,
      topicCode: topic.code,
      topicName: topic.title,
    });
    setIsEditingSelected(false);
    setSelectedQuestion(null);
  };

  const handleExportCsv = () => {
    const header = 'MaCH,MaCD,MucDo,NoiDung,DapAnA,DapAnB,DapAnC,DapAnD,DapAnDung,GoiY\n';
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const rows = questions
      .map((q) =>
        [
          q.id,
          q.topicCode,
          esc(q.cognitiveLevel),
          esc(q.prompt),
          esc(q.options[0]),
          esc(q.options[1]),
          esc(q.options[2]),
          esc(q.options[3]),
          OPTION_LABELS[q.correctIndex],
          esc(q.hint),
        ].join(',')
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'NganHangCauHoi_SuKy7.csv';
    link.click();
    URL.revokeObjectURL(url);
    setExportedCsv(true);
    setTimeout(() => setExportedCsv(false), 2400);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Search Bar matching Screen 11 */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#7D8580] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm nội dung hoặc mã câu hỏi..."
          className="w-full min-h-[50px] rounded-2xl bg-white border border-[#EAE4D6] pl-11 pr-4 text-[15px] text-[#173B30] placeholder:text-[#8E9590] focus:outline-none focus:ring-2 focus:ring-[#705E38]/30 focus:border-[#705E38]"
        />
      </div>

      {/* 2 Filter Dropdowns matching Screen 11 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="relative">
          <select
            aria-label="Lọc theo chủ đề"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="w-full appearance-none min-h-[44px] rounded-xl bg-[#E7EFE9] text-[#705E38] font-semibold text-sm pl-4 pr-9 focus:outline-none focus:ring-2 focus:ring-[#705E38]/40 cursor-pointer"
          >
            <option value="all">Tất cả chủ đề</option>
            {LESSON_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} · {t.shortTitle}
              </option>
            ))}
          </select>
          <ArrowDown className="w-3.5 h-3.5 text-[#705E38] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            aria-label="Lọc theo mức độ nhận thức"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="w-full appearance-none min-h-[44px] rounded-xl bg-[#E7EFE9] text-[#705E38] font-semibold text-sm pl-4 pr-9 focus:outline-none focus:ring-2 focus:ring-[#705E38]/40 cursor-pointer"
          >
            <option value="all">Mức độ</option>
            <option value="Nhận biết">Nhận biết</option>
            <option value="Thông hiểu">Thông hiểu</option>
            <option value="Vận dụng">Vận dụng</option>
          </select>
          <ArrowDown className="w-3.5 h-3.5 text-[#705E38] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Add Question CTA + Export CSV */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto sm:px-7 min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>Thêm câu hỏi</span>
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="w-full sm:w-auto sm:px-5 min-h-[52px] rounded-2xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-[#135A46] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          {exportedCsv ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          <span>{exportedCsv ? 'Đã xuất CSV câu hỏi' : 'Xuất CSV ngân hàng'}</span>
        </button>
      </div>

      {/* Count Heading */}
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-[#173B30] tabular-nums">
          {filteredQuestions.length} câu hỏi · {distinctTopics} chủ đề
        </h2>
        <span className="text-xs text-[#6E7772]">Nhấn vào câu hỏi để xem, sửa hoặc xóa</span>
      </div>

      {/* Question Cards matching Screen 11 */}
      <div className="space-y-3.5">
        {visibleQuestions.map((q) => (
          <button
            key={q.id}
            type="button"
            onClick={() => {
              setSelectedQuestion({ ...q, options: [...q.options] as Question['options'] });
              setIsEditingSelected(false);
              setConfirmDeleteId(null);
            }}
            className="w-full text-left rounded-[22px] bg-white border border-[#EAE4D6] hover:border-[#705E38]/50 p-5 space-y-2 transition-colors"
          >
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              {q.id} / {q.cognitiveLevel}
            </p>
            <h3 className="text-base sm:text-[17px] font-bold text-[#173B30] leading-snug">
              {q.prompt}
            </h3>
            <p className="text-xs sm:text-sm text-[#6E7772]">
              {q.topicCode} · {q.topicName}
            </p>
          </button>
        ))}

        {filteredQuestions.length === 0 && (
          <div className="rounded-2xl bg-white border border-[#EAE4D6] p-8 text-center text-sm text-[#5E6862]">
            Không có câu hỏi nào phù hợp với bộ lọc.
          </div>
        )}
      </div>

      {remainingCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="text-sm font-semibold text-[#705E38] hover:text-[#5B4B2C] inline-flex items-center gap-1.5 min-h-[40px]"
        >
          <span>Xem thêm {remainingCount} câu hỏi</span>
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Inspect / Edit / Delete Question Modal */}
      {selectedQuestion && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[88vh] rounded-[24px] bg-white shadow-xl border border-[#EAE4D6] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EAE4D6] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#705E38] uppercase">
                  {selectedQuestion.id} / {selectedQuestion.cognitiveLevel}
                </p>
                <h3 className="text-lg font-bold text-[#173B30] mt-0.5">
                  {isEditingSelected ? 'Chỉnh sửa câu hỏi' : 'Chi tiết câu hỏi'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedQuestion(null);
                  setIsEditingSelected(false);
                  setConfirmDeleteId(null);
                }}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isEditingSelected ? (
              <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#705E38] mb-1">
                      Chủ đề
                    </label>
                    <select
                      value={selectedQuestion.topicId}
                      onChange={(e) =>
                        setSelectedQuestion({ ...selectedQuestion, topicId: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                    >
                      {LESSON_TOPICS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code} · {t.shortTitle}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#705E38] mb-1">
                      Mức độ
                    </label>
                    <select
                      value={selectedQuestion.cognitiveLevel}
                      onChange={(e) =>
                        setSelectedQuestion({
                          ...selectedQuestion,
                          cognitiveLevel: e.target.value as CognitiveLevel,
                        })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                    >
                      <option value="Nhận biết">Nhận biết</option>
                      <option value="Thông hiểu">Thông hiểu</option>
                      <option value="Vận dụng">Vận dụng</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">
                    Nội dung câu hỏi
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={selectedQuestion.prompt}
                    onChange={(e) =>
                      setSelectedQuestion({ ...selectedQuestion, prompt: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] p-3 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  {selectedQuestion.options.map((opt, idx) => (
                    <div key={idx}>
                      <label className="block text-xs font-semibold text-[#5E6862] mb-1">
                        Đáp án {OPTION_LABELS[idx]}
                      </label>
                      <input
                        required
                        value={opt}
                        onChange={(e) => {
                          const nextOpts = [...selectedQuestion.options] as Question['options'];
                          nextOpts[idx] = e.target.value;
                          setSelectedQuestion({ ...selectedQuestion, options: nextOpts });
                        }}
                        className="w-full min-h-[40px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#705E38] mb-1">
                      Đáp án đúng
                    </label>
                    <select
                      value={selectedQuestion.correctIndex}
                      onChange={(e) =>
                        setSelectedQuestion({
                          ...selectedQuestion,
                          correctIndex: Number(e.target.value),
                        })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                    >
                      <option value={0}>Đáp án A</option>
                      <option value={1}>Đáp án B</option>
                      <option value={2}>Đáp án C</option>
                      <option value={3}>Đáp án D</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#705E38] mb-1">
                      Gợi ý ngắn
                    </label>
                    <input
                      value={selectedQuestion.hint}
                      onChange={(e) =>
                        setSelectedQuestion({ ...selectedQuestion, hint: e.target.value })
                      }
                      className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    className="flex-1 min-h-[46px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm"
                  >
                    Lưu cập nhật
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditingSelected(false)}
                    className="min-h-[46px] px-4 rounded-xl bg-[#F8F7F2] text-[#5E6862] font-semibold text-sm"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6 overflow-y-auto space-y-4">
                <p className="text-base font-bold text-[#173B30]">{selectedQuestion.prompt}</p>

                <div className="space-y-2">
                  {selectedQuestion.options.map((opt, idx) => {
                    const isCorrect = idx === selectedQuestion.correctIndex;
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-2 ${
                          isCorrect
                            ? 'bg-[#E7EFE9] text-[#173B30] font-semibold'
                            : 'bg-[#F8F7F2] text-[#4F5953]'
                        }`}
                      >
                        <span>
                          <strong>{OPTION_LABELS[idx]}.</strong> {opt}
                        </span>
                        {isCorrect && <CheckCircle2 className="w-4 h-4 text-[#135A46] shrink-0" />}
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-[#F1E8D8] p-3.5 text-xs text-[#4A3E24] space-y-1">
                  <p>
                    <strong>Gợi ý cho học sinh:</strong> {selectedQuestion.hint}
                  </p>
                  <p>
                    <strong>Giải thích:</strong> {selectedQuestion.explanation}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditingSelected(true)}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
                  >
                    <Pencil className="w-4 h-4" />
                    <span>Chỉnh sửa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === selectedQuestion.id) {
                        onDeleteQuestion(selectedQuestion.id);
                        setSelectedQuestion(null);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(selectedQuestion.id);
                      }
                    }}
                    className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      confirmDeleteId === selectedQuestion.id
                        ? 'bg-[#B96B3D] text-white'
                        : 'bg-[#F8EAE4] text-[#9C4A22] hover:bg-[#F3DDD3]'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>
                      {confirmDeleteId === selectedQuestion.id ? 'Xác nhận xóa' : 'Xóa'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Question Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg max-h-[88vh] rounded-[24px] bg-white shadow-xl border border-[#EAE4D6] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EAE4D6] flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#173B30]">Thêm câu hỏi vào ngân hàng</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuestion} className="p-6 overflow-y-auto space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Chủ đề</label>
                  <select
                    value={newTopicId}
                    onChange={(e) => setNewTopicId(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    {LESSON_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} · {t.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Mức độ</label>
                  <select
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as CognitiveLevel)}
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    <option value="Nhận biết">Nhận biết</option>
                    <option value="Thông hiểu">Thông hiểu</option>
                    <option value="Vận dụng">Vận dụng</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Nội dung câu hỏi
                </label>
                <textarea
                  required
                  rows={2}
                  value={newPrompt}
                  onChange={(e) => setNewPrompt(e.target.value)}
                  placeholder="Nhập câu hỏi Lịch sử lớp 7..."
                  className="w-full rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { label: 'Đáp án A', val: optA, set: setOptA },
                  { label: 'Đáp án B', val: optB, set: setOptB },
                  { label: 'Đáp án C', val: optC, set: setOptC },
                  { label: 'Đáp án D', val: optD, set: setOptD },
                ].map((field, idx) => (
                  <div key={field.label}>
                    <label className="block text-xs font-semibold text-[#5E6862] mb-1">
                      {field.label}
                    </label>
                    <input
                      required={idx < 2}
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">
                    Đáp án đúng
                  </label>
                  <select
                    value={correctIndex}
                    onChange={(e) => setCorrectIndex(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    <option value={0}>Đáp án A</option>
                    <option value={1}>Đáp án B</option>
                    <option value={2}>Đáp án C</option>
                    <option value={3}>Đáp án D</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">
                    Gợi ý ngắn
                  </label>
                  <input
                    value={newHint}
                    onChange={(e) => setNewHint(e.target.value)}
                    placeholder="Gợi ý cho học sinh..."
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm"
              >
                Lưu câu hỏi
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
