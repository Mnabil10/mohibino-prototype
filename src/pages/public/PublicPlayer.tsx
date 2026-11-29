import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Award, BadgeCheck, CalendarDays, Footprints, Lock, MapPin, MessageSquareShare, Ruler, Share2, ShieldCheck, Shirt, Sparkles, Trophy, TrendingUp } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { RoleId } from '../../lib/roles'
import type { Player } from '../../lib/types'
import { Avatar, Badge, Button, Card, CardHeader, LinkButton, Tabs, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { AttributeBars, RadarChart, Timeline } from '../../components/ui/data'
import { SimulatedYouTube, VideoThumb, VisibilityBadge } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'

const PREVIEW_ROLES: RoleId[] = ['guardian', 'player', 'academy_owner', 'ops_manager', 'coach', 'media_manager']
const SCOUT_VIEW_ROLES: RoleId[] = ['scout', 'academy_owner', 'ops_manager', 'coach', 'media_manager', 'guardian', 'player']

type Tab = 'overview' | 'highlights' | 'achievements' | 'development'

function useAttrLabels() {
  const { t } = useI18n()
  return [
    ['pace', t('السرعة', 'Pace')],
    ['technique', t('المهارة', 'Technique')],
    ['vision', t('الرؤية', 'Vision')],
    ['physical', t('البدنية', 'Physical')],
    ['finishing', t('الإنهاء', 'Finishing')],
    ['defending', t('الدفاع', 'Defending')],
  ] as const
}

function Wrapper({ children, name }: { children: ReactNode; name?: string }) {
  const { t } = useI18n()
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('اللاعبون', 'Players'), to: '/search' }, { label: name ?? t('ملف لاعب', 'Player profile') }]} />
      <div className="mt-4">{children}</div>
    </div>
  )
}

