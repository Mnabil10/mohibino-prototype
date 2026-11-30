import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, CheckCircle2, Info, Lock, RefreshCw, SearchX, X, XCircle, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { Button, cn } from './primitives'

/* ---------------- Toasts ---------------- */

type ToastTone = 'ok' | 'info' | 'warn' | 'err'
type ToastItem = { id: number; title: string; body?: string; tone: ToastTone }
type ToastFn = (t: { title: string; body?: string; tone?: ToastTone }) => void

const ToastContext = createContext<ToastFn>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const { t } = useI18n()
  const toast = useCallback<ToastFn>(({ title, body, tone = 'ok' }) => {
    const id = Date.now() + Math.random()
    setItems((xs) => [...xs.slice(-2), { id, title, body, tone }])
    window.setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 4200)
  }, [])
  const icons: Record<ToastTone, LucideIcon> = { ok: CheckCircle2, info: Info, warn: AlertTriangle, err: XCircle }
  const colors: Record<ToastTone, string> = { ok: 'text-emerald', info: 'text-cyan', warn: 'text-gold', err: 'text-[#ff6b6b]' }
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div aria-live="polite" aria-atomic="false" className="pointer-events-none fixed inset-x-0 bottom-20 lg:bottom-6 z-[90] flex flex-col items-center gap-2 px-4">
        {items.map((it) => {
          const Icon = icons[it.tone]
          return (
            <div key={it.id} role="status" className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl bg-navy px-4 py-3 text-white shadow-[var(--shadow-pop)] animate-rise">
              <Icon className={cn('mt-0.5 size-5 shrink-0', colors[it.tone])} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold">{it.title}</p>
                {it.body && <p className="text-[13px] text-white/75 mt-0.5">{it.body}</p>}
              </div>
              <button type="button" onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} aria-label={t('إغلاق', 'Dismiss')} className="text-white/60 hover:text-white">
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

/* ---------------- Overlay primitives ---------------- */

function useOverlay(open: boolean, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prevFocus = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const panel = panelRef.current
    const focusables = () => Array.from(panel?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []).filter((el) => !el.hasAttribute('disabled'))
    window.setTimeout(() => (focusables()[0] ?? panel)?.focus(), 30)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
      if (e.key === 'Tab') {
        const els = focusables()
        if (!els.length) return
        const first = els[0]
        const last = els[els.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [open, onClose])
  return panelRef
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md' }: { open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; size?: 'sm' | 'md' | 'lg' }) {
  const ref = useOverlay(open, onClose)
  const titleId = useId()
  const { t } = useI18n()
  if (!open) return null
  const width = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-3xl' }[size]
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-navy/55 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={cn('relative flex max-h-[92vh] w-full flex-col rounded-t-3xl sm:rounded-3xl bg-surface shadow-[var(--shadow-pop)] animate-rise', width)}>
        <div className="flex items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-[18px] font-extrabold text-ink">{title}</h2>
            {description && <p className="mt-1 text-[13.5px] text-ink-2">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t('إغلاق', 'Close')} className="grid size-9 shrink-0 place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {children && <div className="overflow-y-auto px-5 py-4 sm:px-6">{children}</div>}
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const ref = useOverlay(open, onClose)
  const titleId = useId()
  const { t } = useI18n()
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <div className="absolute inset-0 bg-navy/50" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="absolute inset-y-0 end-0 flex w-full max-w-md flex-col bg-surface shadow-[var(--shadow-pop)] animate-rise">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-[17px] font-extrabold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t('إغلاق', 'Close')} className="grid size-9 place-items-center rounded-xl text-ink-2 hover:bg-surface-2">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel, tone = 'primary', children }: { open: boolean; onClose: () => void; onConfirm: () => void; title: ReactNode; body?: ReactNode; confirmLabel: string; tone?: 'primary' | 'danger'; children?: ReactNode }) {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={body}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('إلغاء', 'Cancel')}</Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</Button>
        </>
      }
    >
      {children}
    </Modal>
  )
}

/* ---------------- States ---------------- */

