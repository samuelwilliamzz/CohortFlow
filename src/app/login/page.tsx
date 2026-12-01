"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type AuthMode = "signin" | "signup";
type SignupRole = "participant" | "facilitator" | "organizer";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<SignupRole>("participant");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setErrorMessage("");
    setLoading(true);

    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim(), requested_role: role } },
        });
        if (error) throw error;
        if (!data.session) {
          setMessage("Account created. Check your email to confirm your address, then sign in.");
          return;
        }
        setMessage(
          role === "participant"
            ? "Account created. Taking you to your workspace…"
            : "Account created. New accounts start as participants; a CohortFlow administrator must grant staff access.",
        );
        router.push("/dashboard");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!isSupabaseConfigured()) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas px-5 py-12">
        <section className="w-full max-w-md rounded-3xl border border-border bg-white p-7 shadow-soft sm:p-9">
          <Brand />
          <h1 className="mt-8 text-2xl font-extrabold tracking-tight text-navy">Sign in to your portal</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">Authentication is unavailable until Supabase is configured. Add your Supabase URL and anon key to <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-navy">.env.local</code>.</p>
          <BackHome />
        </section>
      </main>
    );
  }

  return (
    <main className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="absolute -right-32 top-1/4 h-96 w-96 rounded-full bg-indigo/20 blur-3xl" />
        <Brand light />
        <div className="relative max-w-lg pb-10">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-300">Your cohort, in sync</span>
          <h2 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight">Great learning experiences start with great operations.</h2>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-300">Keep your people, sessions, and progress moving together in one workspace.</p>
          <div className="mt-9 flex items-center gap-3 text-sm text-slate-300"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.08] text-indigo-200"><LockKeyhole size={17} /></span> Secure sign-in powered by Supabase Auth</div>
        </div>
        <p className="relative text-xs text-slate-500">© 2026 CohortFlow</p>
      </aside>
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden"><Brand /></div>
          <div className="mt-9 lg:mt-0">
            <Link href="/" className="hidden items-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-navy lg:inline-flex"><ArrowLeft size={14} /> Back to CohortFlow</Link>
            <h1 className="mt-7 text-3xl font-extrabold tracking-tight text-navy">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-2 text-sm text-slate-500">{mode === "signin" ? "Sign in to continue to your cohort workspace." : "Get started with your CohortFlow workspace."}</p>
          </div>

          <div className="mt-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button type="button" onClick={() => { setMode("signin"); setErrorMessage(""); setMessage(""); }} className={`rounded-lg py-2.5 text-xs font-bold transition ${mode === "signin" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-navy"}`}>Sign in</button>
            <button type="button" onClick={() => { setMode("signup"); setErrorMessage(""); setMessage(""); }} className={`rounded-lg py-2.5 text-xs font-bold transition ${mode === "signup" ? "bg-white text-navy shadow-sm" : "text-slate-500 hover:text-navy"}`}>Create account</button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <FormField label="Full name" icon={<UserRound size={16} />}>
                  <input required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" className="w-full bg-transparent text-sm text-navy outline-none placeholder:text-slate-400" />
                </FormField>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold text-slate-700">Preview role request</span>
                  <select value={role} onChange={(event) => setRole(event.target.value as SignupRole)} className="w-full rounded-xl border border-border bg-white px-3.5 py-3 text-sm text-navy outline-none focus:border-indigo focus:ring-4 focus:ring-indigo/10">
                    <option value="participant">Participant</option>
                    <option value="facilitator">Facilitator</option>
                    <option value="organizer">Organizer</option>
                  </select>
                  <span className="mt-1.5 block text-[11px] leading-5 text-slate-400">For security, new accounts start as participants. Staff roles are assigned by an administrator.</span>
                </label>
              </>
            )}
            <FormField label="Email address" icon={<Mail size={16} />}>
              <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full bg-transparent text-sm text-navy outline-none placeholder:text-slate-400" />
            </FormField>
            <FormField label="Password" icon={<LockKeyhole size={16} />}>
              <input required type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="w-full bg-transparent text-sm text-navy outline-none placeholder:text-slate-400" />
            </FormField>
            {errorMessage && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-xs font-semibold leading-5 text-rose-700">{errorMessage}</p>}
            {message && <p role="status" className="rounded-xl bg-emerald-50 px-3.5 py-3 text-xs font-semibold leading-5 text-emerald-700">{message}</p>}
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo px-4 py-3.5 text-sm font-bold text-white transition hover:bg-indigo-hover disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? <LoaderCircle size={17} className="animate-spin" /> : null}
              {mode === "signin" ? "Sign in" : "Create account"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-400">By continuing, you agree to CohortFlow’s Terms of Service and Privacy Policy.</p>
          <BackHome />
        </div>
      </section>
    </main>
  );
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex w-fit items-center gap-2.5 ${light ? "text-white" : "text-navy"}`}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo text-sm font-extrabold text-white">C</span>
      <span className="text-lg font-bold tracking-tight">Cohort<span className="text-indigo">Flow</span></span>
    </Link>
  );
}

function BackHome() {
  return <Link href="/" className="mt-6 flex items-center justify-center gap-1 text-xs font-semibold text-slate-400 transition hover:text-navy"><ArrowLeft size={13} /> Back to CohortFlow</Link>;
}

function FormField({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-slate-700">{label}</span>
      <span className="flex items-center gap-2.5 rounded-xl border border-border bg-white px-3.5 py-3 text-slate-400 transition focus-within:border-indigo focus-within:ring-4 focus-within:ring-indigo/10">{icon}{children}</span>
    </label>
  );
}
