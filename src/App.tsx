import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminShell } from './components/layout/AdminShell'
import { ScrollToHash } from './components/layout/ScrollToHash'
import { SiteLayout } from './components/layout/SiteLayout'
import { TeacherShell } from './components/layout/TeacherShell'
import { AuthProvider } from './contexts/AuthContext'
import { AdminPage } from './pages/AdminPage'
import { AdminClassesPage } from './pages/AdminClassesPage'
import { AdminLessonRecordsPage } from './pages/AdminLessonRecordsPage'
import { AdminSchoolProfilePage } from './pages/AdminSchoolProfilePage'
import { AdminTeachersPage } from './pages/AdminTeachersPage'
import { AuthPage } from './pages/AuthPage'
import { LandingPage } from './pages/LandingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { TeacherPage } from './pages/TeacherPage'
import { TeacherLessonsPage } from './pages/TeacherLessonsPage'
import { TeacherPlannerPage } from './pages/TeacherPlannerPage'

const pageTitles: Record<string, string> = {
  '/': 'Emotional intelligence curriculum',
  '/login': 'Log in',
  '/signup': 'Register your school',
  '/admin': 'Administrator overview',
  '/admin/classes': 'Classes',
  '/admin/teachers': 'Teachers',
  '/admin/lesson-records': 'Lesson records',
  '/admin/school-profile': 'School profile',
  '/teacher': 'Teacher dashboard',
  '/teacher/planner': 'Lesson planner',
  '/teacher/lessons': 'My lessons',
}

function RouteDocumentTitle() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const loginRole = new URLSearchParams(search).get('role')
    const title =
      pathname === '/login'
        ? loginRole === 'admin'
          ? 'School administrator login'
          : 'Teacher login'
        : pageTitles[pathname] ?? 'Page not found'
    document.title = `${title} | EMOTIQ`
  }, [pathname, search])
  return null
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <RouteDocumentTitle />
        <ScrollToHash />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<ProtectedRoute allowedRole="admin" />}>
            <Route path="/admin" element={<AdminShell />}>
              <Route index element={<AdminPage />} />
              <Route path="classes" element={<AdminClassesPage />} />
              <Route path="teachers" element={<AdminTeachersPage />} />
              <Route path="lesson-records" element={<AdminLessonRecordsPage />} />
              <Route path="school-profile" element={<AdminSchoolProfilePage />} />
            </Route>
          </Route>
          <Route element={<ProtectedRoute allowedRole="teacher" />}>
            <Route path="/teacher" element={<TeacherShell />}>
              <Route index element={<TeacherPage />} />
              <Route path="planner" element={<TeacherPlannerPage />} />
              <Route path="lessons" element={<TeacherLessonsPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
