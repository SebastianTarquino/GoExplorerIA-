import 'dotenv/config';
import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashSession(raw) {
  const secret = process.env.SESSION_SECRET || 'dev-only-change-me';
  return crypto.createHmac('sha256', secret).update(raw).digest('hex');
}

async function main() {
  const demoSessionHash = hashSession('seed-demo-session');

  const user = await prisma.user.upsert({
    where: { sessionKeyHash: demoSessionHash },
    update: {},
    create: { sessionKeyHash: demoSessionHash },
  });

  console.log('[seed] Usuario de verificación:', user.id);
}

main()
  .catch((e) => {
    console.error('[seed] Error:', e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
