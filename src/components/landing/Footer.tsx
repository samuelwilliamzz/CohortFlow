import Link from "next/link";
import { Instagram, Mail, MessageCircle } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-navy px-5 py-12 text-white sm:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="flex w-fit items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo text-sm font-extrabold">C</span>
            <span className="text-lg font-bold tracking-tight">Cohort<span className="text-indigo-300">Flow</span></span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-6 text-slate-400">Purpose-built operations for teams and individuals shaping the next generation of talent. Welcome to the right spot. Just Breathe</p>
        </div>
        <div>
          <h3 className="text-sm font-bold">Explore</h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-400">
            <Link href="#tracks" className="hover:text-white">Active cohorts</Link>
            <Link href="#tracks" className="hover:text-white">Learning tracks</Link>
            <Link href="/dashboard#sessions" className="hover:text-white">Schedule</Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold">Your workspace</h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-400">
            <Link href="/dashboard" className="hover:text-white">Portal login</Link>
            <Link href="/dashboard" className="hover:text-white">Operations portal</Link>
            <Link href="/verify" className="hover:text-white">Verify Credentials</Link>
          </div>
        </div>
        <div>
          <h3 className="text-sm font-bold">Need a hand?</h3>
          <div className="mt-4 grid gap-3 text-sm text-slate-400">
            <a
              href="https://wa.me/2349064896506"
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-white"
            >
              <MessageCircle size={15} /> Send a Whatsapp message.
            </a>
            <a
              href="https://instagram.com/samuel_williamz"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 hover:text-white"
            >
              <Instagram size={15} /> Follow on Instagram.
            </a>
            <a
              href="mailto:samuelwilliamz1999@gmail.com"
              className="inline-flex items-center gap-2 hover:text-white"
            >
              <Mail size={15} /> Send an Email.
            </a>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 pt-6 text-xs text-slate-500 sm:flex-row sm:justify-between">
        <span>Copyright 2026 samuel_williamz</span>
        <span>Privacy · Terms</span>
      </div>
    </footer>
  );
}
