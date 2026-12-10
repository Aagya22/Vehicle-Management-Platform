
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../../features/auth/hooks/useAuth';

import LoginPage from '../../features/auth/pages/LoginPage';
import RegisterPage from '../../features/auth/pages/RegisterPage';

function HomeRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <p className="p-6 text-center">Loading...</p>;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={`/${user.role}/dashboard`} replace />;
}

function CustomerDashboard() {
  const { user, logout } = useAuth();

  return (
    <DashboardLayout
      title="Customer Dashboard"
      fullName={user?.fullName || ''}
      logout={logout}
    />
  );
}

function OwnerDashboard() {
  const { user, logout } = useAuth();

  return (
    <DashboardLayout
      title="Owner Dashboard"
      fullName={user?.fullName || ''}
      logout={logout}
    />
  );
}

function AdminDashboard() {
  const { user, logout } = useAuth();

  return (
    <DashboardLayout
      title="Admin Dashboard"
      fullName={user?.fullName || ''}
      logout={logout}
    />
  );
}

function DashboardLayout({
  title,
  fullName,
  logout,
}: {
  title: string;
  fullName: string;
  logout: () => Promise<void>;
}) {
  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-5xl rounded-xl bg-white p-8 shadow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">{title}</h1>
            <p className="mt-2 text-gray-600">
              Welcome, {fullName}
            </p>
          </div>

          <button
            onClick={() => void logout()}
            className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>

        <p className="mt-8 text-gray-600">
          Your vehicle management dashboard will be implemented here.
        </p>
      </div>
    </main>
  );
}

function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Access Denied</h1>
        <p className="mt-3 text-gray-600">
          You are not authorized to access this page.
        </p>
        <a href="/" className="mt-5 inline-block text-blue-600">
          Go to home
        </a>
      </div>
    </main>
  );
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route
            path="/customer/dashboard"
            element={<CustomerDashboard />}
          />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['owner']} />}>
          <Route
            path="/owner/dashboard"
            element={<OwnerDashboard />}
          />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
