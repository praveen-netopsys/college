import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useUsers } from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { DataTable } from '../../components/ui/DataTable';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import type { Role, User } from '../../types';

export function UsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [actionError, setActionError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: 'Password@123',
    role: 'ADMIN' as Role,
  });

  const { data, isLoading } = useUsers({
    page,
    limit: 15,
    search: search || undefined,
    role: roleFilter || undefined,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingUserId) {
        await apiClient.patch(`/users/${editingUserId}`, {
          fullName: form.fullName,
          role: form.role,
        });
        return;
      }
      await apiClient.post('/users', form);
    },
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setModalOpen(false);
      setEditingUserId(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save user')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/users/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete user')),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiClient.patch(`/users/${id}/status`, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });

  const columns: ColumnDef<User, unknown>[] = [
    {
      id: 'user',
      header: 'User',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.fullName}</p>
          <p className="text-xs text-slate-500">{row.original.email}</p>
        </div>
      ),
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => <Badge variant="purple">{row.original.role}</Badge>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? 'success' : 'danger'}>
          {row.original.isActive ? 'ACTIVE' : 'DISABLED'}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              toggleStatusMutation.mutate({
                id: row.original.id,
                isActive: !row.original.isActive,
              })
            }
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {row.original.isActive ? 'Disable' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingUserId(row.original.id);
              setForm({
                fullName: row.original.fullName,
                email: row.original.email,
                password: 'Password@123',
                role: row.original.role,
              });
              setModalOpen(true);
            }}
            className="rounded p-1.5 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete user ${row.original.fullName}?`)) {
                deleteMutation.mutate(row.original.id);
              }
            }}
            className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User & Access Management</h1>
          <p className="text-sm text-slate-500">
            Role-based accounts, permissions, and account activation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUserId(null);
            setForm({ fullName: '', email: '', password: 'Password@123', role: 'ADMIN' });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Create Staff User
        </button>
      </div>

      {actionError && (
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
        page={data?.meta.page ?? 1}
        totalPages={data?.meta.totalPages ?? 1}
        totalItems={data?.meta.total}
        onPageChange={setPage}
        toolbarExtra={
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Roles</option>
            <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            <option value="ADMIN">ADMIN</option>
            <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
            <option value="FACULTY">FACULTY</option>
            <option value="STUDENT">STUDENT</option>
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUserId ? 'Edit System User' : 'Create System User'}
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700">Full Name</label>
            <input
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          {!editingUserId && (
            <div>
              <label className="text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}
          <div>
            <label className="text-xs font-semibold text-slate-700">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="FINANCE_OFFICER">FINANCE_OFFICER</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              <option value="FACULTY">FACULTY</option>
              <option value="STUDENT">STUDENT</option>
            </select>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => saveMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingUserId ? 'Update User' : 'Create User'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
