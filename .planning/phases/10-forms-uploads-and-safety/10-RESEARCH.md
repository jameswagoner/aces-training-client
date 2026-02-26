# Phase 10: Forms, Uploads, and Safety - Research

**Researched:** 2026-02-25
**Domain:** Multipart form/incident submission, safety resource fetching, loading skeletons, error/validation states
**Confidence:** HIGH

## Summary

Phase 10 covers three distinct functional areas that share a common theme: connecting remaining pages to the API and polishing the user experience with proper loading and error states.

**Area 1: Form and Incident Submissions with Photo Upload.** The existing `ModuleForm` and `IncidentReportForm` components both store photos as base64 data URLs (`FileReader.readAsDataURL`). The requirements mandate switching to File objects with `createObjectURL` preview (FORM-05) and submitting via multipart/form-data (FORM-01, FORM-03). The `apiClient` Axios instance already sets `Content-Type: application/json` as a default header -- multipart requests must override this by passing a `FormData` object, which Axios auto-detects and sets `Content-Type: multipart/form-data` with the correct boundary. The incident report API contract requires `title`, `occurred_at` (ISO 8601 datetime), `latitude`/`longitude`, `severity` enum, and `description` (FORM-04) -- this is structurally different from the current form which uses separate date/time fields and a location text input.

**Area 2: Safety Page and Profile Page API Integration.** The safety page currently imports `safetyReferences` from mock data and hard-codes emergency contacts and documents. It needs three new query hooks (references, documents, emergency contacts) and the incident form needs a mutation hook. The profile page currently imports `mockUser` and `mockCertificates` -- it already has `useProfile` and `useCertificates` hooks available from Phase 9, but they are not wired in. The certificates need paginated display (SAFE-05).

**Area 3: Loading and Error States.** Currently, pages use a simple `Loader2` spinner during initial load and minimal error handling. The requirements demand skeleton loaders (UX-01), user-friendly error messages with retry buttons (UX-02), and per-field validation error display from 422 API responses (UX-03). The `Skeleton` component from shadcn/ui already exists at `src/components/ui/skeleton.tsx`. Error states need a reusable `ErrorState` component. For 422 validation errors, the Axios error response body from Laravel follows the `{ message, errors: { field: string[] } }` pattern, and per-field errors must be surfaced in both `ModuleForm` and `IncidentReportForm`.

