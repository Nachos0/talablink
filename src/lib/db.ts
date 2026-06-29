import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
let prisma = globalForPrisma.prisma;

export const pooledDatabaseUrl = (value = process.env.DATABASE_URL) => {
  if (!value) return value;
  const url = new URL(value);
  if (url.port === "6543") {
    url.searchParams.set("pgbouncer", "true");
    url.searchParams.set("connection_limit", "5");
  }
  return url.toString();
};

const sessionDatabaseUrl = (value?: string) => {
  if (!value) return;
  const url = new URL(value);
  if (
    url.port !== "5432" ||
    !url.hostname.endsWith(".pooler.supabase.com")
  )
    return;
  url.searchParams.delete("pgbouncer");
  url.searchParams.set("connection_limit", "5");
  return url.toString();
};

export const runtimeDatabaseUrl = (
  pooled = process.env.DATABASE_URL,
  session = process.env.DATABASE_SESSION_URL || process.env.DIRECT_URL,
) => sessionDatabaseUrl(session) || pooledDatabaseUrl(pooled);

export function getDb() {
  const url = runtimeDatabaseUrl();
  const client = prisma ??= url
    ? new PrismaClient({ datasources: { db: { url } } })
    : new PrismaClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = client;
  return client;
}

export const db = new Proxy({} as PrismaClient, {
  get: (_, property) => {
    const value = getDb()[property as keyof PrismaClient];
    return typeof value === "function" ? value.bind(getDb()) : value;
  },
});
