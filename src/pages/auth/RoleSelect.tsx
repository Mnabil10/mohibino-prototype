import { Link } from 'react-router'
import { Building2, Clapperboard, ClipboardList, Globe, HeartHandshake, LifeBuoy, Search, Trophy, UserCheck, UserRound, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLE_LIST, type RoleId } from '../../lib/roles'
import { Badge, cn } from '../../components/ui/primitives'
import { Callout } from '../../components/ui/feedback'
import { useSwitchRole } from '../../components/layout/prototype'

const ROLE_ICONS: Record<RoleId, LucideIcon> = {
  academy_owner: Building2,
  ops_manager: ClipboardList,
  coach: UserCheck,
  media_manager: Clapperboard,
  player: UserRound,
  guardian: HeartHandshake,
  scout: Search,
  organizer: Trophy,
  platform_admin: Globe,
  support: LifeBuoy,
}

export default function RoleSelect() {
  const { t, tl } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  return (
    <div>
      <h1 className="text-[26px] font-extrabold">{t('اختر دورك', 'Choose your role')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{t('اختيار الدور يحاكي تسجيل الدخول بحساب تجريبي — لا حاجة لبيانات دخول.', 'Choosing a role simulates signing in with a demo account — no credentials needed.')}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {ROLE_LIST.map((r) => {
          const Icon = ROLE_ICONS[r.id]
          const current = state.role === r.id
          return (
            <li key={r.id}>
              <button type="button" onClick={() => switchRole(r.id)} className={cn('flex h-full w-full items-start gap-3 rounded-2xl border bg-surface p-4 text-start transition-colors hover:border-emerald hover:bg-emerald-soft/40', current ? 'border-emerald' : 'border-line')}>
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy text-emerald">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-1.5 text-[15px] font-extrabold">
                    {tl(r.label)} {current && <Badge tone="emerald">{t('الحالي', 'Current')}</Badge>}
                  </span>
                  <span className="block text-[12.5px] font-bold text-cyan-ink">{tl(r.persona)}</span>
                  <span className="mt-1 block text-[12.5px] text-ink-2">{tl(r.description)}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="mt-6">
        <Callout tone="info">
          {t('لديك حساب؟', 'Have an account?')} <Link to="/auth/sign-in" className="font-bold text-cyan-ink underline">{t('سجّل الدخول', 'Sign in')}</Link> · {t('جديد على موهبينو؟', 'New to MOHIBINO?')} <Link to="/auth/sign-up" className="font-bold text-cyan-ink underline">{t('أنشئ حسابًا', 'Create an account')}</Link>
        </Callout>
      </div>
    </div>
  )
}
