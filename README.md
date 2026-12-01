# CohortFlow — Cohort & Workshop Operations Dashboard

A full-stack cohort, bootcamp, and workshop operations platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Row Level Security, and Storage).

## Key Features

- **Multi-Track Cohort Management:** Create cohorts, assign learning tracks, and manage role-based views for **Organizers**, **Facilitators**, and **Participants**.
- **Live Sessions & Attendance Check-In:** Launch live sessions with optional streaming links (YouTube Live, Google Meet, Zoom) and time-bound 6-character check-in codes.
- **Deliverables & Exam Readiness:** Learners submit project links, staff review (`approved` / `needs_revision`) with feedback, and binary exam status (`Yes` / `No`) is tracked per participant.
- **Automated Certificate Eligibility & Issuance:** Enforces an **80% minimum attendance threshold**, approved deliverables, and exam completion before issuing verifiable credentials.
- **Public Credential Verification (`/verify`):** Anyone—employers, partners, or peers—can verify graduate credentials publicly without logging in.
- **Public Landing Page & Event Gallery:** Displays live cohort stats, active tracks, upcoming/live sessions, an interactive multi-photo event gallery (with client-side WebP optimization), and an FAQ section.

## Tech Stack

- **Framework:** Next.js (App Router), React, TypeScript
- **Styling:** Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL, Auth, RLS Policies, Storage)
- **Deployment:** Vercel

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/<your-repo-name>.git
   cd <your-repo-name>