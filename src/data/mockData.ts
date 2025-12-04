import { TrainingModule, UserProfile, Certificate } from '@/types/training';

export const mockUser: UserProfile = {
  id: '1',
  name: 'Maria Rodriguez',
  email: 'maria.r@example.com',
  phone: '+1 (555) 123-4567',
  role: 'Equipment Operator',
  company: 'BuildRight Construction',
  completedModules: 12,
  totalModules: 18,
};

export const mockModules: TrainingModule[] = [
  {
    id: '1',
    title: 'Crane Operations - Model XL2000',
    description: 'Safety procedures and operational guidelines for the XL2000 crane model.',
    duration: '4 min',
    status: 'pending',
    progress: 0,
    dueDate: '2024-12-10',
    category: 'Heavy Equipment',
    isDownloaded: true,
    questionsCount: 5,
  },
  {
    id: '2',
    title: 'Fall Protection Fundamentals',
    description: 'Essential fall protection techniques and equipment usage for working at heights.',
    duration: '6 min',
    status: 'in_progress',
    progress: 65,
    dueDate: '2024-12-15',
    category: 'Personal Safety',
    isDownloaded: true,
    questionsCount: 8,
  },
  {
    id: '3',
    title: 'Hazardous Materials Handling',
    description: 'Proper procedures for identifying, handling, and disposing of hazardous materials.',
    duration: '8 min',
    status: 'overdue',
    progress: 0,
    dueDate: '2024-11-30',
    category: 'Hazmat',
    isDownloaded: false,
    questionsCount: 10,
  },
  {
    id: '4',
    title: 'Emergency Evacuation Procedures',
    description: 'Site-specific emergency response and evacuation protocols.',
    duration: '3 min',
    status: 'complete',
    progress: 100,
    category: 'Emergency Response',
    isDownloaded: true,
    questionsCount: 4,
  },
  {
    id: '5',
    title: 'Scaffolding Safety',
    description: 'Safe assembly, inspection, and use of scaffolding systems.',
    duration: '7 min',
    status: 'pending',
    progress: 0,
    dueDate: '2024-12-20',
    category: 'Construction',
    isDownloaded: false,
    questionsCount: 6,
  },
  {
    id: '6',
    title: 'Electrical Safety Basics',
    description: 'Recognizing electrical hazards and safe work practices around electrical systems.',
    duration: '5 min',
    status: 'complete',
    progress: 100,
    category: 'Electrical',
    isDownloaded: true,
    questionsCount: 5,
  },
];

export const mockCertificates: Certificate[] = [
  {
    id: 'cert-1',
    moduleId: '4',
    moduleName: 'Emergency Evacuation Procedures',
    completedAt: '2024-11-15',
    expiresAt: '2025-11-15',
  },
  {
    id: 'cert-2',
    moduleId: '6',
    moduleName: 'Electrical Safety Basics',
    completedAt: '2024-10-20',
    expiresAt: '2025-10-20',
  },
];

export const safetyReferences = [
  {
    id: 'ref-1',
    title: 'Emergency Shutdown Procedures',
    category: 'Emergency',
    icon: '🚨',
  },
  {
    id: 'ref-2',
    title: 'First Aid Basics',
    category: 'Medical',
    icon: '🏥',
  },
  {
    id: 'ref-3',
    title: 'Fire Extinguisher Usage',
    category: 'Fire Safety',
    icon: '🧯',
  },
  {
    id: 'ref-4',
    title: 'PPE Requirements',
    category: 'Equipment',
    icon: '🦺',
  },
];
