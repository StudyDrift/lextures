/**
 * Run raw SQL against the e2e database without requiring `psql` on the host.
 *
 * Strategy (first that works wins):
 *   1. Host `psql` with DATABASE_URL / E2E_DATABASE_URL.
 *   2. `docker exec` into the Postgres container (E2E_POSTGRES_CONTAINER, or the running
 *      container publishing port 5432) and run its bundled `psql`.
 *
 * When neither is available, `sqlUnavailableReason()` returns a message suitable for
 * `test.skip(...)` so environment gaps show up as skips instead of opaque ENOENT failures.
 */
import { execFileSync } from 'node:child_process'

export function e2eDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ??
    process.env.E2E_DATABASE_URL ??
    'postgres://studydrift:studydrift@localhost:5432/studydrift?sslmode=disable'
  )
}

type Runner = { kind: 'host' } | { kind: 'docker'; container: string }

let cached: Runner | null | undefined

function commandWorks(cmd: string, args: string[]): boolean {
  try {
    execFileSync(cmd, args, { stdio: 'pipe', timeout: 15_000 })
    return true
  } catch {
    return false
  }
}

function findPostgresContainer(): string | null {
  const explicit = process.env.E2E_POSTGRES_CONTAINER?.trim()
  if (explicit) return explicit
  try {
    const out = execFileSync('docker', ['ps', '--filter', 'publish=5432', '--format', '{{.Names}}'], {
      stdio: 'pipe',
      timeout: 15_000,
    })
      .toString()
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    return out[0] ?? null
  } catch {
    return null
  }
}

function dockerPsqlArgs(container: string, sql: string): string[] {
  const url = new URL(e2eDatabaseUrl())
  const user = decodeURIComponent(url.username || 'studydrift')
  const db = decodeURIComponent(url.pathname.replace(/^\//, '') || 'studydrift')
  const args = ['exec', '-i']
  if (url.password) args.push('-e', `PGPASSWORD=${decodeURIComponent(url.password)}`)
  args.push(container, 'psql', '-U', user, '-d', db, '-v', 'ON_ERROR_STOP=1', '-c', sql)
  return args
}

function resolveRunner(): Runner | null {
  if (cached !== undefined) return cached
  if (commandWorks('psql', ['--version'])) {
    cached = { kind: 'host' }
    return cached
  }
  const container = findPostgresContainer()
  if (container && commandWorks('docker', ['exec', container, 'psql', '--version'])) {
    cached = { kind: 'docker', container }
    return cached
  }
  cached = null
  return cached
}

/** Null when SQL can be executed; otherwise a human-readable reason to skip. */
export function sqlUnavailableReason(): string | null {
  if (resolveRunner()) return null
  return (
    'Direct SQL unavailable: install `psql` on the host, or run Postgres in Docker ' +
    '(set E2E_POSTGRES_CONTAINER if the container does not publish port 5432).'
  )
}

/** Execute SQL (ON_ERROR_STOP). Throws when no runner is available or the statement fails. */
export function runSql(sql: string): string {
  const runner = resolveRunner()
  if (!runner) throw new Error(sqlUnavailableReason() ?? 'SQL unavailable')
  if (runner.kind === 'host') {
    return execFileSync('psql', [e2eDatabaseUrl(), '-v', 'ON_ERROR_STOP=1', '-c', sql], {
      stdio: 'pipe',
    }).toString()
  }
  return execFileSync('docker', dockerPsqlArgs(runner.container, sql), { stdio: 'pipe' }).toString()
}
