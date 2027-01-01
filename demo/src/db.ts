// Replaces lib/db.ts.
import type { PrismaClient } from "@prisma/client";
import { getPrisma } from "@/demo/database";

export const prisma = new Proxy({} as PrismaClient, { get: (_, prop) => Reflect.get(getPrisma(), prop) });
