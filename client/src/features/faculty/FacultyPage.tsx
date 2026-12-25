import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useDepartments, useFaculty } from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { DataTable } from '../../components/ui/DataTable';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuthStore } from '../../store/authStore';
import type { Faculty, FacultyStatus } from '../../types';

const facultySchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  employeeId: z.string().min(2),
  departmentId: z.string().min(1),
  designation: z.string().min(2),
  qualification: z.string().min(2),
  specialization: z.string().optional(),
  salary: z.coerce.number().positive(),
});

type FacultyForm = z.infer<typeof facultySchema>;

export function FacultyPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    designation: '',
    qualification: '',
    salary: 0,
    status: 'ACTIVE' as FacultyStatus,
  });

  const [actionError, setActionError] = useState('');

  const { data, isLoading } = useFaculty({
    page,
    limit: 15,
    search: search || undefined,
    departmentId: departmentId || undefined,
  });
  const { data: departments } = useDepartments();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FacultyForm>({
    resolver: zodResolver(facultySchema),
  });

  const createMutation = useMutation({
    mutationFn: (payload: FacultyForm) => apiClient.post('/faculty', payload),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      setModalOpen(false);
      reset();
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to create faculty')),
  });

  const updateMutation = useMutation({
    mutationFn: () => apiClient.patch(`/faculty/${editingFaculty!.id}`, editForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
      setEditingFaculty(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to update faculty')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/faculty/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['faculty'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to delete faculty')),
  });

  const columns: ColumnDef<Faculty, unknown>[] = [
    {
      accessorKey: 'employeeId',
      header: 'Employee ID',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.original.employeeId}
        </span>
      ),
    },
    {
      id: 'name',
      header: 'Faculty Member',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.user.fullName}</p>
          <p className="text-xs text-slate-500">{row.original.user.email}</p>
        </div>
      ),
    },
    {
      id: 'department',
      header: 'Department',
      cell: ({ row }) => <span>{row.original.department.code}</span>,
    },
    {
      accessorKey: 'designation',
      header: 'Designation',
    },
    {
      accessorKey: 'qualification',
      header: 'Qualification',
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
            cell: ({ row }: { row: { original: Faculty } }) => (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setEditingFaculty(row.original);
                    setEditForm({
                      fullName: row.original.user.fullName,
                      designation: row.original.designation,
                      qualification: row.original.qualification,
                      salary: Number(row.original.salary),
                      status: row.original.status,
                    });
                  }}
                  title="Edit Faculty"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-[#2563EB]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete faculty ${row.original.user.fullName}?`)) {
                      deleteMutation.mutate(row.original.id);
                    }
                  }}
                  title="Delete Faculty"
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
          <h1 className="text-2xl font-bold text-slate-900">Faculty Directory</h1>
          <p className="text-sm text-slate-500">
            Academic staff profiles, designations, and departmental assignments.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => {
              setActionError('');
              reset({
                fullName: '',
                email: '',
                employeeId: '',
                departmentId: departments?.[0]?.id ?? '',
                designation: 'Assistant Professor',
                qualification: 'M.Tech',
                salary: 75000,
              });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4" /> Add Faculty
          </button>
        )}
      </div>

      {actionError && !modalOpen && !editingFaculty && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search faculty by name, ID, designation..."
        page={data?.meta.page ?? 1}
        totalPages={data?.meta.totalPages ?? 1}
        totalItems={data?.meta.total}
        onPageChange={setPage}
        toolbarExtra={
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
                {d.code}
              </option>
            ))}
          </select>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Onboard Faculty Member">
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
            {errors.fullName && <p className="text-xs text-rose-600">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Email</label>
            <input
              type="email"
              {...register('email')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Employee ID</label>
            <input
              {...register('employeeId')}
              placeholder="FAC-2025-031"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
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
            <label className="text-xs font-semibold text-slate-700">Designation</label>
            <input
              {...register('designation')}
              placeholder="Assistant Professor"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Qualification</label>
            <input
              {...register('qualification')}
              placeholder="Ph.D. AI & ML"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Monthly Salary (INR)</label>
            <input
              type="number"
              {...register('salary')}
              placeholder="95000"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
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
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {createMutation.isPending ? 'Saving...' : 'Save Faculty'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingFaculty)}
        onClose={() => setEditingFaculty(null)}
        title="Edit Faculty Member"
        subtitle={editingFaculty ? `${editingFaculty.employeeId} • ${editingFaculty.user.email}` : ''}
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
            <label className="text-xs font-semibold text-slate-700">Designation</label>
            <input
              value={editForm.designation}
              onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Qualification</label>
            <input
              value={editForm.qualification}
              onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Salary (INR)</label>
            <input
              type="number"
              value={editForm.salary}
              onChange={(e) => setEditForm({ ...editForm, salary: Number(e.target.value) })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">Status</label>
            <select
              value={editForm.status}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value as FacultyStatus })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="ON_LEAVE">ON_LEAVE</option>
              <option value="RESIGNED">RESIGNED</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setEditingFaculty(null)}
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
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
