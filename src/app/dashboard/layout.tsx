import { RoleProvider } from "@/components/dashboard/RoleContext";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { getDashboardRole } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const role = await getDashboardRole();
  return (
    <RoleProvider initialRole={role}>
      <div className="min-h-screen bg-canvas">
        <Sidebar />
        <div className="lg:pl-[260px]">
          {children}
        </div>
      </div>
    </RoleProvider>
  );
}
