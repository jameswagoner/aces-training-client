# External Integrations

**Analysis Date:** 2026-02-25

## APIs & External Services

**Currently Not Detected:**
- No external API clients (stripe, supabase, firebase, aws-sdk, etc.) in dependencies
- No backend service integration configured in code
- All API endpoints and services are stubbed/simulated

**Video Hosting:**
- Google Cloud Storage (used in mock data)
  - Reference: `commondatastorage.googleapis.com` test video URL
  - No client library present - raw HTTPS URLs only
  - `src/data/mockData.ts` references: `https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4`

**Video Streaming:**
- HLS (HTTP Live Streaming) via hls.js 1.6.15 (video-player sub-package only)
  - Client: `hls.js` library
  - No auth configured

## Data Storage

**Databases:**
- None detected - application is currently frontend-only
- Mock data: `src/data/mockData.ts` contains hardcoded training modules, user profiles, certificates

**Client-Side Storage:**
- localStorage/sessionStorage: Not currently used in codebase
- IndexedDB: Not currently used
- Service Worker: PWA plugin configured but no persistence logic detected

**File Storage:**
- Local filesystem only - no cloud storage integration
- Image uploads: Handled client-side with FileReader API (base64 encoding)
  - Example: `src/components/IncidentReportForm.tsx` - photo upload to form state only

## Authentication & Identity

**Auth Provider:**
- Custom (simulated) - phone number magic link approach
  - Implementation: `src/pages/LoginPage.tsx` - phone input → simulated SMS → auto-redirect
  - Simulated with 1.5s timeout, no actual backend
  - No session persistence between page reloads

**Auth Flow:**
1. User enters phone number
2. System simulates sending magic link via SMS (1.5s delay)
3. Auto-redirects to `/dashboard` after 2s
4. No actual verification step

**Required Environment Variables:**
- None detected or documented

## Monitoring & Observability

**Error Tracking:**
- None detected (no Sentry, Rollbar, LogRocket, etc.)

**Logging:**
- Browser console only via `toast` notifications (sonner library)
  - Success/error messages: `src/pages/LoginPage.tsx`, `src/components/IncidentReportForm.tsx`
  - Pattern: `toast.success()`, `toast.error()` for user feedback
- No structured logging, no backend log aggregation

**Analytics:**
- None detected

## CI/CD & Deployment

**Hosting:**
- Not configured - frontend build artifacts only
- Development: `vite dev` runs on `localhost:8080`
- Build output: `npm run build` generates optimized bundles in `dist/`

**CI Pipeline:**
- No GitHub Actions, GitLab CI, or similar detected
- ESLint configured but no pre-commit hooks documented

**PWA Support:**
- vite-plugin-pwa 1.2.0 configured
- Service worker auto-generated
- Enables offline support and app installation
- Config: `vite.config.ts` lines 12

## Environment Configuration

**Required env vars:**
- None documented or enforced
- `.env.local` file exists but contents not readable (security policy)

**Secrets Location:**
- `.env.local` - contains environment configuration
- Not committed to git

## Webhooks & Callbacks

**Incoming:**
- None detected

**Outgoing:**
- None detected - all form submissions are simulated
  - `src/pages/LoginPage.tsx` - `handleSendLink()` simulated with setTimeout
  - `src/components/IncidentReportForm.tsx` - `handleSubmit()` simulated with setTimeout

## Form Handling & Validation

**Schema Validation:**
- zod 3.25.76 library available but no active schemas detected in source code
- Ready for API integration when backend is added

**Form Builders:**
- Custom form support infrastructure in place
  - Types: `src/types/training.ts` defines `FormDefinition`, `FormField` interfaces
  - Supports field types: text, textarea, select, date, number, image, checkbox, toggle, radio, section
  - No form builder UI currently implemented

**Form Submission:**
- All currently simulated (1500ms delay + toast notification)
- Ready for API integration via TanStack React Query mutations

## Third-Party Libraries & SDKs

**UI Component Libraries:**
- Radix UI (20+ primitive components) - no external configuration needed
- shadcn/ui built on Radix - all components self-contained

**Icons:**
- Lucide React - 1700+ SVG icons, self-hosted, no CDN

**Motion & Animation:**
- Framer Motion - self-contained, no external services

**Video Player:**
- video.js 8.23.4 (main app) - self-contained player
- hls.js 1.6.15 (video-player) - HLS streaming support

**Charting:**
- Recharts 2.15.4 - self-contained, no external data sources

## Integration Readiness

**Backend Integration Points:**
- TanStack React Query configured and ready for API calls
  - `src/App.tsx` line 4: QueryClientProvider wraps entire app
  - Can be used to fetch training modules, user data, handle form submissions

**Authentication Integration Path:**
- Replace mock flow in `src/pages/LoginPage.tsx` with actual API call
- Store auth token/session in QueryClient or React Context
- Update form submission handlers to use mutations instead of setTimeout

**Data Fetching Pattern:**
```typescript
// Example pattern ready to use:
const { data: modules } = useQuery({
  queryKey: ['modules'],
  queryFn: async () => {
    const response = await fetch('/api/modules');
    return response.json();
  }
});
```

**Form Submission Pattern:**
```typescript
// Ready to integrate:
const mutation = useMutation({
  mutationFn: async (data) => {
    const response = await fetch('/api/incidents', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return response.json();
  },
  onSuccess: () => toast.success('Submitted!')
});
```

---

*Integration audit: 2026-02-25*
