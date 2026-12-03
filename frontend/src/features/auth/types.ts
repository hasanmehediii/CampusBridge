export type Role = 'STUDENT' | 'RECRUITER' | 'ADMIN';
export type OrganizationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface Membership {
  organizationId: string;
  name: string;
  status: OrganizationStatus;
  memberRole: 'OWNER' | 'MEMBER';
}

/** `GET /api/v1/auth/me`. */
export interface Me {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  organizations: Membership[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface StudentRegistration {
  email: string;
  password: string;
  fullName: string;
}

export interface RecruiterRegistration extends StudentRegistration {
  organizationName: string;
  organizationWebsite: string | null;
  organizationDescription: string | null;
}

/** Where each role lands after signing in. */
export function homeFor(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/organizations';
    case 'RECRUITER':
      return '/recruiter';
    case 'STUDENT':
      return '/profile';
  }
}
