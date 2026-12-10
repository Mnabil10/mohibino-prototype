import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { AlertTriangle, Bell, Film, Languages, LogOut, RefreshCw, ShieldOff, Upload } from 'lucide-react'
import { useI18n } from '../lib/i18n'
import { Button, Checkbox, IconButton, Logo, ProgressBar, cn } from '../components/ui/primitives'
import { Callout, LoadingSkeleton } from '../components/ui/feedback'
import { ApiError, type Api } from './api'
import { useSession } from './session'
import { ACCEPTED_TYPES, runUpload, type UploadProgress } from './upload'
import type { MediaLink, UploadSession } from './types'
import { refreshAll, useResource } from './useResource'

/** User-facing text for an API error. Real messages only: never simulated data. */
export function useErrorText() {
  const { t, n } = useI18n()
  return (error: unknown): string => {
    if (!(error instanceof ApiError)) return t('حدث خطأ غير متوقع.', 'Something went wrong.')
    const d = error.details
    switch (error.code) {
      case 'network':
        return t('لا يوجد اتصال بالخادم. تأكد من الإنترنت وحاول مرة أخرى.', 'No connection to the server. Check your internet and try again.')
      case 'rate_limited':
        return t(`طلبات كثيرة. انتظر ${n(Number(d.retryAfterSeconds ?? 60))} ثانية.`, `Too many requests. Wait ${Number(d.retryAfterSeconds ?? 60)} seconds.`)
      case 'otp_delivery_failed':
        return t('تعذّر إرسال الكود على Telegram. تأكد أن هذا الرقم عليه حساب Telegram ثم حاول مرة أخرى.', 'We couldn’t send the code on Telegram. Check that this number has a Telegram account, then try again.')
      case 'invalid_code':
        return d.attemptsLeft !== undefined
          ? t(`الكود غير صحيح. باقي ${n(Number(d.attemptsLeft))} محاولات.`, `Wrong code. ${Number(d.attemptsLeft)} attempts left.`)
          : t('الكود غير صحيح.', 'Wrong code.')
      case 'code_expired':
        return t('انتهت صلاحية الكود. اطلب كودًا جديدًا.', 'This code expired. Request a new one.')
      case 'otp_locked':
        return t('محاولات خاطئة كثيرة. اطلب كودًا جديدًا.', 'Too many wrong attempts. Request a new code.')
      case 'consent_required':
        return t('ولي الأمر لم يوافق بعد على ملف التطور لهذا الطفل.', 'The guardian hasn’t agreed to the development profile for this child yet.')
      case 'consent_withdrawn':
        return t('سحب ولي الأمر الموافقة لهذا الطفل.', 'The guardian withdrew consent for this child.')
      case 'phone_mismatch':
        return t('هذه الدعوة لرقم آخر. سجّل الدخول بالرقم الذي دعته الأكاديمية.', 'This invitation is for another number. Log in with the number the academy invited.')
      case 'invite_expired':
        return t('انتهت صلاحية الدعوة. اطلب من الأكاديمية رابطًا جديدًا.', 'This invitation expired. Ask the academy for a new link.')
      case 'invalid_video':
        return t('هذا الملف ليس فيديو مدعومًا (MP4 أو MOV أو WebM).', 'This file is not a supported video (MP4, MOV or WebM).')
      case 'duration_out_of_range':
        return t('مدة الفيديو خارج الحدود المسموح بها.', 'The video length is outside the allowed range.')
      case 'upload_in_progress':
        return t('يوجد فيديو آخر قيد الرفع لهذا التمرين.', 'Another video is being uploaded for this exercise.')
      case 'assignment_closed':
        return t('هذا التمرين لا ينتظر فيديو الآن.', 'This exercise is not waiting for a video now.')
      case 'no_attempts_left':
        return t('لا توجد محاولات متبقية لهذا التمرين.', 'No attempts left for this exercise.')
      case 'summary_required':
        return t('اكتب ملخص التقرير قبل الإرسال.', 'Write the report summary before sending.')
      case 'other_child_not_permitted':
        return t('يظهر طفل بلا إذن: لا يمكن اعتماد هذا المقطع.', 'A child without permission is visible: this clip cannot be approved.')
      case 'future_month':
        return t('لا يمكن تقييم شهر لم يبدأ بعد.', 'A month that has not started cannot be rated.')
      case 'future_date':
        return t('لا يمكن تسجيل الحضور ليوم لم يأتِ بعد.', 'Attendance cannot be taken for a future day.')
      case 'not_in_team':
        return t('بعض الأطفال ليسوا في هذا الفريق.', 'Some children are not on this team.')
      case 'invalid_team':
        return t('هذا الفريق لا يتبع الأكاديمية.', 'This team does not belong to the academy.')
      case 'session_expired':
        return t('انتهت الجلسة. سجّل الدخول مرة أخرى.', 'Your session expired. Log in again.')
      case 'session_revoked':
        return t('تم تسجيل الخروج من كل الأجهزة. سجّل الدخول مرة أخرى.', 'You were logged out everywhere. Log in again.')
    }
    if (error.status === 403) return t('غير مسموح لك بهذا.', 'You are not allowed to do this.')
    if (error.status === 404) return t('غير موجود أو غير متاح لك.', 'Not found, or not available to you.')
    return t(`تعذّر إتمام الطلب (${error.code}).`, error.message || `The request failed (${error.code}).`)
  }
}

