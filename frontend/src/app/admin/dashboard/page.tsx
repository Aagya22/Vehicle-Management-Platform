
import DashboardLayout from '@/features/auth/components/DashboardLayout';
import DashboardOverview from '@/features/auth/components/DashboardOverview';
import RoleGuard from '@/features/auth/components/RoleGuard';

export default function AdminDashboard() {
  return (
    <RoleGuard allowedRole="admin">
      <DashboardLayout title="Admin Dashboard">
        <DashboardOverview role="admin" />
      </DashboardLayout>
    </RoleGuard>
  );
}
