"use client";

import { BookOpen, ExternalLink } from "lucide-react";

export interface BookCollectionItem {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  category: string | null;
  book_url: string;
  cover_image_url: string;
  storage_path?: string | null;
  created_at?: string;
}

export function BooksShowcase({ books }: { books: BookCollectionItem[] }) {
  return (
    <section id="books" className="bg-[#F8F9FC] py-20 px-4 sm:px-6 lg:px-8 border-t border-slate-200/70">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#5B50EC]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#5B50EC]">
              <BookOpen className="h-3.5 w-3.5" />
              Learning Library
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0B102E] sm:text-4xl">
              Curated Books & Playbooks
            </h2>
            <p className="mt-2 max-w-2xl text-base text-slate-600">
              Companion handbooks, prompt engineering guides, and technical playbooks curated for learners and builders.
            </p>
          </div>
          <div className="text-sm font-medium text-slate-500">
            {books.length} {books.length === 1 ? "resource" : "resources"} available
          </div>
        </div>

        {books.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
            <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-semibold text-[#0B102E]">No books published yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Guides and recommended books added by organizers will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <article
                key={book.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B102E]">
                  <img
                    src={book.cover_image_url}
                    alt={book.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {book.category && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#0B102E]/85 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                      {book.category}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-lg font-bold text-[#0B102E] line-clamp-2">{book.title}</h3>
                  {book.author && (
                    <p className="mt-1 text-xs font-medium text-[#5B50EC]">By {book.author}</p>
                  )}
                  {book.description && (
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3">
                      {book.description}
                    </p>
                  )}

                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <a
                      href={book.book_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B50EC] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4A3FD8]"
                    >
                      Access Book
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}