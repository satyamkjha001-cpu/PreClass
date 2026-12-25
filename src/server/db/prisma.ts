
import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/server/config/env";
import { modelOperations } from "./extensions/model-operations";

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: getEnv().DATABASE_URL,
  });

  return new PrismaClient({ adapter }).$extends(modelOperations);
}

export type ExtendedPrismaClient = ReturnType<
  typeof createPrismaClient
>;

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined;
};

export function getPrismaClient(): ExtendedPrismaClient {
  globalForPrisma.prisma ??= createPrismaClient();

  return globalForPrisma.prisma;
}

export const prisma = getPrismaClient();

/** The client that prisma.$transaction() passes to its callback. */
export type TransactionClient = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends"
>;
