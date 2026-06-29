import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { storage } from "@/lib/storage";
import { chapterProgress, PHASE_LABELS, sortPhases } from "@/lib/phases";
import PhaseStepper from "@/components/phase-stepper";
import PhotoGallery from "@/components/photo-gallery";

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const chapter = await prisma.chapter.findUnique({
    where: { id },
    include: {
      project: { select: { clientId: true, code: true, name: true } },
      phases: { include: { assets: { orderBy: { createdAt: "asc" } } } },
    },
  });

  if (!chapter) notFound();
  if (user.role !== "ADMIN" && chapter.project.clientId !== user.id) notFound();

  const phases = sortPhases(chapter.phases);
  const overall = chapterProgress(phases);

  const featuredUrl = chapter.featuredImage
    ? await storage.url(chapter.featuredImage)
    : null;

  // Resolve URLs for all assets up front
  const phaseData = await Promise.all(
    phases.map(async (p) => {
      const photos = p.assets.filter((a) => a.kind === "PHOTO");
      const documents = p.assets.filter((a) => a.kind === "DOCUMENT");
      return {
        type: p.type,
        progress: p.progress,
        photoUrls: await Promise.all(photos.map((a) => storage.url(a.key))),
        documents: await Promise.all(
          documents.map(async (a) => ({
            id: a.id,
            title: a.title || "Document",
            url: await storage.url(a.key),
          }))
        ),
      };
    })
  );

  const lat = chapter.lat ?? null;
  const lng = chapter.lng ?? null;
  const mapEmbed =
    lat !== null && lng !== null
      ? `https://www.google.com/maps?q=${lat},${lng}&z=15&output=embed`
      : null;

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <Link
        href={`/dashboard?project=${chapter.projectId}`}
        className="text-sm font-medium text-brand hover:underline"
      >
        ← Back to {chapter.project.code}
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{chapter.name}</h1>
          <p className="text-sm text-slate-500">{chapter.project.name}</p>
        </div>
        <span className="rounded-full bg-brand/10 px-3 py-1.5 text-sm font-semibold text-brand">
          {overall}% Complete
        </span>
      </div>

      {/* Featured image */}
      {featuredUrl && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={featuredUrl}
            alt={chapter.name}
            className="max-h-80 w-full object-cover"
          />
          <div className="flex items-center justify-between px-4 py-2">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-brand">
              Featured Image
            </span>
            <span className="text-xs text-slate-400">Project Overview</span>
          </div>
        </div>
      )}

      {/* Phase stepper */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">
          Project Phases
        </h2>
        <PhaseStepper phases={phases} />
      </section>

      {/* Per-phase sections */}
      {phaseData
        .filter((p) => p.photoUrls.length > 0 || p.documents.length > 0)
        .map((p) => (
          <section
            key={p.type}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="mb-4 flex items-center gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                {PHASE_LABELS[p.type]} Phase
              </h3>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  p.progress >= 100
                    ? "bg-green-100 text-green-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {p.progress}% Complete
              </span>
            </div>

            {p.photoUrls.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-sm font-medium text-slate-600">
                  🖼 Photos ({p.photoUrls.length})
                </p>
                <PhotoGallery urls={p.photoUrls} />
              </div>
            )}

            {p.documents.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-medium text-slate-600">
                  📄 Documents ({p.documents.length})
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {p.documents.map((d) => (
                    <div
                      key={d.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <p className="text-sm font-medium text-slate-800">
                        {d.title}
                      </p>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-sm font-medium text-brand hover:underline"
                      >
                        ↗ View
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}

      {/* Location */}
      {(chapter.locationName || mapEmbed) && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-3 flex items-center gap-2">
            <span>📍</span>
            <h3 className="text-base font-semibold text-slate-900">
              Project Location
            </h3>
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-brand">
              Factory Location
            </span>
          </div>
          {chapter.locationName && (
            <>
              <p className="text-sm text-slate-500">Manufacturing Location</p>
              <p className="mb-3 font-medium text-slate-800">
                {chapter.locationName}
                {chapter.address ? ` — ${chapter.address}` : ""}
              </p>
            </>
          )}
          {mapEmbed && (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <iframe
                src={mapEmbed}
                title="Project location"
                className="h-80 w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          )}
          {lat !== null && lng !== null && (
            <a
              href={`https://www.google.com/maps?q=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-brand hover:underline"
            >
              ↗ Open in Maps
            </a>
          )}
        </section>
      )}
    </div>
  );
}
