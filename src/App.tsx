import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router'
import { I18nProvider } from './lib/i18n'
import { StoreProvider } from './lib/store'
import { ToastProvider, LoadingSkeleton } from './components/ui/feedback'
import { DeviceFrame, DeviceProvider, LaterBanner, PrototypeToolbar, isEmbedded, useDevice } from './components/layout/prototype'
import { AppShell, AuthLayout, PublicLayout, ReferenceLayout } from './components/layout/shell'
import { SpotlightMomentProvider } from './components/signature/moment'

const p = (loader: () => Promise<{ default: ComponentType }>) => lazy(loader)

// Public
const Landing = p(() => import('./pages/public/Landing'))
const Discover = p(() => import('./pages/public/Discover'))
const SearchResults = p(() => import('./pages/public/SearchResults'))
const PublicPlayer = p(() => import('./pages/public/PublicPlayer'))
const PublicAcademy = p(() => import('./pages/public/PublicAcademy'))
const PublicTournament = p(() => import('./pages/public/PublicTournament'))
// Auth & onboarding
const RoleSelect = p(() => import('./pages/auth/RoleSelect'))
const PlayerOnboarding = p(() => import('./pages/auth/PlayerOnboarding'))
const SignIn = p(() => import('./pages/auth/SignIn'))
const SignUp = p(() => import('./pages/auth/SignUp'))
const Otp = p(() => import('./pages/auth/Otp'))
const AcademyOnboarding = p(() => import('./pages/auth/AcademyOnboarding'))
const InvitationStatus = p(() => import('./pages/auth/InvitationStatus'))
// Academy
const AcademyDashboard = p(() => import('./pages/academy/Dashboard'))
const Branches = p(() => import('./pages/academy/Branches'))
const Teams = p(() => import('./pages/academy/Teams'))
const TeamDetail = p(() => import('./pages/academy/TeamDetail'))
const PlayersDirectory = p(() => import('./pages/academy/Players'))
const PlayerDetail = p(() => import('./pages/academy/PlayerDetail'))
const Invitations = p(() => import('./pages/academy/Invitations'))
const AcademyRequests = p(() => import('./pages/academy/Requests'))
const Staff = p(() => import('./pages/academy/Staff'))
// Coach
const CoachDashboard = p(() => import('./pages/coach/Dashboard'))
const TeamPerformance = p(() => import('./pages/coach/Performance'))
const DevReport = p(() => import('./pages/coach/DevReport'))
const ClipReview = p(() => import('./pages/coach/ClipReview'))
const CoachNotes = p(() => import('./pages/coach/Notes'))
const CoachDrills = p(() => import('./pages/coach/Drills'))
// Media
const MediaDashboard = p(() => import('./pages/media/Dashboard'))
const MediaUpload = p(() => import('./pages/media/Upload'))
const MediaProcessing = p(() => import('./pages/media/Processing'))
const MediaEditor = p(() => import('./pages/media/Editor'))
const MediaPublish = p(() => import('./pages/media/Publish'))
// Player
const PlayerDashboard = p(() => import('./pages/player/Dashboard'))
const PlayerProfileEdit = p(() => import('./pages/player/ProfileEdit'))
const PlayerVideos = p(() => import('./pages/player/Videos'))
const PlayerAchievements = p(() => import('./pages/player/Achievements'))
const PlayerDrill = p(() => import('./pages/player/Drill'))
// Guardian
const GuardianDashboard = p(() => import('./pages/guardian/Dashboard'))
const GuardianConsent = p(() => import('./pages/guardian/Consent'))
const GuardianPrivacy = p(() => import('./pages/guardian/Privacy'))
const GuardianActivity = p(() => import('./pages/guardian/Activity'))
const GuardianReports = p(() => import('./pages/guardian/Reports'))
// Scout
const ScoutDashboard = p(() => import('./pages/scout/Dashboard'))
const ScoutSearch = p(() => import('./pages/scout/Search'))
const ScoutCompare = p(() => import('./pages/scout/Compare'))
const Shortlists = p(() => import('./pages/scout/Shortlists'))
const ShortlistDetail = p(() => import('./pages/scout/ShortlistDetail'))
const ContactRequest = p(() => import('./pages/scout/ContactRequest'))
// Tournament
const TournamentDashboard = p(() => import('./pages/tournament/Dashboard'))
const TournamentSetup = p(() => import('./pages/tournament/Setup'))
const TournamentFixtures = p(() => import('./pages/tournament/Fixtures'))
const TournamentMedia = p(() => import('./pages/tournament/Media'))
// Admin
const AdminOverview = p(() => import('./pages/admin/Overview'))
const AdminOrganizations = p(() => import('./pages/admin/Organizations'))
const AdminPlans = p(() => import('./pages/admin/Plans'))
const AdminSafeguarding = p(() => import('./pages/admin/Safeguarding'))
const AdminSupport = p(() => import('./pages/admin/Support'))
// Reference
const Journeys = p(() => import('./pages/system/Journeys'))
const DesignSystem = p(() => import('./pages/system/DesignSystem'))
const Notifications = p(() => import('./pages/system/Notifications'))
const NotFound = p(() => import('./pages/system/NotFound'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

export function AppRoutes() {
  return (
    <Suspense fallback={<div className="p-6"><LoadingSkeleton /></div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="discover" element={<Discover />} />
          <Route path="search" element={<SearchResults />} />
          <Route path="p/:playerId" element={<PublicPlayer />} />
          <Route path="a/:academyId" element={<PublicAcademy />} />
          <Route path="t/:tournamentId" element={<PublicTournament />} />
        </Route>

        <Route element={<AuthLayout />}>
          <Route path="auth/role" element={<RoleSelect />} />
          <Route path="auth/sign-in" element={<SignIn />} />
          <Route path="auth/sign-up" element={<SignUp />} />
          <Route path="auth/otp" element={<Otp />} />
          <Route path="invite/:requestId?" element={<InvitationStatus />} />
        </Route>
        <Route path="onboarding/player" element={<PlayerOnboarding />} />
        <Route element={<ReferenceLayout />}>
          <Route path="onboarding/academy" element={<AcademyOnboarding />} />
          <Route path="journeys" element={<Journeys />} />
          <Route path="design-system" element={<DesignSystem />} />
          <Route path="notifications" element={<Notifications />} />
        </Route>

        <Route path="academy" element={<AppShell area="academy" />}>
          <Route index element={<AcademyDashboard />} />
          <Route path="branches" element={<Branches />} />
          <Route path="teams" element={<Teams />} />
          <Route path="teams/:teamId" element={<TeamDetail />} />
          <Route path="players" element={<PlayersDirectory />} />
          <Route path="players/:playerId" element={<PlayerDetail />} />
          <Route path="invitations" element={<Invitations />} />
          <Route path="requests" element={<AcademyRequests />} />
          <Route path="staff" element={<Staff />} />
        </Route>

        <Route path="coach" element={<AppShell area="coach" />}>
          <Route index element={<CoachDashboard />} />
          <Route path="performance" element={<TeamPerformance />} />
          <Route path="players/:playerId/report" element={<DevReport />} />
          <Route path="clips/:videoId?" element={<ClipReview />} />
          <Route path="notes" element={<CoachNotes />} />
          <Route path="drills" element={<CoachDrills />} />
          <Route path="upload" element={<MediaUpload />} />
          <Route path="processing/:videoId?" element={<MediaProcessing />} />
        </Route>

        <Route path="media" element={<AppShell area="media" />}>
          <Route index element={<MediaDashboard />} />
          <Route path="library" element={<MediaDashboard />} />
          <Route path="published" element={<MediaDashboard />} />
          <Route path="upload" element={<MediaUpload />} />
          <Route path="processing/:videoId?" element={<MediaProcessing />} />
          <Route path="editor/:videoId?" element={<MediaEditor />} />
          <Route path="publish/:videoId?" element={<MediaPublish />} />
        </Route>

        <Route path="player" element={<AppShell area="player" />}>
          <Route index element={<PlayerDashboard />} />
          <Route path="profile" element={<PlayerProfileEdit />} />
          <Route path="videos" element={<PlayerVideos />} />
          <Route path="achievements" element={<PlayerAchievements />} />
          <Route path="drills/:assignmentId" element={<PlayerDrill />} />
        </Route>

        <Route path="guardian" element={<AppShell area="guardian" />}>
          <Route index element={<GuardianDashboard />} />
          <Route path="consent/:requestId?" element={<GuardianConsent />} />
          <Route path="privacy" element={<GuardianPrivacy />} />
          <Route path="activity" element={<GuardianActivity />} />
          <Route path="reports/:reportId?" element={<GuardianReports />} />
        </Route>

        <Route path="scout" element={<AppShell area="scout" />}>
          <Route index element={<ScoutDashboard />} />
          <Route path="search" element={<ScoutSearch />} />
          <Route path="compare" element={<ScoutCompare />} />
          <Route path="shortlists" element={<Shortlists />} />
          <Route path="shortlists/:shortlistId" element={<ShortlistDetail />} />
          <Route path="contact/:playerId" element={<ContactRequest />} />
          <Route path="requests" element={<ContactRequest />} />
        </Route>

        <Route path="tournament" element={<AppShell area="tournament" />}>
          <Route index element={<TournamentDashboard />} />
          <Route path="setup" element={<TournamentSetup />} />
          <Route path="fixtures" element={<TournamentFixtures />} />
          <Route path="media" element={<TournamentMedia />} />
        </Route>

        <Route path="admin" element={<AppShell area="admin" />}>
          <Route index element={<AdminOverview />} />
          <Route path="organizations" element={<AdminOrganizations />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="safeguarding" element={<AdminSafeguarding />} />
          <Route path="support" element={<AdminSupport />} />
        </Route>

        <Route element={<ReferenceLayout />}>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

function Frame() {
  const { device } = useDevice()
  const embedded = isEmbedded()
  return (
    <>
      <button type="button" onClick={() => document.getElementById('main')?.focus()} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:rounded-lg focus:bg-gold focus:px-3 focus:py-2 focus:font-bold focus:text-ink">
        Skip to content
      </button>
      <PrototypeToolbar />
      {device !== 'desktop' && !embedded ? <DeviceFrame /> : <><LaterBanner /><AppRoutes /></>}
    </>
  )
}

export default function App() {
  useEffect(() => {
    if (isEmbedded()) document.documentElement.classList.add('embed')
  }, [])
  return (
    <HashRouter>
      <I18nProvider>
        <StoreProvider>
          <ToastProvider>
            <SpotlightMomentProvider>
              <DeviceProvider>
                <ScrollToTop />
                <Frame />
              </DeviceProvider>
            </SpotlightMomentProvider>
          </ToastProvider>
        </StoreProvider>
      </I18nProvider>
    </HashRouter>
  )
}
