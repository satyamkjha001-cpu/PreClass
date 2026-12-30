# PreClass Development Progress

## Phase 1 — Project Foundation

### Completed

- [x] Next.js project initialized.
- [x] TypeScript configured.
- [x] Tailwind CSS configured.
- [x] shadcn/ui initialized.
- [x] Initial dependencies installed.
- [x] ESLint configured.
- [x] Initial lint, TypeScript and production build passed.
- [x] Application directory structure created.
- [x] Initial teacher login interface scaffolded.
- [x] Initial teacher dashboard scaffolded.
- [x] Initial student entry interface scaffolded.
- [x] Application liveness endpoint scaffolded.
- [x] Initial project documentation created.

### Pending

- [x] Inspect existing PostgreSQL installation.
- [x] Verify Docker and PostgreSQL status.
- [x] Configure Prisma using the verified database environment.
- [x] Configure environment validation with Zod.
- [x] Implement reusable database client.
- [x] Test actual database connectivity.
- [x] Add database-aware health checks.
- [ ] Complete frontend foundation.
- [x] Run final lint verification.
- [x] Run final TypeScript verification.
- [x] Run final production build.

## Phase 2 — Backend modules

### Completed

- [x] Registration, login, logout and session cookie.
- [x] Role and batch-level authorization.
- [x] Profile, batches, courses, topics and lessons.
- [x] Student access by classroom code, without student accounts.
- [x] Topic prerequisites with cycle detection.
- [x] Revision review, approval and publication workflow.
- [x] First database migration.
- [x] Private PDF upload with text stored page by page.
- [x] AI prerequisite suggestions with teacher review with Gemini, Claude or
      another service (tried with real Gemini on a small sample).
- [x] AI-written revision notes as drafts for teacher review (tried with
      real Gemini on a small sample).
- [x] Question bank: the AI answers new student questions and saves them for
      the topic (tried with real Gemini on a small sample).
- [x] Teacher button that fills a topic with common questions and answers.
- [x] Add a shared Google Doc or Drive PDF by link, to classes in several
      classrooms at once.
- [x] Add all topics of a course: a ready-made DSA outline, AI for other
      subjects.
- [x] Upload up to 10 PDFs at once with suggested names, and rename them.
- [x] AI summary of a PDF, shown to students after the teacher approves it.
- [x] Student page with two tabs: the summary and the PDF.
- [x] Full study notes written from one PDF, as a draft for teacher review.
- [x] Unit tests, and an integration test of the teacher-to-student journey.

### Pending

- [x] Teacher pages: classrooms, courses, topics, classes, material review.
- [x] Student pages: enter by code, browse by topic and class, revise.
- [x] Login rate limiting: 10 wrong passwords per email in 15 minutes.
- [ ] Email verification.
- [ ] Cloudflare R2 storage (needed before going online).
- [ ] Text from scanned PDFs.
- [ ] AI chat (validation schemas only so far; `Conversation` still requires a
      student account, so it needs a schema change).

## Later phases

- Topic and prerequisite catalog.
- Student revision experience.
- Background processing.
- Testing and deployment.
