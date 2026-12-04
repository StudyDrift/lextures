/**
 * Collaborative documents (plan 6.5)
 *
 * Checklist coverage:
 *   [x] Collab docs page gated behind feature flag
 *   [x] Enable feature → page loads with empty state
 *   [x] Create a doc via API → appears in the list
 *   [x] Create a doc via UI → appears in the list
 *   [x] Navigate into a doc → editor renders with status indicator
 *   [x] Delete a doc via UI (instructor only)
 */
import { test, expect } from '../fixtures/test.js'
import type { Page } from '@playwright/test'
import {
  apiCreateCollabDoc,
  apiDeleteCollabDoc,
  apiEnableCollabDocs,
  apiListCollabDocs,
  apiPatchCourseFeatures,
} from '../fixtures/api.js'

function expectCollabConnectionStatus(page: Page) {
  return expect(page.getByTestId('collab-connection-status'))
}

test.describe('Collaborative documents', () => {
  // -----------------------------------------------------------------------
  // Feature gate
  // -----------------------------------------------------------------------
  test('collab docs page shows feature-disabled message when feature is off', async ({
    coursePage: page,
    seededCourse,
  }) => {
    // seededCourse enables collab docs; turn it off for the gate assertion.
    await apiPatchCourseFeatures(seededCourse.instructorToken, seededCourse.courseCode, {
      collabDocsEnabled: false,
    })
    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    await expect(
      page.getByText(/not enabled/i),
    ).toBeVisible({ timeout: 8000 })
    // The create button must not be present when the feature is disabled.
    await expect(page.getByRole('button', { name: /new document/i })).not.toBeVisible()
  })

  // -----------------------------------------------------------------------
  // Enabled state: list view
  // -----------------------------------------------------------------------
  test('collab docs page loads when feature is enabled', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    await expect(
      page.getByRole('heading', { name: /collaborative documents/i }).first(),
    ).toBeVisible({ timeout: 15000 })
  })

  test('doc created via API appears in the list', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'API Created Doc',
    )

    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    await expect(page.getByText(doc.title)).toBeVisible({ timeout: 8000 })
  })

  test('whiteboard doc shows whiteboard label in list', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'My Whiteboard',
      'whiteboard',
    )

    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    await expect(page.getByText('My Whiteboard')).toBeVisible({ timeout: 8000 })
    await expect(page.getByText(/whiteboard/i).first()).toBeVisible()
  })

  // -----------------------------------------------------------------------
  // Create via UI
  // -----------------------------------------------------------------------
  test('create a doc via UI → doc appears in list', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)

    const newDocBtn = page.getByRole('button', { name: /new document/i })
    await expect(newDocBtn).toBeVisible({ timeout: 8000 })
    await newDocBtn.click()

    const titleInput = page.getByRole('textbox', { name: /document title/i })
    await expect(titleInput).toBeVisible()
    const docTitle = `UI Doc ${Date.now()}`
    await titleInput.fill(docTitle)

    await page.getByRole('button', { name: /^create$/i }).click()

    await expect(page.getByText(docTitle)).toBeVisible({ timeout: 8000 })
  })

  test('cancel new doc form dismisses without creating', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)

    await page.getByRole('button', { name: /new document/i }).click()
    await expect(page.getByRole('textbox', { name: /document title/i })).toBeVisible()

    await page.getByRole('button', { name: /cancel/i }).click()

    // Form should be gone, new document button should be visible again.
    await expect(page.getByRole('textbox', { name: /document title/i })).not.toBeVisible()
    await expect(page.getByRole('button', { name: /new document/i })).toBeVisible()
  })

  // -----------------------------------------------------------------------
  // Editor view
  // -----------------------------------------------------------------------
  test('clicking a doc navigates to the editor page', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'Editor Test Doc',
    )

    const docPath = `/courses/${seededCourse.courseCode}/collab-docs/${doc.id}`
    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    const docLink = page.locator(`a[href="${docPath}"]`)
    await expect(docLink).toBeVisible({ timeout: 8000 })

    const docApiPath = `/api/v1/courses/${encodeURIComponent(seededCourse.courseCode)}/collab-docs/${doc.id}`
    await Promise.all([
      page.waitForURL(new RegExp(`${doc.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)),
      page.waitForResponse(
        (response) =>
          response.url().includes(docApiPath)
          && response.request().method() === 'GET'
          && response.ok(),
      ),
      docLink.click(),
    ])
    await expect(page.getByTestId('collab-doc-back-link')).toBeVisible({ timeout: 15000 })
    await expectCollabConnectionStatus(page).toBeVisible({ timeout: 15000 })
  })

  test('direct URL to doc shows editor with status indicator', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'Direct URL Doc',
    )

    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs/${doc.id}`)
    // Should show the connection status bar (Live / Connecting… / Offline).
    await expectCollabConnectionStatus(page).toBeVisible({ timeout: 15000 })
  })

  // QA M9: the relay sent a zero-length SyncStep1 payload, so Yjs threw
  // "Unexpected end of array" on every open. The handshake must decode cleanly and edits
  // must survive a reload.
  test('API-created doc syncs without Yjs decode errors and persists edits', async ({
    coursePage: page,
    seededCourse,
  }) => {
    const yjsErrors: string[] = []
    const isYjsError = (text: string) => /unexpected end of array|yjs update/i.test(text)
    page.on('pageerror', (err) => {
      if (isYjsError(err.message)) yjsErrors.push(err.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error' && isYjsError(msg.text())) yjsErrors.push(msg.text())
    })

    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'Sync Handshake Doc',
    )

    const url = `/courses/${seededCourse.courseCode}/collab-docs/${doc.id}`
    await page.goto(url)
    await expectCollabConnectionStatus(page).toHaveText(/live/i, { timeout: 15000 })
    const editor = page.locator('[contenteditable="true"]').first()
    await expect(editor).toBeVisible({ timeout: 15000 })
    await editor.click()
    const marker = `m9-${Date.now()}`
    await page.keyboard.type(marker)
    await expect(editor).toContainText(marker)

    // The relay persists updates asynchronously; reload until the stored state comes back.
    await expect(async () => {
      await page.reload()
      await expectCollabConnectionStatus(page).toHaveText(/live/i, { timeout: 10000 })
      await expect(page.locator('[contenteditable="true"]').first()).toContainText(marker, {
        timeout: 5000,
      })
    }).toPass({ timeout: 30000 })
    expect(yjsErrors, 'Yjs sync errors').toEqual([])
  })

  // -----------------------------------------------------------------------
  // Delete
  // -----------------------------------------------------------------------
  test('instructor can delete a doc via UI', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'Doc To Delete',
    )

    await page.goto(`/courses/${seededCourse.courseCode}/collab-docs`)
    await expect(page.getByText(doc.title)).toBeVisible({ timeout: 8000 })

    await page.getByRole('button', { name: new RegExp(`delete.*${doc.title}`, 'i') }).click()

    const dialog = page.getByRole('dialog', { name: /delete this document/i })
    await expect(dialog).toBeVisible({ timeout: 5000 })
    await dialog.getByRole('button', { name: /^delete$/i }).click()

    await expect(page.getByText(doc.title)).not.toBeVisible({ timeout: 8000 })
  })

  // -----------------------------------------------------------------------
  // API-level: list/create/delete round-trip
  // -----------------------------------------------------------------------
  test('API: list is empty initially, create appears, delete removes it', async ({
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)

    const before = await apiListCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    expect(before).toHaveLength(0)

    const doc = await apiCreateCollabDoc(
      seededCourse.instructorToken,
      seededCourse.courseCode,
      'Round Trip Doc',
    )
    expect(doc.id).toBeTruthy()
    expect(doc.title).toBe('Round Trip Doc')
    expect(doc.docType).toBe('rich_text')

    const after = await apiListCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    expect(after).toHaveLength(1)
    expect(after[0].id).toBe(doc.id)

    await apiDeleteCollabDoc(seededCourse.instructorToken, seededCourse.courseCode, doc.id)

    const afterDelete = await apiListCollabDocs(
      seededCourse.instructorToken,
      seededCourse.courseCode,
    )
    expect(afterDelete).toHaveLength(0)
  })

  // -----------------------------------------------------------------------
  // Sidebar navigation
  // -----------------------------------------------------------------------
  test('collab docs link appears in sidebar when feature is enabled', async ({
    coursePage: page,
    seededCourse,
  }) => {
    await apiEnableCollabDocs(seededCourse.instructorToken, seededCourse.courseCode)
    await page.goto(`/courses/${seededCourse.courseCode}`)
    await expect(
      page.getByRole('link', { name: /collab|collaborative|documents/i }),
    ).toBeVisible({ timeout: 8000 })
  })
})
