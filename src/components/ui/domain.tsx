import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { BadgeCheck, Bell, Check, CheckCircle2, Circle, FileVideo, Loader2, MapPin, Play, ShieldCheck, ShieldOff, Sparkles, UploadCloud, Users, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Academy, Clip, ContactRequest, Notification, Player, Video } from '../../lib/types'
import { Avatar, Badge, Card, ProgressBar, cn, type Tone } from './primitives'

export const fmtTime = (sec: number) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(s).padStart(2, '0')}`
}

/* ---------------- Status badges ---------------- */

export function PlayerStatusBadge({ status }: { status: Player['status'] }) {
  const { t } = useI18n()
  const map: Record<Player['status'], [Tone, string]> = {
    active: ['ok', t('نشط', 'Active')],
    invited: ['warn', t('بانتظار الموافقة', 'Awaiting consent')],
    draft: ['neutral', t('مسودة — لم يُدعَ', 'Draft — not invited')],
    paused: ['err', t('موقوف', 'Paused')],
  }
  const [tone, label] = map[status]
  return <Badge tone={tone} dot>{label}</Badge>
}

export function VisibilityBadge({ v }: { v: Player['visibility'] }) {
  const { t } = useI18n()
  const map: Record<Player['visibility'], [Tone, string]> = {
    public: ['emerald', t('عام', 'Public')],
    scouts: ['info', t('للكشافين الموثقين', 'Verified scouts')],
    private: ['neutral', t('خاص', 'Private')],
  }
  return <Badge tone={map[v][0]}>{map[v][1]}</Badge>
}

export function VideoStatusBadge({ status }: { status: Video['status'] }) {
  const { t } = useI18n()
  const map: Record<Video['status'], [Tone, string]> = {
    processing: ['info', t('قيد المعالجة', 'Processing')],
    review: ['warn', t('بانتظار مراجعة المدرب', 'Awaiting coach review')],
    editing: ['gold', t('جاهز للتحرير', 'Ready to edit')],
    ready: ['emerald', t('جاهز للنشر', 'Ready to publish')],
    published: ['ok', t('منشور', 'Published')],
  }
  return <Badge tone={map[status][0]} dot>{map[status][1]}</Badge>
}

export function ContactStatusBadge({ status }: { status: ContactRequest['status'] }) {
  const { t } = useI18n()
  const map: Record<ContactRequest['status'], [Tone, string]> = {
    pending_academy: ['warn', t('بانتظار الأكاديمية', 'Awaiting academy')],
    pending_guardian: ['info', t('بانتظار ولي الأمر', 'Awaiting guardian')],
    approved: ['ok', t('مقبول', 'Approved')],
    declined: ['err', t('مرفوض', 'Declined')],
  }
  return <Badge tone={map[status][0]} dot>{map[status][1]}</Badge>
}

export function ConsentBadges({ player }: { player: Player }) {
  const { t } = useI18n()
  const items: [boolean, string][] = [
    [player.consent.profile, t('الملف', 'Profile')],
    [player.consent.publishing, t('النشر', 'Publishing')],
    [player.consent.scoutVisibility, t('الكشافون', 'Scouts')],
  ]
  return (
    <span className="inline-flex flex-wrap gap-1">
      {items.map(([on, label]) => (
        <Badge key={label} tone={on ? 'ok' : 'neutral'} icon={on ? Check : Circle}>
          {label}
        </Badge>
      ))}
    </span>
  )
}

/* ---------------- Cards ---------------- */

export function PlayerCard({ player, academy, to, footer, compact }: { player: Player; academy?: Academy; to?: string; footer?: ReactNode; compact?: boolean }) {
  const { tl, t, n } = useI18n()
  const body = (
    <>
      <div className="relative h-20 pitch-bg rounded-t-[var(--radius-card)]">
        <span className="absolute top-3 end-3 rounded-lg bg-white/15 px-2 py-0.5 text-[12px] font-extrabold text-white num backdrop-blur">#{player.jersey}</span>
        {player.featured && <span className="absolute top-3 start-3"><Badge tone="gold" icon={Sparkles}>{t('مميز', 'Featured')}</Badge></span>}
      </div>
      <div className="relative px-4 pb-4 -mt-8">
        <Avatar name={player.name.en} hue={player.hue} size={56} ring />
        <h3 className="mt-2 text-[16px] font-extrabold leading-snug text-ink">{tl(player.name)}</h3>
        <p className="text-[13px] text-ink-2">
          {tl(POSITION_LABEL[player.position])} · <span className="num">{n(player.age)}</span> {t('سنة', 'yrs')}
        </p>
        {academy && (
          <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-2">
            <MapPin className="size-3.5" aria-hidden /> {tl(academy.short)} · {tl(player.city)}
          </p>
        )}
        {!compact && (
          <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-canvas p-2 text-center">
            <div>
              <dt className="text-[11px] text-ink-2">{t('مباريات', 'Apps')}</dt>
              <dd className="text-[15px] font-extrabold num">{player.stats.matches}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink-2">{player.position === 'GK' ? t('شباك نظيفة', 'Clean sh.') : t('أهداف', 'Goals')}</dt>
              <dd className="text-[15px] font-extrabold num">{player.position === 'GK' ? player.stats.cleanSheets : player.stats.goals}</dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink-2">{t('التقييم', 'Rating')}</dt>
              <dd className="text-[15px] font-extrabold num text-emerald-ink">{player.stats.rating.toFixed(1)}</dd>
            </div>
          </dl>
        )}
      </div>
    </>
  )
  return (
    <Card as="article" className="flex flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-pop)]">
      {to ? (
        <Link to={to} className="block rounded-t-[var(--radius-card)]" aria-label={tl(player.name)}>
          {body}
        </Link>
      ) : (
        body
      )}
      {footer && <div className="mt-auto border-t border-line px-4 py-3">{footer}</div>}
    </Card>
  )
}

export function AcademyCard({ academy, to }: { academy: Academy; to: string }) {
  const { tl, t, n } = useI18n()
  return (
    <Card as="article" className="overflow-hidden transition-shadow hover:shadow-[var(--shadow-pop)]">
      <Link to={to} className="block p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl text-white font-extrabold text-lg" style={{ background: `hsl(${academy.hue} 65% 32%)` }} aria-hidden>
            {academy.short.en.charAt(0)}
          </span>
          <div className="min-w-0">
            <h3 className="flex items-center gap-1 text-[15px] font-extrabold">
              <span className="truncate">{tl(academy.name)}</span>
              {academy.verified && <BadgeCheck className="size-4 shrink-0 text-cyan" aria-label={t('موثقة', 'Verified')} />}
            </h3>
            <p className="text-[13px] text-ink-2">{tl(academy.city)} · {t('تأسست', 'Est.')} <span className="num">{academy.founded}</span></p>
          </div>
        </div>
        <div className="mt-4 flex gap-4 text-[13px]">
          <span className="flex items-center gap-1 text-ink-2"><Users className="size-4" aria-hidden /> <b className="text-ink num">{n(academy.playersCount)}</b> {t('لاعب', 'players')}</span>
          <span className="text-ink-2"><b className="text-ink num">{academy.coachesCount}</b> {t('مدرب', 'coaches')}</span>
        </div>
      </Link>
    </Card>
  )
}

export function VideoThumb({ video, className, children }: { video: Pick<Video, 'hue' | 'durationSec' | 'title'> & Partial<Pick<Video, 'status' | 'highlightClipIds'>>; className?: string; children?: ReactNode }) {
  const { tl } = useI18n()
  const { state } = useStore()
  // A published video is shown by its highlight length, not the full match.
  const highlightSec = video.status === 'published' && video.highlightClipIds?.length ? state.clips.filter((c) => video.highlightClipIds!.includes(c.id)).reduce((sum, c) => sum + (c.end - c.start), 0) : 0
  const shownSec = highlightSec || video.durationSec
  return (
    <div className={cn('relative aspect-video overflow-hidden rounded-xl', className)} style={{ background: `linear-gradient(135deg, hsl(${video.hue} 60% 22%), #061A3A)` }} role="img" aria-label={tl(video.title)}>
      <svg viewBox="0 0 160 90" className="absolute inset-0 h-full w-full opacity-25" aria-hidden preserveAspectRatio="none">
        <rect x="8" y="8" width="144" height="74" fill="none" stroke="white" strokeWidth="1" />
        <line x1="80" y1="8" x2="80" y2="82" stroke="white" strokeWidth="1" />
        <circle cx="80" cy="45" r="12" fill="none" stroke="white" strokeWidth="1" />
        <rect x="8" y="27" width="18" height="36" fill="none" stroke="white" strokeWidth="1" />
        <rect x="134" y="27" width="18" height="36" fill="none" stroke="white" strokeWidth="1" />
      </svg>
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-11 place-items-center rounded-full bg-white/90 text-navy shadow-lg">
          <Play className="size-5 fill-current ms-0.5" aria-hidden />
        </span>
      </span>
      <span className="absolute bottom-2 end-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px] font-bold text-white num"><bdi dir="ltr">{fmtTime(shownSec)}</bdi></span>
      {children}
    </div>
  )
}

