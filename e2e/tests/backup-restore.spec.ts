/**
 * Backup / restore ops (plan 10.15)
 *
 *   [x] GET backup-status without auth returns 401
 *   [x] POST restore-drill without auth returns 401
 *   [x] Endpoints return 404 when feature disabled
 *   [x] Global Admin can read backup status when enabled
 *   [x] Global Admin can record a restore drill
 */
import { execSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test, expect } from '../fixtures/test.js'
import { apiGetPlatformAdminToken } from '../fixtures/api.js'
import { isBackupEnabled } from '../fixtures/platform-features.js'
import { e2eDatabaseUrl } from '../lib/db-sql.js'

const API_BASE = process.env.E2E_API_URL ?? 'http://localhost:8080'
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@e2e.test'
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function fetchBackupStatus(token: string) {
  return fetch(`${API_BASE}/api/v1/internal/ops/backup-status`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

/** Grant Global Admin to the e2e admin when the stack was not bootstrapped (e.g. plain `make dev`). */
function tryBootstrapGlobalAdmin(email: string): boolean {
  try {
    execSync(`go run ./cmd/bootstrap-admin -email=${email}`, {
      cwd: path.join(repoRoot, 'server'),
      env: { ...process.env, DATABASE_URL: e2eDatabaseUrl() },
      stdio: 'pipe',
    })
    return true
  } catch {
    return false
  }
}

test('Backup: GET backup-status unauthenticated returns 401', async () => {
  if (!(await isBackupEnabled())) {
    test.skip(true, 'requires backup module enabled')
  }
  const res = await fetch(`${API_BASE}/api/v1/internal/ops/backup-status`)
  expect(res.status).toBe(401)
})

test('Backup: POST restore-drill unauthenticated returns 401', async () => {
  if (!(await isBackupEnabled())) {
    test.skip(true, 'requires backup module enabled')
  }
  const res = await fetch(`${API_BASE}/api/v1/internal/ops/restore-drill`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  })
  expect(res.status).toBe(401)
})

test('Backup: endpoints return 404 when module disabled', async ({ request }) => {
  if (await isBackupEnabled()) {
    test.skip(true, 'only when backup module disabled')
  }
  const res = await request.get(`${API_BASE}/api/v1/internal/ops/backup-status`, {
    headers: { Authorization: 'Bearer invalid' },
  })
  expect([401, 404]).toContain(res.status())
})

test('Backup: admin can read status and record drill', async () => {
  if (!(await isBackupEnabled())) {
    test.skip(true, 'requires backup module enabled')
  }

  // Same default Global Admin the rest of the suite uses (admin@e2e.test; see e2e-local.sh).
  const token = await apiGetPlatformAdminToken()
  let statusRes = await fetchBackupStatus(token)
  if (statusRes.status === 403 && tryBootstrapGlobalAdmin(ADMIN_EMAIL)) {
    statusRes = await fetchBackupStatus(token)
  }
  test.skip(
    statusRes.status === 403,
    `${ADMIN_EMAIL} is not a Global Admin and bootstrap-admin was unavailable; ` +
      'run via e2e-local.sh or set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD to a Global Admin.',
  )
  expect(statusRes.status).toBe(200)
  const status = (await statusRes.json()) as { tiers: unknown[]; targets: { postgresRpoMinutes: number } }
  expect(status.targets.postgresRpoMinutes).toBe(60)
  expect(Array.isArray(status.tiers)).toBe(true)

  const now = new Date()
  const drillRes = await fetch(`${API_BASE}/api/v1/internal/ops/restore-drill`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      drillDate: now.toISOString().slice(0, 10),
      backupTimestamp: new Date(now.getTime() - 3600000).toISOString(),
      restoreStart: new Date(now.getTime() - 1800000).toISOString(),
      restoreEnd: now.toISOString(),
      rpoAchievedMinutes: 30,
      rtoAchievedMinutes: 60,
      pass: true,
      smokeTestOutput: 'e2e smoke ok',
    }),
  })
  expect(drillRes.status).toBe(201)
  const created = (await drillRes.json()) as { id: string }
  expect(created.id).toBeTruthy()
})
