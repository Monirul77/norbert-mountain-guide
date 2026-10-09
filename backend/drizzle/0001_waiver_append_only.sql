-- Waiver immutability.
--
-- A signed waiver is a legal record, so once inserted it may never be deleted
-- and almost nothing about it may change. SQLite has no row-level JSON diff
-- (no to_jsonb), so the protected columns are enumerated explicitly below.
--
-- Deliberately mutable after insert:
--   notification_sent_at, autoresponse_sent_at, email_error
--     -> email delivery bookkeeping (Phase 3)
--   medical_ciphertext, medical_iv, medical_tag, medical_key_id, medical_present
--     -> lets a GDPR erasure crypto-shred the health data, and lets a key
--        rotation re-wrap it, without touching anything legally material
--   erasure_requested_at, erased_at
--     -> the erasure trail itself
--
-- `IS NOT` is used rather than `<>` because it treats NULL correctly: in
-- SQLite `NULL <> NULL` is NULL (falsy), which would let a column silently
-- change to or from NULL without tripping the guard.

CREATE TRIGGER waivers_block_delete
BEFORE DELETE ON waivers
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'waivers are append-only: delete is not permitted');
END;

--> statement-breakpoint
CREATE TRIGGER waivers_block_update
BEFORE UPDATE ON waivers
FOR EACH ROW
WHEN (
     NEW.id                         IS NOT OLD.id
  OR NEW.created_at                 IS NOT OLD.created_at
  OR NEW.submission_ip              IS NOT OLD.submission_ip
  OR NEW.user_agent                 IS NOT OLD.user_agent
  OR NEW.participant_name           IS NOT OLD.participant_name
  OR NEW.date_of_birth              IS NOT OLD.date_of_birth
  OR NEW.emergency_contact_name     IS NOT OLD.emergency_contact_name
  OR NEW.emergency_contact_phone    IS NOT OLD.emergency_contact_phone
  OR NEW.acknowledgements           IS NOT OLD.acknowledgements
  OR NEW.acknowledgement_texts      IS NOT OLD.acknowledgement_texts
  OR NEW.signature_typed            IS NOT OLD.signature_typed
  OR NEW.signed_on                  IS NOT OLD.signed_on
  OR NEW.signed_at                  IS NOT OLD.signed_at
  OR NEW.document_version           IS NOT OLD.document_version
  OR NEW.record_hash                IS NOT OLD.record_hash
  OR NEW.pdf_sha256                 IS NOT OLD.pdf_sha256
  OR NEW.pdf_bytes                  IS NOT OLD.pdf_bytes
  OR NEW.retention_until            IS NOT OLD.retention_until
)
BEGIN
  SELECT RAISE(ABORT, 'waivers are immutable: only email-status, medical and erasure columns may change');
END;

--> statement-breakpoint
-- The audit trail is append-only for the same reason: a deletable log is not
-- evidence of anything.
CREATE TRIGGER audit_log_block_delete
BEFORE DELETE ON audit_log
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'audit_log is append-only: delete is not permitted');
END;

--> statement-breakpoint
CREATE TRIGGER audit_log_block_update
BEFORE UPDATE ON audit_log
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'audit_log is append-only: update is not permitted');
END;