/** Length of a video's highlight (sum of its highlight clips), falling back to the full video. */
export function useDisplayDuration(video: Video) {
  const { state } = useStore()
  const sec = state.clips.filter((c) => video.highlightClipIds.includes(c.id)).reduce((sum, c) => sum + (c.end - c.start), 0)
  return sec || video.durationSec
}

export function VideoCard({ video, to, meta }: { video: Video; to?: string; meta?: ReactNode }) {
  const { tl, d } = useI18n()
  const durationSec = useDisplayDuration(video)
  const inner = (
    <>
      <VideoThumb video={{ ...video, title: video.highlightTitle ?? video.title, durationSec }} />
      <div className="p-3.5">
        <h3 className="line-clamp-2 text-[14px] font-extrabold leading-snug">{tl(video.highlightTitle ?? video.title)}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
          <VideoStatusBadge status={video.status} />
          <span>{d(video.date)}</span>
          {meta}
        </div>
      </div>
    </>
  )
  return (
    <Card as="article" className="overflow-hidden p-1.5 transition-shadow hover:shadow-[var(--shadow-pop)]">
      {to ? <Link to={to} className="block rounded-xl">{inner}</Link> : inner}
    </Card>
  )
}

/** A simulated YouTube player: no external request is made. */
export function SimulatedYouTube({ video }: { video: Video }) {
  const { t, tl, n } = useI18n()
  const [playing, setPlaying] = useState(false)
  // A published highlight lasts as long as its clips, not the full match.
  const highlightSec = useDisplayDuration(video)
  return (
    <div className="overflow-hidden rounded-2xl bg-black">
      <div className="relative">
        <VideoThumb video={{ ...video, title: video.highlightTitle ?? video.title, durationSec: highlightSec }} className="rounded-none">
          {playing && (
            <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
              <div className="h-full w-1/3 bg-[#ff0033] animate-pulse" />
            </div>
          )}
        </VideoThumb>
        <button type="button" onClick={() => setPlaying((p) => !p)} className="absolute inset-0" aria-label={playing ? t('إيقاف التشغيل المحاكى', 'Pause simulated playback') : t('تشغيل محاكى', 'Play (simulated)')} />
        <span className="absolute top-2 start-2 rounded-md bg-black/70 px-2 py-1 text-[11px] font-bold text-white">
          {t('مشغّل يوتيوب — محاكاة', 'YouTube player — simulated')}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f0f0f] px-3 py-2 text-[12px] text-white/80">
        <span className="font-semibold truncate">{tl(video.highlightTitle ?? video.title)}</span>
        <span className="num" dir="ltr">youtube.com/watch?v={video.youtubeId} · {n(video.views ?? 0)} {t('مشاهدة', 'views')}</span>
      </div>
    </div>
  )
}

