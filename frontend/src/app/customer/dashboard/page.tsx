import DashboardLayout from "@/features/auth/components/DashboardLayout";
import RoleGuard from "@/features/auth/components/RoleGuard";


export default function CustomerDashboard() {
  return (
    <RoleGuard allowedRole="customer">
      <DashboardLayout title="Customer Dashboard" />
    </RoleGuard>
  );
}