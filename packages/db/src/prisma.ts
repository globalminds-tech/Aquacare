import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "./generated/prisma/client";

neonConfig.poolQueryViaFetch = true;

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaClientCtor?: typeof PrismaClient;
};

function createPrismaClient() {
  const adapter = new PrismaNeon({
    connectionString: process.env.DATABASE_URL,
  });

  return new PrismaClient({ adapter });
}

const isStaleDevClient =
  process.env.NODE_ENV !== "production" &&
  Boolean(globalForPrisma.prisma) &&
  globalForPrisma.prismaClientCtor !== PrismaClient;

export const prisma =
  !isStaleDevClient && globalForPrisma.prisma
    ? globalForPrisma.prisma
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaClientCtor = PrismaClient;
}
