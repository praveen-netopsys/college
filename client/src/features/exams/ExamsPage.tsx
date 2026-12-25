import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { useAcademicYears, useCourses } from '../../api/hooks';
import { useAuthStore } from '../../store/authStore';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export function ExamsPage() {
  const user = useAuthStore((s) => s.user);
  const isStudent = user?.role === 'STUDENT';
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const canGrade = isAdmin || user?.role === 'FACULTY';
  const queryClient = useQueryClient();

  const [gradingScheduleId, setGradingScheduleId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [marksDraft, setMarksDraft] = useState<Record<string, { marks: number; absent: boolean }>>({});

  const [examModal, setExamModal] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examForm, setExamForm] = useState({
    name: '',
    examType: 'MID_TERM',
    academicYearId: '',
    semesterNumber: 5,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    status: 'SCHEDULED',
  });

  const [scheduleModalExamId, setScheduleModalExamId] = useState<string | null>(null);
  const [scheduleForm, setScheduleForm] = useState({
    courseId: '',
    examDate: new Date().toISOString().slice(0, 10),
    startTime: '09:30',
    endTime: '11:30',
    room: 'Exam Hall A',
    maxMarks: 100,
    passingMarks: 40,
  });

  const { data: academicYears } = useAcademicYears();
  const { data: courses } = useCourses();

  const { data: exams } = useQuery({
    queryKey: ['exams'],
    queryFn: async () => {
      const { data } = await apiClient.get('/exams');
      return data.data as Array<{
        id: string;
        name: string;
        examType: string;
        academicYearId: string;
        semesterNumber: number;
        startDate: string;
        endDate: string;
        status: string;
        schedules: Array<{
          id: string;
          examDate: string;
          startTime: string;
          endTime: string;
          room: string;
          maxMarks: number;
          course: { code: string; title: string };
        }>;
      }>;
    },
  });

  const { data: myResults } = useQuery({
    queryKey: ['my-exam-results'],
    enabled: isStudent,
    queryFn: async () => {
      const { data } = await apiClient.get('/exams/my-results');
      return data.data as Array<{
        id: string;
        marksObtained: string | number;
        grade: string;
        isAbsent: boolean;
        examSchedule: {
          maxMarks: number;
          exam: { name: string };
          course: { code: string; title: string };
        };
      }>;
    },
  });

  const { data: marksData } = useQuery({
    queryKey: ['schedule-marks', gradingScheduleId],
    enabled: Boolean(gradingScheduleId),
    queryFn: async () => {
      const { data } = await apiClient.get(`/exams/schedules/${gradingScheduleId}/marks`);
      return data.data as {
        schedule: {
          maxMarks: number;
          course: { code: string; title: string };
          marks: Array<{ studentId: string; marksObtained: string | number; isAbsent: boolean }>;
        };
        students: Array<{ id: string; rollNumber: string; user: { fullName: string } }>;
      };
    },
  });

  const saveExamMutation = useMutation({
    mutationFn: () =>
      editingExamId
        ? apiClient.patch(`/exams/${editingExamId}`, examForm)
        : apiClient.post('/exams', examForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setExamModal(false);
      setEditingExamId(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save exam')),
  });

  const deleteExamMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/exams/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete exam')),
  });

  const createScheduleMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/exams/schedules', { ...scheduleForm, examId: scheduleModalExamId }),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setScheduleModalExamId(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to add subject schedule')),
  });

  const deleteScheduleMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/exams/schedules/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['exams'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete schedule')),
  });

  const saveMarksMutation = useMutation({
    mutationFn: () => {
      const entries = (marksData?.students ?? []).map((s) => {
        const existing = marksData?.schedule.marks.find((m) => m.studentId === s.id);
        const draft = marksDraft[s.id];
        return {
          studentId: s.id,
          marksObtained: draft ? draft.marks : Number(existing?.marksObtained ?? 0),
          isAbsent: draft ? draft.absent : Boolean(existing?.isAbsent ?? false),
        };
      });
      return apiClient.post(`/exams/schedules/${gradingScheduleId}/marks`, { entries });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] });
      setGradingScheduleId(null);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Examinations & Results</h1>
          <p className="text-sm text-slate-500">
            Exam timetables, hall tickets, marks entry, and grade sheets.
          </p>
        </div>
        <div className="no-print flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" /> Print Schedule / Results
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setEditingExamId(null);
                setExamForm({
                  name: '',
                  examType: 'MID_TERM',
                  academicYearId: academicYears?.[0]?.id ?? '',
                  semesterNumber: 5,
                  startDate: new Date().toISOString().slice(0, 10),
                  endDate: new Date().toISOString().slice(0, 10),
                  status: 'SCHEDULED',
                });
                setExamModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" /> Create Exam
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      {isStudent && myResults && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">My Grade Sheet</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Exam</th>
                  <th className="px-4 py-2.5">Course</th>
                  <th className="px-4 py-2.5">Marks</th>
                  <th className="px-4 py-2.5">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myResults.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 text-slate-700">{r.examSchedule.exam.name}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {r.examSchedule.course.code} — {r.examSchedule.course.title}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">
                      {Number(r.marksObtained)} / {r.examSchedule.maxMarks}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant="info">{r.grade}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {exams?.map((exam) => (
          <div key={exam.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">{exam.name}</h3>
                <p className="text-xs text-slate-500">
                  {exam.examType} • Semester {exam.semesterNumber}
                </p>
              </div>
              <div className="no-print flex items-center gap-2">
                <Badge variant={statusBadgeVariant(exam.status)}>{exam.status}</Badge>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleForm({
                          courseId: courses?.[0]?.id ?? '',
                          examDate: new Date().toISOString().slice(0, 10),
                          startTime: '09:30',
                          endTime: '11:30',
                          room: 'Exam Hall A',
                          maxMarks: 100,
                          passingMarks: 40,
                        });
                        setScheduleModalExamId(exam.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Subject
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingExamId(exam.id);
                        setExamForm({
                          name: exam.name,
                          examType: exam.examType,
                          academicYearId: exam.academicYearId,
                          semesterNumber: exam.semesterNumber,
                          startDate: exam.startDate.slice(0, 10),
                          endDate: exam.endDate.slice(0, 10),
                          status: exam.status,
                        });
                        setExamModal(true);
                      }}
                      className="rounded p-1.5 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete exam ${exam.name}?`)) {
                          deleteExamMutation.mutate(exam.id);
                        }
                      }}
                      className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Course</th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Room</th>
                    {canGrade && <th className="no-print px-3 py-2">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exam.schedules.map((sch) => (
                    <tr key={sch.id}>
                      <td className="px-3 py-2 font-medium text-slate-900">
                        {sch.course.code} — {sch.course.title}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {new Date(sch.examDate).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {sch.startTime} - {sch.endTime}
                      </td>
                      <td className="px-3 py-2 text-slate-600">{sch.room}</td>
                      {canGrade && (
                        <td className="no-print px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMarksDraft({});
                                setGradingScheduleId(sch.id);
                              }}
                              className="rounded-lg bg-[#2563EB] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                            >
                              Enter Marks
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm('Remove subject from exam schedule?')) {
                                    deleteScheduleMutation.mutate(sch.id);
                                  }
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={examModal}
        onClose={() => setExamModal(false)}
        title={editingExamId ? 'Edit Exam' : 'Create Examination'}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">Exam Name</label>
            <input
              value={examForm.name}
              onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Type</label>
            <select
              value={examForm.examType}
              onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="INTERNAL">INTERNAL</option>
              <option value="MID_TERM">MID_TERM</option>
              <option value="END_SEM">END_SEM</option>
              <option value="PRACTICAL">PRACTICAL</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Academic Year</label>
            <select
              value={examForm.academicYearId}
              onChange={(e) => setExamForm({ ...examForm, academicYearId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {academicYears?.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Semester</label>
            <input
              type="number"
              value={examForm.semesterNumber}
              onChange={(e) => setExamForm({ ...examForm, semesterNumber: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Status</label>
            <select
              value={examForm.status}
              onChange={(e) => setExamForm({ ...examForm, status: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="ONGOING">ONGOING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="PUBLISHED">PUBLISHED</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Start Date</label>
            <input
              type="date"
              value={examForm.startDate}
              onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">End Date</label>
            <input
              type="date"
              value={examForm.endDate}
              onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => saveExamMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingExamId ? 'Update Exam' : 'Create Exam'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(scheduleModalExamId)}
        onClose={() => setScheduleModalExamId(null)}
        title="Add Subject to Exam Schedule"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">Course</label>
            <select
              value={scheduleForm.courseId}
              onChange={(e) => setScheduleForm({ ...scheduleForm, courseId: e.target.value })}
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
            <label className="text-xs font-semibold text-slate-700">Exam Date</label>
            <input
              type="date"
              value={scheduleForm.examDate}
              onChange={(e) => setScheduleForm({ ...scheduleForm, examDate: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Room</label>
            <input
              value={scheduleForm.room}
              onChange={(e) => setScheduleForm({ ...scheduleForm, room: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Start Time</label>
            <input
              value={scheduleForm.startTime}
              onChange={(e) => setScheduleForm({ ...scheduleForm, startTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">End Time</label>
            <input
              value={scheduleForm.endTime}
              onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => createScheduleMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              Add Subject Schedule
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(gradingScheduleId)}
        onClose={() => setGradingScheduleId(null)}
        title="Enter Examination Marks"
        subtitle={
          marksData
            ? `${marksData.schedule.course.code} — ${marksData.schedule.course.title} (Max: ${marksData.schedule.maxMarks})`
            : ''
        }
        maxWidth="xl"
      >
        <div className="space-y-4">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Roll No</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2">Marks</th>
                <th className="px-3 py-2">Absent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {marksData?.students.map((st) => {
                const existing = marksData.schedule.marks.find((m) => m.studentId === st.id);
                const currentVal = marksDraft[st.id]?.marks ?? Number(existing?.marksObtained ?? 0);
                const currentAbs = marksDraft[st.id]?.absent ?? Boolean(existing?.isAbsent ?? false);
                return (
                  <tr key={st.id}>
                    <td className="px-3 py-2 font-mono text-xs">{st.rollNumber}</td>
                    <td className="px-3 py-2 font-medium">{st.user.fullName}</td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        max={marksData.schedule.maxMarks}
                        disabled={currentAbs}
                        value={currentVal}
                        onChange={(e) =>
                          setMarksDraft((prev) => ({
                            ...prev,
                            [st.id]: { marks: Number(e.target.value), absent: currentAbs },
                          }))
                        }
                        className="w-24 rounded-lg border border-slate-200 px-2.5 py-1 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={currentAbs}
                        onChange={(e) =>
                          setMarksDraft((prev) => ({
                            ...prev,
                            [st.id]: { marks: currentVal, absent: e.target.checked },
                          }))
                        }
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGradingScheduleId(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => saveMarksMutation.mutate()}
              className="rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Marks
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
