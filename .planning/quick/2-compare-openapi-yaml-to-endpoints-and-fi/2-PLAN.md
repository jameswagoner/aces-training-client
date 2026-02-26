---
task: "Compare OpenAPI spec to application endpoints and fix all mismatches"
mode: quick-full
must_haves:
  truths:
    - All API paths use /training/ prefix for modules, certificates, safety, incidents
    - All API type definitions match OpenAPI spec camelCase field names
    - Auth refresh sends token as Bearer header, not request body
    - Signed URLs use separate /video-url and /pdf-url endpoints
    - Progress report sends { step, percentage, lastPosition }
    - Module detail response unwraps { data } envelope
    - Team ranking response unwraps { data } envelope
    - Signed URL response unwraps { data } envelope
    - Incident report includes required type field
    - Logout calls POST /auth/logout before clearing tokens
  artifacts:
    - src/types/api.ts (updated type definitions)
    - src/lib/transformers.ts (updated transformers)
    - src/lib/auth.ts (fixed refresh mechanism)
    - src/hooks/*.ts (all hooks with corrected paths and shapes)
    - src/contexts/AuthContext.tsx (logout API call)
  key_links:
    - src/types/api.ts
    - src/lib/auth.ts
    - src/lib/transformers.ts
    - src/hooks/use-modules.ts
    - src/hooks/use-module-detail.ts
    - src/hooks/use-module-mutations.ts
    - src/hooks/use-safety.ts
    - src/hooks/use-signed-url.ts
    - src/hooks/use-submit-form.ts
    - src/hooks/use-submit-incident.ts
    - src/hooks/use-certificates.ts
    - src/hooks/use-team-ranking.ts
    - src/hooks/use-profile.ts
    - src/contexts/AuthContext.tsx
---

# Quick Task 2: Fix API Endpoint Mismatches with OpenAPI Spec

## Task 1: Update API types and transformers to match OpenAPI spec

**files:** `src/types/api.ts`, `src/lib/transformers.ts`, `src/types/training.ts`

**action:**
Update all API type definitions in `src/types/api.ts` to match the OpenAPI spec's camelCase schemas:

1. **ApiModuleListItem** — change to camelCase fields matching spec:
   - `contentType` (was `content_type`)
   - `status` (was `assignment_status`)
   - `progress` (was `completion_percentage`)
   - `dueDate` (was `due_date`)
   - `isOverdue` (new boolean)
   - `assignedAt` (new)
   - `thumbnail` (was `thumbnail_url`)
   - Remove: `description`, `estimated_duration`, `category_name`, `quiz_questions_count` (not in spec list endpoint)

2. **ApiModuleStep** — change to camelCase matching spec:
   - `position`, `title`, `contentType`, `contentId`, `isCompleted`, `completedAt`, `lastPosition`, `progressPercentage`
   - Remove: `id`, `type`, `content_url`, `form_definition`, `quiz_questions` (not embedded in steps)

3. **ApiModuleDetail** — extends ApiModuleListItem, add:
   - `steps: ApiModuleStep[]`
   - `description: string | null`
   - `totalSteps: number`

4. **ApiUserProfile** — change to match UserProfileResource:
   - `id` (string, not number!), `firstName`, `lastName`, `fullName`, `email`, `phone`, `employeeId`, `department: { id: number; name: string } | null`, `completedModules`, `totalModules`, `company: string | null`

5. **ApiTeamRankingSummary** — fix field names:
   - `position`, `totalMembers` (was `total_team_members`), `completedModules` (was `videos_watched`)

6. **ApiCertificate** — change to camelCase:
   - `id`, `moduleName` (was `module_name`), `completedAt` (was `completed_at`), `expiresAt` (was `expires_at`), `assignmentId` (was `module_id`)

7. **ApiSafetyReference** — change to match spec:
   - `id`, `title`, `category`, `categoryLabel`, `icon: string | null`, `content`, `sortOrder`, `isActive`
   - Remove `description` (spec uses `content`)

8. **ApiSafetyDocument** — change to match spec:
   - `id`, `title`, `category`, `categoryLabel`, `description: string | null`, `fileName`, `fileSize`, `fileType`, `downloadUrl`, `sortOrder`, `isActive`

9. **ApiEmergencyContact** — change to match spec:
   - `id`, `label` (was `name`), `phone`, `category` (was `role`), `description: string | null`, `sortOrder`, `isActive`
   - Remove `email`

10. **ApiSignedUrlResponse** — add `ttlSeconds`:
    - `url`, `expiresAt` (was `expires_at`), `ttlSeconds: number`

11. **ApiIncidentReport** (request body) — add required `type` field:
    - `type: 'near_miss' | 'minor_injury' | 'major_injury' | 'property_damage' | 'environmental' | 'equipment_failure' | 'other'`
    - Keep: `severity`, `title`, `description`, `occurred_at`, `latitude`, `longitude`
    - Add optional: `location: string | null`

Then update `src/lib/transformers.ts` to match the new camelCase field names (most transformers become simpler since API now returns camelCase matching UI types).

Update `src/types/training.ts` as needed (UserProfile needs `firstName`/`lastName`/`fullName` support).

**verify:** `npm run build` compiles without type errors
**done:** All API types match OpenAPI spec schemas, transformers updated

## Task 2: Fix all API paths, envelopes, and request shapes in hooks

**files:** `src/hooks/use-modules.ts`, `src/hooks/use-module-detail.ts`, `src/hooks/use-module-mutations.ts`, `src/hooks/use-safety.ts`, `src/hooks/use-signed-url.ts`, `src/hooks/use-submit-form.ts`, `src/hooks/use-submit-incident.ts`, `src/hooks/use-certificates.ts`, `src/hooks/use-team-ranking.ts`, `src/hooks/use-profile.ts`

**action:**
Fix all API endpoint paths by adding `/training/` prefix:

1. **use-modules.ts**: `/modules` → `/training/modules`
2. **use-module-detail.ts**: `/modules/${id}` → `/training/modules/${id}`, unwrap `{ data }` envelope
3. **use-module-mutations.ts**:
   - `/modules/${id}/start` → `/training/modules/${id}/start`
   - `/modules/${id}/progress` → `/training/modules/${id}/progress`, change body from `{ progress }` to `{ step, percentage, lastPosition }`
   - `/modules/${id}/quiz-submit` → `/training/modules/${id}/quiz-submit`
   - `/modules/${id}/complete` → `/training/modules/${id}/complete`
4. **use-safety.ts**:
   - `/safety/references` → `/training/safety/references`
   - `/safety/documents` → `/training/safety/documents`
   - `/safety/emergency-contacts` → `/training/safety/emergency-contacts`
5. **use-signed-url.ts**: Split into two separate endpoint calls:
   - Video: `GET /training/modules/${id}/video-url`
   - PDF: `GET /training/modules/${id}/pdf-url`
   - Unwrap `{ data }` envelope from response
6. **use-submit-form.ts**: `/modules/${id}/form-submit` → `/training/modules/${id}/form-submit`
7. **use-submit-incident.ts**: `/safety/incidents` → `/training/incidents`, add `type` field to FormData
8. **use-certificates.ts**: `/certificates` → `/training/certificates`
9. **use-team-ranking.ts**: Unwrap `{ data }` envelope from response
10. **use-profile.ts**: Already correct path `/users/me` with `{ data }` unwrap — no change needed

**verify:** `npm run build` compiles without errors
**done:** All hooks use correct API paths, envelopes, and request shapes

## Task 3: Fix auth refresh mechanism and add logout API call

**files:** `src/lib/auth.ts`, `src/contexts/AuthContext.tsx`

**action:**

1. **Fix refreshAccessToken in auth.ts:**
   - Current: sends `{ refresh_token: refreshToken }` in POST body
   - Spec: "Send the refresh token as Bearer token in the Authorization header"
   - Change to: `axios.post(url, {}, { headers: { Authorization: \`Bearer ${refreshToken}\` } })`
   - Response shape stays the same (flat `{ accessToken, refreshToken, expiresIn }`)

2. **Add logout API call in auth.ts:**
   - Export new `logoutFromServer()` function that calls `POST /auth/logout` with current access token
   - Fire-and-forget (don't block on response)

3. **Update AuthContext.tsx logout:**
   - Call `logoutFromServer()` before clearing tokens
   - Keep existing clearTokens/queryClient.clear/setUser(null) flow

**verify:** `npm run build` compiles without errors
**done:** Auth refresh uses Bearer header, logout calls API
