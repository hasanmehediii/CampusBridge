import type { ApplicationStatus } from '../jobs/types';

export type { ApplicationStatus };

export interface ApplicationEvent {
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  /** Who made the change. Recruiter identities are not shown to students. */
  actor: 'APPLICANT' | 'ORGANIZATION';
  createdAt: string;
}

/** `StudentApplicationResponse`. Title and organization come from the snapshot taken on applying. */
export interface StudentApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  organizationId: string;
  organizationName: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  cvId: string;
  withdrawable: boolean;
  events: ApplicationEvent[];
}
