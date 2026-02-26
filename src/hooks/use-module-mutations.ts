import { useRef, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import type { ApiQuizSubmissionResponse } from '@/types/api';

/** Minimum interval between progress reports (milliseconds). */
const PROGRESS_THROTTLE_MS = 8_000;

// ---------------------------------------------------------------------------
// useStartModule
// ---------------------------------------------------------------------------

/**
 * Starts a module by calling POST /modules/:id/start.
 * On success, invalidates the module detail cache so the UI reflects
 * the status change from `pending` to `in_progress`.
 */
export function useStartModule(moduleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post(`/training/modules/${moduleId}/start`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: queryKeys.modules.detail(moduleId),
      });
    },
  });
}

// ---------------------------------------------------------------------------
// useReportProgress
// ---------------------------------------------------------------------------

/**
 * Returns a throttled callback for reporting video playback progress.
 *
 * This is NOT a useMutation -- progress reporting is fire-and-forget
 * with no cache invalidation. API calls are silently swallowed on
 * failure to avoid disrupting the video viewing experience.
 *
 * The callback enforces a minimum 8-second interval between API calls
 * to prevent flooding the backend during continuous video playback.
 *
 * @param moduleId - The module (assignment) ID
 * @returns A callback accepting (step, percentage, lastPosition)
 */
export function useReportProgress(moduleId: string) {
  const lastReportRef = useRef<number>(0);

  return useCallback(
    (step: string, percentage: number, lastPosition: unknown = null) => {
      const now = Date.now();
      if (now - lastReportRef.current < PROGRESS_THROTTLE_MS) {
        return;
      }

      lastReportRef.current = now;

      apiClient
        .post(`/training/modules/${moduleId}/progress`, {
          step,
          percentage: Math.round(percentage),
          lastPosition,
        })
        .catch(() => {});
    },
    [moduleId]
  );
}

// ---------------------------------------------------------------------------
// useSubmitQuiz
// ---------------------------------------------------------------------------

/**
 * Submits quiz answers for grading via POST /modules/:id/quiz-submit.
 *
 * Accepts `answers` as Record<string, number> where keys are question ID
 * strings and values are 0-based option indices.
 *
 * Returns the mutation result so components can inspect `data.passed`,
 * `data.score`, `data.total_questions`, and `data.correct_answers`.
 *
 * No cache invalidation here -- that happens in useCompleteModule
 * after a quiz pass.
 */
export function useSubmitQuiz(moduleId: string) {
  return useMutation({
    mutationFn: async (answers: Record<string, number>) => {
      const response = await apiClient.post<ApiQuizSubmissionResponse>(
        `/training/modules/${moduleId}/quiz-submit`,
        { answers }
      );
      return response.data;
    },
  });
}

// ---------------------------------------------------------------------------
// useCompleteModule
// ---------------------------------------------------------------------------

/**
 * Marks a module as complete via POST /modules/:id/complete.
 *
 * On success, invalidates three query cache families so the UI reflects
 * the completion everywhere:
 *   - modules (list + detail)
 *   - certificates (new certificate appears)
 *   - user profile (completed count updates)
 */
export function useCompleteModule(moduleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post(`/training/modules/${moduleId}/complete`);
      return response.data;
    },
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: queryKeys.modules.all(),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.certificates.all(),
        }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.user.profile(),
        }),
      ]);
    },
  });
}
