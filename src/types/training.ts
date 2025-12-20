export type ModuleStatus = 'pending' | 'in_progress' | 'complete' | 'overdue';
export type ContentType = 'video' | 'pdf';

export interface TrainingModule {
  id: string;
  title: string;
  description: string;
  duration: string; // e.g., "4 min" for videos, "5 min read" for PDFs
  status: ModuleStatus;
  progress: number; // 0-100
  dueDate?: string;
  category: string;
  thumbnail?: string;
  isDownloaded?: boolean;
  contentType: ContentType;
  videoUrl?: string;
  pdfUrl?: string;
  questionsCount?: number;
}

export interface UserProfile {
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

export interface Certificate {
  id: string;
  moduleId: string;
  moduleName: string;
  completedAt: string;
  expiresAt?: string;
}
