"use client";

import { useState } from "react";

export default function PhotoGallery({ urls }: { urls: string[] }) {
  const [open, setOpen] = useState<number | null>(null);

  if (urls.length === 0) return null;

  const show = (i: number) => setOpen(i);
  const close = () => setOpen(null);
  const prev = () =>
    setOpen((o) => (o === null ? null : (o - 1 + urls.length) % urls.length));
  const next = () =>
    setOpen((o) => (o === null ? null : (o + 1) % urls.length));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {urls.map((u, i) => (
          <button
            key={i}
            onClick={() => show(i)}
            className="group aspect-[4/3] overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={u}
              alt={`Photo ${i + 1}`}
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={close}
        >
          <button
            className="absolute right-6 top-6 text-3xl text-white/80 hover:text-white"
            onClick={close}
            aria-label="Close"
          >
            ×
          </button>
          <button
            className="absolute left-6 text-4xl text-white/70 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              prev();
            }}
            aria-label="Previous"
          >
            ‹
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={urls[open]}
            alt={`Photo ${open + 1}`}
            className="max-h-[85vh] max-w-[85vw] rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="absolute right-6 text-4xl text-white/70 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              next();
            }}
            aria-label="Next"
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
