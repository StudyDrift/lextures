import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from '../../app'
import { PermissionsProvider } from '../../context/permissions-provider'
import { server } from '../../test/mocks/server'
import { renderWithRouter } from '../../test/render'
import Signup from '../signup'

function PathProbe() {
  const loc = useLocation()
  return <div data-testid="path">{`${loc.pathname}${loc.search}`}</div>
}

describe('Signup', () => {
  it('renders create account heading', () => {
    renderWithRouter(<Signup />, { route: '/signup', path: '/signup' })
    expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/^email$/i)).not.toHaveAttribute('placeholder', 'you@school.edu')
    expect(screen.getByRole('group', { name: /how will you use lextures/i })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /teaching my own children at home/i })).toBeChecked()
    expect(screen.getByRole('radio', { name: /my child's school uses lextures/i })).not.toBeChecked()
  })

  it('sends account_type parent only for the school view-only choice', async () => {
    const bodies: Array<Record<string, unknown>> = []
    server.use(
      http.post('http://localhost:8080/api/v1/auth/signup', async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>)
        return HttpResponse.json({ message: 'stop here' }, { status: 400 })
      }),
    )
    const { user } = renderWithRouter(<Signup />, { route: '/signup', path: '/signup' })
    await user.type(screen.getByLabelText(/^email$/i), 'new@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password12')

    await user.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).not.toHaveProperty('account_type')

    await user.click(screen.getByRole('radio', { name: /my child's school uses lextures/i }))
    await user.click(screen.getByRole('button', { name: /create account/i }))
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toMatchObject({ account_type: 'parent' })
  })

  it('shows Terms and Privacy consent text with links to the marketing site', () => {
    renderWithRouter(<Signup />, { route: '/signup', path: '/signup' })
    expect(screen.getByTestId('auth-legal-notice')).toHaveTextContent(/by creating an account, you agree to/i)
    expect(screen.getByRole('link', { name: /terms of service/i })).toHaveAttribute(
      'href',
      'https://lextures.com/terms',
    )
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      'https://lextures.com/privacy',
    )
  })

  it('submits email and password and navigates to the dashboard', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/signup']}>
        <PermissionsProvider>
          <App />
        </PermissionsProvider>
      </MemoryRouter>,
    )

    await screen.findByLabelText(/^email$/i)
    await user.type(screen.getByLabelText(/^email$/i), 'new@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password12')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^dashboard$/i })).toBeInTheDocument()
    }, { timeout: 15_000 })
  })

  it('navigates to the dashboard when a display name is provided', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/signup']}>
        <PermissionsProvider>
          <App />
        </PermissionsProvider>
      </MemoryRouter>,
    )

    await screen.findByLabelText(/^email$/i)
    await user.type(screen.getByLabelText(/display name/i), 'Alex')
    await user.type(screen.getByLabelText(/^email$/i), 'alex@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password12')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /^dashboard$/i })).toBeInTheDocument()
    }, { timeout: 15_000 })
  })

  it('returns to the original marketplace path after creating an account', async () => {
    const dest = '/marketplace/ai-essentials-c-hupcnf'
    const user = userEvent.setup()
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/signup', search: `?next=${encodeURIComponent(dest)}`, state: { from: dest } }]}
      >
        <Routes>
          <Route path="/signup" element={<Signup />} />
          <Route path="/marketplace/:slug" element={<PathProbe />} />
          <Route path="/" element={<PathProbe />} />
        </Routes>
      </MemoryRouter>,
    )

    await user.type(screen.getByLabelText(/^email$/i), 'new@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password12')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByTestId('path')).toHaveTextContent(dest)
  })

  it('shows a friendly error when signup fails at the network layer', async () => {
    server.use(
      http.post('http://localhost:8080/api/v1/auth/signup', () => HttpResponse.error()),
    )

    const { user } = renderWithRouter(<Signup />, { route: '/signup', path: '/signup' })

    await user.type(screen.getByLabelText(/^email$/i), 'a@b.c')
    await user.type(screen.getByLabelText(/^password$/i), 'password12')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => {
      expect(
        screen.getByText(/Could not reach the server\. Is the API running\?/),
      ).toBeInTheDocument()
    })
  })
})
