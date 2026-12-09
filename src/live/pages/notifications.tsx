import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { Bell } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Badge, Button, cn } from '../../components/ui/primitives'
import { EmptyState } from '../../components/ui/feedback'
import { useSession } from '../session'
import type { NotificationItem } from '../types'
import { Loading, PageTitle, Problem, announceUnread } from '../ui'
import { refreshAll } from '../useResource'

/** Where a notification leads. Only ids travel in notifications, never content. */
export function notificationTarget(n: NotificationItem): string {
  const child = n.playerId ? `/child/${n.playerId}` : '/'
  switch (n.kind) {
    case 'report_sent':
      return n.playerId ? `${child}/reports/${n.entityId}` : '/'
    case 'exercise_assigned':
    case 'exercise_reviewed':
      return `${child}?tab=exercises`
    case 'clips_approved':
      return `${child}?tab=reel`
    case 'note_shared':
      return `${child}?tab=notes`
    case 'exercise_submitted':
      return `/academy/${n.academyId}/submissions`
    case 'guardian_request':
      return child
  }
}

export function useNotificationText() {
  const { t } = useI18n()
  return (n: NotificationItem) => {
    const c = n.count
    switch (n.kind) {
      case 'report_sent':
        return t('وصل التقرير الشهري', 'The monthly report has arrived')
      case 'exercise_assigned':
        return c > 1 ? t(`${c} تمارين جديدة من المدرب`, `${c} new exercises from the coach`) : t('تمرين جديد من المدرب', 'A new exercise from the coach')
      case 'exercise_reviewed':
        return t('راجع المدرب فيديو التمرين', 'The coach reviewed the exercise video')
      case 'clips_approved':
        return c > 1 ? t(`${c} مقاطع جديدة في أبرز المقاطع`, `${c} new clips in the highlights`) : t('مقطع جديد في أبرز المقاطع', 'A new clip in the highlights')
      case 'note_shared':
        return c > 1 ? t(`${c} ملاحظات جديدة من المدرب`, `${c} new notes from the coach`) : t('ملاحظة جديدة من المدرب', 'A new note from the coach')
      case 'exercise_submitted':
        return c > 1 ? t(`${c} فيديوهات تمارين بانتظار مراجعتك`, `${c} exercise videos waiting for your review`) : t('فيديو تمرين بانتظار مراجعتك', 'An exercise video is waiting for your review')
      case 'guardian_request':
        return t('طلب إضافة ولي أمر ثانٍ', 'A request to add a second guardian')
    }
  }
}

export function NotificationsPage() {
  const { api, me } = useSession()
  const { t, d } = useI18n()
  const navigate = useNavigate()
  const text = useNotificationText()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [unread, setUnread] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'more'>('loading')
  const [error, setError] = useState<unknown>(null)

  const load = async (after?: string) => {
    setError(null)
    setState(after ? 'more' : 'loading')
    try {
      const r = await api.notifications(after)
      setItems((old) => (after ? [...old, ...r.items] : r.items))
      setCursor(r.nextCursor)
      setUnread(r.unread)
      announceUnread(r.unread)
    } catch (err) {
      setError(err)
    } finally {
      setState('ready')
    }
  }
  useEffect(() => {
    const c = new AbortController()
    api.notifications(undefined, c.signal).then(
      (r) => {
        setItems(r.items)
        setCursor(r.nextCursor)
        setUnread(r.unread)
        announceUnread(r.unread)
        setState('ready')
      },
      (err: unknown) => {
        if (c.signal.aborted) return
        setError(err)
        setState('ready')
      },
    )
    return () => c.abort()
  }, [api])

  const where = (n: NotificationItem) => me?.children.find((c) => c.id === n.playerId)?.displayName ?? me?.academies.find((a) => a.id === n.academyId)?.name
  const open = async (n: NotificationItem) => {
    if (!n.readAt) {
      try {
        const r = await api.markRead(n.id)
        announceUnread(r.unread)
      } catch {
        /* still open it; the badge refreshes on the next poll */
      }
    }
    navigate(notificationTarget(n))
    // The target page may already be mounted (same child): make it load the new content.
    refreshAll()
  }
  const readAll = async () => {
    try {
      await api.markAllRead()
      announceUnread(0)
      setUnread(0)
      setItems((old) => old.map((n) => (n.readAt ? n : { ...n, readAt: new Date().toISOString() })))
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle title={t('الإشعارات', 'Notifications')} subtitle={t('داخل التطبيق فقط. لا نرسل رسائل خارجية.', 'In the app only. We send no outside messages.')} action={unread > 0 ? <Button size="sm" variant="secondary" onClick={() => void readAll()}>{t('تعليم الكل كمقروء', 'Mark all as read')}</Button> : undefined} />
      {state === 'loading' ? (
        <Loading />
      ) : error !== null && items.length === 0 ? (
        <Problem error={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState icon={Bell} title={t('لا توجد إشعارات', 'No notifications')} />
      ) : (
        <>
          <ul className="space-y-2">
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => void open(n)}
                  className={cn('flex w-full items-start gap-3 rounded-xl border p-3 text-start hover:border-line-strong', n.readAt ? 'border-line bg-surface' : 'border-emerald/50 bg-emerald-soft/40')}
                >
                  <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-emerald')} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-ink">{text(n)}</span>
                    <span className="block text-[12.5px] text-ink-2">
                      {where(n)} · {d(n.updatedAt)}
                    </span>
                  </span>
                  {!n.readAt && <Badge tone="ok">{t('جديد', 'New')}</Badge>}
                  <span className="sr-only">{n.readAt ? t('مقروء', 'Read') : t('غير مقروء', 'Unread')}</span>
                </button>
              </li>
            ))}
          </ul>
          {error !== null && <Problem error={error} />}
          {cursor && (
            <Button variant="secondary" loading={state === 'more'} onClick={() => void load(cursor)}>
              {t('عرض المزيد', 'Show more')}
            </Button>
          )}
        </>
      )}
    </div>
  )
}
