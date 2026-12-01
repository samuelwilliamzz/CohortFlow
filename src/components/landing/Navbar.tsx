import Link from "next/link";
import { ArrowUpRight, Menu } from "lucide-react";

const links = [
  { label: "Active Cohorts", href: "#tracks" },
  { label: "Tracks", href: "#tracks" },
  { label: "Schedule", href: "/dashboard#sessions" },
  { label: "Verify Credentials", href: "/verify" },
  { label: "Books", href: "#books" },
  { label: "FAQ", href: "#faq" },
];

export function Navbar() {
  return (
    <header className="relative z-10 bg-navy text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="CohortFlow home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo text-sm font-extrabold">
            C
          </span>
          <span className="text-lg font-bold tracking-tight">Cohort<span className="text-indigo-300">Flow</span></span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-slate-300 lg:flex">
          {links.map((link) => (
            <Link key={link.label} href={link.href} className="transition hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-5 sm:flex">
          <Link href="/login" className="text-sm font-semibold text-slate-200 hover:text-white">
            Portal Login
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo px-4 py-2.5 text-sm font-semibold transition hover:bg-indigo-hover"
          >
            Enter Dashboard <ArrowUpRight size={16} />
          </Link>
        </div>
        <details className="relative sm:hidden">
          <summary className="grid list-none cursor-pointer place-items-center rounded-lg p-2 text-slate-200 hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="Open navigation menu">
            <Menu size={22} />
          </summary>
          <nav className="absolute right-0 top-12 z-20 grid min-w-56 gap-1 rounded-2xl border border-white/10 bg-navy-elevated p-2 shadow-2xl">
            {links.map((link) => (
              <Link key={link.label} href={link.href} className="rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.06] hover:text-white">
                {link.label}
              </Link>
            ))}
            <Link href="/login" className="rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/[0.06] hover:text-white">
              Portal Login
            </Link>
            <Link href="/dashboard" className="mt-1 rounded-lg bg-indigo px-3 py-2.5 text-sm font-bold text-white">
              Enter Dashboard
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
