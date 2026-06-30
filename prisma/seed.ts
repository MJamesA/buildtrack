import { PrismaClient, type PhaseType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { storage } from "../lib/storage";

const prisma = new PrismaClient();

const PHASES: PhaseType[] = [
  "CREATION",
  "DESIGN",
  "EXECUTION",
  "SHIPPING",
  "ASSEMBLY",
  "TECHNICAL_DOCUMENTATION",
];

// ---------- placeholder media ----------
function svgPlaceholder(label: string, color: string): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
  <rect width="800" height="600" fill="${color}"/>
  <rect x="40" y="40" width="720" height="520" fill="none" stroke="#ffffff55" stroke-width="4"/>
  <text x="400" y="300" font-family="Arial, sans-serif" font-size="40" fill="#ffffff"
    text-anchor="middle" dominant-baseline="middle">${label}</text>
  <text x="400" y="350" font-family="Arial, sans-serif" font-size="20" fill="#ffffffcc"
    text-anchor="middle" dominant-baseline="middle">AGC Group · demo image</text>
</svg>`;
  return Buffer.from(svg, "utf8");
}

// Minimal valid single-page PDF with correct xref offsets.
function pdfPlaceholder(title: string): Buffer {
  const lines = (s: string) => s.replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const objects: string[] = [];
  objects.push(`<< /Type /Catalog /Pages 2 0 R >>`);
  objects.push(`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`);
  objects.push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`
  );
  const content = `BT /F1 22 Tf 72 760 Td (${lines(title)}) Tj 0 -36 Td /F1 14 Tf (BuildTrack demo document) Tj ET`;
  objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`);

  let pdf = `%PDF-1.4\n`;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => {
    pdf += `${o.toString().padStart(10, "0")} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

const COLORS = ["#191e2b", "#23aa08", "#536877", "#1c8a06", "#2d3142", "#111620"];

async function putPhoto(label: string, i: number) {
  return storage.put(svgPlaceholder(label, COLORS[i % COLORS.length]), "image/svg+xml", "photos");
}
async function putDoc(title: string) {
  return storage.put(pdfPlaceholder(title), "application/pdf", "documents");
}

// ---------- demo definition ----------
const MOLD_FACTORY = {
  locationName: "BuildTrack Factory",
  address: "Industrial Park, Unit 12",
  lat: 37.3382,
  lng: -5.8412,
};

type ChapterDef = { name: string; progress: number[] }; // 6 phase percentages

const PROJECTS: {
  code: string;
  name: string;
  chapters: ChapterDef[];
}[] = [
  {
    code: "PRJ24-001 NORTH",
    name: "North Plant Equipment Package",
    chapters: [
      { name: "CONCRETE SKIP 2M3", progress: [0, 0, 0, 0, 0, 0] },
      { name: "LIFTING BEAM 12T", progress: [100, 0, 0, 0, 0, 0] },
      { name: "MANUAL MOULD FOR COLUMNS", progress: [100, 100, 50, 0, 0, 0] },
      { name: "MOULD FOR FOUNDATION 1.5X1.5M", progress: [100, 100, 100, 100, 0, 0] },
      { name: "TILTING TABLE 4X10M", progress: [100, 100, 100, 100, 100, 60] },
      { name: "CURING CHAMBER MODULE", progress: [100, 100, 100, 100, 100, 100] },
    ],
  },
  {
    code: "PRJ24-014 HARBOR",
    name: "Harbor Precast Line",
    chapters: [
      { name: "BATTERY MOULD 8 CELLS", progress: [100, 80, 0, 0, 0, 0] },
      { name: "GANTRY CRANE 20T", progress: [100, 100, 100, 0, 0, 0] },
      { name: "WET CAST TABLE", progress: [100, 100, 40, 0, 0, 0] },
    ],
  },
];

