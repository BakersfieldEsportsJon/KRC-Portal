export type Role = 'ADMIN' | 'STAFF';
export type CheckInType = 'DAILY' | 'EVENT' | 'APPOINTMENT';
export type CheckInStatus = 'CHECKED_IN' | 'CHECKED_OUT' | 'NO_SHOW';
export type AuditAction =
  | 'LOGIN'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'MFA_SETUP'
  | 'MFA_VERIFY'
  | 'PASSWORD_CHANGE'
  | 'USER_CREATE'
  | 'USER_UPDATE'
  | 'USER_DEACTIVATE'
  | 'USER_MFA_RESET'
  | 'CLIENT_VIEW'
  | 'CLIENT_CREATE'
  | 'CLIENT_UPDATE'
  | 'CLIENT_DELETE'
  | 'CHECKIN_CREATE'
  | 'CHECKIN_CHECKOUT'
  | 'NOTE_CREATE'
  | 'NOTE_UPDATE'
  | 'NOTE_DELETE'
  | 'FACESHEET_UPLOAD'
  | 'FACESHEET_VIEW'
  | 'FACESHEET_DOWNLOAD'
  | 'FACESHEET_DELETE'
  | 'SETTINGS_UPDATE'
  | 'SMS_SENT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  mfaEnabled: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  phone?: string;
  email?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  guardianName?: string;
  guardianPhone?: string;
  serviceCoordinator?: string;
  scPhone?: string;
  scEmail?: string;
  notes?: string;
  smsOptOut: boolean;
  isActive: boolean;
  inactivityThreshold?: number;
  lastCheckIn?: string;
  createdAt: string;
}

export interface CheckIn {
  id: string;
  clientId: string;
  userId: string;
  type: CheckInType;
  status: CheckInStatus;
  checkInTime: string;
  checkOutTime?: string;
  notes?: string;
  client?: Client;
  user?: User;
}

export interface ClientNote {
  id: string;
  clientId: string;
  userId: string;
  content: string;
  isConfidential: boolean;
  createdAt: string;
  user?: User;
}

export interface FaceSheet {
  id: string;
  clientId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedById: string;
  createdAt: string;
  uploadedBy?: User;
}

export interface AuditLogEntry {
  id: string;
  userId?: string;
  action: AuditAction;
  resource?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
  user?: User;
}

export interface SystemSetting {
  key: string;
  value: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  todayCheckIns: number;
  activeClients: number;
  currentlyHere: number;
  recentCheckIns: CheckIn[];
  inactivityAlerts: Client[];
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface MfaVerifyPayload {
  token: string;
}
