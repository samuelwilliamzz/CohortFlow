import { DashboardClient } from "./DashboardClient";
import { getDashboardData } from "@/lib/dashboard-data";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ cohort?: string; joinTrack?: string; checkin?: string; session?: string }>;
}) {
  const { cohort, joinTrack } = await searchParams;
  const data = await getDashboardData(cohort);
  return <DashboardClient data={data} initialJoinTrackId={joinTrack} />;
}
