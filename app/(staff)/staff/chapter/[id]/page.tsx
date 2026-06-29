import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { requireStaff } from "@/lib/session";
import { ownedStageTypes } from "@/lib/stage-owners";
import { chapterProgress, PHASE_LABELS, sortPhases } from "@/lib/phases";
import PhaseStepper from "@/components/phase-stepper";
import PhotoGallery from "@/components/photo-gallery";
import {
  deleteOwnAsset,
  setOwnPhaseProgress,
  uploadOwnAsset,
} from "@/app/actions/staff";

export default async function StaffChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireStaff();
  const { id } = await params;
  const owned = new Set(await ownedStageTypes(user.id));

  const chapter = await prisma.chapter.findUnique({
    where: { id },
    include: {
      project: { select: { code: true, name: true } },
      phases: { include: { assets: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!chapter) notFound();

  const phases = sortPhases(chapter.phases);
  const overall = chapterProgress(phases);
  const featuredUrl = chapter.featuredImage
    ? await storage.url(chapter.featuredImage)
    : null;

  // resolve all asset urls
  const urlMap = new Map<string, string>();
  for (const ph of phases)
    for (const a of ph.assets) urlMap.set(a.id, await storage.url(a.key));

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <Link href="/staff" className="text-sm font-medium text-brand hover:underline">
        ← My Queue
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{chapter.name}</h1>
          <p className="text-sm text-slate-500">
            {chapter.project.code} · {chapter.project.name}
          </p>
        </div>
        <span className="rounded-full bg-brand/10 px-3 py-1.5 text-sm font-semibold text-brand">
          {overall}% Complete
        </span>
      </div>

      {featuredUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={featuredUrl}
          alt={chapter.name}
          className="mt-6 max-h-72 w-full rounded-2xl border border-slate-200 object-cover"
        />
      )}

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-5 text-lg font-semibold text-slate-900">Project Phases</h2>
        <PhaseStepper phases={phases} />
      </section>

      {phases.map((ph) => {
        const isOwner = owned.has(ph.type);
        const photos = ph.assets.filter((a) => a.kind === "PHOTO");
        const documents = ph.assets.filter((a) => a.kind === "DOCUMENT");

        // Non-owned stages with no content are hidden (read-only context only).
        if (!isOwner && photos.length === 0 && documents.length === 0) return null;

        return (
          <section
            key={ph.id}
            className={`mt-6 rounded-2xl border bg-white p-6 ${
              isOwner ? "border-brand/40 ring-1 ring-brand/20" : "border-slate-200"
            }`}
          >
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                {PHASE_LABELS[ph.type]} Stage
              </h3>
              {isOwner ? (
                <span className="rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">
                  You manage this
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                  Read only
                </span>
              )}
              <span className="ml-auto text-sm font-semibold text-slate-600">
                {ph.progress}%
              </span>
            </div>

            {isOwner ? (
              <>
                {/* Progress editor */}
                <form
                  action={setOwnPhaseProgress}
                  className="mb-5 flex items-center gap-2"
                >
                  <input type="hidden" name="phaseId" value={ph.id} />
                  <input type="hidden" name="chapterId" value={chapter.id} />
                  <label className="text-sm font-medium text-slate-700">
                    Set progress
                  </label>
                  <input
                    name="progress"
                    type="number"
                    min={0}
                    max={100}
                    defaultValue={ph.progress}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-right text-sm"
                  />
                  <span className="text-sm text-slate-500">%</span>
                  <button className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark">
                    Save
                  </button>
                </form>

                <div className="grid gap-5 lg:grid-cols-2">
                  {/* Photos */}
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Photos ({photos.length})
                    </p>
                    <div className="mb-3 grid grid-cols-3 gap-2">
                      {photos.map((a) => (
                        <div
                          key={a.id}
                          className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={urlMap.get(a.id)} alt="" className="h-full w-full object-cover" />
                          <form action={deleteOwnAsset} className="absolute right-1 top-1">
                            <input type="hidden" name="id" value={a.id} />
                            <input type="hidden" name="chapterId" value={chapter.id} />
                            <button className="rounded bg-red-600/90 px-1.5 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100">
                              ×
                            </button>
                          </form>
                        </div>
                      ))}
                    </div>
                    <form action={uploadOwnAsset} className="flex items-center gap-2">
                      <input type="hidden" name="phaseId" value={ph.id} />
                      <input type="hidden" name="chapterId" value={chapter.id} />
                      <input type="hidden" name="kind" value="PHOTO" />
                      <input name="file" type="file" accept="image/*" required className="text-xs" />
                      <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700">
                        Add Photo
                      </button>
                    </form>
                  </div>

                  {/* Documents */}
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Documents ({documents.length})
                    </p>
                    <div className="mb-3 space-y-2">
                      {documents.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                        >
                          <a href={urlMap.get(a.id)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand hover:underline">
                            📄 {a.title || "Document"}
                          </a>
                          <form action={deleteOwnAsset}>
                            <input type="hidden" name="id" value={a.id} />
                            <input type="hidden" name="chapterId" value={chapter.id} />
                            <button className="text-xs font-medium text-red-600 hover:underline">
                              Remove
                            </button>
                          </form>
                        </div>
                      ))}
                    </div>
                    <form action={uploadOwnAsset} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="phaseId" value={ph.id} />
                      <input type="hidden" name="chapterId" value={chapter.id} />
                      <input type="hidden" name="kind" value="DOCUMENT" />
                      <input name="title" placeholder="Title" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                      <input name="file" type="file" required className="text-xs" />
                      <button className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700">
                        Add Doc
                      </button>
                    </form>
                  </div>
                </div>
              </>
            ) : (
              // Read-only context for stages this user doesn't manage
              <div className="space-y-4">
                {photos.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Photos ({photos.length})
                    </p>
                    <PhotoGallery urls={photos.map((a) => urlMap.get(a.id)!)} />
                  </div>
                )}
                {documents.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-600">
                      Documents ({documents.length})
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {documents.map((a) => (
                        <a
                          key={a.id}
                          href={urlMap.get(a.id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl border border-slate-200 p-3 text-sm font-medium text-brand hover:underline"
                        >
                          📄 {a.title || "Document"}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
