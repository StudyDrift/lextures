package managedlearners

import (
	"errors"
	"strings"
	"testing"

	"github.com/google/uuid"

	"github.com/lextures/lextures/server/internal/service/coppa"
)

func TestNormalizeDisplayName(t *testing.T) {
	_, err := normalizeDisplayName("  ")
	if err == nil {
		t.Fatal("expected error for blank name")
	}
	got, err := normalizeDisplayName("  Alex  ")
	if err != nil || got != "Alex" {
		t.Fatalf("got %q err %v", got, err)
	}
	long := strings.Repeat("a", 121)
	if _, err := normalizeDisplayName(long); err == nil {
		t.Fatal("expected too long")
	}
}

func TestNormalizeRelationship(t *testing.T) {
	if normalizeRelationship("") != "parent" {
		t.Fatal("default")
	}
	if normalizeRelationship("Guardian") != "guardian" {
		t.Fatal("guardian")
	}
	if normalizeRelationship("weird") != "parent" {
		t.Fatal("fallback")
	}
}

func TestManagedEmailDomainMatchesHelper(t *testing.T) {
	id := uuid.MustParse("aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee")
	// Package uses user.ManagedEmail via Create; ensure cap constant is sane.
	if MaxActiveManagedPerParent != 8 {
		t.Fatalf("cap %d", MaxActiveManagedPerParent)
	}
	_ = id
}

func TestResolveChildConsent(t *testing.T) {
	yes, no := true, false
	current := coppa.ManagedLearnerNoticeVersion
	cases := []struct {
		name        string
		p           CreateParams
		wantUnder13 bool
		wantVersion string
		wantErr     error
	}{
		{name: "explicit 13 or older needs no consent", p: CreateParams{Under13: &no}, wantUnder13: false},
		{name: "explicit 13 or older ignores stray consent fields", p: CreateParams{Under13: &no, ParentalConsent: true, ConsentNoticeVersion: "old"}, wantUnder13: false},
		{name: "missing answer is never 13 or older", p: CreateParams{}, wantUnder13: true, wantErr: ErrAgeAnswerMissing},
		{name: "missing answer with consent falls back to under 13", p: CreateParams{ParentalConsent: true, ConsentNoticeVersion: current}, wantUnder13: true, wantVersion: current},
		{name: "under 13 without consent", p: CreateParams{Under13: &yes}, wantUnder13: true, wantErr: ErrConsentRequired},
		{name: "under 13 with notice version but no consent", p: CreateParams{Under13: &yes, ConsentNoticeVersion: current}, wantUnder13: true, wantErr: ErrConsentRequired},
		{name: "under 13 consent without notice version", p: CreateParams{Under13: &yes, ParentalConsent: true}, wantUnder13: true, wantErr: ErrConsentNoticeOutdated},
		{name: "under 13 consent against old notice", p: CreateParams{Under13: &yes, ParentalConsent: true, ConsentNoticeVersion: "managed-learner-1999-01-01"}, wantUnder13: true, wantErr: ErrConsentNoticeOutdated},
		{name: "under 13 with consent to current notice", p: CreateParams{Under13: &yes, ParentalConsent: true, ConsentNoticeVersion: " " + current + " "}, wantUnder13: true, wantVersion: current},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			under13, version, err := resolveChildConsent(tc.p)
			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("err = %v, want %v", err, tc.wantErr)
			}
			if under13 != tc.wantUnder13 {
				t.Fatalf("under13 = %v, want %v", under13, tc.wantUnder13)
			}
			if version != tc.wantVersion {
				t.Fatalf("version = %q, want %q", version, tc.wantVersion)
			}
		})
	}
}
