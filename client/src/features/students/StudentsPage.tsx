import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAcademicYears, useDepartments, usePrograms, useStudents } from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { DataTable } from '../../components/ui/DataTable';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuthStore } from '../../store/authStore';
import type { Student, StudentStatus } from '../../types';

const studentSchema = z.object({
  fullName: z.string().min(2, 'Full name required'),
  email: z.string().email('Valid email required'),
  phone: z.string().optional(),
  rollNumber: z.string().min(2, 'Roll number required'),
  admissionNumber: z.string().min(2, 'Admission number required'),
  departmentId: z.string().min(1, 'Department required'),
  programId: z.string().min(1, 'Program required'),
  academicYearId: z.string().min(1, 'Academic Year required'),
  currentSemester: z.coerce.number().int().min(1).max(10),
  section: z.string().min(1),
  batch: z.string().min(2),
});

type StudentForm = z.infer<typeof studentSchema>;

export function StudentsPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    currentSemester: 1,
    section: 'A',
    status: 'ACTIVE' as StudentStatus,
  });

  const [actionError, setActionError] = useState('');

  const { data, isLoading } = useStudents({
    page,
    limit: 15,
    search: search || undefined,
    departmentId: departmentId || undefined,
    status: status || undefined,
  });

  const { data: departments } = useDepartments();
  const { data: programs } = usePrograms();
  const { data: academicYears } = useAcademicYears();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentForm>({
    resolver: zodResolver(studentSchema),
    defaultValues: { currentSemester: 1, section: 'A', batch: '2025-2029' },
  });

  const createMutation = useMutation({
    mutationFn: (payload: StudentForm) => apiClient.post('/students', payload),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setModalOpen(false);
      reset();
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to admit student')),
  });

  const updateMutation = useMutation({
    mutationFn: () => apiClient.patch(`/students/${editingStudent!.id}`, editForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setEditingStudent(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to update student')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/students/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['students'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to delete student')),
  });

  const handleExport = async () => {
    const res = await apiClient.get('/students/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students-directory.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnDef<Student, unknown>[] = [
    {
      accessorKey: 'rollNumber',
      header: 'Roll No',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.original.rollNumber}
        </span>
      ),
    },
    {
      id: 'name',
      header: 'Student',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.user.fullName}</p>
          <p className="text-xs text-slate-500">{row.original.user.email}</p>
        </div>
      ),
    },
    {
      id: 'program',
      header: 'Program / Dept',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-800">{row.original.program.code}</p>
          <p className="text-xs text-slate-500">{row.original.department.code}</p>
        </div>
      ),
    },
    {
      id: 'semester',
      header: 'Sem / Sec',
      cell: ({ row }) => (
        <span>
          Sem {row.original.currentSemester} ({row.original.section})
        </span>
      ),
    },
    {
      accessorKey: 'batch',
      header: 'Batch',
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={statusBadgeVariant(row.original.status)}>{row.original.status}</Badge>
      ),
    },
    ...(canEdit
      ? [
          {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }: { row: { original: Student } }) => (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingStudent(row.original);
                    setEditForm({
                      fullName: row.original.user.fullName,
                      phone: row.original.user.phone || '',
                      currentSemester: row.original.currentSemester,
                      section: row.original.section,
                      status: row.original.status,
                    });
                  }}
                  title="Edit Student"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#2563EB]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete student ${row.original.user.fullName}?`)) {
                      deleteMutation.mutate(row.original.id);
                    }
                  }}
                  title="Delete Student"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Directory</h1>
          <p className="text-sm text-slate-500">
            Manage admissions, academic enrollment, and student profiles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" /> Export Excel
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setActionError('');
                reset({
                  fullName: '',
                  email: '',
                  phone: '',
                  rollNumber: '',
                  admissionNumber: '',
                  departmentId: departments?.[0]?.id ?? '',
                  programId: programs?.[0]?.id ?? '',
                  academicYearId: academicYears?.find((a) => a.isCurrent)?.id ?? academicYears?.[0]?.id ?? '',
                  currentSemester: 1,
                  section: 'A',
                  batch: '2025-2029',
                });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" /> Admit Student
            </button>
          )}
        </div>
      </div>

      {actionError && !modalOpen && !editingStudent && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by name, roll no, email..."
        page={data?.meta.page ?? 1}
        totalPages={data?.meta.totalPages ?? 1}
        totalItems={data?.meta.total}
        onPageChange={setPage}
        toolbarExtra={
          <>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Departments</option>
              {departments?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} — {d.name}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="GRADUATED">GRADUATED</option>
              <option value="DROPPED">DROPPED</option>
            </select>
          </>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Admit New Student"
        subtitle="Creates a user login and provisions matching semester fee ledger."
      >
        {actionError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {actionError}
          </div>
        )}
        <form
          onSubmit={handleSubmit((vals) => createMutation.mutate(vals))}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div>
            <label className="text-xs font-semibold text-slate-700">Full Name</label>
            <input
              {...register('fullName')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {errors.fullName && (
              <p className="text-xs text-rose-600">{errors.fullName.message}</p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              {...register('email')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {errors.email && <p className="text-xs text-rose-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Roll Number</label>
            <input
              {...register('rollNumber')}
              placeholder="25CSE010"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {errors.rollNumber && (
              <p className="text-xs text-rose-600">{errors.rollNumber.message}</p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Admission No</label>
            <input
              {...register('admissionNumber')}
              placeholder="ADM-2025-010"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
            {errors.admissionNumber && (
              <p className="text-xs text-rose-600">{errors.admissionNumber.message}</p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Department</label>
            <select
              {...register('departmentId')}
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
              {...register('programId')}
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
            <label className="text-xs font-semibold text-slate-700">Academic Year</label>
            <select
              {...register('academicYearId')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="">Select AY</option>
              {academicYears?.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-semibold text-slate-700">Sem</label>
              <input
                type="number"
                {...register('currentSemester')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Sec</label>
              <input
                {...register('section')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700">Batch</label>
              <input
                {...register('batch')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              {createMutation.isPending ? 'Saving...' : 'Admit Student'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title="Edit Student"
        subtitle={editingStudent ? `${editingStudent.rollNumber} • ${editingStudent.user.email}` : ''}
      >
        {actionError && (
          <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {actionError}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-700">Full Name</label>
            <input
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Phone</label>
            <input
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Semester</label>
            <input
              type="number"
              value={editForm.currentSemester}
              onChange={(e) => setEditForm({ ...editForm, currentSemester: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Section</label>
            <input
              value={editForm.section}
              onChange={(e) => setEditForm({ ...editForm, section: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value as StudentStatus })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="GRADUATED">GRADUATED</option>
              <option value="DROPPED">DROPPED</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {updateMutation.isPending ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
