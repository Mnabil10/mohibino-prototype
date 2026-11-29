import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowLeft, CheckCircle2, Clock, ListChecks, Search, Sparkles, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Player } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Card, CardHeader, Chip, LinkButton } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { ContactStatusBadge, PlayerCard, VideoCard } from '../../components/ui/domain'
import { ScoutCardActions, ShortlistModal } from './_shared'

export default function ScoutDashboard() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const navigate = useNavigate()
  const [slPlayer, setSlPlayer] = useState<Player>()
  const discoverable = sel.discoverable(state)
  const ids = new Set(discoverable.map((p) => p.id))
  const recommended = [...discoverable].sort((a, b) => b.stats.rating - a.stats.rating).slice(0, 4)
  const highlights = state.videos.filter((v) => v.status === 'published' && v.attachedPlayerIds.some((id) => ids.has(id))).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, 3)
  const shortlisted = new Set(state.shortlists.flatMap((s) => s.playerIds)).size
  const pending = state.contactRequests.filter((r) => r.status === 'pending_academy' || r.status === 'pending_guardian').length
  const approved = state.contactRequests.filter((r) => r.status === 'approved').length
  const saved: { label: string; to: string }[] = [
    { label: t('أجنحة تحت ١٧', 'U17 wingers'), to: '/scout/search?position=W' },
    { label: t('مهاجمون', 'Strikers'), to: '/scout/search?position=ST' },
    { label: t('قلوب دفاع', 'Centre-backs'), to: '/scout/search?position=CB' },
    { label: t('صنّاع ألعاب', 'Playmakers'), to: '/scout/search?position=AM' },
    { label: t('حراس مرمى', 'Goalkeepers'), to: '/scout/search?position=GK' },
  ]
  const academyName = (p?: Player) => tl(state.academies.find((a) => a.id === p?.academyId)?.short)

  return (
    <>
      <PageHeader
        title={t('لوحة الكشّاف', 'Scout dashboard')}
        subtitle={t('اكتشف المواهب التي وافق أولياء أمورها على ظهورها للكشافين الموثقين. التواصل يتم دائمًا عبر الأكاديمية وولي الأمر.', 'Discover talent whose guardians consented to verified-scout visibility. Contact always goes through the academy and guardian.')}
        actions={<LinkButton to="/scout/search" icon={Search}>{t('بحث متقدم', 'Advanced search')}</LinkButton>}
      />
      <ScreenState requiredRoles={['scout']} empty={<EmptyState icon={Users} title={t('لا توجد مواهب متاحة بعد', 'No discoverable talent yet')} body={t('ستظهر المواهب عند منح أولياء الأمور موافقة الظهور للكشافين.', 'Talent appears once guardians grant scout visibility.')} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('مواهب قابلة للاكتشاف', 'Discoverable talents')} value={discoverable.length} icon={Users} delta={12} />
          <StatCard label={t('في قوائمك المختصرة', 'In your shortlists')} value={shortlisted} icon={ListChecks} tone="cyan" />
          <StatCard label={t('طلبات قيد المراجعة', 'Requests in review')} value={pending} icon={Clock} tone="gold" />
          <StatCard label={t('طلبات مقبولة', 'Approved requests')} value={approved} icon={CheckCircle2} tone="navy" />
        </div>

        <Card className="mt-6 p-5">
          <h2 className="text-[15px] font-extrabold">{t('عمليات البحث المحفوظة', 'Saved searches')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {saved.map((s) => (
              <Chip key={s.to} icon={Search} onClick={() => navigate(s.to)}>{s.label}</Chip>
            ))}
          </div>
        </Card>

        <section className="mt-6" aria-labelledby="rec-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="rec-h" className="flex items-center gap-2 text-[17px] font-extrabold"><Sparkles className="size-5 text-gold" aria-hidden /> {t('مواهب موصى بها', 'Recommended talent')}</h2>
            <Link to="/scout/search" className="text-[13px] font-bold text-cyan-ink hover:underline">{t('عرض الكل', 'View all')}</Link>
          </div>
          {recommended.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {recommended.map((p) => (
                <PlayerCard key={p.id} player={p} academy={state.academies.find((a) => a.id === p.academyId)} to={`/p/${p.id}`} footer={<ScoutCardActions player={p} onShortlist={setSlPlayer} />} />
              ))}
            </div>
          ) : (
            <Card><EmptyState compact title={t('لا توجد توصيات', 'No recommendations')} /></Card>
          )}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2" aria-labelledby="hl-h">
            <h2 id="hl-h" className="mb-3 text-[17px] font-extrabold">{t('ملخصات جديدة', 'New highlights')}</h2>
            {highlights.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {highlights.map((v) => {
                  const first = state.players.find((p) => v.attachedPlayerIds.includes(p.id) && ids.has(p.id))
                  return <VideoCard key={v.id} video={v} to={first ? `/p/${first.id}` : undefined} meta={first && <span>{tl(first.name)}</span>} />
                })}
              </div>
            ) : (
              <Card><EmptyState compact title={t('لا توجد ملخصات جديدة', 'No new highlights')} /></Card>
            )}
          </section>
          <div className="space-y-6">
            <Card>
              <CardHeader title={t('قوائمي المختصرة', 'My shortlists')} icon={ListChecks} action={<Link to="/scout/shortlists" className="text-[13px] font-bold text-cyan-ink">{t('إدارة', 'Manage')}</Link>} />
              <ul className="px-5 pb-4 divide-y divide-line">
                {state.shortlists.slice(0, 4).map((s) => (
                  <li key={s.id}>
                    <Link to={`/scout/shortlists/${s.id}`} className="flex items-center justify-between gap-2 py-2.5 hover:text-navy">
                      <span className="min-w-0 truncate text-[14px] font-bold">{tl(s.name)}</span>
                      <span className="flex -space-x-2 rtl:space-x-reverse">
                        {s.playerIds.slice(0, 3).map((id) => {
                          const p = state.players.find((x) => x.id === id)
                          return p ? <Avatar key={id} name={p.name.en} hue={p.hue} size={26} ring /> : null
                        })}
                      </span>
                    </Link>
                  </li>
                ))}
                {!state.shortlists.length && <li className="py-3 text-[13px] text-ink-2">{t('لا توجد قوائم بعد', 'No shortlists yet')}</li>}
              </ul>
            </Card>
            <Card>
              <CardHeader title={t('آخر طلبات التواصل', 'Recent contact requests')} action={<Link to="/scout/requests" className="text-[13px] font-bold text-cyan-ink">{t('الكل', 'All')}</Link>} />
              <ul className="px-5 pb-4 divide-y divide-line">
                {state.contactRequests.slice(0, 4).map((r) => {
                  const p = state.players.find((x) => x.id === r.playerId)
                  return (
                    <li key={r.id} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-bold">{tl(p?.name)}</span>
                        <span className="block text-[12px] text-ink-2">{academyName(p)} · {d(r.createdAt)}</span>
                      </span>
                      <ContactStatusBadge status={r.status} />
                    </li>
                  )
                })}
              </ul>
              <div className="border-t border-line px-5 py-3">
                <Link to="/scout/requests" className="inline-flex items-center gap-1 text-[13px] font-bold text-cyan-ink">
                  {t('متابعة الطلبات', 'Track requests')} <ArrowLeft className="size-4 ltr:rotate-180" aria-hidden />
                </Link>
              </div>
            </Card>
          </div>
        </div>
      </ScreenState>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} />
    </>
  )
}
