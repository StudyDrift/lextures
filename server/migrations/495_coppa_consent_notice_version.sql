-- Record which parental-consent notice a parent was shown when consent was given.
-- Expand-only: nullable column; existing rows (and non-direct consent methods) stay NULL.

ALTER TABLE compliance.coppa_consents
  ADD COLUMN IF NOT EXISTS notice_version TEXT;

COMMENT ON COLUMN compliance.coppa_consents.notice_version IS
  'Identifier of the parental-consent notice text shown to the parent when this consent was given (NULL for records created before the notice was versioned). consented_at is the time of agreement.';
