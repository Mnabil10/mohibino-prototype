import type { LucideIcon } from 'lucide-react'
import {
  FileText,
  Building2, Users, UserRound, MailCheck, ShieldCheck, LayoutDashboard, MapPin, Activity, FileBarChart, Scissors,
  NotebookPen, Clapperboard, Upload, Film, Smartphone, Dumbbell, Send, UserCircle, Trophy, PlaySquare, ShieldHalf, Eye, Search, GitCompare,
  ListChecks, MessageSquareShare, CalendarRange, Settings2, Star, Globe, CreditCard, ScrollText, LifeBuoy, Inbox,
} from 'lucide-react'
import { l, type L } from './i18n'

export type RoleId =
  | 'academy_owner'
  | 'ops_manager'
  | 'coach'
  | 'media_manager'
  | 'player'
  | 'guardian'
  | 'scout'
  | 'organizer'
  | 'platform_admin'
  | 'support'

/** mvpLabel: the label used while features deferred from the MVP are hidden. */
export type NavItem = { to: string; label: L; icon: LucideIcon; end?: boolean; mvpLabel?: L }

export type RoleDef = {
  id: RoleId
  label: L
  persona: L
  description: L
  home: string
  /** Route prefixes this role may open inside the app shell */
  areas: Area[]
  nav: NavItem[]
  /** Organization context used by the org switcher */
  orgKind: 'academy' | 'club' | 'organizer' | 'platform' | 'family'
}

export type Area = 'academy' | 'coach' | 'media' | 'player' | 'guardian' | 'scout' | 'tournament' | 'admin'

const academyNav: NavItem[] = [
  { to: '/academy', label: l('مركز القيادة', 'Command Center'), icon: LayoutDashboard, end: true },
  { to: '/academy/branches', label: l('الفروع والمرافق', 'Branches & facilities'), icon: MapPin },
  { to: '/academy/teams', label: l('الفرق', 'Teams'), icon: Users },
  { to: '/academy/players', label: l('اللاعبون', 'Players'), icon: UserRound },
  { to: '/academy/invitations', label: l('الدعوات والموافقات', 'Invitations & consent'), icon: MailCheck },
  { to: '/academy/requests', label: l('طلبات التواصل', 'Contact requests'), icon: Inbox },
  { to: '/academy/staff', label: l('الطاقم والصلاحيات', 'Staff & permissions'), icon: ShieldCheck },
]

const coachNav: NavItem[] = [
  { to: '/coach', label: l('مركز التدريب', 'Training Command Center'), icon: LayoutDashboard, end: true },
  { to: '/coach/performance', label: l('قصة الفريق', 'Team progress'), icon: Activity },
  { to: '/coach/players/p-salman/report', label: l('تقرير تطور لاعب', 'Development report'), icon: FileBarChart },
  { to: '/coach/upload', label: l('صوّر وارفع مباراة', 'Film & upload a match'), icon: Smartphone },
  { to: '/coach/clips', label: l('مراجعة اللقطات', 'Clip review'), icon: Scissors },
  { to: '/coach/drills', label: l('تمارين البيت', 'Home drills'), icon: Dumbbell },
  { to: '/coach/notes', label: l('الملاحظات الفنية', 'Technical notes'), icon: NotebookPen },
]

const mediaNav: NavItem[] = [
  { to: '/media', label: l('استوديو اللحظات', 'Moments studio'), icon: Clapperboard, end: true },
  { to: '/media/upload', label: l('أضف مباراة', 'Add a match'), icon: Upload },
  { to: '/media/library', label: l('مكتبة الفيديو', 'Video library'), icon: Film },
  { to: '/media/published', label: l('المنشورات', 'Published'), icon: Send },
]

