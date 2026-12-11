import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useGlobalFilterStore } from '../../store/globalFilterStore';
import { ErrorState, LoadingState } from '../../components/ui/StateViews';

export function ReportsPage() {
  const academicYearId = useGlobalFilterStore((s) => s.academicYearId);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['reports-overview', academicYearId],
    queryFn: async () => {
      const { data } = await apiClient.get('/reports/overview', {
        params: academicYearId ? { academicYearId } : undefined,
      });
      return data.data as {
        feeByDepartment: Array<{
          department: string;
          totalDue: number;
          totalPaid: number;
          balance: number;
          studentCount: number;
        }>;
        attendanceByCourse: Array<{
          courseCode: string;
          courseTitle: string;
          department: string;
          sessionsHeld: number;
          attendanceRate: number;
        }>;
        gradeDistribution: Array<{ grade: string; count: number }>;
      };
    },
  });

  const exportFeeReport = async () => {
    const res = await apiClient.get('/reports/fees/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'department-fee-report.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) return <LoadingState message="Generating analytical reports..." />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">
            Departmental fee recovery, course attendance rates, and grade distribution.
          </p>
        </div>
        <button
          type="button"
          onClick={exportFeeReport}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <Download className="h-4 w-4" /> Export Department Fee Excel
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Fee Recovery by Department</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.feeByDepartment}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="department" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="totalPaid" name="Collected" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="balance" name="Pending" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Exam Grade Distribution</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.gradeDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#7C3AED" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Course Attendance Summary</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Code</th>
                <th className="px-4 py-2.5">Course</th>
                <th className="px-4 py-2.5">Dept</th>
                <th className="px-4 py-2.5">Sessions Held</th>
                <th className="px-4 py-2.5">Attendance Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.attendanceByCourse.map((c) => (
                <tr key={c.courseCode}>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{c.courseCode}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{c.courseTitle}</td>
                  <td className="px-4 py-2.5 text-slate-600">{c.department}</td>
                  <td className="px-4 py-2.5 text-slate-600">{c.sessionsHeld}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#2563EB]">{c.attendanceRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
