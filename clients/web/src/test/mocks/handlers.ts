import { http, HttpResponse, ws } from 'msw'

const mockUserId = '00000000-0000-0000-0000-000000000001'

const communicationMailboxWs = ws.link('ws://localhost:8080/api/v1/communication/ws')

/**
 * Default happy-path handlers. Override per test with server.use(...) for TDD (errors, edge cases).
 */
export const handlers = [
  http.post('http://localhost:8080/api/v1/courses', async () => {
    return HttpResponse.json({
      id: '00000000-0000-0000-0000-000000000099',
      courseCode: 'C-TEST01',
      title: 'Test course',
      description: '',
      heroImageUrl: null,
      heroImageObjectPosition: null,
      startsAt: null,
      endsAt: null,
      visibleFrom: null,
      hiddenAt: null,
      scheduleMode: 'fixed',
      relativeEndAfter: null,
      relativeHiddenAfter: null,
      relativeScheduleAnchorAt: null,
      published: false,
      archived: false,
      markdownThemePreset: 'classic',
      markdownThemeCustom: null,
      gradingScale: 'letter_standard',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  }),
  http.get('http://localhost:8080/api/v1/me/permissions', () => {
    return HttpResponse.json({
      permissionStrings: ['global:app:rbac:manage'],
    })
  }),
  http.get('http://localhost:8080/api/v1/search', () => {
    return HttpResponse.json({
      courses: [],
      people: [],
    })
  }),
  http.get('http://localhost:8080/api/v1/search/query', () => {
    return HttpResponse.json({
      groups: [],
      tookMs: 0,
    })
  }),
  http.get('http://localhost:8080/api/v1/courses', () => {
    return HttpResponse.json({ courses: [] })
  }),
  http.get('http://localhost:8080/api/v1/settings/account', () => {
    return HttpResponse.json({
      email: 'learner@example.com',
      displayName: null,
      firstName: null,
      lastName: null,
      avatarUrl: null,
      uiTheme: 'light',
      sid: null,
      sessionManagementUiEnabled: false,
    })
  }),
  http.get('http://localhost:8080/api/v1/me/sessions', () => {
    return HttpResponse.json({ sessions: [] })
  }),
  http.get('http://localhost:8080/api/v1/communication/unread-count', () => {
    return HttpResponse.json({ unread_inbox: 0 })
  }),
  http.get('http://localhost:8080/api/v1/auth/saml/status', () => {
    return HttpResponse.json({ enabled: false })
  }),
  http.get('http://localhost:8080/api/v1/auth/oidc/status', () => {
    return HttpResponse.json({ enabled: false, providers: [], custom: [] })
  }),
  http.post('http://localhost:8080/api/v1/auth/password-check', () => {
    return HttpResponse.json({ ok: true, breached: false, breachCheckAvailable: true, violations: [] })
  }),
  http.get('http://localhost:8080/api/v1/auth/password-policy', () => {
    return HttpResponse.json({
      minLength: 8,
      requireUpper: false,
      requireLower: false,
      requireDigit: false,
      requireSpecial: false,
      checkHibp: true,
    })
  }),
  http.get('http://localhost:8080/api/v1/timezones', () => {
    return HttpResponse.json({
      timezones: [
        { id: 'America/New_York', offsetMinutes: -300 },
        { id: 'Asia/Tokyo', offsetMinutes: 540 },
        { id: 'UTC', offsetMinutes: 0 },
      ],
    })
  }),
  http.post('http://localhost:8080/api/v1/auth/change-password', () => {
    return HttpResponse.json({ message: 'Your password has been updated.' })
  }),
  http.post('http://localhost:8080/api/v1/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email: string; password: string }
    return HttpResponse.json({
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_in: 900,
      token_type: 'Bearer',
      user: {
        id: mockUserId,
        email: body.email,
        displayName: null as string | null,
        firstName: null as string | null,
        lastName: null as string | null,
        avatarUrl: null as string | null,
        uiTheme: 'light',
      },
    })
  }),
  http.get('http://localhost:8080/api/v1/settings/roles/:roleId/users', () => {
    return HttpResponse.json({ users: [] })
  }),
  http.get('http://localhost:8080/api/v1/settings/roles/:roleId/users/eligible', () => {
    return HttpResponse.json({ users: [] })
  }),
  http.post('http://localhost:8080/api/v1/settings/roles/:roleId/users', () => {
    return new HttpResponse(null, { status: 204 })
  }),
  http.delete('http://localhost:8080/api/v1/settings/roles/:roleId/users/:userId', () => {
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('http://localhost:8080/api/v1/me/reading-preferences', () => {
    return HttpResponse.json({
      fontFace: 'default',
      letterSpacing: 'normal',
      wordSpacing: 'normal',
      lineHeight: 'normal',
      rulerEnabled: false,
      rulerColor: 'yellow',
      updatedAt: new Date().toISOString(),
    })
  }),
  http.patch('http://localhost:8080/api/v1/me/reading-preferences', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    return HttpResponse.json({
      fontFace: body.fontFace ?? 'default',
      letterSpacing: body.letterSpacing ?? 'normal',
      wordSpacing: body.wordSpacing ?? 'normal',
      lineHeight: body.lineHeight ?? 'normal',
      rulerEnabled: body.rulerEnabled ?? false,
      rulerColor: body.rulerColor ?? 'yellow',
      updatedAt: new Date().toISOString(),
    })
  }),
  communicationMailboxWs.addEventListener('connection', () => {
    /* Accept mailbox WS; client only needs connect + optional auth message. */
  }),

  http.get('http://localhost:8080/api/v1/platform/features', () => {
    return HttpResponse.json({})
  }),
  http.get('http://localhost:8080/api/v1/me/onboarding-status', () => {
    return HttpResponse.json({ completed: true, step: 6, shouldShowFlow: false })
  }),
  http.get('http://localhost:8080/api/v1/me/goals', () => {
    return HttpResponse.json({ goals: null })
  }),
  http.post('http://localhost:8080/api/v1/auth/signup', async ({ request }) => {
    const body = (await request.json()) as {
      email: string
      password: string
      display_name?: string
    }
    const displayName = body.display_name?.trim() || null
    return HttpResponse.json({
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
      expires_in: 900,
      token_type: 'Bearer',
      user: {
        id: mockUserId,
        email: body.email,
        displayName,
        firstName: null as string | null,
        lastName: null as string | null,
        avatarUrl: null as string | null,
        uiTheme: 'light',
      },
    })
  }),
]
