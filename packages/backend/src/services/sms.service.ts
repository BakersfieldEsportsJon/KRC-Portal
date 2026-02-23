import twilio from 'twilio';
import { config } from '../config/index.js';
import { prisma } from '../lib/prisma.js';
import { logAction } from './audit.service.js';

let twilioClient: ReturnType<typeof twilio> | null = null;

if (config.twilioAccountSid && config.twilioAuthToken && config.twilioPhoneNumber) {
  twilioClient = twilio(config.twilioAccountSid, config.twilioAuthToken);
}

interface SendSmsParams {
  clientId: string;
  phone: string;
  message: string;
  userId?: string;
}

export async function sendSms(params: SendSmsParams): Promise<void> {
  if (!twilioClient || !config.twilioPhoneNumber) {
    console.warn('Twilio not configured — SMS not sent');
    return;
  }

  try {
    const result = await twilioClient.messages.create({
      body: params.message,
      from: config.twilioPhoneNumber,
      to: params.phone,
    });

    await prisma.smsLog.create({
      data: {
        clientId: params.clientId,
        phone: params.phone,
        message: params.message,
        status: 'SENT',
        twilioSid: result.sid,
      },
    });

    const maskedPhone = `***${params.phone.slice(-4)}`;
    logAction({
      userId: params.userId,
      action: 'SMS_SENT',
      resource: 'SmsLog',
      details: { clientId: params.clientId, phone: maskedPhone },
    });
  } catch (error) {
    console.error('SMS send failed:', error);

    await prisma.smsLog.create({
      data: {
        clientId: params.clientId,
        phone: params.phone,
        message: params.message,
        status: 'FAILED',
      },
    });
  }
}
