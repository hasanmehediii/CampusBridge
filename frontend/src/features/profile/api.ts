import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDelete, apiGet, apiPatch, apiPut, apiUpload } from '../../api/client';
import { shouldRetry } from '../../api/errors';
import { authKeys } from '../auth/api';

/** `StudentProfileResponse`. CGPA is private to the student and never used in matching. */
export interface StudentProfile {
  userId: string;
  email: string;
  fullName: string;
  university: string | null;
  degree: string | null;
  department: string | null;
  semester: number | null;
  graduationYear: number | null;
  cgpa: number | null;
  githubUrl: string | null;
  portfolioUrl: string | null;
  bio: string | null;
  updatedAt: string;
}

export type StudentProfileUpdate = Omit<StudentProfile, 'userId' | 'email' | 'updatedAt'>;

export interface CvFile {
  id: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
  uploadedAt: string;
}

export interface StudentSkill {
  skillId: string;
  slug: string;
  name: string;
  category: string;
  declaredLevel: number;
  verifiedLevel: number;
  evidenceAt: string | null;
}

export const MAX_CV_BYTES = 5 * 1024 * 1024;

export const profileKeys = {
  profile: ['profile', 'me'] as const,
  cvs: ['profile', 'cvs'] as const,
  skills: ['profile', 'skills'] as const,
  catalog: ['skills', 'catalog'] as const,
};

/** `GET /skills`: one entry of the shared skill catalog. */
export interface CatalogSkill {
  id: string;
  slug: string;
  name: string;
  category: string;
}

/** Self-declared level per skill id; 0 means not declared. Levels 1–3 match the server's `@Min(1) @Max(3)`. */
export type DeclaredLevels = Record<string, number>;

export const MAX_DECLARED_SKILLS = 50;

export function declaredLevelsOf(skills: StudentSkill[]): DeclaredLevels {
  const levels: DeclaredLevels = {};
  for (const skill of skills) {
    if (skill.declaredLevel > 0) levels[skill.skillId] = skill.declaredLevel;
  }
  return levels;
}

/** Body for `PUT /students/me/skills`, which replaces the whole declared set. Verified levels are never sent. */
export function declaredSkillsBody(levels: DeclaredLevels): { skills: { skillId: string; level: number }[] } {
  return {
    skills: Object.entries(levels)
      .filter(([, level]) => level >= 1 && level <= 3)
      .map(([skillId, level]) => ({ skillId, level })),
  };
}

export function cvDownloadUrl(id: string): string {
  return `/api/v1/cvs/${encodeURIComponent(id)}`;
}

export function useProfile() {
  return useQuery({
    queryKey: profileKeys.profile,
    queryFn: ({ signal }) => apiGet<StudentProfile>('/students/me', signal),
    retry: shouldRetry,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StudentProfileUpdate) => apiPatch<StudentProfile>('/students/me', body),
    onSuccess: (saved) => {
      queryClient.setQueryData(profileKeys.profile, saved);
      void queryClient.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}

export function useCvs() {
  return useQuery({
    queryKey: profileKeys.cvs,
    queryFn: ({ signal }) => apiGet<CvFile[]>('/students/me/cvs', signal),
    retry: shouldRetry,
  });
}

export function useUploadCv() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => apiUpload<CvFile>('/students/me/cvs', file),
    onSettled: () => queryClient.invalidateQueries({ queryKey: profileKeys.cvs }),
  });
}

export function useDeleteCv() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete(`/students/me/cvs/${encodeURIComponent(id)}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: profileKeys.cvs }),
  });
}

export function useSkills() {
  return useQuery({
    queryKey: profileKeys.skills,
    queryFn: ({ signal }) => apiGet<StudentSkill[]>('/students/me/skills', signal),
    retry: shouldRetry,
  });
}

export function useSkillCatalog() {
  return useQuery({
    queryKey: profileKeys.catalog,
    queryFn: ({ signal }) => apiGet<CatalogSkill[]>('/skills', signal),
    retry: shouldRetry,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateDeclaredSkills() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (levels: DeclaredLevels) => apiPut<StudentSkill[]>('/students/me/skills', declaredSkillsBody(levels)),
    onSuccess: (saved) => queryClient.setQueryData(profileKeys.skills, saved),
  });
}

/** Client-side pre-check only; the server checks the PDF signature and size again. */
export function checkCvFile(file: File): string | null {
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
    return 'Choose a PDF file.';
  }
  if (file.size === 0) {
    return 'The file is empty.';
  }
  if (file.size > MAX_CV_BYTES) {
    return 'The CV must be 5 MB or smaller.';
  }
  return null;
}
