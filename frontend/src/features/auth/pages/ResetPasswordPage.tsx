
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AxiosError } from 'axios';

import { authService } from '../services/auth.services';
import { useAuth } from '../hooks/useAuth';

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password cannot exceed 72 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [token, setToken] = useState('');
  const [tokenChecked, setTokenChecked] = useState(false);
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get('token') || '');
    setTokenChecked(true);
  }, []);

  const onSubmit = async (data: ResetPasswordFormData) => {
    setServerError('');

    if (!token) {
      setServerError('Invalid or missing password reset token.');
      return;
    }

    try {
      await authService.resetPassword(token, data.newPassword);

      clearSession();

      setSuccess(true);
    } catch (error) {
      const axiosError = error as AxiosError<{ message?: string }>;

      setServerError(
        axiosError.response?.data?.message ||
          'Unable to reset your password. The link may have expired.',
      );
    }
  };

  if (!tokenChecked) {
    return <p className="p-6 text-center">Checking reset link...</p>;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        {success ? (
          <>
            <h1 className="mb-3 text-3xl font-bold text-gray-900">
              Password Reset Successful
            </h1>

            <p className="mb-6 text-gray-600">
              Your password has been updated. Please sign in with your new
              password.
            </p>

            <Link
              href="/login"
              className="block w-full rounded-lg bg-blue-700 py-3 text-center font-semibold text-white hover:bg-blue-800"
            >
              Go to Login
            </Link>
          </>
        ) : (
          <>
            <h1 className="mb-2 text-3xl font-bold text-gray-900">
              Reset Password
            </h1>

            <p className="mb-8 text-gray-500">
              Enter and confirm your new password below.
            </p>

            {!token ? (
              <>
                <p className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  This reset link is invalid or missing its token.
                </p>

                <Link
                  href="/forgot-password"
                  className="font-semibold text-blue-600 hover:underline"
                >
                  Request another reset link
                </Link>
              </>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    New Password
                  </label>

                  <input
                    type="password"
                    {...register('newPassword')}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
                  />

                  {errors.newPassword && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.newPassword.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Confirm New Password
                  </label>

                  <input
                    type="password"
                    {...register('confirmPassword')}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-600"
                  />

                  {errors.confirmPassword && (
                    <p className="mt-1 text-sm text-red-600">
                      {errors.confirmPassword.message}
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
                  className="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {isSubmitting ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-gray-600">
              Remember your password?{' '}
              <Link
                href="/login"
                className="font-semibold text-blue-600 hover:underline"
              >
                Back to Login
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
