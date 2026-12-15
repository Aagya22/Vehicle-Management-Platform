
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AxiosError } from 'axios';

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

    if (!confirmed) {
      return;
    }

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
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-3xl font-bold text-red-700">
          Delete Account
        </h1>

        <p className="mb-6 text-gray-600">
          Deleting your account is permanent. Your account and associated
          information may no longer be recoverable.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Confirm Your Password
            </label>

            <input
              type="password"
              {...register('currentPassword')}
              autoComplete="current-password"
              placeholder="Enter your current password"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-red-600"
            />

            {errors.currentPassword && (
              <p className="mt-1 text-sm text-red-600">
                {errors.currentPassword.message}
              </p>
            )}
          </div>

          {serverError && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-red-700 py-3 font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            {isSubmitting ? 'Deleting...' : 'Permanently Delete Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          <Link
            href="/"
            className="font-semibold text-blue-600 hover:underline"
          >
            Cancel and Go Back
          </Link>
        </p>
      </div>
    </main>
  );
}
