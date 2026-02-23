import app from './app.js';
import { config } from './config/index.js';
import { prisma } from './lib/prisma.js';
import { startInactivityChecker } from './jobs/inactivity-checker.js';

async function main() {
  await prisma.$connect();
  console.log('Database connected');

  startInactivityChecker();

  app.listen(config.port, () => {
    console.log(`KRC Check-In API running on port ${config.port}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
