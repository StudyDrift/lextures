package coppa

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

// ManagedLearnerNoticeVersion identifies the parental-consent notice a parent is shown before
// an under-13 managed learner is created. It is stored on the consent record as evidence of
// what the parent saw.
//
// The notice text itself lives in the web client
// (clients/web/src/lib/managed-learner-consent-notice.ts). Whenever that text changes, bump
// this value and the client's copy together: the server only accepts consent given against the
// current version, so a client still showing an older notice cannot record consent.
const ManagedLearnerNoticeVersion = "managed-learner-2026-12-06"

// DirectConsentParams describes consent a signed-in parent gives in the product for a child
// account they are creating.
type DirectConsentParams struct {
	OrgID         uuid.UUID
	StudentID     uuid.UUID
	ParentEmail   string
	NoticeVersion string
	ConsentedAt   time.Time
}

// RecordDirectConsentTx inserts an approved consent record (method "direct") with the notice
// version the parent agreed to. AI features start disabled for the learner.
func RecordDirectConsentTx(ctx context.Context, tx pgx.Tx, p DirectConsentParams) error {
	version := strings.TrimSpace(p.NoticeVersion)
	if version == "" {
		return fmt.Errorf("coppa: notice version required for direct consent")
	}
	at := p.ConsentedAt
	if at.IsZero() {
		at = time.Now()
	}
	_, err := tx.Exec(ctx, `
INSERT INTO compliance.coppa_consents
  (org_id, student_id, parent_email, consent_method, consented_at, ai_features_enabled, notice_version)
VALUES ($1, $2, $3, $4, $5, FALSE, $6)`,
		p.OrgID, p.StudentID, strings.ToLower(strings.TrimSpace(p.ParentEmail)),
		string(ConsentMethodDirect), at.UTC(), version,
	)
	if err != nil {
		return fmt.Errorf("coppa: insert direct consent: %w", err)
	}
	return nil
}

// WithdrawConsentTx records that consent for a minor was withdrawn: for every approved consent
// record that has not already been withdrawn it inserts a revocation row pointing at it (records
// are append-only, see RevokeConsent) and marks the account's consent status revoked. It is a
// no-op for accounts that are not flagged as minors. Returns the number of revocation rows added.
func WithdrawConsentTx(ctx context.Context, tx pgx.Tx, studentID uuid.UUID, now time.Time) (int, error) {
	tag, err := tx.Exec(ctx, `
INSERT INTO compliance.coppa_consents
  (org_id, student_id, parent_email, consent_method, revoked_at, prior_record_id, notice_version)
SELECT c.org_id, c.student_id, c.parent_email, 'direct', $2::timestamptz, c.id, c.notice_version
  FROM compliance.coppa_consents c
 WHERE c.student_id = $1
   AND c.consented_at IS NOT NULL
   AND c.revoked_at IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM compliance.coppa_consents r
      WHERE r.prior_record_id = c.id AND r.revoked_at IS NOT NULL
   )`, studentID, now.UTC())
	if err != nil {
		return 0, fmt.Errorf("coppa: insert revocation: %w", err)
	}
	_, err = tx.Exec(ctx, `
UPDATE "user".users
   SET coppa_consent_status = 'revoked'
 WHERE id = $1 AND coppa_minor = TRUE`, studentID)
	if err != nil {
		return 0, fmt.Errorf("coppa: mark consent revoked: %w", err)
	}
	return int(tag.RowsAffected()), nil
}
