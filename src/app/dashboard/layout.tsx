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
      <div className="min-h-screen min-w-0 overflow-x-clip bg-canvas">
        <Sidebar />
        <div className="min-w-0 lg:pl-[260px]">
          {children}
        </div>
      </div>
    </RoleProvider>
  );
}
