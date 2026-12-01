"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, Save } from "lucide-react";
import { updateOwnProfile } from "@/app/dashboard/actions";

export function ProfileForm({
  profile,
}: {
  profile: {
    fullName: string;
    phone: string | null;
    organization: string | null;
    bio: string | null;
    linkedinUrl: string | null;
    portfolioUrl: string | null;
  };
}) {
  const [form, setForm] = useState({
    fullName: profile.fullName,
    phone: profile.phone ?? "",
    organization: profile.organization ?? "",
    bio: profile.bio ?? "",
    linkedinUrl: profile.linkedinUrl ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setErrorMessage("");
    const result = await updateOwnProfile(form);
    setSaving(false);
    if (result.success) setMessage(result.message);
    else setErrorMessage(result.message);
  }

  const fieldClass = "mt-2 w-full rounded-xl border border-border px-3.5 py-3 text-sm text-navy outline-none transition focus:border-indigo focus:ring-4 focus:ring-indigo/10";

  return (
    <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-xs font-bold text-slate-700">Full name<input required maxLength={120} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} className={fieldClass} /></label>
      <label className="text-xs font-bold text-slate-700">Phone<input maxLength={40} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={fieldClass} placeholder="+234…" /></label>
      <label className="text-xs font-bold text-slate-700">Organization<input maxLength={160} value={form.organization} onChange={(event) => setForm({ ...form, organization: event.target.value })} className={fieldClass} placeholder="Company or institution" /></label>
      <label className="text-xs font-bold text-slate-700">LinkedIn URL<input type="url" value={form.linkedinUrl} onChange={(event) => setForm({ ...form, linkedinUrl: event.target.value })} className={fieldClass} placeholder="https://linkedin.com/in/…" /></label>
      <label className="text-xs font-bold text-slate-700 sm:col-span-2">Portfolio URL<input type="url" value={form.portfolioUrl} onChange={(event) => setForm({ ...form, portfolioUrl: event.target.value })} className={fieldClass} placeholder="https://…" /></label>
      <label className="text-xs font-bold text-slate-700 sm:col-span-2">Bio<textarea maxLength={2000} rows={4} value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} className={fieldClass} placeholder="Tell CohortFlow users about your work…" /></label>
      {message && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-xs font-bold text-emerald-700 sm:col-span-2"><CheckCircle2 size={15} /> {message}</p>}
      {errorMessage && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-3 text-xs font-bold text-rose-700 sm:col-span-2">{errorMessage}</p>}
      <div className="sm:col-span-2">
        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo px-5 py-3 text-sm font-bold text-white hover:bg-indigo-hover disabled:cursor-wait disabled:opacity-60">
          {saving ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />} {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