export const ROLES: Record<RoleId, RoleDef> = {
  academy_owner: {
    id: 'academy_owner',
    label: l('مالك الأكاديمية', 'Academy Owner'),
    persona: l('أحمد منصور', 'Ahmed Mansour'),
    description: l('يدير الأكاديمية والفرق والدعوات والموافقات', 'Runs the academy, teams, invitations and approvals'),
    home: '/academy',
    areas: ['academy', 'coach', 'media'],
    nav: academyNav,
    orgKind: 'academy',
  },
  ops_manager: {
    id: 'ops_manager',
    label: l('مدير العمليات', 'Operations Manager'),
    persona: l('منى عبد العزيز', 'Mona Abdelaziz'),
    description: l('يتابع التسجيل والدعوات والجداول اليومية', 'Handles registration, invitations and daily schedules'),
    home: '/academy',
    areas: ['academy'],
    nav: academyNav,
    orgKind: 'academy',
  },
  coach: {
    id: 'coach',
    label: l('المدرب', 'Coach'),
    persona: l('ك. ماجد سليمان', 'Coach Maged Soliman'),
    description: l('يصوّر المباريات بالموبايل، يراجع اللقطات، ويعطي تمارين البيت', 'Films matches on a phone, reviews clips and sets home drills'),
    home: '/coach',
    areas: ['coach'],
    nav: coachNav,
    orgKind: 'academy',
  },
  media_manager: {
    id: 'media_manager',
    label: l('مدير المحتوى', 'Media Manager'),
    persona: l('ريم سامي', 'Reem Samy'),
    description: l('يرفع المباريات ويبني الملخصات وينشرها', 'Uploads matches, builds and publishes highlights'),
    home: '/media',
    areas: ['media'],
    nav: mediaNav,
    orgKind: 'academy',
  },
  player: {
    id: 'player',
    label: l('اللاعب', 'Player'),
    persona: l('سليم مصطفى', 'Selim Mostafa'),
    description: l('يتابع ملفه الرياضي ومقاطعه وإنجازاته', 'Follows his sports profile, clips and achievements'),
    home: '/player',
    areas: ['player'],
    nav: [
      { to: '/player', label: l('تقدّمي وتماريني', 'My progress & drills'), icon: LayoutDashboard, end: true },
      { to: '/player/profile', label: l('جواز الموهبة', 'Talent Passport'), icon: UserCircle },
      { to: '/player/videos', label: l('ريل العائلة', 'Family reel'), icon: PlaySquare },
      { to: '/player/achievements', label: l('رحلة تطوري', 'My development'), icon: Trophy },
    ],
    orgKind: 'family',
  },
  guardian: {
    id: 'guardian',
    label: l('ولي الأمر', 'Parent / Guardian'),
    persona: l('مصطفى عبد الحميد', 'Mostafa Abdelhamid'),
    description: l('يمنح الموافقات ويتحكم بالخصوصية وطلبات التواصل', 'Grants consent, controls privacy and contact requests'),
    home: '/guardian',
    areas: ['guardian'],
    nav: [
      { to: '/guardian', label: l('الرئيسية', 'Home'), icon: LayoutDashboard, end: true },
      { to: '/guardian/reports', label: l('التقارير الشهرية', 'Monthly reports'), icon: FileText },
      { to: '/guardian/consent', label: l('القرارات والموافقات', 'Decisions & consent'), icon: ShieldHalf },
      { to: '/guardian/privacy', label: l('الخصوصية والظهور', 'Privacy & visibility'), icon: Eye },
      { to: '/guardian/activity', label: l('النشاط وطلبات الكشافين', 'Activity & scout requests'), mvpLabel: l('النشاط', 'Activity'), icon: MessageSquareShare },
    ],
    orgKind: 'family',
  },
  scout: {
    id: 'scout',
    label: l('الكشّاف / النادي', 'Scout / Club'),
    persona: l('خالد عز الدين', 'Khaled Ezzeldin'),
    description: l('يكتشف المواهب ويقارنها ويطلب التواصل عبر الأكاديمية', 'Discovers, compares and requests contact via academies'),
    home: '/scout',
    areas: ['scout'],
    nav: [
      { to: '/scout', label: l('عدسة الكشّاف', 'Scout Lens home'), icon: LayoutDashboard, end: true },
      { to: '/scout/search', label: l('اكتشاف المواهب', 'Talent discovery'), icon: Search },
      { to: '/scout/compare', label: l('المقارنة تحت العدسة', 'Compare under the lens'), icon: GitCompare },
      { to: '/scout/shortlists', label: l('القوائم المختصرة', 'Shortlists'), icon: ListChecks },
      { to: '/scout/requests', label: l('طلبات التواصل', 'Contact requests'), icon: MessageSquareShare },
    ],
    orgKind: 'club',
  },
  organizer: {
    id: 'organizer',
    label: l('منظم البطولات', 'Tournament Organizer'),
    persona: l('شريف الدسوقي', 'Sherif El-Desouky'),
    description: l('ينشئ البطولات ويدير الجداول والمحتوى', 'Creates tournaments, manages fixtures and media'),
    home: '/tournament',
    areas: ['tournament'],
    nav: [
      { to: '/tournament', label: l('لوحة البطولات', 'Tournaments'), icon: LayoutDashboard, end: true },
      { to: '/tournament/setup', label: l('إنشاء بطولة', 'Set up tournament'), icon: Settings2 },
      { to: '/tournament/fixtures', label: l('الفرق والمباريات', 'Teams & fixtures'), icon: CalendarRange },
      { to: '/tournament/media', label: l('الإعلام والمواهب', 'Media & talent'), icon: Star },
    ],
    orgKind: 'organizer',
  },
  platform_admin: {
    id: 'platform_admin',
    label: l('مدير المنصة', 'Platform Admin'),
    persona: l('هبة الزيات', 'Heba El-Zayat'),
    description: l('يدير المنظمات والاشتراكات واستخدام الذكاء الاصطناعي', 'Manages organizations, plans and AI usage'),
    home: '/admin',
    areas: ['admin'],
    nav: [
      { to: '/admin', label: l('غرفة التحكم', 'Mission Control'), icon: LayoutDashboard, end: true },
      { to: '/admin/organizations', label: l('المنظمات والأكاديميات', 'Organizations'), icon: Building2 },
      { to: '/admin/plans', label: l('الباقات والاستخدام', 'Plans & AI usage'), icon: CreditCard },
      { to: '/admin/safeguarding', label: l('الموافقات والحماية', 'Safeguarding & audit'), icon: ScrollText },
      { to: '/admin/support', label: l('الدعم والإشراف', 'Support & moderation'), icon: LifeBuoy },
    ],
    orgKind: 'platform',
  },
  support: {
    id: 'support',
    label: l('الدعم والامتثال', 'Support & Compliance'),
    persona: l('طارق البنا', 'Tarek El-Banna'),
    description: l('يراجع البلاغات والموافقات وسجل التدقيق', 'Reviews reports, consents and the audit log'),
    home: '/admin/safeguarding',
    areas: ['admin'],
    nav: [
      { to: '/admin/safeguarding', label: l('الموافقات والحماية', 'Safeguarding & audit'), icon: ScrollText },
      { to: '/admin/support', label: l('الدعم والإشراف', 'Support & moderation'), icon: LifeBuoy },
      { to: '/admin/organizations', label: l('المنظمات', 'Organizations'), icon: Building2 },
      { to: '/admin', label: l('نظرة عامة', 'Overview'), icon: Globe, end: true },
    ],
    orgKind: 'platform',
  },
}

export const ROLE_LIST = Object.values(ROLES)

/** Which roles may open a given app area (used for the permission-denied state). */
export function rolesForArea(area: Area): RoleId[] {
  return ROLE_LIST.filter((r) => r.areas.includes(area)).map((r) => r.id)
}

/** Hybrid experience: calm "day" surfaces for decision- and data-heavy roles, cinematic "night" for the rest. */
export type Theme = 'day' | 'night'
const DAY_ROLES: RoleId[] = ['guardian', 'platform_admin', 'support', 'academy_owner', 'ops_manager']
export const themeForRole = (role: RoleId): Theme => (DAY_ROLES.includes(role) ? 'day' : 'night')
