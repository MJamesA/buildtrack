# BuildTrack — Project Progress System

A full-stack clone of a precast-equipment **project progress tracker** (modelled on
MyMoldtech). Clients log in to follow the manufacturing progress of each item in
their order across six phases; admins manage everything from a back-office.

Built with **Next.js 16 (App Router) · TypeScript · Prisma · PostgreSQL · Auth.js ·
Tailwind CSS**, with an **S3-compatible storage adapter** (local-disk by default).

## Features

**Client portal**
- Email/password login (with terms acceptance)
- Dashboard: project selector, project documents, chapters list with live progress
- Chapter detail: 6-phase stepper (Creation → Design → Execution → Shipping →
  Assembly → Technical Documentation), per-phase photo galleries (with lightbox)
  and documents, featured image, and a location map

**Admin back-office**
- Overview dashboard (counts + recent projects)
- CRUD clients (provision logins)
- CRUD projects (assign to client, set location)
- Manage project documents (upload / remove)
- CRUD chapters (auto-creates the 6 phases)
- Per-phase progress + photo/document uploads, featured image

**Platform**
- Role-based access (`ADMIN` / `CLIENT`) enforced in middleware + server helpers
- Server Actions for all mutations; presigned/served file URLs
- Pluggable storage: `local` disk now, swap to AWS S3 / Cloudflare R2 / MinIO via env

## Getting started

```bash
npm install
cp .env.example .env        # then fill in DATABASE_URL etc.
npm run db:migrate          # apply schema (uses DIRECT_URL)
npm run db:seed             # load demo data
npm run dev                 # http://localhost:3000  (this repo runs on :3100)
```

### Demo logins
| Role   | Email                  | Password   |
|--------|------------------------|------------|
| Admin  | `admin@buildtrack.dev` | `admin123` |
| Client | `client@buildtrack.dev`| `client123`|
| Client | `acme@buildtrack.dev`  | `client123`|

## Environment

See `.env.example`. Key vars:
- `DATABASE_URL` — pooled Postgres URL (PgBouncer) used by the app
- `DIRECT_URL` — direct Postgres URL used for migrations
- `AUTH_SECRET` — Auth.js session secret
- `STORAGE_DRIVER` — `local` (default) or `s3`
- `S3_*` — only needed when `STORAGE_DRIVER=s3`

### Switching to real S3 storage
Set `STORAGE_DRIVER=s3` and fill `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`,
`S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` (and optionally `S3_PUBLIC_URL`).
No code changes — the `StorageAdapter` in `lib/storage.ts` handles both.

## Data model

```
User (ADMIN | CLIENT)
└── Project (code, name, location)
    ├── Document[]                     project-level files
    └── Chapter (name, featuredImage)  a manufactured item
        └── Phase × 6 (type, progress 0–100)
            └── Asset[] (PHOTO | DOCUMENT)
```
Chapter progress = average of its 6 phase percentages.

## Project structure

```
app/
  login/                     login page + form
  (client)/                  client portal (sidebar layout)
    dashboard/               project selector, docs, chapters
    chapter/[id]/            phase stepper, photos, docs, map
  (admin)/                   admin back-office (sidebar layout)
    admin/                   overview, clients, projects, chapters editors
  api/auth/[...nextauth]/    Auth.js handlers
  api/files/[...key]/        local file serving
  actions/                   server actions (auth, admin CRUD + uploads)
lib/        prisma, storage adapter, auth helpers, phase metadata
components/  sidebar, progress, phase stepper, photo gallery, selectors
prisma/     schema + seed
```
