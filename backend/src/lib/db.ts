import { PrismaClient } from "@prisma/client";

const development = globalThis as typeof globalThis & { horologyDb?: PrismaClient };
export const db = development.horologyDb ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") development.horologyDb = db;

