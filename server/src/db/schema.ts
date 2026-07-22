import { relations, sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  integer,
  numeric,
  timestamp,
  json,
  pgEnum,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", [
  "super_admin",
  "operations_admin",
  "program_manager",
  "viewer",
]);

export const universityStatusEnum = pgEnum("university_status", [
  "active",
  "inactive",
  "closed",
]);

export const noteTypeEnum = pgEnum("note_type", ["internal", "meeting", "remark"]);

export const importStatusEnum = pgEnum("import_status", [
  "pending",
  "completed",
  "failed",
]);

// connect-pg-simple's expected table shape — created here so we control migrations
// and can pass createTableIfMissing: false to the session store.
export const session = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire", { mode: "date" }).notNull(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("viewer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const states = pgTable("states", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

export const programs = pgTable("programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

export const universityTypes = pgTable("university_types", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
});

export const universities = pgTable("universities", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  state: text("state").notNull(),
  district: text("district"),
  location: text("location"),
  website: text("website"),
  campusAddress: text("campus_address"),
  universityType: text("university_type"),
  universityRelationsId: text("university_relations_id"),
  programManagerId: uuid("program_manager_id").references(() => users.id, {
    onDelete: "set null",
  }),
  status: universityStatusEnum("status").notNull().default("active"),
  logoUrl: text("logo_url"),
  campusTourLink: text("campus_tour_link"),
  videoByte: text("video_byte"),
  galleryUrls: json("gallery_urls").$type<string[]>().notNull().default(sql`'[]'::json`),
  infrastructureNotes: text("infrastructure_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: uuid("university_id")
    .notNull()
    .unique()
    .references(() => universities.id, { onDelete: "cascade" }),
  spocName: text("spoc_name"),
  spocEmail: text("spoc_email"),
  spocPhone: text("spoc_phone"),
  opsContactName: text("ops_contact_name"),
  opsContactEmail: text("ops_contact_email"),
  opsContactPhone: text("ops_contact_phone"),
  academicContactName: text("academic_contact_name"),
  academicContactEmail: text("academic_contact_email"),
  academicContactPhone: text("academic_contact_phone"),
  financeContactName: text("finance_contact_name"),
  financeContactEmail: text("finance_contact_email"),
  financeContactPhone: text("finance_contact_phone"),
});

export const batches = pgTable("batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: uuid("university_id")
    .notNull()
    .references(() => universities.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  eligibility: text("eligibility"),
  courses: text("courses"),
  specializations: text("specializations"),
  intakeMin: integer("intake_min"),
  intakeMax: integer("intake_max"),
  applicationProcess: text("application_process"),
  registrationFee: numeric("registration_fee"),
  hostelFee: numeric("hostel_fee"),
  transportationFee: numeric("transportation_fee"),
  otherFees: numeric("other_fees"),
  scholarshipInfo: text("scholarship_info"),
  totalAcademicFees: numeric("total_academic_fees"),
  tuitionFee: numeric("tuition_fee"),
  upskillingFees: numeric("upskilling_fees"),
  firstSemesterFees: numeric("first_semester_fees"),
  feeRelatedRemarks: text("fee_related_remarks"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Tuition fee breakdown as a component x semester matrix (e.g. "Tuition +
// Upskilling Fee" for Semester 1..N) — component labels are free text since
// they vary per university, not a fixed enum.
export const semesterFeeItems = pgTable("semester_fee_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id")
    .notNull()
    .references(() => batches.id, { onDelete: "cascade" }),
  feeComponent: text("fee_component").notNull(),
  semesterNumber: integer("semester_number").notNull(),
  amount: numeric("amount").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: uuid("university_id")
    .notNull()
    .references(() => universities.id, { onDelete: "cascade" }),
  batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
  // null/"general" = shown in the generic Documents tab; "admission_process"
  // = shown inline in the Admission Process tab instead.
  category: text("category"),
  name: text("name").notNull(),
  filePath: text("file_path").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  version: integer("version").notNull().default(1),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const notes = pgTable("notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: uuid("university_id")
    .notNull()
    .references(() => universities.id, { onDelete: "cascade" }),
  batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
  type: noteTypeEnum("type").notNull().default("internal"),
  content: text("content").notNull(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLog = pgTable("activity_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  universityId: uuid("university_id")
    .notNull()
    .references(() => universities.id, { onDelete: "cascade" }),
  action: text("action").notNull(),
  field: text("field"),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const excelImports = pgTable("excel_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  fileName: text("file_name").notNull(),
  // The parsed sheet, captured once at preview time — serverless functions
  // have no shared/persistent disk, so commit can't re-read the original
  // file later; it reads this instead.
  parsedRows: json("parsed_rows").$type<Record<string, string | number | null>[]>().notNull().default(sql`'[]'::json`),
  status: importStatusEnum("status").notNull().default("pending"),
  rowsProcessed: integer("rows_processed").notNull().default(0),
  rowsFailed: integer("rows_failed").notNull().default(0),
  errorLog: json("error_log").$type<string[]>().notNull().default(sql`'[]'::json`),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  managedUniversities: many(universities),
}));

export const universitiesRelations = relations(universities, ({ one, many }) => ({
  programManager: one(users, {
    fields: [universities.programManagerId],
    references: [users.id],
  }),
  contacts: one(contacts, {
    fields: [universities.id],
    references: [contacts.universityId],
  }),
  batches: many(batches),
  documents: many(documents),
  notes: many(notes),
  activityLog: many(activityLog),
}));

export const batchesRelations = relations(batches, ({ one, many }) => ({
  university: one(universities, {
    fields: [batches.universityId],
    references: [universities.id],
  }),
  semesterFeeItems: many(semesterFeeItems),
}));

export const semesterFeeItemsRelations = relations(semesterFeeItems, ({ one }) => ({
  batch: one(batches, {
    fields: [semesterFeeItems.batchId],
    references: [batches.id],
  }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  university: one(universities, {
    fields: [documents.universityId],
    references: [universities.id],
  }),
  batch: one(batches, {
    fields: [documents.batchId],
    references: [batches.id],
  }),
  uploader: one(users, {
    fields: [documents.uploadedBy],
    references: [users.id],
  }),
}));

export const notesRelations = relations(notes, ({ one }) => ({
  university: one(universities, {
    fields: [notes.universityId],
    references: [universities.id],
  }),
  batch: one(batches, {
    fields: [notes.batchId],
    references: [batches.id],
  }),
  author: one(users, {
    fields: [notes.createdBy],
    references: [users.id],
  }),
}));

export const activityLogRelations = relations(activityLog, ({ one }) => ({
  university: one(universities, {
    fields: [activityLog.universityId],
    references: [universities.id],
  }),
  user: one(users, {
    fields: [activityLog.userId],
    references: [users.id],
  }),
}));

export const contactsRelations = relations(contacts, ({ one }) => ({
  university: one(universities, {
    fields: [contacts.universityId],
    references: [universities.id],
  }),
}));
