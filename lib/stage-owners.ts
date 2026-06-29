import type { PhaseType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function ownedStageTypes(userId: string): Promise<PhaseType[]> {
  const rows = await prisma.stageOwner.findMany({
    where: { userId },
    select: { type: true },
  });
  return rows.map((r) => r.type);
}
