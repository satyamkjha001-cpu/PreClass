# PreClass

**Revise the right concepts before every class.**

PreClass shows students what to revise before a lecture. Teachers upload their
lecture PDFs, and AI suggests the topics students need first, writes notes and
summaries, and answers questions about the topic.

![A class page for students, with the topic to revise first, the lecture PDF and the questions](docs/student-class.png)

## How it works

1. A teacher creates a classroom and shares its code. Students need no account.
2. The teacher uploads lecture PDFs. The text is saved page by page.
3. AI suggests which topics to revise first, and drafts notes and a summary.
   Students see them only after the teacher approves them.
4. Students ask questions. A saved answer is reused when there is one.
   Otherwise the AI answers, and the answer is saved for the whole class.

AI answers to questions appear at once, marked as not checked. The teacher can
approve, correct or hide them.

![A class page for teachers, with buttons for AI suggestions, a summary and notes](docs/teacher-class.png)

The screenshots show sample data.

## Technology

| Part | Built with |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Database | PostgreSQL with Prisma and versioned migrations |
| Validation | Zod, for requests, settings and AI answers |
| AI | Gemini, Claude, or a service with an OpenAI-compatible API |

## Parts worth reading

- **Finding the right pages:** a question is compared with every PDF page by
  shared keywords, and at most four pages are sent to the AI. The answer keeps
  the page numbers it used. This is word matching, not embeddings.
  [`text-search.ts`](src/lib/text-search.ts),
  [`questions.service.ts`](src/modules/questions/questions.service.ts)
- **Controlling AI cost:** each classroom gets 30 new AI answers an hour, and two
  clicks at the same moment send only one paid request.
  [`generate-notes.service.ts`](src/modules/revisions/generate-notes.service.ts)
- **Login limit:** 10 wrong passwords for one email in 15 minutes. Checking and
  counting are one SQL statement, so parallel requests cannot get past it.
  [`rate-limit.ts`](src/server/security/rate-limit.ts)
- **Private data:** teachers only reach their own classrooms, and PDFs are never
  in a public folder.

## Run it

You need Node.js and PostgreSQL with an empty `preclass` database.

```bash
cp .env.example .env    # then fill in the values it describes
npm install
npm run db:deploy
npm run dev
```

Open http://localhost:3000. Everything except the AI features works without an
AI key. [src/README.md](src/README.md) has the AI settings, routes and code
structure.

## Tests

```bash
TEST_DATABASE_URL=postgresql://... npm test
```

There are 84 unit and integration tests. Use a separate database that already
has the tables. Without `TEST_DATABASE_URL` the integration tests are skipped.
A local stand-in replaces the AI, so tests never make a paid request.

## Not built yet

- Online file storage, which it needs before going online
- Email verification
- Text from scanned PDFs
- AI chat

See [PROGRESS.md](PROGRESS.md) for details.
