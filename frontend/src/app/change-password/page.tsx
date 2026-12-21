'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/features/auth/components/DashboardLayout';
import ChangePasswordPage from '@/features/auth/pages/ChangePasswordPage';
import { useAuth } from '@/features/auth/hooks/useAuth';

export default function Page() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated || !user) {
    return <p className="p-6 text-center">Loading...</p>;
  }

  return (
    <DashboardLayout title="Change Password">
      <ChangePasswordPage />
    </DashboardLayout>
  );
}
