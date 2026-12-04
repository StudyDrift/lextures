package misconception

import "testing"

func TestSeedLibraryParses(t *testing.T) {
	entries, err := SeedLibrary()
	if err != nil {
		t.Fatal(err)
	}
	if len(entries) < 10 {
		t.Fatalf("expected built-in library entries, got %d", len(entries))
	}
	seen := map[string]bool{}
	for _, e := range entries {
		if e.Name == "" {
			t.Fatal("seed entry with empty name")
		}
		if seen[e.Name] {
			t.Fatalf("duplicate seed name %q", e.Name)
		}
		seen[e.Name] = true
		if e.RemediationURL != nil && *e.RemediationURL == "" {
			t.Fatal("blank remediationUrl should be nil")
		}
	}
}
