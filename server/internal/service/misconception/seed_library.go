package misconception

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"strings"

	"github.com/lextures/lextures/server/internal/repos/misconceptions"
)

//go:embed seeds/library.json
var seedLibraryJSON []byte

type seedLibraryFileEntry struct {
	Name            string  `json:"name"`
	Description     *string `json:"description"`
	RemediationBody *string `json:"remediationBody"`
	RemediationURL  *string `json:"remediationUrl"`
}

// SeedLibrary returns the built-in K–12 misconception library with blank
// optional fields normalised to nil.
func SeedLibrary() ([]misconceptions.SeedEntry, error) {
	var raw []seedLibraryFileEntry
	if err := json.Unmarshal(seedLibraryJSON, &raw); err != nil {
		return nil, fmt.Errorf("parse built-in misconception seed library: %w", err)
	}
	out := make([]misconceptions.SeedEntry, 0, len(raw))
	for _, e := range raw {
		out = append(out, misconceptions.SeedEntry{
			Name:            strings.TrimSpace(e.Name),
			Description:     trimmedOrNil(e.Description),
			RemediationBody: trimmedOrNil(e.RemediationBody),
			RemediationURL:  trimmedOrNil(e.RemediationURL),
		})
	}
	return out, nil
}

func trimmedOrNil(s *string) *string {
	if s == nil {
		return nil
	}
	t := strings.TrimSpace(*s)
	if t == "" {
		return nil
	}
	return &t
}
