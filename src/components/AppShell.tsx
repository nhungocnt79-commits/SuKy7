import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Check,
  Compass,
  LayoutGrid,
  LogOut,
  TrendingUp,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type { Account, NotificationItem, UserRole } from '../types';
import { BrandSeal } from './VnIcons';

export interface NavItem {
  id: string;
  label: string;
  sidebarLabel?: string;
  icon: 'path' | 'materials' | 'stats' | 'charts' | 'more' | 'users' | 'questions';
}

interface AppShellProps {
  role: UserRole;
  account: Account;
  activeTab: string;
  headerKicker: string;
  headerTitle: string;
  headerSubtitle?: string;
  headerAction?: React.ReactNode;
  navItems: NavItem[];
  sidebarExtraItems?: NavItem[];
  onSelectTab: (tabId: string) => void;
  onLogout: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  isOfflineSimulated: boolean;
  onToggleOffline?: () => void;
  hideBottomNav?: boolean;
  children: React.ReactNode;
}

function renderIcon(icon: NavItem['icon'], className = 'w-5 h-5') {
  switch (icon) {
    case 'path':
      return <Compass className={className} />;
    case 'materials':
      return <BookOpen className={className} />;
    case 'stats':
      return <BarChart3 className={className} />;
    case 'charts':
      return <TrendingUp className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'questions':
      return <BookOpen className={className} />;
    case 'more':
    default:
      return <LayoutGrid className={className} />;
  }
}

const ROLE_SPACE_LABELS: Record<UserRole, string> = {
  student: 'KHÔNG GIAN HỌC SINH',
  teacher: 'KHÔNG GIAN GIÁO VIÊN',
};

export function AppShell({
  role,
  account,
  activeTab,
  headerKicker,
  headerTitle,
  headerSubtitle,
  headerAction,
  navItems,
  sidebarExtraItems = [],
  onSelectTab,
  onLogout,
  notifications,
  onMarkAllRead,
  isOfflineSimulated,
  onToggleOffline,
  hideBottomNav = false,
  children,
}: AppShellProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  const roleNotifications = notifications.filter(
    (n) => n.roleScope === role || n.roleScope === 'all'
  );
  const unreadCount = roleNotifications.filter((n) => !n.read).length;

  const sidebarItems = [...sidebarExtraItems, ...navItems];

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#173B30] flex flex-col lg:flex-row">
      {/* Desktop / Tablet Sidebar matching Figma Screen 14 */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 p-5">
        <div className="w-full rounded-[28px] bg-[#705E38] text-white p-6 flex flex-col justify-between sticky top-5 h-[calc(100vh-2.5rem)] shadow-sm">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <BrandSeal size="sm" />
              <span className="text-2xl font-bold tracking-tight text-white">Sử ký 7</span>
            </div>
            <p className="text-[11px] font-semibold tracking-wider text-[#E0C88B] mb-8 pl-11">
              {ROLE_SPACE_LABELS[role]}
            </p>

            <nav className="space-y-2" aria-label="Điều hướng chính">
              {sidebarItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`w-full min-h-[46px] px-4 py-2.5 rounded-2xl text-left text-sm font-semibold transition-all flex items-center gap-3 whitespace-nowrap ${
                      isActive
                        ? 'bg-[#E0C88B] text-[#5B4B2C] shadow-xs'
                        : 'text-white/90 hover:bg-white/10'
                    }`}
                  >
                    {renderIcon(item.icon, 'w-4 h-4 shrink-0')}
                    <span className="truncate">{item.sidebarLabel || item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/15">
            {role === 'student' && onToggleOffline && (
              <button
                type="button"
                onClick={onToggleOffline}
                className={`w-full min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors ${
                  isOfflineSimulated
                    ? 'bg-[#E0C88B] text-[#5B4B2C]'
                    : 'bg-white/10 text-[#F1E8D8] hover:bg-white/15'
                }`}
              >
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>{isOfflineSimulated ? 'Đang ngoại tuyến' : 'Thử chế độ mất mạng'}</span>
              </button>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {account.fullName.split('(')[0].trim()}
                </p>
                <p className="text-xs text-[#E0C88B]/90 truncate">{account.username}</p>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#F1E8D8] hover:bg-white/15 inline-flex items-center gap-1.5 shrink-0"
                title="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#F8F7F2]/95 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wider text-[#6E7772] uppercase">
                {headerKicker}
              </p>
              <h1 className="text-2xl sm:text-[28px] font-bold text-[#173B30] leading-tight mt-0.5 truncate">
                {headerTitle}
              </h1>
              {headerSubtitle && (
                <p className="text-sm text-[#5E6862] mt-0.5 hidden sm:block">{headerSubtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerAction}
              {role === 'student' && onToggleOffline && (
                <button
                  type="button"
                  onClick={onToggleOffline}
                  className={`lg:hidden min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center transition-colors ${
                    isOfflineSimulated
                      ? 'bg-[#F1E8D8] text-[#705E38]'
                      : 'text-[#5E6862] hover:bg-[#EAE4D6]/60'
                  }`}
                  title="Chế độ mất mạng & khôi phục"
                  aria-label="Mô phỏng mất mạng"
                >
                  <WifiOff className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                className="relative min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#173B30] hover:bg-[#EAE4D6]/60 transition-colors"
                aria-label="Thông báo"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#705E38] text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          className={`flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-2 ${
            hideBottomNav ? 'pb-10' : 'pb-24 lg:pb-10'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar matching Figma Screens 02–12 */}
      {!hideBottomNav && (
        <nav
          aria-label="Thanh điều hướng dưới"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#EAE4D6] px-2 pt-2 pb-safe"
        >
          <div
            className={`max-w-lg mx-auto grid gap-1 ${
              navItems.length >= 5 ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`min-h-[54px] rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors px-1 ${
                    isActive
                      ? 'bg-[#E7EFE9] text-[#135A46] font-semibold'
                      : 'text-[#6E7772] hover:text-[#173B30]'
                  }`}
                >
                  {renderIcon(item.icon, 'w-5 h-5')}
                  <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Notification Slide-Over Modal */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Thông báo"
        >
          <div className="w-full max-w-md bg-[#F8F7F2] h-full p-5 sm:p-6 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DEC9]">
              <div>
                <p className="text-xs font-semibold text-[#705E38]">Trung tâm cập nhật</p>
                <h2 className="text-xl font-bold text-[#173B30]">Thông báo</h2>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="min-h-[38px] px-3 rounded-xl bg-[#E7EFE9] text-xs font-semibold text-[#135A46] inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Đã đọc hết</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-white flex items-center justify-center text-[#5E6862]"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {roleNotifications.length === 0 ? (
                <div className="rounded-2xl bg-white p-6 text-center text-sm text-[#5E6862]">
                  Chưa có thông báo mới nào.
                </div>
              ) : (
                roleNotifications.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl p-4 border transition-colors ${
                      item.read
                        ? 'bg-white border-[#EAE4D6]'
                        : 'bg-[#F1E8D8] border-[#E0C88B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="text-sm font-bold text-[#173B30]">{item.title}</h3>
                      <span className="text-xs text-[#6E6A5E] shrink-0">{item.time}</span>
                    </div>
                    <p className="text-sm text-[#4F5953] leading-relaxed">{item.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
