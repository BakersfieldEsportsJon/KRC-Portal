import crypto from 'crypto';

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function deriveEncryptionKey(input: string): string {
  if (/^[0-9a-f]{64}$/i.test(input)) {
    return input.toLowerCase();
  }
  return crypto.createHash('sha256').update(input).digest('hex');
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: requireEnv('DATABASE_URL'),
  sessionSecret: requireEnv('SESSION_SECRET'),
  encryptionKey: deriveEncryptionKey(requireEnv('ENCRYPTION_KEY')),
  mfaIssuer: process.env.MFA_ISSUER || 'KRC-CheckIn',
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID,
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN,
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER,
  frontendUrl: process.env.FRONTEND_URL || '',
  facesheetStoragePath: process.env.FACESHEET_STORAGE_PATH || './uploads/facesheets',
} as const;
