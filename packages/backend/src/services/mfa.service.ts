import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { encrypt, decrypt } from './encryption.service.js';
import { config } from '../config/index.js';

export function generateSecret(email: string): { secret: string; otpauthUrl: string } {
  const generated = speakeasy.generateSecret({
    name: `${config.mfaIssuer}:${email}`,
    issuer: config.mfaIssuer,
    length: 20,
  });

  const encryptedSecret = encrypt(generated.base32);
  const otpauthUrl = generated.otpauth_url!;

  return { secret: encryptedSecret, otpauthUrl };
}

export async function generateQRCode(otpauthUrl: string): Promise<string> {
  return QRCode.toDataURL(otpauthUrl);
}

export function verifyToken(encryptedSecret: string, token: string): boolean {
  const secret = decrypt(encryptedSecret);
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1,
  });
}