export function EmptyState({ icon: Icon = SearchX, title, body, action, compact }: { icon?: LucideIcon; title: ReactNode; body?: ReactNode; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center text-center', compact ? 'py-8 px-4' : 'py-14 px-6')}>
      <span className="grid size-14 place-items-center rounded-2xl bg-canvas text-ink-2 border border-line">
        <Icon className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 text-[16px] font-extrabold text-ink">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-[13.5px] text-ink-2">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ onRetry, title, body }: { onRetry?: () => void; title?: ReactNode; body?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div role="alert" className="flex flex-col items-center py-14 px-6 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-error-soft text-error">
        <AlertTriangle className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 text-[16px] font-extrabold">{title ?? t('تعذّر تحميل البيانات', 'We couldn’t load this data')}</h3>
      <p className="mt-1.5 max-w-sm text-[13.5px] text-ink-2">{body ?? t('حدث خطأ في الاتصال (محاكاة). حاول مرة أخرى.', 'A connection error occurred (simulated). Please try again.')}</p>
      {onRetry && <Button className="mt-5" variant="secondary" icon={RefreshCw} onClick={onRetry}>{t('إعادة المحاولة', 'Retry')}</Button>}
    </div>
  )
}

export function PermissionDenied({ requiredRoles, onSwitch }: { requiredRoles: RoleId[]; onSwitch?: (r: RoleId) => void }) {
  const { t, tl } = useI18n()
  return (
    <div className="flex flex-col items-center py-14 px-6 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-warning-soft text-warning">
        <Lock className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 text-[17px] font-extrabold">{t('لا تملك صلاحية الوصول', 'You don’t have access to this page')}</h3>
      <p className="mt-1.5 max-w-md text-[13.5px] text-ink-2">
        {t('هذه الصفحة متاحة للأدوار التالية فقط. في النموذج الأولي يمكنك التبديل إلى أحدها مباشرة.', 'This page is only available to the roles below. In the prototype you can switch to one of them directly.')}
      </p>
      {onSwitch && requiredRoles.length > 0 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {requiredRoles.map((r) => (
            <Button key={r} variant={r === requiredRoles[0] ? 'primary' : 'secondary'} size="sm" onClick={() => onSwitch(r)}>
              {t('التبديل إلى', 'Switch to')} {tl(ROLES[r].label)}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-xl', className)} aria-hidden />
}

export function LoadingSkeleton() {
  const { t } = useI18n()
  return (
    <div aria-busy="true" aria-label={t('جارٍ التحميل', 'Loading')} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}
      </div>
      <Skeleton className="h-64" />
      <div className="grid gap-3 md:grid-cols-2">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  )
}

/**
 * Wraps a screen's main content and swaps it for the demo state chosen in the prototype toolbar.
 * This is how loading / empty / error / permission-denied are demonstrated on every screen.
 */
export function ScreenState({ children, empty, requiredRoles }: { children: ReactNode; empty?: ReactNode; requiredRoles?: RoleId[] }) {
  const { state, actions } = useStore()
  const { t } = useI18n()
  switch (state.demoState) {
    case 'loading':
      return <LoadingSkeleton />
    case 'empty':
      return <div className="rounded-[var(--radius-card)] border border-dashed border-line bg-surface">{empty ?? <EmptyState title={t('لا توجد بيانات بعد', 'Nothing here yet')} body={t('ستظهر البيانات هنا عند توفرها.', 'Data will appear here once available.')} />}</div>
    case 'error':
      return <div className="rounded-[var(--radius-card)] border border-line bg-surface"><ErrorState onRetry={() => actions.setDemoState('normal')} /></div>
    case 'denied':
      return <div className="rounded-[var(--radius-card)] border border-line bg-surface"><PermissionDenied requiredRoles={requiredRoles ?? []} onSwitch={() => actions.setDemoState('normal')} /></div>
    default:
      return <>{children}</>
  }
}

export function Callout({ tone = 'info', title, children, icon, action }: { tone?: 'info' | 'ok' | 'warn' | 'err' | 'gold'; title?: ReactNode; children?: ReactNode; icon?: LucideIcon; action?: ReactNode }) {
  const map = {
    info: { cls: 'bg-cyan-soft border-cyan/30 text-cyan-ink', Icon: Info },
    ok: { cls: 'bg-success-soft border-success/30 text-success-ink', Icon: CheckCircle2 },
    warn: { cls: 'bg-warning-soft border-warning/30 text-warning-ink', Icon: AlertTriangle },
    err: { cls: 'bg-error-soft border-error/30 text-error-ink', Icon: XCircle },
    gold: { cls: 'bg-gold-soft border-gold/40 text-gold-ink', Icon: Info },
  }[tone]
  const Icon = icon ?? map.Icon
  return (
    <div className={cn('flex items-start gap-3 rounded-2xl border px-4 py-3', map.cls)}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 text-[13.5px]">
        {title && <p className="font-extrabold">{title}</p>}
        {children && <div className={cn(!!title && 'mt-0.5', 'text-ink/80')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