async function main() {
  console.log("Clearing existing data…");
  await prisma.asset.deleteMany();
  await prisma.phase.deleteMany();
  await prisma.document.deleteMany();
  await prisma.chapter.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const adminPw = await bcrypt.hash("admin123", 10);
  const clientPw = await bcrypt.hash("client123", 10);

  const admin = await prisma.user.create({
    data: {
      email: "admin@buildtrack.dev",
      password: adminPw,
      name: "BuildTrack Admin",
      role: "ADMIN",
    },
  });
  console.log("Admin:", admin.email, "/ admin123");

  const client = await prisma.user.create({
    data: {
      email: "client@buildtrack.dev",
      password: clientPw,
      name: "Northwind Industries",
      role: "CLIENT",
    },
  });

  const client2 = await prisma.user.create({
    data: {
      email: "acme@buildtrack.dev",
      password: clientPw,
      name: "Acme Precast",
      role: "CLIENT",
    },
  });
  console.log("Clients:", client.email, "&", client2.email, "/ client123");

  // Staff (stage owners)
  const staffPw = await bcrypt.hash("staff123", 10);
  const diana = await prisma.user.create({
    data: { email: "design@buildtrack.dev", name: "Diana Design", password: staffPw, role: "STAFF" },
  });
  const sam = await prisma.user.create({
    data: { email: "shipping@buildtrack.dev", name: "Sam Shipping", password: staffPw, role: "STAFF" },
  });
  const olu = await prisma.user.create({
    data: { email: "ops@buildtrack.dev", name: "Olu Operations", password: staffPw, role: "STAFF" },
  });
  await prisma.stageOwner.createMany({
    data: [
      { type: "DESIGN", userId: diana.id },
      { type: "SHIPPING", userId: sam.id },
      { type: "EXECUTION", userId: olu.id },
      { type: "ASSEMBLY", userId: olu.id },
    ],
  });
  console.log("Staff: design@, shipping@, ops@buildtrack.dev / staff123");

  let photoCounter = 0;

  for (const [pIdx, pdef] of PROJECTS.entries()) {
    const owner = pIdx < 2 ? client : client2; // both projects to client 1
    const projDocKey = await putDoc(`${pdef.code} — Scope of Supply`);
    const project = await prisma.project.create({
      data: {
        code: pdef.code,
        name: pdef.name,
        clientId: client.id,
        ...MOLD_FACTORY,
        documents: {
          create: [{ title: `${pdef.code}-scope-of-supply`, key: projDocKey }],
        },
      },
    });

    for (const [cIdx, cdef] of pdef.chapters.entries()) {
      const featuredKey = await putPhoto(cdef.name, photoCounter++);
      const chapter = await prisma.chapter.create({
        data: {
          projectId: project.id,
          name: cdef.name,
          order: cIdx,
          featuredImage: featuredKey,
          ...MOLD_FACTORY,
        },
      });

      for (const [phIdx, phType] of PHASES.entries()) {
        const progress = cdef.progress[phIdx] ?? 0;
        const phase = await prisma.phase.create({
          data: { chapterId: chapter.id, type: phType, progress },
        });

        // attach a couple of photos + a doc to phases that have started
        if (progress > 0) {
          const nPhotos = progress === 100 ? 2 : 1;
          for (let k = 0; k < nPhotos; k++) {
            const key = await putPhoto(`${cdef.name} · ${phType}`, photoCounter++);
            await prisma.asset.create({
              data: { phaseId: phase.id, kind: "PHOTO", title: null, key, mimeType: "image/svg+xml" },
            });
          }
          if (phType === "SHIPPING" || phType === "TECHNICAL_DOCUMENTATION") {
            const dkey = await putDoc(`${cdef.name} — ${phType}`);
            await prisma.asset.create({
              data: {
                phaseId: phase.id,
                kind: "DOCUMENT",
                title: phType === "SHIPPING" ? "Shipment 01" : "Tech Docs 01",
                key: dkey,
                mimeType: "application/pdf",
              },
            });
          }
        }
      }
    }
    console.log(`Project ${pdef.code}: ${pdef.chapters.length} chapters`);
  }

  // Give client2 one project of their own
  const c2docKey = await putDoc("PRJ25-003 SOUTH — Scope of Supply");
  const c2proj = await prisma.project.create({
    data: {
      code: "PRJ25-003 SOUTH",
      name: "South Yard Upgrade",
      clientId: client2.id,
      ...MOLD_FACTORY,
      documents: { create: [{ title: "PRJ25-003-scope", key: c2docKey }] },
    },
  });
  const c2chap = await prisma.chapter.create({
    data: {
      projectId: c2proj.id,
      name: "SHUTTERING SET TYPE A",
      order: 0,
      featuredImage: await putPhoto("SHUTTERING SET TYPE A", photoCounter++),
      ...MOLD_FACTORY,
    },
  });
  for (const [phIdx, phType] of PHASES.entries()) {
    await prisma.phase.create({
      data: { chapterId: c2chap.id, type: phType, progress: phIdx < 2 ? 100 : 0 },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
