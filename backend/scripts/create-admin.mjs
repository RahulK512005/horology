import { PrismaClient } from "@prisma/client";

// Run after registering and verifying ownership of your intended admin account.
// Only someone with database credentials can execute this local administration step.
const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run admin:create -- your-registered-email@example.com");
  process.exitCode = 1;
} else {
  const db = new PrismaClient();
  try {
    const account = await db.user.findUnique({ where: { email }, select: { id: true, active: true } });
    if (!account?.active) throw new Error("Register an active account with this email first.");
    await db.$transaction([
      db.user.update({ where: { id: account.id }, data: { role: "ADMIN" } }),
      db.session.deleteMany({ where: { userId: account.id } }),
    ]);
    console.log("Administrator access enabled. Sign in again to open /admin.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
