import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Megaphone,
  MoreVertical,
  PieChart as PieIcon,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { useDashboard } from '../../api/hooks';
import { useAuthStore } from '../../store/authStore';
import { useGlobalFilterStore } from '../../store/globalFilterStore';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

const DONUT_COLORS = ['#2563EB', '#10B981', '#F59E0B', '#7C3AED'];

function formatCurrencyCompact(amount: number): string {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

function MiniSparkline({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 120 36" className="h-9 w-24 opacity-80" fill="none">
      <path
        d="M2 30 C 18 28, 22 14, 38 18 C 52 22, 60 8, 76 14 C 90 19, 100 4, 118 8"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M2 30 C 18 28, 22 14, 38 18 C 52 22, 60 8, 76 14 C 90 19, 100 4, 118 8 L 118 36 L 2 36 Z"
        fill={color}
        fillOpacity="0.12"
      />
    </svg>
  );
}

function CampusIllustration() {
  return (
    <svg viewBox="0 0 420 110" className="h-full w-full max-w-md" fill="none">
      {/* Ground & Lawn */}
      <ellipse cx="210" cy="102" rx="200" ry="8" fill="#BBF7D0" opacity="0.65" />
      {/* Left Trees */}
      <circle cx="48" cy="74" r="18" fill="#34D399" />
      <circle cx="34" cy="82" r="12" fill="#10B981" />
      <rect x="46" y="84" width="4" height="16" fill="#78350F" />
      {/* Main Campus Building */}
      <rect x="92" y="34" width="220" height="66" rx="4" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="86" y="28" width="232" height="8" rx="2" fill="#2563EB" />
      {/* Center Glass Atrium */}
      <rect x="172" y="18" width="60" height="82" rx="3" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="1.5" />
      <rect x="168" y="14" width="68" height="6" rx="2" fill="#1D4ED8" />
      {/* Windows Grid */}
      {[106, 126, 146, 250, 270, 290].map((x) => (
        <g key={x}>
          <rect x={x} y="46" width="12" height="14" rx="1.5" fill="#BFDBFE" />
          <rect x={x} y="68" width="12" height="14" rx="1.5" fill="#93C5FD" />
        </g>
      ))}
      {[182, 198, 214].map((x) => (
        <g key={x}>
          <rect x={x} y="30" width="10" height="16" rx="1" fill="#60A5FA" />
          <rect x={x} y="52" width="10" height="16" rx="1" fill="#3B82F6" />
        </g>
      ))}
      <rect x="190" y="76" width="24" height="24" rx="2" fill="#1E40AF" />
      {/* Right Trees */}
      <circle cx="344" cy="72" r="19" fill="#34D399" />
      <circle cx="362" cy="80" r="13" fill="#059669" />
      <rect x="342" y="82" width="4" height="18" fill="#78350F" />
    </svg>
  );
}

export function AdminDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const academicYearId = useGlobalFilterStore((s) => s.academicYearId);
  const navigate = useNavigate();
  const [period, setPeriod] = useState<'6M' | '1Y' | '2Y'>('6M');

  const { data, isLoading, isError, refetch } = useDashboard(academicYearId || undefined);

  if (isLoading) return <LoadingState message="Loading Vizag Sainik Academy dashboard..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  const {
    kpis,
    monthlyRevenue = [],
    feeHeadBreakdown = [],
    recentTransactions = [],
    upcomingExams = [],
    recentActivity = [],
  } = data;

  const firstName = user?.fullName?.split(' ')[0] || 'Admin';

  const kpiCards = [
    {
      title: 'Total Students',
      value: kpis.totalStudents.toLocaleString('en-IN'),
      trend: '↑ 5.2% vs last week',
      icon: Users,
      cardBg: 'from-white via-white to-[#EFF6FF]',
      iconBg: 'bg-[#2563EB] text-white',
      sparkColor: '#2563EB',
    },
    {
      title: 'Total Faculty',
      value: kpis.activeFaculty.toLocaleString('en-IN'),
      trend: '↑ 3.1% vs last week',
      icon: GraduationCap,
      cardBg: 'from-white via-white to-[#ECFDF5]',
      iconBg: 'bg-[#10B981] text-white',
      sparkColor: '#10B981',
    },
    {
      title: 'Total Courses',
      value: (kpis.totalCourses ?? 0).toLocaleString('en-IN'),
      trend: '↑ 2.4% vs last week',
      icon: BookOpen,
      cardBg: 'from-white via-white to-[#FFF7ED]',
      iconBg: 'bg-[#F59E0B] text-white',
      sparkColor: '#F59E0B',
    },
    {
      title: 'Total Departments',
      value: (kpis.totalDepartments ?? 0).toLocaleString('en-IN'),
      trend: '↑ 1.8% vs last week',
      icon: Building2,
      cardBg: 'from-white via-white to-[#F5F3FF]',
      iconBg: 'bg-[#7C3AED] text-white',
      sparkColor: '#7C3AED',
    },
  ];

  const quickActions = [
    {
      label: 'Add Student',
      to: '/students',
      icon: UserPlus,
      bg: 'bg-[#EFF6FF] hover:bg-blue-100/80 text-[#2563EB]',
    },
    {
      label: 'Add Faculty',
      to: '/faculty',
      icon: Users,
      bg: 'bg-[#ECFDF5] hover:bg-emerald-100/80 text-[#10B981]',
    },
    {
      label: 'Collect Fee',
      to: '/fees',
      icon: Wallet,
      bg: 'bg-[#F5F3FF] hover:bg-purple-100/80 text-[#7C3AED]',
    },
    {
      label: 'Schedule Exam',
      to: '/exams',
      icon: Calendar,
      bg: 'bg-[#EFF6FF] hover:bg-blue-100/80 text-[#2563EB]',
    },
    {
      label: 'View Reports',
      to: '/reports',
      icon: BarChart3,
      bg: 'bg-[#F5F3FF] hover:bg-purple-100/80 text-[#7C3AED]',
    },
    {
      label: 'Publish Notice',
      to: '/communications',
      icon: Megaphone,
      bg: 'bg-[#EEF2FF] hover:bg-indigo-100/80 text-[#4F46E5]',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-[#EEF4FF] via-[#F7FAFF] to-[#E6F0FF] px-6 py-5 shadow-xs">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div className="z-10 max-w-md">
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              Welcome back, {firstName}!
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Here&apos;s what&apos;s happening at your college today.
            </p>
          </div>

          <div className="hidden h-24 flex-1 items-center justify-center lg:flex">
            <CampusIllustration />
          </div>

          <div className="z-10 hidden text-right sm:block">
            <p className="font-serif text-lg font-bold italic text-[#1E3A8A]">
              Building a
              <br />
              Brighter Future
            </p>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards with Mini Sparklines */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br ${card.cardBg} p-5 shadow-xs transition-shadow hover:shadow-md`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-sm ${card.iconBg}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">{card.title}</p>
                    <p className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                      {card.value}
                    </p>
                  </div>
                </div>
                <MoreVertical className="h-4 w-4 text-slate-400" />
              </div>

              <div className="mt-3 flex items-end justify-between">
                <span className="text-xs font-semibold text-emerald-600">{card.trend}</span>
                <MiniSparkline color={card.sparkColor} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Fee Collection Overview + Breakdown + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Fee Collection Overview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-slate-900">Fee Collection Overview</h3>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {(['6M', '1Y', '2Y'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-md px-2.5 py-1 transition ${
                    period === p
                      ? 'bg-[#2563EB] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#EFF6FF] to-[#F8FAFF] p-4 text-center sm:col-span-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-[#2563EB]">
                <Wallet className="h-5 w-5" />
              </div>
              <p className="mt-3 text-xl font-bold text-slate-900">
                {formatCurrencyCompact(Number(kpis.totalCollected))}
              </p>
              <p className="text-[11px] font-medium text-slate-500">Total Collection</p>
              <span className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <TrendingUp className="h-3 w-3" /> {kpis.collectionRate}%
              </span>
            </div>

            <div className="h-52 sm:col-span-8">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthlyRevenue}>
                  <defs>
                    <linearGradient id="barBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#1D4ED8" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#64748B" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#64748B" width={45} />
                  <Tooltip />
                  <Bar
                    dataKey="amount"
                    name="Collected"
                    fill="url(#barBlue)"
                    radius={[6, 6, 0, 0]}
                    barSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    name="Target"
                    stroke="#10B981"
                    strokeWidth={2}
                    dot={{ r: 3, fill: '#10B981' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Fee Collection Breakdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-[#0F172A]" />
            <h3 className="text-sm font-bold text-slate-900">Fee Collection Breakdown</h3>
          </div>

          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={feeHeadBreakdown}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {feeHeadBreakdown.map((_: unknown, idx: number) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-sm font-bold text-slate-900">
                  {formatCurrencyCompact(Number(kpis.totalCollected))}
                </span>
                <span className="text-[10px] font-medium text-slate-500">Total</span>
              </div>
            </div>

            <div className="w-full space-y-2.5">
              {feeHeadBreakdown.map(
                (item: { name: string; percentage: number }, idx: number) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                    <span className="font-bold text-slate-900">{item.percentage}%</span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Quick Actions</h3>
            <Link
              to="/academics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => navigate(act.to)}
                  className={`flex flex-col items-center justify-center rounded-xl p-3 text-center transition ${act.bg}`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="mt-1.5 text-[11px] font-semibold leading-tight text-slate-800">
                    {act.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Payments + Upcoming Examinations + Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Recent Payments */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-slate-900">Recent Payments</h3>
            </div>
            <Link
              to="/fees"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <tr>
                  <th className="py-2">Student Name</th>
                  <th className="py-2">Receipt No</th>
                  <th className="py-2">Mode</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.slice(0, 5).map(
                  (tx: {
                    id: string;
                    receiptNumber: string;
                    studentName: string;
                    amount: number;
                    paymentMode: string;
                  }) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 font-medium text-slate-900">{tx.studentName}</td>
                      <td className="py-2.5 font-mono text-[11px] text-slate-500">
                        {tx.receiptNumber}
                      </td>
                      <td className="py-2.5 text-slate-600">{tx.paymentMode}</td>
                      <td className="py-2.5 font-semibold text-slate-900">
                        ₹{tx.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 text-right">
                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Success
                        </span>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Examinations */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-slate-900">Upcoming Examinations</h3>
            </div>
            <Link
              to="/exams"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-3 space-y-2.5">
            {upcomingExams.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No upcoming exams.</p>
            ) : (
              upcomingExams.slice(0, 3).map(
                (es: {
                  id: string;
                  examDate: string;
                  startTime: string;
                  course: { title: string; program: { code: string } };
                  exam: { semesterNumber: number };
                }) => {
                  const d = new Date(es.examDate);
                  return (
                    <div
                      key={es.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-blue-100/80 text-[#2563EB]">
                          <span className="text-sm font-bold leading-none">{d.getDate()}</span>
                          <span className="text-[10px] font-semibold uppercase">
                            {d.toLocaleString('en-US', { month: 'short' })}
                          </span>
                        </div>
                        <div>
                          <p className="line-clamp-1 text-xs font-bold text-slate-900">
                            {es.course.title}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {es.course.program.code} (Sem {es.exam.semesterNumber})
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <Clock className="h-3 w-3" /> {es.startTime}
                      </span>
                    </div>
                  );
                }
              )
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#0F172A]" />
              <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
            </div>
            <Link
              to="/communications"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 space-y-3.5 border-l-2 border-slate-100 pl-3.5">
            {recentActivity.slice(0, 4).map(
              (log: {
                id: string;
                action: string;
                entity: string;
                userEmail?: string | null;
                createdAt: string;
              }) => {
                const dotColor =
                  log.action === 'CREATE'
                    ? 'bg-emerald-500'
                    : log.action === 'LOGIN'
                    ? 'bg-blue-500'
                    : 'bg-purple-500';
                return (
                  <div key={log.id} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${dotColor}`}
                    />
                    <p className="text-xs font-medium text-slate-800">
                      {log.action} on <span className="font-semibold">{log.entity}</span>
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {log.userEmail || 'System'} •{' '}
                      {new Date(log.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* Bottom System Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-gradient-to-r from-[#ECFDF5] via-white to-[#F8FAFC] px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-slate-700">
          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          <span className="font-semibold text-emerald-800">System is running smoothly</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500">
            Last updated: {new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-600">
          <BarChart3 className="h-3.5 w-3.5 text-[#0F172A]" />
          <span>
            Powered by <strong className="text-[#2563EB]">Vizag Sainik Academy Management System</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
