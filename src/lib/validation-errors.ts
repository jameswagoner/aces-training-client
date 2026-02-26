import axios from 'axios';

interface LaravelValidationResponse {
  message: string;
  errors: Record<string, string[]>;
}

export function parseValidationErrors(
  error: unknown
): Record<string, string> | null {
  if (!axios.isAxiosError(error)) {
    return null;
  }

  if (error.response?.status !== 422) {
    return null;
  }

  const body = error.response.data as LaravelValidationResponse;

  if (!body.errors) {
    return null;
  }

  const fieldErrors: Record<string, string> = {};

  for (const [field, messages] of Object.entries(body.errors)) {
    fieldErrors[field] = messages[0];
  }

  return fieldErrors;
}