export function Loading() {
  return (
    <div className="p-2" aria-busy="true">
      <LoadingSkeleton />
    </div>
  )
}

/** A real error from the API, with retry. No fallback data. */
export function Problem({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const text = useErrorText()
  const { t } = useI18n()
  const forbidden = error instanceof ApiError && (error.status === 403 || error.code === 'consent_required')
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-10 text-center">
      <span className={cn('grid size-12 place-items-center rounded-2xl', forbidden ? 'bg-warning-soft text-warning-ink' : 'bg-error-soft text-error')}>
        {forbidden ? <ShieldOff className="size-6" aria-hidden /> : <AlertTriangle className="size-6" aria-hidden />}
      </span>
      <p className="mt-3 max-w-md text-[14px] font-bold text-ink">{text(error)}</p>
      {onRetry && (
        <Button className="mt-4" variant="secondary" icon={RefreshCw} onClick={onRetry}>
          {t('إعادة المحاولة', 'Retry')}
        </Button>
      )}
    </div>
  )
}

export function PageTitle({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] font-extrabold text-ink leading-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[13.5px] text-ink-2">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

/** Private video: the link is short-lived and checked by the API on every request. */
export function VideoPlayer({ link, api, title, onExpired }: { link: MediaLink; api: Api; title: string; onExpired?: () => void }) {
  const { t } = useI18n()
  const [failed, setFailed] = useState<null | 'checking' | 'expired' | 'unplayable'>(null)
  const url = api.mediaUrl(link)
  // A <video> error does not say why. Ask for the first byte: if the link still works, the file
  // itself cannot be played in this browser; otherwise the link expired or access was removed.
  const onError = () => {
    setFailed('checking')
    fetch(url, { headers: { range: 'bytes=0-0' }, credentials: 'omit' })
      .then((r) => setFailed(r.ok ? 'unplayable' : 'expired'))
      .catch(() => setFailed('expired'))
  }
  if (failed)
    return (
      <div className="grid aspect-video place-items-center rounded-xl bg-navy text-center text-white">
        <div className="space-y-2 p-4">
          <p className="text-[13px]">
            {failed === 'unplayable'
              ? t('تعذّر تشغيل هذا الملف على هذا المتصفح.', 'This file cannot be played in this browser.')
              : failed === 'expired'
                ? t('انتهت صلاحية رابط المشاهدة أو لم يعد متاحًا.', 'The viewing link expired or is no longer available.')
                : t('جارٍ التحقق…', 'Checking…')}
          </p>
          {onExpired && failed === 'expired' && (
            <Button size="sm" variant="outline-light" icon={RefreshCw} onClick={onExpired}>
              {t('تحديث', 'Refresh')}
            </Button>
          )}
        </div>
      </div>
    )
  // oxlint-disable-next-line jsx-a11y/media-has-caption -- training videos uploaded by coaches and parents have no speech track or captions
  return <video className="aspect-video w-full rounded-xl bg-navy" controls preload="metadata" playsInline src={url} aria-label={title} onError={onError} />
}

/**
 * Resumable upload with the other-children check. Choosing the same file again after a dropped
 * connection or a reload resumes where it stopped.
 */
export function UploadPanel({ label, start, onDone }: { label: string; start: (fingerprint: string, file: File) => Promise<{ upload: UploadSession }>; onDone: () => void }) {
  const { api } = useSession()
  const { t, lang } = useI18n()
  const errorText = useErrorText()
  const instructions = useResource('upload-instructions', (signal) => api.uploadInstructions(signal))
  const [ack, setAck] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [error, setError] = useState<unknown>(null)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const go = async () => {
    if (!file || !ack) return
    setError(null)
    controller.current = new AbortController()
    try {
      await runUpload({ api, file, start: (fp) => start(fp, file), onProgress: setProgress, signal: controller.current.signal })
      setFile(null)
      setAck(false)
      setProgress(null)
      onDone()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError(e)
      setProgress(null)
    }
  }
  const busy = !!progress && progress.phase !== 'failed'
  const pct = progress && progress.partCount ? Math.round((progress.partsDone / progress.partCount) * 100) : 0
  const wrongType = !!file && !(ACCEPTED_TYPES as readonly string[]).includes(file.type)
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface-2 p-4">
      <p className="text-[14px] font-extrabold text-ink">{label}</p>
      {instructions.data && <Callout tone="warn" title={t('أطفال آخرون في الكادر', 'Other children in the frame')}>{instructions.data.otherChildren[lang]}</Callout>}
      <input
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        aria-label={t('اختر فيديو', 'Choose a video')}
        disabled={busy}
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null)
          setError(null)
        }}
        className="block w-full text-[13px] file:me-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-2 file:font-bold"
      />
      {wrongType && <p className="text-[12.5px] font-semibold text-error">{t('اختر فيديو MP4 أو MOV أو WebM.', 'Choose an MP4, MOV or WebM video.')}</p>}
      <Checkbox checked={ack} onChange={setAck} disabled={busy} label={t('قرأت التعليمات: لا يظهر بوضوح طفل بلا إذن', 'I read the instructions: no child without permission is clearly visible')} />
      {progress && (
        <div aria-live="polite">
          <ProgressBar value={pct} label={t('تقدّم الرفع', 'Upload progress')} />
          <p className="mt-1 text-[12.5px] text-ink-2">
            {progress.phase === 'preparing' && t('جارٍ التحضير…', 'Preparing…')}
            {progress.phase === 'uploading' && t(`جارٍ الرفع: ${progress.partsDone} من ${progress.partCount} أجزاء`, `Uploading: ${progress.partsDone} of ${progress.partCount} parts`)}
            {progress.phase === 'finishing' && t('جارٍ فحص الفيديو…', 'Checking the video…')}
          </p>
        </div>
      )}
      {error !== null && (
        <Callout tone="err" title={t('لم يكتمل الرفع', 'The upload did not finish')}>
          {errorText(error)} {t('اختر نفس الملف مرة أخرى ليُستكمل من حيث توقف.', 'Choose the same file again to continue where it stopped.')}
        </Callout>
      )}
      <div className="flex flex-wrap gap-2">
        <Button icon={Upload} disabled={!file || !ack || wrongType} loading={busy} onClick={go}>
          {t('رفع', 'Upload')}
        </Button>
        {busy && (
          <Button variant="secondary" onClick={() => controller.current?.abort()}>
            {t('إيقاف مؤقت', 'Pause')}
          </Button>
        )}
      </div>
    </div>
  )
}

