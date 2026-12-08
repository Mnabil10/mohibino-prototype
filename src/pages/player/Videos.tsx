import { useMemo, useState, type CSSProperties } from 'react'
import { CheckCircle2, Clapperboard, Eye, Film, Flag, Lock, Plus, Send, ShieldCheck, Sparkles, XCircle } from 'lucide-react'
import { Badge, Button, Field, Input, LinkButton, Select, Textarea, cn, type Tone } from '../../components/ui/primitives'
import { Callout, Modal, useToast } from '../../components/ui/feedback'
import { SimulatedYouTube, VideoThumb, fmtTime } from '../../components/ui/domain'
import { JourneyRail, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { HighlightReel } from '../../components/signature/talent'
import { FamilyReel } from '../../components/signature/drills'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { matchdayFor } from '../../lib/experience'
import type { Clip, ClipKind } from '../../lib/types'

type Flagged = { id: string; match: string; minute: number; kind: ClipKind; note: string }

/** Highlight Reel — North Star #5. The player's football story told in verified moments. */
export default function PlayerVideosPage() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const player = sel.player(state, JOURNEY_PLAYER_ID)!
  const team = sel.team(state, player.teamId)
  const [open, setOpen] = useState(false)
  const [flagged, setFlagged] = useState<Flagged[]>([])
  const [selectedVideo, setSelectedVideo] = useState<string | undefined>(undefined)

  const myVideos = player.videoIds.map((id) => sel.video(state, id)).filter((v): v is NonNullable<typeof v> => !!v)
  const published = myVideos.filter((v) => v.status === 'published')
  const reelVideo = published.find((v) => v.id === selectedVideo) ?? published[0]
  const reelClips = reelVideo ? state.clips.filter((c) => reelVideo.highlightClipIds.includes(c.id)) : []
  const playersById = useMemo(() => Object.fromEntries(state.players.map((p) => [p.id, p])), [state.players])
  const publishedClipIds = new Set(state.videos.filter((v) => v.status === 'published').flatMap((v) => v.highlightClipIds))

  const myClips = state.clips.filter((c) => c.playerIds.includes(player.id))
  const suggested = myClips.filter((c) => c.status === 'suggested')
  const approved = myClips.filter((c) => c.status === 'approved')
  const onReel = approved.filter((c) => publishedClipIds.has(c.id))
  const consentPublishing = player.consent.profile && player.consent.publishing
  const views = published.reduce((s, v) => s + (v.views ?? 0), 0)
  const familyClips = sel.familyReel(state, player.id)

  const byVideo = myClips.reduce<Record<string, Clip[]>>((acc, c) => ((acc[c.videoId] ??= []).push(c), acc), {})

  const clipStatus = (c: Clip): [Tone, string, typeof CheckCircle2] =>
    c.status === 'rejected'
      ? ['neutral', t('لم يُستخدم في الملخص', 'Not used in the highlight'), XCircle]
      : c.status === 'suggested'
        ? ['gold', t('اقترحه الذكاء الاصطناعي — بانتظار المدرب', 'AI suggestion — awaiting coach'), Sparkles]
        : publishedClipIds.has(c.id)
          ? ['emerald', t('في ريل العائلة · منشور للعامة', 'In the family reel · public'), Eye]
          : player.consent.profile
            ? ['ok', t('اعتمده المدرب — في ريل العائلة', 'Coach approved — in the family reel'), CheckCircle2]
            : ['warn', t('اعتمده المدرب — بانتظار موافقة ولي الأمر', 'Coach approved — awaiting guardian consent'), Lock]

  const stages: RailStage[] = [
    { id: 'ai', label: t('الذكاء الاصطناعي يقترح', 'AI suggests'), caption: t(`${n(myClips.length)} لقطة فيها أنت`, `${myClips.length} clips with you`), state: myClips.length ? 'done' : 'current' },
    { id: 'coach', label: t('المدرب يعتمد', 'Coach approves'), caption: t(`${n(approved.length)} معتمدة · ${n(suggested.length)} بانتظاره`, `${approved.length} approved · ${suggested.length} waiting`), state: approved.length ? 'done' : myClips.length ? 'current' : 'upcoming' },
    { id: 'family', label: t('ريل العائلة', 'Family reel'), caption: t(`${n(familyClips.length)} لقطة خاصة`, `${familyClips.length} private clips`), state: familyClips.length ? 'done' : approved.length ? 'current' : 'upcoming', locked: !player.consent.profile },
    { id: 'published', label: t('نشر عام (اختياري)', 'Public (optional)'), caption: consentPublishing ? t(`${n(onReel.length)} لحظة منشورة`, `${onReel.length} published moments`) : t('بموافقة ولي الأمر فقط', 'Only with guardian consent'), state: onReel.length ? 'done' : 'upcoming', locked: !consentPublishing },
  ]

  // Matches the player can flag a moment from: recent team videos + the next fixture.
  const nextMatch = matchdayFor(state, player.teamId).find((m) => m.kind === 'match')
  const matchOptions = [
    ...state.videos.filter((v) => v.teamId === player.teamId && v.kind === 'match').map((v) => ({ value: v.id, label: `${tl(v.title)} · ${d(v.date)}` })),
    ...(nextMatch ? [{ value: 'next', label: `${tl(nextMatch.title)} · ${d(nextMatch.date)}` }] : []),
  ]
  const [form, setForm] = useState({ match: matchOptions[0]?.value ?? '', minute: '', kind: 'dribble' as ClipKind, note: '' })
  const minuteNum = Number(form.minute)
  const minuteError = form.minute !== '' && (!Number.isInteger(minuteNum) || minuteNum < 1 || minuteNum > 120)

  const submit = () => {
    if (!form.minute || minuteError) return
    setFlagged((f) => [{ id: `fl-${f.length + 1}`, match: form.match, minute: minuteNum, kind: form.kind, note: form.note }, ...f])
    setOpen(false)
    setForm((f) => ({ ...f, minute: '', note: '' }))
    toast({
      tone: 'ok',
      title: t('أُرسلت لحظتك لمراجعة المدرب', 'Your moment was sent for coach review'),
      body: consentPublishing ? t('بعد اعتماد المدرب تنضم إلى شريطك.', 'Once your coach approves it, it joins your reel.') : t('يراجعها المدرب الآن، ولا تُنشر قبل موافقة ولي أمرك.', 'Your coach reviews it now; it is not published before your guardian consents.'),
    })
  }
  const matchLabel = (id: string) => matchOptions.find((m) => m.value === id)?.label ?? ''

  const addButton = <Button icon={Plus} onClick={() => setOpen(true)}>{t('أضف لحظة تُظهر موهبتك', 'Add a moment that shows your talent')}</Button>

  return (
    <StageGate requiredRoles={['player']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t(`ريل العائلة · ${team?.ageGroup ?? ''}`, `Family reel · ${team?.ageGroup ?? ''}`)}
          title={t('قصتك الكروية في لحظات', 'Your football story in moments')}
          subtitle={t('كل لقطة هنا من مباراة حقيقية: يقترحها الذكاء الاصطناعي ويعتمدها مدربك، فتدخل ريل عائلتك الخاص. النشر العام اختياري وبموافقة ولي أمرك فقط.', 'Every clip here comes from a real match: AI suggests it and your coach approves it, so it joins your private family reel. Public publishing is optional and only with your guardian’s consent.')}
          stats={[
            { label: t('في ريل العائلة', 'In the family reel'), value: n(familyClips.length), hint: t('خاص بك وبأسرتك وأكاديميتك', 'private to you, your family and academy') },
            { label: t('اعتمدها المدرب', 'Coach approved'), value: n(approved.length), hint: t('أدلة موثّقة على مهاراتك', 'verified proof of your skills') },
            { label: t('بانتظار المدرب', 'Awaiting coach'), value: n(suggested.length), hint: t('اقتراحات الذكاء الاصطناعي', 'AI suggestions') },
            { label: t('منشورة للعامة', 'Public'), value: n(onReel.length), hint: views ? t(`${n(views)} مشاهدة (محاكاة)`, `${views} views (simulated)`) : t('اختياري', 'optional') },
          ]}
          actions={addButton}
        />

        {!consentPublishing && (
          <Callout tone="info" icon={Lock} title={t('لقطاتك خاصة بعائلتك', 'Your clips stay with your family')}>
            {t('اللقطات التي يعتمدها مدربك تدخل ريل العائلة الخاص. لا شيء يُنشر للعامة أو يظهر للكشّافين إلا إذا وافق ولي أمرك على النشر.', 'Clips your coach approves go into your private family reel. Nothing is made public or shown to scouts unless your guardian consents to publishing.')}
          </Callout>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="family-h" kicker={t('خاص', 'Private')} title={t('ريل العائلة', 'Family reel')} meaning={t('لقطات اعتمدها مدربك من آخر مباراة — تراها أنت وأسرتك وأكاديميتك فقط.', 'Clips your coach approved from the latest match — only you, your family and your academy see them.')}>
              <FamilyReel playerId={player.id} emptyAction={addButton} />
            </StageSection>

            {published.length === 0 ? (
              <p className="flex items-start gap-2 rounded-2xl border border-dashed border-line-strong p-4 text-[13px] text-ink-2">
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('النشر العام ويوتيوب — لاحقًا. ريل العائلة يكفي الآن: خاص بك وبأسرتك وأكاديميتك.', 'Public publishing and YouTube — later. The family reel is enough for now: private to you, your family and your academy.')}
              </p>
            ) : (
            <StageSection id="reel-h" kicker={t('نشر عام — لاحقًا', 'Public — later')} title={reelVideo ? tl(reelVideo.highlightTitle ?? reelVideo.title) : t('ملخصك المنشور', 'Your published highlight')} meaning={t('اختر لحظة لتشاهدها مع سياقها: نوعها، توقيتها، وملاحظة المدرب.', 'Pick a moment to see it with its context: type, timing and the coach’s note.')}>
              <HighlightReel
                status={status}
                video={reelVideo}
                clips={reelClips}
                playersById={playersById}
                focusPlayerId={player.id}
              />
              {published.length > 1 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label={t('ملخصاتك المنشورة', 'Your published highlights')}>
                  {published.map((v) => (
                    <li key={v.id}>
                      <button type="button" onClick={() => setSelectedVideo(v.id)} aria-pressed={reelVideo?.id === v.id} className={cn('rounded-full border px-3 py-1.5 text-[12.5px] font-bold', reelVideo?.id === v.id ? 'border-emerald/60 bg-emerald-soft text-emerald-ink' : 'border-line bg-surface-2 text-ink-2 hover:border-line-strong')}>
                        {tl(v.highlightTitle ?? v.title)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </StageSection>
            )}

            <StageSection id="pipe-h" kicker={t('من الملعب إلى الشريط', 'From the pitch to your reel')} title={t('كيف تصل لحظتك إلى ريلك', 'How your moment reaches your reel')} meaning={t('أربع محطات، ولكل محطة صاحب قرار.', 'Four stations, each with its own decision-maker.')}>
              <JourneyRail status={status} stages={stages} label={t('مسار نشر اللحظات', 'Moment publishing path')} />
            </StageSection>

            <StageSection id="moments-h" kicker={t('لحظات تظهر فيها', 'Moments featuring you')} title={t('كل لقطة رصدناك فيها', 'Every clip we spotted you in')} meaning={t('مرتبة حسب المباراة، مع حالة كل لقطة.', 'Grouped by match, with the status of each clip.')}>
              <SigFrame
                status={status === 'ready' && myClips.length === 0 ? 'empty' : status}
                empty={{ icon: Clapperboard, title: t('لم نرصدك في لقطة بعد', 'We haven’t spotted you in a clip yet'), body: t('عندما يرفع فريق الإعلام مباراتك، يقترح الذكاء الاصطناعي اللقطات التي تظهر فيها ويراجعها مدربك. يمكنك أيضًا أن تقترح دقيقة بعينها.', 'When the media team uploads your match, AI suggests clips you appear in and your coach reviews them. You can also suggest a specific minute.'), action: addButton }}
              >
                <div className="space-y-5">
                  {Object.entries(byVideo).map(([vid, list]) => {
                    const v = sel.video(state, vid)
                    return (
                      <section key={vid} aria-label={tl(v?.title)}>
                        <div className="mb-2 flex items-center gap-3">
                          {v && <VideoThumb video={v} className="w-20 shrink-0" />}
                          <div className="min-w-0">
                            <h3 className="truncate text-[14px] font-extrabold">{tl(v?.title)}</h3>
                            <p className="text-[12px] text-ink-3">{v && d(v.date)} · {t(`${n(list.length)} لقطة`, `${list.length} clips`)}</p>
                          </div>
                        </div>
                        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface-2 stagger">
                          {[...list].sort((a, b) => a.start - b.start).map((c, i) => {
                            const [tone, label, Icon] = clipStatus(c)
                            return (
                              <li key={c.id} style={{ '--i': i } as CSSProperties} className="flex flex-wrap items-center gap-3 px-4 py-3">
                                <bdi dir="ltr" className="w-12 shrink-0 text-[12px] font-bold text-ink-3 num">{fmtTime(c.start)}</bdi>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[11.5px] font-extrabold text-gold-ink">{tl(CLIP_KIND_LABEL[c.kind])}</span>
                                  <span className="block text-[13.5px] font-bold">{tl(c.label)}</span>
                                </span>
                                <Badge tone={tone} icon={Icon}>{label}</Badge>
                              </li>
                            )
                          })}
                        </ul>
                      </section>
                    )
                  })}
                </div>
              </SigFrame>
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('لحظاتك المقترحة والمباريات', 'Your suggested moments and matches')}>
            <StageSection id="flag-h" kicker={t('أضف لحظة', 'Add a moment')} title={t('لحظة تُظهر موهبتك', 'A moment that shows your talent')} meaning={t('تذكر مراوغة أو تمريرة؟ أخبر مدربك بالدقيقة ليراجعها.', 'Remember a dribble or a pass? Tell your coach the minute so they can review it.')}>
              {flagged.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-strong p-4 text-center">
                  <Flag className="mx-auto size-6 text-[var(--role-ink)]" aria-hidden />
                  <p className="mt-2 text-[13px] text-ink-2">{t('لم تقترح لحظة بعد. اقتراح واحد دقيق أفضل من عشرة عشوائية.', 'You haven’t suggested a moment yet. One precise suggestion beats ten random ones.')}</p>
                  <Button className="mt-3" size="sm" icon={Plus} onClick={() => setOpen(true)}>{t('اقترح لحظة', 'Suggest a moment')}</Button>
                </div>
              ) : (
                <ul className="space-y-2">
                  {flagged.map((f) => (
                    <li key={f.id} className="rounded-xl border border-line bg-surface-2 p-3">
                      <p className="text-[12px] font-extrabold text-gold-ink">{tl(CLIP_KIND_LABEL[f.kind])} · {t(`الدقيقة ${n(f.minute)}`, `Minute ${f.minute}`)}</p>
                      <p className="truncate text-[12.5px] text-ink-2">{matchLabel(f.match)}</p>
                      {f.note && <p className="mt-1 text-[12.5px]">{f.note}</p>}
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-bold text-cyan-ink"><Send className="size-3" aria-hidden />{t('مُرسلة للمدرب', 'Sent to coach')}</p>
                    </li>
                  ))}
                </ul>
              )}
            </StageSection>

            <StageSection id="why-h" kicker={t('لماذا يهم', 'Why it matters')} title={t('ماذا تعني لحظاتك؟', 'What your moments mean')}>
              <div className="grid gap-2.5">
                <MeaningStat icon={CheckCircle2} tone="emerald" label={t('لقطات معتمدة', 'Approved clips')} value={n(approved.length)} meaning={approved.length >= 3 ? t('لديك أدلة كافية لتقييم الكشّافين', 'Enough evidence for scouts to evaluate you') : t(`${n(Math.max(0, 3 - approved.length))} لقطات أخرى للوصول إلى حد الأدلة`, `${Math.max(0, 3 - approved.length)} more to reach the evidence threshold`)} />
                <MeaningStat icon={ShieldCheck} tone={consentPublishing ? 'cyan' : 'warn'} label={t('موافقة النشر', 'Publishing consent')} value={consentPublishing ? t('ممنوحة', 'Granted') : t('بانتظار', 'Pending')} meaning={t('ولي أمرك وحده يقرّر النشر', 'Only your guardian decides on publishing')} />
              </div>
            </StageSection>

            <StageSection id="full-h" kicker={t('المباريات الكاملة', 'Full matches')} title={t('الفيديوهات المنشورة على ملفك', 'Videos published on your profile')}>
              {myVideos.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('لا توجد مباراة منشورة على ملفك بعد. بعد النشر تجدها هنا كاملة.', 'No match is published on your profile yet. Once published, the full video appears here.')}</p>
              ) : (
                <div className="space-y-3">
                  {(reelVideo ?? myVideos[0]) && <SimulatedYouTube video={reelVideo ?? myVideos[0]} />}
                  <ul className="space-y-2">
                    {myVideos.map((v) => (
                      <li key={v.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-2">
                        <Film className="size-4 shrink-0 text-ink-3" aria-hidden />
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold">{tl(v.title)}</span>
                        <span className="text-[11.5px] text-ink-3">{d(v.date)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <LinkButton className="mt-3" to={`/p/${player.id}`} size="sm" variant="secondary">{t('جواز موهبتي', 'My Talent Passport')}</LinkButton>
            </StageSection>
          </aside>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('أضف لحظة تُظهر موهبتك', 'Add a moment that shows your talent')}
        description={t('لا ترفع فيديو. أخبر مدربك بالمباراة والدقيقة، وفريق الإعلام يقتطع اللقطة.', 'No upload needed. Tell your coach the match and minute, and the media team cuts the clip.')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button icon={Send} onClick={submit} disabled={!form.minute || minuteError || !form.match}>{t('أرسل للمراجعة', 'Send for review')}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t('المباراة', 'Match')} htmlFor="fl-match" required>
            <Select id="fl-match" value={form.match} onChange={(e) => setForm({ ...form, match: e.target.value })} options={matchOptions} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('الدقيقة', 'Minute')} htmlFor="fl-min" required error={minuteError ? t('أدخل دقيقة بين ١ و١٢٠', 'Enter a minute between 1 and 120') : undefined} hint={t('تقريبية تكفي', 'An approximate minute is fine')}>
              <Input id="fl-min" inputMode="numeric" value={form.minute} aria-invalid={minuteError} onChange={(e) => setForm({ ...form, minute: e.target.value.replace(/[^\d]/g, '').slice(0, 3) })} placeholder="63" dir="ltr" />
            </Field>
            <Field label={t('نوع اللحظة', 'Moment type')} htmlFor="fl-kind">
              <Select id="fl-kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ClipKind })} options={(Object.keys(CLIP_KIND_LABEL) as ClipKind[]).map((k) => ({ value: k, label: tl(CLIP_KIND_LABEL[k]) }))} />
            </Field>
          </div>
          <Field label={t('ماذا حدث؟ (اختياري)', 'What happened? (optional)')} htmlFor="fl-note">
            <Textarea id="fl-note" rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value.slice(0, 200) })} placeholder={t('مثال: راوغت مدافعَين على الخط ومرّرت للمهاجم', 'e.g. beat two defenders on the line and squared it to the striker')} />
          </Field>
          <Callout tone={consentPublishing ? 'info' : 'warn'} icon={consentPublishing ? ShieldCheck : Lock}>
            {consentPublishing
              ? t('بعد أن يعتمدها المدرب تنضم اللقطة إلى شريطك ويراها الكشّافون المصرّح لهم.', 'After your coach approves it, the clip joins your reel and permitted scouts can see it.')
              : t('يراجعها المدرب الآن، لكنها لا تُنشر ولا تظهر لأحد قبل موافقة ولي أمرك على النشر.', 'Your coach reviews it now, but it is not published or shown to anyone until your guardian consents to publishing.')}
          </Callout>
        </div>
      </Modal>
    </StageGate>
  )
}
