import { Link } from 'react-router'
import { AlertTriangle, BadgeCheck, Bot, Building2, Film, LifeBuoy, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PageHeader } from '../../components/layout/shell'
import { Card, CardHeader, ProgressBar } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { BarChart, ProgressCard, StatCard } from '../../components/ui/data'

export default function AdminOverview() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const orgs = state.organizations
  const academies = state.academies
  const verified = academies.filter((a) => a.verified).length
  const pendingOrgs = orgs.filter((o) => o.status === 'pending')
  const minors = state.players.filter((p) => p.age < 18)
  const consented = minors.filter((p) => p.consent.profile).length
  const consentPct = minors.length ? Math.round((consented / minors.length) * 100) : 0
  const aiUsed = orgs.reduce((s, o) => s + o.aiMinutesUsed, 0)
  const published = state.videos.filter((v) => v.status === 'published').length
  const openTickets = state.tickets.filter((x) => x.status !== 'resolved').length
  const openReports = state.reports.filter((r) => r.status === 'open').length
  const months = [
    { label: t('يونيو', 'Jun'), value: 14 },
    { label: t('يوليو', 'Jul'), value: 19 },
    { label: t('أغسطس', 'Aug'), value: 31 },
    { label: t('سبتمبر', 'Sep'), value: 46 },
    { label: t('أكتوبر', 'Oct'), value: 52 },
    { label: t('نوفمبر', 'Nov'), value: 61, highlight: true },
  ]
  const aiOrgs = orgs.filter((o) => o.aiMinutesQuota > 0).sort((a, b) => b.aiMinutesUsed / b.aiMinutesQuota - a.aiMinutesUsed / a.aiMinutesQuota)
  const alerts = [
    ...pendingOrgs.map((o) => ({ id: o.id, tone: 'warn' as const, text: t(`${tl(o.name)} بانتظار التحقق`, `${tl(o.name)} awaiting verification`), to: '/admin/organizations' })),
    ...aiOrgs.filter((o) => o.aiMinutesUsed / o.aiMinutesQuota > 0.9).map((o) => ({ id: `ai-${o.id}`, tone: 'warn' as const, text: t(`${tl(o.name)} استهلكت أكثر من ٩٠٪ من دقائق الذكاء الاصطناعي`, `${tl(o.name)} used over 90% of AI minutes`), to: '/admin/plans' })),
    ...state.reports.filter((r) => r.status === 'open' && r.severity === 'high').map((r) => ({ id: r.id, tone: 'err' as const, text: t(`بلاغ عالي الخطورة: ${tl(r.target)}`, `High-severity report: ${tl(r.target)}`), to: '/admin/support' })),
    ...state.consentRequests.filter((c) => c.status === 'pending').slice(0, 2).map((c) => ({ id: c.id, tone: 'info' as const, text: t(`طلب موافقة معلق: ${tl(state.players.find((p) => p.id === c.playerId)?.name)}`, `Pending consent: ${tl(state.players.find((p) => p.id === c.playerId)?.name)}`), to: '/admin/safeguarding' })),
  ]

  return (
    <>
      <PageHeader title={t('نظرة عامة على المنصة', 'Platform overview')} subtitle={t('صحة المنصة: المنظمات، الموافقات، استخدام الذكاء الاصطناعي، والدعم.', 'Platform health: organizations, consent, AI usage and support.')} />
      <ScreenState requiredRoles={['platform_admin', 'support']} empty={<EmptyState title={t('لا توجد بيانات', 'No data')} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('المنظمات', 'Organizations')} value={n(orgs.length)} icon={Building2} hint={t(`${pendingOrgs.length} بانتظار التحقق`, `${pendingOrgs.length} pending`)} />
          <StatCard label={t('أكاديميات موثقة', 'Verified academies')} value={`${verified}/${academies.length}`} icon={BadgeCheck} tone="cyan" />
          <StatCard label={t('اللاعبون', 'Players')} value={n(academies.reduce((s, a) => s + a.playersCount, 0))} icon={Users} delta={9} />
          <StatCard label={t('موافقات أولياء الأمور', 'Guardian consent')} value={`${consentPct}%`} icon={ShieldCheck} tone="navy" hint={t('للقاصرين في العرض', 'of demo minors')} />
          <StatCard label={t('دقائق الذكاء الاصطناعي', 'AI minutes used')} value={n(aiUsed)} icon={Bot} tone="gold" delta={18} />
          <StatCard label={t('ملخصات منشورة', 'Published highlights')} value={n(published)} icon={Film} />
          <StatCard label={t('تذاكر مفتوحة', 'Open tickets')} value={n(openTickets)} icon={LifeBuoy} tone="cyan" />
          <StatCard label={t('بلاغات مفتوحة', 'Open reports')} value={n(openReports)} icon={ShieldAlert} tone="gold" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title={t('تسجيلات المنظمات الشهرية', 'Monthly organization sign-ups')} subtitle={t('بيانات تجريبية ثابتة', 'Static demo data')} />
            <div className="px-5 pb-5"><BarChart data={months} label={t('التسجيلات الشهرية', 'Monthly sign-ups')} /></div>
          </Card>
          <Card>
            <CardHeader title={t('تنبيهات', 'Alerts')} icon={AlertTriangle} />
            <ul className="space-y-2 px-5 pb-5">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link to={a.to} className="flex items-start gap-2 rounded-xl border border-line p-3 text-[13px] font-semibold hover:bg-surface-2">
                    <span className={`mt-1 size-2 shrink-0 rounded-full ${a.tone === 'err' ? 'bg-error' : a.tone === 'warn' ? 'bg-gold' : 'bg-cyan'}`} aria-hidden />
                    {a.text}
                  </Link>
                </li>
              ))}
              {!alerts.length && <li className="text-[13px] text-ink-2">{t('لا توجد تنبيهات', 'No alerts')}</li>}
            </ul>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2" aria-labelledby="ai-h">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="ai-h" className="text-[17px] font-extrabold">{t('استخدام الذكاء الاصطناعي حسب المنظمة', 'AI usage by organization')}</h2>
              <Link to="/admin/plans" className="text-[13px] font-bold text-cyan-ink">{t('الباقات', 'Plans')}</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {aiOrgs.map((o) => {
                const r = o.aiMinutesUsed / o.aiMinutesQuota
                return <ProgressCard key={o.id} title={tl(o.name)} value={o.aiMinutesUsed} max={o.aiMinutesQuota} tone={r > 0.9 ? 'err' : r > 0.7 ? 'gold' : 'emerald'} caption={t('دقيقة معالجة هذا الشهر', 'processing minutes this month')} />
              })}
            </div>
          </section>
          <Card>
            <CardHeader title={t('صحة الموافقات', 'Consent health')} icon={ShieldCheck} action={<Link to="/admin/safeguarding" className="text-[13px] font-bold text-cyan-ink">{t('التفاصيل', 'Details')}</Link>} />
            <div className="space-y-4 px-5 pb-5 text-[13px]">
              {[
                { label: t('موافقة الملف', 'Profile consent'), v: minors.filter((p) => p.consent.profile).length },
                { label: t('موافقة النشر', 'Publishing consent'), v: minors.filter((p) => p.consent.publishing).length },
                { label: t('الظهور للكشافين', 'Scout visibility'), v: minors.filter((p) => p.consent.scoutVisibility).length },
              ].map((x) => (
                <div key={x.label}>
                  <div className="flex justify-between font-bold"><span>{x.label}</span><span className="num">{x.v}/{minors.length}</span></div>
                  <ProgressBar value={x.v} max={minors.length || 1} className="mt-1.5" label={x.label} />
                </div>
              ))}
              <p className="text-ink-2">{t('القاصرون بدون موافقة لا يظهرون للعامة أو الكشافين.', 'Minors without consent are hidden from the public and scouts.')}</p>
            </div>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
