import { render, screen } from '@testing-library/react'
import { MemoryRouter, Outlet, Route, Routes, useOutletContext } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RequireCoursePermission } from '../require-course-permission'

const usePermissions = vi.fn()

vi.mock('../../context/use-permissions', () => ({
  usePermissions: () => usePermissions(),
}))

function CourseLayout() {
  return <Outlet context={{ courseName: 'Biology' }} />
}

function InstructorPage() {
  const ctx = useOutletContext<{ courseName: string }>()
  return <div>Instructor page for {ctx.courseName}</div>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/courses/:courseCode" element={<CourseLayout />}>
          <Route index element={<div>Course home</div>} />
          <Route element={<RequireCoursePermission capability="gradebook" />}>
            <Route path="event-log" element={<InstructorPage />} />
          </Route>
          <Route element={<RequireCoursePermission capability="question-bank" />}>
            <Route path="questions" element={<InstructorPage />} />
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

function grants(list: string[], extra: Record<string, unknown> = {}) {
  usePermissions.mockReturnValue({
    loading: false,
    loadedCourseCode: 'C-1',
    allows: (p: string) => list.includes(p),
    ...extra,
  })
}

describe('RequireCoursePermission', () => {
  beforeEach(() => {
    usePermissions.mockReset()
  })

  it('renders the page and forwards outlet context when the gradebook permission is granted', () => {
    grants(['course:C-1:gradebook:view'])
    renderAt('/courses/C-1/event-log')
    expect(screen.getByText('Instructor page for Biology')).toBeInTheDocument()
  })

  it('redirects a student to the course home instead of rendering the page shell', () => {
    grants([])
    renderAt('/courses/C-1/event-log')
    expect(screen.getByText('Course home')).toBeInTheDocument()
    expect(screen.queryByText(/Instructor page/)).toBeNull()
  })

  it('uses the question-bank permission for question bank routes', () => {
    grants(['course:C-1:gradebook:view'])
    renderAt('/courses/C-1/questions')
    expect(screen.getByText('Course home')).toBeInTheDocument()

    grants(['course:C-1:items:create'])
    renderAt('/courses/C-1/questions')
    expect(screen.getByText('Instructor page for Biology')).toBeInTheDocument()
  })

  it('waits while permissions load', () => {
    grants([], { loading: true })
    renderAt('/courses/C-1/event-log')
    expect(screen.queryByText('Course home')).toBeNull()
    expect(screen.queryByText(/Instructor page/)).toBeNull()
  })

  it('waits while permissions are still those of a different course', () => {
    grants(['course:C-1:gradebook:view'], { loadedCourseCode: 'C-OTHER' })
    renderAt('/courses/C-1/event-log')
    expect(screen.queryByText('Course home')).toBeNull()
    expect(screen.queryByText(/Instructor page/)).toBeNull()
  })
})
