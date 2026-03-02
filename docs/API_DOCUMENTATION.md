# ACES Training Platform API Documentation

## Overview

This document outlines the required API endpoints for the ACES Training Platform. All endpoints return JSON responses and require authentication unless otherwise specified.

---

## Authentication

Authentication uses phone-based OTP (One-Time Password) via SMS. Users receive a login link/code on their phone number.

### POST `/api/auth/otp/send`

Send a one-time password to the user's phone number.

**Request Body:**
```json
{
  "phone": "string (E.164 format, e.g., +15551234567)"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "expiresIn": 300
}
```

**Error Response (400):**
```json
{
  "error": "INVALID_PHONE",
  "message": "Invalid phone number format"
}
```

**Error Response (429):**
```json
{
  "error": "RATE_LIMITED",
  "message": "Too many requests. Please try again later.",
  "retryAfter": 60
}
```

---

### POST `/api/auth/otp/verify`

Verify the OTP and authenticate the user.

**Request Body:**
```json
{
  "phone": "string (E.164 format)",
  "otp": "string (6-digit code)"
}
```

**Response (200):**
```json
{
  "accessToken": "string",
  "refreshToken": "string",
  "expiresIn": 3600,
  "user": {
    "id": "string",
    "name": "string",
    "email": "string | null",
    "phone": "string",
    "role": "string",
    "company": "string"
  }
}
```

**Error Response (401):**
```json
{
  "error": "INVALID_OTP",
  "message": "Invalid or expired OTP"
}
```

**Error Response (410):**
```json
{
  "error": "OTP_EXPIRED",
  "message": "OTP has expired. Please request a new one."
}
```

---

### POST `/api/auth/logout`

Invalidate the current session.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "success": true
}
```

---

### POST `/api/auth/refresh`

Refresh an expired access token.

**Request Body:**
```json
{
  "refreshToken": "string"
}
```

**Response (200):**
```json
{
  "accessToken": "string",
  "expiresIn": 3600
}
```

---

## User Profile

### GET `/api/users/me`

Get the current authenticated user's profile.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "id": "string",
  "name": "string",
  "email": "string",
  "phone": "string | null",
  "role": "string",
  "company": "string",
  "avatar": "string | null",
  "completedModules": "number",
  "totalModules": "number"
}
```

---

### PATCH `/api/users/me`

Update the current user's profile.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Request Body:**
```json
{
  "name": "string (optional)",
  "phone": "string (optional)",
  "avatar": "string (optional)"
}
```

**Response (200):**
```json
{
  "id": "string",
  "name": "string",
  "email": "string",
  "phone": "string | null",
  "role": "string",
  "company": "string",
  "avatar": "string | null",
  "completedModules": "number",
  "totalModules": "number"
}
```

---

## Training Modules

### GET `/api/modules`

Get all training modules for the authenticated user.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `status` | string | Filter by status: `pending`, `in_progress`, `complete`, `overdue` |
| `category` | string | Filter by category |
| `search` | string | Search by title or description |

**Response (200):**
```json
{
  "modules": [
    {
      "id": "string",
      "title": "string",
      "description": "string",
      "duration": "string",
      "status": "pending | in_progress | complete | overdue",
      "progress": "number (0-100)",
      "dueDate": "string (ISO 8601) | null",
      "category": "string",
      "thumbnail": "string | null",
      "isDownloaded": "boolean",
      "videoUrl": "string | null",
      "questionsCount": "number"
    }
  ],
  "total": "number"
}
```

---

### GET `/api/modules/:id`

Get a specific training module by ID.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "id": "string",
  "title": "string",
  "description": "string",
  "duration": "string",
  "status": "pending | in_progress | complete | overdue",
  "progress": "number (0-100)",
  "dueDate": "string (ISO 8601) | null",
  "category": "string",
  "thumbnail": "string | null",
  "isDownloaded": "boolean",
  "videoUrl": "string | null",
  "questionsCount": "number",
  "content": {
    "sections": [
      {
        "id": "string",
        "title": "string",
        "type": "video | text | quiz",
        "content": "string",
        "duration": "number (seconds)"
      }
    ]
  }
}
```

**Error Response (404):**
```json
{
  "error": "MODULE_NOT_FOUND",
  "message": "Training module not found"
}
```

---

### POST `/api/modules/:id/start`

Mark a module as started (in_progress).

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "id": "string",
  "status": "in_progress",
  "progress": 0,
  "startedAt": "string (ISO 8601)"
}
```

---

### PATCH `/api/modules/:id/progress`

