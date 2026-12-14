'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '../hooks/useAuth';


interface DashboardLayoutProps {
  title: string;
}

export default function DashboardLayout({ title }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-5xl rounded-xl bg-white p-8 shadow">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{title}</h1>
          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <p className="mt-4 text-gray-600">
          Welcome, {user?.fullName}
        </p>
      </div>
    </main>
  );
}