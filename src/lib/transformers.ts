/**
 * Transformer Functions: API Types -> UI Types
 *
 * Pure functions that convert raw ACETrakx API response shapes
 * into the UI types used by React components.
 *
 * Since the API now returns camelCase, many transformers are
 * simpler pass-throughs with only ID stringification and
 * field renaming where UI types differ.
 *
 * No React imports, no side effects, no async operations.
 */

import type {
  ApiAuthUser,
  ApiCertificate,
  ApiFormDefinition,
  ApiFormField,
  ApiModuleDetail,
  ApiModuleListItem,
  ApiPaginatedResponse,
  ApiQuizQuestion,
  ApiTeamRankingSummary,
  ApiUserProfile,
} from '@/types/api';

import type {
  Certificate,
  FormDefinition,
  FormField,
  FormFieldType,
  QuizQuestion,
  TrainingModule,
  UserProfile,
} from '@/types/training';

// ---------------------------------------------------------------------------
// Module Transformers
// ---------------------------------------------------------------------------

export function transformModuleListItem(item: ApiModuleListItem): TrainingModule {
  return {
    id: String(item.id),
    title: item.title,
    description: '',
    duration: '',
    status: item.status,
    progress: item.progress ?? 0,
    dueDate: item.dueDate ?? undefined,
    category: '',
    thumbnail: item.thumbnail ?? undefined,
    contentType: item.contentType,
  };
}

export function transformModuleDetail(detail: ApiModuleDetail): TrainingModule {
  return {
    id: String(detail.id),
    title: detail.title,
    description: detail.description ?? '',
    duration: '',
    status: detail.status,
    progress: detail.progress ?? 0,
    dueDate: detail.dueDate ?? undefined,
    category: '',
    thumbnail: detail.thumbnail ?? undefined,
    contentType: detail.contentType,
  };
}

// ---------------------------------------------------------------------------
// Quiz Transformers
// ---------------------------------------------------------------------------

export function transformQuizQuestion(q: ApiQuizQuestion): QuizQuestion {
  return {
    id: String(q.id),
    question: q.question,
    options: q.options,
  };
}

// ---------------------------------------------------------------------------
// Form Transformers
// ---------------------------------------------------------------------------

export function transformFormDefinition(fd: ApiFormDefinition): FormDefinition {
  return {
    formType: fd.form_type,
    formId: String(fd.id),
    formTitle: fd.title,
    schemaVersion: fd.schema_version,
    fields: fd.fields.map(transformFormField),
  };
}

export function transformFormField(f: ApiFormField): FormField {
  return {
    field_key: f.field_key,
    type: f.type as FormFieldType,
    label: f.label,
    required: f.required,
    options: f.options,
    placeholder: f.placeholder,
    description: f.description,
    position: f.position,
  };
}

// ---------------------------------------------------------------------------
// User Transformers
// ---------------------------------------------------------------------------

export function transformUserProfile(profile: ApiUserProfile): UserProfile {
  return {
    id: String(profile.id),
    name: profile.fullName,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    phone: profile.phone ?? undefined,
    company: profile.company ?? undefined,
    completedModules: profile.completedModules,
    totalModules: profile.totalModules,
    department: profile.department,
    employeeId: profile.employeeId,
  };
}

/**
 * Transform the user object returned by auth endpoints (OTP verify, refresh).
 * Auth endpoints return camelCase fields and a subset of the full user profile
 * (no company, department, etc.).
 */
export function transformAuthUser(user: ApiAuthUser): UserProfile {
  return {
    id: String(user.id),
    name: user.name ?? '',
    email: user.email,
    phone: user.phone ?? undefined,
    role: user.role,
    company: '',
    completedModules: user.completedModules ?? 0,
    totalModules: user.totalModules ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Certificate Transformers
// ---------------------------------------------------------------------------

export function transformCertificate(cert: ApiCertificate): Certificate {
  return {
    id: String(cert.id),
    moduleId: String(cert.assignmentId),
    moduleName: cert.moduleName,
    completedAt: cert.completedAt,
    expiresAt: cert.expiresAt ?? undefined,
  };
}

// ---------------------------------------------------------------------------
// Team Ranking Transformers
// ---------------------------------------------------------------------------

export function transformTeamRanking(ranking: ApiTeamRankingSummary) {
  return {
    position: ranking.position,
    totalTeamMembers: ranking.totalMembers,
    completedModules: ranking.completedModules,
  };
}

export type TeamRanking = ReturnType<typeof transformTeamRanking>;

// ---------------------------------------------------------------------------
// Paginated Response Transformers
// ---------------------------------------------------------------------------

export function transformPaginatedModules(
  response: ApiPaginatedResponse<ApiModuleListItem>
): { modules: TrainingModule[]; meta: ApiPaginatedResponse<unknown>['meta'] } {
  return {
    modules: response.data.map(transformModuleListItem),
    meta: response.meta,
  };
}
