import { useState } from 'react';
import { Bell, Calendar, ChevronDown, LogOut, Menu, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useGlobalFilterStore } from '../../store/globalFilterStore';
import { useAnnouncements } from '../../api/hooks';
import { apiClient } from '../../api/client';

export function TopNavbar({ onOpenMobile }: { onOpenMobile: () => void }) {
  const { user, refreshToken, logout } = useAuthStore();
  const { dateRange, setDateRange } = useGlobalFilterStore();
  const { data: announcements } = useAnnouncements();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const initials = (user?.fullName || 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('fee') || q.includes('rcpt')) navigate('/fees');
    else if (q.includes('exam')) navigate('/exams');
    else if (q.includes('fac')) navigate('/faculty');
    else navigate('/students');
  };

  const handleLogout = async () => {
    try {
      await apiClient.post('/auth/logout', { refreshToken });
    } catch {
      // ignore
    } finally {
      logout();
      navigate('/login');
    }
  };

  return (
    <header className="no-print flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <form onSubmit={handleSearch} className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students, faculty, fees, exams..."
            className="w-full rounded-full border border-slate-200 bg-[#F8FAFC] py-2 pl-10 pr-4 text-sm text-slate-700 placeholder-slate-400 transition focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </form>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <Bell className="h-4 w-4" />
            {(announcements?.length ?? 0) > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                {Math.min(9, announcements?.length ?? 0)}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-xs font-bold text-slate-900">Campus Notices</p>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/communications');
                  }}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                >
                  View All
                </button>
              </div>
              <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                {announcements?.slice(0, 4).map((a) => (
                  <div key={a.id} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                    <p className="font-semibold text-slate-800">{a.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-slate-500">{a.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 sm:flex">
          <Calendar className="h-3.5 w-3.5 text-slate-500" />
          <select
            value={dateRange}
            onChange={(e) =>
              setDateRange(e.target.value as '7d' | '30d' | '90d' | '1y' | 'all')
            }
            className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="7d">Dec 11 – Dec 17, 2026</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last Quarter</option>
            <option value="1y">This Academic Year</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => navigate('/profile')}
          title="My Profile"
          className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 transition hover:bg-slate-50"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-xs font-bold text-white">
            {initials}
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-xs font-bold leading-tight text-slate-900">
              {user?.fullName?.split(' ')[0] || 'Admin'}
            </p>
            <p className="text-[10px] font-medium text-slate-500">
              {user?.role.replace('_', ' ')}
            </p>
          </div>
          <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign Out"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
