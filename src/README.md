# PreClass

**Revise the right concepts before every class.**

PreClass is an AI-powered prerequisite-based learning and revision platform.

## Core principle

AI suggests. Teachers approve. Students learn.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui and Radix UI
- PostgreSQL
- Prisma
- Zod

## Development

You need Node.js and Docker Desktop.

1. Create your environment file, then fill in the values it describes:

```bash
cp .env.example .env
```

2. Install dependencies (this also generates the Prisma client):

```bash
npm install
```

3. Start PostgreSQL and create the tables:

```bash
npm run db:up
```

```bash
npm run db:deploy
```

4. Start the development server:

```bash
npm run dev
```

After changing a model in `prisma/models`, create a migration with
`npm run db:migrate -- --name describe_the_change`. View data with
`npm run db:studio`.

Open http://localhost:3000.

## Current routes

- `/` — Application landing page
- `/login` — Initial teacher login interface
- `/teacher` — Initial teacher dashboard
- `/student` — Student batch-entry interface
- `/api/health` — Application and database health

### API

| Route | Methods |
| --- | --- |
| `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | POST |
| `/api/users/me` | GET, PATCH |
| `/api/batches` | GET, POST |
| `/api/batches/[id]` | GET, PATCH |
| `/api/batches/[id]/enrollments` | GET, POST |
| `/api/enrollments/[id]` | PATCH |
| `/api/batches/[id]/courses` | GET, POST |
| `/api/courses/[id]` | GET, PATCH, DELETE |
| `/api/courses/[id]/topics` | GET, POST |
| `/api/topics/[id]` | GET, PATCH, DELETE |
| `/api/topics/[id]/prerequisites/[prerequisiteId]` | PUT, DELETE |
| `/api/topics/[id]/lessons` | GET, POST |
| `/api/lessons/[id]` | GET, PATCH, DELETE |
| `/api/lessons/[id]/revisions` | GET, POST |
| `/api/revisions/[id]` | GET, PATCH, DELETE |
| `/api/revisions/[id]/status` | POST |

## Code structure

Each folder in `src/modules` has `schemas/` (Zod validation) and a service
(business logic and access checks). Files in `src/app/api` only handle HTTP.

## Tests

```bash
npm test
```

The integration test is skipped unless `TEST_DATABASE_URL` points to a separate
PostgreSQL database that already has the schema.

## Project status

See [PROGRESS.md](../PROGRESS.md).
