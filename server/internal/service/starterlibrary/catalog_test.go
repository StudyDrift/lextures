package starterlibrary

import (
	"strings"
	"testing"
)

func TestCatalogCoversCoreSubjects(t *testing.T) {
	cores := []string{SubjectMath, SubjectELA, SubjectScience, SubjectHistory}
	for _, band := range GradeBands {
		for _, subject := range cores {
			got := Filter(band, subject)
			if len(got) < 1 {
				t.Errorf("missing starter for %s %s", band, subject)
			}
		}
	}
	if len(Filter("", SubjectElective)) < 1 {
		t.Fatal("expected at least one elective")
	}
	seen := map[string]struct{}{}
	for _, c := range Filter("", "") {
		if _, ok := seen[c.Slug]; ok {
			t.Fatalf("duplicate slug %s", c.Slug)
		}
		seen[c.Slug] = struct{}{}
		if c.Title == "" || c.Summary == "" || c.EstimatedMinutes < 20 {
			t.Fatalf("%s missing title, summary, or length", c.Slug)
		}
		if len(c.Modules) < 1 {
			t.Fatalf("%s has no modules", c.Slug)
		}
		for _, mod := range c.Modules {
			if mod.Title == "" || len(mod.Pages) < 1 || mod.Pages[0].Markdown == "" {
				t.Fatalf("%s module %q is incomplete", c.Slug, mod.Title)
			}
		}
	}
}

func TestFilterAndGet(t *testing.T) {
	math := Filter("3-5", SubjectMath)
	if len(math) != 1 || math[0].Slug != "math-3-5" {
		t.Fatalf("filter: %+v", math)
	}
	if _, ok := Get("missing"); ok {
		t.Fatal("expected missing slug")
	}
	got, ok := Get("history-9-12")
	if !ok || !strings.Contains(got.Title, "Modern") {
		t.Fatalf("get: ok=%v title=%q", ok, got.Title)
	}
}

func TestTemplateAndParseOutline(t *testing.T) {
	c, err := TemplateCourse(Band68, SubjectScience, "water cycle at our house")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(c.Summary, "water cycle") {
		t.Fatalf("focus missing from summary: %s", c.Summary)
	}
	if !strings.Contains(c.Modules[0].Pages[0].Markdown, "Your focus") {
		t.Fatal("focus missing from first page")
	}
	if _, err := TemplateCourse("college", SubjectMath, ""); err == nil {
		t.Fatal("expected invalid band")
	}

	raw := `{
	  "title": "Kitchen chemistry",
	  "summary": "Observe mixtures at home.",
	  "estimatedMinutes": 40,
	  "standards": ["MS-PS1-1"],
	  "modules": [
	    {"title": "Mixtures", "pages": [
	      {"title": "Look", "markdown": "Stir salt into warm water and watch it disappear."},
	      {"title": "Try", "markdown": "Compare salt water with sand in water."}
	    ]}
	  ],
	  "quiz": [
	    {"prompt": "Salt dissolves in warm water.", "choices": ["True", "False"], "correctIndex": 0},
	    {"prompt": "Which one settles to the bottom?", "choices": ["Salt", "Sand"], "correctIndex": 1},
	    {"prompt": "Bad index", "choices": ["A", "B"], "correctIndex": 5}
	  ]
	}`
	parsed, err := ParseOutline(raw, Band68, SubjectScience)
	if err != nil {
		t.Fatal(err)
	}
	if parsed.Title != "Kitchen chemistry" || parsed.GradeBand != Band68 || len(parsed.Modules) != 1 {
		t.Fatalf("parsed: %+v", parsed)
	}
	if q := parsed.Modules[0].Quiz; q == nil || len(q.Questions) != 2 {
		t.Fatalf("expected 2 valid quiz questions, got %+v", parsed.Modules[0].Quiz)
	}
	noQuiz := strings.Replace(raw, `"quiz"`, `"ignored"`, 1)
	if _, err := ParseOutline(noQuiz, Band68, SubjectScience); err == nil {
		t.Fatal("expected outline without a quiz to be rejected so the template is used")
	}
	if _, err := ParseOutline(`{"title":""}`, Band68, SubjectScience); err == nil {
		t.Fatal("expected parse failure")
	}
}

func TestEveryStarterHasAutoGradedCheck(t *testing.T) {
	for _, c := range Filter("", "") {
		if !c.HasQuiz() {
			t.Fatalf("%s has no quick check", c.Slug)
		}
		for _, m := range c.Modules {
			if m.Quiz == nil {
				continue
			}
			if len(m.Quiz.Questions) < 3 {
				t.Fatalf("%s quiz has %d questions", c.Slug, len(m.Quiz.Questions))
			}
			seen := map[string]bool{}
			for _, q := range m.Quiz.Questions {
				if strings.TrimSpace(q.Prompt) == "" || len(q.Choices) < 2 {
					t.Fatalf("%s: malformed question %+v", c.Slug, q)
				}
				if q.Correct < 0 || q.Correct >= len(q.Choices) {
					t.Fatalf("%s: correct index out of range for %q", c.Slug, q.Prompt)
				}
				if seen[q.Prompt] {
					t.Fatalf("%s: duplicate question %q", c.Slug, q.Prompt)
				}
				seen[q.Prompt] = true
			}
			got := quizQuestions(m.Quiz.Questions)
			if len(got) != len(m.Quiz.Questions) {
				t.Fatalf("%s: lost questions converting to quiz rows", c.Slug)
			}
			for _, q := range got {
				if q.CorrectChoiceIndex == nil || q.Points != 1 || q.ID == "" {
					t.Fatalf("%s: quiz row not auto-gradable: %+v", c.Slug, q)
				}
				if q.QuestionType != "multiple_choice" && q.QuestionType != "true_false" {
					t.Fatalf("%s: unexpected type %s", c.Slug, q.QuestionType)
				}
			}
		}
	}
}

func TestLearnerPagesHaveNoParentNotes(t *testing.T) {
	banned := []string{"starter copy", "Edit any example", "matches your learner", "starter library"}
	for _, c := range Filter("", "") {
		for _, m := range c.Modules {
			for _, p := range m.Pages {
				for _, b := range banned {
					if strings.Contains(p.Markdown, b) {
						t.Fatalf("%s page %q contains parent note %q", c.Slug, p.Title, b)
					}
				}
			}
		}
	}
}

func TestRepoModulesAddsUnpublishedParentNotes(t *testing.T) {
	c, _ := Get("math-3-5")
	mods := RepoModules(c)
	if len(mods) != len(c.Modules) {
		t.Fatalf("modules: %d", len(mods))
	}
	first := mods[0].Pages[0]
	if first.Title != ParentNotesPageTitle || !first.StaffOnly {
		t.Fatalf("first page should be staff-only parent notes: %+v", first)
	}
	if !strings.Contains(first.Markdown, "starter copy") || !strings.Contains(first.Markdown, c.Goal) {
		t.Fatalf("parent notes missing guidance: %s", first.Markdown)
	}
	staff := 0
	quizzes := 0
	for _, m := range mods {
		for _, p := range m.Pages {
			if p.StaffOnly {
				staff++
			}
		}
		if m.Quiz != nil {
			quizzes++
		}
	}
	if staff != 1 || quizzes != 1 {
		t.Fatalf("staff pages=%d quizzes=%d", staff, quizzes)
	}
}
