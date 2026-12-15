"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useEffect, useState } from "react";

export interface EventShowcasePhoto {
  id: string;
  imageUrl: string;
  caption: string;
  sortOrder: number;
}

export interface EventShowcaseItem {
  id: string;
  title: string;
  description: string;
  eventDate: string | null;
  coverImageUrl: string;
  photos: EventShowcasePhoto[];
}

export function EventsShowcase({ events }: { events: EventShowcaseItem[] }) {
  const [activeEvent, setActiveEvent] = useState<EventShowcaseItem | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  useEffect(() => {
    if (!activeEvent) return;
    setActivePhotoIndex(0);
  }, [activeEvent]);

  function previousPhoto() {
    if (!activeEvent) return;
    setActivePhotoIndex((current) =>
      (current - 1 + activeEvent.photos.length) % activeEvent.photos.length,
    );
  }

  function nextPhoto() {
    if (!activeEvent) return;
    setActivePhotoIndex((current) => (current + 1) % activeEvent.photos.length);
  }

  if (events.length === 0) return null;

  return (
    <>
      <section id="events" className="bg-canvas px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo">Community in action</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Event Highlights</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">Explore moments from workshops, showcases, and CohortFlow community events.</p>
            </div>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <button key={event.id} type="button" onClick={() => setActiveEvent(event)} className="group overflow-hidden rounded-2xl border border-border bg-white text-left shadow-soft transition hover:-translate-y-1 hover:shadow-lg">
                <div className="relative h-56 w-full">
                  <Image src={event.coverImageUrl} alt={event.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-300 group-hover:scale-[1.02]" />
                  {event.photos.length > 1 && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-navy/90 px-3 py-1.5 text-xs font-bold text-white backdrop-blur">
                      <Images size={13} /> {event.photos.length} photos
                    </span>
                  )}
                </div>
                <div className="p-5">
                  {event.eventDate && <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-indigo">{new Date(`${event.eventDate}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>}
                  <h3 className="mt-2 text-lg font-extrabold text-navy">{event.title}</h3>
                  {event.description && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">{event.description}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/95 p-3 backdrop-blur-sm sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveEvent(null); }}>
          <section role="dialog" aria-modal="true" aria-label={activeEvent.title} className="relative box-border min-w-0 max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto rounded-[28px] border border-white/10 bg-navy-elevated shadow-2xl sm:max-w-5xl">
            <button type="button" onClick={() => setActiveEvent(null)} aria-label="Close event gallery" className="absolute right-4 top-4 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-navy/70 text-white hover:bg-navy"><X size={18} /></button>
            <div className="grid lg:grid-cols-[1fr_260px]">
              <div className="relative aspect-[4/3] w-full bg-navy">
                <Image src={activeEvent.photos[activePhotoIndex]?.imageUrl || activeEvent.coverImageUrl} alt={activeEvent.photos[activePhotoIndex]?.caption || activeEvent.title} fill sizes="(max-width: 1024px) 100vw, 75vw" className="object-contain" />
                {activeEvent.photos.length > 1 && (
                  <>
                    <button type="button" onClick={previousPhoto} aria-label="Previous photo" className="absolute left-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-navy/75 text-white hover:bg-navy"><ChevronLeft size={20} /></button>
                    <button type="button" onClick={nextPhoto} aria-label="Next photo" className="absolute right-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-navy/75 text-white hover:bg-navy"><ChevronRight size={20} /></button>
                  </>
                )}
              </div>
              <div className="flex flex-col p-5 text-white sm:p-6">
                {activeEvent.eventDate && <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-300">{new Date(`${activeEvent.eventDate}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</p>}
                <h2 className="mt-2 text-2xl font-extrabold">{activeEvent.title}</h2>
                {activeEvent.description && <p className="mt-3 text-sm leading-6 text-slate-300">{activeEvent.description}</p>}
                {activeEvent.photos[activePhotoIndex]?.caption && <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-xs text-slate-300">{activeEvent.photos[activePhotoIndex].caption}</p>}
                {activeEvent.photos.length > 1 && (
                  <div className="mt-auto grid grid-cols-4 gap-2 pt-5">
                    {activeEvent.photos.map((photo, index) => (
                      <button key={photo.id} type="button" onClick={() => setActivePhotoIndex(index)} aria-label={`Open photo ${index + 1}`} className={`relative aspect-square overflow-hidden rounded-lg border-2 ${activePhotoIndex === index ? "border-indigo" : "border-transparent"}`}>
                        <Image src={photo.imageUrl} alt={photo.caption || `${activeEvent.title} photo ${index + 1}`} fill sizes="64px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
