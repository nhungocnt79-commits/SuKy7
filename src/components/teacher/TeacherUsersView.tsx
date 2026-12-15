import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Check,
  CloudUpload,
  Download,
  FileSpreadsheet,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { parseUsersCsv, serializeUsersCsv } from '../../data/users';
import type { Account, AccountRoleLabel } from '../../types';

export interface FirebaseSeedUiState {
  status: 'idle' | 'running' | 'success' | 'error';
  message: string;
  completed: number;
  total: number;
}

interface TeacherUsersViewProps {
  currentUserId: string;
  isAdmin?: boolean;
  accounts: Account[];
  onAddAccount: (account: Account) => void;
  onUpdateAccount: (account: Account) => void;
  onDeleteAccount: (accountId: string) => void;
  onImportAccounts: (imported: Account[]) => void;
  onSeedFirebase?: () => void;
  seedState?: FirebaseSeedUiState;
  onOpenAnalyticsExport?: () => void;
}

type RoleFilter = 'all' | 'HocSinh' | 'GiaoVien' | 'Admin';
type StatusFilter = 'all' | 'HoatDong' | 'TamKhoa';

export function TeacherUsersView({
  currentUserId,
  isAdmin = false,
  accounts,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  onImportAccounts,
  onSeedFirebase,
  seedState,
  onOpenAnalyticsExport,
}: TeacherUsersViewProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [classFilter, setClassFilter] = useState<'all' | '7A' | '7B' | '7C'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [visibleLimit, setVisibleLimit] = useState(15);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportedCsv, setExportedCsv] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Add form state
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<AccountRoleLabel>('HocSinh');
  const [newClass, setNewClass] = useState('7A');

  const counts = useMemo(() => {
    const hs = accounts.filter((a) => a.role === 'HocSinh').length;
    const gv = accounts.filter((a) => a.role === 'GiaoVien').length;
    const ad = accounts.filter((a) => a.role === 'Admin').length;
    const locked = accounts.filter((a) => a.status === 'TamKhoa').length;
    return { all: accounts.length, hs, gv, ad, locked };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      const matchesRole = roleFilter === 'all' || acc.role === roleFilter;
      const matchesClass = classFilter === 'all' || acc.className === classFilter;
      const matchesStatus = statusFilter === 'all' || acc.status === statusFilter;
      const matchesSearch =
        !q ||
        acc.fullName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        acc.id.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q);
      return matchesRole && matchesClass && matchesStatus && matchesSearch;
    });
  }, [accounts, search, roleFilter, classFilter, statusFilter]);

  const visibleAccounts = filteredAccounts.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredAccounts.length - visibleAccounts.length);

  const formatRoleLabel = (acc: Account) => {
    if (acc.role === 'GiaoVien') return 'Giáo viên';
    if (acc.role === 'Admin') return 'Quản trị viên';
    return `Học sinh · ${acc.className || '7A'}`;
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newUsername.trim()) return;
    const maxNum = accounts.reduce((max, a) => {
      const n = Number(a.id.replace(/\D/g, '')) || 0;
      return Math.max(max, n);
    }, accounts.length);
    const created: Account = {
      id: `ND${String(maxNum + 1).padStart(2, '0')}`,
      username: newUsername.trim().toLowerCase(),
      fullName: newFullName.trim(),
      email: newEmail.trim() || `${newUsername.trim().toLowerCase()}@student.thcs.edu.vn`,
      role: newRole,
      className: newRole === 'Admin' ? undefined : newClass,
      status: 'HoatDong',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onAddAccount(created);
    setNewFullName('');
    setNewUsername('');
    setNewEmail('');
    setShowAddModal(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    onUpdateAccount(editingAccount);
    setEditingAccount(null);
    setConfirmDeleteId(null);
  };

  const handleExportCsv = () => {
    const csv = serializeUsersCsv(accounts);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'CSDL_NguoiDung_SuKy7.csv';
    link.click();
    URL.revokeObjectURL(url);
    setExportedCsv(true);
    setTimeout(() => setExportedCsv(false), 2400);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseUsersCsv(text);
      if (parsed.length > 0) {
        onImportAccounts(parsed);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Search Bar matching Screen 10 */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#7D8580] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisibleLimit(15);
          }}
          placeholder="Tìm tên, tên đăng nhập, mã ND hoặc email..."
          className="w-full min-h-[50px] rounded-2xl bg-white border border-[#EAE4D6] pl-11 pr-4 text-[15px] text-[#173B30] placeholder:text-[#8E9590] focus:outline-none focus:ring-2 focus:ring-[#705E38]/30 focus:border-[#705E38]"
        />
      </div>

      {/* Role Filter Tabs matching Screen 10 */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: `Tất cả · ${counts.all}` },
            { key: 'HocSinh', label: `Học sinh · ${counts.hs}` },
            { key: 'GiaoVien', label: `Giáo viên · ${counts.gv}` },
            { key: 'Admin', label: `Quản trị · ${counts.ad}` },
          ] as { key: RoleFilter; label: string }[]
        ).map((tab) => {
          const active = roleFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setRoleFilter(tab.key);
                setVisibleLimit(15);
              }}
              className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-[#705E38] text-white'
                  : 'bg-[#E7EFE9] text-[#135A46] hover:bg-[#DCE7DF]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Secondary Filters (Class & Status from CSDL) + CSV Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              aria-label="Lọc theo lớp"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value as 'all' | '7A' | '7B' | '7C');
                setVisibleLimit(15);
              }}
              className="appearance-none min-h-[40px] rounded-xl bg-white border border-[#EAE4D6] text-xs font-semibold text-[#173B30] pl-3.5 pr-8 cursor-pointer"
            >
              <option value="all">Tất cả lớp</option>
              <option value="7A">Lớp 7A</option>
              <option value="7B">Lớp 7B</option>
              <option value="7C">Lớp 7C</option>
            </select>
            <ArrowDown className="w-3.5 h-3.5 text-[#5E6862] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              aria-label="Lọc theo trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setVisibleLimit(15);
              }}
              className="appearance-none min-h-[40px] rounded-xl bg-white border border-[#EAE4D6] text-xs font-semibold text-[#173B30] pl-3.5 pr-8 cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="HoatDong">Đang hoạt động</option>
              <option value="TamKhoa">Đang tạm khóa ({counts.locked})</option>
            </select>
            <ArrowDown className="w-3.5 h-3.5 text-[#5E6862] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#F1E8D8] hover:bg-[#E0C88B]/60 text-xs font-semibold text-[#705E38] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Nhập CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#E7EFE9] hover:bg-[#DCE7DF] text-xs font-semibold text-[#135A46] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {exportedCsv ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span>{exportedCsv ? 'Đã xuất CSV' : 'Xuất CSV'}</span>
          </button>
        </div>
      </div>

      {/* Admin Firebase Seed & Analytics Export Panel */}
      {isAdmin && onSeedFirebase && (
        <div className="rounded-[22px] bg-[#F1E8D8] border border-[#E0C88B]/80 p-4 sm:p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#705E38] uppercase">
                QUẢN TRỊ CƠ SỞ DỮ LIỆU FIREBASE
              </p>
              <p className="text-sm text-[#3E3726] mt-0.5">
                Đẩy toàn bộ tài khoản, ngân hàng câu hỏi và đề kiểm tra gốc lên Cloud Firestore
                (không trùng lặp).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={seedState?.status === 'running'}
                onClick={onSeedFirebase}
                className="min-h-[44px] px-4 rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] disabled:opacity-65 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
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

              {onOpenAnalyticsExport && (
                <button
                  type="button"
                  onClick={onOpenAnalyticsExport}
                  className="min-h-[44px] px-4 rounded-xl bg-white hover:bg-[#F8F7F2] text-[#135A46] border border-[#D8CEB6] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Xuất dữ liệu phân tích (CSV)</span>
                </button>
              )}
            </div>
          </div>

          {seedState && seedState.status !== 'idle' && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 ${
                seedState.status === 'error'
                  ? 'bg-[#F8EAE4] text-[#8C3F1E] border border-[#E6C3B3]'
                  : seedState.status === 'success'
                  ? 'bg-[#E7EFE9] text-[#135A46] border border-[#C3DACB]'
                  : 'bg-white/90 text-[#705E38] border border-[#E0C88B]'
              }`}
            >
              {seedState.status === 'running' && (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              )}
              {seedState.status === 'success' && <Check className="w-4 h-4 shrink-0" />}
              {seedState.status === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
              <span className="flex-1">{seedState.message}</span>
              {seedState.total > 0 && seedState.status === 'running' && (
                <span className="font-bold tabular-nums shrink-0">
                  {Math.round((seedState.completed / seedState.total) * 100)}%
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add User Primary CTA */}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="w-full sm:w-auto sm:px-7 min-h-[52px] rounded-2xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors"
      >
        <Plus className="w-5 h-5" />
        <span>Thêm người dùng</span>
      </button>

      {/* Account List Card matching Screen 10 */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h2 className="text-lg font-bold text-[#173B30] tabular-nums">
            {filteredAccounts.length} tài khoản
          </h2>
          <span className="text-xs text-[#6E7772]">
            Nhấn vào từng tài khoản để xem, sửa hoặc khóa
          </span>
        </div>

        <div className="rounded-[24px] bg-white border border-[#EAE4D6] divide-y divide-[#F0ECE1] overflow-hidden">
          {visibleAccounts.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5E6862]">
              Không tìm thấy tài khoản nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            visibleAccounts.map((acc) => {
              const isLocked = acc.status === 'TamKhoa';
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setEditingAccount({ ...acc });
                    setConfirmDeleteId(null);
                  }}
                  className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#F8F7F2] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-base font-bold truncate ${
                          isLocked ? 'text-[#8C948F] line-through' : 'text-[#173B30]'
                        }`}
                      >
                        {acc.fullName}
                      </p>
                      {isLocked && (
                        <span className="text-[11px] font-semibold text-[#B96B3D] shrink-0">
                          · Tạm khóa
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#6E7772] mt-0.5 truncate">
                      {acc.username} · {acc.id} · {acc.email}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs sm:text-sm font-semibold text-[#135A46] whitespace-nowrap block">
                      {formatRoleLabel(acc)}
                    </span>
                    <span className="text-[11px] text-[#8C948F] hidden sm:block">
                      {acc.createdAt}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {remainingCount > 0 && (
          <div className="mt-3.5 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 20)}
              className="text-sm font-semibold text-[#705E38] hover:text-[#5B4B2C] inline-flex items-center gap-1.5 min-h-[40px]"
            >
              <span>Xem thêm {Math.min(20, remainingCount)} tài khoản</span>
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setVisibleLimit(filteredAccounts.length)}
              className="text-xs font-medium text-[#5E6862] hover:text-[#173B30] min-h-[40px]"
            >
              Hiển thị tất cả ({filteredAccounts.length})
            </button>
          </div>
        )}
      </div>

      {/* Role Permissions Info Card matching Screen 10 */}
      <div className="rounded-[22px] bg-[#E7EFE9] p-5 flex items-start gap-3.5">
        <ShieldCheck className="w-5 h-5 text-[#135A46] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-base font-bold text-[#173B30]">Đúng người, đúng quyền</h3>
          <p className="text-sm text-[#354B43] mt-1 leading-relaxed">
            Học sinh chỉ thấy dữ liệu học tập của mình. Quản trị viên và giáo viên quản lý tài
            khoản, trạng thái hoạt động và đồng bộ dữ liệu CSV.
          </p>
        </div>
      </div>

      {/* Edit / Manage User Modal */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-xl border border-[#EAE4D6] max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-bold text-[#705E38] uppercase">
                  {editingAccount.id} · Tạo ngày {editingAccount.createdAt}
                </p>
                <h3 className="text-lg font-bold text-[#173B30] mt-0.5">
                  Chi tiết & Chỉnh sửa tài khoản
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAccount(null);
                  setConfirmDeleteId(null);
                }}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Tên đăng nhập
                </label>
                <input
                  value={editingAccount.username}
                  onChange={(e) =>
                    setEditingAccount({ ...editingAccount, username: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">Họ và tên</label>
                <input
                  required
                  value={editingAccount.fullName}
                  onChange={(e) =>
                    setEditingAccount({ ...editingAccount, fullName: e.target.value })
                  }
                  className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={editingAccount.email}
                  onChange={(e) => setEditingAccount({ ...editingAccount, email: e.target.value })}
                  className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Vai trò</label>
                  <select
                    value={editingAccount.role}
                    onChange={(e) =>
                      setEditingAccount({
                        ...editingAccount,
                        role: e.target.value as AccountRoleLabel,
                      })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    <option value="HocSinh">Học sinh</option>
                    <option value="GiaoVien">Giáo viên</option>
                    <option value="Admin">Quản trị viên</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Lớp</label>
                  <select
                    disabled={editingAccount.role === 'Admin'}
                    value={editingAccount.className || '7A'}
                    onChange={(e) =>
                      setEditingAccount({ ...editingAccount, className: e.target.value })
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm disabled:opacity-50"
                  >
                    <option value="7A">Lớp 7A</option>
                    <option value="7B">Lớp 7B</option>
                    <option value="7C">Lớp 7C</option>
                  </select>
                </div>
              </div>

              {/* Status Toggle (HoatDong / TamKhoa) */}
              <div className="rounded-2xl bg-[#F1E8D8] p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#705E38]">Trạng thái tài khoản</p>
                  <p className="text-xs text-[#4A3E24] mt-0.5">
                    {editingAccount.status === 'HoatDong'
                      ? 'Đang hoạt động — có thể đăng nhập'
                      : 'Đang tạm khóa — chặn đăng nhập'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={editingAccount.id === currentUserId}
                  onClick={() =>
                    setEditingAccount({
                      ...editingAccount,
                      status: editingAccount.status === 'HoatDong' ? 'TamKhoa' : 'HoatDong',
                    })
                  }
                  className="min-h-[38px] px-3 rounded-xl bg-white text-xs font-semibold text-[#705E38] inline-flex items-center gap-1.5 border border-[#E0C88B] disabled:opacity-40 shrink-0"
                >
                  {editingAccount.status === 'HoatDong' ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Tạm khóa</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Mở khóa</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm"
                >
                  Lưu thay đổi
                </button>

                {editingAccount.id !== currentUserId && editingAccount.id !== 'ND02' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirmDeleteId === editingAccount.id) {
                        onDeleteAccount(editingAccount.id);
                        setEditingAccount(null);
                        setConfirmDeleteId(null);
                      } else {
                        setConfirmDeleteId(editingAccount.id);
                      }
                    }}
                    className={`min-h-[46px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      confirmDeleteId === editingAccount.id
                        ? 'bg-[#B96B3D] text-white'
                        : 'bg-[#F8EAE4] text-[#9C4A22] hover:bg-[#F3DDD3]'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{confirmDeleteId === editingAccount.id ? 'Xác nhận xóa' : 'Xóa'}</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-xl border border-[#EAE4D6]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#173B30]">Thêm tài khoản mới</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-w-[38px] min-h-[38px] rounded-xl bg-[#F8F7F2] flex items-center justify-center text-[#5E6862]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">Họ và tên</label>
                <input
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Minh Anh"
                  className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Tên đăng nhập
                </label>
                <input
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Ví dụ: hs_anhnm"
                  className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Vai trò</label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as AccountRoleLabel)}
                    className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm"
                  >
                    <option value="HocSinh">Học sinh</option>
                    <option value="GiaoVien">Giáo viên</option>
                    <option value="Admin">Quản trị viên</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#705E38] mb-1">Lớp</label>
                  <select
                    disabled={newRole === 'Admin'}
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3 text-sm disabled:opacity-50"
                  >
                    <option value="7A">Lớp 7A</option>
                    <option value="7B">Lớp 7B</option>
                    <option value="7C">Lớp 7C</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#705E38] mb-1">
                  Email (không bắt buộc)
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="anh.nm@student.thcs.edu.vn"
                  className="w-full min-h-[44px] rounded-xl bg-[#F8F7F2] border border-[#E5DEC9] px-3.5 text-sm"
                />
              </div>

              <button
                type="submit"
                className="mt-2 w-full min-h-[48px] rounded-xl bg-[#705E38] hover:bg-[#5B4B2C] text-white font-semibold text-sm"
              >
                Tạo tài khoản
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
