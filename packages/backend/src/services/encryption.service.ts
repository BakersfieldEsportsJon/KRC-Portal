import crypto from 'node:crypto';
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { config } from '../config/index.js';

function deriveKey(password: string, salt: Buffer): Buffer {
  return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha512');
}

export function encrypt(text: string): string {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(config.encryptionKey, salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(text, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  const combined = Buffer.concat([salt, iv, authTag, encrypted]);
  return combined.toString('base64');
}

export function decrypt(encryptedText: string): string {
  const combined = Buffer.from(encryptedText, 'base64');

  const salt = combined.subarray(0, 16);
  const iv = combined.subarray(16, 28);
  const authTag = combined.subarray(28, 44);
  const encrypted = combined.subarray(44);

  const key = deriveKey(config.encryptionKey, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export async function encryptFile(inputPath: string, outputPath: string): Promise<void> {
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = deriveKey(config.encryptionKey, salt);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const output = fs.createWriteStream(outputPath);
  // Write salt and IV as header
  output.write(salt);
  output.write(iv);

  const input = fs.createReadStream(inputPath);
  await pipeline(input, cipher, output);

  // Append auth tag at the end
  const authTag = cipher.getAuthTag();
  fs.appendFileSync(outputPath, authTag);
}

export async function decryptFile(inputPath: string, outputPath: string): Promise<void> {
  const fileData = fs.readFileSync(inputPath);

  const salt = fileData.subarray(0, 16);
  const iv = fileData.subarray(16, 28);
  // Auth tag is last 16 bytes
  const authTag = fileData.subarray(fileData.length - 16);
  const encrypted = fileData.subarray(28, fileData.length - 16);

  const key = deriveKey(config.encryptionKey, salt);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  fs.writeFileSync(outputPath, decrypted);
}
