import { createContext, useContext, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { FlaskConical, Languages, Map, Monitor, Palette, RotateCcw, Smartphone, SlidersHorizontal, Tablet } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLE_LIST, ROLES, type RoleId } from '../../lib/roles'
import type { DemoState } from '../../lib/types'
import { Button, Select, cn } from '../ui/primitives'
import { ConfirmDialog, Drawer, useToast } from '../ui/feedback'

export type Device = 'desktop' | 'tablet' | 'mobile'
const DeviceContext = createContext<{ device: Device; setDevice: (d: Device) => void }>({ device: 'desktop', setDevice: () => {} })
export const isEmbedded = () => new URLSearchParams(window.location.search).get('embed') === '1'

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [device, setDevice] = useState<Device>(() => (sessionStorage.getItem('mohibino.device') as Device) || 'desktop')
  const set = (d: Device) => {
    sessionStorage.setItem('mohibino.device', d)
    setDevice(d)
  }
  return <DeviceContext.Provider value={{ device, setDevice: set }}>{children}</DeviceContext.Provider>
}
export const useDevice = () => useContext(DeviceContext)

/** Hook used by the toolbar and the journey map: switch role (simulated login) and go somewhere. */
export function useSwitchRole() {
  const { state, actions } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const { t, tl } = useI18n()
  return (role: RoleId, to?: string) => {
    if (role !== state.role) {
      actions.setRole(role)
      toast({ title: t('تم تسجيل الدخول (محاكاة)', 'Signed in (simulated)'), body: `${tl(ROLES[role].persona)} — ${tl(ROLES[role].label)}`, tone: 'info' })
    }
    navigate(to ?? ROLES[role].home)
  }
}

function useOrgOptions() {
  const { state } = useStore()
  const { tl, t } = useI18n()
  const kind = ROLES[state.role].orgKind
  if (kind === 'academy') return state.academies.map((a) => ({ value: a.id, label: tl(a.name) }))
  if (kind === 'club') return state.organizations.filter((o) => o.kind === 'club').map((o) => ({ value: o.id, label: tl(o.name) }))
  if (kind === 'organizer') return state.organizations.filter((o) => o.kind === 'organizer').map((o) => ({ value: o.id, label: tl(o.name) }))
  if (kind === 'platform') return [{ value: 'platform', label: t('منصة موهبينو', 'MOHIBINO Platform') }]
  return [{ value: 'family', label: t('عائلة العتيبي', 'Al-Otaibi family') }]
}

