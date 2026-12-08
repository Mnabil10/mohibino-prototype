import { l, type L } from './i18n'
import type { RoleId } from './roles'

export type ScreenGroup = 'public' | 'auth' | 'academy' | 'coach' | 'media' | 'player' | 'guardian' | 'scout' | 'tournament' | 'admin' | 'reference'

export type ScreenDef = {
  n: number
  path: string
  /** A concrete URL that opens the screen with demo data */
  sample: string
  title: L
  group: ScreenGroup
  role?: RoleId
}

/** Inventory of every screen in the prototype (also used by tests and the journey map). */
export const SCREENS: ScreenDef[] = [
  { n: 1, path: '/', sample: '/', title: l('الصفحة الرئيسية', 'Landing page'), group: 'public' },
  { n: 2, path: '/discover', sample: '/discover', title: l('اكتشاف المواهب', 'Talent discovery'), group: 'public' },
  { n: 3, path: '/search', sample: '/search?position=W', title: l('نتائج البحث', 'Player search results'), group: 'public' },
  { n: 4, path: '/p/:playerId', sample: '/p/p-yousef', title: l('جواز الموهبة — الملف العام', 'Talent Passport — public profile'), group: 'public' },
  { n: 5, path: '/a/:academyId', sample: '/a/a-nokhba', title: l('الملف العام للأكاديمية', 'Public academy profile'), group: 'public' },
  { n: 6, path: '/t/:tournamentId', sample: '/t/tr-cup', title: l('صفحة البطولة', 'Public tournament page'), group: 'public' },
  { n: 7, path: '/auth/role', sample: '/auth/role', title: l('اختيار الدور', 'Role selection'), group: 'auth' },
  { n: 8, path: '/auth/sign-in', sample: '/auth/sign-in', title: l('تسجيل الدخول', 'Sign in'), group: 'auth' },
  { n: 9, path: '/auth/sign-up', sample: '/auth/sign-up', title: l('إنشاء حساب', 'Create account'), group: 'auth' },
  { n: 10, path: '/auth/otp', sample: '/auth/otp', title: l('التحقق برمز', 'OTP verification'), group: 'auth' },
  { n: 11, path: '/onboarding/academy', sample: '/onboarding/academy', title: l('معالج تسجيل الأكاديمية', 'Academy onboarding wizard'), group: 'auth', role: 'academy_owner' },
  { n: 59, path: '/onboarding/player', sample: '/onboarding/player', title: l('تجهيز اللاعب للمسرح', 'Player onboarding'), group: 'auth', role: 'player' },
  { n: 12, path: '/invite/:requestId?', sample: '/invite/cr-ibrahim', title: l('حالة الدعوة', 'Player/guardian invitation status'), group: 'auth' },
  { n: 13, path: '/academy', sample: '/academy', title: l('مركز قيادة الأكاديمية', 'Academy Command Center'), group: 'academy', role: 'academy_owner' },
  { n: 14, path: '/academy/branches', sample: '/academy/branches', title: l('الفروع والمرافق', 'Branches & facilities'), group: 'academy', role: 'academy_owner' },
  { n: 15, path: '/academy/teams', sample: '/academy/teams', title: l('قائمة الفرق', 'Teams list'), group: 'academy', role: 'academy_owner' },
  { n: 16, path: '/academy/teams/:teamId', sample: '/academy/teams/t-u15', title: l('تفاصيل الفريق', 'Team details & roster'), group: 'academy', role: 'academy_owner' },
  { n: 17, path: '/academy/players', sample: '/academy/players', title: l('دليل اللاعبين', 'Players directory'), group: 'academy', role: 'academy_owner' },
  { n: 18, path: '/academy/players/:playerId', sample: '/academy/players/p-salman', title: l('تفاصيل اللاعب الداخلية', 'Player internal details'), group: 'academy', role: 'academy_owner' },
  { n: 19, path: '/academy/invitations', sample: '/academy/invitations', title: l('الدعوات وتتبع الموافقات', 'Invitations & consent tracker'), group: 'academy', role: 'academy_owner' },
  { n: 20, path: '/academy/staff', sample: '/academy/staff', title: l('الطاقم والصلاحيات', 'Staff, roles & permissions'), group: 'academy', role: 'academy_owner' },
  { n: 21, path: '/coach', sample: '/coach', title: l('مركز التدريب', 'Training Command Center'), group: 'coach', role: 'coach' },
  { n: 22, path: '/coach/performance', sample: '/coach/performance', title: l('أداء الفريق', 'Team performance overview'), group: 'coach', role: 'coach' },
  { n: 23, path: '/coach/players/:playerId/report', sample: '/coach/players/p-salman/report', title: l('تقرير تطور اللاعب', 'Player development report'), group: 'coach', role: 'coach' },
  { n: 24, path: '/coach/clips/:videoId?', sample: '/coach/clips/v-friendly', title: l('مراجعة مقاطع الذكاء الاصطناعي', 'AI clip review'), group: 'coach', role: 'coach' },
  { n: 25, path: '/coach/notes', sample: '/coach/notes', title: l('الملاحظات الفنية وسجل التقييم', 'Technical notes & assessments'), group: 'coach', role: 'coach' },
  { n: 26, path: '/media', sample: '/media', title: l('لوحة الاستوديو', 'Media dashboard'), group: 'media', role: 'media_manager' },
  { n: 27, path: '/media/upload', sample: '/media/upload', title: l('رفع فيديو', 'Upload match/training video'), group: 'media', role: 'media_manager' },
  { n: 28, path: '/media/processing/:videoId?', sample: '/media/processing', title: l('حالة المعالجة بالذكاء الاصطناعي', 'AI processing state'), group: 'media', role: 'media_manager' },
  { n: 29, path: '/media/editor/:videoId?', sample: '/media/editor', title: l('محرر اللقطات والخط الزمني', 'Highlight & timeline editor'), group: 'media', role: 'media_manager' },
  { n: 30, path: '/media/publish/:videoId?', sample: '/media/publish/v-final', title: l('النشر على يوتيوب والإرفاق بالملفات', 'Publish to YouTube & attach'), group: 'media', role: 'media_manager' },
  { n: 31, path: '/player', sample: '/player', title: l('مركز مسيرة اللاعب', 'Player Career Command Center'), group: 'player', role: 'player' },
  { n: 32, path: '/player/profile', sample: '/player/profile', title: l('تعديل الملف الرياضي', 'Edit sports profile'), group: 'player', role: 'player' },
  { n: 33, path: '/player/videos', sample: '/player/videos', title: l('شريط اللقطات', 'Highlight Reel'), group: 'player', role: 'player' },
  { n: 34, path: '/player/achievements', sample: '/player/achievements', title: l('الإنجازات وسجل التطور', 'Achievements & development'), group: 'player', role: 'player' },
  { n: 35, path: '/guardian', sample: '/guardian', title: l('لوحة ولي الأمر', 'Guardian dashboard'), group: 'guardian', role: 'guardian' },
  { n: 36, path: '/guardian/consent/:requestId?', sample: '/guardian/consent/cr-rayan-pub', title: l('تفاصيل طلب الموافقة', 'Consent request details'), group: 'guardian', role: 'guardian' },
  { n: 37, path: '/guardian/privacy', sample: '/guardian/privacy', title: l('الخصوصية والظهور', 'Privacy & visibility'), group: 'guardian', role: 'guardian' },
  { n: 38, path: '/guardian/activity', sample: '/guardian/activity', title: l('نشاط الابن وطلبات الكشافين', 'Child activity & scout requests'), group: 'guardian', role: 'guardian' },
  { n: 39, path: '/scout', sample: '/scout', title: l('لوحة الكشّاف', 'Scout dashboard'), group: 'scout', role: 'scout' },
  { n: 40, path: '/scout/search', sample: '/scout/search', title: l('اكتشاف المواهب', 'Talent discovery'), group: 'scout', role: 'scout' },
  { n: 41, path: '/scout/compare', sample: '/scout/compare', title: l('عدسة الكشّاف — المقارنة', 'Scout Lens comparison'), group: 'scout', role: 'scout' },
  { n: 42, path: '/scout/shortlists', sample: '/scout/shortlists', title: l('القوائم المختصرة', 'Shortlists'), group: 'scout', role: 'scout' },
  { n: 43, path: '/scout/shortlists/:shortlistId', sample: '/scout/shortlists/sl-strikers', title: l('تفاصيل القائمة', 'Shortlist details'), group: 'scout', role: 'scout' },
  { n: 44, path: '/scout/contact/:playerId', sample: '/scout/contact/p-hassan', title: l('سير طلب التواصل', 'Contact request workflow'), group: 'scout', role: 'scout' },
  { n: 45, path: '/tournament', sample: '/tournament', title: l('لوحة البطولات', 'Tournament dashboard'), group: 'tournament', role: 'organizer' },
  { n: 46, path: '/tournament/setup', sample: '/tournament/setup', title: l('معالج إنشاء بطولة', 'Tournament setup wizard'), group: 'tournament', role: 'organizer' },
  { n: 47, path: '/tournament/fixtures', sample: '/tournament/fixtures', title: l('الفرق والمباريات والجدول', 'Teams, fixtures & schedule'), group: 'tournament', role: 'organizer' },
  { n: 48, path: '/tournament/media', sample: '/tournament/media', title: l('إعلام البطولة والمواهب المميزة', 'Tournament media & featured talent'), group: 'tournament', role: 'organizer' },
  { n: 49, path: '/admin', sample: '/admin', title: l('نظرة عامة على المنصة', 'Platform overview'), group: 'admin', role: 'platform_admin' },
  { n: 50, path: '/admin/organizations', sample: '/admin/organizations', title: l('المنظمات والأكاديميات', 'Organizations & academies'), group: 'admin', role: 'platform_admin' },
  { n: 51, path: '/admin/plans', sample: '/admin/plans', title: l('الباقات والاشتراكات واستخدام الذكاء الاصطناعي', 'Plans, subscriptions & AI usage'), group: 'admin', role: 'platform_admin' },
  { n: 52, path: '/admin/safeguarding', sample: '/admin/safeguarding', title: l('الموافقات والحماية وسجل التدقيق', 'Consent, safeguarding & audit log'), group: 'admin', role: 'support' },
  { n: 53, path: '/admin/support', sample: '/admin/support', title: l('التقارير والدعم والإشراف', 'Reports, support & moderation'), group: 'admin', role: 'support' },
  // Supporting screens beyond the 53 required
  { n: 54, path: '/academy/requests', sample: '/academy/requests', title: l('طلبات التواصل للأكاديمية', 'Academy contact-request review'), group: 'academy', role: 'academy_owner' },
  { n: 55, path: '/scout/requests', sample: '/scout/requests', title: l('طلبات التواصل المرسلة', 'Sent contact requests'), group: 'scout', role: 'scout' },
  { n: 56, path: '/notifications', sample: '/notifications', title: l('الإشعارات', 'Notifications centre'), group: 'reference' },
  { n: 57, path: '/journeys', sample: '/journeys', title: l('خريطة الرحلات', 'Journey map'), group: 'reference' },
  { n: 58, path: '/design-system', sample: '/design-system', title: l('نظام التصميم', 'Design system'), group: 'reference' },
  // Development positioning (P0): coach-linked home drills and phone-first match upload
  { n: 60, path: '/coach/drills', sample: '/coach/drills', title: l('تمارين البيت — الإسناد والتقييم', 'Home drills — assign & review'), group: 'coach', role: 'coach' },
  { n: 61, path: '/coach/upload', sample: '/coach/upload', title: l('صوّر وارفع مباراة من الموبايل', 'Film & upload a match from the phone'), group: 'coach', role: 'coach' },
  { n: 62, path: '/player/drills/:assignmentId', sample: '/player/drills/da-1', title: l('تمرين البيت — صوّر وأرسل', 'Home drill — film & send'), group: 'player', role: 'player' },
  { n: 63, path: '/guardian/reports/:reportId?', sample: '/guardian/reports/fr-rayan-2026-11', title: l('التقرير الشهري للأسرة', 'Monthly family report'), group: 'guardian', role: 'guardian' },
]

export const GROUP_LABEL: Record<ScreenGroup, L> = {
  public: l('التجربة العامة', 'Public experience'),
  auth: l('الدخول والتسجيل', 'Authentication & onboarding'),
  academy: l('إدارة الأكاديمية', 'Academy administration'),
  coach: l('تجربة المدرب', 'Coach experience'),
  media: l('استوديو الفيديو بالذكاء الاصطناعي', 'Media & AI video studio'),
  player: l('تجربة اللاعب', 'Player experience'),
  guardian: l('ولي الأمر', 'Parent / guardian'),
  scout: l('الكشّاف / النادي', 'Scout / club'),
  tournament: l('منظم البطولات', 'Tournament organizer'),
  admin: l('إدارة المنصة', 'Platform administration'),
  reference: l('مرجع النموذج', 'Prototype reference'),
}
