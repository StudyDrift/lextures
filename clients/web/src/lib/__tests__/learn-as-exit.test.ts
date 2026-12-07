import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { clearImpersonationToken, getAccessToken, getImpersonationToken, setAccessToken } from '../auth'
import {
  exitLearnAsToParent,
  LearnAsExitError,
  startLearnAs,
} from '../managed-learners-api'
import { clearSessionTokens, getRefreshToken, setRefreshToken } from '../session-tokens'
import { server } from '../../test/mocks/server'

const API = 'http://localhost:8080'

describe('Learn-as exit gate (C5)', () => {
  beforeEach(() => {
    clearImpersonationToken()
    clearSessionTokens()
  })
  afterEach(() => {
    clearImpersonationToken()
    clearSessionTokens()
  })

  it('drops the parent tokens from the browser when Learn-as starts and revokes the refresh token', async () => {
    setAccessToken('parent-access')
    setRefreshToken('parent-refresh')
    let revoked: unknown = null
    server.use(
      http.post(`${API}/api/v1/me/dependents/kid-1/sessions`, () => HttpResponse.json({ accessToken: 'kid-token' })),
      http.post(`${API}/api/v1/auth/logout`, async ({ request }) => {
        revoked = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    await startLearnAs('kid-1')
    expect(getImpersonationToken()).toBe('kid-token')
    expect(getAccessToken()).toBe('kid-token')
    expect(getRefreshToken()).toBeNull()
    expect(revoked).toEqual({ refresh_token: 'parent-refresh' })
  })

  it('restores the parent only with the server-issued session after the password check', async () => {
    setAccessToken('kid-token')
    localStorage.setItem('studydrift_impersonation_token', 'kid-token')
    let body: unknown = null
    server.use(
      http.post(`${API}/api/v1/me/dependents/sessions/current/exit`, async ({ request }) => {
        body = await request.json()
        expect(request.headers.get('Authorization')).toBe('Bearer kid-token')
        return HttpResponse.json({ access_token: 'parent-new', refresh_token: 'refresh-new', token_type: 'Bearer', user: {} })
      }),
    )
    await expect(exitLearnAsToParent('correct horse')).resolves.toBe('restored')
    expect(body).toEqual({ password: 'correct horse' })
    expect(getImpersonationToken()).toBeNull()
    expect(getAccessToken()).toBe('parent-new')
    expect(getRefreshToken()).toBe('refresh-new')
  })

  it('keeps the learner signed in when the password is wrong', async () => {
    localStorage.setItem('studydrift_impersonation_token', 'kid-token')
    server.use(
      http.post(`${API}/api/v1/me/dependents/sessions/current/exit`, () =>
        HttpResponse.json({ error: { code: 'INVALID_CREDENTIALS', message: 'no' } }, { status: 403 }),
      ),
    )
    await expect(exitLearnAsToParent('guess')).rejects.toBeInstanceOf(LearnAsExitError)
    expect(getImpersonationToken()).toBe('kid-token')
  })

  it('sends the parent to sign in when the learner session has expired', async () => {
    localStorage.setItem('studydrift_impersonation_token', 'kid-token')
    server.use(
      http.post(`${API}/api/v1/me/dependents/sessions/current/exit`, () =>
        HttpResponse.json({ error: { code: 'UNAUTHORIZED', message: 'expired' } }, { status: 401 }),
      ),
    )
    await expect(exitLearnAsToParent('pw')).resolves.toBe('sign-in')
    expect(getImpersonationToken()).toBeNull()
    expect(getAccessToken()).toBeNull()
  })
})
