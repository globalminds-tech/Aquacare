import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "./generated/prisma/client";

neonConfig.poolQueryViaFetch = true;
neonConfig.fetchFunction = async (
  input: Parameters<typeof fetch>[0],
  init?: Parameters<typeof fetch>[1]
) => {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await fetch(input, init);
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
};

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaClientCtor?: typeof PrismaClient;
};

function createPrismaClient() {
  const adapter = new PrismaNeon({
    connectionString: process.env.DATABASE_URL,
  });

  return new PrismaClient({
    adapter,
    transactionOptions: {
      maxWait: 15000,
      timeout: 30000,
    },
  });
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
