import { useState } from 'react'
import { Download, ExternalLink, Film, Lock, Star } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { developmentLevel } from '../../lib/experience'
import { Badge, Button, LinkButton, TabPanel, Tabs, cn } from '../../components/ui/primitives'
import { EmptyState, Skeleton, useToast } from '../../components/ui/feedback'
import { VideoThumb } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { TournamentPicker, canFeature, useTeamName } from './_shared'

export default function TournamentMedia() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const [tid, setTid] = useState(state.tournaments[0]?.id ?? '')
  const [tab, setTab] = useState<'talent' | 'coverage'>('talent')
  const tr = state.tournaments.find((x) => x.id === tid) ?? state.tournaments[0]
  const teamName = useTeamName(tr)

  if (!tr) {
    return (
      <StageGate requiredRoles={['organizer']}>
        <h1 className="sr-only">{t('الإعلام والمواهب المميزة', 'Media & featured talent')}</h1>
        <div className="panel"><EmptyState title={t('لا توجد بطولات بعد', 'No tournaments yet')} body={t('أنشئ بطولة لتبدأ تغطيتها وإبراز مواهبها بموافقة الأسر.', 'Create a tournament to start its coverage and feature talent with family consent.')} action={<LinkButton to="/tournament/setup">{t('إنشاء بطولة', 'Create tournament')}</LinkButton>} /></div>
      </StageGate>
    )
  }

  const academyIds = new Set(tr.teams.map((x) => x.academyId).filter(Boolean))
  const candidates = state.players.filter((p) => academyIds.has(p.academyId) && p.status !== 'draft')
  const eligible = candidates.filter(canFeature)
  const filmed = tr.fixtures.filter((f) => f.score).length

  const toggleFeatured = (pid: string, on: boolean) => {
    const p = state.players.find((x) => x.id === pid)
    if (!p || (on && !canFeature(p))) return
    actions.updateTournament(tr.id, (x) => ({ ...x, featuredPlayerIds: on ? [...x.featuredPlayerIds, pid] : x.featuredPlayerIds.filter((id) => id !== pid) }))
    toast({ title: on ? t('أضيف للمواهب المميزة', 'Added to featured talent') : t('أزيل من المواهب المميزة', 'Removed from featured talent'), body: tl(p.name), tone: on ? 'ok' : 'info' })
    const key = `featured-${tr.id}-${pid}`
    if (on && !state.experience.seenMoments.includes(key)) {
      actions.markMomentSeen(key)
      const team = state.teams.find((x) => x.id === p.teamId)
      celebrate({
        id: key,
        kind: 'achievement',
        eyebrow: t('موهبة مميزة في البطولة', 'Featured tournament talent'),
        title: tl(p.name),
        body: t(`سيظهر في صفحة ${tr.name.ar} العامة — بموافقة ولي أمره على النشر.`, `Appears on the ${tr.name.en} public page — with guardian publishing consent.`),
        identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: `${tl(POSITION_LABEL[p.position])} · ${team?.ageGroup ?? ''} · ${tl(state.academies.find((a) => a.id === p.academyId)?.short)}` },
        next: { label: t('متابعة الإبراز', 'Continue featuring'), to: '/tournament/media' },
      })
    }
  }

  return (
    <StageGate requiredRoles={['organizer']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('غرفة يوم المباراة · الإعلام', 'Matchday control · Media')}
          title={t('المواهب المميزة والتغطية', 'Featured talent & coverage')}
          subtitle={tl(tr.name)}
          stats={[
            { label: t('مميزون', 'Featured'), value: n(tr.featuredPlayerIds.length), hint: t('على الصفحة العامة', 'on the public page') },
            { label: t('مؤهلون', 'Eligible'), value: n(eligible.length), hint: t('بموافقة ملف ونشر', 'with profile & publishing consent') },
            { label: t('مباريات مصوّرة', 'Matches filmed'), value: `${n(filmed)}/${n(tr.fixtures.length)}` },
          ]}
          actions={
            <>
              <LinkButton to={`/t/${tr.id}`} variant="outline-light" size="sm" iconEnd={ExternalLink}>{t('معاينة الصفحة العامة', 'Preview public page')}</LinkButton>
              <Button variant="gold" size="sm" icon={Download} onClick={() => toast({ title: t('حزمة إعلامية (محاكاة)', 'Press kit (simulated)'), body: t('شعارات، جدول، وصور معتمدة — لا تتضمن صور قاصرين بدون موافقة.', 'Logos, schedule and approved images — no minors’ images without consent.'), tone: 'info' })}>{t('تنزيل الحزمة الإعلامية', 'Download press kit')}</Button>
            </>
          }
        />
        <TournamentPicker tournaments={state.tournaments} value={tr.id} onChange={setTid} />
        <Tabs idBase="tournament-media" label={t('أقسام الإعلام', 'Media sections')} value={tab} onChange={setTab} tabs={[{ id: 'talent', label: t('المواهب المميزة', 'Featured talent'), count: tr.featuredPlayerIds.length }, { id: 'coverage', label: t('تغطية المباريات', 'Match coverage'), count: tr.fixtures.length }]} />

        <TabPanel idBase="tournament-media" tabId={tab}>
        {tab === 'talent' ? (
          <StageSection id="talent-h" kicker={t('على المسرح', 'On stage')} title={t('من يظهر على صفحة البطولة؟', 'Who appears on the tournament page?')} meaning={t('فقط من منح ولي أمره موافقة الملف والنشر. البقية معطّلون مع ذكر السبب — لا استثناءات.', 'Only players whose guardian granted profile and publishing consent. Others are disabled with the reason — no exceptions.')}>
            <SigFrame status={candidates.length === 0 && status === 'ready' ? 'empty' : status} skeleton={<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-36" />)}</div>} empty={{ icon: Star, title: t('لا لاعبين مرتبطين بعد', 'No linked players yet'), body: t('عندما تسجّل أكاديمية على المنصة في البطولة يظهر لاعبوها المؤهلون هنا للإبراز.', 'When a platform academy registers for the tournament, its eligible players appear here to feature.') }}>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {candidates.map((p) => {
                  const allowed = canFeature(p)
                  const on = tr.featuredPlayerIds.includes(p.id)
                  return (
                    <li key={p.id} className={cn('flex flex-col rounded-2xl border p-3.5', on ? 'border-gold/60 bg-gold-soft' : 'border-line bg-surface-2', !allowed && 'opacity-75')}>
                      <div className="flex items-center gap-3">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl font-en text-[16px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${p.hue} 65% 40%), hsl(${(p.hue + 40) % 360} 70% 18%))` }} aria-hidden>{p.jersey}</span>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-extrabold">{allowed ? tl(p.name) : tl(p.name).split(' ')[0]}</p>
                          <p className="truncate text-[12px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {tl(state.academies.find((a) => a.id === p.academyId)?.short)}</p>
                          {allowed && <p className="text-[11.5px] font-bold text-emerald-ink">{tl(developmentLevel(p).level.name)}</p>}
                        </div>
                      </div>
                      {!allowed && <p className="mt-2 flex items-center gap-1 text-[11.5px] font-bold text-warning-ink"><Lock className="size-3" aria-hidden />{t('لا توجد موافقة نشر من ولي الأمر', 'No publishing consent from guardian')}</p>}
                      <div className="mt-auto pt-3">
                        <Button size="sm" block variant={on ? 'gold' : 'secondary'} icon={Star} disabled={!allowed} aria-pressed={on} onClick={() => toggleFeatured(p.id, !on)}>
                          {on ? t('مميز — إلغاء', 'Featured — remove') : t('إبراز', 'Feature')}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </SigFrame>
          </StageSection>
        ) : (
          <StageSection id="cov-h" kicker={t('التغطية', 'Coverage')} title={t('تصوير المباريات', 'Match filming')} meaning={t('المباريات المصوّرة تُرسل لاستوديو الأكاديمية: ذكاء اصطناعي ثم مراجعة المدرب قبل أي نشر.', 'Filmed matches go to the academy studio: AI first, then coach review, before anything is published.')}>
            <SigFrame status={tr.fixtures.length === 0 && status === 'ready' ? 'empty' : status} skeleton={<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-56" />)}</div>} empty={{ icon: Film, title: t('لا مباريات للتغطية بعد', 'No matches to cover yet'), body: t('أضف المباريات من صفحة الجدول وعيّن فريق تصوير لكل مباراة.', 'Add fixtures on the schedule page and assign a camera crew to each.'), action: <LinkButton to="/tournament/fixtures" size="sm">{t('الجدول', 'Fixtures')}</LinkButton> }}>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {tr.fixtures.map((f, i) => {
                  const played = !!f.score
                  return (
                    <li key={f.id} className="rounded-2xl border border-line bg-surface-2 p-1.5">
                      <VideoThumb video={{ hue: (tr.hue + i * 23) % 360, durationSec: played ? 5400 : 0, title: { ar: `${teamName(f.home)} ضد ${teamName(f.away)}`, en: `${teamName(f.home)} vs ${teamName(f.away)}` } }} />
                      <div className="p-3">
                        <h3 className="text-[14px] font-extrabold">{teamName(f.home)} {t('ضد', 'vs')} {teamName(f.away)}</h3>
                        <p className="mt-1 text-[12px] text-ink-2">{tl(f.round)} · {d(f.date, { day: 'numeric', month: 'short' })}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {played ? <Badge tone="ok" dot>{t('صُوّرت — ملخص قيد المراجعة', 'Filmed — highlight in review')}</Badge> : <Badge tone="info" dot>{t('مجدولة للتصوير', 'Scheduled for filming')}</Badge>}
                          {played && <span className="text-[12px] font-bold num" dir="ltr">{f.score?.[0]} – {f.score?.[1]}</span>}
                        </div>
                        <Button size="sm" variant="ghost" className="mt-2" onClick={() => toast({ title: played ? t('تم إرسال الفيديو لاستوديو الأكاديمية (محاكاة)', 'Video sent to the academy studio (simulated)') : t('تم تعيين مصوّر للمباراة (محاكاة)', 'Camera crew assigned (simulated)'), tone: 'info' })}>
                          {played ? t('إرسال للمعالجة', 'Send for processing') : t('تعيين مصوّر', 'Assign crew')}
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </SigFrame>
          </StageSection>
        )}
        </TabPanel>
      </div>
    </StageGate>
  )
}
