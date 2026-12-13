import { PrismaClient } from "@prisma/client";
import crypto from "node:crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function main() {
  const args = process.argv.slice(2);
  const emailArg = args.find((a) => a.startsWith("--email="));
  const passwordArg = args.find((a) => a.startsWith("--password="));

  if (!emailArg || !passwordArg) {
    console.error("Usage: npm run admin:reset-password -- --email=user@domain.com --password=NewStrongPassword");
    process.exit(1);
  }

  const email = emailArg.split("=")[1]?.trim().toLowerCase();
  const password = passwordArg.split("=")[1];

  if (!email || !password || password.length < 10) {
    console.error("Error: Valid email and password (min 10 chars) required.");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Error: No staff account found for ${email}`);
    process.exit(1);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hashPassword(password), isActive: true },
  });

  console.log(`Password updated and account activated for ${email} (${user.role}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
