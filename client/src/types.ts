import type { Role, UniversityStatus, NoteType } from "@shared/validation";

export interface UniversityListItem {
  id: string;
  name: string;
  code: string;
  state: string;
  status: UniversityStatus;
  logoUrl: string | null;
  programManagerId: string | null;
  programManagerName: string | null;
  updatedAt: string;
}

export interface Batch {
  id: string;
  universityId: string;
  year: number;
  isActive: boolean;
  eligibility: string | null;
  courses: string | null;
  specializations: string | null;
  intakeMin: number | null;
  intakeMax: number | null;
  applicationProcess: string | null;
  admissionStatus: string | null;
  registrationFee: string | null;
  hostelFee: string | null;
  transportationFee: string | null;
  otherFees: string | null;
  scholarshipInfo: string | null;
  totalAcademicFees: string | null;
  tuitionFee: string | null;
  upskillingFees: string | null;
  firstSemesterFees: string | null;
  feeRelatedRemarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SemesterFeeItem {
  id: string;
  batchId: string;
  feeComponent: string;
  semesterNumber: number;
  amount: string;
  createdAt: string;
}

export interface FeeMatrixPreview {
  universityNameGuess: string | null;
  semesters: number[];
  rows: { feeComponent: string; amounts: Record<number, number> }[];
}

export interface Contacts {
  id: string;
  universityId: string;
  spocName: string | null;
  spocEmail: string | null;
  spocPhone: string | null;
  opsContactName: string | null;
  opsContactEmail: string | null;
  opsContactPhone: string | null;
  academicContactName: string | null;
  academicContactEmail: string | null;
  academicContactPhone: string | null;
  financeContactName: string | null;
  financeContactEmail: string | null;
  financeContactPhone: string | null;
}

export interface UniversityDetail {
  id: string;
  name: string;
  code: string;
  state: string;
  district: string | null;
  location: string | null;
  website: string | null;
  campusAddress: string | null;
  universityType: string | null;
  universityRelationsId: string | null;
  programManagerId: string | null;
  status: UniversityStatus;
  logoUrl: string | null;
  campusTourLink: string | null;
  videoByte: string | null;
  galleryUrls: string[];
  infrastructureNotes: string | null;
  createdAt: string;
  updatedAt: string;
  contacts: Contacts | null;
  batchYears: number[];
  selectedBatch: Batch | null;
  semesterFeeItems: SemesterFeeItem[];
}

export interface DocumentItem {
  id: string;
  universityId: string;
  batchId: string | null;
  name: string;
  fileType: string;
  fileSize: number;
  version: number;
  uploadedBy: string | null;
  uploadedAt: string;
}

export interface NoteItem {
  id: string;
  type: NoteType;
  content: string;
  createdAt: string;
  batchId: string | null;
  authorName: string | null;
}

export interface ActivityEntry {
  id: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
  userName: string | null;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Lookup {
  id: string;
  name: string;
}

export interface DashboardStats {
  totalUniversities: number;
  totalStates: number;
  totalBatches: number;
  documentsUploaded: number;
  pendingUpdates: number;
}

export interface RecentUniversity {
  id: string;
  name: string;
  state: string;
  status: UniversityStatus;
  updatedAt: string;
}

export interface ImportPreview {
  importId: string;
  headers: string[];
  mapping: Record<string, string | null>;
  preview: Record<string, string | number | null>[];
  totalRows: number;
  canonicalFields: { key: string; label: string; target: "university" | "batch" }[];
}

export interface ImportRecord {
  id: string;
  fileName: string;
  status: "pending" | "completed" | "failed";
  rowsProcessed: number;
  rowsFailed: number;
  errorLog: string[];
  createdAt: string;
}

export interface BatchListItem {
  id: string;
  universityId: string;
  universityName: string | null;
  year: number;
  isActive: boolean;
  admissionStatus: string | null;
}
