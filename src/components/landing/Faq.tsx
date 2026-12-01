"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    question: "Can I join more than one track in a cohort?",
    answer: "Yes. Participants can switch or join a track from the Join a Track in This Cohort card on their dashboard.",
  },
  {
    question: "How do live session check-in codes work?",
    answer: "When a facilitator sets a session live, participants enter the displayed 6-character code to record attendance. Each session is linked to the participant’s cohort enrollment.",
  },
  {
    question: "How do I submit or revise a deliverable?",
    answer: "Open Deliverables from your participant dashboard, enter the module name and artifact URL, and submit. Facilitators or organizers can approve work or request revisions with feedback.",
  },
  {
    question: "What is required to earn a certificate?",
    answer: "A participant needs at least 80% attendance, every required deliverable approved, and Exam Taken marked Yes.",
  },
  {
    question: "Can employers verify a credential publicly?",
    answer: "Yes. Anyone can open /verify and enter the unique credential ID, or visit /verify/[code] to view the public verification result.",
  },
  {
    question: "Where can I view and share my completion certificate?",
    answer: "Participants and staff can open an issued certificate from the readiness area. It includes a print/save PDF view and a public verification URL.",
  },
];

export function Faq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-canvas px-5 py-20 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo">Frequently asked questions</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Everything you need to know.</h2>
        </div>
        <div className="mt-10 space-y-3">
          {faqs.map((faq, index) => {
            const open = openIndex === index;
            return (
              <article key={faq.question} className={`overflow-hidden rounded-2xl border bg-white transition ${open ? "border-indigo/30 shadow-soft" : "border-border"}`}>
                <button type="button" onClick={() => setOpenIndex(open ? null : index)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6">
                  <span className={`text-sm font-bold ${open ? "text-indigo" : "text-navy"}`}>{faq.question}</span>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition ${open ? "bg-indigo text-white" : "bg-slate-100 text-slate-500"}`}>
                    <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {open && <div className="border-t border-slate-100 px-5 py-4 text-sm leading-6 text-slate-500 sm:px-6">{faq.answer}</div>}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
