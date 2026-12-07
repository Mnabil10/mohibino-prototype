import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowDown, ArrowUp, CheckCircle2, Clapperboard, Film, GripVertical, Music, Play, Save, Scissors, ShieldAlert, Wand2 } from 'lucide-react'
import { useSwitchRole } from '../../components/layout/prototype'
import { Button, Chip, Field, IconButton, Input, LinkButton, Toggle, cn } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'
import { VideoStatusBadge, VideoThumb, fmtTime } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useI18n } from '../../lib/i18n'
import { CLIP_KIND_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import type { Clip, Video } from '../../lib/types'

const ROLES = ['media_manager', 'academy_owner'] as const

function Picker() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const status = useSigStatus()
  const academyId = sel.currentAcademyId(state)
  const list = state.videos.filter((v) => v.academyId === academyId && ['editing', 'ready', 'review'].includes(v.status))
  return (
    <SigFrame
      status={list.length === 0 && status === 'ready' ? 'empty' : status}
      empty={{ icon: Clapperboard, title: t('لا توجد مباريات جاهزة للتحرير', 'No matches ready to edit'), body: t('تظهر المباريات هنا بعد أن يعتمد المدرب لحظاتها.', 'Matches appear here once the coach approves their moments.'), action: <LinkButton to="/media/upload">{t('أضف مباراة', 'Add a match')}</LinkButton> }}
    >
      <StageSection id="pick-h" kicker={t('المحرر', 'Editor')} title={t('اختر مباراة لصناعة ملخصها', 'Choose a match to craft its highlight')}>
        <ul className="space-y-2">
          {list.map((v) => (
            <li key={v.id}>
              <Link to={`/media/editor/${v.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 hover:border-line-strong">
                <VideoThumb video={v} className="w-28 shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-bold">{tl(v.title)}</span>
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

export default function MediaEditorPage() {
  const { videoId } = useParams()
  const { t } = useI18n()
  const status = useSigStatus()
  if (!videoId)
    return (
      <StageGate requiredRoles={[...ROLES]}>
        <div className="space-y-6">
          <SpotlightHero status={status} compact eyebrow={t('استوديو اللحظات · المحرر', 'Moments studio · Editor')} title={t('محرر الملخص', 'Highlight editor')} subtitle={t('رتّب اللحظات المعتمدة واصنع منها قصة أداء.', 'Order the approved moments into a performance story.')} />
          <Picker />
        </div>
      </StageGate>
    )
  return <Editor key={videoId} videoId={videoId} />
}

/** The preview stage, in the Highlight Reel visual language. */
function Stage({ video, current, included, total, onPick, titleShown }: { video: Video; current?: Clip; included: Clip[]; total: number; onPick: (id: string) => void; titleShown: string }) {
  const { t, tl, n } = useI18n()
  const toast = useToast()
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-night">
      <div className="relative aspect-video overflow-hidden" style={{ background: `radial-gradient(ellipse 70% 90% at 50% 0%, hsl(${video.hue} 60% 30%), #020a1a 75%)` }}>
        <svg viewBox="0 0 160 90" className="absolute inset-0 h-full w-full opacity-[0.18]" preserveAspectRatio="none" aria-hidden>
          <rect x="6" y="6" width="148" height="78" fill="none" stroke="white" strokeWidth="0.6" />
          <line x1="80" y1="6" x2="80" y2="84" stroke="white" strokeWidth="0.6" />
          <circle cx="80" cy="45" r="11" fill="none" stroke="white" strokeWidth="0.6" />
        </svg>
        <div key={current?.id ?? 'title'} className="absolute inset-0 grid place-items-center animate-[depth-in_0.45s_var(--ease-out)_both]">
          <div className="px-6 text-center text-white">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.2em] text-gold-ink">{current ? tl(CLIP_KIND_LABEL[current.kind]) : t('بطاقة العنوان', 'Title card')}</p>
            <p className="display mt-1 text-[20px] font-black sm:text-[26px]">{current ? tl(current.label) : titleShown}</p>
            {current && <p className="mt-1 text-[12px] text-white/60"><bdi dir="ltr" className="num">{fmtTime(current.start)} – {fmtTime(current.end)}</bdi></p>}
          </div>
        </div>
        <span className="absolute start-3 top-3 rounded-lg bg-night/80 px-2.5 py-1.5 text-[11.5px] font-bold text-white">{t('معاينة الملخص — محاكاة', 'Highlight preview — simulated')}</span>
        <button
          type="button"
          onClick={() => toast({ title: t('تشغيل المعاينة (محاكاة)', 'Preview playback (simulated)'), body: t('لا يوجد ملف فيديو حقيقي في النموذج.', 'There is no real video file in the prototype.'), tone: 'info' })}
          aria-label={t('تشغيل المعاينة', 'Play preview')}
          className="absolute bottom-3 start-3 grid size-12 place-items-center rounded-full bg-white text-navy shadow-[var(--shadow-pop)] transition-transform hover:scale-105"
        >
          <Play className="ms-0.5 size-5 fill-current" aria-hidden />
        </button>
        <span className="absolute bottom-4 end-3 rounded-md bg-night/80 px-2 py-1 text-[11px] font-bold text-white num"><bdi dir="ltr">{fmtTime(total)}</bdi></span>
      </div>
      <ol className="no-scrollbar flex snap-x gap-2 overflow-x-auto p-3" aria-label={t('ترتيب اللحظات في الملخص', 'Moment order in the highlight')}>
        {included.map((c, i) => (
          <li key={c.id} className="w-[150px] shrink-0 snap-start">
            <button type="button" onClick={() => onPick(c.id)} aria-current={current?.id === c.id ? 'true' : undefined} className={cn('flex w-full flex-col rounded-xl border p-2.5 text-start transition-colors', current?.id === c.id ? 'border-emerald/70 bg-emerald-soft' : 'border-white/10 bg-white/[0.03] hover:border-white/25')}>
              <span className="text-[11px] font-bold text-white/60 num">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-[11.5px] font-extrabold text-gold-ink">{tl(CLIP_KIND_LABEL[c.kind])}</span>
              <span className="text-[11px] text-white/60 num">{n(c.end - c.start)}s</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Editor({ videoId }: { videoId: string }) {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const toast = useToast()
  const navigate = useNavigate()
  const switchRole = useSwitchRole()
  const video = sel.video(state, videoId)
  const approved = useMemo(() => (video ? sel.clipsOf(state, video.id).filter((c) => c.status === 'approved') : []), [state, video])

  const blockedBy = (c: Clip) => c.playerIds.map((pid) => sel.player(state, pid)).filter((p) => p && !p.consent.publishing)
  const initialOrder = useMemo(() => {
    if (!video) return []
    const saved = video.highlightClipIds.filter((id) => approved.some((c) => c.id === id))
    return [...saved, ...approved.filter((c) => !saved.includes(c.id)).map((c) => c.id)]
  }, [video, approved])

  const [order, setOrder] = useState<string[]>(initialOrder)
  const [excluded, setExcluded] = useState<string[]>(() => (video && video.highlightClipIds.length ? approved.filter((c) => !video.highlightClipIds.includes(c.id)).map((c) => c.id) : []))
  const [selected, setSelected] = useState<string | undefined>(initialOrder[0])
  const [dragId, setDragId] = useState<string | null>(null)
  const [titleAr, setTitleAr] = useState(video?.highlightTitle?.ar ?? (video ? `ملخص — ${video.title.ar}` : ''))
  const [titleEn, setTitleEn] = useState(video?.highlightTitle?.en ?? (video ? `Highlights — ${video.title.en}` : ''))
  const [intro, setIntro] = useState<'brand' | 'minimal' | 'none'>('brand')
  const [music, setMusic] = useState(true)

  // Keep order in sync if clip approvals change after mount.
  const ordered = [...order.filter((id) => approved.some((c) => c.id === id)), ...approved.filter((c) => !order.includes(c.id)).map((c) => c.id)]
  const clipById = (id: string) => approved.find((c) => c.id === id)!
  const eyebrow = t('استوديو اللحظات · المحرر', 'Moments studio · Editor')

  if (!video)
    return (
      <StageGate requiredRoles={[...ROLES]}>
        <div className="space-y-6">
          <SpotlightHero status={status} compact eyebrow={eyebrow} title={t('محرر الملخص', 'Highlight editor')} />
          <SigFrame status="empty" empty={{ icon: Film, title: t('المباراة غير موجودة', 'Match not found'), action: <LinkButton to="/media/editor">{t('اختيار مباراة', 'Choose a match')}</LinkButton> }}><span /></SigFrame>
        </div>
      </StageGate>
    )

  const isIncluded = (c: Clip) => !excluded.includes(c.id) && blockedBy(c).length === 0
  const included = ordered.map(clipById).filter(isIncluded)
  const blockedClips = ordered.map(clipById).filter((c) => blockedBy(c).length > 0)
  const blockedNames = [...new Set(blockedClips.flatMap((c) => blockedBy(c).map((p) => tl(p!.name))))]
  const total = included.reduce((s, c) => s + (c.end - c.start), 0) + (intro === 'none' ? 0 : 4) + (intro === 'brand' ? 4 : 0)
  const current = selected ? approved.find((c) => c.id === selected) : undefined
  const canSave = video.status !== 'review' && approved.length > 0

  const move = (id: string, dir: -1 | 1) => {
    const arr = [...ordered]
    const i = arr.indexOf(id)
    const j = i + dir
    if (j < 0 || j >= arr.length) return
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
    setOrder(arr)
  }
  const dropOn = (targetId: string) => {
    if (!dragId || dragId === targetId) return
    const arr = ordered.filter((x) => x !== dragId)
    arr.splice(arr.indexOf(targetId), 0, dragId)
    setOrder(arr)
    setDragId(null)
  }

  const save = () => {
    if (!included.length) {
      toast({ title: t('اختر لقطة واحدة على الأقل', 'Include at least one clip'), tone: 'warn' })
      return
    }
    if (!titleAr.trim()) {
      toast({ title: t('أدخل عنوان الملخص', 'Enter a highlight title'), tone: 'warn' })
      return
    }
    actions.setHighlight(video.id, included.map((c) => c.id), { ar: titleAr, en: titleEn || titleAr })
    toast({ title: t('تم حفظ الملخص', 'Highlight saved'), body: t(`${included.length} لقطات · ${fmtTime(total)}`, `${included.length} clips · ${fmtTime(total)}`), tone: 'ok' })
    navigate(`/media/publish/${video.id}`)
  }

  return (
    <StageGate requiredRoles={[...ROLES]}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={eyebrow}
          title={t('اصنع قصة المباراة', 'Craft the match story')}
          subtitle={tl(video.title)}
          stats={
            canSave
              ? [
                  { label: t('لحظات في الملخص', 'Moments in the highlight'), value: `${n(included.length)} / ${n(ordered.length)}`, hint: t('من المعتمدة من المدرب', 'of coach-approved') },
                  { label: t('المدة', 'Duration'), value: <bdi dir="ltr">{fmtTime(total)}</bdi>, hint: t('مع بطاقة البداية', 'with the intro card') },
                  { label: t('مستبعدة للموافقة', 'Held back for consent'), value: n(blockedClips.length), hint: t('تلقائيًا — بلا موافقة نشر', 'automatically — no publishing consent') },
                ]
              : undefined
          }
          actions={canSave ? <Button icon={Save} onClick={save}>{t('حفظ والمتابعة للنشر', 'Save & continue to publish')}</Button> : undefined}
        />

        {video.status === 'review' ? (
          <Callout tone="warn" title={t('بانتظار مراجعة المدرب', 'Waiting for coach review')} action={<Button size="sm" onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('فتح المراجعة', 'Open review')}</Button>}>
            {t('يجب أن يعتمد المدرب اللقطات المقترحة من الذكاء الاصطناعي قبل بناء الملخص.', 'The coach must approve AI-suggested clips before the highlight can be built.')}
          </Callout>
        ) : approved.length === 0 ? (
          <SigFrame
            status="empty"
            empty={{ icon: Scissors, title: t('لا توجد لحظات معتمدة بعد', 'No approved moments yet'), body: t('يبدأ الملخص بعد أن يعتمد المدرب لحظة واحدة على الأقل من هذه المباراة.', 'The highlight starts once the coach approves at least one moment from this match.'), action: <Button onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('فتح مراجعة المدرب', 'Open coach review')}</Button> }}
          >
            <span />
          </SigFrame>
        ) : (
          <SigFrame status={status}>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
              <div className="min-w-0 space-y-6">
                <Stage video={video} current={current} included={included} total={total} onPick={setSelected} titleShown={tl({ ar: titleAr, en: titleEn || titleAr })} />

                {blockedClips.length > 0 && (
                  <Callout tone="warn" icon={ShieldAlert} title={t(`${n(blockedClips.length)} لقطة مستبعدة لحماية القاصرين`, `${blockedClips.length} clips held back to protect minors`)}>
                    {t(`لا تُنشر لقطات ${blockedNames.join('، ')} لأن ولي الأمر لم يمنح موافقة النشر بعد. تعود تلقائيًا عند منحها.`, `Clips with ${blockedNames.join(', ')} are not published because the guardian hasn’t granted publishing consent yet. They return automatically once granted.`)}
                  </Callout>
                )}

                <StageSection
                  id="track-h"
                  kicker={t('مسار الملخص', 'Highlight track')}
                  title={t('رتّب اللحظات', 'Order the moments')}
                  meaning={t('اسحب لإعادة الترتيب أو استخدم الأسهم. أطفئ ما لا يخدم القصة.', 'Drag to reorder or use the arrows. Switch off what doesn’t serve the story.')}
                >
                  <ol className="space-y-2">
                    {ordered.map((id, i) => {
                      const c = clipById(id)
                      const blocked = blockedBy(c)
                      const inc = isIncluded(c)
                      return (
                        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- drag-and-drop is a pointer enhancement; arrow buttons provide the keyboard path
                        <li
                          key={id}
                          draggable
                          onDragStart={() => setDragId(id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => dropOn(id)}
                          onDragEnd={() => setDragId(null)}
                          className={cn('rounded-2xl border p-3 transition-colors', selected === id ? 'border-[var(--role-a)]/60 bg-surface-2' : 'border-line bg-surface', !inc && 'opacity-70', dragId === id && 'ring-2 ring-cyan')}
                        >
                          <div className="flex items-center gap-2 sm:gap-3">
                            <GripVertical className="hidden size-5 shrink-0 cursor-grab text-ink-2 sm:block" aria-hidden />
                            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-[12px] font-bold num">{n(i + 1)}</span>
                            <button type="button" onClick={() => setSelected(id)} className="min-w-0 flex-1 text-start">
                              <span className="block truncate text-[14px] font-bold">{tl(c.label)} — {c.playerIds.map((pid) => tl(sel.player(state, pid)?.name)).join('، ')}</span>
                              <span className="block text-[12px] text-ink-2 num"><bdi dir="ltr">{fmtTime(c.start)}–{fmtTime(c.end)} · {c.end - c.start}s</bdi></span>
                            </button>
                            <IconButton size="sm" icon={ArrowUp} label={t('تحريك لأعلى', 'Move up')} onClick={() => move(id, -1)} disabled={i === 0} />
                            <IconButton size="sm" icon={ArrowDown} label={t('تحريك لأسفل', 'Move down')} onClick={() => move(id, 1)} disabled={i === ordered.length - 1} />
                            <button
                              type="button"
                              role="switch"
                              aria-checked={inc}
                              aria-label={t('تضمين في الملخص', 'Include in highlight')}
                              disabled={blocked.length > 0}
                              onClick={() => setExcluded((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]))}
                              className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50', inc ? 'bg-emerald' : 'bg-line-strong')}
                            >
                              <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', inc ? 'start-6' : 'start-1')} />
                            </button>
                          </div>
                          {c.note && <p className="mt-2 rounded-lg bg-inset px-3 py-1.5 text-[12.5px] text-ink-2">{t('ملاحظة المدرب:', 'Coach note:')} {c.note}</p>}
                          {blocked.length > 0 && (
                            <p className="mt-2 flex items-start gap-1.5 text-[12.5px] font-semibold text-warning-ink">
                              <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                              {t(`مستبعد تلقائيًا: ${blocked.map((p) => p!.name.ar).join('، ')} بدون موافقة نشر من ولي الأمر`, `Excluded automatically: ${blocked.map((p) => p!.name.en).join(', ')} has no guardian publishing consent`)}
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ol>
                </StageSection>

                <StageSection id="details-h" kicker={t('هوية الملخص', 'Highlight identity')} title={t('العنوان والقالب', 'Title & template')} meaning={t('يظهر العنوان على يوتيوب وعلى شريط كل لاعب مرفق.', 'The title appears on YouTube and on each attached player’s reel.')}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label={t('العنوان بالعربية', 'Title (Arabic)')} htmlFor="har" required>
                      <Input id="har" dir="rtl" value={titleAr} onChange={(e) => setTitleAr(e.target.value)} />
                    </Field>
                    <Field label={t('العنوان بالإنجليزية', 'Title (English)')} htmlFor="hen">
                      <Input id="hen" dir="ltr" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
                    </Field>
                    <div className="sm:col-span-2">
                      <p className="mb-2 text-[13px] font-bold">{t('قالب البداية والنهاية (هوية الأكاديمية — محاكاة)', 'Intro / outro template (academy branding — simulated)')}</p>
                      <div className="flex flex-wrap gap-2">
                        <Chip selected={intro === 'brand'} onClick={() => setIntro('brand')}>{t('هوية كاملة', 'Full branding')}</Chip>
                        <Chip selected={intro === 'minimal'} onClick={() => setIntro('minimal')}>{t('شعار فقط', 'Logo only')}</Chip>
                        <Chip selected={intro === 'none'} onClick={() => setIntro('none')}>{t('بدون', 'None')}</Chip>
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <Toggle checked={music} onChange={setMusic} label={<span className="inline-flex items-center gap-1.5"><Music className="size-4" aria-hidden /> {t('موسيقى خلفية مرخّصة', 'Licensed background music')}</span>} description={t('مكتبة موسيقى محاكاة — لا يتم تشغيل صوت.', 'Simulated music library — no audio plays.')} />
                    </div>
                  </div>
                </StageSection>
              </div>

              <aside className="space-y-4">
                <section className="panel p-4" aria-labelledby="sum-h">
                  <h2 id="sum-h" className="flex items-center gap-2 text-[14px] font-extrabold"><Wand2 className="size-4 text-[var(--role-ink)]" aria-hidden />{t('ملخص التحرير', 'Edit summary')}</h2>
                  <dl className="mt-3 space-y-2 text-[13.5px]">
                    <div className="flex justify-between"><dt className="text-ink-2">{t('لقطات مضمنة', 'Clips included')}</dt><dd className="font-bold num">{n(included.length)} / {n(ordered.length)}</dd></div>
                    <div className="flex justify-between"><dt className="text-ink-2">{t('المدة الإجمالية', 'Total duration')}</dt><dd className="font-bold num"><bdi dir="ltr">{fmtTime(total)}</bdi></dd></div>
                    <div className="flex justify-between"><dt className="text-ink-2">{t('القالب', 'Template')}</dt><dd className="font-bold">{intro === 'brand' ? t('هوية كاملة', 'Full branding') : intro === 'minimal' ? t('شعار فقط', 'Logo only') : t('بدون', 'None')}</dd></div>
                  </dl>
                  <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-[12.5px] text-ink-2">
                    <li className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-ink" aria-hidden />{t('كل اللقطات اعتمدها المدرب', 'Every clip was approved by the coach')}</li>
                    <li className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-ink" aria-hidden />{t('من بلا موافقة نشر مستبعد تلقائيًا', 'Anyone without publishing consent is excluded')}</li>
                  </ul>
                  <Button className="mt-4" block size="lg" icon={Save} onClick={save}>{t('حفظ والمتابعة للنشر', 'Save & continue to publish')}</Button>
                </section>
              </aside>
            </div>
          </SigFrame>
        )}
      </div>
    </StageGate>
  )
}
