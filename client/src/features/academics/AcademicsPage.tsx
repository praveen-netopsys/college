import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Building2, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCourses, useDepartments, usePrograms } from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuthStore } from '../../store/authStore';

export function AcademicsPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'departments' | 'programs' | 'courses'>('courses');
  const [actionError, setActionError] = useState('');

  const [deptModal, setDeptModal] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<string | null>(null);
  const [deptForm, setDeptForm] = useState({ code: '', name: '', hodName: '' });

  const [progModal, setProgModal] = useState(false);
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [progForm, setProgForm] = useState({
    code: '',
    name: '',
    degreeType: 'UG' as 'UG' | 'PG',
    durationYears: 4,
    totalSemesters: 8,
    departmentId: '',
  });

  const [courseModal, setCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState({
    code: '',
    title: '',
    credits: 4,
    semesterNumber: 1,
    programId: '',
    departmentId: '',
  });

  const { data: departments } = useDepartments();
  const { data: programs } = usePrograms();
  const { data: courses } = useCourses();

  const saveDept = useMutation({
    mutationFn: () =>
      editingDeptId
        ? apiClient.patch(`/academics/departments/${editingDeptId}`, deptForm)
        : apiClient.post('/academics/departments', deptForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setDeptModal(false);
      setEditingDeptId(null);
      setDeptForm({ code: '', name: '', hodName: '' });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save department')),
  });

  const deleteDept = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/academics/departments/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete department')),
  });

  const saveProg = useMutation({
    mutationFn: () =>
      editingProgId
        ? apiClient.patch(`/academics/programs/${editingProgId}`, progForm)
        : apiClient.post('/academics/programs', progForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['programs'] });
      setProgModal(false);
      setEditingProgId(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save program')),
  });

  const deleteProg = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/academics/programs/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['programs'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete program')),
  });

  const saveCourse = useMutation({
    mutationFn: () =>
      editingCourseId
        ? apiClient.patch(`/academics/courses/${editingCourseId}`, courseForm)
        : apiClient.post('/academics/courses', courseForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setCourseModal(false);
      setEditingCourseId(null);
      setCourseForm({
        code: '',
        title: '',
        credits: 4,
        semesterNumber: 1,
        programId: '',
        departmentId: '',
      });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save course')),
  });

  const deleteCourse = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/academics/courses/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete course')),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Academic Structure</h1>
          <p className="text-sm text-slate-500">
            Departments, degree programs, and semester course catalog.
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingDeptId(null);
                setDeptForm({ code: '', name: '', hodName: '' });
                setDeptModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" /> New Department
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProgId(null);
                setProgForm({
                  code: '',
                  name: '',
                  degreeType: 'UG',
                  durationYears: 4,
                  totalSemesters: 8,
                  departmentId: departments?.[0]?.id ?? '',
                });
                setProgModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" /> New Program
            </button>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                setEditingCourseId(null);
                setCourseForm({
                  code: '',
                  title: '',
                  credits: 4,
                  semesterNumber: 1,
                  programId: programs?.[0]?.id ?? '',
                  departmentId: departments?.[0]?.id ?? '',
                });
                setCourseModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" /> New Course
            </button>
          </div>
        )}
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'courses', label: 'Courses', icon: BookOpen },
          { key: 'programs', label: 'Programs', icon: Layers },
          { key: 'departments', label: 'Departments', icon: Building2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key as typeof tab)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === item.key
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'departments' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {departments?.map((d) => (
            <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <Badge variant="info">{d.code}</Badge>
                {canEdit && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDeptId(d.id);
                        setDeptForm({ code: d.code, name: d.name, hodName: d.hodName ?? '' });
                        setDeptModal(true);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete department ${d.name}?`)) deleteDept.mutate(d.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <h3 className="mt-2.5 text-base font-bold text-slate-900">{d.name}</h3>
              <p className="mt-1 text-xs text-slate-500">HOD: {d.hodName || 'Unassigned'}</p>
              <div className="mt-4 flex gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <span>{d._count?.students ?? 0} Students</span>
                <span>{d._count?.faculty ?? 0} Faculty</span>
                <span>{d._count?.courses ?? 0} Courses</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'programs' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {programs?.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant="purple">{p.code}</Badge>
                  <Badge variant="neutral">{p.degreeType}</Badge>
                </div>
                {canEdit && (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProgId(p.id);
                        setProgForm({
                          code: p.code,
                          name: p.name,
                          degreeType: p.degreeType,
                          durationYears: p.durationYears,
                          totalSemesters: p.totalSemesters,
                          departmentId: p.departmentId,
                        });
                        setProgModal(true);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete program ${p.name}?`)) deleteProg.mutate(p.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <h3 className="mt-2.5 text-base font-bold text-slate-900">{p.name}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Department: {p.department?.name} • {p.durationYears} Years ({p.totalSemesters}{' '}
                Semesters)
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'courses' && (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Course Title</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3">Semester</th>
                <th className="px-4 py-3">Credits</th>
                <th className="px-4 py-3">Assigned Faculty</th>
                {canEdit && <th className="px-4 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses?.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                    {c.code}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{c.title}</td>
                  <td className="px-4 py-3 text-slate-600">{c.program?.code}</td>
                  <td className="px-4 py-3 text-slate-600">Sem {c.semesterNumber}</td>
                  <td className="px-4 py-3 text-slate-600">{c.credits}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {c.faculty?.user.fullName ?? 'Unassigned'}
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseId(c.id);
                            setCourseForm({
                              code: c.code,
                              title: c.title,
                              credits: c.credits,
                              semesterNumber: c.semesterNumber,
                              programId: c.programId,
                              departmentId: c.departmentId,
                            });
                            setCourseModal(true);
                          }}
                          className="rounded p-1.5 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete course ${c.code}?`)) deleteCourse.mutate(c.id);
                          }}
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={deptModal}
        onClose={() => setDeptModal(false)}
        title={editingDeptId ? 'Edit Department' : 'Create Department'}
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Department Code</label>
            <input
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
              placeholder="CIVIL"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Department Name</label>
            <input
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              placeholder="Civil Engineering"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">HOD Name</label>
            <input
              value={deptForm.hodName}
              onChange={(e) => setDeptForm({ ...deptForm, hodName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => saveDept.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingDeptId ? 'Update Department' : 'Save Department'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={progModal}
        onClose={() => setProgModal(false)}
        title={editingProgId ? 'Edit Program' : 'Create Program'}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-700">Program Code</label>
            <input
              value={progForm.code}
              onChange={(e) => setProgForm({ ...progForm, code: e.target.value })}
              placeholder="BTECH-AI"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Program Name</label>
            <input
              value={progForm.name}
              onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Department</label>
            <select
              value={progForm.departmentId}
              onChange={(e) => setProgForm({ ...progForm, departmentId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Degree Type</label>
            <select
              value={progForm.degreeType}
              onChange={(e) => setProgForm({ ...progForm, degreeType: e.target.value as 'UG' | 'PG' })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="UG">UG</option>
              <option value="PG">PG</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Duration (Years)</label>
            <input
              type="number"
              value={progForm.durationYears}
              onChange={(e) => setProgForm({ ...progForm, durationYears: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Total Semesters</label>
            <input
              type="number"
              value={progForm.totalSemesters}
              onChange={(e) => setProgForm({ ...progForm, totalSemesters: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => saveProg.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingProgId ? 'Update Program' : 'Save Program'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={courseModal}
        onClose={() => setCourseModal(false)}
        title={editingCourseId ? 'Edit Course' : 'Create Course'}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-700">Course Code</label>
            <input
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              placeholder="CS401"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Course Title</label>
            <input
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              placeholder="Machine Learning"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Department</label>
            <select
              value={courseForm.departmentId}
              onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select department</option>
              {departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Program</label>
            <select
              value={courseForm.programId}
              onChange={(e) => setCourseForm({ ...courseForm, programId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select program</option>
              {programs?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Semester</label>
            <input
              type="number"
              value={courseForm.semesterNumber}
              onChange={(e) =>
                setCourseForm({ ...courseForm, semesterNumber: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Credits</label>
            <input
              type="number"
              value={courseForm.credits}
              onChange={(e) => setCourseForm({ ...courseForm, credits: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => saveCourse.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingCourseId ? 'Update Course' : 'Save Course'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
