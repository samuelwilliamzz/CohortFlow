"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function SignOutButton({
  variant = "icon",
}: {
  variant?: "icon" | "menu";
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.auth.signOut();
      } catch {
        // Always finish the local sign-out flow and redirect.
      }
    }

    router.refresh();
    router.replace("/login");
  }

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={() => void handleSignOut()}
        disabled={signingOut}
        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-wait disabled:opacity-60"
      >
        <LogOut size={15} />
        {signingOut ? "Signing out…" : "Sign Out"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void handleSignOut()}
      disabled={signingOut}
      aria-label="Sign out"
      title="Sign out"
      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 text-slate-300 transition hover:border-rose-300/30 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-wait disabled:opacity-60"
    >
      <LogOut size={16} />
    </button>
  );
}
