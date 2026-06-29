"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";
import { requireAdmin } from "@/lib/session";
import { PHASE_ORDER } from "@/lib/phases";
import type { AssetKind, PhaseType } from "@prisma/client";

async function saveFile(
  file: FormDataEntryValue | null,
  prefix: string
): Promise<{ key: string; mimeType: string } | null> {
  if (!file || typeof file === "string") return null;
  const f = file as File;
  if (!f.size) return null;
  const buf = Buffer.from(await f.arrayBuffer());
  const mimeType = f.type || "application/octet-stream";
  const key = await storage.put(buf, mimeType, prefix);
  return { key, mimeType };
}

// ---------- Clients ----------
export async function createClient(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const name = String(formData.get("name") || "").trim() || null;
  const password = String(formData.get("password") || "");
  if (!email || password.length < 6) return;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return;

  await prisma.user.create({
    data: { email, name, password: await bcrypt.hash(password, 10), role: "CLIENT" },
  });
  revalidatePath("/admin/clients");
}

export async function deleteClient(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await prisma.user.delete({ where: { id } });
  revalidatePath("/admin/clients");
}

// ---------- Staff (stage owners) ----------
export async function createStaff(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const name = String(formData.get("name") || "").trim() || null;
  const password = String(formData.get("password") || "");
  if (!email || password.length < 6) return;

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return;

  await prisma.user.create({
    data: { email, name, password: await bcrypt.hash(password, 10), role: "STAFF" },
  });
  revalidatePath("/admin/staff");
}

export async function deleteStaff(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await prisma.user.delete({ where: { id } }); // cascades stage ownerships
  revalidatePath("/admin/staff");
}

// Assign (or clear) the owner for a stage. Global: one owner per stage type.
export async function assignStage(formData: FormData) {
  await requireAdmin();
  const type = String(formData.get("type")) as PhaseType;
  const userId = String(formData.get("userId") || "");

  if (!userId) {
    await prisma.stageOwner.deleteMany({ where: { type } });
  } else {
    await prisma.stageOwner.upsert({
      where: { type },
      create: { type, userId },
      update: { userId },
    });
  }
  revalidatePath("/admin/staff");
}

// ---------- Projects ----------
export async function createProject(formData: FormData) {
  await requireAdmin();
  const code = String(formData.get("code") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const clientId = String(formData.get("clientId") || "");
  if (!code || !name || !clientId) return;

  const project = await prisma.project.create({
    data: {
      code,
      name,
      clientId,
      locationName: String(formData.get("locationName") || "") || null,
      address: String(formData.get("address") || "") || null,
      lat: formData.get("lat") ? Number(formData.get("lat")) : null,
      lng: formData.get("lng") ? Number(formData.get("lng")) : null,
    },
  });
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${project.id}`);
}

export async function updateProject(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await prisma.project.update({
    where: { id },
    data: {
      code: String(formData.get("code") || "").trim(),
      name: String(formData.get("name") || "").trim(),
      locationName: String(formData.get("locationName") || "") || null,
      address: String(formData.get("address") || "") || null,
      lat: formData.get("lat") ? Number(formData.get("lat")) : null,
      lng: formData.get("lng") ? Number(formData.get("lng")) : null,
    },
  });
  revalidatePath(`/admin/projects/${id}`);
}

export async function deleteProject(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  await prisma.project.delete({ where: { id } });
  revalidatePath("/admin/projects");
  redirect("/admin/projects");
}

export async function uploadProjectDocument(formData: FormData) {
  await requireAdmin();
  const projectId = String(formData.get("projectId"));
  const title = String(formData.get("title") || "Document").trim();
  const saved = await saveFile(formData.get("file"), "documents");
  if (!saved) return;
  await prisma.document.create({ data: { projectId, title, key: saved.key } });
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function deleteDocument(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const doc = await prisma.document.findUnique({ where: { id } });
  if (doc) {
    await storage.delete(doc.key).catch(() => {});
    await prisma.document.delete({ where: { id } });
    revalidatePath(`/admin/projects/${doc.projectId}`);
  }
}

// ---------- Chapters ----------
export async function createChapter(formData: FormData) {
  await requireAdmin();
  const projectId = String(formData.get("projectId"));
  const name = String(formData.get("name") || "").trim();
  if (!projectId || !name) return;

  const count = await prisma.chapter.count({ where: { projectId } });
  const project = await prisma.project.findUnique({ where: { id: projectId } });

  await prisma.chapter.create({
    data: {
      projectId,
      name,
      order: count,
      locationName: project?.locationName ?? null,
      address: project?.address ?? null,
      lat: project?.lat ?? null,
      lng: project?.lng ?? null,
      phases: {
        create: PHASE_ORDER.map((type) => ({ type, progress: 0 })),
      },
    },
  });
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function updateChapter(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const featured = await saveFile(formData.get("featured"), "featured");
  await prisma.chapter.update({
    where: { id },
    data: {
      name: String(formData.get("name") || "").trim(),
      locationName: String(formData.get("locationName") || "") || null,
      address: String(formData.get("address") || "") || null,
      lat: formData.get("lat") ? Number(formData.get("lat")) : null,
      lng: formData.get("lng") ? Number(formData.get("lng")) : null,
      ...(featured ? { featuredImage: featured.key } : {}),
    },
  });
  revalidatePath(`/admin/chapters/${id}`);
}

export async function deleteChapter(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const chapter = await prisma.chapter.findUnique({ where: { id } });
  if (chapter) {
    await prisma.chapter.delete({ where: { id } });
    revalidatePath(`/admin/projects/${chapter.projectId}`);
    redirect(`/admin/projects/${chapter.projectId}`);
  }
}

// ---------- Phases & Assets ----------
export async function setPhaseProgress(formData: FormData) {
  await requireAdmin();
  const phaseId = String(formData.get("phaseId"));
  const chapterId = String(formData.get("chapterId"));
  let progress = Number(formData.get("progress"));
  if (Number.isNaN(progress)) progress = 0;
  progress = Math.max(0, Math.min(100, Math.round(progress)));
  await prisma.phase.update({ where: { id: phaseId }, data: { progress } });
  revalidatePath(`/admin/chapters/${chapterId}`);
}

export async function uploadAsset(formData: FormData) {
  await requireAdmin();
  const phaseId = String(formData.get("phaseId"));
  const chapterId = String(formData.get("chapterId"));
  const kind = String(formData.get("kind")) as AssetKind;
  const title = String(formData.get("title") || "") || null;
  const prefix = kind === "PHOTO" ? "photos" : "documents";
  const saved = await saveFile(formData.get("file"), prefix);
  if (!saved) return;
  await prisma.asset.create({
    data: { phaseId, kind, title, key: saved.key, mimeType: saved.mimeType },
  });
  revalidatePath(`/admin/chapters/${chapterId}`);
}

export async function deleteAsset(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const chapterId = String(formData.get("chapterId"));
  const asset = await prisma.asset.findUnique({ where: { id } });
  if (asset) {
    await storage.delete(asset.key).catch(() => {});
    await prisma.asset.delete({ where: { id } });
    revalidatePath(`/admin/chapters/${chapterId}`);
  }
}
