import { BookOpen, CalendarCheck, CreditCard, FileCheck2 } from 'lucide-react';
import { useDashboard } from '../../api/hooks';
import { useAuthStore } from '../../store/authStore';
import { KpiCard } from '../../components/ui/KpiCard';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

export function RoleDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const { data, isLoading, isError, refetch } = useDashboard();

  if (isLoading) return <LoadingState message="Loading your workspace..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  if (user?.role === 'FACULTY') {
    const { courses = [], sessionsCount = 0, attendanceRate = 0, upcomingExams = [], announcements = [] } = data;
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Faculty Workspace</h1>
          <p className="text-sm text-slate-500">
            Welcome back, {user.fullName} • {data.faculty?.department?.name}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <KpiCard
            title="Assigned Courses"
            value={courses.length}
            icon={<BookOpen className="h-5 w-5" />}
            accent="blue"
          />
          <KpiCard
            title="Sessions Conducted"
            value={sessionsCount}
            icon={<CalendarCheck className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Class Attendance"
            value={`${attendanceRate}%`}
            icon={<FileCheck2 className="h-5 w-5" />}
            accent="purple"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">My Courses</h3>
            <div className="mt-3 divide-y divide-slate-100">
              {courses.map((c: { id: string; code: string; title: string; semesterNumber: number; credits: number }) => (
                <div key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {c.code} — {c.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Semester {c.semesterNumber} • {c.credits} Credits
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Exam Schedules</h3>
            <div className="mt-3 divide-y divide-slate-100">
              {upcomingExams.map((es: { id: string; examDate: string; room: string; course: { code: string; title: string }; exam: { name: string } }) => (
                <div key={es.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{es.course.code} — {es.exam.name}</p>
                    <p className="text-xs text-slate-500">Room {es.room}</p>
                  </div>
                  <Badge variant="info">{new Date(es.examDate).toLocaleDateString()}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>

        {announcements.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">Notices</h3>
            <div className="mt-3 space-y-2">
              {announcements.map((a: { id: string; title: string; content: string }) => (
                <div key={a.id} className="rounded-lg bg-slate-50 p-3">
                  <p className="text-sm font-semibold text-slate-800">{a.title}</p>
                  <p className="text-xs text-slate-600">{a.content}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Student Dashboard
  const student = data.student;
  const att = data.attendanceSummary ?? { totalClasses: 0, attended: 0, percentage: 0 };
  const ledgers = student?.feeLedgers ?? [];
  const totalBalance = ledgers.reduce((sum: number, l: { balance: string | number }) => sum + Number(l.balance), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Portal</h1>
        <p className="text-sm text-slate-500">
          {user?.fullName} • {student?.rollNumber} • {student?.program?.name} (Sem {student?.currentSemester})
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Attendance Rate"
          value={`${att.percentage}%`}
          subtitle={`${att.attended} / ${att.totalClasses} classes attended`}
          icon={<CalendarCheck className="h-5 w-5" />}
          accent="emerald"
        />
        <KpiCard
          title="Pending Fee Balance"
          value={`₹${totalBalance.toLocaleString('en-IN')}`}
          subtitle={totalBalance === 0 ? 'All dues cleared' : 'Payable this semester'}
          icon={<CreditCard className="h-5 w-5" />}
          accent={totalBalance > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          title="Published Results"
          value={student?.examMarks?.length ?? 0}
          subtitle="Subjects evaluated"
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="purple"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">Recent Exam Marks</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {(student?.examMarks ?? []).map((m: { id: string; marksObtained: string | number; grade: string; examSchedule: { maxMarks: number; course: { code: string; title: string } } }) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{m.examSchedule.course.code} — {m.examSchedule.course.title}</p>
                  <p className="text-xs text-slate-500">Max Marks: {m.examSchedule.maxMarks}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{Number(m.marksObtained)}</span>
                  <Badge variant="info">{m.grade}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">Fee Ledger Status</h3>
          <div className="mt-3 divide-y divide-slate-100">
            {ledgers.map((l: { id: string; totalDue: string | number; balance: string | number; status: string; feeStructure: { name: string } }) => (
              <div key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800">{l.feeStructure.name}</p>
                  <p className="text-xs text-slate-500">Due: ₹{Number(l.totalDue).toLocaleString('en-IN')}</p>
                </div>
                <Badge variant={statusBadgeVariant(l.status)}>{l.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
