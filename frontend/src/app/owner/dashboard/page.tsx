import DashboardLayout from '@/features/auth/components/DashboardLayout';
import DashboardOverview from '@/features/auth/components/DashboardOverview';
import RoleGuard from '@/features/auth/components/RoleGuard';

export default function OwnerDashboard() {
  return (
    <RoleGuard allowedRole="owner">
      <DashboardLayout title="Owner Dashboard">
        <DashboardOverview role="owner" />
      </DashboardLayout>
    </RoleGuard>
  );
}