export function ConsentCard({ icon: Icon, title, description, checked, onChange, details }: { icon: LucideIcon; title: string; description: string; checked: boolean; onChange: (v: boolean) => void; details?: string[] }) {
  const { t } = useI18n()
  return (
    <div className={cn('rounded-2xl border-2 p-4 transition-colors', checked ? 'border-emerald bg-emerald-soft/50' : 'border-line bg-surface')}>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', checked ? 'bg-emerald text-navy' : 'bg-canvas text-ink-2')}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[15px] font-extrabold">{title}</h3>
            <button type="button" role="switch" aria-checked={checked} aria-label={title} onClick={() => onChange(!checked)} className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald' : 'bg-line-strong')}>
              <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', checked ? 'start-6' : 'start-1')} />
            </button>
          </div>
          <p className="mt-1 text-[13px] text-ink-2">{description}</p>
          {details && (
            <ul className="mt-2 space-y-1">
              {details.map((d) => (
                <li key={d} className="flex items-start gap-1.5 text-[12.5px] text-ink">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-ink" aria-hidden /> {d}
                </li>
              ))}
            </ul>
          )}
          <p className={cn('mt-2 inline-flex items-center gap-1 text-[12px] font-bold', checked ? 'text-emerald-ink' : 'text-ink-2')}>
            {checked ? <ShieldCheck className="size-3.5" aria-hidden /> : <ShieldOff className="size-3.5" aria-hidden />}
            {checked ? t('مسموح', 'Allowed') : t('غير مسموح', 'Not allowed')}
          </p>
        </div>
      </div>
    </div>
  )
}