function Controls({ vertical }: { vertical?: boolean }) {
  const { state, actions } = useStore()
  const { t, tl, lang, setLang } = useI18n()
  const { device, setDevice } = useDevice()
  const switchRole = useSwitchRole()
  const navigate = useNavigate()
  const toast = useToast()
  const [confirmReset, setConfirmReset] = useState(false)
  const orgs = useOrgOptions()
  const states: { value: DemoState; label: string }[] = [
    { value: 'normal', label: t('عادي', 'Normal') },
    { value: 'loading', label: t('تحميل', 'Loading') },
    { value: 'empty', label: t('فارغ', 'Empty') },
    { value: 'error', label: t('خطأ', 'Error') },
    { value: 'denied', label: t('بدون صلاحية', 'No permission') },
  ]
  const lbl = 'text-[11px] font-bold text-white/60'
  const sel = 'h-9 rounded-lg border-white/15 bg-white/10 text-white text-[13px] [&>option]:text-ink'
  return (
    <div className={cn('flex gap-3', vertical ? 'flex-col' : 'flex-wrap items-end')}>
      <div className="flex flex-col gap-1">
        <span className={lbl}>{t('اللغة', 'Language')}</span>
        <div className="flex h-9 overflow-hidden rounded-lg border border-white/15" role="group" aria-label={t('اللغة', 'Language')}>
          {(['ar', 'en'] as const).map((lg) => (
            <button key={lg} type="button" onClick={() => setLang(lg)} aria-pressed={lang === lg} className={cn('px-3 text-[13px] font-bold', lang === lg ? 'bg-emerald text-navy' : 'text-white hover:bg-white/10')}>
              {lg === 'ar' ? 'العربية' : 'English'}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-col gap-1 min-w-44">
        <span className={lbl}>{t('الدور (تسجيل دخول محاكى)', 'Role (simulated login)')}</span>
        <Select className={sel} value={state.role} onChange={(e) => switchRole(e.target.value as RoleId)} options={ROLE_LIST.map((r) => ({ value: r.id, label: tl(r.label) }))} />
      </label>
      <label className="flex flex-col gap-1 min-w-44">
        <span className={lbl}>{t('المنظمة', 'Organization')}</span>
        <Select
          className={sel}
          value={state.orgId}
          onChange={(e) => {
            actions.setOrg(e.target.value)
            toast({ title: t('تم تغيير المنظمة', 'Organization switched'), body: orgs.find((o) => o.value === e.target.value)?.label, tone: 'info' })
          }}
          options={orgs}
          disabled={orgs.length < 2}
        />
      </label>
      <label className="flex flex-col gap-1 min-w-32">
        <span className={lbl}>{t('حالة الشاشة', 'Screen state')}</span>
        <Select className={sel} value={state.demoState} onChange={(e) => actions.setDemoState(e.target.value as DemoState)} options={states} />
      </label>
      {!isEmbedded() && (
        <div className="flex flex-col gap-1">
          <span className={lbl}>{t('معاينة الجهاز', 'Device preview')}</span>
          <div className="flex h-9 overflow-hidden rounded-lg border border-white/15" role="group" aria-label={t('معاينة الجهاز', 'Device preview')}>
            {([['desktop', Monitor, t('سطح المكتب', 'Desktop')], ['tablet', Tablet, t('جهاز لوحي', 'Tablet')], ['mobile', Smartphone, t('جوال', 'Mobile')]] as const).map(([d, Icon, label]) => (
              <button key={d} type="button" onClick={() => setDevice(d)} aria-pressed={device === d} aria-label={label} title={label} className={cn('grid w-10 place-items-center', device === d ? 'bg-emerald text-navy' : 'text-white hover:bg-white/10')}>
                <Icon className="size-4" aria-hidden />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={cn('flex gap-2', vertical && 'flex-wrap pt-2')}>
        <Button size="sm" variant="outline-light" icon={Map} onClick={() => navigate('/journeys')} className="h-9">{t('خريطة الرحلات', 'Journey map')}</Button>
        <Button size="sm" variant="outline-light" icon={Palette} onClick={() => navigate('/design-system')} className="h-9">{t('نظام التصميم', 'Design system')}</Button>
        <Button size="sm" variant="outline-light" icon={RotateCcw} onClick={() => setConfirmReset(true)} className="h-9">{t('إعادة الضبط', 'Reset data')}</Button>
      </div>
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          actions.reset()
          navigate('/')
          toast({ title: t('تمت إعادة ضبط بيانات العرض', 'Demo data reset'), tone: 'ok' })
        }}
        title={t('إعادة ضبط بيانات النموذج؟', 'Reset prototype data?')}
        body={t('سيتم حذف كل ما أنشأته في هذه الجلسة (دعوات، موافقات، فيديوهات، طلبات) والعودة للبيانات التجريبية الأصلية. البيانات محفوظة في متصفحك فقط.', 'Everything you created in this session (invitations, consents, videos, requests) will be cleared and the original demo data restored. Data only lives in your browser.')}
        confirmLabel={t('إعادة الضبط', 'Reset')}
        tone="danger"
      />
    </div>
  )
}

export function PrototypeToolbar() {
  const { t, tl, toggleLang, lang } = useI18n()
  const { state } = useStore()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  if (isEmbedded()) return null
  return (
    <div className="sticky top-0 z-[60] bg-[#030f24] text-white border-b border-white/10" role="region" aria-label={t('أدوات النموذج الأولي', 'Prototype controls')}>
      <div className="mx-auto flex h-12 max-w-[1600px] items-center gap-3 px-3 sm:px-4">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2 py-0.5 text-[11px] font-extrabold text-navy">
          <FlaskConical className="size-3.5" aria-hidden /> {t('نموذج أولي', 'PROTOTYPE')}
        </span>
        <span className="hidden sm:inline truncate text-[12px] text-white/70">
          {t('الدور الحالي:', 'Current role:')} <b className="text-white">{tl(ROLES[state.role].label)}</b> · {tl(ROLES[state.role].persona)}
        </span>
        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={toggleLang} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 text-[12px] font-bold hover:bg-white/10" aria-label={t('تبديل اللغة إلى الإنجليزية', 'Switch language to Arabic')}>
            <Languages className="size-4" aria-hidden /> {lang === 'ar' ? 'EN' : 'ع'}
          </button>
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-[12px] font-bold hover:bg-white/15">
            <SlidersHorizontal className="size-4" aria-hidden /> {t('أدوات العرض', 'Controls')}
          </button>
        </div>
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title={t('أدوات النموذج الأولي', 'Prototype controls')}>
        <div key={loc.pathname} className="-mx-5 -my-4 min-h-full bg-navy p-5">
          <p className="mb-4 text-[13px] text-white/70">
            {t('بدّل الدور أو اللغة أو حالة الشاشة لمراجعة كل السيناريوهات. لا توجد خوادم — كل البيانات محفوظة محليًا في المتصفح.', 'Switch role, language or screen state to review every scenario. There is no backend — all data is stored locally in your browser.')}
          </p>
          <Controls vertical />
        </div>
      </Drawer>
    </div>
  )
}

/** Desktop-only inline control strip shown above app pages (wide screens). */
export function InlineControls() {
  if (isEmbedded()) return null
  return (
    <div className="hidden 2xl:block bg-navy px-4 py-3">
      <div className="mx-auto max-w-[1600px]">
        <Controls />
      </div>
    </div>
  )
}

export function DeviceFrame() {
  const { device } = useDevice()
  const { t } = useI18n()
  const loc = useLocation()
  const width = device === 'mobile' ? 390 : 768
  const height = device === 'mobile' ? 844 : 1024
  const base = window.location.pathname
  const src = `${base}?embed=1#${loc.pathname}${loc.search}`
  return (
    <div className="flex min-h-[calc(100vh-var(--tb))] flex-col items-center gap-3 bg-[#0b1f40] p-4">
      <p className="text-[12px] font-bold text-white/70 num">
        {device === 'mobile' ? t('معاينة جوال', 'Mobile preview') : t('معاينة جهاز لوحي', 'Tablet preview')} · <bdi dir="ltr">{width}×{height}</bdi>
      </p>
      <iframe title={t('معاينة الجهاز', 'Device preview')} src={src} width={width} height={height} className="max-w-full rounded-[28px] border-[10px] border-[#020a18] bg-canvas shadow-2xl" />
    </div>
  )
}
