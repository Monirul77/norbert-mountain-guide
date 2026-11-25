/*
 * What the admin API is allowed to return, in two layers.
 *
 * LAYER 1 — the projections. Each `*Columns` object is handed straight to
 * Drizzle's `.select()`, so the columns not named here are never read out of
 * Postgres at all. That matters beyond tidiness: `waivers.pdf_bytes` is an
 * in-row BLOB, so a hundred-row list page built from `select()` would pull a
 * hundred signed PDFs into process memory on the way to a response that does
 * not mention them.
 *
 * LAYER 2 — the serializers. Each one names every field it returns and builds
 * a fresh object. A row is NEVER spread, so adding a column to the schema can
 * never silently add it to an API response.
 *
 * Columns that must never appear in any response, at either layer:
 *   waivers.medical_ciphertext / medical_iv / medical_tag / medical_key_id
 *     — decryption stays in the audited operator CLI; the portal shows only
 *       `medicalPresent`. See waiver.service.ts's `decryptWaiverMedical`.
 *   waivers.pdf_bytes
 *     — served as a file by its own endpoint, never inlined in JSON.
 *
 * `submission_ip` and `user_agent` are personal data. They appear in detail
 * views, where the operator has asked for one specific record, and never in a
 * list, which would spray them across every row of a table.
 */
import {
  auditLog,
  feedbackSubmissions,
  registrations,
  skillAssessments,
  waivers,
} from "../../db/schema.js";

/* ------------------------------------------------------------ shared ---- */

/** Delivery bookkeeping, identical on all four submission tables. */
type EmailRow = {
  notificationSentAt: string | null;
  autoresponseSentAt: string | null;
  emailError: string | null;
};

function emailStatus(row: EmailRow) {
  return {
    notificationSentAt: row.notificationSentAt,
    autoresponseSentAt: row.autoresponseSentAt,
    emailError: row.emailError,
  };
}

/** Where the submission came from. Detail views only — see this file's header. */
type OriginRow = { submissionIp: string | null; userAgent: string | null };

function origin(row: OriginRow) {
  return { submissionIp: row.submissionIp, userAgent: row.userAgent };
}

/* ----------------------------------------------------- registrations ---- */

export const registrationListColumns = {
  id: registrations.id,
  createdAt: registrations.createdAt,
  name: registrations.name,
  email: registrations.email,
  phone: registrations.phone,
  expedition: registrations.expedition,
  preferredDates: registrations.preferredDates,
  groupSize: registrations.groupSize,
  experienceLevel: registrations.experienceLevel,
  contactConsent: registrations.contactConsent,
  notificationSentAt: registrations.notificationSentAt,
  autoresponseSentAt: registrations.autoresponseSentAt,
  emailError: registrations.emailError,
};

export const registrationDetailColumns = {
  ...registrationListColumns,
  message: registrations.message,
  submissionIp: registrations.submissionIp,
  userAgent: registrations.userAgent,
};

type RegistrationListRow = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string | null;
  expedition: string | null;
  preferredDates: string | null;
  groupSize: string | null;
  experienceLevel: string | null;
  contactConsent: boolean;
} & EmailRow;

export function toRegistrationListItem(row: RegistrationListRow) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    name: row.name,
    email: row.email,
    phone: row.phone,
    expedition: row.expedition,
    preferredDates: row.preferredDates,
    groupSize: row.groupSize,
    experienceLevel: row.experienceLevel,
    contactConsent: row.contactConsent,
    emailStatus: emailStatus(row),
  };
}

export function toRegistrationDetail(
  row: RegistrationListRow & { message: string | null } & OriginRow,
) {
  return {
    ...toRegistrationListItem(row),
    message: row.message,
    origin: origin(row),
  };
}

/* ---------------------------------------------------------- feedback ---- */

export const feedbackListColumns = {
  id: feedbackSubmissions.id,
  createdAt: feedbackSubmissions.createdAt,
  name: feedbackSubmissions.name,
  email: feedbackSubmissions.email,
  expedition: feedbackSubmissions.expedition,
  rating: feedbackSubmissions.rating,
  recommend: feedbackSubmissions.recommend,
  testimonialConsent: feedbackSubmissions.testimonialConsent,
  published: feedbackSubmissions.published,
  notificationSentAt: feedbackSubmissions.notificationSentAt,
  autoresponseSentAt: feedbackSubmissions.autoresponseSentAt,
  emailError: feedbackSubmissions.emailError,
};

