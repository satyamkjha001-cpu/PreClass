# Prisma

- `schema.prisma`: generator and datasource.
- `models/`: one file per model group. Prisma merges them automatically.
- `migrations/`: SQL history. Commit it, and never edit an applied migration.

The connection URL is read in `prisma.config.ts` from `DATABASE_URL`.
