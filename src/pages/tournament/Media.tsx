import { useState } from 'react'
import { Download, ExternalLink, Lock, Star } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, LinkButton, Tabs, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { VideoThumb } from '../../components/ui/domain'
import { TournamentPicker, useTeamName } from './_shared'

export default function TournamentMedia() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [tid, setTid] = useState(state.tournaments[0]?.id ?? '')
  const [tab, setTab] = useState<'coverage' | 'talent'>('coverage')
  const tr = state.tournaments.find((x) => x.id === tid) ?? state.tournaments[0]
  const teamName = useTeamName(tr)

  if (!tr) return <Card><EmptyState title={t('لا توجد بطولات', 'No tournaments')} action={<LinkButton to="/tournament/setup">{t('إنشاء بطولة', 'Create tournament')}</LinkButton>} /></Card>

  const academyIds = new Set(tr.teams.map((x) => x.academyId).filter(Boolean))
  const candidates = state.players.filter((p) => academyIds.has(p.academyId) && p.status !== 'draft')
  const toggleFeatured = (pid: string, on: boolean) => {
    actions.updateTournament(tr.id, (x) => ({ ...x, featuredPlayerIds: on ? [...x.featuredPlayerIds, pid] : x.featuredPlayerIds.filter((id) => id !== pid) }))
    const p = state.players.find((x) => x.id === pid)
    toast({ title: on ? t('أضيف للمواهب المميزة', 'Added to featured talent') : t('أزيل من المواهب المميزة', 'Removed from featured talent'), body: tl(p?.name), tone: on ? 'ok' : 'info' })
  }

  return (
    <>
      <PageHeader
        title={t('الإعلام والمواهب المميزة', 'Media & featured talent')}
        subtitle={tl(tr.name)}
        crumbs={[{ label: t('البطولات', 'Tournaments'), to: '/tournament' }, { label: t('الإعلام', 'Media') }]}
        actions={
          <>
            <LinkButton to={`/t/${tr.id}`} variant="secondary" iconEnd={ExternalLink}>{t('معاينة الصفحة العامة', 'Preview public page')}</LinkButton>
            <Button icon={Download} onClick={() => toast({ title: t('حزمة إعلامية (محاكاة)', 'Press kit (simulated)'), body: t('شعارات، جدول، وصور معتمدة — لا تتضمن صور قاصرين بدون موافقة.', 'Logos, schedule and approved images — no minors’ images without consent.'), tone: 'info' })}>{t('تنزيل الحزمة الإعلامية', 'Download press kit')}</Button>
          </>
        }
      />
      <div className="mb-5"><TournamentPicker tournaments={state.tournaments} value={tr.id} onChange={setTid} /></div>
      <ScreenState requiredRoles={['organizer']} empty={<EmptyState title={t('لا توجد تغطية بعد', 'No coverage yet')} />}>
        <Tabs label={t('أقسام الإعلام', 'Media sections')} value={tab} onChange={setTab} className="mb-5" tabs={[{ id: 'coverage', label: t('تغطية المباريات', 'Match coverage'), count: tr.fixtures.length }, { id: 'talent', label: t('المواهب المميزة', 'Featured talent'), count: tr.featuredPlayerIds.length }]} />
        {tab === 'coverage' ? (
          tr.fixtures.length === 0 ? <Card><EmptyState compact title={t('لا توجد مباريات', 'No fixtures')} /></Card> : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {tr.fixtures.map((f, i) => {
                const played = !!f.score
                return (
                  <Card key={f.id} as="article" className="p-1.5">
                    <VideoThumb video={{ hue: (tr.hue + i * 23) % 360, durationSec: played ? 5400 : 0, title: { ar: `${teamName(f.home)} ضد ${teamName(f.away)}`, en: `${teamName(f.home)} vs ${teamName(f.away)}` } }} />
                    <div className="p-3">
                      <h3 className="text-[14px] font-extrabold">{teamName(f.home)} {t('ضد', 'vs')} {teamName(f.away)}</h3>
                      <p className="mt-1 text-[12.5px] text-ink-2">{tl(f.round)} · {d(f.date, { day: 'numeric', month: 'short' })}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {played ? <Badge tone="ok" dot>{t('صُوّرت — ملخص قيد المراجعة', 'Filmed — highlight in review')}</Badge> : <Badge tone="info" dot>{t('مجدولة للتصوير', 'Scheduled for filming')}</Badge>}
                        {played && <span className="text-[12px] font-bold num" dir="ltr">{f.score?.[0]} – {f.score?.[1]}</span>}
                      </div>
                      <Button size="sm" variant="ghost" className="mt-2" onClick={() => toast({ title: played ? t('تم إرسال الفيديو لاستوديو الأكاديمية (محاكاة)', 'Video sent to the academy studio (simulated)') : t('تم تعيين مصوّر للمباراة (محاكاة)', 'Camera crew assigned (simulated)'), tone: 'info' })}>
                        {played ? t('إرسال للمعالجة', 'Send for processing') : t('تعيين مصوّر', 'Assign crew')}
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )
        ) : (
          <div className="space-y-4">
            <Callout tone="info" icon={Lock}>{t('يمكن إبراز اللاعبين الذين منح أولياء أمورهم موافقة النشر فقط. البقية معطلة مع ذكر السبب.', 'Only players whose guardians granted publishing consent can be featured. Others are disabled with the reason shown.')}</Callout>
            <Card>
              <CardHeader title={t('لاعبو الأكاديميات المشاركة', 'Players from participating academies')} icon={Star} />
              <ul className="divide-y divide-line">
                {candidates.map((p) => {
                  const allowed = p.consent.publishing && p.consent.profile
                  const on = tr.featuredPlayerIds.includes(p.id)
                  return (
                    <li key={p.id} className={cn('flex flex-wrap items-center gap-3 px-5 py-3', !allowed && 'opacity-70')}>
                      <Avatar name={p.name.en} hue={p.hue} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-bold">{tl(p.name)}</p>
                        <p className="text-[12.5px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {tl(state.academies.find((a) => a.id === p.academyId)?.short)}</p>
                        {!allowed && <p className="text-[12px] font-bold text-warning-ink">{t('لا توجد موافقة نشر من ولي الأمر', 'No publishing consent from guardian')}</p>}
                      </div>
                      <Button size="sm" variant={on ? 'gold' : 'secondary'} icon={Star} disabled={!allowed} aria-pressed={on} onClick={() => toggleFeatured(p.id, !on)}>
                        {on ? t('مميز', 'Featured') : t('إبراز', 'Feature')}
                      </Button>
                    </li>
                  )
                })}
                {!candidates.length && <li className="px-5 py-6 text-[13px] text-ink-2">{t('لا توجد أكاديميات مرتبطة بهذه البطولة على المنصة.', 'No platform academies are linked to this tournament.')}</li>}
              </ul>
            </Card>
          </div>
        )}
      </ScreenState>
    </>
  )
}
