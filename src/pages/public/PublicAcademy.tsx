import { Link, useParams } from 'react-router'
import { BadgeCheck, Building2, CalendarDays, Clock, Globe, MapPin, MessageSquare, Trophy, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { Badge, Button, Card, CardHeader, LinkButton } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { PlayerCard, VideoCard } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'

export default function PublicAcademy() {
  const { academyId } = useParams()
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const academy = sel.academy(state, academyId)

  if (!academy) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="sr-only">{t('أكاديمية غير موجودة', 'Academy not found')}</h1>
        <Card as="div"><EmptyState icon={Building2} title={t('الأكاديمية غير موجودة', 'Academy not found')} action={<LinkButton to="/discover">{t('تصفح الأكاديميات', 'Browse academies')}</LinkButton>} /></Card>
      </div>
    )
  }

  const branches = state.branches.filter((b) => b.academyId === academy.id)
  const teams = state.teams.filter((tm) => tm.academyId === academy.id)
  const players = sel.publicPlayers(state).filter((p) => p.academyId === academy.id)
  const videos = state.videos.filter((v) => v.academyId === academy.id && v.status === 'published' && v.youtubeVisibility === 'public')
  const tournaments = state.tournaments.filter((tr) => tr.teams.some((tm) => tm.academyId === academy.id))

  return (
    <>
      <section className="text-white" style={{ background: `linear-gradient(135deg, hsl(${academy.hue} 60% 22%), #061A3A 70%)` }}>
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="[&_a]:text-white/70 [&_span]:text-white/90">
            <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('الأكاديميات', 'Academies'), to: '/discover' }, { label: tl(academy.short) }]} />
          </div>
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="grid size-20 shrink-0 place-items-center rounded-3xl text-[32px] font-extrabold" style={{ background: `hsl(${academy.hue} 65% 38%)` }} aria-hidden>
              {academy.short.en.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="flex flex-wrap items-center gap-2 text-[28px] font-extrabold leading-tight sm:text-[34px]">
                {tl(academy.name)}
                {academy.verified ? <Badge tone="info" icon={BadgeCheck}>{t('موثقة', 'Verified')}</Badge> : <Badge tone="warn">{t('بانتظار التحقق', 'Verification pending')}</Badge>}
              </h1>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-white/75">
                <span className="flex items-center gap-1"><MapPin className="size-4" aria-hidden /> {tl(academy.city)}</span>
                <span className="flex items-center gap-1"><CalendarDays className="size-4" aria-hidden /> {t('تأسست', 'Founded')} <span className="num">{academy.founded}</span></span>
                <span className="flex items-center gap-1" dir="ltr"><Globe className="size-4" aria-hidden /> {academy.website}</span>
              </p>
            </div>
            <Button variant="outline-light" icon={MessageSquare} onClick={() => toast({ title: t('تم إرسال استفسارك عبر المنصة (محاكاة)', 'Your enquiry was sent through the platform (simulated)'), body: t('ستتواصل الأكاديمية عبر صندوق رسائل موهبينو.', 'The academy will reply via the MOHIBINO inbox.'), tone: 'info' })}>
              {t('راسل الأكاديمية', 'Message academy')}
            </Button>
          </div>
          <dl className="mt-8 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [t('لاعب', 'Players'), n(academy.playersCount)],
              [t('مدرب', 'Coaches'), n(academy.coachesCount)],
              [t('فروع', 'Branches'), n(branches.length)],
              [t('فرق', 'Teams'), n(teams.length)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/10 p-3">
                <dt className="text-[12px] text-white/60">{k}</dt>
                <dd className="text-[22px] font-extrabold num">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <ScreenState>
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-6">
              <Card>
                <CardHeader title={t('عن الأكاديمية', 'About the academy')} />
                <div className="px-5 pb-5">
                  <p className="leading-relaxed">{tl(academy.about)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{academy.sports.map((s) => <Badge key={s.en} tone="emerald">{tl(s)}</Badge>)}</div>
                </div>
              </Card>

              <section aria-labelledby="ac-players">
                <h2 id="ac-players" className="mb-4 text-[20px] font-extrabold">{t('لاعبون بملفات عامة', 'Players with public profiles')}</h2>
                {players.length === 0 ? (
                  <Card as="div"><EmptyState compact icon={Users} title={t('لا توجد ملفات عامة', 'No public profiles')} body={t('ملفات لاعبي هذه الأكاديمية خاصة أو مخصصة للكشافين.', 'This academy’s player profiles are private or scouts-only.')} /></Card>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {players.map((p) => <PlayerCard key={p.id} player={p} academy={academy} to={`/p/${p.id}`} />)}
                  </div>
                )}
              </section>

              {videos.length > 0 && (
                <section aria-labelledby="ac-videos">
                  <h2 id="ac-videos" className="mb-4 text-[20px] font-extrabold">{t('ملخصات منشورة', 'Published highlights')}</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {videos.map((v) => <VideoCard key={v.id} video={v} to={v.attachedPlayerIds[0] ? `/p/${v.attachedPlayerIds[0]}` : undefined} meta={<span className="num">{n(v.views ?? 0)} {t('مشاهدة', 'views')}</span>} />)}
                  </div>
                </section>
              )}
            </div>

            <div className="space-y-6">
              {academy.honours.length > 0 && (
                <Card>
                  <CardHeader icon={Trophy} title={t('الإنجازات', 'Honours')} />
                  <ul className="space-y-2 px-5 pb-5">
                    {academy.honours.map((h) => <li key={h.en} className="flex items-start gap-2 text-[14px]"><Trophy className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden /> {tl(h)}</li>)}
                  </ul>
                </Card>
              )}
              <Card>
                <CardHeader icon={MapPin} title={t('الفروع والمرافق', 'Branches & facilities')} />
                <ul className="divide-y divide-line px-5 pb-3">
                  {branches.map((b) => (
                    <li key={b.id} className="py-3">
                      <p className="font-extrabold">{tl(b.name)} <span className="text-[13px] font-semibold text-ink-2">· {tl(b.district)}</span></p>
                      <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-2"><Clock className="size-3.5" aria-hidden /> {tl(b.schedule)}</p>
                      <div className="mt-2 flex flex-wrap gap-1">{b.facilities.map((f) => <Badge key={f.en}>{tl(f)}</Badge>)}</div>
                    </li>
                  ))}
                  {branches.length === 0 && <li className="py-3 text-[14px] text-ink-2">{t('لم تُضف فروع بعد', 'No branches added yet')}</li>}
                </ul>
              </Card>
              <Card>
                <CardHeader icon={Users} title={t('الفرق', 'Teams')} />
                <ul className="divide-y divide-line px-5 pb-3">
                  {teams.map((tm) => (
                    <li key={tm.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                      <span className="font-bold">{tl(tm.name)}</span>
                      <span className="text-ink-2 num" dir="ltr">{tm.record.w}W {tm.record.d}D {tm.record.l}L</span>
                    </li>
                  ))}
                </ul>
              </Card>
              {tournaments.length > 0 && (
                <Card>
                  <CardHeader icon={CalendarDays} title={t('البطولات', 'Tournaments')} />
                  <ul className="space-y-2 px-5 pb-5">
                    {tournaments.map((tr) => (
                      <li key={tr.id}>
                        <Link to={`/t/${tr.id}`} className="flex items-center justify-between rounded-xl border border-line p-3 hover:bg-surface-2">
                          <span className="text-[14px] font-bold">{tl(tr.name)}</span>
                          <span className="text-[12px] text-ink-2">{d(tr.start)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              <Callout tone="info" title={t('التواصل بشأن اللاعبين', 'Contact about players')}>
                {t('طلبات الكشافين تُراجع من الأكاديمية ثم ولي الأمر — لا تُشارك بيانات القاصرين.', 'Scout requests are reviewed by the academy, then the guardian — minors’ details are never shared.')}
              </Callout>
            </div>
          </div>
        </ScreenState>
      </div>
    </>
  )
}
