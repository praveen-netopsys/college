import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useAcademicYears, useCourses } from '../../api/hooks';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import type { AttendanceStatus } from '../../types';

export function AttendancePage() {
  const user = useAuthStore((s) => s.user);
  const isStudent = user?.role === 'STUDENT';
  const queryClient = useQueryClient();

  const { data: courses } = useCourses();
  const { data: academicYears } = useAcademicYears();

  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState('');
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});

  useEffect(() => {
    if (courses?.length && !selectedCourseId) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  const { data: roster } = useQuery({
    queryKey: ['attendance-roster', selectedCourseId],
    enabled: !isStudent && Boolean(selectedCourseId),
    queryFn: async () => {
      const { data } = await apiClient.get(`/attendance/roster/${selectedCourseId}`);
      return data.data as Array<{ id: string; rollNumber: string; user: { fullName: string } }>;
    },
  });

  const { data: sessions } = useQuery({
    queryKey: ['attendance-sessions', selectedCourseId],
    enabled: !isStudent && Boolean(selectedCourseId),
    queryFn: async () => {
      const { data } = await apiClient.get('/attendance/sessions', {
        params: { courseId: selectedCourseId },
      });
      return data.data as Array<{
        id: string;
        date: string;
        topic?: string;
        records: Array<{ status: AttendanceStatus }>;
      }>;
    },
  });

  const { data: mySummary } = useQuery({
    queryKey: ['my-attendance'],
    enabled: isStudent,
    queryFn: async () => {
      const { data } = await apiClient.get('/attendance/my-summary');
      return data.data as Array<{
        courseCode: string;
        courseTitle: string;
        total: number;
        present: number;
        percentage: number;
      }>;
    },
  });

  useEffect(() => {
    if (roster) {
      const initial: Record<string, AttendanceStatus> = {};
      roster.forEach((s) => {
        initial[s.id] = 'PRESENT';
      });
      setStatuses(initial);
    }
  }, [roster]);

  const currentAY = academicYears?.find((ay) => ay.isCurrent) ?? academicYears?.[0];

  const markMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/attendance/mark', {
        courseId: selectedCourseId,
        academicYearId: currentAY?.id,
        date,
        topic: topic || undefined,
        records: Object.entries(statuses).map(([studentId, status]) => ({ studentId, status })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance-sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setTopic('');
    },
  });

  if (isStudent) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Attendance</h1>
          <p className="text-sm text-slate-500">Course-wise attendance percentage and lecture counts.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mySummary?.map((item) => (
            <div key={item.courseCode} className="rounded-xl border border-slate-200 bg-white p-5">
              <Badge variant={item.percentage >= 75 ? 'success' : 'warning'}>
                {item.percentage}%
              </Badge>
              <h3 className="mt-2.5 text-base font-bold text-slate-900">
                {item.courseCode} — {item.courseTitle}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Attended {item.present} of {item.total} sessions
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Attendance Register</h1>
        <p className="text-sm text-slate-500">
          Mark daily lecture attendance and review session history.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Course</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {courses?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Session Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Lecture Topic</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. B-Trees & Indexing"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Roll No</th>
                <th className="px-4 py-2.5">Student Name</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roster?.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{s.rollNumber}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-800">{s.user.fullName}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as AttendanceStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatuses((prev) => ({ ...prev, [s.id]: st }))}
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                              statuses[s.id] === st
                                ? 'bg-[#2563EB] text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        )
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-end gap-3">
          {markMutation.isSuccess && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
              <CheckCircle2 className="h-4 w-4" /> Attendance saved!
            </span>
          )}
          <button
            type="button"
            disabled={!roster?.length || markMutation.isPending}
            onClick={() => markMutation.mutate()}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {markMutation.isPending ? 'Saving...' : 'Submit Attendance'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Recent Sessions</h3>
        <div className="mt-3 divide-y divide-slate-100">
          {sessions?.map((sess) => {
            const present = sess.records.filter(
              (r) => r.status === 'PRESENT' || r.status === 'LATE'
            ).length;
            return (
              <div key={sess.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <p className="font-medium text-slate-800">
                    {sess.topic || 'Regular Lecture Session'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {new Date(sess.date).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={statusBadgeVariant('PRESENT')}>
                  {present} / {sess.records.length} Present
                </Badge>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
