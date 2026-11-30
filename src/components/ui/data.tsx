import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Card, ProgressBar, cn } from './primitives'

export function StatCard({ label, value, delta, icon: Icon, tone = 'emerald', hint }: { label: ReactNode; value: ReactNode; delta?: number; icon?: LucideIcon; tone?: 'emerald' | 'cyan' | 'gold' | 'navy'; hint?: ReactNode }) {
  const toneCls = { emerald: 'bg-emerald-soft text-emerald-ink', cyan: 'bg-cyan-soft text-cyan-ink', gold: 'bg-gold-soft text-gold-ink', navy: 'bg-navy text-white' }[tone]
  return (
    <Card className="p-4 sm:p-5" as="div">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink-2">{label}</p>
        {Icon && (
          <span className={cn('grid size-9 place-items-center rounded-xl', toneCls)}>
            <Icon className="size-[18px]" aria-hidden />
          </span>
        )}
      </div>
      <p className="mt-1 text-[26px] font-extrabold text-ink num leading-tight">{value}</p>
      {(delta !== undefined || hint) && (
        <p className="mt-1 flex items-center gap-1 text-[12.5px] font-semibold">
          {delta !== undefined && (
            <span className={cn('inline-flex items-center gap-0.5 num', delta >= 0 ? 'text-success' : 'text-error')}>
              {delta >= 0 ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}
              {delta > 0 ? '+' : ''}
              {delta}%
            </span>
          )}
          {hint && <span className="text-ink-2">{hint}</span>}
        </p>
      )}
    </Card>
  )
}

export function ProgressCard({ title, value, max, caption, tone = 'emerald' }: { title: ReactNode; value: number; max: number; caption?: ReactNode; tone?: 'emerald' | 'cyan' | 'gold' | 'warn' | 'err' }) {
  const { n } = useI18n()
  return (
    <Card className="p-4 sm:p-5" as="div">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[14px] font-bold">{title}</p>
        <p className="text-[13px] font-bold text-ink-2 num">
          {n(value)} / {n(max)}
        </p>
      </div>
      <ProgressBar value={value} max={max} tone={tone} className="mt-3" label={typeof title === 'string' ? title : undefined} />
      {caption && <p className="mt-2 text-[12.5px] text-ink-2">{caption}</p>}
    </Card>
  )
}

export type Column<T> = { key: string; header: ReactNode; render: (row: T) => ReactNode; className?: string; mobileHidden?: boolean }

/** Desktop table that becomes stacked cards on small screens. */
export function DataTable<T>({ columns, rows, rowKey, onRowClick, caption, mobileTitle }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; caption: string; mobileTitle?: (r: T) => ReactNode }) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto scrollbar-thin">
        <table className="w-full text-[14px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-start">
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn('px-4 py-3 text-start text-[12px] font-bold uppercase tracking-wide text-ink-2 whitespace-nowrap', c.className)}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={cn('border-b border-line/70 last:border-0 transition-colors', onRowClick && 'cursor-pointer hover:bg-surface-2')}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn('px-4 py-3 align-middle', c.className)}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden divide-y divide-line" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)} className="p-4">
            {mobileTitle && <div className="mb-2">{mobileTitle(r)}</div>}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
              {columns
                .filter((c) => !c.mobileHidden)
                .map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[11.5px] font-bold text-ink-2">{c.header}</dt>
                    <dd className="mt-0.5 text-[13.5px] min-w-0 break-words">{c.render(r)}</dd>
                  </div>
                ))}
            </dl>
            {onRowClick && (
              <button type="button" onClick={() => onRowClick(r)} className="mt-3 text-[13px] font-bold text-cyan-ink">
                <OpenLabel />
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function OpenLabel() {
  const { t } = useI18n()
  return <>{t('عرض التفاصيل ←', 'View details →')}</>
}

export function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (p: number) => void }) {
  const { t, n } = useI18n()
  if (pageCount <= 1) return null
  return (
    <nav aria-label={t('التنقل بين الصفحات', 'Pagination')} className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line">
      <p className="text-[13px] text-ink-2">
        {t('صفحة', 'Page')} <span className="num font-bold text-ink">{n(page)}</span> {t('من', 'of')} <span className="num font-bold text-ink">{n(pageCount)}</span>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} className="grid size-9 place-items-center rounded-lg border border-line disabled:opacity-40 hover:bg-surface-2" aria-label={t('السابق', 'Previous')}>
          <ChevronRight className="size-4 ltr:rotate-180" aria-hidden />
        </button>
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
          <button key={p} type="button" onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} className={cn('grid size-9 place-items-center rounded-lg text-[13px] font-bold num', p === page ? 'bg-navy text-white' : 'hover:bg-surface-2')}>
            {n(p)}
          </button>
        ))}
        <button type="button" disabled={page >= pageCount} onClick={() => onChange(page + 1)} className="grid size-9 place-items-center rounded-lg border border-line disabled:opacity-40 hover:bg-surface-2" aria-label={t('التالي', 'Next')}>
          <ChevronLeft className="size-4 ltr:rotate-180" aria-hidden />
        </button>
      </div>
    </nav>
  )
}