export default function PublicPlayer() {
  const { playerId } = useParams()
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const attrLabels = useAttrLabels()
  const [tab, setTab] = useState<Tab>('overview')
  const player = sel.player(state, playerId)
  const [videoId, setVideoId] = useState<string | undefined>(undefined)

  if (!player) {
    return (
      <Wrapper>
        <h1 className="sr-only">{t('ملف غير موجود', 'Profile not found')}</h1>
        <Card as="div"><EmptyState title={t('الملف غير موجود', 'Profile not found')} body={t('قد يكون الرابط غير صحيح أو أُزيل الملف.', 'The link may be wrong or the profile was removed.')} action={<LinkButton to="/search">{t('تصفح اللاعبين', 'Browse players')}</LinkButton>} /></Card>
      </Wrapper>
    )
  }

  const academy = sel.academy(state, player.academyId)
  const team = sel.team(state, player.teamId)
  const isPrivate = !player.consent.profile || player.visibility === 'private' || player.status !== 'active'
  const preview = isPrivate && PREVIEW_ROLES.includes(state.role)
  const limited = !isPrivate && player.visibility === 'scouts' && !SCOUT_VIEW_ROLES.includes(state.role)

  if (isPrivate && !preview) {
    return (
      <Wrapper>
        <h1 className="sr-only">{t('ملف خاص', 'Private profile')}</h1>
        <Card as="div">
          <EmptyState icon={Lock} title={t('هذا الملف خاص', 'This profile is private')} body={t('لم يمنح ولي الأمر موافقة على ظهور هذا الملف للعامة. تحمي موهبينو خصوصية القاصرين افتراضيًا.', 'The guardian hasn’t consented to this profile being public. MOHIBINO protects minors’ privacy by default.')} action={<LinkButton to="/search" variant="secondary">{t('تصفح ملفات أخرى', 'Browse other profiles')}</LinkButton>} />
        </Card>
      </Wrapper>
    )
  }

  if (limited) {
    return (
      <Wrapper name={tl(player.name)}>
        <Card as="div" className="mx-auto max-w-lg overflow-hidden">
          <div className="pitch-bg h-24" />
          <div className="relative -mt-10 px-6 pb-6 text-center">
            <Avatar name={player.name.en} hue={player.hue} size={80} ring className="mx-auto" />
            <h1 className="mt-3 text-[22px] font-extrabold">{tl(player.name).split(' ')[0]} {tl(player.name).split(' ').slice(1).join(' ').charAt(0)}.</h1>
            <p className="text-ink-2">{tl(POSITION_LABEL[player.position])} · {tl(academy?.short)}</p>
            <div className="mt-5 text-start">
              <Callout tone="info" icon={ShieldCheck} title={t('الملف الكامل متاح للكشافين الموثقين', 'Full profile visible to verified scouts')}>
                {t('اختار ولي الأمر أن يظهر الملف الكامل للكشافين الموثقين فقط.', 'The guardian chose to show the full profile to verified scouts only.')}
              </Callout>
            </div>
            <Button className="mt-5" variant="dark" onClick={() => switchRole('scout', `/p/${player.id}`)}>{t('الدخول ككشّاف موثّق', 'Sign in as a verified scout')}</Button>
          </div>
        </Card>
      </Wrapper>
    )
  }

  const videos = player.videoIds.map((id) => sel.video(state, id)).filter((v): v is NonNullable<typeof v> => !!v && v.status === 'published')
  const current = videos.find((v) => v.id === videoId) ?? videos[0]
  const values = attrLabels.map(([k]) => player.attributes[k as keyof Player['attributes']])

  const share = () => {
    void navigator.clipboard?.writeText(window.location.href).catch(() => {})
    toast({ title: t('تم نسخ رابط الملف (محاكاة)', 'Profile link copied (simulated)'), tone: 'ok' })
  }

  const facts = [
    { icon: CalendarDays, k: t('العمر', 'Age'), v: `${n(player.age)} ${t('سنة', 'yrs')}` },
    { icon: Shirt, k: t('رقم القميص', 'Jersey'), v: `#${player.jersey}` },
    { icon: Footprints, k: t('القدم', 'Foot'), v: player.foot === 'left' ? t('اليسرى', 'Left') : player.foot === 'both' ? t('كلتاهما', 'Both') : t('اليمنى', 'Right') },
    { icon: Ruler, k: t('الطول', 'Height'), v: `${player.heightCm} ${t('سم', 'cm')}` },
  ]

  const stats = [
    [t('مباريات', 'Matches'), player.stats.matches],
    [t('دقائق', 'Minutes'), n(player.stats.minutes)],
    [player.position === 'GK' ? t('شباك نظيفة', 'Clean sheets') : t('أهداف', 'Goals'), player.position === 'GK' ? player.stats.cleanSheets : player.stats.goals],
    [t('صناعة', 'Assists'), player.stats.assists],
    [t('دقة التمرير', 'Pass acc.'), `${player.stats.passAcc}%`],
    [t('أقصى سرعة', 'Top speed'), `${player.stats.topSpeed}`],
  ] as const

  return (
    <Wrapper name={tl(player.name)}>
      {preview && (
        <div className="mb-4">
          <Callout tone="warn" icon={Lock} title={t('معاينة — هذا الملف غير منشور للعامة', 'Preview — this profile is not public')}>
            {t('تراه لأنك ضمن الأكاديمية أو الأسرة. سيظهر للعامة أو للكشافين فقط بعد موافقة ولي الأمر.', 'You see it because you belong to the academy or family. It becomes visible only after guardian consent.')}
          </Callout>
        </div>
      )}
      <ScreenState>
        {/* Hero */}
        <Card as="div" className="overflow-hidden">
          <div className="relative pitch-bg px-5 pb-20 pt-6 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <VisibilityBadge v={player.visibility} />
              <Button size="sm" variant="outline-light" icon={Share2} onClick={share}>{t('مشاركة', 'Share')}</Button>
            </div>
            <span className="pointer-events-none absolute bottom-2 end-6 text-[96px] font-extrabold leading-none text-white/10 num" aria-hidden>{player.jersey}</span>
          </div>
          <div className="relative -mt-14 px-5 pb-6 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <Avatar name={player.name.en} hue={player.hue} size={104} ring />
              <div className="min-w-0 flex-1 sm:pt-16">
                <h1 className="text-[26px] font-extrabold leading-tight sm:text-[30px]">{tl(player.name)}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ink-2">
                  <Badge tone="emerald">{tl(POSITION_LABEL[player.position])}</Badge>
                  {player.secondary && <Badge>{tl(POSITION_LABEL[player.secondary])}</Badge>}
                  {academy && (
                    <Link to={`/a/${academy.id}`} className="inline-flex items-center gap-1 font-bold text-cyan-ink hover:underline">
                      {tl(academy.name)} {academy.verified && <BadgeCheck className="size-4 text-cyan" aria-label={t('أكاديمية موثقة', 'Verified academy')} />}
                    </Link>
                  )}
                  <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden /> {tl(player.city)}</span>
                </p>
              </div>
              <div className="flex gap-2">
                <Button icon={MessageSquareShare} onClick={() => switchRole('scout', `/scout/contact/${player.id}`)}>{t('طلب تواصل', 'Request contact')}</Button>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {facts.map((f) => (
                <div key={f.k} className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
                  <f.icon className="size-5 text-ink-2" aria-hidden />
                  <div>
                    <dt className="text-[11.5px] text-ink-2">{f.k}</dt>
                    <dd className="text-[14px] font-extrabold num">{f.v}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </Card>

        <Tabs
          className="mt-6"
          label={t('أقسام الملف', 'Profile sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: t('نظرة عامة', 'Overview') },
            { id: 'highlights', label: t('الملخصات', 'Highlights'), count: videos.length },
            { id: 'achievements', label: t('الإنجازات', 'Achievements'), count: player.achievements.length },
            { id: 'development', label: t('التطور', 'Development') },
          ]}
        />

        <div className="mt-6">
          {tab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-6">
                <Card>
                  <CardHeader title={t('نبذة', 'About')} />
                  <div className="px-5 pb-5">
                    <p className="text-[14.5px] leading-relaxed">{tl(player.bio)}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">{player.tags.map((tg) => <Badge key={tg.en} tone="info">{tl(tg)}</Badge>)}</div>
                  </div>
                </Card>
                <Card>
                  <CardHeader title={t('إحصائيات الموسم', 'Season statistics')} subtitle={`${tl(team?.name)} · ${team?.season ?? ''}`} />
                  <dl className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-3">
                    {stats.map(([k, v]) => (
                      <div key={k} className="rounded-2xl border border-line p-3 text-center">
                        <dt className="text-[12px] text-ink-2">{k}</dt>
                        <dd className="mt-0.5 text-[22px] font-extrabold num">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mx-5 mb-5 flex items-center justify-between rounded-2xl bg-emerald-soft p-4">
                    <span className="text-[14px] font-bold text-emerald-ink">{t('متوسط التقييم', 'Average rating')}</span>
                    <span className="text-[26px] font-extrabold num text-emerald-ink">{player.stats.rating.toFixed(1)}</span>
                  </div>
                </Card>
                {current && (
                  <Card>
                    <CardHeader title={t('أحدث ملخص', 'Latest highlight')} action={<Button size="sm" variant="ghost" onClick={() => setTab('highlights')}>{t('كل الملخصات', 'All highlights')}</Button>} />
                    <div className="px-5 pb-5"><SimulatedYouTube video={current} /></div>
                  </Card>
                )}
              </div>
              <div className="space-y-6">
                <Card>
                  <CardHeader title={t('الخصائص الفنية', 'Attributes')} subtitle={t('تقييم المدرب — آخر تحديث', 'Coach assessment — last updated') + ' ' + d(player.development[0]?.date ?? '2026-11-10')} />
                  <div className="px-5 pb-5">
                    <RadarChart values={values} labels={attrLabels.map(([, lb]) => lb)} />
                    <div className="mt-4"><AttributeBars items={attrLabels.map(([k, lb]) => ({ label: lb, value: player.attributes[k as keyof Player['attributes']] }))} /></div>
                  </div>
                </Card>
                <Callout tone="info" icon={ShieldCheck} title={t('التواصل عبر الأكاديمية وولي الأمر', 'Contact goes through the academy and guardian')}>
                  {t('لا تُعرض بيانات تواصل اللاعب أو أسرته. يمكن للكشافين الموثقين إرسال طلب تراجعه الأكاديمية ثم ولي الأمر.', 'The player’s and family’s contact details are never shown. Verified scouts can send a request reviewed by the academy, then the guardian.')}
                </Callout>
              </div>
            </div>
          )}

          {tab === 'highlights' && (
            videos.length === 0 ? (
              <Card as="div"><EmptyState icon={Sparkles} title={t('لا توجد ملخصات منشورة بعد', 'No published highlights yet')} body={t('تظهر الملخصات هنا بعد مراجعة المدرب وموافقة ولي الأمر على النشر.', 'Highlights appear here after coach review and guardian publishing consent.')} /></Card>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
                <div>{current && <SimulatedYouTube video={current} />}</div>
                <ul className="space-y-3" aria-label={t('قائمة الملخصات', 'Highlight list')}>
                  {videos.map((v) => (
                    <li key={v.id}>
                      <button type="button" onClick={() => setVideoId(v.id)} aria-pressed={current?.id === v.id} className={cn('flex w-full gap-3 rounded-2xl border p-2 text-start transition-colors', current?.id === v.id ? 'border-emerald bg-emerald-soft/50' : 'border-line bg-surface hover:bg-canvas')}>
                        <VideoThumb video={v} className="w-32 shrink-0" />
                        <span className="min-w-0 py-1">
                          <span className="line-clamp-2 block text-[13.5px] font-extrabold">{tl(v.highlightTitle ?? v.title)}</span>
                          <span className="mt-1 block text-[12px] text-ink-2">{d(v.publishedAt ?? v.date)} · <span className="num">{n(v.views ?? 0)}</span> {t('مشاهدة', 'views')}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          )}

          {tab === 'achievements' && (
            player.achievements.length === 0 ? (
              <Card as="div"><EmptyState icon={Trophy} title={t('لا توجد إنجازات مسجلة', 'No achievements recorded')} /></Card>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {player.achievements.map((a) => (
                  <Card as="li" key={a.id} className="flex items-start gap-3 p-5">
                    <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', a.kind === 'award' ? 'bg-gold-soft text-gold-ink' : a.kind === 'selection' ? 'bg-cyan-soft text-cyan-ink' : 'bg-emerald-soft text-emerald-ink')}>
                      {a.kind === 'award' ? <Trophy className="size-5" aria-hidden /> : a.kind === 'selection' ? <Award className="size-5" aria-hidden /> : <TrendingUp className="size-5" aria-hidden />}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-extrabold">{tl(a.title)}</h3>
                      <p className="text-[13px] text-ink-2">{d(a.date)}</p>
                    </div>
                  </Card>
                ))}
              </ul>
            )
          )}

          {tab === 'development' && (
            <Card>
              <CardHeader title={t('سجل التطور', 'Development history')} subtitle={t('ملخصات تقييمات المدرب المعتمدة للنشر', 'Coach assessment summaries approved for publishing')} />
              <div className="px-5 pb-6">
                <Timeline
                  items={player.development.map((e) => ({
                    id: e.id,
                    tone: 'ok' as const,
                    title: tl(e.title),
                    meta: (
                      <>
                        {d(e.date)} — {tl(e.note)}{' '}
                        {Object.entries(e.delta).map(([k, v]) => (
                          <Badge key={k} tone="emerald" className="ms-1">{attrLabels.find(([a]) => a === k)?.[1]} +{v}</Badge>
                        ))}
                      </>
                    ),
                  }))}
                />
              </div>
            </Card>
          )}
        </div>
      </ScreenState>
    </Wrapper>
  )
}
