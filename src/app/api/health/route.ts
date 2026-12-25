import { connection, NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { HTTP_STATUS } from "@/server/http/http-status";

// Reports whether the application is running and can reach the database.
export async function GET() {
  await connection(); // Always run at request time, never during the build.

  let isDatabaseUp = true;

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    console.error("[HEALTH] Database check failed", error);
    isDatabaseUp = false;
  }

  return NextResponse.json(
    {
      status: isDatabaseUp ? "ok" : "degraded",
      service: "preclass",
      database: isDatabaseUp ? "up" : "down",
      timestamp: new Date().toISOString(),
    },
    { status: isDatabaseUp ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE },
  );
}
