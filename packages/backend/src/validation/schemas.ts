import { z } from 'zod';

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9]).{12,}$/;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const mfaVerifySchema = z.object({
  token: z.string().length(6),
});

export const clientCreateSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  dateOfBirth: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  guardianName: z.string().optional(),
  guardianPhone: z.string().optional(),
  serviceCoordinator: z.string().optional(),
  scPhone: z.string().optional(),
  scEmail: z.string().email().optional().or(z.literal('')),
  notes: z.string().optional(),
  smsOptOut: z.boolean().optional(),
  inactivityThreshold: z.number().int().positive().optional(),
});

export const clientUpdateSchema = clientCreateSchema.partial();

export const checkInCreateSchema = z.object({
  clientId: z.string().uuid(),
  type: z.enum(['DAILY', 'EVENT', 'APPOINTMENT']).optional(),
  notes: z.string().optional(),
});

export const checkInCheckoutSchema = z.object({
  notes: z.string().optional(),
});

export const noteCreateSchema = z.object({
  clientId: z.string().uuid(),
  content: z.string().min(1),
  isConfidential: z.boolean().optional(),
});

export const noteUpdateSchema = z.object({
  content: z.string().min(1),
});

export const userCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(12).regex(passwordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.enum(['ADMIN', 'STAFF']),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12).regex(passwordRegex, 'Password must contain uppercase, lowercase, number, and special character'),
});

export const settingUpdateSchema = z.object({
  value: z.string(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
  search: z.string().optional(),
});

export const auditFilterSchema = paginationSchema.extend({
  action: z.string().optional(),
  userId: z.string().uuid().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});