**Primary recommendation:** Split this phase into two plans: (1) form/incident submission with multipart upload and safety page hooks, (2) loading skeletons, error states, and 422 validation across all pages. This separation ensures the mutation logic and new hooks are testable before the UI polish layer is added.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FORM-01 | Form images uploaded via multipart endpoint before form submission | Use FormData with apiClient.post(). Axios auto-detects FormData and sets multipart/form-data Content-Type. Upload images as part of form submission or as a pre-upload step depending on API contract. The API_REQUIREMENTS.md mentions `POST /modules/:id/form-submit` with formData containing image fields. The PROJECT.md says "image upload via separate endpoint" -- the `responses` key sends text data, `photos[]` sends File objects in the same multipart request. |
| FORM-02 | Form submission sends responses to API with uploaded image paths | Build FormData with `responses` JSON and `photos[]` File array. The mutation hook wraps `apiClient.post(/modules/${id}/form-submit, formData)`. On success, call `completeModule.mutateAsync()` to trigger module completion. |
| FORM-03 | Incident report submitted via multipart with photo attachments | New `useSubmitIncident` mutation hook. Builds FormData with title, description, severity, occurred_at, latitude, longitude, and photos[] File objects. Posts to `POST /safety/incidents`. |
| FORM-04 | Incident form fields match API contract (title, occurred_at ISO datetime, lat/lng, severity enum) | Refactor IncidentReportForm: add `title` field, combine date+time into `occurred_at` ISO string, replace location text with optional lat/lng (can be null), update severity to include 'critical' option per ApiIncidentReport type. |
| FORM-05 | Photo state uses File objects with createObjectURL preview (not base64) | Replace `FileReader.readAsDataURL` pattern in both ModuleForm and IncidentReportForm. Store `File[]` in state, create previews with `URL.createObjectURL(file)`, revoke URLs on cleanup with `URL.revokeObjectURL`. |
| SAFE-01 | Safety page displays references from API | New `useSafetyReferences` query hook hitting `GET /safety/references`. Transform `ApiSafetyReference[]` to UI shape. Replace `safetyReferences` import from mockData. |
| SAFE-02 | Safety page displays documents with signed download URLs | New `useSafetyDocuments` query hook hitting `GET /safety/documents`. Each document has `file_url` which is a signed URL for download. Render download links using `<a href={doc.file_url} download>`. |
| SAFE-03 | Safety page displays emergency contacts from API | New `useEmergencyContacts` query hook hitting `GET /safety/emergency-contacts`. Replace hard-coded `emergencyContacts` array. Transform `ApiEmergencyContact` to display format. |
| SAFE-04 | Profile page displays user data from API | Wire existing `useProfile()` hook into ProfilePage. Replace `mockUser` imports. Fall back to `useAuth().user` during initial load (same pattern as DashboardPage). |
| SAFE-05 | Certificate list on profile page comes from paginated API | Refactor `useCertificates` to support pagination parameter, or create `usePaginatedCertificates` with `useInfiniteQuery`. Wire into ProfilePage with "Load More" button. Replace `mockCertificates` import. |
| UX-01 | All data-fetching pages show loading skeletons during initial load | Create page-specific skeleton components using existing `Skeleton` from `@/components/ui/skeleton`. Pages: DashboardPage, TrainingPage, ModuleDetailPage, SafetyPage, ProfilePage. Replace the current `Loader2` spinners. |
| UX-02 | API errors display user-friendly error messages with retry option | Create a reusable `ErrorState` component with message text and retry button. Wire into all pages using React Query's `isError` + `error` + `refetch()` pattern. |
| UX-03 | Form validation errors from API (422) display per-field error messages | Parse Laravel 422 response `{ message, errors: { field_key: string[] } }`. Display first error message under the corresponding form field. Apply to ModuleForm and IncidentReportForm. |
</phase_requirements>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| axios | 1.13.5 (existing) | HTTP client for multipart form submissions | Axios auto-detects `FormData` instances and sets `Content-Type: multipart/form-data` with correct boundary. No manual header configuration needed. Already configured as `apiClient` with JWT interceptors. |
| @tanstack/react-query | 5.83.0 (existing) | Server state for safety queries and form mutations | Already used for all data fetching. New query hooks follow the same pattern as existing hooks (use-profile, use-certificates, etc.). |
| zod | 3.25.76 (existing) | Form validation schemas | Already installed. Can define validation schemas for incident report form fields. |
| react-hook-form | 7.61.1 (existing) | Form state management | Already installed. The IncidentReportForm should use react-hook-form for structured form state instead of uncontrolled inputs. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None required | -- | File upload | Browser native `FormData` API + `URL.createObjectURL` for previews. No upload library needed. |
| None required | -- | Loading skeletons | Existing `Skeleton` component from shadcn/ui at `src/components/ui/skeleton.tsx`. |
| None required | -- | Error boundaries | Manual error state components using React Query's `isError` / `error` / `refetch`. No error boundary library needed for this scope. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| FormData manual build | react-hook-form FormData mode | react-hook-form can produce FormData via `formData` mode, but the mixed JSON+files structure requires manual FormData construction anyway |
| Per-page skeleton components | react-loading-skeleton library | Library adds dependency for something the existing Skeleton component handles. Per-page skeletons match exact layout better than generic shapes. |
| URL.createObjectURL | FileReader.readAsDataURL (current) | base64 is 33% larger in memory, blocks main thread during encoding, creates long data URL strings. createObjectURL is synchronous, creates a lightweight blob reference, and is the standard approach (FORM-05 requirement). |

**Installation:**
```bash
# No new packages needed -- all libraries are already installed
```

## Architecture Patterns

### Recommended Project Structure

