import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileText,
  Link2,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { HERITAGE_MAP_SRC, LESSON_TOPICS } from '../../data/curriculum';
import type { MaterialItem } from '../../types';
import { HistoricalBanner, KhueVanCacIcon } from '../VnIcons';

interface MaterialsViewProps {
  materials: MaterialItem[];
  onOpenTopic?: (topicId: string) => void;
  canManage?: boolean;
  onAddMaterial?: (material: MaterialItem) => void;
  onUpdateMaterial?: (material: MaterialItem) => void;
}

type FilterKey = 'all' | 'summary' | 'mindmap';

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeLocalAssetUrl(url?: string): boolean {
  return Boolean(url && url.startsWith('/assets/'));
}

export function MaterialsView({
  materials,
  onOpenTopic,
  canManage = false,
  onAddMaterial,
  onUpdateMaterial,
}: MaterialsViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [activeMaterial, setActiveMaterial] = useState<MaterialItem | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);

  // Add/Edit material form state (Teacher)
  const [formTitle, setFormTitle] = useState('');
  const [formTopicId, setFormTopicId] = useState('CD02');
  const [formType, setFormType] = useState<MaterialItem['type']>('Tóm tắt');
  const [formDuration, setFormDuration] = useState('4 phút đọc');
  const [formExternalUrl, setFormExternalUrl] = useState('');
  const [formUrlError, setFormUrlError] = useState('');
  const [formPointsText, setFormPointsText] = useState('');
  const [formVnNote, setFormVnNote] = useState('');

  const featuredMindMap = materials.find((m) => m.id === 'HL02') || materials[0];

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((item) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'summary' && (item.filterKey === 'summary' || item.filterKey === 'system')) ||
        (filter === 'mindmap' && item.filterKey === 'mindmap');
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.lessonLabel.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        (item.externalUrl && item.externalUrl.toLowerCase().includes(q));
      return matchesFilter && matchesQuery;
    });
  }, [materials, search, filter]);

  const openCreateModal = () => {
    setEditingMaterial(null);
    setFormTitle('');
    setFormTopicId('CD02');
    setFormType('Tóm tắt');
    setFormDuration('4 phút đọc');
    setFormExternalUrl('');
    setFormUrlError('');
    setFormPointsText('');
    setFormVnNote('');
    setShowFormModal(true);
  };

  const openEditModal = (item: MaterialItem) => {
    setEditingMaterial(item);
    setFormTitle(item.title);
    setFormTopicId(item.topicId);
    setFormType(item.type);
    setFormDuration(item.durationLabel);
    setFormExternalUrl(item.externalUrl || '');
    setFormUrlError('');
    setFormPointsText(item.summaryPoints.join('\n'));
    setFormVnNote(item.vnHeritageNote || '');
    setShowFormModal(true);
  };

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const trimmedUrl = formExternalUrl.trim();
    if (trimmedUrl && !isSafeExternalUrl(trimmedUrl)) {
      setFormUrlError('Đường dẫn cần bắt đầu bằng https:// hoặc http://');
      return;
    }

    const topic = LESSON_TOPICS.find((t) => t.id === formTopicId) || LESSON_TOPICS[0];
    const points = formPointsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (points.length === 0 && !trimmedUrl) return;

    const filterKey: MaterialItem['filterKey'] =
      formType === 'Sơ đồ tư duy'
        ? 'mindmap'
        : formType === 'Hệ thống kiến thức'
        ? 'system'
        : 'summary';

    if (editingMaterial && onUpdateMaterial) {
      const updated: MaterialItem = {
        ...editingMaterial,
        type: formType,
        filterKey,
        topicId: topic.id,
        lessonLabel: `Bài ${topic.number}`,
        title: formTitle.trim(),
        durationLabel: formDuration.trim() || '4 phút đọc',
        externalUrl: trimmedUrl || undefined,
        externalUrlLabel: trimmedUrl
          ? editingMaterial.externalUrlLabel || `Mở học liệu (${topic.shortTitle})`
          : editingMaterial.documentFileUrl
          ? editingMaterial.externalUrlLabel
          : undefined,
        summaryPoints:
          points.length > 0
            ? points
            : editingMaterial.summaryPoints.length > 0
            ? editingMaterial.summaryPoints
            : [`Truy cập học liệu trực tuyến cho Bài ${topic.number}.`],
        vnHeritageNote: formVnNote.trim() || undefined,
      };
      onUpdateMaterial(updated);
      setShowFormModal(false);
      setEditingMaterial(null);
      return;
    }

    if (onAddMaterial) {
      const nextNum = materials.length + 1;
      const created: MaterialItem = {
        id: `HL${String(nextNum).padStart(2, '0')}`,
        type: formType,
        filterKey,
        topicId: topic.id,
        lessonLabel: `Bài ${topic.number}`,
        title: formTitle.trim(),
        durationLabel: formDuration.trim() || '4 phút đọc',
        externalUrl: trimmedUrl || undefined,
        externalUrlLabel: trimmedUrl ? `Mở học liệu trực tuyến (Bài ${topic.number})` : undefined,
        summaryPoints:
          points.length > 0
            ? points
            : [`Truy cập đường dẫn học liệu do giáo viên cập nhật cho Bài ${topic.number}.`],
        mindMapBranches:
          formType === 'Sơ đồ tư duy' && points.length > 0
            ? [
                {
                  title: 'Ý chính cần ghi nhớ',
                  items: points,
                },
              ]
            : undefined,
        vnHeritageNote: formVnNote.trim() || undefined,
      };
      onAddMaterial(created);
      setShowFormModal(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Search Bar matching Figma Screen 08 */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#7D8580] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm tên bài, mã học liệu hoặc đường dẫn..."
          className="w-full min-h-[50px] rounded-2xl bg-white border border-[#EAE4D6] pl-11 pr-4 text-[15px] text-[#173B30] placeholder:text-[#8E9590] focus:outline-none focus:ring-2 focus:ring-[#705E38]/30 focus:border-[#705E38]"
        />
      </div>

      {/* Filter Tabs + Teacher Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-2.5 flex-1 min-w-[240px]">
          {(
            [
              { key: 'all', label: 'Tất cả' },
              { key: 'summary', label: 'Tóm tắt' },
              { key: 'mindmap', label: 'Sơ đồ' },
            ] as { key: FilterKey; label: string }[]
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[44px] rounded-xl px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#705E38] text-white'
                    : 'bg-[#E7EFE9] text-[#5E6862] hover:bg-[#DCE7DF] hover:text-[#173B30]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {canManage && onAddMaterial && (
          <button
            type="button"
            onClick={openCreateModal}
            className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm học liệu</span>
          </button>
        )}
      </div>

      {/* Featured Mind Map Card in #F1E8D8 matching Screen 08 */}
      {featuredMindMap && (
        <div className="rounded-[26px] bg-[#F1E8D8] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
              DÀNH CHO BÀI BẠN ĐANG HỌC
            </p>
            <h2 className="text-2xl sm:text-[28px] font-bold text-[#173B30] leading-tight">
              Đi một vòng thế giới qua sơ đồ tư duy
            </h2>
            <p className="text-[15px] text-[#353024]">{featuredMindMap.title}</p>

            {isSafeExternalUrl(featuredMindMap.externalUrl) && (
              <a
                href={featuredMindMap.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#135A46] hover:underline break-all"
              >
                <Link2 className="w-3.5 h-3.5 shrink-0" />
                <span>{featuredMindMap.externalUrl}</span>
              </a>
            )}

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              {isSafeExternalUrl(featuredMindMap.externalUrl) ? (
                <a
                  href={featuredMindMap.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto sm:px-6 min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Mở sơ đồ tư duy</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveMaterial(featuredMindMap)}
                  className="w-full sm:w-auto sm:px-6 min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Mở sơ đồ tư duy</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveMaterial(featuredMindMap)}
                className="w-full sm:w-auto sm:px-5 min-h-[52px] rounded-2xl bg-white/85 hover:bg-white text-[#173B30] border border-[#E0C88B] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <BookOpen className="w-4 h-4 text-[#705E38]" />
                <span>Xem tóm tắt nhanh</span>
              </button>
            </div>
          </div>
          <div className="hidden lg:block lg:col-span-5">
            <HistoricalBanner
              src={HERITAGE_MAP_SRC}
              alt="Sơ đồ hải trình thế kỉ XV–XVI"
              className="h-44 border border-[#E0C88B]/60"
            />
          </div>
        </div>
      )}

      {/* Semester I Materials List matching Screen 08 */}
      <div>
        <h3 className="text-xl font-bold text-[#173B30] mb-3.5">
          Học liệu học kì I ({filteredMaterials.length})
        </h3>
        {filteredMaterials.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#EAE4D6] p-8 text-center text-sm text-[#5E6862]">
            Không tìm thấy học liệu phù hợp với từ khóa “{search}”.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredMaterials.map((item) => {
              const hasExternalLink = isSafeExternalUrl(item.externalUrl);
              const hasLocalDocLink = isSafeLocalAssetUrl(item.documentFileUrl);

              return (
                <div
                  key={item.id}
                  className="w-full rounded-[22px] bg-white border border-[#EAE4D6] hover:border-[#705E38]/50 p-5 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-bold tracking-wider text-[#135A46] uppercase">
                        {item.id} / {item.type}
                      </p>
                      {canManage && onUpdateMaterial && (
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1.5 rounded-lg text-[#705E38] hover:bg-[#F1E8D8] transition-colors"
                          aria-label={`Chỉnh sửa ${item.title}`}
                          title="Chỉnh sửa học liệu và đường dẫn"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveMaterial(item)}
                      className="text-left block w-full group"
                    >
                      <h4 className="text-lg font-bold text-[#173B30] group-hover:text-[#705E38] leading-snug transition-colors">
                        {item.title}
                      </h4>
                    </button>

                    {/* Direct Link Access Block */}
                    {hasExternalLink && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] hover:bg-[#F1E8D8] border border-[#E8E0CC] px-3 py-2 text-xs text-[#135A46] transition-colors group"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <Link2 className="w-3.5 h-3.5 text-[#705E38] shrink-0" />
                          <span className="truncate font-medium">{item.externalUrl}</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#705E38] group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    )}

                    {!hasExternalLink && hasLocalDocLink && (
                      <a
                        href={item.documentFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] hover:bg-[#F1E8D8] border border-[#E8E0CC] px-3 py-2 text-xs text-[#135A46] transition-colors group"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-[#705E38] shrink-0" />
                          <span className="truncate font-medium">
                            {item.externalUrlLabel || 'Mở tài liệu toàn văn'}
                          </span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#705E38] group-hover:translate-x-0.5 transition-transform" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1EDE2] text-sm text-[#5E6862]">
                    <span>
                      {item.lessonLabel} · {item.durationLabel}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveMaterial(item)}
                        className="inline-flex items-center gap-1 font-semibold text-[#135A46] hover:text-[#705E38] transition-colors"
                      >
                        <span>{item.documentSections ? 'Đọc toàn văn' : 'Xem'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Material / Full Document / Interactive Mind Map Reader Modal */}
      {activeMaterial && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[88vh] rounded-[26px] bg-[#F8F7F2] shadow-2xl border border-[#EAE4D6] flex flex-col overflow-hidden">
            <div className="px-6 py-4 bg-white border-b border-[#EAE4D6] flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#135A46] uppercase">
                  {activeMaterial.id} / {activeMaterial.type} · {activeMaterial.lessonLabel}
                </p>
                <h3 className="text-xl font-bold text-[#173B30] mt-0.5">{activeMaterial.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMaterial(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
                aria-label="Đóng học liệu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Prominent Link Banner inside Modal */}
              {isSafeExternalUrl(activeMaterial.externalUrl) && (
                <div className="rounded-2xl bg-[#F1E8D8] border border-[#E0C88B]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#705E38]">
                      Đường dẫn học liệu giáo viên cập nhật
                    </p>
                    <p className="text-sm font-medium text-[#173B30] truncate mt-0.5">
                      {activeMaterial.externalUrl}
                    </p>
                  </div>
                  <a
                    href={activeMaterial.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 min-h-[42px] px-4 rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Truy cập ngay</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}

              {!isSafeExternalUrl(activeMaterial.externalUrl) &&
                isSafeLocalAssetUrl(activeMaterial.documentFileUrl) && (
                  <div className="rounded-2xl bg-[#F1E8D8] border border-[#E0C88B]/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#705E38]">
                        Tài liệu giáo viên đính kèm
                      </p>
                      <p className="text-sm font-medium text-[#173B30] mt-0.5">
                        {activeMaterial.externalUrlLabel || activeMaterial.title}
                      </p>
                    </div>
                    <a
                      href={activeMaterial.documentFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 min-h-[42px] px-4 rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span>Mở tài liệu gốc</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}

              {activeMaterial.mindMapBranches ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#705E38] text-white p-4 text-center">
                    <p className="text-xs font-bold tracking-wider text-[#E0C88B] uppercase">
                      TRUNG TÂM SƠ ĐỒ TƯ DUY
                    </p>
                    <p className="text-lg font-bold mt-1">{activeMaterial.title}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {activeMaterial.mindMapBranches.map((branch, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-white border border-[#EAE4D6] p-4 space-y-2"
                      >
                        <h4 className="text-sm font-bold text-[#705E38]">{branch.title}</h4>
                        <ul className="space-y-1.5 text-sm text-[#293A34]">
                          {branch.items.map((pt, pIdx) => (
                            <li key={pIdx} className="flex items-start gap-2 leading-relaxed">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E0C88B] shrink-0" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#705E38] uppercase tracking-wider">
                    Điểm cốt lõi cần nhớ
                  </h4>
                  <ul className="space-y-2.5 text-[15px] text-[#243B33] leading-relaxed">
                    {activeMaterial.summaryPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-full bg-[#F1E8D8] text-[#705E38] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Full Teacher Document Sections (for HL01 & HL03) */}
              {activeMaterial.documentSections && activeMaterial.documentSections.length > 0 && (
                <div className="rounded-2xl bg-white border border-[#EAE4D6] p-5 sm:p-6 space-y-5">
                  <div className="border-b border-[#EFE9DB] pb-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#135A46]">
                      Nội dung chi tiết từ tài liệu giáo viên
                    </p>
                    <h4 className="text-lg font-bold text-[#173B30] mt-1">
                      {activeMaterial.title}
                    </h4>
                  </div>

                  {activeMaterial.documentSections.map((sec, sIdx) => (
                    <section key={sIdx} className="space-y-2.5">
                      <h5 className="text-[15px] font-bold text-[#705E38] leading-snug">
                        {sec.heading}
                      </h5>
                      <div className="space-y-2.5">
                        {sec.paragraphs.map((para, pIdx) => (
                          <p
                            key={pIdx}
                            className="text-[15px] text-[#243B33] leading-relaxed text-justify"
                          >
                            {para}
                          </p>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {activeMaterial.vnHeritageNote && (
                <div className="rounded-2xl bg-[#F1E8D8] p-4 flex items-start gap-3">
                  <KhueVanCacIcon className="w-6 h-6 text-[#705E38] shrink-0 mt-0.5" />
                  <p className="text-sm text-[#3F3520] leading-relaxed">
                    {activeMaterial.vnHeritageNote}
                  </p>
                </div>
              )}

              {onOpenTopic && (
                <button
                  type="button"
                  onClick={() => {
                    const tid = activeMaterial.topicId;
                    setActiveMaterial(null);
                    onOpenTopic(tid);
                  }}
                  className="w-full min-h-[48px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  <span>Đi tới bài học tương ứng</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Teacher Add / Edit Material Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-xl border border-[#EAE4D6] max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#173B30]">
                {editingMaterial
                  ? `Chỉnh sửa học liệu ${editingMaterial.id}`
                  : 'Thêm học liệu mới'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowFormModal(false);
                  setEditingMaterial(null);
                }}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMaterial} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Tên học liệu
                </label>
                <input
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ví dụ: Tổng hợp mốc thời gian Chương 1"
                  className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">
                    Chủ đề liên quan
                  </label>
                  <select
                    value={formTopicId}
                    onChange={(e) => setFormTopicId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    {LESSON_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        Bài {t.number} · {t.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">
                    Loại học liệu
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as MaterialItem['type'])}
                    className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    <option value="Tóm tắt">Tóm tắt</option>
                    <option value="Sơ đồ tư duy">Sơ đồ tư duy</option>
                    <option value="Hệ thống kiến thức">Hệ thống kiến thức</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Đường dẫn học liệu (URL NotebookLM / tài liệu trực tuyến)
                </label>
                <input
                  type="url"
                  value={formExternalUrl}
                  onChange={(e) => {
                    setFormExternalUrl(e.target.value);
                    if (formUrlError) setFormUrlError('');
                  }}
                  placeholder="https://notebooklm.link.google/..."
                  className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
                {formUrlError && (
                  <p className="text-xs text-[#B96B3D] font-medium mt-1">{formUrlError}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Thời lượng dự kiến
                </label>
                <input
                  value={formDuration}
                  onChange={(e) => setFormDuration(e.target.value)}
                  placeholder="4 phút đọc"
                  className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Nội dung tóm tắt (mỗi ý 1 dòng)
                </label>
                <textarea
                  rows={4}
                  value={formPointsText}
                  onChange={(e) => setFormPointsText(e.target.value)}
                  placeholder="Ý thứ nhất...&#10;Ý thứ hai...&#10;Ý thứ ba..."
                  className="w-full rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Liên hệ Lịch sử Việt Nam (không bắt buộc)
                </label>
                <input
                  value={formVnNote}
                  onChange={(e) => setFormVnNote(e.target.value)}
                  placeholder="Gợi ý kết nối với lịch sử Đại Việt..."
                  className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm"
              >
                {editingMaterial ? 'Lưu thay đổi' : 'Lưu học liệu'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
