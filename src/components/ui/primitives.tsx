import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { Calendar, Check, ChevronDown, Eye, EyeOff, Loader2, Search, X, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------------- Brand ----------------
   Only the approved assets in public/brand are used:
   - mohibino-app-icon.svg          (mark; also the favicon)
   - mohibino-primary-bilingual.svg (full lockup, navy artwork — light surfaces only)
   On dark surfaces the lockup's navy text would disappear, so the app icon is
   shown with the brand name set beside it (as in the approved-logo commit).
*/

export const BRAND_MARK_URL = `${import.meta.env.BASE_URL}brand/mohibino-app-icon.svg`
export const BRAND_PRIMARY_URL = `${import.meta.env.BASE_URL}brand/mohibino-primary-bilingual.svg`

export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <img
      src={BRAND_MARK_URL}
      width={size}
      height={size}
      className={cn('block shrink-0 rounded-[22%]', className)}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  )
}

/** The official bilingual lockup (light surfaces). Height drives size; width follows the 2000×760 artwork. */
export function LogoLockup({ height = 44, className }: { height?: number; className?: string }) {
  return <img src={BRAND_PRIMARY_URL} height={height} width={Math.round((height * 2000) / 760)} alt="MOHIBINO | موهبينو — Every Talent Deserves a Stage" className={cn('block shrink-0', className)} draggable={false} />
}

/**
 * inverted = on a dark surface. On light surfaces the full approved lockup is used
 * (unless compact, where the app icon + name keeps headers short).
 */
export function Logo({ inverted, compact, className }: { inverted?: boolean; compact?: boolean; className?: string }) {
  const { lang } = useI18n()
  if (!inverted && !compact) return <span className={cn('inline-flex items-center', className)}><LogoLockup height={44} /></span>
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)} aria-label="MOHIBINO | موهبينو">
      <LogoMark size={compact ? 32 : 40} />
      <span className="flex flex-col leading-none">
        <span className={cn('font-en text-[17px] font-extrabold tracking-[0.08em]', inverted ? 'text-white' : 'text-ink')}>MOHIBINO</span>
        {!compact && <span className={cn('font-ar text-[12px] font-bold', inverted ? 'text-emerald' : 'text-emerald-ink')}>{lang === 'ar' ? 'موهبينو' : 'Sports Talent Network'}</span>}
      </span>
    </span>
  )
}

/* ---------------- Buttons ---------------- */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark' | 'gold' | 'outline-light'
type Size = 'sm' | 'md' | 'lg'

const variantCls: Record<Variant, string> = {
  primary: 'bg-emerald text-navy hover:bg-[#00c262] shadow-sm',
  secondary: 'bg-surface-2 text-ink border border-line hover:border-line-strong hover:bg-surface-3',
  ghost: 'text-ink hover:bg-white/[0.06]',
  danger: 'bg-error text-white hover:bg-[#c01f1f]',
  dark: 'bg-night text-white border border-line hover:bg-navy-2',
  gold: 'bg-gold text-navy hover:bg-[#f0ad00]',
  'outline-light': 'border border-white/30 text-white hover:bg-white/10',
}
const sizeCls: Record<Size, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl',
}

export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', extra?: string) =>
  cn('inline-flex items-center justify-center font-bold whitespace-nowrap transition-colors disabled:opacity-50 disabled:pointer-events-none select-none', variantCls[variant], sizeCls[size], extra)

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; icon?: LucideIcon; iconEnd?: LucideIcon; loading?: boolean; block?: boolean }

export function Button({ variant = 'primary', size = 'md', icon: Icon, iconEnd: IconEnd, loading, block, className, children, type = 'button', disabled, ...rest }: BtnProps) {
  return (
    <button type={type} disabled={disabled || loading} className={buttonClass(variant, size, cn(block && 'w-full', className))} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
      {children}
      {IconEnd && <IconEnd className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden />}
    </button>
  )
}

export function LinkButton({ variant = 'primary', size = 'md', icon: Icon, iconEnd: IconEnd, block, className, children, ...rest }: LinkProps & { variant?: Variant; size?: Size; icon?: LucideIcon; iconEnd?: LucideIcon; block?: boolean }) {
  return (
    <Link className={buttonClass(variant, size, cn(block && 'w-full', className))} {...rest}>
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {children}
      {IconEnd && <IconEnd className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden />}
    </Link>
  )
}

