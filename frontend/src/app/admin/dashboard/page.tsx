import DashboardLayout from "@/features/auth/components/DashboardLayout";
import RoleGuard from "@/features/auth/components/RoleGuard";

export default function AdminDashboard() {
  return (
    <RoleGuard allowedRole="admin">
      <DashboardLayout title="Admin Dashboard" />
    </RoleGuard>
  );
}