New/modified files for this phase:
```
src/
├── hooks/
│   ├── use-safety.ts            # NEW: useSafetyReferences, useSafetyDocuments, useEmergencyContacts
│   ├── use-submit-form.ts       # NEW: useSubmitForm mutation hook (multipart)
│   ├── use-submit-incident.ts   # NEW: useSubmitIncident mutation hook (multipart)
│   └── use-certificates.ts      # MODIFY: add pagination support
├── components/
│   ├── ErrorState.tsx           # NEW: reusable error + retry component
│   ├── skeletons/               # NEW: page-specific skeleton components
│   │   ├── DashboardSkeleton.tsx
│   │   ├── TrainingSkeleton.tsx
│   │   ├── ModuleDetailSkeleton.tsx
│   │   ├── SafetySkeleton.tsx
│   │   └── ProfileSkeleton.tsx
│   ├── ModuleForm.tsx           # MODIFY: File objects, multipart submit, 422 errors
│   └── IncidentReportForm.tsx   # MODIFY: API fields, File objects, multipart, 422 errors
├── pages/
│   ├── SafetyPage.tsx           # MODIFY: API hooks, remove mock import
│   ├── ProfilePage.tsx          # MODIFY: API hooks, remove mock imports, paginated certs
│   ├── DashboardPage.tsx        # MODIFY: skeleton loading, error states
│   ├── TrainingPage.tsx         # MODIFY: skeleton loading, error states
│   └── ModuleDetailPage.tsx     # MODIFY: skeleton loading, error states
└── lib/
    └── transformers.ts          # MODIFY: add safety transformers
```

### Pattern 1: Multipart Form Submission with Axios

**What:** Send mixed JSON + file data as multipart/form-data via the existing apiClient.
**When to use:** Form submissions with image attachments (FORM-01, FORM-02, FORM-03).
**Confidence:** HIGH -- verified against Axios documentation and existing apiClient configuration.

```typescript
// Axios auto-detects FormData and sets Content-Type: multipart/form-data
const formData = new FormData();

// Append JSON-serializable data as a single field
formData.append('responses', JSON.stringify({
  inspector_name: 'Maria Rodriguez',
  job_site: 'Site Alpha',
  ppe_worn: true,
}));

// Append each file individually with array-style key
files.forEach((file) => {
  formData.append('photos[]', file);
});

// apiClient will NOT set Content-Type: application/json because it detects FormData
await apiClient.post(`/modules/${moduleId}/form-submit`, formData);
```

**Critical detail:** The existing `apiClient` has a default header `'Content-Type': 'application/json'`. When the request body is a `FormData` instance, Axios overrides this and sets the correct `multipart/form-data` with boundary automatically. This is built-in Axios behavior -- no manual header deletion required.

### Pattern 2: File Object State with createObjectURL Preview

**What:** Store native `File` objects in component state and use `URL.createObjectURL` for image previews.
**When to use:** Photo upload in forms and incident reports (FORM-05).
**Confidence:** HIGH -- standard browser API pattern.

```typescript
// State holds File objects (not base64 strings)
const [photos, setPhotos] = useState<File[]>([]);

const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const files = e.target.files;
  if (!files) return;
  const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
  setPhotos(prev => [...prev, ...imageFiles]);
};

const removePhoto = (index: number) => {
  setPhotos(prev => {
    // Revoke the URL to free memory
    URL.revokeObjectURL(URL.createObjectURL(prev[index]));
    return prev.filter((_, i) => i !== index);
  });
};

// In JSX -- createObjectURL is cheap and synchronous
<img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
```

**Memory cleanup:** Each `createObjectURL` allocates browser memory until `revokeObjectURL` is called or the document is unloaded. Revoke on photo removal and on component unmount via a cleanup effect.

### Pattern 3: Laravel 422 Validation Error Parsing

**What:** Extract per-field validation errors from Axios error responses.
**When to use:** Form submissions that receive HTTP 422 from the Laravel backend (UX-03).
**Confidence:** HIGH -- standard Laravel error response format.

```typescript
import { AxiosError } from 'axios';

interface LaravelValidationError {
  message: string;
  errors: Record<string, string[]>;
}

function parseValidationErrors(error: unknown): Record<string, string> | null {
  if (!(error instanceof AxiosError)) return null;
  if (error.response?.status !== 422) return null;

  const body = error.response.data as LaravelValidationError;
  if (!body.errors) return null;

  // Map each field to its first error message
  const fieldErrors: Record<string, string> = {};
  for (const [field, messages] of Object.entries(body.errors)) {
    fieldErrors[field] = messages[0];
  }
  return fieldErrors;
}
```

