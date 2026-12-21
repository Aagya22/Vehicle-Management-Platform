import DashboardLayout from '@/features/auth/components/DashboardLayout';
import DashboardOverview from '@/features/auth/components/DashboardOverview';
import RoleGuard from '@/features/auth/components/RoleGuard';

export default function CustomerDashboard() {
  return (
    <RoleGuard allowedRole="customer">
      <DashboardLayout title="Customer Dashboard">
        <DashboardOverview role="customer" />
      </DashboardLayout>
    </RoleGuard>
  );
}
