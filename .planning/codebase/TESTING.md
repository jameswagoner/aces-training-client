# Testing Patterns

**Analysis Date:** 2026-02-25

## Test Framework

**Runner:**
- Vitest 3.2.4 (main project)
- Vitest 3.2.4 (video-player sub-project)
- Config: `vitest.config.ts` for video-player project

**Assertion Library:**
- Vitest built-in expect API

**Test Setup:**
- Test environment: jsdom (browser environment simulation)
- Globals enabled: true (describe, it, expect available without imports)
- Setup file: `./src/test/setup.ts` (video-player project)

**Run Commands:**
```bash
npm test                # Run all tests (video-player: vitest run)
npm run test:watch     # Watch mode (video-player only)
```

## Test File Organization

**Location:**
- Main project: No tests currently in src/
- Video-player sub-project: Tests co-located with source code or in dedicated test directories
- Pattern: `src/**/*.{test,spec}.{ts,tsx}` matches test files

**Naming:**
- Files: `.test.ts` or `.spec.ts` suffix (e.g., `example.test.ts`)
- Test suites: lowercase with hyphens in filenames

**Structure:**
```
video-player/
├── src/
│   ├── test/
│   │   ├── setup.ts                 # Test environment setup
│   │   └── example.test.ts          # Example test file
│   └── [source files]
```

## Test Structure

**Suite Organization:**
```typescript
import { describe, it, expect } from "vitest";

describe("example", () => {
  it("should pass", () => {
    expect(true).toBe(true);
  });
});
```

**Patterns:**
- Groups: Use `describe()` to organize related tests
- Tests: Individual assertions within `it()` blocks
- Naming: Test descriptions are human-readable (e.g., "should pass", "should handle X")
- Setup: Global setup file at `src/test/setup.ts` (video-player)

## Test Setup Configuration

**Environment Setup (video-player):**

File: `video-player/src/test/setup.ts`

```typescript
import "@testing-library/jest-dom";

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
```

This setup:
- Imports testing-library matchers for DOM assertions
- Polyfills `window.matchMedia` for responsive design testing (required for hooks like `useIsMobile`)
- Provides no-op event listener methods for browser API compatibility

## Mocking

**Framework:** Vitest built-in mocking capabilities (vi API)

**Patterns:**
- DOM mocking: `matchMedia` polyfilled in setup.ts (see setup file above)
- Component mocking: Not yet visible in codebase
- Module mocking: Not yet visible; would use `vi.mock()` when needed

**What to Mock:**
- Browser APIs (window.matchMedia, window.localStorage, etc.)
- External API calls (would mock fetch or query client)
- Navigation (useNavigate, useParams from react-router-dom)

**What NOT to Mock:**
- React hooks from core React
- UI components from component library (render them as-is)
- Type definitions
- Utility functions like `cn()` for className merging

## Fixtures and Factories

**Test Data:**
- Main project: Uses mock data from `src/data/mockData.ts` (not test fixtures, but runtime mocks)
- Video-player: No visible fixtures yet
- Pattern: If needed, create `src/test/fixtures/` for reusable test data

**Location:**
- To be established: `src/test/fixtures/` for factory functions and test data
- Mock data currently lives in `src/data/mockData.ts` (serves runtime + reference data)

## Coverage

**Requirements:** Not enforced (no coverage target specified)

**View Coverage:**
- Not configured
- To enable: Run `npm test -- --coverage` (requires coverage provider configuration)

## Test Types

**Unit Tests:**
- Scope: Individual functions, utilities, hooks
- Approach: Test in isolation using describe/it blocks
- Example structure (to follow):
```typescript
describe("useIsMobile", () => {
  it("should return true on mobile breakpoint", () => {
    // Test implementation
  });
});
```

**Integration Tests:**
- Scope: Component behavior with mocked dependencies
- Approach: Render component, interact with it, verify output
- Not yet visible in codebase; would use `render()` from React Testing Library

**E2E Tests:**
- Framework: Not used currently
- Recommendation: Consider adding Playwright or Cypress for critical user flows (authentication, module submission)

## Testing Libraries Available

**Installed (video-player sub-project):**
- `@testing-library/jest-dom` 6.6.0 - DOM matchers
- `@testing-library/react` 16.0.0 - Component testing utilities
- `jsdom` 20.0.3 - DOM environment
- `vitest` 3.2.4 - Test runner

## Common Test Patterns

**Async Testing:**
- Vitest handles async/await natively
- Pattern (when implemented):
```typescript
it("should handle async operations", async () => {
  const result = await someAsyncFunction();
  expect(result).toBe(expected);
});
```

**Error Testing:**
- For thrown errors:
```typescript
it("should throw when used outside provider", () => {
  expect(() => useChartOutsideProvider()).toThrow(
    "useChart must be used within a <ChartContainer />"
  );
});
```

**DOM Interaction Testing:**
- Patterns (when testing components):
```typescript
it("should handle form submission", () => {
  const { getByRole } = render(<MyForm />);
  const button = getByRole("button", { name: /submit/i });
  // fireEvent.click(button);
  // expect(handleSubmit).toHaveBeenCalled();
});
```

## Current Testing Status

**Main Project (src/):**
- No test files present
- Testing infrastructure ready but unused
- Recommendation: Start with utility tests (`src/lib/utils.ts` - `cn()` function)

**Video-player Sub-project:**
- Basic test infrastructure in place
- Single example test at `video-player/src/test/example.test.ts`
- Setup file properly configured for DOM testing
- Ready for component/hook tests

## Test Organization Recommendations

When adding tests, follow this structure:
```
src/
├── components/
│   ├── ModuleCard.tsx
│   └── ModuleCard.test.tsx           # Co-located tests
├── lib/
│   ├── utils.ts
│   └── utils.test.ts
├── hooks/
│   ├── use-mobile.tsx
│   └── use-mobile.test.tsx
└── test/
    ├── setup.ts                     # Global setup
    └── fixtures/                    # Shared test data (if needed)
```

---

*Testing analysis: 2026-02-25*
