// Package onboarding implements homeschool onboarding placement and recommendations (plan 15.11).
package onboarding

import (
	"context"
	"math"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Question is a lightweight calibration item for the onboarding diagnostic.
type Question struct {
	ID      string   `json:"id"`
	Prompt  string   `json:"prompt"`
	Choices []string `json:"choices"`
	Answer  int      `json:"-"`
}

// EffectiveLevel returns the placement level from self-assessment and optional diagnostic score.
func EffectiveLevel(priorLevel string, diagnosticScore *float64, diagnosticSkipped bool) string {
	if !diagnosticSkipped && diagnosticScore != nil {
		score := *diagnosticScore
		switch {
		case score >= 70:
			return "advanced"
		case score >= 40:
			return "intermediate"
		default:
			return "beginner"
		}
	}
	switch priorLevel {
	case "intermediate", "advanced":
		return priorLevel
	default:
		return "beginner"
	}
}

// ScoreDiagnostic computes a 0–100 score from answer indices keyed by question id.
func ScoreDiagnostic(topic string, answers map[string]int) float64 {
	questions := QuestionsForTopic(topic)
	if len(questions) == 0 {
		return 0
	}
	correct := 0
	for _, q := range questions {
		// Require the key so an unanswered question is never scored as correct
		// when its answer index happens to be 0.
		if got, answered := answers[q.ID]; answered && got == q.Answer {
			correct++
		}
	}
	return math.Round(float64(correct)/float64(len(questions))*10000) / 100
}

// QuestionsForTopic returns five calibration questions for the chosen topic.
func QuestionsForTopic(topic string) []Question {
	key := strings.ToLower(strings.TrimSpace(topic))
	if alias, ok := topicAliases[key]; ok {
		key = alias
	}
	if bank, ok := questionBanks[key]; ok {
		return bank
	}
	return questionBanks["general"]
}

// RecommendCourse finds a published self-paced course matching topic and level.
func RecommendCourse(ctx context.Context, pool *pgxpool.Pool, orgID uuid.UUID, topic, level string) (code, title string, ok bool) {
	topic = strings.TrimSpace(topic)
	if topic == "" {
		return "", "", false
	}
	pattern := "%" + topic + "%"
	rows, err := pool.Query(ctx, `
SELECT course_code, title
FROM course.courses
WHERE organization_id = $1
  AND published = TRUE
  AND course_mode = 'self_paced'
  AND (title ILIKE $2 OR description ILIKE $2)
ORDER BY title ASC
LIMIT 50
`, orgID, pattern)
	if err != nil {
		return "", "", false
	}
	defer rows.Close()

	type candidate struct {
		code  string
		title string
	}
	var matches []candidate
	for rows.Next() {
		var c candidate
		if err := rows.Scan(&c.code, &c.title); err != nil {
			continue
		}
		matches = append(matches, c)
	}
	if len(matches) == 0 {
		return "", "", false
	}

	levelKeywords := levelKeywordsFor(level)
	for _, c := range matches {
		lower := strings.ToLower(c.title)
		for _, kw := range levelKeywords {
			if strings.Contains(lower, kw) {
				return c.code, c.title, true
			}
		}
	}
	// Fallback: first topic match without level filtering.
	c := matches[0]
	return c.code, c.title, true
}

func levelKeywordsFor(level string) []string {
	switch level {
	case "advanced":
		return []string{"advanced", "expert", "mastery", "professional"}
	case "intermediate":
		return []string{"intermediate", "beyond basics", "level 2", "part 2"}
	default:
		return []string{"beginner", "introduction", "intro", "fundamentals", "basics", "101", "getting started"}
	}
}

// topicAliases maps alternate topic ids onto a question bank key.
var topicAliases = map[string]string{
	"mathematics":            "math",
	"maths":                  "math",
	"language-arts":          "reading",
	"reading-language-arts":  "reading",
	"english":                "reading",
	"social-studies":         "history",
	"history-social-studies": "history",
}

// questionBanks holds five placement questions per topic. The core homeschool
// subjects (math, reading, science, history) target roughly upper-elementary to
// middle-school learners. Keep topic ids in sync with ONBOARDING_TOPICS in
// clients/web/src/lib/onboarding-api.ts. Answer is the zero-based index into Choices.
var questionBanks = map[string][]Question{
	"math": {
		{ID: "math1", Prompt: "What is 3/4 + 1/8?", Choices: []string{"4/12", "7/8", "1/2", "4/8"}, Answer: 1},
		{ID: "math2", Prompt: "What is 25% of 80?", Choices: []string{"20", "25", "40", "55"}, Answer: 0},
		{ID: "math3", Prompt: "A rectangle is 6 units long and 4 units wide. What is its area?", Choices: []string{"10 square units", "20 square units", "24 square units", "48 square units"}, Answer: 2},
		{ID: "math4", Prompt: "If x + 7 = 15, what is x?", Choices: []string{"22", "7", "9", "8"}, Answer: 3},
		{ID: "math5", Prompt: "What is 12 × 11?", Choices: []string{"121", "132", "144", "123"}, Answer: 1},
	},
	"reading": {
		{ID: "read1", Prompt: "Which word means almost the same as \"rapid\"?", Choices: []string{"slow", "quick", "quiet", "heavy"}, Answer: 1},
		{ID: "read2", Prompt: "In the sentence \"The dog chased the ball,\" which word is the verb?", Choices: []string{"dog", "ball", "chased", "the"}, Answer: 2},
		{ID: "read3", Prompt: "What is the main idea of a paragraph?", Choices: []string{"The most important point the paragraph makes", "The first word of the paragraph", "The longest sentence in the paragraph", "The title of the book"}, Answer: 0},
		{ID: "read4", Prompt: "Which sentence uses a simile?", Choices: []string{"The wind howled all night.", "Her smile was as bright as the sun.", "The classroom was a zoo.", "He ran to the store."}, Answer: 1},
		{ID: "read5", Prompt: "Which sentence is written correctly?", Choices: []string{"its raining, so bring you're coat.", "Its raining so, bring your coat.", "It's raining so bring you're coat", "It's raining, so bring your coat."}, Answer: 3},
	},
	"science": {
		{ID: "sci1", Prompt: "Which process do plants use to make food from sunlight?", Choices: []string{"Digestion", "Evaporation", "Photosynthesis", "Erosion"}, Answer: 2},
		{ID: "sci2", Prompt: "Which planet is closest to the Sun?", Choices: []string{"Venus", "Earth", "Mars", "Mercury"}, Answer: 3},
		{ID: "sci3", Prompt: "What are the three common states of matter?", Choices: []string{"Hot, warm, and cold", "Solid, liquid, and gas", "Rock, soil, and water", "Atom, cell, and organ"}, Answer: 1},
		{ID: "sci4", Prompt: "At sea level, at what temperature does pure water freeze?", Choices: []string{"0 °C (32 °F)", "100 °C (212 °F)", "10 °C (50 °F)", "-10 °C (14 °F)"}, Answer: 0},
		{ID: "sci5", Prompt: "What force pulls objects toward the center of the Earth?", Choices: []string{"Friction", "Magnetism", "Gravity", "Electricity"}, Answer: 2},
	},
	"history": {
		{ID: "hist1", Prompt: "Which ancient civilization built the pyramids at Giza?", Choices: []string{"The Romans", "The Egyptians", "The Greeks", "The Vikings"}, Answer: 1},
		{ID: "hist2", Prompt: "What is the largest ocean on Earth?", Choices: []string{"Atlantic Ocean", "Indian Ocean", "Arctic Ocean", "Pacific Ocean"}, Answer: 3},
		{ID: "hist3", Prompt: "What does the compass rose on a map show?", Choices: []string{"Directions such as north, south, east, and west", "The height of mountains", "The population of cities", "The date the map was made"}, Answer: 0},
		{ID: "hist4", Prompt: "Which of these is a primary source?", Choices: []string{"A textbook chapter written years after an event", "A diary written by someone who was there", "A movie based on a historical event", "An encyclopedia article"}, Answer: 1},
		{ID: "hist5", Prompt: "In a democracy, how do citizens choose their leaders?", Choices: []string{"Leaders inherit the job from their parents", "The army picks them", "By voting in elections", "By drawing names at random"}, Answer: 2},
	},
	"python": {
		{ID: "py1", Prompt: "What does `len([1, 2, 3])` return in Python?", Choices: []string{"2", "3", "Error", "None"}, Answer: 1},
		{ID: "py2", Prompt: "Which keyword defines a function in Python?", Choices: []string{"func", "def", "fn", "function"}, Answer: 1},
		{ID: "py3", Prompt: "What is the output of `print(2 ** 3)`?", Choices: []string{"6", "8", "9", "5"}, Answer: 1},
		{ID: "py4", Prompt: "Which type is mutable?", Choices: []string{"tuple", "str", "list", "int"}, Answer: 2},
		{ID: "py5", Prompt: "How do you start a comment in Python?", Choices: []string{"//", "#", "--", "/*"}, Answer: 1},
	},
	"javascript": {
		{ID: "js1", Prompt: "Which keyword declares a block-scoped variable?", Choices: []string{"var", "let", "define", "const only"}, Answer: 1},
		{ID: "js2", Prompt: "What does `typeof []` return?", Choices: []string{"array", "object", "list", "undefined"}, Answer: 1},
		{ID: "js3", Prompt: "Which method adds an item to the end of an array?", Choices: []string{"append", "push", "add", "insert"}, Answer: 1},
		{ID: "js4", Prompt: "What is `null == undefined`?", Choices: []string{"false", "true", "Error", "null"}, Answer: 1},
		{ID: "js5", Prompt: "Which symbol starts a single-line comment?", Choices: []string{"#", "//", "--", "/*"}, Answer: 1},
	},
	"data-science": {
		{ID: "ds1", Prompt: "Which library is commonly used for tabular data in Python?", Choices: []string{"NumPy only", "pandas", "React", "Express"}, Answer: 1},
		{ID: "ds2", Prompt: "A histogram shows:", Choices: []string{"correlation", "distribution", "geography", "time zones"}, Answer: 1},
		{ID: "ds3", Prompt: "Mean is sensitive to:", Choices: []string{"outliers", "sample size only", "column names", "file format"}, Answer: 0},
		{ID: "ds4", Prompt: "Train/test split helps measure:", Choices: []string{"UI latency", "generalization", "SMTP delivery", "GPU temperature"}, Answer: 1},
		{ID: "ds5", Prompt: "CSV files store data as:", Choices: []string{"binary images", "delimited text", "compiled bytecode", "3D meshes"}, Answer: 1},
	},
	// Fallback for topics without their own bank. Worded so it reads sensibly
	// whether a child or the parent teaching them is answering.
	"general": {
		{ID: "g1", Prompt: "Going back over a topic a few days after learning it helps you:", Choices: []string{"forget it faster", "remember it longer", "skip practice", "avoid review"}, Answer: 1},
		{ID: "g2", Prompt: "A good learning goal is:", Choices: []string{"vague", "clear and easy to check", "kept secret", "never changed"}, Answer: 1},
		{ID: "g3", Prompt: "A good way to check that something has been learned is to:", Choices: []string{"read it again and again", "explain it without looking at the page", "highlight every line", "skip the hard parts"}, Answer: 1},
		{ID: "g4", Prompt: "A short lesson every day usually works better than:", Choices: []string{"steady practice", "one long cram session once in a while", "taking notes", "asking questions"}, Answer: 1},
		{ID: "g5", Prompt: "When a problem feels too hard, a good first step is to:", Choices: []string{"give up", "break it into smaller steps", "ignore the instructions", "skip ahead at random"}, Answer: 1},
	},
}