const UNREAD_EVENT = 'mohibino:unread'
/** Tell the bell the new unread count after marking notifications read. */
export const announceUnread = (n: number) => window.dispatchEvent(new CustomEvent(UNREAD_EVENT, { detail: n }))

/** Unread count, refreshed every minute, on navigation and when the tab regains focus. */
function useUnread() {
  const { api, token } = useSession()
  const [unread, setUnread] = useState(0)
  const last = useRef<number | null>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!token) return
    let alive = true
    const load = () =>
      api
        .unreadCount()
        .then((r) => {
          if (!alive) return
          // Something new happened (clip approved, report sent...): refresh what is on screen.
          if (last.current !== null && r.unread > last.current) refreshAll()
          last.current = r.unread
          setUnread(r.unread)
        })
        .catch(() => undefined)
    const onChanged = (e: Event) => {
      last.current = (e as CustomEvent<number>).detail
      setUnread(last.current)
    }
    void load()
    const timer = window.setInterval(load, 60_000)
    window.addEventListener('focus', load)
    window.addEventListener(UNREAD_EVENT, onChanged)
    return () => {
      alive = false
      window.clearInterval(timer)
      window.removeEventListener('focus', load)
      window.removeEventListener(UNREAD_EVENT, onChanged)
    }
  }, [api, token, pathname])
  return unread
}

