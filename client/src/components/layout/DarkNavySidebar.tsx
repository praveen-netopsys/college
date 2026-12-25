import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck,
  ChevronRight,
  CreditCard,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  Mail,
  ScanLine,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import vizagLogo from '../../assets/vizag-sainik-logo.png';
import { useAuthStore } from '../../store/authStore';
import { useGlobalFilterStore } from '../../store/globalFilterStore';
import { useAcademicYears } from '../../api/hooks';
import type { Role } from '../../types';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
  hasSubmenu?: boolean;
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/',
    icon: LayoutDashboard,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT'],
  },
  {
    label: 'Fee Management',
    to: '/fees',
    icon: CreditCard,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'STUDENT'],
    hasSubmenu: true,
  },
  {
    label: 'Student Management',
    to: '/students',
    icon: GraduationCap,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY'],
  },
  {
    label: 'Faculty Management',
    to: '/faculty',
    icon: Users,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FACULTY'],
  },
  {
    label: 'Academic Management',
    to: '/academics',
    icon: BookOpen,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FACULTY', 'STUDENT'],
  },
  {
    label: 'Attendance',
    to: '/attendance',
    icon: CalendarCheck,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FACULTY', 'STUDENT'],
  },
  {
    label: 'Examination',
    to: '/exams',
    icon: FileCheck2,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FACULTY', 'STUDENT'],
  },
  {
    label: 'AI OMR Scanner',
    to: '/omr',
    icon: ScanLine,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FACULTY'],
  },
  {
    label: 'Communication',
    to: '/communications',
    icon: Mail,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT'],
  },
  {
    label: 'Reports & Analytics',
    to: '/reports',
    icon: BarChart3,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY'],
  },
  {
    label: 'User & Role Management',
    to: '/users',
    icon: ShieldCheck,
    roles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    label: 'My Profile',
    to: '/profile',
    icon: UserCircle,
    roles: ['SUPER_ADMIN', 'ADMIN', 'FINANCE_OFFICER', 'FACULTY', 'STUDENT'],
  },
];

interface DarkNavySidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DarkNavySidebar({ mobileOpen, onCloseMobile }: DarkNavySidebarProps) {
  const user = useAuthStore((s) => s.user);
  const role = user?.role ?? 'STUDENT';
  const { academicYearId, setAcademicYearId } = useGlobalFilterStore();
  const { data: academicYears } = useAcademicYears();

  useEffect(() => {
    if (academicYears?.length && !academicYearId) {
      const current = academicYears.find((ay) => ay.isCurrent) ?? academicYears[0];
      setAcademicYearId(current.id);
    }
  }, [academicYears, academicYearId, setAcademicYearId]);

  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-gradient-to-b from-[#0A193D] via-[#0B1E4A] to-[#081330] text-slate-300 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="relative flex flex-col items-center border-b border-white/10 px-4 py-4 text-center">
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex w-full items-center justify-center rounded-xl bg-white px-3 py-2 shadow-md">
            <img
              src={vizagLogo}
              alt="Vizag Sainik Academy"
              className="h-11 w-auto object-contain"
            />
          </div>
          <p className="mt-2 text-[11px] font-medium tracking-wide text-slate-400">
            Learn • Grow • Excel
          </p>
        </div>

        <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3 py-3">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2 text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6] text-white shadow-md shadow-blue-600/25'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.hasSubmenu && <ChevronRight className="h-3.5 w-3.5 opacity-70" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/10 p-3.5">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-blue-400" />
              <span>Academic Year</span>
            </div>
            <select
              value={academicYearId}
              onChange={(e) => setAcademicYearId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0F2454] px-2.5 py-1.5 text-xs font-semibold text-white focus:border-blue-400 focus:outline-none"
            >
              <option value="">All Academic Years</option>
              {academicYears?.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name} {ay.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>
          <p className="text-center text-[11px] text-slate-500">© 2026 Vizag Sainik Academy</p>
        </div>
      </aside>
    </>
  );
}
