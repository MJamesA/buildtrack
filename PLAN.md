# MyMoldtech Clone — Build Plan

A full working clone of the MyMoldtech project-progress system (client portal +
admin back-office) built on **Next.js + Postgres**, with **S3-compatible** file
storage and **generic demo data**.

---

## 1. What we're replicating (from the live site)

**Domain:** Moldtech builds precast-concrete-plant equipment. Clients track the
manufacturing progress of the items ("chapters") in their order.

**Hierarchy**
```
Client (login)
└── Project            e.g. "PROY25-050 AGC"        (a client may have several)
    ├── Project Documents   PDFs (scope of supply, etc.)
    └── Chapter            a manufactured item, e.g. "MANUAL MOULD FOR COLUMNS"
        ├── overall % (derived from phase %s)
        ├── Featured image ("Project Overview")
        ├── Project Location (address + map)
        └── 6 Phases, each with its own %, photos, documents:
            1. Creation
            2. Design
            3. Execution
            4. Shipping
            5. Assembly
            6. Technical Documentation
```

**Client screens observed**
- `client-login` — email + password + "I accept the terms" → Sign In
- `dashboard` (Home) — project selector, Project Documents card, Chapters list
  (each row: folder icon, name, % badge, "View details →")
- `chapter/<id>` — phase stepper (6 phases w/ %), per-phase section with
  **Photos** (thumbnail gallery + lightbox) and **Documents** (name + View),
  Project Location (Google Maps embed)
- Sidebar — logo, user + role badge ("Client"), Home, Projects (expands to the
  client's projects), Log Out

**Admin side** (not visible to us, but required to make the system work) — infer a
back-office to manage everything below.

---

## 2. Target architecture

- **Framework:** Next.js (App Router, TypeScript) — one app serving both the
  client portal and the admin back-office + API routes.
- **DB:** Postgres via **Prisma** ORM.
- **Auth:** credentials (email + password, bcrypt) with role-based sessions
  (`CLIENT`, `ADMIN`). Auth.js (NextAuth) credentials provider + JWT session,
  middleware-guarded routes.
- **Storage:** S3-compatible via `@aws-sdk/client-s3` behind a small
  `StorageAdapter` interface. Uploads go through a server action / route that
  returns a key; reads are served via presigned GET URLs. Works with AWS S3,
  Cloudflare R2, or MinIO by config (endpoint + creds in env).
- **Maps:** Google Maps embed iframe (same as original); address + lat/lng stored
  per chapter (or per project).
- **Styling:** Tailwind CSS, matching the original's look (dark-blue sidebar,
  white content, rounded cards, % pill badges, phase stepper).

### Routes
```
/login                         client + admin login
/(client)/dashboard            project selector, documents, chapters
/(client)/chapter/[id]         phase stepper, photos, docs, location
/(admin)/admin                 overview
/(admin)/admin/clients         CRUD clients (create login, assign projects)
/(admin)/admin/projects        CRUD projects + project documents
/(admin)/admin/projects/[id]/chapters   CRUD chapters
/(admin)/admin/chapters/[id]   edit phases: set %, upload photos/docs, featured img, location
/api/...  or server actions    data + upload/presign endpoints
```

---

## 3. Data model (Prisma)

```prisma
enum Role { ADMIN CLIENT }
enum PhaseType { CREATION DESIGN EXECUTION SHIPPING ASSEMBLY TECHNICAL_DOCUMENTATION }
enum AssetKind { PHOTO DOCUMENT }

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String                 // bcrypt hash
  name      String?
  role      Role     @default(CLIENT)
  projects  Project[]              // projects owned by this client
  createdAt DateTime @default(now())
}

model Project {
  id          String   @id @default(cuid())
  code        String   @unique     // "PROY25-050 AGC"
  name        String
  client      User     @relation(fields: [clientId], references: [id])
  clientId    String
  documents   Document[]           // project-level docs
  chapters    Chapter[]
  // location (shared default for chapters)
  locationName String?
  address      String?
  lat          Float?
  lng          Float?
  createdAt   DateTime @default(now())
}

model Chapter {
  id            String   @id @default(cuid())
  project       Project  @relation(fields: [projectId], references: [id])
  projectId     String
  name          String                 // "MANUAL MOULD FOR COLUMNS"
  order         Int      @default(0)
  featuredImage String?                // storage key
  phases        Phase[]
  // optional per-chapter location override
  locationName  String?
  address       String?
  lat           Float?
  lng           Float?
  createdAt     DateTime @default(now())
}

model Phase {
  id        String     @id @default(cuid())
  chapter   Chapter    @relation(fields: [chapterId], references: [id])
  chapterId String
  type      PhaseType
  progress  Int        @default(0)     // 0..100
  assets    Asset[]
  @@unique([chapterId, type])
}

model Asset {                           // photos & documents for a phase
  id        String    @id @default(cuid())
  phase     Phase     @relation(fields: [phaseId], references: [id])
  phaseId   String
  kind      AssetKind
  title     String?                     // "Shipment 01"
  key       String                      // S3 object key
  mimeType  String?
  createdAt DateTime  @default(now())
}

model Document {                        // project-level documents
  id        String   @id @default(cuid())
  project   Project  @relation(fields: [projectId], references: [id])
  projectId String
  title     String
  key       String
  createdAt DateTime @default(now())
}
```

- **Chapter overall %** = average of its 6 phase %s (computed, not stored).
- **Project overall %** (optional) = average of chapter %s.

---

## 4. Build phases (delivery order)

1. **Scaffold** — Next.js + TS + Tailwind, Prisma, env config, folder structure.
2. **DB + auth** — Prisma schema + migration, seed script, Auth.js credentials,
   role middleware, login page.
3. **Client portal** — sidebar layout, dashboard (selector + docs + chapters),
   chapter detail (stepper, photo lightbox, docs, map). Matches original styling.
4. **Storage** — S3 adapter, upload route, presigned reads, wire photos/docs.
5. **Admin back-office** — CRUD for clients, projects, documents, chapters,
   phases (% + uploads), featured image, location.
6. **Demo seed** — 1 admin, 1–2 client logins, 2 projects, several chapters with
   varied phase progress, a few placeholder images/PDFs in the bucket.
7. **Polish + run** — verify flows end-to-end in the browser, README with setup.

---

## 5. Infrastructure decisions needed (no local Postgres / Docker found)

Your machine has Node 26 but **no Postgres, no Docker, no psql**. Pick one:

**Postgres**
- (A) Install locally via Homebrew (`brew install postgresql@16`) — fully local.
- (B) Free cloud Postgres (Neon / Supabase) — you paste a connection string.
- (C) I install Docker-free Postgres.app or similar.

**S3-compatible storage**
- (A) Cloud bucket (Cloudflare R2 / AWS S3) — you provide keys.
- (B) Local MinIO (needs a binary or Docker).
- (C) Start with a **local-disk fallback** that implements the same StorageAdapter
  interface, swap to real S3 later by setting env vars. (Recommended to get
  running fast; still "S3-compatible" by interface.)

**Recommended to move fastest:** Neon Postgres (free, 2-min setup) + local-disk
storage adapter now, real S3/R2 env-swappable later. I can also do fully local
(Homebrew Postgres) if you prefer nothing in the cloud.

---

## 6. Open questions before coding

1. Which Postgres + storage option above (or "you decide")?
2. Branding: keep the **Moldtech** name/logo/colors for the clone, or use a
   neutral placeholder brand?
3. Google Maps embed: plain iframe needs no key; interactive JS map needs a
   Google Maps API key. OK to use the keyless iframe embed (matches original)?
