import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { ImpactStats } from "@/components/landing/ImpactStats";
import { Navbar } from "@/components/landing/Navbar";
import { Tracks } from "@/components/landing/Tracks";
import { Workflow } from "@/components/landing/Workflow";
import { getLandingSummary, getLandingTracks } from "@/lib/landing-tracks";
import { Faq } from "@/components/landing/Faq";
import { EventsShowcase } from "@/components/landing/EventsShowcase";
import { BooksShowcase } from "@/components/landing/BooksShowcase";
import { getLandingBooks, getLandingEvents } from "@/lib/landing-tracks";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const { tracks, isAuthenticated } = await getLandingTracks();
  const { heroMetrics, stats } = await getLandingSummary();
  const events = await getLandingEvents();
  const books = await getLandingBooks();
  return (
    <>
      <Navbar />
      <main>
        <Hero metrics={heroMetrics} />
        <Workflow />
        <Tracks tracks={tracks} isAuthenticated={isAuthenticated} />
        <EventsShowcase events={events} />
        <BooksShowcase books={books ?? []} />
        <ImpactStats stats={stats} />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
