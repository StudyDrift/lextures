package onboarding

import "testing"

func TestEffectiveLevel_DiagnosticOverridesSelfAssessment(t *testing.T) {
	score := 75.0
	got := EffectiveLevel("beginner", &score, false)
	if got != "advanced" {
		t.Fatalf("want advanced got %q", got)
	}
}

func TestEffectiveLevel_SelfAssessmentWhenDiagnosticSkipped(t *testing.T) {
	got := EffectiveLevel("intermediate", nil, true)
	if got != "intermediate" {
		t.Fatalf("want intermediate got %q", got)
	}
}

func TestScoreDiagnostic(t *testing.T) {
	answers := map[string]int{
		"py1": 1,
		"py2": 1,
		"py3": 1,
		"py4": 2,
		"py5": 1,
	}
	score := ScoreDiagnostic("python", answers)
	if score != 100 {
		t.Fatalf("want 100 got %v", score)
	}
}

func TestLevelKeywordsFor(t *testing.T) {
	kw := levelKeywordsFor("beginner")
	if len(kw) == 0 {
		t.Fatal("expected beginner keywords")
	}
}

func TestQuestionBanks_WellFormed(t *testing.T) {
	seenIDs := map[string]string{}
	for topic, bank := range questionBanks {
		if len(bank) != 5 {
			t.Errorf("bank %q: want 5 questions got %d", topic, len(bank))
		}
		for _, q := range bank {
			if q.ID == "" || q.Prompt == "" {
				t.Errorf("bank %q: question with empty id or prompt: %+v", topic, q)
			}
			if prev, dup := seenIDs[q.ID]; dup {
				t.Errorf("question id %q used in both %q and %q", q.ID, prev, topic)
			}
			seenIDs[q.ID] = topic
			if len(q.Choices) != 4 {
				t.Errorf("bank %q question %q: want 4 choices got %d", topic, q.ID, len(q.Choices))
			}
			if q.Answer < 0 || q.Answer >= len(q.Choices) {
				t.Errorf("bank %q question %q: answer index %d out of range", topic, q.ID, q.Answer)
			}
			seenChoice := map[string]bool{}
			for _, c := range q.Choices {
				if c == "" || seenChoice[c] {
					t.Errorf("bank %q question %q: empty or duplicate choice %q", topic, q.ID, c)
				}
				seenChoice[c] = true
			}
		}
	}
}

func TestQuestionBanks_HomeschoolSubjectsPresent(t *testing.T) {
	for _, topic := range []string{"math", "reading", "science", "history", "python", "javascript", "data-science", "general"} {
		if _, ok := questionBanks[topic]; !ok {
			t.Errorf("missing question bank %q", topic)
		}
	}
}

// Pins the intended correct choice text for the homeschool banks so a reordered
// choice list cannot silently change which answer is scored as correct.
func TestQuestionBanks_HomeschoolAnswerKey(t *testing.T) {
	want := map[string]string{
		"math1": "7/8", "math2": "20", "math3": "24 square units", "math4": "8", "math5": "132",
		"read1": "quick", "read2": "chased", "read3": "The most important point the paragraph makes",
		"read4": "Her smile was as bright as the sun.", "read5": "It's raining, so bring your coat.",
		"sci1": "Photosynthesis", "sci2": "Mercury", "sci3": "Solid, liquid, and gas",
		"sci4": "0 °C (32 °F)", "sci5": "Gravity",
		"hist1": "The Egyptians", "hist2": "Pacific Ocean",
		"hist3": "Directions such as north, south, east, and west",
		"hist4": "A diary written by someone who was there", "hist5": "By voting in elections",
	}
	checked := 0
	for _, topic := range []string{"math", "reading", "science", "history"} {
		for _, q := range QuestionsForTopic(topic) {
			exp, ok := want[q.ID]
			if !ok {
				t.Errorf("no expected answer recorded for %q", q.ID)
				continue
			}
			if got := q.Choices[q.Answer]; got != exp {
				t.Errorf("%s: correct choice is %q, want %q", q.ID, got, exp)
			}
			checked++
		}
	}
	if checked != len(want) {
		t.Errorf("checked %d answers, want %d", checked, len(want))
	}
}

func TestQuestionsForTopic_AliasesAndFallback(t *testing.T) {
	cases := map[string]string{
		"math":           "math1",
		" Math ":         "math1",
		"language-arts":  "read1",
		"social-studies": "hist1",
		"science":        "sci1",
		"business":       "g1",
		"":               "g1",
	}
	for topic, firstID := range cases {
		qs := QuestionsForTopic(topic)
		if len(qs) != 5 || qs[0].ID != firstID {
			t.Errorf("topic %q: want first id %q got %+v", topic, firstID, qs)
		}
	}
}

func TestScoreDiagnostic_HomeschoolBank(t *testing.T) {
	all := map[string]int{"math1": 1, "math2": 0, "math3": 2, "math4": 3, "math5": 1}
	if score := ScoreDiagnostic("math", all); score != 100 {
		t.Fatalf("want 100 got %v", score)
	}
	// math2 (correct index 0) is left unanswered and must not count as correct.
	some := map[string]int{"math1": 1, "math3": 0, "math4": 0, "math5": 0}
	if score := ScoreDiagnostic("math", some); score != 20 {
		t.Fatalf("want 20 got %v", score)
	}
}
