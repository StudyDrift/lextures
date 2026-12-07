-- Companion to: 495_coppa_consent_notice_version.sql

ALTER TABLE compliance.coppa_consents
  DROP COLUMN IF EXISTS notice_version;
