
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import DashboardLayout from '@/features/auth/components/DashboardLayout';
import AccountSettingsPage from '@/features/auth/pages/AccountSettingsPage';
import { useAuth } from '@/features/auth/hooks/useAuth';

export default function SettingsRoute() {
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
    <DashboardLayout title="Account Settings">
      <AccountSettingsPage />
    </DashboardLayout>
  );
}