export const feedbackDetailColumns = {
  ...feedbackListColumns,
  positives: feedbackSubmissions.positives,
  improvements: feedbackSubmissions.improvements,
  submissionIp: feedbackSubmissions.submissionIp,
  userAgent: feedbackSubmissions.userAgent,
};

type FeedbackListRow = {
  id: string;
  createdAt: string;
  name: string | null;
  email: string | null;
  expedition: string | null;
  rating: string | null;
  recommend: string | null;
  testimonialConsent: boolean;
  published: boolean;
} & EmailRow;

export function toFeedbackListItem(row: FeedbackListRow) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    name: row.name,
    email: row.email,
    expedition: row.expedition,
    rating: row.rating,
    recommend: row.recommend,
    testimonialConsent: row.testimonialConsent,
    published: row.published,
    emailStatus: emailStatus(row),
  };
}

export function toFeedbackDetail(
  row: FeedbackListRow & { positives: string | null; improvements: string | null } & OriginRow,
) {
  return {
    ...toFeedbackListItem(row),
    positives: row.positives,
    improvements: row.improvements,
    origin: origin(row),
  };
}

/* ------------------------------------------------- skill assessments ---- */

export const skillAssessmentListColumns = {
  id: skillAssessments.id,
  createdAt: skillAssessments.createdAt,
  name: skillAssessments.name,
  email: skillAssessments.email,
  ability: skillAssessments.ability,
  yearsExperience: skillAssessments.yearsExperience,
  avalancheTraining: skillAssessments.avalancheTraining,
  maxElevation: skillAssessments.maxElevation,
  fitness: skillAssessments.fitness,
  notificationSentAt: skillAssessments.notificationSentAt,
  autoresponseSentAt: skillAssessments.autoresponseSentAt,
  emailError: skillAssessments.emailError,
};

export const skillAssessmentDetailColumns = {
  ...skillAssessmentListColumns,
  skills: skillAssessments.skills,
  skillsLabels: skillAssessments.skillsLabels,
  notes: skillAssessments.notes,
  submissionIp: skillAssessments.submissionIp,
  userAgent: skillAssessments.userAgent,
};

type SkillAssessmentListRow = {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  ability: string | null;
  yearsExperience: string | null;
  avalancheTraining: string | null;
  maxElevation: string | null;
  fitness: string | null;
} & EmailRow;

export function toSkillAssessmentListItem(row: SkillAssessmentListRow) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    name: row.name,
    email: row.email,
    ability: row.ability,
    yearsExperience: row.yearsExperience,
    avalancheTraining: row.avalancheTraining,
    maxElevation: row.maxElevation,
    fitness: row.fitness,
    emailStatus: emailStatus(row),
  };
}

export function toSkillAssessmentDetail(
  row: SkillAssessmentListRow & {
    skills: boolean[];
    skillsLabels: string[];
    notes: string | null;
  } & OriginRow,
) {
  return {
    ...toSkillAssessmentListItem(row),
    /*
     * Paired deliberately: `skillsLabels` is the wording as it stood when the
     * form was submitted, so a UI that rendered `skills` against today's
     * labels would mislabel every historical record.
     */
    skills: row.skills.map((checked, index) => ({
      label: row.skillsLabels[index] ?? `Skill ${index + 1}`,
      checked,
    })),
    notes: row.notes,
    origin: origin(row),
  };
}

/* ----------------------------------------------------------- waivers ---- */

export const waiverListColumns = {
  id: waivers.id,
  createdAt: waivers.createdAt,
  signedAt: waivers.signedAt,
  signedOn: waivers.signedOn,
  participantName: waivers.participantName,
  documentVersion: waivers.documentVersion,
  medicalPresent: waivers.medicalPresent,
  retentionUntil: waivers.retentionUntil,
  erasedAt: waivers.erasedAt,
  notificationSentAt: waivers.notificationSentAt,
  autoresponseSentAt: waivers.autoresponseSentAt,
  emailError: waivers.emailError,
};

