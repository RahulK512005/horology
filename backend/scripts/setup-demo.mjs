import { randomBytes, scryptSync } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";

const url = new URL(process.env.DATABASE_URL || "");
if (url.hostname !== "127.0.0.1" || url.port !== "55439" || url.username !== "horology" || url.pathname !== "/postgres") {
  throw new Error("Demo accounts require the isolated HOROLOGY database on port 55439.");
}

const accounts = [
  { email: "customer@horology.demo", name: "Demo customer", role: "CUSTOMER" },
  { email: "admin@horology.demo", name: "Demo admin", role: "ADMIN" },
];
const db = new PrismaClient();
try {
  const credentials = [];
  for (const account of accounts) {
    const password = randomBytes(24).toString("base64url");
    const salt = randomBytes(16).toString("hex");
    const passwordHash = salt + ":" + scryptSync(password, salt, 64).toString("hex");
    await db.user.upsert({
      where: { email: account.email },
      create: { ...account, passwordHash },
      update: { ...account, passwordHash, active: true, sessions: { deleteMany: {} } },
    });
    credentials.push({ label: account.name, email: account.email, password, destination: account.role === "ADMIN" ? "/admin" : "/account" });
  }
  await mkdir(".local", { recursive: true });
  await writeFile(".local/demo-credentials.json", JSON.stringify(credentials), { mode: 0o600 });
  console.info("Demo customer and admin are ready.");
} finally {
  await db.$disconnect();
}
