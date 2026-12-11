import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { useAuditLogs } from '../../api/hooks';
import { DataTable } from '../../components/ui/DataTable';
import { Badge } from '../../components/ui/Badge';
import type { AuditLog } from '../../types';

export function AuditPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const { data, isLoading } = useAuditLogs({
    page,
    limit: 20,
    search: search || undefined,
    action: actionFilter || undefined,
  });

  const columns: ColumnDef<AuditLog, unknown>[] = [
    {
      accessorKey: 'createdAt',
      header: 'Timestamp',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-slate-500">
          {new Date(row.original.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      id: 'actor',
      header: 'Actor',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.userEmail || 'System'}</p>
          <p className="text-[11px] text-slate-500">{row.original.userRole || '—'}</p>
        </div>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Action',
      cell: ({ row }) => <Badge variant="info">{row.original.action}</Badge>,
    },
    {
      accessorKey: 'entity',
      header: 'Module',
      cell: ({ row }) => <span className="font-medium">{row.original.entity}</span>,
    },
    {
      id: 'endpoint',
      header: 'Endpoint',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-slate-600">
          {row.original.method} {row.original.path}
        </span>
      ),
    },
    {
      accessorKey: 'statusCode',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={row.original.statusCode < 400 ? 'success' : 'danger'}>
          {row.original.statusCode}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Security & Audit Trail</h1>
        <p className="text-sm text-slate-500">
          Immutable log of all mutations, logins, and administrative actions.
        </p>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        isLoading={isLoading}
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search by actor email, module, path..."
        page={data?.meta.page ?? 1}
        totalPages={data?.meta.totalPages ?? 1}
        totalItems={data?.meta.total}
        onPageChange={setPage}
        toolbarExtra={
          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Actions</option>
            <option value="LOGIN">LOGIN</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </select>
        }
      />
    </div>
  );
}
