import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const passwordHash = await bcrypt.hash('AdminPassword123!', 12);
  await prisma.user.upsert({
    where: { email: 'admin@krc.local' },
    update: {},
    create: {
      email: 'admin@krc.local',
      passwordHash,
      firstName: 'System',
      lastName: 'Admin',
      role: 'ADMIN',
      mfaEnabled: false,
    },
  });

  // Create default system settings
  const defaults = [
    { key: 'inactivity_threshold_days', value: '30' },
    {
      key: 'sms_inactivity_template',
      value:
        "Hi {firstName}, we haven't seen you at {orgName} recently. We hope you're doing well! Feel free to stop by anytime.",
    },
    { key: 'org_name', value: 'Bakersfield eSports Center' },
  ];

  for (const setting of defaults) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }

  console.log('Seed complete');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