### Pattern 4: Loading Skeleton Components

**What:** Page-specific skeleton layouts that mirror the actual content structure.
**When to use:** Initial data fetching on every page (UX-01).
**Confidence:** HIGH -- shadcn/ui Skeleton component already exists.

```typescript
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

function DashboardSkeleton() {
  return (
    <div className="px-4 py-6 md:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
      {/* Welcome */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-32" />
      </div>
      {/* Stats cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
      {/* Module cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
```

### Pattern 5: Reusable Error State Component

**What:** Composable error display with retry functionality.
**When to use:** When React Query's `isError` is true on any page (UX-02).
**Confidence:** HIGH -- straightforward React component.

```typescript
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

function ErrorState({
  message = 'Something went wrong. Please try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-4">
      <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
        <AlertTriangle className="w-6 h-6 text-destructive" />
      </div>
      <p className="text-muted-foreground text-center max-w-sm">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}
```

### Anti-Patterns to Avoid

- **Base64 encoding images:** Never use `FileReader.readAsDataURL` for upload purposes. It increases payload size by 33%, blocks the main thread during encoding, and creates massive strings in memory. Use `File` objects directly in `FormData` (FORM-05).
- **Setting Content-Type manually for multipart:** Never set `Content-Type: multipart/form-data` manually on Axios requests. Axios must generate the boundary string itself. Just pass a `FormData` instance as the request body.
- **Global loading spinner:** The requirements explicitly say per-section skeletons, not a global spinner. Each page should have its own skeleton that matches its layout structure (this is already called out in REQUIREMENTS.md Out of Scope).
- **Storing File objects in React Query cache:** File objects should live in component state, not in the query cache. They are ephemeral upload data, not server state.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Multipart encoding | Manual boundary creation | `FormData` + Axios auto-detection | Browser's FormData API handles multipart/form-data encoding perfectly. Axios detects FormData and sets the correct Content-Type with boundary. |
| Image preview URLs | Base64 encoding with FileReader | `URL.createObjectURL(file)` | Synchronous, no encoding overhead, lightweight blob reference. Standard browser API. |
| Skeleton animations | Custom CSS pulse animations | shadcn/ui `Skeleton` component | Already installed at `src/components/ui/skeleton.tsx` with `animate-pulse` Tailwind class. |
| 422 error parsing | Custom error middleware | Simple `parseValidationErrors` utility | Laravel's validation error format is stable and well-documented. A 10-line utility function is sufficient. |

**Key insight:** All the heavy lifting for file upload is handled by browser-native APIs (`FormData`, `URL.createObjectURL`) and Axios's built-in `FormData` detection. No upload library, no progress tracking library, no image compression library needed for this scope.

## Common Pitfalls

### Pitfall 1: Memory Leak from createObjectURL
**What goes wrong:** Each `URL.createObjectURL()` call allocates browser memory. If URLs are not revoked, memory grows unbounded as users add/remove photos.
**Why it happens:** Developers forget that `createObjectURL` creates a persistent reference that must be manually freed.
**How to avoid:** Call `URL.revokeObjectURL(url)` when removing a photo AND in a `useEffect` cleanup function when the component unmounts.
**Warning signs:** Browser memory steadily increasing when repeatedly adding/removing photos on mobile devices.

### Pitfall 2: Axios Default Content-Type Overriding FormData
**What goes wrong:** The `apiClient` has `headers: { 'Content-Type': 'application/json' }` set as a default. Some developers worry this will prevent multipart from working.
**Why it happens:** Misunderstanding of Axios behavior with FormData.
**How to avoid:** Do NOT manually delete or override the Content-Type header. Axios automatically detects when the request body is a `FormData` instance and replaces the Content-Type header with `multipart/form-data; boundary=...`. This is documented Axios behavior. Just pass the FormData object directly as the second argument to `apiClient.post()`.
**Warning signs:** If you see code like `delete config.headers['Content-Type']`, it is unnecessary.

