import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { LayoutGrid, List, SlidersHorizontal, SearchX } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Player, Position } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, Field, MultiSelect, SearchInput, Select, Toggle, cn } from '../../components/ui/primitives'
import { Drawer, EmptyState, ScreenState } from '../../components/ui/feedback'
import { PlayerCard } from '../../components/ui/domain'
import { CompareTray, ScoutCardActions, ShortlistModal } from './_shared'

type Filters = {
  q: string
  positions: string[]
  minAge: string
  maxAge: string
  city: string
  academy: string
  foot: string
  minRating: string
  minHeight: string
  hasVideo: boolean
}

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']

export default function ScoutSearch() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const [params] = useSearchParams()
  const initialPos = params.get('position')
  const empty: Filters = { q: '', positions: [], minAge: '', maxAge: '', city: '', academy: '', foot: '', minRating: '', minHeight: '', hasVideo: false }
  const [f, setF] = useState<Filters>({ ...empty, positions: initialPos && POSITIONS.includes(initialPos as Position) ? [initialPos] : [] })
  const [sort, setSort] = useState<'rating' | 'goals' | 'age' | 'pace'>('rating')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [drawer, setDrawer] = useState(false)
  const [slPlayer, setSlPlayer] = useState<Player>()
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }))

  const pool = sel.discoverable(state)
  const cities = Array.from(new Map(pool.map((p) => [p.city.en, p.city])).values())
  const academies = state.academies.filter((a) => pool.some((p) => p.academyId === a.id))

  const results = (() => {
    const q = f.q.trim().toLowerCase()
    const r = pool.filter((p) => {
      if (q && !p.name.ar.includes(f.q.trim()) && !p.name.en.toLowerCase().includes(q)) return false
      if (f.positions.length && !f.positions.includes(p.position)) return false
      if (f.minAge && p.age < Number(f.minAge)) return false
      if (f.maxAge && p.age > Number(f.maxAge)) return false
      if (f.city && p.city.en !== f.city) return false
      if (f.academy && p.academyId !== f.academy) return false
      if (f.foot && p.foot !== f.foot) return false
      if (f.minRating && p.stats.rating < Number(f.minRating)) return false
      if (f.minHeight && p.heightCm < Number(f.minHeight)) return false
      if (f.hasVideo && p.videoIds.length === 0) return false
      return true
    })
    const key: Record<typeof sort, (p: Player) => number> = { rating: (p) => -p.stats.rating, goals: (p) => -p.stats.goals, age: (p) => p.age, pace: (p) => -p.attributes.pace }
    return r.sort((a, b) => key[sort](a) - key[sort](b))
  })()

  const activeCount = [f.positions.length > 0, f.minAge, f.maxAge, f.city, f.academy, f.foot, f.minRating, f.minHeight, f.hasVideo].filter(Boolean).length
  const ages = Array.from({ length: 8 }, (_, i) => String(12 + i))

  const filters: ReactNode = (
    <div className="space-y-4">
      <MultiSelect label={t('المركز', 'Position')} options={POSITIONS.map((p) => ({ value: p, label: tl(POSITION_LABEL[p]) }))} value={f.positions} onChange={(v) => set('positions', v)} />
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('العمر من', 'Min age')} htmlFor="f-min-age">
          <Select id="f-min-age" value={f.minAge} onChange={(e) => set('minAge', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, ...ages.map((a) => ({ value: a, label: a }))]} />
        </Field>
        <Field label={t('إلى', 'Max age')} htmlFor="f-max-age">
          <Select id="f-max-age" value={f.maxAge} onChange={(e) => set('maxAge', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, ...ages.map((a) => ({ value: a, label: a }))]} />
        </Field>
      </div>
      <Field label={t('المدينة', 'City')} htmlFor="f-city">
        <Select id="f-city" value={f.city} onChange={(e) => set('city', e.target.value)} options={[{ value: '', label: t('كل المدن', 'All cities') }, ...cities.map((c) => ({ value: c.en, label: tl(c) }))]} />
      </Field>
      <Field label={t('الأكاديمية', 'Academy')} htmlFor="f-academy">
        <Select id="f-academy" value={f.academy} onChange={(e) => set('academy', e.target.value)} options={[{ value: '', label: t('كل الأكاديميات', 'All academies') }, ...academies.map((a) => ({ value: a.id, label: tl(a.name) }))]} />
      </Field>
      <Field label={t('القدم المفضلة', 'Preferred foot')} htmlFor="f-foot">
        <Select id="f-foot" value={f.foot} onChange={(e) => set('foot', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, { value: 'right', label: t('اليمنى', 'Right') }, { value: 'left', label: t('اليسرى', 'Left') }, { value: 'both', label: t('كلتاهما', 'Both') }]} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('أدنى تقييم', 'Min rating')} htmlFor="f-rating">
          <Select id="f-rating" value={f.minRating} onChange={(e) => set('minRating', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, ...['6.5', '7', '7.5', '8'].map((v) => ({ value: v, label: `${v}+` }))]} />
        </Field>
        <Field label={t('أدنى طول', 'Min height')} htmlFor="f-height">
          <Select id="f-height" value={f.minHeight} onChange={(e) => set('minHeight', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, ...['160', '170', '175', '180'].map((v) => ({ value: v, label: `${v} ${t('سم', 'cm')}` }))]} />
        </Field>
      </div>
      <Toggle checked={f.hasVideo} onChange={(v) => set('hasVideo', v)} label={t('لديه ملخص فيديو', 'Has highlight video')} description={t('لاعبون لديهم ملخصات منشورة', 'Players with published highlights')} />
      <Button variant="ghost" block onClick={() => setF(empty)} disabled={activeCount === 0 && !f.q}>{t('مسح كل الفلاتر', 'Clear all filters')}</Button>
    </div>
  )

  return (
    <>
      <PageHeader
        title={t('البحث المتقدم عن المواهب', 'Advanced talent search')}
        subtitle={t('تظهر فقط ملفات اللاعبين الذين منح أولياء أمورهم موافقة الظهور للكشافين الموثقين.', 'Only players whose guardians granted verified-scout visibility are shown.')}
        crumbs={[{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('البحث', 'Search') }]}
      />
      <ScreenState requiredRoles={['scout']} empty={<EmptyState title={t('لا توجد نتائج', 'No results')} />}>
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block" aria-label={t('الفلاتر', 'Filters')}>
            <Card className="sticky top-[calc(var(--tb)+80px)] p-4">
              <h2 className="mb-3 text-[15px] font-extrabold">{t('الفلاتر', 'Filters')}</h2>
              {filters}
            </Card>
          </aside>
          <div className="min-w-0">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput className="flex-1" label={t('ابحث بالاسم', 'Search by name')} placeholder={t('ابحث باسم اللاعب…', 'Search player name…')} value={f.q} onChange={(v) => set('q', v)} />
              <div className="flex items-center gap-2">
                <Button variant="secondary" icon={SlidersHorizontal} className="lg:hidden" onClick={() => setDrawer(true)}>
                  {t('الفلاتر', 'Filters')} {activeCount > 0 && <Badge tone="navy">{activeCount}</Badge>}
                </Button>
                <div className="w-40">
                  <Select aria-label={t('الترتيب', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} options={[{ value: 'rating', label: t('الأعلى تقييمًا', 'Top rated') }, { value: 'goals', label: t('الأكثر أهدافًا', 'Most goals') }, { value: 'age', label: t('الأصغر سنًا', 'Youngest') }, { value: 'pace', label: t('الأسرع', 'Fastest') }]} />
                </div>
                <div className="flex rounded-xl border border-line bg-surface p-0.5" role="group" aria-label={t('طريقة العرض', 'View')}>
                  {([['grid', LayoutGrid, t('شبكة', 'Grid')], ['list', List, t('قائمة', 'List')]] as const).map(([v, Icon, label]) => (
                    <button key={v} type="button" aria-pressed={view === v} aria-label={label} onClick={() => setView(v)} className={cn('grid size-9 place-items-center rounded-lg', view === v ? 'bg-navy text-white' : 'text-ink-2 hover:bg-canvas')}>
                      <Icon className="size-4" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-4 text-[13.5px] text-ink-2" aria-live="polite">
              <b className="text-ink num">{n(results.length)}</b> {t('موهبة مطابقة', 'matching talents')}
            </p>

            {results.length === 0 ? (
              <Card className="mt-3">
                <EmptyState icon={SearchX} title={t('لا توجد مواهب مطابقة', 'No matching talent')} body={t('جرّب توسيع نطاق العمر أو إزالة بعض الفلاتر.', 'Try widening the age range or removing some filters.')} action={<Button variant="secondary" onClick={() => setF(empty)}>{t('مسح الفلاتر', 'Clear filters')}</Button>} />
              </Card>
            ) : view === 'grid' ? (
              <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {results.map((p) => (
                  <PlayerCard key={p.id} player={p} academy={state.academies.find((a) => a.id === p.academyId)} to={`/p/${p.id}`} footer={<ScoutCardActions player={p} onShortlist={setSlPlayer} />} />
                ))}
              </div>
            ) : (
              <Card className="mt-3 divide-y divide-line">
                {results.map((p) => (
                  <div key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <Link to={`/p/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={p.name.en} hue={p.hue} size={44} />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-extrabold">{tl(p.name)}</span>
                        <span className="block text-[12.5px] text-ink-2">
                          {tl(POSITION_LABEL[p.position])} · {p.age} {t('سنة', 'yrs')} · {tl(state.academies.find((a) => a.id === p.academyId)?.short)}
                        </span>
                      </span>
                    </Link>
                    <dl className="flex gap-4 text-center text-[12px]">
                      <div><dt className="text-ink-2">{t('أهداف', 'Goals')}</dt><dd className="text-[14px] font-extrabold num">{p.stats.goals}</dd></div>
                      <div><dt className="text-ink-2">{t('سرعة', 'Pace')}</dt><dd className="text-[14px] font-extrabold num">{p.attributes.pace}</dd></div>
                      <div><dt className="text-ink-2">{t('تقييم', 'Rating')}</dt><dd className="text-[14px] font-extrabold num text-emerald-ink">{p.stats.rating.toFixed(1)}</dd></div>
                    </dl>
                    <div className="sm:w-64"><ScoutCardActions player={p} onShortlist={setSlPlayer} /></div>
                  </div>
                ))}
              </Card>
            )}
            <CompareTray />
          </div>
        </div>
      </ScreenState>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title={t('الفلاتر', 'Filters')} footer={<Button block onClick={() => setDrawer(false)}>{t(`عرض ${results.length} نتيجة`, `Show ${results.length} results`)}</Button>}>
        {filters}
      </Drawer>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} />
    </>
  )
}
