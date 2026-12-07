/**
 * Public legal pages & acknowledgement banner (plan 20.1)
 */
import { test, expect, injectToken } from '../fixtures/test.js'

const apiBase = process.env.E2E_API_URL ?? 'http://localhost:8080'

test.describe('Legal acknowledgement banner', () => {
  // Password signup records acceptance of the current policy versions (the signup form links
  // them), so a brand-new account has nothing pending and must not see the update banner. The
  // banner's acknowledge flow is covered by legal-update-banner.test.tsx.
  test('new signup has accepted current policies and sees no banner', async ({ page }) => {
    const email = `e2e-legal-${Date.now()}@test.invalid`
    const password = 'E2eTestPass1!Extra'

    const signupRes = await fetch(`${apiBase}/api/v1/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName: 'Legal E2E' }),
    })
    expect(signupRes.ok).toBeTruthy()
    const { access_token: token } = (await signupRes.json()) as { access_token: string }

    const pendingRes = await fetch(`${apiBase}/api/v1/legal/pending`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(pendingRes.ok).toBeTruthy()
    const pending = (await pendingRes.json()) as { documents: unknown[] }
    expect(pending.documents ?? []).toHaveLength(0)

    await injectToken(page, token)
    await page.goto('/dashboard')
    await expect(page.getByRole('main')).toBeVisible({ timeout: 15000 })
    await expect(page.getByRole('region', { name: /legal policy update/i })).toHaveCount(0)
  })
})
