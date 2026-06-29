import type { PhaseType } from "@prisma/client";

// Canonical phase order + display labels (matches the 6-phase manufacturing flow)
export const PHASE_ORDER: PhaseType[] = [
  "CREATION",
  "DESIGN",
  "EXECUTION",
  "SHIPPING",
  "ASSEMBLY",
  "TECHNICAL_DOCUMENTATION",
];

export const PHASE_LABELS: Record<PhaseType, string> = {
  CREATION: "Creation",
  DESIGN: "Design",
  EXECUTION: "Execution",
  SHIPPING: "Shipping",
  ASSEMBLY: "Assembly",
  TECHNICAL_DOCUMENTATION: "Technical Documentation",
};

export function sortPhases<T extends { type: PhaseType }>(phases: T[]): T[] {
  return [...phases].sort(
    (a, b) => PHASE_ORDER.indexOf(a.type) - PHASE_ORDER.indexOf(b.type)
  );
}

// Overall chapter progress = average of all phase progress values
export function chapterProgress(phases: { progress: number }[]): number {
  if (phases.length === 0) return 0;
  const sum = phases.reduce((acc, p) => acc + p.progress, 0);
  return Math.round(sum / phases.length);
}
