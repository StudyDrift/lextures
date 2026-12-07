package managedlearners

import (
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/lextures/lextures/server/internal/auth"
	"github.com/lextures/lextures/server/internal/repos/user"
	"github.com/lextures/lextures/server/internal/service/coppa"
)

func TestCreate_Under13ConsentRules_Pg(t *testing.T) {
	ctx, pool := familyTestPool(t)

	stamp := time.Now().Format("20060102150405.000000")
	ph, err := auth.HashPassword("longpassword0")
	if err != nil {
		t.Fatal(err)
	}
	parentRow, err := user.InsertUser(ctx, pool, "ml-consent-"+stamp+"@e.com", ph, nil)
	if err != nil {
		t.Fatalf("parent: %v", err)
	}
	parentID := uuid.MustParse(parentRow.ID)
	yes, no := true, false

	countManaged := func() int {
		t.Helper()
		n, err := countActiveManaged(ctx, pool, parentID)
		if err != nil {
			t.Fatalf("count: %v", err)
		}
		return n
	}

	// No answer, no consent: rejected, nothing created.
	if _, err := Create(ctx, pool, CreateParams{ActorID: parentID, DisplayName: "No Answer"}); !errors.Is(err, ErrAgeAnswerMissing) {
		t.Fatalf("missing answer err = %v", err)
	}
	// Under 13 without consent, and with consent to a stale notice: rejected.
	if _, err := Create(ctx, pool, CreateParams{ActorID: parentID, DisplayName: "No Consent", Under13: &yes}); !errors.Is(err, ErrConsentRequired) {
		t.Fatalf("no consent err = %v", err)
	}
	if _, err := Create(ctx, pool, CreateParams{
		ActorID: parentID, DisplayName: "Stale", Under13: &yes, ParentalConsent: true, ConsentNoticeVersion: "stale",
	}); !errors.Is(err, ErrConsentNoticeOutdated) {
		t.Fatalf("stale notice err = %v", err)
	}
	if n := countManaged(); n != 0 {
		t.Fatalf("rejected creates left %d learners", n)
	}

	// Explicit 13 or older: no minor flag, no consent record.
	teen, err := Create(ctx, pool, CreateParams{ActorID: parentID, DisplayName: "Teen", Under13: &no})
	if err != nil {
		t.Fatalf("teen: %v", err)
	}
	if teen.CoppaMinor {
		t.Fatal("teen flagged as minor")
	}
	teenID := uuid.MustParse(teen.ID)
	recs, err := coppa.ListConsentRecords(ctx, pool, teenID)
	if err != nil || len(recs) != 0 {
		t.Fatalf("teen consent records = %d err %v", len(recs), err)
	}

	// Under 13 with consent to the current notice.
	before := time.Now().Add(-time.Minute)
	kid, err := Create(ctx, pool, CreateParams{
		ActorID: parentID, DisplayName: "Kid", Under13: &yes,
		ParentalConsent: true, ConsentNoticeVersion: coppa.ManagedLearnerNoticeVersion,
	})
	if err != nil {
		t.Fatalf("kid: %v", err)
	}
	if !kid.CoppaMinor {
		t.Fatal("kid not flagged as minor")
	}
	kidID := uuid.MustParse(kid.ID)
	recs, err = coppa.ListConsentRecords(ctx, pool, kidID)
	if err != nil || len(recs) != 1 {
		t.Fatalf("kid consent records = %d err %v", len(recs), err)
	}
	rec := recs[0]
	if rec.ConsentMethod != coppa.ConsentMethodDirect || rec.AIFeaturesEnabled || rec.RevokedAt != nil {
		t.Fatalf("consent record: %+v", rec)
	}
	if rec.NoticeVersion == nil || *rec.NoticeVersion != coppa.ManagedLearnerNoticeVersion {
		t.Fatalf("notice version = %v", rec.NoticeVersion)
	}
	if rec.ConsentedAt == nil || rec.ConsentedAt.Before(before) {
		t.Fatalf("consented_at = %v", rec.ConsentedAt)
	}
	status, err := coppa.GetUserConsentStatus(ctx, pool, kidID)
	if err != nil {
		t.Fatalf("status: %v", err)
	}
	if !status.CoppaMinor || status.ConsentStatus != coppa.ConsentStatusApproved || status.AIFeaturesEnabled {
		t.Fatalf("status: %+v", status)
	}
	blocked, err := coppa.IsCoppaAIBlocked(ctx, pool, kidID)
	if err != nil || !blocked {
		t.Fatalf("AI blocked = %v err %v", blocked, err)
	}

	// Missing answer plus consent: protective fallback creates an under-13 learner.
	fallback, err := Create(ctx, pool, CreateParams{
		ActorID: parentID, DisplayName: "Fallback",
		ParentalConsent: true, ConsentNoticeVersion: coppa.ManagedLearnerNoticeVersion,
	})
	if err != nil {
		t.Fatalf("fallback: %v", err)
	}
	if !fallback.CoppaMinor {
		t.Fatal("fallback learner not treated as under 13")
	}

	// Removing the learner records withdrawal of consent and keeps AI blocked.
	if err := Deactivate(ctx, pool, parentID, kidID); err != nil {
		t.Fatalf("deactivate: %v", err)
	}
	recs, err = coppa.ListConsentRecords(ctx, pool, kidID)
	if err != nil || len(recs) != 2 {
		t.Fatalf("records after removal = %d err %v", len(recs), err)
	}
	var revocations int
	for _, r := range recs {
		if r.RevokedAt != nil {
			revocations++
			if r.PriorRecordID == nil || *r.PriorRecordID != rec.ID {
				t.Fatalf("revocation prior = %v", r.PriorRecordID)
			}
		}
	}
	if revocations != 1 {
		t.Fatalf("revocations = %d", revocations)
	}
	status, err = coppa.GetUserConsentStatus(ctx, pool, kidID)
	if err != nil || status.ConsentStatus != coppa.ConsentStatusRevoked {
		t.Fatalf("status after removal: %+v err %v", status, err)
	}
	if blocked, err := coppa.IsCoppaAIBlocked(ctx, pool, kidID); err != nil || !blocked {
		t.Fatalf("AI blocked after removal = %v err %v", blocked, err)
	}
	// Removing a learner who is not under 13 adds no consent rows.
	if err := Deactivate(ctx, pool, parentID, teenID); err != nil {
		t.Fatalf("deactivate teen: %v", err)
	}
	if recs, err := coppa.ListConsentRecords(ctx, pool, teenID); err != nil || len(recs) != 0 {
		t.Fatalf("teen records after removal = %d err %v", len(recs), err)
	}
}
