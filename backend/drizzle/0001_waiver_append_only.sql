-- Waiver immutability.
--
-- A signed waiver is a legal record, so once inserted it may never be deleted
-- and almost nothing about it may change. The protected columns are enumerated
-- explicitly below rather than diffed with to_jsonb(), so that adding a column
-- is a deliberate decision about whether it is legally material.
--
-- Deliberately mutable after insert:
--   notification_sent_at, autoresponse_sent_at, email_error
--     -> email delivery bookkeeping
--   medical_ciphertext, medical_iv, medical_tag, medical_key_id, medical_present
--     -> lets a GDPR erasure crypto-shred the health data, and lets a key
--        rotation re-wrap it, without touching anything legally material
--   erasure_requested_at, erased_at
--     -> the erasure trail itself
--
-- `IS DISTINCT FROM` is used rather than `<>` because it treats NULL
-- correctly: `NULL <> NULL` is NULL (falsy), which would let a column silently
-- change to or from NULL without tripping the guard. It is the Postgres
-- spelling of the `IS NOT` this guard used under SQLite.

CREATE FUNCTION waivers_block_delete() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'waivers are append-only: delete is not permitted';
END;
$$;

--> statement-breakpoint
CREATE TRIGGER waivers_block_delete
BEFORE DELETE ON waivers
FOR EACH ROW
EXECUTE FUNCTION waivers_block_delete();

--> statement-breakpoint
CREATE FUNCTION waivers_block_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'waivers are immutable: only email-status, medical and erasure columns may change';
END;
$$;

--> statement-breakpoint
CREATE TRIGGER waivers_block_update
BEFORE UPDATE ON waivers
FOR EACH ROW
WHEN (
     NEW.id                         IS DISTINCT FROM OLD.id
  OR NEW.created_at                 IS DISTINCT FROM OLD.created_at
  OR NEW.submission_ip              IS DISTINCT FROM OLD.submission_ip
  OR NEW.user_agent                 IS DISTINCT FROM OLD.user_agent
  OR NEW.participant_name           IS DISTINCT FROM OLD.participant_name
  OR NEW.date_of_birth              IS DISTINCT FROM OLD.date_of_birth
  OR NEW.emergency_contact_name     IS DISTINCT FROM OLD.emergency_contact_name
  OR NEW.emergency_contact_phone    IS DISTINCT FROM OLD.emergency_contact_phone
  OR NEW.acknowledgements           IS DISTINCT FROM OLD.acknowledgements
  OR NEW.acknowledgement_texts      IS DISTINCT FROM OLD.acknowledgement_texts
  OR NEW.signature_typed            IS DISTINCT FROM OLD.signature_typed
  OR NEW.signed_on                  IS DISTINCT FROM OLD.signed_on
  OR NEW.signed_at                  IS DISTINCT FROM OLD.signed_at
  OR NEW.document_version           IS DISTINCT FROM OLD.document_version
  OR NEW.record_hash                IS DISTINCT FROM OLD.record_hash
  OR NEW.pdf_sha256                 IS DISTINCT FROM OLD.pdf_sha256
  OR NEW.pdf_bytes                  IS DISTINCT FROM OLD.pdf_bytes
  OR NEW.retention_until            IS DISTINCT FROM OLD.retention_until
)
EXECUTE FUNCTION waivers_block_update();

--> statement-breakpoint
-- The audit trail is append-only for the same reason: a deletable log is not
-- evidence of anything.
CREATE FUNCTION audit_log_block_delete() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: delete is not permitted';
END;
$$;

--> statement-breakpoint
CREATE TRIGGER audit_log_block_delete
BEFORE DELETE ON audit_log
FOR EACH ROW
EXECUTE FUNCTION audit_log_block_delete();

--> statement-breakpoint
CREATE FUNCTION audit_log_block_update() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only: update is not permitted';
END;
$$;

--> statement-breakpoint
CREATE TRIGGER audit_log_block_update
BEFORE UPDATE ON audit_log
FOR EACH ROW
EXECUTE FUNCTION audit_log_block_update();
