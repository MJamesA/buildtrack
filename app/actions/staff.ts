"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { requireStaff } from "@/lib/session";
import type { AssetKind, PhaseType } from "@prisma/client";

// Throws (returns false) unless the current staff user owns the given stage type.
async function assertOwnsType(userId: string, type: PhaseType): Promise<boolean> {
  const owner = await prisma.stageOwner.findUnique({ where: { type } });
  return !!owner && owner.userId === userId;
}

async function saveFile(file: FormDataEntryValue | null, prefix: string) {
  if (!file || typeof file === "string") return null;
  const f = file as File;
  if (!f.size) return null;
  const buf = Buffer.from(await f.arrayBuffer());
  const mimeType = f.type || "application/octet-stream";
  const key = await storage.put(buf, mimeType, prefix);
  return { key, mimeType };
}

export async function setOwnPhaseProgress(formData: FormData) {
  const user = await requireStaff();
  const phaseId = String(formData.get("phaseId"));
  const chapterId = String(formData.get("chapterId"));
  const phase = await prisma.phase.findUnique({ where: { id: phaseId } });
  if (!phase || !(await assertOwnsType(user.id, phase.type))) return;

  let progress = Number(formData.get("progress"));
  if (Number.isNaN(progress)) progress = 0;
  progress = Math.max(0, Math.min(100, Math.round(progress)));
  await prisma.phase.update({ where: { id: phaseId }, data: { progress } });
  revalidatePath(`/staff/chapter/${chapterId}`);
  revalidatePath("/staff");
}

export async function uploadOwnAsset(formData: FormData) {
  const user = await requireStaff();
  const phaseId = String(formData.get("phaseId"));
  const chapterId = String(formData.get("chapterId"));
  const phase = await prisma.phase.findUnique({ where: { id: phaseId } });
  if (!phase || !(await assertOwnsType(user.id, phase.type))) return;

  const kind = String(formData.get("kind")) as AssetKind;
  const title = String(formData.get("title") || "") || null;
  const saved = await saveFile(
    formData.get("file"),
    kind === "PHOTO" ? "photos" : "documents"
  );
  if (!saved) return;
  await prisma.asset.create({
    data: { phaseId, kind, title, key: saved.key, mimeType: saved.mimeType },
  });
  revalidatePath(`/staff/chapter/${chapterId}`);
}

export async function deleteOwnAsset(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));
  const chapterId = String(formData.get("chapterId"));
  const asset = await prisma.asset.findUnique({
    where: { id },
    include: { phase: { select: { type: true } } },
  });
  if (!asset || !(await assertOwnsType(user.id, asset.phase.type))) return;
  await storage.delete(asset.key).catch(() => {});
  await prisma.asset.delete({ where: { id } });
  revalidatePath(`/staff/chapter/${chapterId}`);
}