export function IconButton({ label, icon: Icon, variant = 'ghost', size = 'md', className, badge, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon; variant?: Variant; size?: Size; badge?: number }) {
  const dim = size === 'sm' ? 'size-8' : size === 'lg' ? 'size-12' : 'size-10'
  return (
    <button type="button" aria-label={label} title={label} className={cn('relative inline-flex items-center justify-center rounded-xl transition-colors disabled:opacity-50', variantCls[variant], dim, className)} {...rest}>
      <Icon className="size-[18px]" aria-hidden />
      {badge ? <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-error text-white text-[11px] font-bold grid place-items-center num">{badge}</span> : null}
    </button>
  )
}

/* ---------------- Badges & chips ---------------- */

export type Tone = 'neutral' | 'ok' | 'warn' | 'err' | 'info' | 'gold' | 'navy' | 'emerald'
const toneCls: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink-2 border border-line',
  ok: 'bg-success-soft text-success-ink',
  warn: 'bg-warning-soft text-warning-ink',
  err: 'bg-error-soft text-error-ink',
  info: 'bg-cyan-soft text-cyan-ink',
  gold: 'bg-gold-soft text-gold-ink',
  navy: 'bg-night text-white border border-line',
  emerald: 'bg-emerald-soft text-emerald-ink',
}

export function Badge({ tone = 'neutral', dot, icon: Icon, children, className }: { tone?: Tone; dot?: boolean; icon?: LucideIcon; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold whitespace-nowrap', toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {children}
    </span>
  )
}

export function Chip({ selected, onClick, children, icon: Icon, onRemove }: { selected?: boolean; onClick?: () => void; children: ReactNode; icon?: LucideIcon; onRemove?: () => void }) {
  const { t } = useI18n()
  return (
    <span className={cn('inline-flex items-center rounded-full border text-[13px] font-semibold transition-colors', selected ? 'border-emerald/60 bg-emerald-soft text-emerald-ink' : 'border-line bg-surface-2 text-ink hover:border-line-strong')}>
      <button type="button" onClick={onClick} aria-pressed={selected} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full">
        {selected ? <Check className="size-3.5" aria-hidden /> : Icon ? <Icon className="size-3.5" aria-hidden /> : null}
        {children}
      </button>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={t('إزالة', 'Remove')} className="pe-2 -ms-1">
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </span>
  )
}

/* ---------------- Surfaces ---------------- */