### Pitfall 3: Multipart Field Name Mismatch
**What goes wrong:** The API expects `photos[]` but the client sends `photos` (or `files[]` or `images[]`), causing the server to ignore the uploaded files.
**Why it happens:** The exact multipart field name is not confirmed against the OpenAPI spec.
**How to avoid:** The STATE.md already flags this: "Exact multipart field names (photos[] vs images[] vs files[]) need verification against OpenAPI spec." Use `photos[]` as the initial best guess based on the `ApiIncidentReport` type comment. Be prepared to adjust based on API testing.
**Warning signs:** 200 response but uploaded photos don't appear in the database.

### Pitfall 4: IncidentReportForm Date/Time to ISO Conversion
**What goes wrong:** The current form has separate date and time inputs. The API expects a single `occurred_at` ISO 8601 datetime string (e.g., `2026-02-25T14:30:00Z`).
**Why it happens:** The original mock form was designed without API contract awareness.
**How to avoid:** Combine the date and time values: `new Date(`${dateValue}T${timeValue}`).toISOString()`. Be aware of timezone handling -- construction workers may be in different timezones. Using the device's local timezone is appropriate here.
**Warning signs:** Dates appearing with wrong timezone offset in the backend.

### Pitfall 5: Missing Error State on Pages That Already Work
**What goes wrong:** Developers add skeletons and error states to new pages (Safety, Profile) but forget to add them to already-working pages (Dashboard, Training, ModuleDetail) that currently use a simple Loader2 spinner.
**Why it happens:** UX-01 and UX-02 say "all data-fetching pages" but developers focus on newly integrated pages.
**How to avoid:** The requirements explicitly say "All data-fetching pages." Create a checklist: Dashboard, Training, ModuleDetail, Safety, Profile. All five need skeletons and error states.
**Warning signs:** Inconsistent loading experience across pages.

### Pitfall 6: FormData append order matters for some backends
**What goes wrong:** Appending files before text fields may cause issues with certain server-side parsers that expect fields in a specific order.
**Why it happens:** While the HTTP spec doesn't mandate order, some frameworks process fields sequentially.
**How to avoid:** Append text/JSON fields first, then file fields. This is a defensive best practice.
**Warning signs:** Server receives text fields as null or empty when files are appended first.

## Code Examples

### Multipart Form Submission Hook

```typescript
// src/hooks/use-submit-form.ts
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

interface SubmitFormParams {
  responses: Record<string, unknown>;
  photos: File[];
}

export function useSubmitForm(moduleId: string) {
  return useMutation({
    mutationFn: async ({ responses, photos }: SubmitFormParams) => {
      const formData = new FormData();
      formData.append('responses', JSON.stringify(responses));
      photos.forEach((file) => {
        formData.append('photos[]', file);
      });
      const response = await apiClient.post(
        `/modules/${moduleId}/form-submit`,
        formData
      );
      return response.data;
    },
  });
}
```

### Incident Report Mutation Hook

```typescript
// src/hooks/use-submit-incident.ts
import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

interface SubmitIncidentParams {
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  occurred_at: string; // ISO 8601
  latitude: number | null;
  longitude: number | null;
  photos: File[];
}

export function useSubmitIncident() {
  return useMutation({
    mutationFn: async (params: SubmitIncidentParams) => {
      const formData = new FormData();
      formData.append('title', params.title);
      formData.append('description', params.description);
      formData.append('severity', params.severity);
      formData.append('occurred_at', params.occurred_at);
      if (params.latitude !== null) {
        formData.append('latitude', String(params.latitude));
      }
      if (params.longitude !== null) {
        formData.append('longitude', String(params.longitude));
      }
      params.photos.forEach((file) => {
        formData.append('photos[]', file);
      });
      const response = await apiClient.post('/safety/incidents', formData);
      return response.data;
    },
  });
}
```

### Safety Query Hooks

