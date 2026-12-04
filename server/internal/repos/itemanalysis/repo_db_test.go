//go:build integration

package itemanalysis_test

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/lextures/lextures/server/internal/repos/itemanalysis"
)

func testPool(t *testing.T) *pgxpool.Pool {
	t.Helper()
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		t.Skip("DATABASE_URL not set")
	}
	pool, err := pgxpool.New(context.Background(), url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	return pool
}

// TestListStaleQuizzesQueryMatchesSchema guards against the query referencing
// columns that do not exist (e.g. module_quizzes.due_at, SQLSTATE 42703), which
// made the background item-analysis sweep fail on every run.
func TestListStaleQuizzesQueryMatchesSchema(t *testing.T) {
	pool := testPool(t)
	if _, err := itemanalysis.ListStaleQuizzes(context.Background(), pool, time.Now().UTC(), 1, 5, 6*time.Hour); err != nil {
		t.Fatalf("ListStaleQuizzes: %v", err)
	}
}
