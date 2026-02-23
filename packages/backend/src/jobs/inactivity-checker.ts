import cron from 'node-cron';
import { prisma } from '../lib/prisma.js';
import { sendSms } from '../services/sms.service.js';
import { decrypt } from '../services/encryption.service.js';

export function startInactivityChecker(): void {
  // Run daily at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('Running inactivity check...');

    try {
      const thresholdSetting = await prisma.systemSetting.findUnique({
        where: { key: 'inactivity_threshold_days' },
      });
      const defaultThreshold = thresholdSetting ? parseInt(thresholdSetting.value, 10) : 30;

      const templateSetting = await prisma.systemSetting.findUnique({
        where: { key: 'sms_inactivity_template' },
      });
      const template =
        templateSetting?.value ||
        'Hi {firstName}, we haven\'t seen you at {orgName} recently. We hope you\'re doing well! Feel free to stop by anytime.';

      const orgNameSetting = await prisma.systemSetting.findUnique({
        where: { key: 'org_name' },
      });
      const orgName = orgNameSetting?.value || 'our center';

      const activeClients = await prisma.client.findMany({
        where: {
          isActive: true,
          smsOptOut: false,
          phone: { not: null },
        },
        select: {
          id: true,
          firstName: true,
          phone: true,
          lastCheckIn: true,
          inactivityThreshold: true,
        },
      });

      const now = new Date();

      for (const client of activeClients) {
        const threshold = client.inactivityThreshold ?? defaultThreshold;
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - threshold);

        const isInactive = !client.lastCheckIn || client.lastCheckIn < cutoff;
        if (!isInactive) continue;

        let firstName: string;
        try {
          firstName = decrypt(client.firstName);
        } catch {
          firstName = client.firstName;
        }

        let phone: string;
        try {
          phone = decrypt(client.phone!);
        } catch {
          phone = client.phone!;
        }

        const message = template
          .replace('{firstName}', firstName)
          .replace('{orgName}', orgName);

        await sendSms({
          clientId: client.id,
          phone,
          message,
        });
      }

      console.log('Inactivity check complete');
    } catch (error) {
      console.error('Inactivity checker failed:', error);
    }
  });

  console.log('Inactivity checker scheduled (daily at 9 AM)');
}
