import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { CreditCard, Download, FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  useAcademicYears,
  useFeeLedgers,
  useFeeStructures,
  useFeeTransactions,
  usePrograms,
} from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { DataTable } from '../../components/ui/DataTable';
import { Badge, statusBadgeVariant } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { useAuthStore } from '../../store/authStore';
import type { FeeTransaction, PaymentMode, StudentFeeLedger } from '../../types';

export function FeesPage() {
  const user = useAuthStore((s) => s.user);
  const canCollect =
    user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || user?.role === 'FINANCE_OFFICER';
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'ledgers' | 'transactions' | 'structures'>('ledgers');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState('');

  const [collectModal, setCollectModal] = useState<StudentFeeLedger | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [referenceNo, setReferenceNo] = useState('');
  const [remarks, setRemarks] = useState('');

  const [structModal, setStructModal] = useState(false);
  const [editingStructId, setEditingStructId] = useState<string | null>(null);
  const [structForm, setStructForm] = useState({
    name: '',
    programId: '',
    academicYearId: '',
    semesterNumber: 1,
    tuitionFee: 80000,
    labFee: 10000,
    libraryFee: 3000,
    examFee: 5000,
    otherFee: 2000,
    dueDate: new Date().toISOString().slice(0, 10),
  });

  const { data: ledgersData, isLoading: ledgersLoading } = useFeeLedgers({
    page,
    limit: 15,
    search: search || undefined,
    status: statusFilter || undefined,
  });
  const { data: txData, isLoading: txLoading } = useFeeTransactions({
    page,
    limit: 15,
    search: search || undefined,
  });
  const { data: structures } = useFeeStructures();
  const { data: programs } = usePrograms();
  const { data: academicYears } = useAcademicYears();

  const collectMutation = useMutation({
    mutationFn: () =>
      apiClient.post('/fees/payments', {
        ledgerId: collectModal!.id,
        amount: Number(paymentAmount),
        paymentMode,
        referenceNo: referenceNo || undefined,
        remarks: remarks || undefined,
      }),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['fee-ledgers'] });
      queryClient.invalidateQueries({ queryKey: ['fee-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setCollectModal(null);
      setPaymentAmount('');
      setReferenceNo('');
      setRemarks('');
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to record payment')),
  });

  const saveStructureMutation = useMutation({
    mutationFn: () =>
      editingStructId
        ? apiClient.patch(`/fees/structures/${editingStructId}`, structForm)
        : apiClient.post('/fees/structures', structForm),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['fee-structures'] });
      queryClient.invalidateQueries({ queryKey: ['fee-ledgers'] });
      setStructModal(false);
      setEditingStructId(null);
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save fee structure')),
  });

  const deleteStructureMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/fees/structures/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['fee-structures'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Cannot delete fee structure')),
  });

  const downloadReceipt = async (txId: string, receiptNo: string) => {
    const res = await apiClient.get(`/fees/transactions/${txId}/receipt`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receiptNo}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportLedgers = async () => {
    const res = await apiClient.get('/fees/ledgers/export', { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fee-ledgers.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  const ledgerColumns: ColumnDef<StudentFeeLedger, unknown>[] = [
    {
      id: 'student',
      header: 'Student',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.student.user.fullName}</p>
          <p className="font-mono text-xs text-slate-500">
            {row.original.student.rollNumber} • {row.original.student.program.code}
          </p>
        </div>
      ),
    },
    {
      id: 'feeHead',
      header: 'Fee Structure',
      cell: ({ row }) => <span>{row.original.feeStructure.name}</span>,
    },
    {
      id: 'totalDue',
      header: 'Total Due',
      cell: ({ row }) => `₹${Number(row.original.totalDue).toLocaleString('en-IN')}`,
    },
    {
      id: 'totalPaid',
      header: 'Paid',
      cell: ({ row }) => (
        <span className="font-medium text-emerald-600">
          ₹{Number(row.original.totalPaid).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      id: 'balance',
      header: 'Balance',
      cell: ({ row }) => (
        <span className="font-semibold text-slate-900">
          ₹{Number(row.original.balance).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <Badge variant={statusBadgeVariant(row.original.status)}>{row.original.status}</Badge>
      ),
    },
    ...(canCollect
      ? [
          {
            id: 'actions',
            header: 'Action',
            cell: ({ row }: { row: { original: StudentFeeLedger } }) =>
              Number(row.original.balance) > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setCollectModal(row.original);
                    setPaymentAmount(String(Number(row.original.balance)));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  <CreditCard className="h-3.5 w-3.5" /> Collect
                </button>
              ) : (
                <span className="text-xs text-slate-400">Cleared</span>
              ),
          },
        ]
      : []),
  ];

  const txColumns: ColumnDef<FeeTransaction, unknown>[] = [
    {
      accessorKey: 'receiptNumber',
      header: 'Receipt #',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {row.original.receiptNumber}
        </span>
      ),
    },
    {
      id: 'student',
      header: 'Student',
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-slate-900">{row.original.student.user.fullName}</p>
          <p className="text-xs text-slate-500">{row.original.student.rollNumber}</p>
        </div>
      ),
    },
    {
      id: 'amount',
      header: 'Amount',
      cell: ({ row }) => (
        <span className="font-semibold text-emerald-600">
          ₹{Number(row.original.amount).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      accessorKey: 'paymentMode',
      header: 'Mode',
      cell: ({ row }) => <Badge variant="info">{row.original.paymentMode}</Badge>,
    },
    {
      accessorKey: 'paidAt',
      header: 'Paid On',
      cell: ({ row }) => new Date(row.original.paidAt).toLocaleDateString(),
    },
    {
      id: 'receipt',
      header: 'PDF Receipt',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => downloadReceipt(row.original.id, row.original.receiptNumber)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <FileText className="h-3.5 w-3.5" /> PDF
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fees & Finance</h1>
          <p className="text-sm text-slate-500">
            Student fee ledgers, payment collection, PDF receipts, and fee structures.
          </p>
        </div>
        {canCollect && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={exportLedgers}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" /> Export Excel
            </button>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                setEditingStructId(null);
                setStructForm({
                  name: '',
                  programId: programs?.[0]?.id ?? '',
                  academicYearId: academicYears?.find((a) => a.isCurrent)?.id ?? academicYears?.[0]?.id ?? '',
                  semesterNumber: 1,
                  tuitionFee: 80000,
                  labFee: 10000,
                  libraryFee: 3000,
                  examFee: 5000,
                  otherFee: 2000,
                  dueDate: new Date().toISOString().slice(0, 10),
                });
                setStructModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" /> New Fee Structure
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
          { key: 'ledgers', label: 'Fee Ledgers' },
          { key: 'transactions', label: 'Transactions & Receipts' },
          { key: 'structures', label: 'Fee Structures' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key as typeof tab);
              setPage(1);
            }}
            className={`border-b-2 px-4 py-2.5 text-sm font-medium ${
              tab === t.key
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'ledgers' && (
        <DataTable
          data={ledgersData?.items ?? []}
          columns={ledgerColumns}
          isLoading={ledgersLoading}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          page={ledgersData?.meta.page ?? 1}
          totalPages={ledgersData?.meta.totalPages ?? 1}
          totalItems={ledgersData?.meta.total}
          onPageChange={setPage}
          toolbarExtra={
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="">All Statuses</option>
              <option value="PAID">PAID</option>
              <option value="PARTIAL">PARTIAL</option>
              <option value="PENDING">PENDING</option>
              <option value="OVERDUE">OVERDUE</option>
            </select>
          }
        />
      )}

      {tab === 'transactions' && (
        <DataTable
          data={txData?.items ?? []}
          columns={txColumns}
          isLoading={txLoading}
          searchValue={search}
          onSearchChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          searchPlaceholder="Search by receipt #, roll no, student..."
          page={txData?.meta.page ?? 1}
          totalPages={txData?.meta.totalPages ?? 1}
          totalItems={txData?.meta.total}
          onPageChange={setPage}
        />
      )}

      {tab === 'structures' && (
        <div className="grid gap-4 md:grid-cols-2">
          {structures?.map((s) => (
            <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <Badge variant="info">{s.program.code}</Badge>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">
                    Sem {s.semesterNumber} • AY {s.academicYear.name}
                  </span>
                  {canCollect && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStructId(s.id);
                          setStructForm({
                            name: s.name,
                            programId: s.programId,
                            academicYearId: s.academicYearId,
                            semesterNumber: s.semesterNumber,
                            tuitionFee: Number(s.tuitionFee),
                            labFee: Number(s.labFee),
                            libraryFee: Number(s.libraryFee),
                            examFee: Number(s.examFee),
                            otherFee: Number(s.otherFee),
                            dueDate: s.dueDate.slice(0, 10),
                          });
                          setStructModal(true);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete fee structure ${s.name}?`)) {
                            deleteStructureMutation.mutate(s.id);
                          }
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <h3 className="mt-2 text-base font-bold text-slate-900">{s.name}</h3>
              <p className="mt-2 text-xl font-bold text-[#2563EB]">
                ₹{Number(s.totalAmount).toLocaleString('en-IN')}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Tuition: ₹{Number(s.tuitionFee).toLocaleString('en-IN')} • Lab: ₹
                {Number(s.labFee).toLocaleString('en-IN')} • Exam: ₹
                {Number(s.examFee).toLocaleString('en-IN')}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(collectModal)}
        onClose={() => setCollectModal(null)}
        title="Collect Fee Payment"
        subtitle={
          collectModal
            ? `${collectModal.student.user.fullName} (${collectModal.student.rollNumber})`
            : ''
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Amount (INR)</label>
            <input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Payment Mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="CARD">CARD</option>
              <option value="NET_BANKING">NET BANKING</option>
              <option value="CASH">CASH</option>
              <option value="CHEQUE">CHEQUE</option>
              <option value="DD">DD</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Reference / UTR No.</label>
            <input
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="Optional transaction reference"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Remarks</label>
            <input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCollectModal(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={collectMutation.isPending}
              onClick={() => collectMutation.mutate()}
              className="rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              {collectMutation.isPending ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={structModal}
        onClose={() => setStructModal(false)}
        title={editingStructId ? 'Edit Fee Structure' : 'Create Fee Structure'}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-xs font-semibold text-slate-700">Structure Name</label>
            <input
              value={structForm.name}
              onChange={(e) => setStructForm({ ...structForm, name: e.target.value })}
              placeholder="B.Tech CSE Semester 6 Fee"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Program</label>
            <select
              value={structForm.programId}
              onChange={(e) => setStructForm({ ...structForm, programId: e.target.value })}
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
              value={structForm.academicYearId}
              onChange={(e) => setStructForm({ ...structForm, academicYearId: e.target.value })}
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
          <div>
            <label className="text-xs font-semibold text-slate-700">Semester</label>
            <input
              type="number"
              value={structForm.semesterNumber}
              onChange={(e) =>
                setStructForm({ ...structForm, semesterNumber: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Tuition Fee</label>
            <input
              type="number"
              value={structForm.tuitionFee}
              onChange={(e) =>
                setStructForm({ ...structForm, tuitionFee: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => saveStructureMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingStructId ? 'Update Fee Structure' : 'Create & Provision Ledgers'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