export const waiverDetailColumns = {
  ...waiverListColumns,
  dateOfBirth: waivers.dateOfBirth,
  emergencyContactName: waivers.emergencyContactName,
  emergencyContactPhone: waivers.emergencyContactPhone,
  acknowledgements: waivers.acknowledgements,
  acknowledgementTexts: waivers.acknowledgementTexts,
  signatureTyped: waivers.signatureTyped,
  recordHash: waivers.recordHash,
  pdfSha256: waivers.pdfSha256,
  erasureRequestedAt: waivers.erasureRequestedAt,
  submissionIp: waivers.submissionIp,
  userAgent: waivers.userAgent,
};

type WaiverListRow = {
  id: string;
  createdAt: string;
  signedAt: string;
  signedOn: string;
  participantName: string;
  documentVersion: string;
  medicalPresent: boolean;
  retentionUntil: string;
  erasedAt: string | null;
} & EmailRow;

export function toWaiverListItem(row: WaiverListRow) {
  return {
    id: row.id,
    createdAt: row.createdAt,
    signedAt: row.signedAt,
    signedOn: row.signedOn,
    participantName: row.participantName,
    documentVersion: row.documentVersion,
    /*
     * A boolean, and only ever a boolean. The notes themselves are AES-256-GCM
     * at rest and are decryptable only by the operator CLI, which writes an
     * audit row for every read — see src/scripts/read-waiver-medical.ts.
     */
    medicalPresent: row.medicalPresent,
    retentionUntil: row.retentionUntil,
    erasedAt: row.erasedAt,
    emailStatus: emailStatus(row),
  };
}

export function toWaiverDetail(
  row: WaiverListRow & {
    dateOfBirth: string | null;
    emergencyContactName: string;
    emergencyContactPhone: string;
    acknowledgements: boolean[];
    acknowledgementTexts: string[];
    signatureTyped: string;
    recordHash: string;
    pdfSha256: string;
    erasureRequestedAt: string | null;
  } & { submissionIp: string; userAgent: string },
) {
  return {
    ...toWaiverListItem(row),
    dateOfBirth: row.dateOfBirth,
    emergencyContact: {
      name: row.emergencyContactName,
      phone: row.emergencyContactPhone,
    },
    /* Same pairing as the skill assessment: consent is to the exact wording. */
    acknowledgements: row.acknowledgements.map((accepted, index) => ({
      text: row.acknowledgementTexts[index] ?? `Acknowledgement ${index + 1}`,
      accepted,
    })),
    signatureTyped: row.signatureTyped,
    recordHash: row.recordHash,
    pdfSha256: row.pdfSha256,
    erasureRequestedAt: row.erasureRequestedAt,
    origin: { submissionIp: row.submissionIp, userAgent: row.userAgent },
  };
}

/* --------------------------------------------------------- audit log ---- */

export const auditListColumns = {
  id: auditLog.id,
  at: auditLog.at,
  tableName: auditLog.tableName,
  recordId: auditLog.recordId,
  action: auditLog.action,
  actor: auditLog.actor,
  reason: auditLog.reason,
};

export function toAuditListItem(row: {
  id: string;
  at: string;
  tableName: string;
  recordId: string;
  action: string;
  actor: string;
  reason: string | null;
}) {
  return {
    id: row.id,
    at: row.at,
    tableName: row.tableName,
    recordId: row.recordId,
    action: row.action,
    actor: row.actor,
    reason: row.reason,
  };
}

/**
 * Every column name that must never appear in an admin response, for the test
 * that sweeps real responses looking for them. Kept here, next to the
 * projections, so the two cannot drift apart unnoticed.
 */
export const FORBIDDEN_RESPONSE_KEYS = [
  "medicalCiphertext",
  "medical_ciphertext",
  "medicalIv",
  "medical_iv",
  "medicalTag",
  "medical_tag",
  "medicalKeyId",
  "medical_key_id",
  "pdfBytes",
  "pdf_bytes",
] as const;
