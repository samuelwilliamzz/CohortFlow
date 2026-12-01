import Link from "next/link";
import { redirect } from "next/navigation";
import { Award, ExternalLink, Linkedin, Mail, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ProfileForm } from "@/components/dashboard/ProfileForm";

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, email, role, phone, organization, bio, linkedin_url, portfolio_url")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError || !profile) {
    return <ProfilePageState title="Profile unavailable" message="Your CohortFlow profile could not be loaded." />;
  }

  const [{ data: enrollments }, { data: certificates }] = await Promise.all([
    supabase
      .from("enrollments")
      .select("id, exam_taken, track_id, cohort_id, tracks(name), cohorts(title)")
      .eq("user_id", user.id),
    supabase
      .from("enrollments")
      .select("certificate_code, cohort_id, track_id, cohorts(title), tracks(name)")
      .eq("user_id", user.id)
      .not("certificate_code", "is", null),
  ]);

  const initials = (profile.full_name || profile.email || "CohortFlow user")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-2xl border border-border bg-white p-6 shadow-soft">
          <span className="grid h-20 w-20 place-items-center rounded-2xl bg-indigo/10 text-xl font-extrabold text-indigo">{initials}</span>
          <h1 className="mt-5 text-xl font-extrabold text-navy">{profile.full_name || "CohortFlow user"}</h1>
          <span className="mt-2 inline-flex rounded-full bg-indigo/10 px-3 py-1.5 text-xs font-bold text-indigo">{profile.role === "organizer" ? "Organizer" : profile.role === "facilitator" ? "Facilitator" : "Participant"}</span>
          <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 text-sm text-slate-500">
            {profile.email && <span className="flex items-center gap-2"><Mail size={15} /> {profile.email}</span>}
            {profile.organization && <span className="flex items-center gap-2"><MapPin size={15} /> {profile.organization}</span>}
            {profile.linkedin_url && <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-indigo hover:underline"><Linkedin size={15} /> LinkedIn <ExternalLink size={13} /></a>}
            {profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-indigo hover:underline">Portfolio <ExternalLink size={13} /></a>}
          </div>
        </aside>
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-base font-extrabold text-navy">Profile details</h2>
            <p className="mt-1 text-xs text-slate-400">Update the information shown across CohortFlow.</p>
            <ProfileForm profile={{
              fullName: profile.full_name,
              phone: profile.phone,
              organization: profile.organization,
              bio: profile.bio,
              linkedinUrl: profile.linkedin_url,
              portfolioUrl: profile.portfolio_url,
            }} />
          </section>
          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <h2 className="text-base font-extrabold text-navy">Active enrollments</h2>
              <div className="mt-4 space-y-2">
                {(enrollments ?? []).length ? (enrollments ?? []).map((enrollment) => {
                  const track = Array.isArray(enrollment.tracks) ? enrollment.tracks[0] : enrollment.tracks;
                  const cohort = Array.isArray(enrollment.cohorts) ? enrollment.cohorts[0] : enrollment.cohorts;
                  return (
                    <div key={enrollment.id} className="rounded-xl border border-slate-100 px-3 py-3">
                      <p className="text-sm font-bold text-navy">{cohort?.title ?? "Cohort"}</p>
                      <p className="mt-1 text-xs text-slate-500">{track?.name ?? "Track"} · Exam: {enrollment.exam_taken ? "Yes" : "No"}</p>
                    </div>
                  );
                }) : <p className="text-sm text-slate-400">No active cohort enrollments.</p>}
              </div>
            </article>
            <article className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <h2 className="text-base font-extrabold text-navy">Earned certificates</h2>
              <div className="mt-4 space-y-2">
                {(certificates ?? []).length ? (certificates ?? []).map((certificate) => (
                  certificate.certificate_code ? (
                  <Link key={certificate.certificate_code} href={`/verify/${encodeURIComponent(certificate.certificate_code)}`} className="flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm font-bold text-emerald-800">
                    <span className="flex items-center gap-2"><Award size={16} /> {certificate.certificate_code}</span>
                    <ExternalLink size={14} />
                  </Link>
                  ) : null
                )) : <p className="text-sm text-slate-400">No earned certificates yet.</p>}
              </div>
            </article>
          </section>
        </div>
      </div>
    </main>
  );
}

function ProfilePageState({ title, message }: { title: string; message: string }) {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5">
      <section className="max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-soft">
        <h1 className="text-xl font-extrabold text-navy">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{message}</p>
        <Link href="/dashboard" className="mt-5 inline-flex rounded-xl bg-indigo px-4 py-2.5 text-sm font-bold text-white">Back to dashboard</Link>
      </section>
    </main>
  );
}