export function Card({ className, children, as: As = 'section', ...rest }: { className?: string; children: ReactNode; as?: 'section' | 'div' | 'article' | 'li' } & Record<string, unknown>) {
  return (
    <As className={cn('bg-surface rounded-[var(--radius-card)] border border-line shadow-[var(--shadow-card)]', className)} {...rest}>
      {children}
    </As>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: LucideIcon }) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
      <div className="flex items-start gap-3 min-w-0">
        {Icon && (
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald-ink">
            <Icon className="size-[18px]" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-[16px] font-extrabold text-ink leading-snug">{title}</h2>
          {subtitle && <p className="text-[13px] text-ink-2 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function Avatar({ name, hue = 160, size = 40, className, ring }: { name: string; hue?: number; size?: number; className?: string; ring?: boolean }) {
  const initials = name
    .replace(/^(ك\.|Coach)\s*/, '')
    .split(/\s+/)
    .filter((w) => !/^(ال|Al|آل)$/.test(w))
    .slice(0, 2)
    .map((w) => w.replace(/^(ال|Al-)/, '').charAt(0))
    .join('')
  return (
    <span
      className={cn('inline-grid shrink-0 place-items-center rounded-full font-extrabold text-white select-none', ring && 'ring-4 ring-[var(--role-a,var(--color-emerald))]/70', className)}
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, hsl(${hue} 70% 38%), hsl(${(hue + 40) % 360} 75% 28%))` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  )
}

/* ---------------- Form controls ---------------- */

export function Field({ label, hint, error, htmlFor, children, required, className }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; htmlFor?: string; children: ReactNode; required?: boolean; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-bold text-ink">
        {label} {required && <span className="text-error" aria-hidden>*</span>}
      </label>
      {children}
      {error ? <p className="text-[12px] font-semibold text-error" role="alert">{error}</p> : hint ? <p className="text-[12px] text-ink-2">{hint}</p> : null}
    </div>
  )
}

const inputBase = 'w-full h-11 rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-ink-2/70 transition-colors focus:border-cyan focus:outline-none focus:ring-4 focus:ring-cyan/15 disabled:opacity-60 aria-[invalid=true]:border-error'

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputBase, className)} {...rest} />
}

export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false)
  const { t } = useI18n()
  return (
    <div className="relative">
      <input {...props} type={show ? 'text' : 'password'} className={cn(inputBase, 'pe-11')} />
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 end-0 grid w-11 place-items-center text-ink-2 hover:text-ink" aria-label={show ? t('إخفاء كلمة المرور', 'Hide password') : t('إظهار كلمة المرور', 'Show password')}>
        {show ? <EyeOff className="size-[18px]" aria-hidden /> : <Eye className="size-[18px]" aria-hidden />}
      </button>
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder, label, className }: { value: string; onChange: (v: string) => void; placeholder?: string; label: string; className?: string }) {
  const { t } = useI18n()
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 size-[18px] text-ink-2" aria-hidden />
      <input type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(inputBase, 'ps-10 pe-10 [&::-webkit-search-cancel-button]:hidden')} />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute inset-y-0 end-0 grid w-10 place-items-center text-ink-2 hover:text-ink" aria-label={t('مسح البحث', 'Clear search')}>
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputBase, 'h-auto min-h-24 py-2.5 leading-relaxed', className)} {...rest} />
}

export function Select({ options, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }) {
  return (
    <div className="relative">
      <select className={cn(inputBase, 'appearance-none pe-10 cursor-pointer', className)} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 -translate-y-1/2 end-3.5 size-4 text-ink-2" aria-hidden />
    </div>
  )
}

export function DateField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Calendar className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 size-[18px] text-ink-2" aria-hidden />
      <input type="date" {...props} className={cn(inputBase, 'ps-10 [&::-webkit-calendar-picker-indicator]:opacity-60')} />
    </div>
  )
}

export function Checkbox({ checked, onChange, label, description, id, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; id?: string; disabled?: boolean }) {
  const autoId = useId()
  const cid = id ?? autoId
  return (
    <label htmlFor={cid} className={cn('flex items-start gap-3 cursor-pointer', disabled && 'opacity-60 cursor-not-allowed')}>
      <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
        <input id={cid} type="checkbox" className="peer absolute inset-0 opacity-0 cursor-pointer" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="size-5 rounded-md border-2 border-line bg-surface transition-colors peer-checked:border-emerald peer-checked:bg-emerald peer-focus-visible:ring-4 peer-focus-visible:ring-cyan/30" aria-hidden />
        <Check className={cn('absolute size-3.5 text-navy transition-opacity', checked ? 'opacity-100' : 'opacity-0')} strokeWidth={3.5} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] font-semibold text-ink">{label}</span>
        {description && <span className="block text-[12.5px] text-ink-2 mt-0.5">{description}</span>}
      </span>
    </label>
  )
}

export function RadioGroup<T extends string>({ name, value, onChange, options, legend, inline }: { name: string; value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; description?: ReactNode }[]; legend?: ReactNode; inline?: boolean }) {
  return (
    <fieldset>
      {legend && <legend className="text-[13px] font-bold text-ink mb-2">{legend}</legend>}
      <div className={cn('flex gap-2', inline ? 'flex-wrap' : 'flex-col')}>
        {options.map((o) => (
          <label key={o.value} className={cn('flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors', value === o.value ? 'border-emerald bg-emerald-soft/60' : 'border-line bg-surface hover:border-line-strong')}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 size-4 accent-emerald" />
            <span>
              <span className="block text-[14px] font-bold text-ink">{o.label}</span>
              {o.description && <span className="block text-[12.5px] text-ink-2 mt-0.5">{o.description}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; disabled?: boolean }) {
  const id = useId()
  return (
    <div className={cn('flex items-start justify-between gap-4', disabled && 'opacity-60')}>
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[14px] font-bold text-ink">{label}</span>
        {description && <span className="block text-[12.5px] text-ink-2 mt-0.5">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald' : 'bg-line-strong')}
      >
        <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', checked ? 'start-6' : 'start-1')} />
      </button>
    </div>
  )
}

export function OtpInput({ length = 6, value, onChange, label }: { length?: number; value: string; onChange: (v: string) => void; label: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')
  const setAt = (i: number, ch: string) => {
    const next = digits.slice()
    next[i] = ch
    onChange(next.join('').slice(0, length))
  }
  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2" dir="ltr">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el
          }}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          aria-label={`${label} ${i + 1}`}
          value={d}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, '').slice(-1)
            setAt(i, ch)
            if (ch && i < length - 1) refs.current[i + 1]?.focus()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus()
          }}
          onPaste={(e) => {
            const txt = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
            if (txt) {
              e.preventDefault()
              onChange(txt)
              refs.current[Math.min(txt.length, length - 1)]?.focus()
            }
          }}
          className="size-12 sm:size-14 rounded-xl border-2 border-line bg-surface text-center text-xl font-extrabold text-ink focus:border-cyan focus:outline-none focus:ring-4 focus:ring-cyan/15 num"
        />
      ))}
    </div>
  )
}

export function MultiSelect({ label, options, value, onChange }: { label: string; options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const summary = value.length === 0 ? t('الكل', 'All') : value.length === 1 ? options.find((o) => o.value === value[0])?.label : t(`${value.length} محدد`, `${value.length} selected`)
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn(inputBase, 'flex items-center justify-between gap-2 text-start')}>
        <span className="truncate">
          <span className="text-ink-2">{label}: </span>
          <span className="font-semibold">{summary}</span>
        </span>
        <ChevronDown className={cn('size-4 text-ink-2 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" aria-label={label} className="absolute z-30 mt-1 w-full min-w-48 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)] animate-rise">
          {options.map((o) => {
            const on = value.includes(o.value)
            return (
              <button key={o.value} type="button" role="option" aria-selected={on} onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[14px] hover:bg-surface-2 text-start">
                <span className={cn('grid size-4 place-items-center rounded border', on ? 'bg-emerald border-emerald' : 'border-line')}>{on && <Check className="size-3 text-navy" strokeWidth={3.5} aria-hidden />}</span>
                {o.label}
              </button>
            )
          })}
          {value.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="mt-1 w-full rounded-lg px-2.5 py-2 text-[13px] font-bold text-cyan-ink hover:bg-surface-2 text-start">
              {t('مسح الاختيار', 'Clear selection')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------------- Navigation-ish ---------------- */

export function Tabs<T extends string>({ tabs, value, onChange, label, className }: { tabs: { id: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-line', className)}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          type="button"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn('relative shrink-0 px-4 py-2.5 text-[14px] font-bold transition-colors', value === tab.id ? 'text-ink' : 'text-ink-2 hover:text-ink')}
        >
          {tab.label}
          {tab.count !== undefined && <span className={cn('ms-1.5 rounded-full px-1.5 text-[11px] num', value === tab.id ? 'bg-emerald text-navy' : 'bg-surface-2 text-ink-2')}>{tab.count}</span>}
          {value === tab.id && <span className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-emerald" />}
        </button>
      ))}
    </div>
  )
}

export function Stepper({ steps, current, className }: { steps: string[]; current: number; className?: string }) {
  return (
    <ol className={cn('flex items-center gap-2', className)} aria-label="progress">
      {steps.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s} className="flex flex-1 items-center gap-2 min-w-0" aria-current={active ? 'step' : undefined}>
            <span className={cn('grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-extrabold num transition-colors', done ? 'bg-emerald text-navy' : active ? 'bg-surface-3 text-ink ring-2 ring-emerald' : 'bg-surface-2 text-ink-2 border border-line')}>
              {done ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
            </span>
            <span className={cn('hidden md:block truncate text-[13px] font-bold', active ? 'text-ink' : 'text-ink-2')}>{s}</span>
            {i < steps.length - 1 && <span className={cn('h-0.5 flex-1 rounded-full', done ? 'bg-emerald' : 'bg-line')} aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}

export function ProgressBar({ value, max = 100, tone = 'emerald', label, className }: { value: number; max?: number; tone?: 'emerald' | 'cyan' | 'gold' | 'warn' | 'err'; label?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const color = { emerald: 'bg-emerald', cyan: 'bg-cyan', gold: 'bg-gold', warn: 'bg-warning', err: 'bg-error' }[tone]
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className={cn('h-2 w-full overflow-hidden rounded-full bg-night/70 border border-line/60', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-500', color)} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn('border-line', className)} />
}

export function SimTag({ className }: { className?: string }) {
  const { t } = useI18n()
  return <Badge tone="gold" className={className}>{t('محاكاة', 'Simulated')}</Badge>
}
