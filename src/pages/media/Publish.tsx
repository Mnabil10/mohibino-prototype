import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CheckCircle2, ExternalLink, Eye, Film, MonitorPlay, Send, Share2, ShieldAlert, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, Field, LinkButton, RadioGroup, Select } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { SimulatedYouTube, VideoStatusBadge, VideoThumb, fmtTime } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'

function Picker() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const academyId = sel.currentAcademyId(state)
  const list = state.videos.filter((v) => v.academyId === academyId && (v.status === 'ready' || v.status === 'published'))
  if (!list.length)
    return <Card><EmptyState icon={Send} title={t('لا يوجد ملخص جاهز للنشر', 'No highlight ready to publish')} body={t('ابنِ الملخص في المحرر أولًا.', 'Build a highlight in the editor first.')} action={<LinkButton to="/media/editor">{t('فتح المحرر', 'Open editor')}</LinkButton>} /></Card>
  return (
    <Card>
      <CardHeader title={t('اختر ملخصًا', 'Choose a highlight')} icon={Film} />
      <ul className="divide-y divide-line">
        {list.map((v) => (
          <li key={v.id}>
            <Link to={`/media/publish/${v.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
              <VideoThumb video={v} className="w-28 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-bold">{tl(v.highlightTitle ?? v.title)}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2"><VideoStatusBadge status={v.status} /> {d(v.date)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function MediaPublishPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const video = sel.video(state, videoId)
  const academy = sel.academy(state, video?.academyId)
  const clipIds = video?.highlightClipIds ?? []
  const clips = state.clips.filter((c) => clipIds.includes(c.id))
  const players = [...new Set(clips.flatMap((c) => c.playerIds))].map((pid) => sel.player(state, pid)).filter((p): p is NonNullable<typeof p> => !!p)
  const [channel, setChannel] = useState('official')
  const [visibility, setVisibility] = useState<'public' | 'unlisted'>('public')
  const [attach, setAttach] = useState<string[]>(() => players.filter((p) => p.consent.publishing).map((p) => p.id))
  const [confirm, setConfirm] = useState(false)
  const [justPublished, setJustPublished] = useState(false)
  const crumbs = [{ label: t('المحتوى', 'Media'), to: '/media' }, { label: t('النشر', 'Publish') }]

  if (!videoId)
    return (
      <>
        <PageHeader title={t('النشر على يوتيوب', 'Publish to YouTube')} crumbs={crumbs} />
        <ScreenState requiredRoles={['media_manager', 'academy_owner']}><Picker /></ScreenState>
      </>
    )
  if (!video)
    return (
      <>
        <PageHeader title={t('النشر على يوتيوب', 'Publish to YouTube')} crumbs={crumbs} />
        <Card><EmptyState icon={Film} title={t('الفيديو غير موجود', 'Video not found')} action={<LinkButton to="/media/publish">{t('اختيار ملخص', 'Choose a highlight')}</LinkButton>} /></Card>
      </>
    )

  const duration = clips.reduce((s, c) => s + (c.end - c.start), 0)
  const channels = [
    { value: 'official', label: t(`قناة ${academy?.short.ar ?? ''} الرسمية (محاكاة)`, `${academy?.short.en ?? ''} official channel (simulated)`) },
    { value: 'youth', label: t(`قناة الفئات السنية — ${academy?.short.ar ?? ''} (محاكاة)`, `${academy?.short.en ?? ''} youth channel (simulated)`) },
  ]
  const attached = video.attachedPlayerIds.map((pid) => sel.player(state, pid)).filter((p): p is NonNullable<typeof p> => !!p)

  if (video.status === 'published')
    return (
      <>
        <PageHeader title={tl(video.highlightTitle ?? video.title)} subtitle={t('ملخص منشور', 'Published highlight')} crumbs={crumbs} badge={<VideoStatusBadge status="published" />} />
        <ScreenState requiredRoles={['media_manager', 'academy_owner']}>
          {justPublished && (
            <div className="mb-6">
              <Callout tone="ok" icon={CheckCircle2} title={t('تم النشر بنجاح!', 'Published successfully!')}>
                {t(`نُشر الملخص على يوتيوب (محاكاة) وأُرفق بـ ${attached.length} ملفات لاعبين في موهبينو.`, `The highlight was published to YouTube (simulated) and attached to ${attached.length} MOHIBINO player profiles.`)}
              </Callout>
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6 min-w-0">
              <SimulatedYouTube video={video} />
              <div className="grid grid-cols-3 gap-3">
                <StatCard label={t('المشاهدات', 'Views')} value={n(video.views ?? 0)} icon={Eye} tone="cyan" />
                <StatCard label={t('اللقطات', 'Clips')} value={n(video.highlightClipIds.length)} icon={Film} />
                <StatCard label={t('الملفات المرتبطة', 'Profiles')} value={n(attached.length)} icon={Users} tone="emerald" />
              </div>
            </div>
            <aside className="space-y-4">
              <Card className="p-5" as="div">
                <h2 className="text-[14px] font-extrabold">{t('رابط يوتيوب (محاكاة)', 'YouTube link (simulated)')}</h2>
                <p className="mt-2 break-all rounded-xl bg-canvas px-3 py-2 text-[13px] font-semibold num" dir="ltr">https://youtube.com/watch?v={video.youtubeId}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[12.5px] text-ink-2">
                  <Badge tone={video.youtubeVisibility === 'public' ? 'emerald' : 'neutral'}>{video.youtubeVisibility === 'public' ? t('عام', 'Public') : t('غير مدرج', 'Unlisted')}</Badge>
                  {video.publishedAt && <span>{d(video.publishedAt)}</span>}
                </div>
                <Button className="mt-3" variant="secondary" block icon={ExternalLink} onClick={() => toast({ title: t('رابط محاكى', 'Simulated link'), body: t('لا يوجد فيديو حقيقي على يوتيوب في النموذج الأولي.', 'There is no real YouTube video in the prototype.'), tone: 'info' })}>
                  {t('فتح على يوتيوب', 'Open on YouTube')}
                </Button>
              </Card>
              <Card className="p-5" as="div">
                <h2 className="text-[14px] font-extrabold">{t('يظهر على ملفات اللاعبين', 'Shown on player profiles')}</h2>
                <ul className="mt-3 space-y-2">
                  {attached.map((p) => (
                    <li key={p.id} className="flex items-center gap-2.5">
                      <Avatar name={p.name.en} hue={p.hue} size={34} />
                      <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{tl(p.name)}</span>
                      <LinkButton to={`/p/${p.id}`} size="sm" variant="secondary">{t('عرض الملف', 'View profile')}</LinkButton>
                    </li>
                  ))}
                  {attached.length === 0 && <li className="text-[13px] text-ink-2">{t('غير مرتبط بأي ملف.', 'Not attached to any profile.')}</li>}
                </ul>
                <Button className="mt-4" block variant="ghost" icon={Share2} onClick={() => toast({ title: t('أُرسل إشعار لأولياء الأمور (محاكاة)', 'Guardians notified (simulated)'), body: t('يتلقى أولياء الأمور إشعارًا داخل التطبيق فقط.', 'Guardians receive an in-app notification only.'), tone: 'ok' })}>
                  {t('مشاركة مع أولياء الأمور', 'Share with guardians')}
                </Button>
              </Card>
              <LinkButton to="/media" variant="secondary" block>{t('العودة للاستوديو', 'Back to studio')}</LinkButton>
            </aside>
          </div>
        </ScreenState>
      </>
    )

  const notReady = video.status !== 'ready' || clipIds.length === 0

  return (
    <>
      <PageHeader title={t('النشر على يوتيوب وإرفاق الملفات', 'Publish to YouTube & attach to profiles')} subtitle={tl(video.highlightTitle ?? video.title)} crumbs={crumbs} badge={<VideoStatusBadge status={video.status} />} />
      <ScreenState requiredRoles={['media_manager', 'academy_owner']}>
        {notReady ? (
          <Callout
            tone="warn"
            title={t('الملخص غير جاهز للنشر', 'Highlight not ready to publish')}
            action={video.status === 'review' ? <Button size="sm" onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('مراجعة المدرب', 'Coach review')}</Button> : <LinkButton size="sm" to={video.status === 'processing' ? `/media/processing/${video.id}` : `/media/editor/${video.id}`}>{t('متابعة', 'Continue')}</LinkButton>}
          >
            {t('أكمل المعالجة ومراجعة المدرب وبناء الملخص في المحرر أولًا.', 'Finish processing, coach review and building the highlight in the editor first.')}
          </Callout>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-6 min-w-0">
              <Card>
                <CardHeader title={t('الوجهة', 'Destination')} subtitle={t('يوتيوب هو منصة العرض العامة؛ موهبينو يحتفظ بالملف والصلاحيات.', 'YouTube is the public showcase; MOHIBINO keeps the profile and permissions.')} icon={MonitorPlay} />
                <div className="grid gap-4 px-5 pb-5">
                  <Field label={t('القناة', 'Channel')} htmlFor="ch">
                    <Select id="ch" value={channel} onChange={(e) => setChannel(e.target.value)} options={channels} />
                  </Field>
                  <RadioGroup
                    name="vis"
                    legend={t('ظهور الفيديو على يوتيوب', 'YouTube visibility')}
                    value={visibility}
                    onChange={setVisibility}
                    options={[
                      { value: 'public', label: t('عام', 'Public'), description: t('يظهر في البحث وعلى قناة الأكاديمية', 'Appears in search and on the academy channel') },
                      { value: 'unlisted', label: t('غير مدرج', 'Unlisted'), description: t('يظهر فقط عبر موهبينو والرابط المباشر', 'Only visible through MOHIBINO and the direct link') },
                    ]}
                  />
                </div>
              </Card>

              <Card>
                <CardHeader title={t('الإرفاق بملفات اللاعبين', 'Attach to player profiles')} subtitle={t('فقط اللاعبون الذين لديهم موافقة نشر من ولي الأمر.', 'Only players with guardian publishing consent.')} icon={Users} />
                <ul className="space-y-2 px-5 pb-5">
                  {players.map((p) => {
                    const ok = p.consent.publishing
                    return (
                      <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
                        <Avatar name={p.name.en} hue={p.hue} size={36} />
                        <div className="min-w-0 flex-1">
                          <Checkbox
                            checked={attach.includes(p.id)}
                            disabled={!ok}
                            onChange={(v) => setAttach((xs) => (v ? [...xs, p.id] : xs.filter((x) => x !== p.id)))}
                            label={tl(p.name)}
                            description={ok ? t('موافقة النشر متوفرة', 'Publishing consent granted') : t('غير متاح: لا توجد موافقة نشر من ولي الأمر', 'Unavailable: no guardian publishing consent')}
                          />
                        </div>
                        {!ok && (
                          <Button size="sm" variant="ghost" icon={ShieldAlert} onClick={() => toast({ title: t('أُرسل طلب موافقة (محاكاة)', 'Consent request sent (simulated)'), body: t('يُرسل الطلب عبر الأكاديمية إلى ولي الأمر.', 'The request goes to the guardian via the academy.'), tone: 'info' })}>
                            {t('طلب موافقة', 'Request consent')}
                          </Button>
                        )}
                      </li>
                    )
                  })}
                  {players.length === 0 && <li className="text-[13px] text-ink-2">{t('لا يوجد لاعبون موسومون في هذا الملخص.', 'No players are tagged in this highlight.')}</li>}
                </ul>
              </Card>
            </div>

            <aside className="space-y-4">
              <Card className="p-4" as="div">
                <VideoThumb video={{ hue: video.hue, durationSec: duration, title: video.highlightTitle ?? video.title }} />
                <p className="mt-3 text-[14px] font-extrabold">{tl(video.highlightTitle ?? video.title)}</p>
                <p className="text-[12.5px] text-ink-2 num">{clips.length} {t('لقطات', 'clips')} · <span dir="ltr">{fmtTime(duration)}</span></p>
                <LinkButton to={`/media/editor/${video.id}`} variant="ghost" size="sm" className="mt-2">{t('تعديل الملخص', 'Edit highlight')}</LinkButton>
              </Card>
              <Callout tone="gold" title={t('نشر محاكى', 'Simulated publishing')}>{t('لا يتم الاتصال بيوتيوب. يُنشأ معرّف فيديو تجريبي فقط.', 'YouTube is not contacted. Only a demo video ID is created.')}</Callout>
              <Button block size="lg" icon={Send} onClick={() => setConfirm(true)}>{t('نشر الملخص', 'Publish highlight')}</Button>
            </aside>
          </div>
        )}
        <ConfirmDialog
          open={confirm}
          onClose={() => setConfirm(false)}
          onConfirm={() => {
            actions.publishVideo(video.id, { visibility, attachPlayerIds: attach, channel })
            setJustPublished(true)
            toast({ title: t('تم النشر (محاكاة)', 'Published (simulated)'), tone: 'ok' })
          }}
          title={t('تأكيد النشر', 'Confirm publishing')}
          body={t(
            `سيُنشر "${video.highlightTitle?.ar ?? video.title.ar}" كفيديو ${visibility === 'public' ? 'عام' : 'غير مدرج'} ويُرفق بـ ${attach.length} ملفات لاعبين.`,
            `"${video.highlightTitle?.en ?? video.title.en}" will be published as ${visibility} and attached to ${attach.length} player profiles.`,
          )}
          confirmLabel={t('نشر الآن', 'Publish now')}
        />
      </ScreenState>
    </>
  )
}
