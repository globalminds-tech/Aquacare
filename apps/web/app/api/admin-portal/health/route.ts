import { connection } from "next/server";
import { prisma } from "@aquacare/db";

export async function GET() {
  await connection();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok", app: "admin" });
  } catch (error) {
    return Response.json(
      {
        status: "error",
        app: "admin",
        message: error instanceof Error ? error.message : "Database check failed",
      },
      { status: 500 }
    );
  }
}
