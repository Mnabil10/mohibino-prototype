import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowDown, ArrowUp, Clapperboard, Film, GripVertical, Music, Play, Save, Scissors, ShieldAlert, Wand2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { Badge, Button, Card, CardHeader, Chip, Field, IconButton, Input, LinkButton, Toggle, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { VideoStatusBadge, VideoThumb, fmtTime } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Clip } from '../../lib/types'

function Picker() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const academyId = sel.currentAcademyId(state)
  const list = state.videos.filter((v) => v.academyId === academyId && ['editing', 'ready', 'review'].includes(v.status))
  if (!list.length)
    return (
      <Card>
        <EmptyState icon={Clapperboard} title={t('لا توجد فيديوهات جاهزة للتحرير', 'No videos ready to edit')} body={t('تظهر الفيديوهات هنا بعد أن يعتمد المدرب اللقطات.', 'Videos appear here once the coach approves clips.')} action={<LinkButton to="/media/upload">{t('رفع فيديو', 'Upload video')}</LinkButton>} />
      </Card>
    )
  return (
    <Card>
      <CardHeader title={t('اختر فيديو لبناء الملخص', 'Choose a video to build a highlight')} icon={Film} />
      <ul className="divide-y divide-line">
        {list.map((v) => (
          <li key={v.id}>
            <Link to={`/media/editor/${v.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-2">
              <VideoThumb video={v} className="w-28 shrink-0" />
              <span className="min-w-0">
                <span className="block truncate text-[14px] font-bold">{tl(v.title)}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2"><VideoStatusBadge status={v.status} /> {d(v.date)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default function MediaEditorPage() {
  const { videoId } = useParams()
  const { t } = useI18n()
  const crumbs = [{ label: t('المحتوى', 'Media'), to: '/media' }, { label: t('محرر الملخص', 'Highlight editor') }]
  if (!videoId)
    return (
      <>
        <PageHeader title={t('محرر الملخص', 'Highlight editor')} subtitle={t('رتّب اللقطات المعتمدة وابنِ الملخص النهائي.', 'Order approved clips and build the final highlight.')} crumbs={crumbs} />
        <ScreenState requiredRoles={['media_manager', 'academy_owner']}><Picker /></ScreenState>
      </>
    )
  return <Editor key={videoId} videoId={videoId} crumbs={crumbs} />
}

function Editor({ videoId, crumbs }: { videoId: string; crumbs: { label: string; to?: string }[] }) {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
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

  if (!video)
    return (
      <>
        <PageHeader title={t('محرر الملخص', 'Highlight editor')} crumbs={crumbs} />
        <Card><EmptyState icon={Film} title={t('الفيديو غير موجود', 'Video not found')} action={<LinkButton to="/media/editor">{t('اختيار فيديو', 'Choose a video')}</LinkButton>} /></Card>
      </>
    )

  const isIncluded = (c: Clip) => !excluded.includes(c.id) && blockedBy(c).length === 0
  const included = ordered.map(clipById).filter(isIncluded)
  const total = included.reduce((s, c) => s + (c.end - c.start), 0) + (intro === 'none' ? 0 : 4) + (intro === 'brand' ? 4 : 0)
  const current = selected ? approved.find((c) => c.id === selected) : undefined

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
    <>
      <PageHeader
        title={t('محرر الملخص', 'Highlight editor')}
        subtitle={tl(video.title)}
        crumbs={crumbs}
        badge={<VideoStatusBadge status={video.status} />}
        actions={video.status !== 'review' && approved.length > 0 ? <Button icon={Save} onClick={save}>{t('حفظ والمتابعة للنشر', 'Save & continue to publish')}</Button> : undefined}
      />
      <ScreenState requiredRoles={['media_manager', 'academy_owner']}>
        {video.status === 'review' ? (
          <Callout tone="warn" title={t('بانتظار مراجعة المدرب', 'Waiting for coach review')} action={<Button size="sm" onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('فتح المراجعة', 'Open review')}</Button>}>
            {t('يجب أن يعتمد المدرب اللقطات المقترحة من الذكاء الاصطناعي قبل بناء الملخص.', 'The coach must approve AI-suggested clips before the highlight can be built.')}
          </Callout>
        ) : approved.length === 0 ? (
          <Card>
            <EmptyState icon={Scissors} title={t('لا توجد لقطات معتمدة', 'No approved clips')} body={t('اطلب من المدرب اعتماد لقطات من هذا الفيديو.', 'Ask the coach to approve clips from this video.')} action={<Button onClick={() => switchRole('coach', `/coach/clips/${video.id}`)}>{t('فتح مراجعة المدرب', 'Open coach review')}</Button>} />
          </Card>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-6 min-w-0">
              <Card>
                <CardHeader
                  title={t('مسار الملخص', 'Highlight track')}
                  subtitle={t('اسحب لإعادة الترتيب أو استخدم الأسهم. اللقطات التي تضم لاعبين بدون موافقة نشر تُستبعد تلقائيًا.', 'Drag to reorder or use the arrows. Clips with players lacking publishing consent are excluded automatically.')}
                  icon={Film}
                  action={<Badge tone="navy"><span className="num" dir="ltr">{fmtTime(total)}</span></Badge>}
                />
                <ol className="space-y-2 px-5 pb-5">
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
                        className={cn('rounded-2xl border p-3 transition-colors', selected === id ? 'border-cyan bg-cyan-soft/40' : 'border-line bg-surface', !inc && 'opacity-70', dragId === id && 'ring-2 ring-cyan')}
                      >
                        <div className="flex items-center gap-2 sm:gap-3">
                          <GripVertical className="hidden sm:block size-5 shrink-0 cursor-grab text-ink-2" aria-hidden />
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-[12px] font-bold text-white num">{i + 1}</span>
                          <button type="button" onClick={() => setSelected(id)} className="min-w-0 flex-1 text-start">
                            <span className="block truncate text-[14px] font-bold">{tl(c.label)} — {c.playerIds.map((pid) => tl(sel.player(state, pid)?.name)).join('، ')}</span>
                            <span className="block text-[12px] text-ink-2 num" dir="ltr">{fmtTime(c.start)}–{fmtTime(c.end)} · {c.end - c.start}s</span>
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
                        {c.note && <p className="mt-2 rounded-lg bg-canvas px-3 py-1.5 text-[12.5px] text-ink-2">{t('ملاحظة المدرب:', 'Coach note:')} {c.note}</p>}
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
              </Card>

              <Card>
                <CardHeader title={t('تفاصيل الملخص', 'Highlight details')} icon={Wand2} />
                <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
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
              </Card>
            </div>

            <aside className="space-y-4">
              <Card className="p-4" as="div">
                <h2 className="mb-3 text-[14px] font-extrabold">{t('معاينة', 'Preview')}</h2>
                <VideoThumb video={{ hue: video.hue, durationSec: current ? current.end - current.start : total, title: current ? current.label : { ar: titleAr, en: titleEn } }} />
                <p className="mt-3 text-[14px] font-bold">{current ? tl(current.label) : titleAr}</p>
                {current && <p className="text-[12.5px] text-ink-2">{t('ثقة الذكاء الاصطناعي', 'AI confidence')} <span className="num">{Math.round(current.confidence * 100)}%</span></p>}
                <Button className="mt-3" variant="secondary" block icon={Play} onClick={() => toast({ title: t('تشغيل المعاينة (محاكاة)', 'Preview playback (simulated)'), body: t('لا يوجد ملف فيديو حقيقي في النموذج.', 'There is no real video file in the prototype.'), tone: 'info' })}>
                  {t('تشغيل المعاينة', 'Play preview')}
                </Button>
              </Card>
              <Card className="p-4" as="div">
                <dl className="space-y-2 text-[13.5px]">
                  <div className="flex justify-between"><dt className="text-ink-2">{t('لقطات مضمنة', 'Clips included')}</dt><dd className="font-bold num">{n(included.length)} / {n(ordered.length)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-2">{t('المدة الإجمالية', 'Total duration')}</dt><dd className="font-bold num" dir="ltr">{fmtTime(total)}</dd></div>
                  <div className="flex justify-between"><dt className="text-ink-2">{t('القالب', 'Template')}</dt><dd className="font-bold">{intro === 'brand' ? t('هوية كاملة', 'Full branding') : intro === 'minimal' ? t('شعار فقط', 'Logo only') : t('بدون', 'None')}</dd></div>
                </dl>
                <Button className="mt-4" block size="lg" icon={Save} onClick={save}>{t('حفظ والمتابعة للنشر', 'Save & continue to publish')}</Button>
              </Card>
            </aside>
          </div>
        )}
      </ScreenState>
    </>
  )
}
