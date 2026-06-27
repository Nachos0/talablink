import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
let prisma = globalForPrisma.prisma;

export function getDb() {
  const client = prisma ??= new PrismaClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  return client;
}

export const db = new Proxy({} as PrismaClient, {
  get: (_, property) => {
    const value = getDb()[property as keyof PrismaClient];
    return typeof value === "function" ? value.bind(getDb()) : value;
  },
});
