import type { ComponentType } from 'react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router'
import { I18nProvider, useI18n } from '../lib/i18n'
import { ToastProvider } from '../components/ui/feedback'
import { SessionProvider, useSession } from './session'
import { LiveShell } from './ui'
import { InvitePage, LoginPage } from './pages/auth'
import { ChoosePage, HomeRedirect } from './pages/home'
import { AcademyGuard, AcademyHome, ReportEditor, ReviewQueue, StaffPlayer, SubmissionQueue } from './pages/staff'
import { ChildGuard, ChildHome, ConsentPage, ReportView } from './pages/family'
import { AttendancePage } from './pages/card'
import { NotificationsPage } from './pages/notifications'

/**
 * Remounts a page whenever the given route parameter changes, so no state, request or video from
 * the previous child/report/academy can survive into the next one.
 */
function keyedBy(param: string, Page: ComponentType) {
  return function Keyed() {
    const value = useParams()[param]
    return <Page key={value} />
  }
}
const KeyedAcademyHome = keyedBy('academyId', AcademyHome)
const KeyedStaffPlayer = keyedBy('playerId', StaffPlayer)
const KeyedReportEditor = keyedBy('reportId', ReportEditor)
const KeyedReview = keyedBy('academyId', ReviewQueue)
const KeyedSubmissions = keyedBy('academyId', SubmissionQueue)
const KeyedAttendance = keyedBy('academyId', AttendancePage)
const KeyedChildHome = keyedBy('playerId', ChildHome)
const KeyedConsent = keyedBy('playerId', ConsentPage)
const KeyedReportView = keyedBy('reportId', ReportView)

function RequireAuth() {
  const { token } = useSession()
  const { pathname, search } = useLocation()
  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />
  return <Outlet />
}

function NotFound() {
  const { t } = useI18n()
  return <p className="py-10 text-center font-bold text-ink-2">{t('الصفحة غير موجودة', 'Page not found')}</p>
}

export function LiveRoutes() {
  return (
    <Routes>
      <Route element={<LiveShell />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/choose" element={<ChoosePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/academy/:academyId" element={<AcademyGuard />}>
            <Route index element={<KeyedAcademyHome />} />
            <Route path="review" element={<KeyedReview />} />
            <Route path="submissions" element={<KeyedSubmissions />} />
            <Route path="attendance" element={<KeyedAttendance />} />
            <Route path="players/:playerId" element={<KeyedStaffPlayer />} />
            <Route path="reports/:reportId" element={<KeyedReportEditor />} />
          </Route>
          <Route path="/child/:playerId" element={<ChildGuard />}>
            <Route index element={<KeyedChildHome />} />
            <Route path="consent" element={<KeyedConsent />} />
            <Route path="reports/:reportId" element={<KeyedReportView />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

function ConfigProblem({ problem }: { problem: string }) {
  return (
    <main className="mx-auto max-w-lg space-y-3 p-8" dir="ltr">
      <h1 className="text-[20px] font-extrabold">Live mode is not configured</h1>
      <p className="text-ink-2">{problem}. Set VITE_API_URL at build time (see .env.example). The app does not fall back to demo data.</p>
    </main>
  )
}

export default function LiveApp({ apiUrl, problem }: { apiUrl: string | null; problem: string | null }) {
  if (!apiUrl) return <ConfigProblem problem={problem ?? 'VITE_API_URL is not set'} />
  return (
    <I18nProvider>
      <ToastProvider>
        <SessionProvider apiUrl={apiUrl}>
          <HashRouter>
            <LiveRoutes />
          </HashRouter>
        </SessionProvider>
      </ToastProvider>
    </I18nProvider>
  )
}
