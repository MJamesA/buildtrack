import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { PHASE_LABELS, sortPhases } from "@/lib/phases";
import {
  deleteAsset,
  deleteChapter,
  setPhaseProgress,
  updateChapter,
  uploadAsset,
} from "@/app/actions/admin";

export default async function AdminChapterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const chapter = await prisma.chapter.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, code: true } },
      phases: { include: { assets: { orderBy: { createdAt: "asc" } } } },
    },
  });
  if (!chapter) notFound();

  const phases = sortPhases(chapter.phases);
  const featuredUrl = chapter.featuredImage
    ? await storage.url(chapter.featuredImage)
    : null;

  // pre-resolve asset urls
  const assetUrls = new Map<string, string>();
  for (const ph of phases) {
    for (const a of ph.assets) {
      assetUrls.set(a.id, await storage.url(a.key));
    }
  }

  return (
    <div className="mx-auto max-w-5xl p-6 sm:p-10">
      <Link
        href={`/admin/projects/${chapter.project.id}`}
        className="text-sm font-medium text-brand hover:underline"
      >
        ← {chapter.project.code}
      </Link>
      <div className="mt-2 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">{chapter.name}</h1>
        <form action={deleteChapter}>
          <input type="hidden" name="id" value={chapter.id} />
          <button className="text-sm font-medium text-red-600 hover:underline">
            Delete chapter
          </button>
        </form>
      </div>

      {/* Meta + featured */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Chapter Details
        </h2>
        {featuredUrl && (
          <div className="mb-4 overflow-hidden rounded-xl border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={featuredUrl} alt="Featured" className="max-h-56 w-full object-cover" />
          </div>
        )}
        <form action={updateChapter} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={chapter.id} />
          <Field label="Name">
            <input name="name" defaultValue={chapter.name} className={inputCls} />
          </Field>
          <Field label="Featured image (replace)">
            <input name="featured" type="file" accept="image/*" className="text-sm" />
          </Field>
          <Field label="Location Name">
            <input name="locationName" defaultValue={chapter.locationName ?? ""} className={inputCls} />
          </Field>
          <Field label="Address">
            <input name="address" defaultValue={chapter.address ?? ""} className={inputCls} />
          </Field>
          <Field label="Latitude">
            <input name="lat" type="number" step="any" defaultValue={chapter.lat ?? ""} className={inputCls} />
          </Field>
          <Field label="Longitude">
            <input name="lng" type="number" step="any" defaultValue={chapter.lng ?? ""} className={inputCls} />
          </Field>
          <div className="sm:col-span-2">
            <button className={btnCls}>Save Details</button>
          </div>
        </form>
      </section>

      {/* Phases */}
      {phases.map((ph) => {
        const photos = ph.assets.filter((a) => a.kind === "PHOTO");
        const documents = ph.assets.filter((a) => a.kind === "DOCUMENT");
        return (
          <section
            key={ph.id}
            className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {PHASE_LABELS[ph.type]} Phase
              </h3>
              <form action={setPhaseProgress} className="flex items-center gap-2">
                <input type="hidden" name="phaseId" value={ph.id} />
                <input type="hidden" name="chapterId" value={chapter.id} />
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
                  Set
                </button>
              </form>
            </div>

            {/* Assets */}
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Photos */}
              <div>
                <p className="mb-2 text-sm font-medium text-slate-600">
                  Photos ({photos.length})
                </p>
                <div className="mb-3 grid grid-cols-3 gap-2">
                  {photos.map((a) => (
                    <div key={a.id} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={assetUrls.get(a.id)} alt="" className="h-full w-full object-cover" />
                      <form action={deleteAsset} className="absolute right-1 top-1">
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="chapterId" value={chapter.id} />
                        <button className="rounded bg-red-600/90 px-1.5 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100">
                          ×
                        </button>
                      </form>
                    </div>
                  ))}
                </div>
                <form action={uploadAsset} className="flex items-center gap-2">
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
                    <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                      <a href={assetUrls.get(a.id)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-brand hover:underline">
                        📄 {a.title || "Document"}
                      </a>
                      <form action={deleteAsset}>
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="chapterId" value={chapter.id} />
                        <button className="text-xs font-medium text-red-600 hover:underline">Remove</button>
                      </form>
                    </div>
                  ))}
                </div>
                <form action={uploadAsset} className="flex flex-wrap items-center gap-2">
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
          </section>
        );
      })}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const btnCls =
  "rounded-lg bg-brand px-4 py-2.5 font-semibold text-white transition hover:bg-brand-dark";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
