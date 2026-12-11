import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Lock, Mail, Phone, Shield, User as UserIcon } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/ui/Badge';

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, 'Enter your current password'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: 'New passwords do not match',
    path: ['confirmPassword'],
  });

type PasswordForm = z.infer<typeof passwordSchema>;

export function MyProfilePage() {
  const user = useAuthStore((s) => s.user);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = async (values: PasswordForm) => {
    setStatusMsg(null);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setStatusMsg({ type: 'ok', text: 'Password changed successfully.' });
      reset();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to change password.';
      setStatusMsg({ type: 'err', text: msg });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500">
          View your institutional account details and update your password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-lg font-bold text-white">
              {(user?.fullName || 'U').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{user?.fullName}</h2>
              <Badge variant="info">{user?.role.replace('_', ' ')}</Badge>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
            <div className="flex items-center gap-3 text-slate-700">
              <UserIcon className="h-4 w-4 text-slate-400" />
              <span className="font-medium">Full Name:</span>
              <span>{user?.fullName}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-700">
              <Mail className="h-4 w-4 text-slate-400" />
              <span className="font-medium">Email:</span>
              <span>{user?.email}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-700">
              <Phone className="h-4 w-4 text-slate-400" />
              <span className="font-medium">Phone:</span>
              <span>{user?.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-700">
              <Shield className="h-4 w-4 text-slate-400" />
              <span className="font-medium">Account Access:</span>
              <span>{user?.role}</span>
            </div>
          </div>
          <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Profile attributes are managed by administration. Only password updates are permitted here.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-base font-bold text-slate-900">Change Password</h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Enter your current password and choose a new password (minimum 6 characters).
          </p>

          {statusMsg && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                statusMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {statusMsg.type === 'ok' && <CheckCircle2 className="h-4 w-4" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4 max-w-md">
            <div>
              <label className="text-xs font-semibold text-slate-700">Current Password</label>
              <input
                type="password"
                {...register('currentPassword')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
              {errors.currentPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">New Password</label>
              <input
                type="password"
                {...register('newPassword')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
              {errors.newPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700">Confirm New Password</label>
              <input
                type="password"
                {...register('confirmPassword')}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#2563EB] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
