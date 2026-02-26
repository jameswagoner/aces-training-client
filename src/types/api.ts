/**
 * API Response Types for ACETrakx Backend
 *
 * These types represent the raw shapes returned by the ACETrakx API.
 * All field names are camelCase (as returned by the Laravel API resources).
 *
 * Use transformer functions in @/lib/transformers.ts to convert
 * these to the UI types in @/types/training.ts.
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
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  employeeId: string | null;
  department: { id: number; name: string } | null;
  completedModules: number;
  totalModules: number;
  company: string | null;
}

// ---------------------------------------------------------------------------
// Training Modules
// ---------------------------------------------------------------------------

export type ApiContentType = 'video' | 'pdf' | 'form';
export type ApiAssignmentStatus = 'pending' | 'in_progress' | 'complete' | 'overdue';

export interface ApiModuleListItem {
  id: number;
  title: string;
  contentType: ApiContentType;
  status: ApiAssignmentStatus;
  progress: number;
  dueDate: string | null;
  isOverdue: boolean;
  assignedAt: string;
  thumbnail: string | null;
}

export interface ApiModuleStep {
  position: number;
  title: string;
  contentType: string;
  contentId: string;
  isCompleted: boolean;
  completedAt: string | null;
  lastPosition: unknown;
  progressPercentage: number | null;
}

export interface ApiModuleDetail extends ApiModuleListItem {
  steps: ApiModuleStep[];
  description: string | null;
  totalSteps: number;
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
  moduleName: string;
  completedAt: string;
  expiresAt: string | null;
  assignmentId: number;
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
  totalMembers: number;
  completedModules: number;
}

// ---------------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------------

export interface ApiSafetyReference {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  icon: string | null;
  content: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ApiSafetyDocument {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  description: string | null;
  fileName: string;
  fileSize: number;
  fileType: string;
  downloadUrl: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ApiEmergencyContact {
  id: number;
  label: string;
  phone: string;
  category: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
}

// ---------------------------------------------------------------------------
// Incident Reports
// ---------------------------------------------------------------------------

export type ApiIncidentType =
  | 'near_miss'
  | 'minor_injury'
  | 'major_injury'
  | 'property_damage'
  | 'environmental'
  | 'equipment_failure'
  | 'other';

/** POST /training/incidents request body. Photos are sent as multipart, not in this JSON body. */
export interface ApiIncidentReport {
  type: ApiIncidentType;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  occurred_at: string; // ISO 8601
  location: string | null;
  latitude: number | null;
  longitude: number | null;
}

// ---------------------------------------------------------------------------
// Signed URLs
// ---------------------------------------------------------------------------

export interface ApiSignedUrlResponse {
  url: string;
  expiresAt: string;
  ttlSeconds: number;
}
