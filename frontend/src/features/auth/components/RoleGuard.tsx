'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';
import type { UserRole } from '../types/auth.types';

interface RoleGuardProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export default function RoleGuard({ allowedRole, children }: RoleGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/login');
    } else if (user.role !== allowedRole) {
      router.replace('/unauthorized');
    }
  }, [isLoading, isAuthenticated, user, allowedRole, router]);

  if (isLoading || !isAuthenticated || !user || user.role !== allowedRole) {
    return <p className="p-6 text-center">Loading...</p>;
  }

  return <>{children}</>;
}