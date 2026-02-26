/**
 * Transformer Functions: API Types -> UI Types
 *
 * Pure functions that convert raw ACETrakx API response shapes
 * (integer IDs, snake_case fields, paginated envelopes) into
 * the camelCase UI types used by React components.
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
    description: item.description ?? '',
    duration: item.estimated_duration ?? '',
    status: item.assignment_status,
    progress: item.completion_percentage ?? 0,
    dueDate: item.due_date ?? undefined,
    category: item.category_name ?? '',
    thumbnail: item.thumbnail_url ?? undefined,
    contentType: item.content_type,
    questionsCount: item.quiz_questions_count ?? 0,
  };
}

export function transformModuleDetail(detail: ApiModuleDetail): TrainingModule {
  const formStep = detail.steps?.find((s) => s.type === 'form');

  return {
    id: String(detail.id),
    title: detail.title,
    description: detail.description ?? '',
    duration: detail.estimated_duration ?? '',
    status: detail.assignment_status,
    progress: detail.completion_percentage ?? 0,
    dueDate: detail.due_date ?? undefined,
    category: detail.category_name ?? '',
    thumbnail: detail.thumbnail_url ?? undefined,
    contentType: detail.content_type,
    questions:
      detail.steps
        ?.filter((s) => s.type === 'quiz')
        .flatMap((s) => s.quiz_questions?.map(transformQuizQuestion) ?? []) ?? [],
    formDefinition:
      formStep?.form_definition
        ? transformFormDefinition(formStep.form_definition)
        : undefined,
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
    name: profile.name,
    email: profile.email,
    phone: profile.phone ?? undefined,
    role: profile.role,
    company: profile.company,
    avatar: profile.avatar_url ?? undefined,
    completedModules: profile.completed_modules,
    totalModules: profile.total_modules,
  };
}

/**
 * Transform the user object returned by auth endpoints (OTP verify, refresh).
 * Auth endpoints return camelCase fields and a subset of the full user profile
 * (no company, avatar_url, etc.).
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
    moduleId: String(cert.module_id),
    moduleName: cert.module_name,
    completedAt: cert.completed_at,
    expiresAt: cert.expires_at ?? undefined,
  };
}

// ---------------------------------------------------------------------------
// Team Ranking Transformers
// ---------------------------------------------------------------------------

export function transformTeamRanking(ranking: ApiTeamRankingSummary) {
  return {
    position: ranking.position,
    totalTeamMembers: ranking.total_team_members,
    videosWatched: ranking.videos_watched,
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
