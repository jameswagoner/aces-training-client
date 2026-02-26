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
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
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
  contentType: ContentType;
  questionsCount?: number;
  questions?: QuizQuestion[];
  formDefinition?: FormDefinition;
}

export interface UserProfile {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  role?: string;
  company?: string;
  avatar?: string;
  completedModules: number;
  totalModules: number;
  department?: { id: number; name: string } | null;
  employeeId?: string | null;
}

export interface Certificate {
  id: string;
  moduleId: string;
  moduleName: string;
  completedAt: string;
  expiresAt?: string;
}
