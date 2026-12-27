import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/app/generated/prisma/client";
import { env } from "@/lib/env";

// En desarrollo el hot reload recrearía el cliente y agotaría las conexiones.
const global_ = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  global_.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
  });

if (process.env.NODE_ENV !== "production") {
  global_.prisma = db;
}
