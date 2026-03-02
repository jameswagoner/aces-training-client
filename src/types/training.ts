export type ModuleStatus = 'pending' | 'in_progress' | 'complete' | 'overdue';
export type ContentType = 'video' | 'pdf' | 'form';

export type FormFieldType = 'section' | 'text' | 'textarea' | 'select' | 'date' | 'number' | 'image' | 'checkbox' | 'toggle' | 'radio';

export interface FormField {
  field_key: string;
  type: FormFieldType;
  label: string;
  required: boolean;
  options: string[] | null;
  placeholder: string | null;
  description: string | null;
  position: number;
}

export interface FormDefinition {
  formType: string;
  formId: string;
  formTitle: string;
  schemaVersion: string;
  fields: FormField[];
  submission: any | null;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface ModuleStep {
  id: string;
  title: string;
  contentType: ContentType;
  duration?: string;
  videoUrl?: string;
  pdfUrl?: string;
  formDefinition?: FormDefinition;
  questions?: QuizQuestion[];
  order: number;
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
  formDefinition?: FormDefinition;
  steps?: ModuleStep[];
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