/** Hexagonal attribute radar (SVG). */
export function RadarChart({ values, labels, size = 220, compare }: { values: number[]; labels: string[]; size?: number; compare?: number[] }) {
  const c = size / 2
  const r = size / 2 - 34
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / values.length - Math.PI / 2
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)]
  }
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(',')).join(' ')
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[260px] mx-auto" role="img" aria-label={labels.map((lb, i) => `${lb} ${values[i]}`).join('، ')}>
      {[25, 50, 75, 100].map((g) => (
        <polygon key={g} points={poly(values.map(() => g))} fill="none" stroke="#2b4c82" strokeWidth="1" />
      ))}
      {values.map((_, i) => {
        const [x, y] = pt(i, 100)
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="#2b4c82" />
      })}
      {compare && <polygon points={poly(compare)} fill="rgb(0 174 239 / 0.18)" stroke="#00AEEF" strokeWidth="2" />}
      <polygon points={poly(values)} fill="rgb(0 212 106 / 0.25)" stroke="#3fe895" strokeWidth="2.5" />
      {values.map((v, i) => {
        const [x, y] = pt(i, v)
        return <circle key={i} cx={x} cy={y} r="3.5" fill="#3fe895" />
      })}
      {labels.map((lb, i) => {
        const [x, y] = pt(i, 128)
        return (
          <text key={lb} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-ink-2" style={{ fontSize: 11, fontWeight: 700 }}>
            {lb}
          </text>
        )
      })}
    </svg>
  )
}

export function AttributeBars({ items }: { items: { label: string; value: number; compare?: number }[] }) {
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold">{it.label}</span>
            <span className="font-extrabold num">{it.value}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-canvas border border-line/60 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald to-cyan rtl:bg-gradient-to-l" style={{ width: `${it.value}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Simple vertical bar chart for trends. */
export function BarChart({ data, height = 160, label }: { data: { label: string; value: number; highlight?: boolean }[]; height?: number; label: string }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <figure role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <div className="flex items-end gap-2" style={{ height }}>
        {data.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center justify-end gap-1 h-full min-w-0">
            <span className="text-[11px] font-bold text-ink-2 num">{d.value}</span>
            <div className={cn('w-full max-w-10 rounded-t-lg transition-all', d.highlight ? 'bg-emerald' : 'bg-navy/80')} style={{ height: `${(d.value / max) * 100}%`, minHeight: 4 }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center text-[11px] text-ink-2">
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  )
}

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const w = 100
  const h = 28
  const max = Math.max(...values)
  const min = Math.min(...values)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * (h - 4) - 2}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn('h-7 w-24', className)} aria-hidden preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke="#3fe895" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Vertical activity timeline (audit trails, request history). */
export function Timeline({ items }: { items: { id: string; title: ReactNode; meta?: ReactNode; tone?: 'info' | 'ok' | 'warn' | 'err' }[] }) {
  const dot = { info: 'bg-cyan', ok: 'bg-emerald', warn: 'bg-gold', err: 'bg-error' }
  return (
    <ol className="relative space-y-4 ps-6 before:absolute before:inset-y-1 before:start-[7px] before:w-0.5 before:bg-line">
      {items.map((it) => (
        <li key={it.id} className="relative">
          <span className={cn('absolute -start-6 top-1 size-4 rounded-full ring-4 ring-surface', dot[it.tone ?? 'info'])} aria-hidden />
          <div className="text-[14px] font-semibold text-ink">{it.title}</div>
          {it.meta && <div className="mt-0.5 text-[12.5px] text-ink-2">{it.meta}</div>}
        </li>
      ))}
    </ol>
  )
}
