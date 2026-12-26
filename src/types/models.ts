import type { Timestamp } from 'firebase/firestore';

export type ThemeMode = 'light' | 'dark';

export enum InquiryStatus {
  NEW = 'NEW',
  UNDER_REVIEW = 'UNDER REVIEW',
  ACCEPTED = 'ACCEPTED',
  IN_PROGRESS = 'IN PROGRESS',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export const INQUIRY_STATUS_OPTIONS: InquiryStatus[] = [
  InquiryStatus.NEW,
  InquiryStatus.UNDER_REVIEW,
  InquiryStatus.ACCEPTED,
  InquiryStatus.IN_PROGRESS,
  InquiryStatus.COMPLETED,
  InquiryStatus.REJECTED,
  InquiryStatus.CANCELLED,
];

export const SERVICE_CATEGORIES = [
  'Full-Stack Web Development',
  'E-Commerce Development',
  'Business Websites & Digital Solutions',
  'Other / Custom Requirements',
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export type ServiceVisualType = 'fullstack' | 'ecommerce' | 'business';
export type ProjectVisualType = 'ethikko' | 'csl' | 'emberon' | 'custom';
export type ProjectStatus = 'CONCEPT' | 'PROTOTYPE' | 'IN DEVELOPMENT' | 'DEPLOYED';

export const PROJECT_STATUS_OPTIONS: ProjectStatus[] = [
  'CONCEPT',
  'PROTOTYPE',
  'IN DEVELOPMENT',
  'DEPLOYED',
];

export const FIELD_LIMITS = {
  serviceTitleMax: 120,
  serviceSlugMax: 64,
  serviceDescriptionMax: 1000,
  serviceFeaturesMax: 20,
  serviceFeatureItemMax: 140,
  projectTitleMax: 120,
  projectDescriptionMax: 1600,
  projectCategoryMax: 80,
  projectTechnologiesMax: 16,
  projectTechItemMax: 60,
  urlMax: 300,
  coverImageUrlMax: 500,
  clientNameMax: 120,
  emailMax: 160,
  phoneMax: 40,
  businessNameMax: 120,
  inquiryProjectTitleMax: 160,
  inquiryDescriptionMax: 3000,
  inquiryRequirementsMax: 2000,
  estimatedBudgetMax: 80,
  timeframeMax: 80,
  additionalInfoMax: 1500,
  noteMax: 2000,
  notificationTitleMax: 140,
  notificationMessageMax: 600,
  auditActionMax: 120,
  auditTargetMax: 200,
  auditDetailsMax: 600,
  heroHeadlineMax: 160,
  heroDescriptionMax: 600,
  aboutTitleMax: 160,
  aboutDescriptionMax: 1200,
} as const;

export const PATTERNS = {
  slug: /^[a-z0-9-]+$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  inquiryNumber: /^NEX-[0-9]{4}-[A-Z0-9]{4,10}$/,
  safeUrl: /^https?:\/\/[^\s]+$/,
} as const;

export interface ServiceRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  features: string[];
  visualType: ServiceVisualType;
  displayOrder: number;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProjectRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  status: ProjectStatus;
  technologies: string[];
  projectUrl?: string;
  visualType: ProjectVisualType;
  coverImageUrl?: string;
  featured: boolean;
  published: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SiteContentRecord {
  id?: string;
  heroHeadline: string;
  heroDescription: string;
  aboutTitle: string;
  aboutDescription: string;
  contactEmail?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  updatedAt?: Timestamp | null;
}

export interface InquiryRecord {
  id: string;
  inquiryNumber: string;
  clientName: string;
  email: string;
  phone?: string;
  businessName?: string;
  serviceCategory: ServiceCategory;
  projectTitle: string;
  projectDescription: string;
  requirements: string;
  estimatedBudget?: string;
  timeframe?: string;
  additionalInfo?: string;
  status: InquiryStatus;
  archived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InquiryNoteRecord {
  id: string;
  inquiryId: string;
  note: string;
  entryType: 'NOTE' | 'COMMUNICATION';
  authorUid: string;
  createdAt?: Timestamp | null;
}

export interface ClientRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  businessName?: string;
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: 'NEW_INQUIRY' | 'STATUS_CHANGE' | 'ADMIN_ACTION' | 'SYSTEM';
  inquiryId?: string;
  isRead: boolean;
  createdAt?: Timestamp | null;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  actorEmail: string;
  actorUid: string;
  target: string;
  details?: string;
  createdAt?: Timestamp | null;
}

export function sanitizeHref(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (PATTERNS.safeUrl.test(trimmed)) return trimmed;
  return undefined;
}