```typescript
// src/hooks/use-safety.ts
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type {
  ApiSafetyReference,
  ApiSafetyDocument,
  ApiEmergencyContact,
} from '@/types/api';

export function useSafetyReferences() {
  return useQuery({
    queryKey: queryKeys.safety.references(),
    queryFn: async () => {
      const response = await apiClient.get<ApiSafetyReference[]>(
        '/safety/references'
      );
      return response.data;
    },
  });
}

export function useSafetyDocuments() {
  return useQuery({
    queryKey: queryKeys.safety.documents(),
    queryFn: async () => {
      const response = await apiClient.get<ApiSafetyDocument[]>(
        '/safety/documents'
      );
      return response.data;
    },
  });
}

export function useEmergencyContacts() {
  return useQuery({
    queryKey: queryKeys.safety.emergencyContacts(),
    queryFn: async () => {
      const response = await apiClient.get<ApiEmergencyContact[]>(
        '/safety/emergency-contacts'
      );
      return response.data;
    },
  });
}
```

### Photo State with File Objects

```typescript
// In ModuleForm or IncidentReportForm
const [photos, setPhotos] = useState<Record<string, File[]>>({});

// Cleanup URLs on unmount
useEffect(() => {
  return () => {
    // No cleanup needed -- createObjectURL URLs are auto-revoked on navigation
    // But explicit cleanup on removal is good practice
  };
}, []);

const handlePhotoUpload = (fieldKey: string, e: React.ChangeEvent<HTMLInputElement>) => {
  const files = e.target.files;
  if (!files) return;
  const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
  setPhotos(prev => ({
    ...prev,
    [fieldKey]: [...(prev[fieldKey] || []), ...imageFiles],
  }));
};

// Preview in JSX
{photos[fieldKey]?.map((file, i) => (
  <img
    key={i}
    src={URL.createObjectURL(file)}
    alt=""
    className="w-full h-full object-cover"
  />
))}
```

### 422 Validation Error Display in Forms

