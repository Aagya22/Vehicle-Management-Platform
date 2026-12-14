import DashboardLayout from "@/features/auth/components/DashboardLayout";
import RoleGuard from "@/features/auth/components/RoleGuard";


export default function OwnerDashboard() {
  return (
    <RoleGuard allowedRole="owner">
      <DashboardLayout title="Owner Dashboard" />
    </RoleGuard>
  );
}