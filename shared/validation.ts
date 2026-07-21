import { z } from "zod";

export const ROLES = ["super_admin", "operations_admin", "program_manager", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const UNIVERSITY_STATUSES = ["active", "inactive", "onboarding"] as const;
export type UniversityStatus = (typeof UNIVERSITY_STATUSES)[number];

export const NOTE_TYPES = ["internal", "meeting", "remark"] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional().default(false),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(ROLES),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export const universityInputSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  state: z.string().min(1),
  district: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  campusAddress: z.string().optional().nullable(),
  universityType: z.string().optional().nullable(),
  universityRelationsId: z.string().optional().nullable(),
  programManagerId: z.string().uuid().optional().nullable(),
  status: z.enum(UNIVERSITY_STATUSES),
  logoUrl: z.string().optional().nullable(),
  campusTourLink: z.string().optional().nullable(),
  videoByte: z.string().optional().nullable(),
  galleryUrls: z.array(z.string()).optional(),
  infrastructureNotes: z.string().optional().nullable(),
});
export type UniversityInput = z.infer<typeof universityInputSchema>;

export const contactsInputSchema = z.object({
  spocName: z.string().optional().nullable(),
  spocEmail: z.string().optional().nullable(),
  spocPhone: z.string().optional().nullable(),
  opsContactName: z.string().optional().nullable(),
  opsContactEmail: z.string().optional().nullable(),
  opsContactPhone: z.string().optional().nullable(),
  academicContactName: z.string().optional().nullable(),
  academicContactEmail: z.string().optional().nullable(),
  academicContactPhone: z.string().optional().nullable(),
  financeContactName: z.string().optional().nullable(),
  financeContactEmail: z.string().optional().nullable(),
  financeContactPhone: z.string().optional().nullable(),
});
export type ContactsInput = z.infer<typeof contactsInputSchema>;

export const batchInputSchema = z.object({
  year: z.number().int().min(2000).max(2100),
  isActive: z.boolean().optional(),
  eligibility: z.string().optional().nullable(),
  courses: z.string().optional().nullable(),
  specializations: z.string().optional().nullable(),
  intakeMin: z.number().int().min(0).optional().nullable(),
  intakeMax: z.number().int().min(0).optional().nullable(),
  applicationProcess: z.string().optional().nullable(),
  admissionStatus: z.string().optional().nullable(),
  registrationFee: z.number().min(0).optional().nullable(),
  hostelFee: z.number().min(0).optional().nullable(),
  transportationFee: z.number().min(0).optional().nullable(),
  otherFees: z.number().min(0).optional().nullable(),
  scholarshipInfo: z.string().optional().nullable(),
  totalAcademicFees: z.number().min(0).optional().nullable(),
  tuitionFee: z.number().min(0).optional().nullable(),
  upskillingFees: z.number().min(0).optional().nullable(),
  firstSemesterFees: z.number().min(0).optional().nullable(),
  feeRelatedRemarks: z.string().optional().nullable(),
});
export type BatchInput = z.infer<typeof batchInputSchema>;

export const semesterFeeItemInputSchema = z.object({
  feeComponent: z.string().min(1),
  semesterNumber: z.number().int().min(1).max(20),
  amount: z.number().min(0),
});
export type SemesterFeeItemInput = z.infer<typeof semesterFeeItemInputSchema>;

export const feeMatrixCommitSchema = z.object({
  items: z.array(semesterFeeItemInputSchema),
});
export type FeeMatrixCommitInput = z.infer<typeof feeMatrixCommitSchema>;

export const noteInputSchema = z.object({
  type: z.enum(NOTE_TYPES),
  content: z.string().min(1),
  batchId: z.string().uuid().optional().nullable(),
});
export type NoteInput = z.infer<typeof noteInputSchema>;

export const lookupInputSchema = z.object({
  name: z.string().min(1),
});

export const importMappingSchema = z.record(z.string(), z.string().nullable());
export type ImportMapping = z.infer<typeof importMappingSchema>;

export const importCommitSchema = z.object({
  importId: z.string().uuid(),
  mapping: importMappingSchema,
});
