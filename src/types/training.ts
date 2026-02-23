export type ModuleStatus = 'pending' | 'in_progress' | 'complete' | 'overdue';
export type ContentType = 'video' | 'pdf' | 'form';

export type FormFieldType = 'text' | 'textarea' | 'select' | 'date' | 'number' | 'image_upload' | 'checkbox';

export interface FormFieldOption {
  label: string;
  value: string;
}

export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required?: boolean;
  options?: FormFieldOption[];
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  fields: FormField[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number; // index of correct option
}

export interface TrainingModule {
  id: string;
  title: string;
  description: string;
  duration: string;
  status: ModuleStatus;
  progress: number;
  dueDate?: string;
  category: string;
  thumbnail?: string;
  isDownloaded?: boolean;
  contentType: ContentType;
  videoUrl?: string;
  pdfUrl?: string;
  questionsCount?: number;
  questions?: QuizQuestion[];
  formSections?: FormSection[];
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
