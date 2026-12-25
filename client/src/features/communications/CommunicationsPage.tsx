import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { useAnnouncements } from '../../api/hooks';
import { apiClient, getApiErrorMessage } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';

export function CommunicationsPage() {
  const user = useAuthStore((s) => s.user);
  const canPublish =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.role === 'FINANCE_OFFICER' ||
    user?.role === 'FACULTY';
  const canDelete = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const queryClient = useQueryClient();

  const [category, setCategory] = useState('');
  const [actionError, setActionError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    isPinned: false,
  });

  const { data: announcements } = useAnnouncements(category || undefined);

  const saveMutation = useMutation({
    mutationFn: () =>
      editingId
        ? apiClient.patch(`/communications/${editingId}`, form)
        : apiClient.post('/communications', form),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setModalOpen(false);
      setEditingId(null);
      setForm({ title: '', content: '', category: 'GENERAL', isPinned: false });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to save notice')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/communications/${id}`),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
    },
    onError: (err) => setActionError(getApiErrorMessage(err, 'Failed to delete notice')),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Campus Communications</h1>
          <p className="text-sm text-slate-500">
            Official notices, exam circulars, and event announcements.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="GENERAL">GENERAL</option>
            <option value="ACADEMIC">ACADEMIC</option>
            <option value="EXAM">EXAM</option>
            <option value="FEES">FEES</option>
            <option value="EVENT">EVENT</option>
          </select>
          {canPublish && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm({ title: '', content: '', category: 'GENERAL', isPinned: false });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plus className="h-4 w-4" /> Publish Notice
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      <div className="space-y-3">
        {announcements?.map((a) => (
          <div
            key={a.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <Megaphone className="h-4 w-4 text-[#2563EB]" />
                <Badge variant="purple">{a.category}</Badge>
                {a.isPinned && (
                  <Badge variant="warning">
                    <Pin className="mr-1 h-3 w-3" /> Pinned
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1">
                {canPublish && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(a.id);
                      setForm({
                        title: a.title,
                        content: a.content,
                        category: a.category,
                        isPinned: a.isPinned,
                      });
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1 text-slate-400 hover:bg-blue-50 hover:text-[#2563EB]"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(a.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
            <h3 className="mt-2.5 text-base font-bold text-slate-900">{a.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{a.content}</p>
            <p className="mt-3 text-xs text-slate-400">
              Published by {a.publishedBy?.fullName ?? 'Administration'} •{' '}
              {new Date(a.publishedAt).toLocaleDateString()}
            </p>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Announcement' : 'Publish Announcement'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700">Title</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="GENERAL">GENERAL</option>
              <option value="ACADEMIC">ACADEMIC</option>
              <option value="EXAM">EXAM</option>
              <option value="FEES">FEES</option>
              <option value="EVENT">EVENT</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700">Content</label>
            <textarea
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
            />
            Pin this notice to top
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => saveMutation.mutate()}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              {editingId ? 'Update Notice' : 'Publish'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