Update progress on a training module.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Request Body:**
```json
{
  "progress": "number (0-100)",
  "currentSection": "string (section ID)"
}
```

**Response (200):**
```json
{
  "id": "string",
  "status": "in_progress | complete",
  "progress": "number",
  "updatedAt": "string (ISO 8601)"
}
```

---

### POST `/api/modules/:id/complete`

Mark a module as complete and generate certificate.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Request Body:**
```json
{
  "quizScore": "number (0-100)",
  "timeSpent": "number (seconds)"
}
```

**Response (200):**
```json
{
  "moduleId": "string",
  "status": "complete",
  "completedAt": "string (ISO 8601)",
  "certificate": {
    "id": "string",
    "moduleId": "string",
    "moduleName": "string",
    "completedAt": "string (ISO 8601)",
    "expiresAt": "string (ISO 8601) | null"
  }
}
```

---

### POST `/api/modules/:id/download`

Request offline download of a module.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "moduleId": "string",
  "downloadUrl": "string",
  "expiresAt": "string (ISO 8601)",
  "fileSize": "number (bytes)"
}
```

---

## Certificates

### GET `/api/certificates`

Get all certificates for the authenticated user.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "certificates": [
    {
      "id": "string",
      "moduleId": "string",
      "moduleName": "string",
      "completedAt": "string (ISO 8601)",
      "expiresAt": "string (ISO 8601) | null"
    }
  ],
  "total": "number"
}
```

---

### GET `/api/certificates/:id`

Get a specific certificate by ID.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "id": "string",
  "moduleId": "string",
  "moduleName": "string",
  "completedAt": "string (ISO 8601)",
  "expiresAt": "string (ISO 8601) | null",
  "downloadUrl": "string"
}
```

---

### GET `/api/certificates/:id/download`

Download certificate as PDF.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
- Content-Type: `application/pdf`
- Binary PDF file

---

## Safety References

### GET `/api/safety-references`

Get all safety reference materials.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Query Parameters:**
| Parameter | Type | Description |
|-----------|------|-------------|
| `category` | string | Filter by category |

**Response (200):**
```json
{
  "references": [
    {
      "id": "string",
      "title": "string",
      "category": "string",
      "icon": "string",
      "content": "string | null",
      "downloadUrl": "string | null"
    }
  ],
  "total": "number"
}
```

---

### GET `/api/safety-references/:id`

Get a specific safety reference by ID.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "id": "string",
  "title": "string",
  "category": "string",
  "icon": "string",
  "content": "string",
  "downloadUrl": "string | null",
  "lastUpdated": "string (ISO 8601)"
}
```

---

## Dashboard Stats

### GET `/api/dashboard/stats`

Get dashboard statistics for the authenticated user.

**Headers:**
- `Authorization: Bearer <accessToken>`

**Response (200):**
```json
{
  "completedModules": "number",
  "totalModules": "number",
  "completionPercentage": "number",
  "overdueCount": "number",
  "upcomingDeadlines": [
    {
      "moduleId": "string",
      "title": "string",
      "dueDate": "string (ISO 8601)"
    }
  ],
  "recentActivity": [
    {
      "moduleId": "string",
      "title": "string",
      "action": "started | completed | resumed",
      "timestamp": "string (ISO 8601)"
    }
  ]
}
```

---

## Error Responses

All endpoints may return the following error responses:

### 400 Bad Request
```json
{
  "error": "VALIDATION_ERROR",
  "message": "string",
  "details": [
    {
      "field": "string",
      "message": "string"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "error": "UNAUTHORIZED",
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "error": "FORBIDDEN",
  "message": "You do not have permission to access this resource"
}
```

### 404 Not Found
```json
{
  "error": "NOT_FOUND",
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "INTERNAL_ERROR",
  "message": "An unexpected error occurred"
}
```

---

## Data Types Reference

### ModuleStatus
```typescript
type ModuleStatus = 'pending' | 'in_progress' | 'complete' | 'overdue';
```

### TrainingModule
```typescript
interface TrainingModule {
  id: string;
  title: string;
  description: string;
  duration: string;
  status: ModuleStatus;
  progress: number; // 0-100
  dueDate?: string;
  category: string;
  thumbnail?: string;
  isDownloaded?: boolean;
  videoUrl?: string;
  questionsCount?: number;
}
```

### UserProfile
```typescript
interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  company: string;
  avatar?: string;
  completedModules: number;
  totalModules: number;
}
```

### Certificate
```typescript
interface Certificate {
  id: string;
  moduleId: string;
  moduleName: string;
  completedAt: string;
  expiresAt?: string;
}
```
