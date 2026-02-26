/**
 * API Response Types for ACETrakx Backend
 *
 * These types represent the raw shapes returned by the ACETrakx API.
 * All IDs are integers, all field names are snake_case, and list
 * endpoints return Laravel-style paginated envelopes.
 *
 * Use transformer functions in @/lib/transformers.ts to convert
 * these to the camelCase UI types in @/types/training.ts.
 */

// ---------------------------------------------------------------------------
// Pagination Envelope
// ---------------------------------------------------------------------------

export interface ApiPaginatedResponse<T> {
  data: T[];
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number | null;
    last_page: number;
    per_page: number;
    to: number | null;
    total: number;
  };
}

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

/**
 * User profile as returned by auth endpoints (OTP verify, refresh).
 * This is a subset of the full ApiUserProfile and uses camelCase field names
 * as returned by the Laravel auth controller (not the API resource transformer).
 */
export interface ApiAuthUser {
  id: number;
  name: string | null;
  email: string;
  phone: string | null;
  role: string;
  completedModules: number | null;
  totalModules: number | null;
}

/**
 * Response from POST /auth/otp/verify and POST /auth/refresh.
 * Flat (no { data } envelope), camelCase field names.
 */
export interface ApiAuthResponse {
  message: string;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: ApiAuthUser;
}

// ---------------------------------------------------------------------------
// User
// ---------------------------------------------------------------------------

export interface ApiUserProfile {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  company: string;
  avatar_url: string | null;
  completed_modules: number;
  total_modules: number;
}

// ---------------------------------------------------------------------------
// Training Modules
// ---------------------------------------------------------------------------

export interface ApiModuleListItem {
  id: number;
  title: string;
  description: string | null;
  estimated_duration: string | null;
  assignment_status: 'pending' | 'in_progress' | 'complete' | 'overdue';
  completion_percentage: number;
  due_date: string | null;
  category_name: string | null;
  thumbnail_url: string | null;
  content_type: 'video' | 'pdf' | 'form';
  quiz_questions_count: number | null;
}

export interface ApiModuleStep {
  id: number;
  type: 'video' | 'pdf' | 'form' | 'quiz';
  title: string;
  position: number;
  content_url: string | null;
  form_definition: ApiFormDefinition | null;
  quiz_questions: ApiQuizQuestion[] | null;
}

export interface ApiModuleDetail {
  id: number;
  title: string;
  description: string | null;
  estimated_duration: string | null;
  assignment_status: 'pending' | 'in_progress' | 'complete' | 'overdue';
  completion_percentage: number;
  due_date: string | null;
  category_name: string | null;
  thumbnail_url: string | null;
  content_type: 'video' | 'pdf' | 'form';
  steps: ApiModuleStep[];
}

// ---------------------------------------------------------------------------
// Quiz
// ---------------------------------------------------------------------------

/** Quiz question within a module step. correctAnswer is NOT included -- server grades answers. */
export interface ApiQuizQuestion {
  id: number;
  question: string;
  options: string[];
  position: number;
}

export interface ApiQuizSubmissionResponse {
  passed: boolean;
  score: number;
  total_questions: number;
  correct_answers: number;
}

// ---------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------

export interface ApiFormDefinition {
  id: number;
  form_type: string;
  title: string;
  schema_version: string;
  fields: ApiFormField[];
}

export interface ApiFormField {
  field_key: string;
  type: string;
  label: string;
  required: boolean;
  options: string[] | null;
  placeholder: string | null;
  description: string | null;
  position: number;
}

// ---------------------------------------------------------------------------
// Certificates
// ---------------------------------------------------------------------------

export interface ApiCertificate {
  id: number;
  module_id: number;
  module_name: string;
  completed_at: string;
  expires_at: string | null;
}

// ---------------------------------------------------------------------------
// Team Rankings
// ---------------------------------------------------------------------------

export interface ApiTeamRanking {
  id: number;
  name: string;
  avatar_url: string | null;
  completed_modules: number;
  rank: number;
}

/** GET /user/team-ranking response -- current user's ranking summary for the dashboard. */
export interface ApiTeamRankingSummary {
  position: number;
  total_team_members: number;
  videos_watched: number;
}

// ---------------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------------

export interface ApiSafetyReference {
  id: number;
  title: string;
  description: string | null;
  category: string;
}

export interface ApiSafetyDocument {
  id: number;
  title: string;
  file_url: string;
  file_type: string;
  file_size: number | null;
}

export interface ApiEmergencyContact {
  id: number;
  name: string;
  role: string;
  phone: string;
  email: string | null;
}

// ---------------------------------------------------------------------------
// Incident Reports
// ---------------------------------------------------------------------------

/** POST /safety/incidents request body. Photos are sent as multipart, not in this JSON body. */
export interface ApiIncidentReport {
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  occurred_at: string; // ISO 8601
  latitude: number | null;
  longitude: number | null;
}

// ---------------------------------------------------------------------------
// Signed URLs
// ---------------------------------------------------------------------------

export interface ApiSignedUrlResponse {
  url: string;
  expires_at: string;
}