```typescript
// Utility function for parsing Laravel validation errors
function parseValidationErrors(error: unknown): Record<string, string> | null {
  if (!axios.isAxiosError(error)) return null;
  if (error.response?.status !== 422) return null;
  const body = error.response.data as { message: string; errors: Record<string, string[]> };
  if (!body.errors) return null;
  const fieldErrors: Record<string, string> = {};
  for (const [field, messages] of Object.entries(body.errors)) {
    fieldErrors[field] = messages[0];
  }
  return fieldErrors;
}

// In form component
const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

const handleSubmit = async () => {
  setFieldErrors({}); // Clear previous errors
  try {
    await submitForm.mutateAsync({ responses: formData, photos: photoFiles });
  } catch (error) {
    const errors = parseValidationErrors(error);
    if (errors) {
      setFieldErrors(errors);
    } else {
      toast.error('Failed to submit form. Please try again.');
    }
  }
};

// In field renderer
{fieldErrors[field.field_key] && (
  <p className="text-sm text-destructive">{fieldErrors[field.field_key]}</p>
)}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| FileReader.readAsDataURL for previews | URL.createObjectURL for blob references | Always been better, but widely adopted 2020+ | 33% less memory, synchronous, no encoding delay |
| Manual Content-Type header for multipart | Let Axios detect FormData automatically | Axios v0.x through v1.x | Eliminates boundary string bugs, simpler code |
| Global error boundary for API errors | Per-component error states with React Query | React Query v4+ (2022) | More granular error handling, component-level retry |
| Client-side form validation only | Server-side 422 + client-side validation | Standard practice | Defense in depth, consistent validation rules |

**Deprecated/outdated:**
- `FileReader.readAsDataURL` for upload payloads -- wasteful, should only be used when base64 string is genuinely needed (e.g., canvas operations)
- Manual XMLHttpRequest for file uploads -- Axios + FormData handles this cleanly

## Open Questions

1. **Exact multipart field names for photos**
   - What we know: The `ApiIncidentReport` type comment says "Photos are sent as multipart, not in this JSON body." The incident endpoint is `POST /safety/incidents`.
   - What's unclear: Whether the field name is `photos[]`, `images[]`, or `files[]`. The form submission endpoint may use different field names than the incident endpoint.
   - Recommendation: Use `photos[]` as the default (matches the existing code pattern and API_REQUIREMENTS.md notation). This is flagged in STATE.md as needing verification. The field name can be changed in the mutation hooks without affecting the rest of the code.

2. **Form submission endpoint structure**
   - What we know: API_REQUIREMENTS.md shows `POST /modules/:id/form-submit` with a `formData` JSON object. PROJECT.md says the API uses `responses` key (not `formData`).
   - What's unclear: Whether the form text responses and photos go in the same multipart request, or if photos are uploaded separately via a dedicated upload endpoint.
   - Recommendation: Use a single multipart request with `responses` (JSON string) + `photos[]` (files). If the API requires separate upload, adapt the hook to upload photos first, get their paths, then include paths in the responses JSON.

3. **Latitude/longitude for incident reports**
   - What we know: `ApiIncidentReport` has `latitude: number | null` and `longitude: number | null`. The current form has a text "Location" field.
   - What's unclear: Whether the app should use the browser Geolocation API to auto-fill lat/lng, or if the text location field should be kept alongside lat/lng.
   - Recommendation: Keep the text location field for human-readable description. Add optional lat/lng fields that default to null. Geolocation API integration can be deferred -- it requires user permission and is not required by the requirements.

4. **Safety reference icon format**
   - What we know: The mock data uses emoji strings (e.g., '🚨'). The `ApiSafetyReference` type has no icon field.
   - What's unclear: Whether the API returns an icon identifier and what format it uses.
   - Recommendation: The `ApiSafetyReference` type in `api.ts` does not include an `icon` field. Use a category-to-icon mapping function on the client side (e.g., map 'Emergency' to an alert icon, 'Medical' to a medical icon). If the API adds an icon field later, the transformer can be updated.

5. **Certificate pagination on Profile page**
   - What we know: The existing `useCertificates` hook fetches a single page. SAFE-05 requires paginated certificates.
   - What's unclear: Whether to use `useInfiniteQuery` (like modules) or simple page state with `useQuery`.
   - Recommendation: Use `useInfiniteQuery` to match the pattern established for modules in Phase 9. Add a "Load More" button like TrainingPage. This keeps the user experience consistent.

## Sources

### Primary (HIGH confidence)
- Existing codebase analysis: `src/lib/api-client.ts`, `src/types/api.ts`, `src/lib/transformers.ts`, `src/lib/query-keys.ts` -- established patterns for query hooks, mutations, and API interaction
- Existing component analysis: `src/components/ModuleForm.tsx`, `src/components/IncidentReportForm.tsx`, `src/pages/SafetyPage.tsx`, `src/pages/ProfilePage.tsx` -- current implementation that needs modification
- `API_REQUIREMENTS.md` -- API contract specification for form submission, incidents, safety endpoints
- `PROJECT.md` -- architectural decisions including multipart upload, `responses` key naming
- `.planning/STATE.md` -- accumulated decisions and blockers, including multipart field name uncertainty

### Secondary (MEDIUM confidence)
- Axios FormData handling -- well-documented behavior across Axios versions, verified by existing project's usage of Axios
- Laravel 422 validation error format -- standard across Laravel versions, documented in official Laravel docs
- `URL.createObjectURL` / `URL.revokeObjectURL` -- MDN Web Docs standard browser API

### Tertiary (LOW confidence)
- Exact multipart field names (`photos[]` vs alternatives) -- needs API testing verification (flagged in STATE.md)
- Whether form responses and photos go in the same or separate requests -- needs API testing verification

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already installed and patterns established
- Architecture: HIGH -- follows established hook/mutation/transformer patterns from phases 6-9
- Multipart upload: HIGH -- browser FormData + Axios auto-detection is well-documented
- Photo state (createObjectURL): HIGH -- standard browser API, explicit in requirements
- Skeleton/error patterns: HIGH -- shadcn/ui Skeleton exists, ErrorState is straightforward React
- 422 error parsing: HIGH -- standard Laravel response format
- Multipart field names: LOW -- needs API verification
- Form submission endpoint structure: MEDIUM -- PROJECT.md and API_REQUIREMENTS.md provide guidance but not 100% aligned

**Research date:** 2026-02-25
**Valid until:** 2026-03-25 (30 days -- stable domain, all libraries already installed)