export function NotificationItem({ n: item, onOpen }: { n: Notification; onOpen: () => void }) {
  const { tl, d } = useI18n()
  const tone = { info: 'bg-cyan-soft text-cyan-ink', ok: 'bg-success-soft text-success', warn: 'bg-warning-soft text-warning' }[item.tone]
  return (
    <Link to={item.link} onClick={onOpen} className={cn('flex items-start gap-3 rounded-xl p-3 transition-colors hover:bg-surface-2', !item.read && 'bg-cyan-soft/40')}>
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', tone)}>
        <Bell className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[14px] font-bold text-ink">
          {tl(item.title)}
          {!item.read && <span className="size-2 rounded-full bg-cyan" aria-label="unread" />}
        </span>
        <span className="block text-[13px] text-ink-2">{tl(item.body)}</span>
        <span className="block text-[11.5px] text-ink-2 mt-0.5">{d(item.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </span>
    </Link>
  )
}

export function ComparisonTable({ players, academies }: { players: Player[]; academies: Academy[] }) {
  const { t, tl } = useI18n()
  const rows: { label: string; get: (p: Player) => number | string; best?: 'max' | 'min' }[] = [
    { label: t('العمر', 'Age'), get: (p) => p.age },
    { label: t('المركز', 'Position'), get: (p) => tl(POSITION_LABEL[p.position]) },
    { label: t('الأكاديمية', 'Academy'), get: (p) => tl(academies.find((a) => a.id === p.academyId)?.short) },
    { label: t('الطول (سم)', 'Height (cm)'), get: (p) => p.heightCm, best: 'max' },
    { label: t('المباريات', 'Matches'), get: (p) => p.stats.matches, best: 'max' },
    { label: t('الأهداف', 'Goals'), get: (p) => p.stats.goals, best: 'max' },
    { label: t('صناعة الأهداف', 'Assists'), get: (p) => p.stats.assists, best: 'max' },
    { label: t('دقة التمرير ٪', 'Pass accuracy %'), get: (p) => p.stats.passAcc, best: 'max' },
    { label: t('أقصى سرعة كم/س', 'Top speed km/h'), get: (p) => p.stats.topSpeed, best: 'max' },
    { label: t('التقييم', 'Rating'), get: (p) => p.stats.rating, best: 'max' },
    { label: t('السرعة', 'Pace'), get: (p) => p.attributes.pace, best: 'max' },
    { label: t('المهارة', 'Technique'), get: (p) => p.attributes.technique, best: 'max' },
    { label: t('الرؤية', 'Vision'), get: (p) => p.attributes.vision, best: 'max' },
    { label: t('البدنية', 'Physical'), get: (p) => p.attributes.physical, best: 'max' },
    { label: t('الإنهاء', 'Finishing'), get: (p) => p.attributes.finishing, best: 'max' },
    { label: t('الدفاع', 'Defending'), get: (p) => p.attributes.defending, best: 'max' },
  ]
  return (
    <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-line bg-surface">
      <table className="w-full min-w-[520px] text-[14px]">
        <caption className="sr-only">{t('مقارنة اللاعبين', 'Player comparison')}</caption>
        <thead>
          <tr className="border-b border-line bg-canvas">
            <th scope="col" className="sticky start-0 bg-canvas px-4 py-3 text-start text-[12px] font-bold text-ink-2">{t('المؤشر', 'Metric')}</th>
            {players.map((p) => (
              <th key={p.id} scope="col" className="px-4 py-3 text-start">
                <span className="flex items-center gap-2">
                  <Avatar name={p.name.en} hue={p.hue} size={32} />
                  <span className="text-[13.5px] font-extrabold">{tl(p.name)}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const vals = players.map(r.get)
            const nums = vals.filter((v): v is number => typeof v === 'number')
            const best = r.best && nums.length === vals.length ? Math.max(...nums) : null
            return (
              <tr key={r.label} className="border-b border-line/70 last:border-0">
                <th scope="row" className="sticky start-0 bg-surface px-4 py-2.5 text-start text-[13px] font-semibold text-ink-2">{r.label}</th>
                {vals.map((v, i) => (
                  <td key={players[i].id} className={cn('px-4 py-2.5 num', best !== null && v === best && players.length > 1 ? 'font-extrabold text-emerald-ink' : 'font-semibold')}>
                    {v}
                    {best !== null && v === best && players.length > 1 && <span className="ms-1 text-[11px]">▲</span>}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function FileUpload({ onFile, accept = 'video/*', hint }: { onFile: (f: { name: string; sizeMb: number }) => void; accept?: string; hint?: string }) {
  const { t } = useI18n()
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const take = (file?: File) => file && onFile({ name: file.name, sizeMb: Math.max(1, Math.round(file.size / 1024 / 1024)) })
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDrag(true)
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        take(e.dataTransfer.files[0])
      }}
      className={cn('flex flex-col items-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors', drag ? 'border-cyan bg-cyan-soft' : 'border-line bg-canvas/60')}
    >
      <span className="grid size-14 place-items-center rounded-2xl bg-navy text-emerald">
        <UploadCloud className="size-7" aria-hidden />
      </span>
      <p className="mt-4 text-[15px] font-extrabold">{t('اسحب ملف الفيديو وأفلته هنا', 'Drag and drop your video file here')}</p>
      <p className="mt-1 text-[13px] text-ink-2">{hint ?? t('MP4 أو MOV حتى ٨ جيجابايت. الملف لا يُرفع فعليًا في النموذج.', 'MP4 or MOV up to 8 GB. Files are not actually uploaded in the prototype.')}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => input.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-xl bg-navy px-4 text-sm font-bold text-white hover:bg-navy-2">
          <FileVideo className="size-4" aria-hidden /> {t('اختيار ملف', 'Choose file')}
        </button>
        <button type="button" onClick={() => onFile({ name: 'u15_match_full_2026-11-29.mp4', sizeMb: 3120 })} className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:bg-surface-2">
          <Sparkles className="size-4" aria-hidden /> {t('استخدام ملف تجريبي', 'Use sample file')}
        </button>
      </div>
      <input ref={input} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => take(e.target.files?.[0])} />
    </div>
  )
}

export function AiProgress({ progress }: { progress: number }) {
  const { t, n } = useI18n()
  const stages = [
    { at: 0, label: t('رفع الملف وفحص الجودة', 'Uploading & quality check') },
    { at: 20, label: t('تقطيع المشاهد وتحديد اللعب', 'Scene segmentation') },
    { at: 45, label: t('التعرف على اللاعبين عبر أرقام القمصان', 'Player identification via jersey numbers') },
    { at: 70, label: t('رصد الأحداث: أهداف، مراوغات، تصديات', 'Event detection: goals, dribbles, saves') },
    { at: 90, label: t('تجهيز المقاطع المقترحة للمراجعة', 'Preparing suggested clips for review') },
  ]
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[15px] font-extrabold">
          {progress < 100 ? <Loader2 className="size-5 animate-spin text-cyan" aria-hidden /> : <CheckCircle2 className="size-5 text-emerald-ink" aria-hidden />}
          {progress < 100 ? t('الذكاء الاصطناعي يحلل المباراة…', 'AI is analysing the match…') : t('اكتمل التحليل', 'Analysis complete')}
        </p>
        <span className="text-[20px] font-extrabold num">{n(progress)}%</span>
      </div>
      <ProgressBar value={progress} tone="cyan" className="mt-3 h-3" label={t('تقدم المعالجة', 'Processing progress')} />
      <ol className="mt-5 space-y-3">
        {stages.map((s, i) => {
          const next = stages[i + 1]?.at ?? 100
          const done = progress >= next
          const active = !done && progress >= s.at
          return (
            <li key={s.label} className="flex items-center gap-3 text-[14px]">
              <span className={cn('grid size-7 place-items-center rounded-full', done ? 'bg-emerald text-navy' : active ? 'bg-cyan-soft text-cyan-ink' : 'bg-canvas text-ink-2 border border-line')}>
                {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : active ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <span className="text-[12px] font-bold num">{i + 1}</span>}
              </span>
              <span className={cn(done ? 'text-ink' : active ? 'font-bold text-ink' : 'text-ink-2')}>{s.label}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const clipColor: Record<Clip['status'], string> = { suggested: 'bg-gold', approved: 'bg-emerald', rejected: 'bg-error/60' }

/** Horizontal match timeline with clip markers. Always LTR (time flows left to right). */
export function VideoTimeline({ duration, clips, selectedId, onSelect }: { duration: number; clips: Clip[]; selectedId?: string; onSelect?: (id: string) => void }) {
  const { t, tl } = useI18n()
  const ticks = [0, 0.25, 0.5, 0.75, 1]
  return (
    <div>
      <div dir="ltr" className="relative h-14 rounded-xl bg-navy px-2">
        <div className="absolute inset-x-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/15" />
        {clips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect?.(c.id)}
            aria-label={`${tl(c.label)} ${fmtTime(c.start)}`}
            aria-pressed={selectedId === c.id}
            className={cn('absolute top-1/2 -translate-y-1/2 h-8 min-w-2 rounded-md transition-transform hover:scale-y-110', clipColor[c.status], selectedId === c.id && 'ring-2 ring-white scale-y-125')}
            style={{ left: `calc(${(c.start / duration) * 100}% )`, width: `max(8px, ${((c.end - c.start) / duration) * 100}%)` }}
          />
        ))}
      </div>
      <div dir="ltr" className="mt-1 flex justify-between px-2 text-[11px] text-ink-2 num">
        {ticks.map((tk) => <span key={tk}>{fmtTime(duration * tk)}</span>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[12px] text-ink-2">
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-gold" /> {t('مقترح', 'Suggested')}</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-emerald" /> {t('معتمد', 'Approved')}</span>
        <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-error/60" /> {t('مرفوض', 'Rejected')}</span>
      </div>
    </div>
  )
}

export function KeyValue({ items }: { items: { k: ReactNode; v: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-line">
      {items.map((it, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-2.5 text-[14px]">
          <dt className="text-ink-2">{it.k}</dt>
          <dd className="font-bold text-end">{it.v}</dd>
        </div>
      ))}
    </dl>
  )
}
