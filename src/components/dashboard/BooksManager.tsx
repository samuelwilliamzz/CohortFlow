"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { optimizeEventImage } from "@/lib/optimizeImage";
import type { BookCollectionItem } from "@/components/landing/BooksShowcase";

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BooksManager({ initialBooks }: { initialBooks: BookCollectionItem[] }) {
  const router = useRouter();
  const supabase = createClient();

  const [books, setBooks] = useState<BookCollectionItem[]>(initialBooks);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("Playbook");
  const [bookUrl, setBookUrl] = useState("");
  const [description, setDescription] = useState("");

  const [optimizedBlob, setOptimizedBlob] = useState<Blob | null>(null);
  const [optimizedName, setOptimizedName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<{ original: number; compressed: number } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    try {
      const result = await optimizeEventImage(file, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.82,
      });

      setOptimizedBlob(result.blob);
      setOptimizedName(result.fileName.replace(/^events\//, "covers/"));
      setMetrics({ original: result.originalSize, compressed: result.optimizedSize });
      setPreviewUrl(URL.createObjectURL(result.blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to optimize thumbnail.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim() || !bookUrl.trim() || !optimizedBlob) {
      setError("Please provide a book title, access URL, and thumbnail image.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: uploadError } = await supabase.storage
        .from("book-covers")
        .upload(optimizedName, optimizedBlob, {
          contentType: optimizedBlob.type || "image/webp",
          upsert: false,
        });

      if (uploadError) throw new Error(uploadError.message);

      const { data: publicUrlData } = supabase.storage
        .from("book-covers")
        .getPublicUrl(optimizedName);

      const { data: inserted, error: insertError } = await supabase
        .from("books_collection")
        .insert({
          title: title.trim(),
          author: author.trim() || null,
          category: category.trim() || "Guide",
          book_url: bookUrl.trim(),
          description: description.trim() || null,
          cover_image_url: publicUrlData.publicUrl,
          storage_path: optimizedName,
        })
        .select("*")
        .single();

      if (insertError) throw new Error(insertError.message);

      setBooks((prev) => [inserted, ...prev]);
      setTitle("");
      setAuthor("");
      setBookUrl("");
      setDescription("");
      setOptimizedBlob(null);
      setPreviewUrl(null);
      setMetrics(null);
      setSuccess("Book added to the home page collection!");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save book.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(book: BookCollectionItem & { storage_path?: string | null }) {
    try {
      if (book.storage_path) {
        await supabase.storage.from("book-covers").remove([book.storage_path]);
      }
      const { error: delError } = await supabase
        .from("books_collection")
        .delete()
        .eq("id", book.id);

      if (delError) throw new Error(delError.message);
      setBooks((prev) => prev.filter((item) => item.id !== book.id));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete book.");
    }
  }

  const savingsPct =
    metrics && metrics.original > 0
      ? Math.max(0, Math.round(((metrics.original - metrics.compressed) / metrics.original) * 100))
      : 0;

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-[#0B102E]">Books & Resources Collection</h3>
          <p className="text-sm text-slate-500">
            Upload a compressed cover thumbnail and link to publish books on the home page.
          </p>
        </div>
        <span className="w-fit shrink-0 rounded-full bg-[#5B50EC]/10 px-3 py-1 text-xs font-semibold text-[#5B50EC]">
          {books.length} Published
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Book Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Prompt Engineering Field Guide"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#5B50EC] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Author / Creator</label>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="e.g. Samuel Williamz"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#5B50EC] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Book Access URL *</label>
          <input
            type="url"
            required
            value={bookUrl}
            onChange={(e) => setBookUrl(e.target.value)}
            placeholder="https://drive.google.com/... or https://..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#5B50EC] focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Category Tag</label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Playbook, E-Book, Cheatsheet"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0B102E] focus:border-[#5B50EC] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">Short Summary</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What learners will gain from this book..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-[#0B102E] focus:border-[#5B50EC] focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700">
            Cover Thumbnail (Auto-compressed to WebP) *
          </label>
          <div className="mt-1 flex flex-col gap-3 rounded-xl border border-dashed border-slate-300 bg-[#F8F9FC] p-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#0B102E] shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
              <ImagePlus className="h-4 w-4 text-[#5B50EC]" />
              Choose Thumbnail Image
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>

            {metrics && (
              <div className="break-words rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                Optimized: {formatBytes(metrics.original)} →{" "}
                <strong>{formatBytes(metrics.compressed)}</strong> ({savingsPct}% smaller)
              </div>
            )}
          </div>

          {previewUrl && (
            <img
              src={previewUrl}
              alt="Thumbnail preview"
              className="mt-3 h-28 w-44 rounded-xl object-cover border border-slate-200"
            />
          )}
        </div>

        {error && (
          <p className="sm:col-span-2 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-600">
            {error}
          </p>
        )}
        {success && (
          <p className="sm:col-span-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-700">
            {success}
          </p>
        )}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5B50EC] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4A3FD8] disabled:opacity-60 sm:w-auto"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {submitting ? "Uploading..." : "Publish Book to Home Page"}
          </button>
        </div>
      </form>

      {books.length > 0 && (
        <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2">
          {books.map((book) => (
            <div
              key={book.id}
              className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={book.cover_image_url}
                  alt={book.title}
                  className="h-12 w-16 shrink-0 rounded-lg object-cover bg-slate-100"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0B102E]">{book.title}</p>
                  <a
                    href={book.book_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#5B50EC] hover:underline"
                  >
                    Open link <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(book)}
                title="Remove book"
                className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}