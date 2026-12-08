import { Link } from 'react-router'
import { ArrowRight, Building2, Clapperboard, ClipboardList, Globe, HeartHandshake, LifeBuoy, ScanSearch, Trophy, UserCheck, UserRound, type LucideIcon } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { type RoleId } from '../../lib/roles'
import { rolesFor } from '../../lib/mvp'
import { Badge, cn } from '../../components/ui/primitives'
import { useSwitchRole } from '../../components/layout/prototype'

const ROLE_ICONS: Record<RoleId, LucideIcon> = {
  academy_owner: Building2,
  ops_manager: ClipboardList,
  coach: UserCheck,
  media_manager: Clapperboard,
  player: UserRound,
  guardian: HeartHandshake,
  scout: ScanSearch,
  organizer: Trophy,
  platform_admin: Globe,
  support: LifeBuoy,
}

/** What each role should feel when it enters MOHIBINO. */
const PROMISE: Record<RoleId, L> = {
  academy_owner: { ar: 'أكاديميتي مصنع مواهب يُرى أثره.', en: 'An academy whose talent outcomes everyone can see.' },
  ops_manager: { ar: 'كل أسرة ودعوة وطلب تحت السيطرة.', en: 'Every family, invite and request under control.' },
  coach: { ar: 'أنا أصنع لاعبين، وأرى أثري.', en: 'I shape players — and I can see it.' },
  media_manager: { ar: 'كل مباراة تتحول إلى لحظات موثّقة.', en: 'Every match becomes verified moments.' },
  player: { ar: 'أتطوّر، ويمكن أن يكتشفني أحد.', en: 'I’m improving — and someone can discover me.' },
  guardian: { ar: 'ابني آمن، وأنا أقرّر.', en: 'My child is safe, and I decide.' },
  scout: { ar: 'أكتشف بالأدلة، لا بالانطباع.', en: 'Discovery backed by evidence, not hunches.' },
  organizer: { ar: 'يوم مباراة منظّم ومواهب تحت الأضواء.', en: 'A well-run matchday with talent in the spotlight.' },
  platform_admin: { ar: 'المنصة آمنة وكل تصعيد له حل.', en: 'A safe platform where every escalation is resolved.' },
  support: { ar: 'كل بلاغ يُراجع وكل موافقة موثّقة.', en: 'Every report reviewed, every consent on record.' },
}

export default function RoleSelect() {
  const { t, tl } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  return (
    <div>
      <p className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-emerald-ink">{t('دخول تجريبي', 'Demo sign-in')}</p>
      <h1 className="mt-1 text-[26px] font-extrabold">{t('اختر دورك', 'Choose your role')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{t('اختيار الدور يحاكي تسجيل الدخول بحساب تجريبي — لا حاجة لبيانات دخول، وكل البيانات وهمية.', 'Choosing a role simulates signing in with a demo account — no credentials needed, and all data is fictional.')}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {rolesFor(!!state.showLater, state.role).map((r) => {
          const Icon = ROLE_ICONS[r.id]
          const current = state.role === r.id
          return (
            <li key={r.id} data-role={r.id}>
              <button
                type="button"
                onClick={() => switchRole(r.id)}
                aria-current={current ? 'true' : undefined}
                className={cn(
                  'group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-surface p-4 text-start transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-[var(--role-a)]',
                  current ? 'border-[var(--role-a)] shadow-[0_0_0_3px_rgb(var(--role-a-rgb)/0.18)]' : 'border-line',
                )}
              >
                <span className="pointer-events-none absolute -top-12 end-[-20%] size-32 rounded-full bg-[rgb(var(--role-a-rgb)/0.14)] blur-2xl" aria-hidden />
                <span className="relative flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[rgb(var(--role-a-rgb)/0.16)] text-[var(--role-ink)]">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-extrabold">
                      {tl(r.label)} {current && <Badge tone="emerald">{t('الحالي', 'Current')}</Badge>}
                    </span>
                    <span className="block text-[12.5px] font-bold text-[var(--role-ink)]">{tl(r.persona)}</span>
                  </span>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" aria-hidden />
                </span>
                <span className="relative mt-3 block text-[13.5px] font-bold leading-snug">«{tl(PROMISE[r.id])}»</span>
                <span className="relative mt-1 block text-[12.5px] text-ink-2">{tl(r.description)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="mt-6 rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[13.5px] text-ink-2">
        {t('لديك حساب؟', 'Have an account?')} <Link to="/auth/sign-in" className="font-bold text-cyan-ink underline">{t('سجّل الدخول', 'Sign in')}</Link> · {t('جديد على موهبينو؟', 'New to MOHIBINO?')} <Link to="/auth/sign-up" className="font-bold text-cyan-ink underline">{t('أنشئ حسابًا', 'Create an account')}</Link>
      </p>
    </div>
  )
}
