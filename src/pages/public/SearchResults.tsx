import { useSearchParams } from 'react-router'
import { RotateCcw, SlidersHorizontal, Telescope } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Position } from '../../lib/types'
import { Button, Chip, Field, SearchInput, Select } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState } from '../../components/ui/feedback'
import { PlayerCard } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']
const AGE: Record<string, [number, number]> = { U13: [0, 13], U15: [14, 15], U17: [16, 17], U19: [18, 19] }

export default function SearchResults() {
  const { t, tl, n } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const position = params.get('position') ?? ''
  const age = params.get('age') ?? ''
  const city = params.get('city') ?? ''
  const academy = params.get('academy') ?? ''
  const sort = params.get('sort') ?? 'rating'

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const pub = sel.publicPlayers(state)
  const cities = Array.from(new Map(pub.map((p) => [p.city.en, p.city])).values())

  const results = (() => {
    const term = q.trim().toLowerCase()
    const list = pub.filter((p) => {
      const ac = sel.academy(state, p.academyId)
      if (term && ![p.name.ar, p.name.en, p.city.ar, p.city.en, ac?.name.ar, ac?.name.en].some((s) => s?.toLowerCase().includes(term))) return false
      if (position && p.position !== position) return false
      if (age && AGE[age] && (p.age < AGE[age][0] || p.age > AGE[age][1])) return false
      if (city && p.city.en !== city) return false
      if (academy && p.academyId !== academy) return false
      return true
    })
    return list.sort((a, b) => (sort === 'age' ? a.age - b.age : sort === 'goals' ? b.stats.goals - a.stats.goals : b.stats.rating - a.stats.rating))
  })()

  const hasFilters = !!(q || position || age || city || academy)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('اكتشف', 'Discover'), to: '/discover' }, { label: t('نتائج البحث', 'Search results') }]} />
      <h1 className="mt-3 text-[26px] font-extrabold">{t('ابحث عن لاعبين', 'Find players')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{t('ملفات عامة فقط، بموافقة أولياء الأمور.', 'Public, guardian-consented profiles only.')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside aria-label={t('عوامل التصفية', 'Filters')} className="space-y-5 rounded-[var(--radius-card)] border border-line bg-surface p-5 h-fit">
          <p className="flex items-center gap-2 text-[15px] font-extrabold"><SlidersHorizontal className="size-4" aria-hidden /> {t('التصفية', 'Filters')}</p>
          <SearchInput value={q} onChange={(v) => update('q', v)} label={t('بحث بالاسم', 'Search by name')} placeholder={t('اسم، مدينة، أكاديمية', 'Name, city, academy')} />
          <div>
            <p className="mb-2 text-[13px] font-bold">{t('المركز', 'Position')}</p>
            <div className="flex flex-wrap gap-1.5">
              {POSITIONS.map((p) => (
                <Chip key={p} selected={position === p} onClick={() => update('position', position === p ? '' : p)}>
                  {tl(POSITION_LABEL[p])}
                </Chip>
              ))}
            </div>
          </div>
          <Field label={t('الفئة العمرية', 'Age group')} htmlFor="f-age">
            <Select id="f-age" value={age} onChange={(e) => update('age', e.target.value)} options={[{ value: '', label: t('الكل', 'All') }, ...Object.keys(AGE).map((a) => ({ value: a, label: a }))]} />
          </Field>
          <Field label={t('المدينة', 'City')} htmlFor="f-city">
            <Select id="f-city" value={city} onChange={(e) => update('city', e.target.value)} options={[{ value: '', label: t('كل المدن', 'All cities') }, ...cities.map((c) => ({ value: c.en, label: tl(c) }))]} />
          </Field>
          <Field label={t('الأكاديمية', 'Academy')} htmlFor="f-ac">
            <Select id="f-ac" value={academy} onChange={(e) => update('academy', e.target.value)} options={[{ value: '', label: t('كل الأكاديميات', 'All academies') }, ...state.academies.map((a) => ({ value: a.id, label: tl(a.name) }))]} />
          </Field>
          {hasFilters && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={() => setParams({}, { replace: true })}>{t('مسح الكل', 'Clear all')}</Button>
          )}
        </aside>

        <section aria-labelledby="res-h">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="res-h" className="text-[15px] font-bold" aria-live="polite">
              <span className="num">{n(results.length)}</span> {t('لاعب', 'players')}
            </h2>
            <label className="flex items-center gap-2 text-[13px] font-bold">
              {t('ترتيب حسب', 'Sort by')}
              <Select value={sort} onChange={(e) => update('sort', e.target.value)} className="h-9 w-40" options={[{ value: 'rating', label: t('التقييم', 'Rating') }, { value: 'goals', label: t('الأهداف', 'Goals') }, { value: 'age', label: t('العمر', 'Age') }]} />
            </label>
          </div>
          <ScreenState empty={<EmptyState title={t('لا توجد نتائج', 'No results')} />}>
            {results.length === 0 ? (
              <div className="rounded-[var(--radius-card)] border border-dashed border-line bg-surface">
                <EmptyState title={t('لا يوجد لاعبون مطابقون', 'No matching players')} body={t('جرّب توسيع معايير البحث أو مسح التصفية.', 'Try broadening your search or clearing the filters.')} action={<Button variant="secondary" icon={RotateCcw} onClick={() => setParams({}, { replace: true })}>{t('إعادة ضبط البحث', 'Reset search')}</Button>} />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => <PlayerCard key={p.id} player={p} academy={sel.academy(state, p.academyId)} to={`/p/${p.id}`} />)}
              </div>
            )}
          </ScreenState>
          <div className="mt-6">
            <Callout tone="info" icon={Telescope} title={t('بحث متقدم للكشافين الموثقين', 'Advanced search for verified scouts')} action={<Button size="sm" variant="dark" onClick={() => switchRole('scout', '/scout/search')}>{t('الدخول ككشّاف', 'Sign in as scout')}</Button>}>
              {t('يشمل ملفات «للكشافين فقط»، ومؤشرات الأداء، والمقارنة والقوائم المختصرة.', 'Includes scouts-only profiles, performance metrics, comparison and shortlists.')}
            </Callout>
          </div>
        </section>
      </div>
    </div>
  )
}
