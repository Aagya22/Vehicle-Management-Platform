'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AxiosError } from 'axios';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

import { authService } from '../services/auth.services';
import { useAuth } from '../hooks/useAuth';

const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1, 'Password is required'),
});

type DeleteAccountFormData = z.infer<typeof deleteAccountSchema>;

export default function DeleteAccountPage() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountFormData>({
    resolver: zodResolver(deleteAccountSchema),
  });

  const onSubmit = async (data: DeleteAccountFormData) => {
    setServerError('');

    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your account? This action cannot be undone.',
    );

    if (!confirmed) return;

    try {
      await authService.deleteAccount(data.currentPassword);

      clearSession();
      router.replace('/login?accountDeleted=true');
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;

      setServerError(
        axiosError.response?.data?.message ||
          'Unable to delete your account. Please check your password and try again.',
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Delete Account
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage the permanent removal of your account.
        </p>
      </div>

      <section className="overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm">
        <div className="flex items-start gap-4 border-b border-red-100 bg-red-50/70 px-6 py-5 sm:px-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
            <AlertTriangle size={22} />
          </div>
          <div>
            <h3 className="font-semibold text-red-900">
              Permanently delete your account
            </h3>
            <p className="mt-1 text-sm leading-6 text-red-800">
              This action is permanent. You will lose access to your account
              and its associated information.
            </p>
          </div>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="max-w-2xl">
            <h4 className="text-sm font-semibold text-slate-800">
              Before you continue
            </h4>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Please make sure you understand the consequences before
              deleting your account. This action cannot be reversed
              through this page.
            </p>
          </div>

          <div className="flex max-w-2xl gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <ShieldAlert className="mt-0.5 shrink-0 text-amber-700" size={20} />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Password verification required
              </p>
              <p className="mt-1 text-xs leading-5 text-amber-800">
                Enter your current password to confirm that you own this
                account.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="max-w-xl space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirm Your Password
              </label>
              <input
                type="password"
                {...register('currentPassword')}
                autoComplete="current-password"
                placeholder="Enter your current password"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-100"
              />
              {errors.currentPassword && (
                <p className="mt-1.5 text-sm text-red-600">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>

            {serverError && (
              <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {serverError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-red-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Deleting Account...' : 'Permanently Delete Account'}
              </button>

              <Link
                href="/profile"
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