export function LiveShell() {
  const { me, context, signOut, logoutEverywhere, token } = useSession()
  const { t, toggleLang, lang } = useI18n()
  const navigate = useNavigate()
  const unread = useUnread()
  useEffect(() => {
    // Same day theme as the demo's academy/family screens; set on <html> so dialogs follow it.
    document.documentElement.dataset.theme = 'day'
    delete document.documentElement.dataset.role
  }, [])
  const where = context?.kind === 'academy' ? me?.academies.find((a) => a.id === context.academyId)?.name : context?.kind === 'child' ? me?.children.find((c) => c.id === context.playerId)?.displayName : null
  const contexts = (me?.academies.length ?? 0) + (me?.children.length ?? 0)
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5">
          <Link to="/" aria-label={t('الرئيسية', 'Home')} className="shrink-0">
            <Logo compact />
          </Link>
          {where && (
            <span className="min-w-0 truncate rounded-full bg-surface-2 px-3 py-1 text-[13px] font-bold text-ink" title={where}>
              <Film className="me-1 inline size-3.5" aria-hidden />
              {where}
            </span>
          )}
          {token && contexts > 1 && (
            <Link to="/choose" className="text-[12.5px] font-bold text-cyan-ink underline-offset-2 hover:underline">
              {t('تغيير', 'Switch')}
            </Link>
          )}
          <div className="ms-auto flex items-center gap-1">
            <IconButton label={lang === 'ar' ? 'English' : 'العربية'} icon={Languages} onClick={toggleLang} />
            {token && <IconButton label={t('الإشعارات', 'Notifications')} icon={Bell} badge={unread} onClick={() => navigate('/notifications')} />}
            {token && (
              <details className="relative">
                <summary className="list-none">
                  <span className="sr-only">{t('الحساب', 'Account')}</span>
                  <span aria-hidden className="grid size-10 cursor-pointer place-items-center rounded-xl hover:bg-ink/[0.06]">
                    <LogOut className="size-[18px]" />
                  </span>
                </summary>
                <div className="absolute end-0 z-50 mt-1 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)]">
                  <button type="button" className="w-full rounded-lg px-3 py-2 text-start text-[13.5px] font-bold hover:bg-surface-2" onClick={() => { signOut(); navigate('/login') }}>
                    {t('تسجيل الخروج', 'Log out')}
                  </button>
                  <button type="button" className="w-full rounded-lg px-3 py-2 text-start text-[13.5px] font-bold text-error hover:bg-surface-2" onClick={() => void logoutEverywhere().then(() => navigate('/login'))}>
                    {t('تسجيل الخروج من كل الأجهزة', 'Log out everywhere')}
                  </button>
                </div>
              </details>
            )}
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 focus:outline-none">
        <Outlet />
      </main>
    </div>
  )
}
