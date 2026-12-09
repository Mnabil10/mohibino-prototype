import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CheckCircle2, ExternalLink, Eye, Film, Lock, MonitorPlay, Scissors, Send, Share2, ShieldAlert, ShieldCheck, Users, Wand2 } from 'lucide-react'
import { useSwitchRole } from '../../components/layout/prototype'
import { Avatar, Badge, Button, Checkbox, Field, LinkButton, RadioGroup, Select } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, useToast } from '../../components/ui/feedback'
import { SimulatedYouTube, VideoStatusBadge, VideoThumb, fmtTime } from '../../components/ui/domain'
import { JourneyRail, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'

const ROLES = ['media_manager', 'academy_owner'] as const

function Picker() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const status = useSigStatus()
  const academyId = sel.currentAcademyId(state)
  const list = state.videos.filter((v) => v.academyId === academyId && (v.status === 'ready' || v.status === 'published'))
  return (
    <SigFrame
      status={list.length === 0 && status === 'ready' ? 'empty' : status}
      empty={{ icon: Send, title: t('لا يوجد ملخص جاهز للنشر', 'No highlight ready to publish'), body: t('اصنع الملخص في المحرر أولًا — ثم يعود هنا ليصعد إلى المسرح.', 'Craft the highlight in the editor first — then it comes back here to go on stage.'), action: <LinkButton to="/media/editor">{t('فتح المحرر', 'Open editor')}</LinkButton> }}
    >
      <StageSection id="pick-h" kicker={t('النشر', 'Publishing')} title={t('اختر ملخصًا', 'Choose a highlight')}>
        <ul className="space-y-2">
          {list.map((v) => (
            <li key={v.id}>
              <Link to={`/media/publish/${v.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 hover:border-line-strong">
                <VideoThumb video={v} className="w-28 shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-bold">{tl(v.highlightTitle ?? v.title)}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2"><VideoStatusBadge status={v.status} /> {d(v.date)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </StageSection>
    </SigFrame>
  )
}

/** Publish & attach — the consent gate, then the stage. */
export default function MediaPublishPage() {
  const { videoId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const { celebrate } = useSpotlightMoment()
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
  const eyebrow = t('استوديو اللحظات · النشر', 'Moments studio · Publish')

  if (!videoId || !video)
    return (
      <StageGate requiredRoles={[...ROLES]}>
        <div className="space-y-6">
          <SpotlightHero status={status} compact eyebrow={eyebrow} title={t('النشر على يوتيوب', 'Publish to YouTube')} subtitle={t('يوتيوب هو منصة العرض؛ موهبينو يحتفظ بالملف والصلاحيات.', 'YouTube is the showcase; MOHIBINO keeps the profile and permissions.')} />
          {!videoId ? (
            <Picker />
          ) : (
            <SigFrame status="empty" empty={{ icon: Film, title: t('الملخص غير موجود', 'Highlight not found'), action: <LinkButton to="/media/publish">{t('اختيار ملخص', 'Choose a highlight')}</LinkButton> }}><span /></SigFrame>
          )}
        </div>
      </StageGate>
    )

  const duration = clips.reduce((s, c) => s + (c.end - c.start), 0)
  const channels = [
    { value: 'official', label: t(`قناة ${academy?.short.ar ?? ''} الرسمية (محاكاة)`, `${academy?.short.en ?? ''} official channel (simulated)`) },
    { value: 'youth', label: t(`قناة الفئات السنية — ${academy?.short.ar ?? ''} (محاكاة)`, `${academy?.short.en ?? ''} youth channel (simulated)`) },
  ]
  const attached = video.attachedPlayerIds.map((pid) => sel.player(state, pid)).filter((p): p is NonNullable<typeof p> => !!p)

  /* ---------------- Published view ---------------- */
  if (video.status === 'published')
    return (
      <StageGate requiredRoles={[...ROLES]}>
        <div className="space-y-6">
          <SpotlightHero
            status={status}
            compact
            eyebrow={eyebrow}
            title={tl(video.highlightTitle ?? video.title)}
            subtitle={t('على المسرح — منشور ومرفق بملفات اللاعبين بموافقة أسرهم.', 'On stage — published and attached to player profiles with family consent.')}
          />
          {justPublished && (
            <Callout tone="ok" icon={CheckCircle2} title={t('تم النشر بنجاح!', 'Published successfully!')}>
              {t(`نُشر الملخص على يوتيوب (محاكاة) وأُرفق بـ ${attached.length} ملفات لاعبين في موهبينو.`, `The highlight was published to YouTube (simulated) and attached to ${attached.length} MOHIBINO player profiles.`)}
            </Callout>
          )}
          {!sel.videoPublishable(state, video) && (
            <Callout tone="warn" icon={ShieldAlert} title={t('مخفي عن الصفحات العامة', 'Hidden from public pages')}>
              {t('سحبت أسرة لاعب يظهر في هذا الملخص موافقة النشر، فأُخفي عن ملفات اللاعبين وصفحات موهبينو العامة حتى تُمنح الموافقة مجددًا.', 'A family of a player featured in this highlight withdrew publishing consent, so it is hidden from player profiles and MOHIBINO’s public pages until consent is granted again.')}
            </Callout>
          )}
          <SigFrame status={status}>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="min-w-0 space-y-6">
                <SimulatedYouTube video={video} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <MeaningStat icon={Eye} tone="cyan" label={t('المشاهدات', 'Views')} value={n(video.views ?? 0)} meaning={t('كل مشاهدة نافذة على موهبة', 'every view is a window on talent')} />
                  <MeaningStat icon={Film} tone="gold" label={t('اللحظات', 'Moments')} value={n(video.highlightClipIds.length)} meaning={t('كلها اعتمدها المدرب', 'all approved by the coach')} />
                  <MeaningStat icon={Users} tone="emerald" label={t('الملفات المرتبطة', 'Profiles attached')} value={n(attached.length)} meaning={t('لاعبون بموافقة نشر فقط', 'players with publishing consent only')} />
                </div>
              </div>
              <aside className="space-y-4">
                <section className="panel p-5" aria-labelledby="yt-h">
                  <h2 id="yt-h" className="text-[14px] font-extrabold">{t('رابط يوتيوب (محاكاة)', 'YouTube link (simulated)')}</h2>
                  <p className="mt-2 break-all rounded-xl bg-inset px-3 py-2 text-[13px] font-semibold num" dir="ltr">https://youtube.com/watch?v={video.youtubeId}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[12.5px] text-ink-2">
                    <Badge tone={video.youtubeVisibility === 'public' ? 'emerald' : 'neutral'}>{video.youtubeVisibility === 'public' ? t('عام', 'Public') : t('غير مدرج', 'Unlisted')}</Badge>
                    {video.publishedAt && <span>{d(video.publishedAt)}</span>}
                  </div>
                  <Button className="mt-3" variant="secondary" block icon={ExternalLink} onClick={() => toast({ title: t('رابط محاكى', 'Simulated link'), body: t('لا يوجد فيديو حقيقي على يوتيوب في النموذج الأولي.', 'There is no real YouTube video in the prototype.'), tone: 'info' })}>
                    {t('فتح على يوتيوب', 'Open on YouTube')}
                  </Button>
                </section>
                <section className="panel p-5" aria-labelledby="att-h">
                  <h2 id="att-h" className="text-[14px] font-extrabold">{t('يظهر على ملفات اللاعبين', 'Shown on player profiles')}</h2>
                  <ul className="mt-3 space-y-2">
                    {attached.map((p) => (
                      <li key={p.id} className="flex items-center gap-2.5">
                        <Avatar name={p.name.en} hue={p.hue} size={34} />
                        <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{tl(p.name)}</span>
                        <LinkButton to={`/p/${p.id}`} size="sm" variant="secondary">{t('عرض الملف', 'View profile')}</LinkButton>
                      </li>
                    ))}
                    {attached.length === 0 && <li className="text-[13px] text-ink-2">{t('غير مرتبط بأي ملف بعد — يُرفق حين تمنح الأسر موافقة النشر.', 'Not attached to any profile yet — it attaches once families grant publishing consent.')}</li>}
                  </ul>
                  <Button className="mt-4" block variant="ghost" icon={Share2} onClick={() => toast({ title: t('أُرسل إشعار لأولياء الأمور (محاكاة)', 'Guardians notified (simulated)'), body: t('يتلقى أولياء الأمور إشعارًا داخل التطبيق فقط.', 'Guardians receive an in-app notification only.'), tone: 'ok' })}>
                    {t('مشاركة مع أولياء الأمور', 'Share with guardians')}
                  </Button>
                </section>
                <LinkButton to="/media" variant="secondary" block>{t('العودة للاستوديو', 'Back to studio')}</LinkButton>
              </aside>
            </div>
          </SigFrame>
        </div>
      </StageGate>
    )

  /* ---------------- Publish flow ---------------- */
  const notReady = video.status !== 'ready' || clipIds.length === 0
  const consented = players.filter((p) => p.consent.publishing)
  // Publishing is blocked while the highlight features any player without guardian publishing consent.
  const blocked = sel.publishBlockers(state, video.id)
  const stale = sel.staleHighlightClips(state, video.id)
  const cantPublish = blocked.length > 0 || stale.length > 0
  const attachIds = attach.filter((pid) => consented.some((p) => p.id === pid))
  const gates: RailStage[] = [
    { id: 'coach', label: t('اعتماد المدرب', 'Coach approval'), caption: t(`${n(clips.length)} لحظة معتمدة`, `${clips.length} approved moments`), state: clips.length ? 'done' : 'current' },
    { id: 'built', label: t('الملخص جاهز', 'Highlight built'), caption: <bdi dir="ltr">{fmtTime(duration)}</bdi>, state: video.status === 'ready' ? 'done' : 'current' },
    { id: 'consent', label: t('موافقة الأسر', 'Family consent'), caption: t(`${n(consented.length)} من ${n(players.length)} لاعبين`, `${consented.length} of ${players.length} players`), state: blocked.length === 0 ? 'done' : 'current' },
    { id: 'stage', label: t('على المسرح', 'On stage'), caption: visibility === 'public' ? t('عام', 'Public') : t('غير مدرج', 'Unlisted'), state: 'upcoming' },
  ]

  const doPublish = () => {
    if (cantPublish) return
    // Who gets their FIRST published highlight with this one?
    const firstTimers = attachIds.filter((pid) => !state.videos.some((v) => v.status === 'published' && v.id !== video.id && v.attachedPlayerIds.includes(pid)))
    actions.publishVideo(video.id, { visibility, attachPlayerIds: attachIds, channel })
    setJustPublished(true)
    toast({ title: t('تم النشر (محاكاة)', 'Published (simulated)'), tone: 'ok' })
    const momentId = `publish-${video.id}`
    const lead = firstTimers.map((pid) => sel.player(state, pid)).find((p): p is NonNullable<typeof p> => !!p)
    if (lead && !state.experience.seenMoments.includes(momentId)) {
      celebrate({
        id: momentId,
        kind: 'highlight',
        eyebrow: t('أول لحظة على المسرح', 'First moment on stage'),
        title: tl(lead.name),
        body: firstTimers.length > 1
          ? t(`أول ملخص منشور لـ ${n(firstTimers.length)} لاعبين — يظهر الآن على شريط كل منهم.`, `The first published highlight for ${firstTimers.length} players — now on each of their reels.`)
          : t('أول ملخص منشور له — يظهر الآن على شريط لقطاته وجواز موهبته.', 'His first published highlight — now on his reel and Talent Passport.'),
        stat: { value: clips.length, label: t('لحظات معتمدة', 'approved moments') },
        identity: { name: tl(lead.name), jersey: lead.jersey, hue: lead.hue, caption: tl(POSITION_LABEL[lead.position]) },
        next: { label: t('عرض الملف', 'View profile'), to: `/p/${lead.id}` },
        onClose: () => actions.markMomentSeen(momentId),
      })
    }
  }

  return (
    <StageGate requiredRoles={[...ROLES]}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={eyebrow}
          title={t('النشر وإرفاق الملفات', 'Publish & attach to profiles')}
          subtitle={tl(video.highlightTitle ?? video.title)}
        />

        {notReady ? (
          <Callout
            tone="warn"
            title={t('الملخص غير جاهز للنشر', 'Highlight not ready to publish')}
            action={video.status === 'review' ? <Button size="sm" icon={Scissors} onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('مراجعة المدرب', 'Coach review')}</Button> : <LinkButton size="sm" icon={Wand2} to={video.status === 'processing' ? `/media/processing/${video.id}` : `/media/editor/${video.id}`}>{t('متابعة', 'Continue')}</LinkButton>}
          >
            {t('أكمل المعالجة ومراجعة المدرب وبناء الملخص في المحرر أولًا.', 'Finish processing, coach review and building the highlight in the editor first.')}
          </Callout>
        ) : (
          <SigFrame status={status}>
            <div className="space-y-6">
              <StageSection id="gate-h" kicker={t('بوابة الموافقات', 'Consent gate')} title={t('قبل أن يصعد إلى المسرح', 'Before it goes on stage')} meaning={t('لا يُنشر لاعب قاصر دون موافقة نشر من ولي أمره — مطبّق تلقائيًا.', 'No minor is published without guardian publishing consent — enforced automatically.')}>
                <JourneyRail status={status} stages={gates} label={t('بوابة النشر', 'Publishing gate')} />
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <MeaningStat icon={ShieldCheck} tone="emerald" label={t('بموافقة نشر', 'With publishing consent')} value={n(consented.length)} meaning={t('يمكن إرفاق الملخص بملفاتهم', 'the highlight can attach to their profiles')} />
                  <MeaningStat icon={Lock} tone={blocked.length ? 'warn' : 'sky'} label={t('بلا موافقة', 'Without consent')} value={n(blocked.length)} meaning={blocked.length ? t('النشر متوقف — اطلب الموافقة عبر الأكاديمية أو أزل لقطاتهم', 'publishing is blocked — request consent via the academy or remove their clips') : t('لا أحد مستبعد', 'nobody is excluded')} />
                </div>
                {blocked.length > 0 && (
                  <div className="mt-4" id="publish-blocked">
                    <Callout
                      tone="warn"
                      icon={ShieldAlert}
                      title={t(`لا يمكن النشر: ${n(blocked.length)} لاعبين بلا موافقة نشر`, `Can’t publish: ${blocked.length} player(s) without publishing consent`)}
                      action={<Button size="sm" variant="secondary" icon={Scissors} onClick={() => { actions.removeHighlightPlayers(video.id, blocked.map((p) => p.id)); toast({ title: t('أُزيلت لقطاتهم من الملخص', 'Their clips were removed from the highlight'), tone: 'info' }) }}>{t('إزالة لقطاتهم من الملخص', 'Remove their clips from the highlight')}</Button>}
                    >
                      {t(`يظهر في الملخص ${blocked.map((p) => p.name.ar).join('، ')} دون موافقة نشر من ولي الأمر. اطلب الموافقة عبر الأكاديمية أو أزل لقطاتهم قبل النشر.`, `The highlight features ${blocked.map((p) => p.name.en).join(', ')} without guardian publishing consent. Request consent via the academy or remove their clips before publishing.`)}
                    </Callout>
                  </div>
                )}
                {stale.length > 0 && (
                  <div className="mt-4" id="publish-stale">
                    <Callout
                      tone="warn"
                      icon={ShieldAlert}
                      title={t(`لا يمكن النشر: ${n(stale.length)} لقطات لم تعد معتمدة`, `Can’t publish: ${stale.length} clip(s) no longer approved`)}
                      action={<Button size="sm" variant="secondary" icon={Scissors} onClick={() => { actions.removeStaleHighlightClips(video.id); toast({ title: t('أُزيلت اللقطات من الملخص', 'The clips were removed from the highlight'), tone: 'info' }) }}>{t('إزالتها من الملخص', 'Remove them from the highlight')}</Button>}
                    >
                      {t('رُفضت لقطة أو سُحبت بعد بناء الملخص. أزلها قبل النشر.', 'A clip was rejected or withdrawn after the highlight was built. Remove it before publishing.')}
                    </Callout>
                  </div>
                )}
              </StageSection>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                <div className="min-w-0 space-y-6">
                  <StageSection id="dest-h" kicker={t('الوجهة', 'Destination')} title={t('أين يُعرض؟', 'Where is it shown?')} meaning={t('يوتيوب هو منصة العرض العامة؛ موهبينو يحتفظ بالملف والصلاحيات.', 'YouTube is the public showcase; MOHIBINO keeps the profile and permissions.')}>
                    <div className="grid gap-4">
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
                  </StageSection>

                  <StageSection id="attach-h" kicker={t('الإرفاق', 'Attach')} title={t('ملفات اللاعبين', 'Player profiles')} meaning={t('فقط اللاعبون الذين لديهم موافقة نشر من ولي الأمر.', 'Only players with guardian publishing consent.')}>
                    <ul className="space-y-2">
                      {players.map((p) => {
                        const ok = p.consent.publishing
                        return (
                          <li key={p.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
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
                  </StageSection>
                </div>

                <aside className="space-y-4">
                  <section className="panel p-4" aria-labelledby="prev-h">
                    <h2 id="prev-h" className="sr-only">{t('معاينة الملخص', 'Highlight preview')}</h2>
                    <VideoThumb video={{ hue: video.hue, durationSec: duration, title: video.highlightTitle ?? video.title }} />
                    <p className="mt-3 text-[14px] font-extrabold">{tl(video.highlightTitle ?? video.title)}</p>
                    <p className="text-[12.5px] text-ink-2 num">{n(clips.length)} {t('لقطات', 'clips')} · <bdi dir="ltr">{fmtTime(duration)}</bdi></p>
                    <LinkButton to={`/media/editor/${video.id}`} variant="ghost" size="sm" icon={MonitorPlay} className="mt-2">{t('تعديل الملخص', 'Edit highlight')}</LinkButton>
                  </section>
                  <Callout tone="gold" title={t('نشر محاكى', 'Simulated publishing')}>{t('لا يتم الاتصال بيوتيوب. يُنشأ معرّف فيديو تجريبي فقط.', 'YouTube is not contacted. Only a demo video ID is created.')}</Callout>
                  <Button block size="lg" icon={Send} disabled={cantPublish} aria-describedby={blocked.length > 0 ? 'publish-blocked' : stale.length > 0 ? 'publish-stale' : undefined} onClick={() => setConfirm(true)}>{t('نشر الملخص', 'Publish highlight')}</Button>
                  {blocked.length > 0 && <p className="text-[12.5px] text-ink-2">{t('النشر متوقف حتى يحصل كل لاعب في الملخص على موافقة نشر أو تُزال لقطاته.', 'Publishing stays blocked until every player in the highlight has publishing consent or their clips are removed.')}</p>}
                </aside>
              </div>
            </div>
          </SigFrame>
        )}
        <ConfirmDialog
          open={confirm && !cantPublish}
          onClose={() => setConfirm(false)}
          onConfirm={doPublish}
          title={t('تأكيد النشر', 'Confirm publishing')}
          body={t(
            `سيُنشر "${video.highlightTitle?.ar ?? video.title.ar}" كفيديو ${visibility === 'public' ? 'عام' : 'غير مدرج'} ويُرفق بـ ${attachIds.length} ملفات لاعبين.`,
            `"${video.highlightTitle?.en ?? video.title.en}" will be published as ${visibility} and attached to ${attachIds.length} player profiles.`,
          )}
          confirmLabel={t('نشر الآن', 'Publish now')}
        />
      </div>
    </StageGate>
  )
}
