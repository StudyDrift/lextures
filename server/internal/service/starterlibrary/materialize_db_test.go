package starterlibrary

import (
	"context"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	serverdata "github.com/lextures/lextures/server"
	"github.com/lextures/lextures/server/internal/db"
	"github.com/lextures/lextures/server/internal/migrate"
	"github.com/lextures/lextures/server/internal/repos/course"
	"github.com/lextures/lextures/server/internal/repos/coursestructure"
)

func TestCopyForUser_PublishesOutline_Pg(t *testing.T) {
	pool := starterTestPool(t)
	ctx := context.Background()
	userID := uuid.New()
	email := "starter-" + userID.String() + "@example.com"
	if _, err := pool.Exec(ctx, `
INSERT INTO "user".users (id, email, password_hash, display_name)
VALUES ($1, $2, 'x', 'Starter Parent')
`, userID, email); err != nil {
		t.Fatalf("user: %v", err)
	}
	t.Cleanup(func() {
		_, _ = pool.Exec(context.Background(), `DELETE FROM "user".users WHERE id = $1`, userID)
	})

	outline, ok := Get("ela-3-5")
	if !ok {
		t.Fatal("missing outline")
	}
	copied, err := CopyForUser(ctx, pool, userID, outline)
	if err != nil {
		t.Fatalf("copy: %v", err)
	}
	t.Cleanup(func() {
		_ = course.DeleteByCode(context.Background(), pool, copied.CourseCode)
	})

	pub, err := course.GetPublicByCourseCode(ctx, pool, copied.CourseCode)
	if err != nil || pub == nil {
		t.Fatalf("load: %v", err)
	}
	if !pub.Published {
		t.Fatal("expected published course")
	}
	if len(pub.GradeLevels) != 1 || pub.GradeLevels[0] != Band35 {
		t.Fatalf("grades: %#v", pub.GradeLevels)
	}
	rows, err := coursestructure.ListForCourse(ctx, pool, copied.CourseID)
	if err != nil {
		t.Fatal(err)
	}
	modules, pages, quizzes := 0, 0, 0
	for _, row := range rows {
		if row.Title == ParentNotesPageTitle {
			if row.Published {
				t.Fatal("parent notes page must stay unpublished")
			}
			continue
		}
		if !row.Published {
			t.Fatalf("unpublished item %s", row.Title)
		}
		switch row.Kind {
		case "module":
			modules++
		case "content_page":
			pages++
		case "quiz":
			quizzes++
		}
	}
	if modules != len(outline.Modules) || pages < modules || quizzes != 1 {
		t.Fatalf("structure modules=%d pages=%d quizzes=%d", modules, pages, quizzes)
	}
	var points int32
	var questions int
	if err := pool.QueryRow(ctx, `
SELECT q.points_worth, jsonb_array_length(q.questions_json)
FROM course.module_quizzes q
JOIN course.course_structure_items i ON i.id = q.structure_item_id
WHERE i.course_id = $1
`, copied.CourseID).Scan(&points, &questions); err != nil {
		t.Fatalf("quiz body: %v", err)
	}
	if questions < 3 || points != int32(questions) {
		t.Fatalf("quiz points=%d questions=%d", points, questions)
	}
	if strings.Contains(pub.Description, "starter library") {
		t.Fatalf("learner-visible description has parent note: %q", pub.Description)
	}
}

func starterTestPool(t *testing.T) *pgxpool.Pool {
	t.Helper()
	if os.Getenv("DATABASE_URL") == "" {
		t.Skip("DATABASE_URL")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()
	dsn := os.Getenv("DATABASE_URL")
	if err := migrate.RunWithFS(ctx, serverdata.Migrations, dsn); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	pool, err := db.NewPool(ctx, dsn)
	if err != nil {
		t.Fatalf("pool: %v", err)
	}
	t.Cleanup(pool.Close)
	return pool
}
