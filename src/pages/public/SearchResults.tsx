import type { CSSProperties } from 'react'
import { useSearchParams } from 'react-router'
import { RotateCcw, SlidersHorizontal, Telescope, Users, X } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Position } from '../../lib/types'
import { Button, Chip, Field, SearchInput, Select } from '../../components/ui/primitives'
import { Skeleton } from '../../components/ui/feedback'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { SigFrame, SpotlightHero, StageSection, useSigStatus } from '../../components/signature/core'
import { PrivacyTiers, TalentTeaserCard } from './Discover'

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']
const AGE: Record<string, [number, number]> = { U13: [0, 13], U15: [14, 15], U17: [16, 17], U19: [18, 19] }

export default function SearchResults() {
  const { t, tl, n } = useI18n()
  const { state } = useStore()
  const switchRole = useSwitchRole()
  const status = useSigStatus()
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
  const reset = () => setParams({}, { replace: true })

  // Public search only ever lists guardian-consented public profiles (privacy tier 3).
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

  const active: { key: string; label: string }[] = [
    q && { key: 'q', label: `“${q}”` },
    position && { key: 'position', label: tl(POSITION_LABEL[position as Position]) },
    age && { key: 'age', label: age },
    city && { key: 'city', label: tl(cities.find((c) => c.en === city) ?? { ar: city, en: city }) },
    academy && { key: 'academy', label: tl(sel.academy(state, academy)?.short) },
  ].filter((x): x is { key: string; label: string } => !!x)

  const summary = active.length
    ? t(`${n(results.length)} موهبة · ${active.map((a) => a.label).join(' · ')}`, `${results.length} players · ${active.map((a) => a.label).join(' · ')}`)
    : t(`كل الملفات العامة: ${n(results.length)} موهبة`, `All public profiles: ${results.length} players`)

  const filters = (
    <div className="space-y-5">
      <p className="flex items-center gap-2 text-[15px] font-extrabold"><SlidersHorizontal className="size-4" aria-hidden /> {t('ضيّق البحث', 'Narrow your search')}</p>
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
      {active.length > 0 && <Button variant="ghost" size="sm" icon={RotateCcw} onClick={reset}>{t('مسح الكل', 'Clear all')}</Button>}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('اكتشف', 'Discover'), to: '/discover' }, { label: t('نتائج البحث', 'Search results') }]} />

      <SpotlightHero
        compact
        status={status}
        eyebrow={t('اكتشاف المواهب', 'Talent discovery')}
        title={t('ابحث عن لاعبين', 'Find players')}
        subtitle={t('ملفات عامة فقط، بموافقة أولياء الأمور. التفاصيل الرياضية الكاملة متاحة للكشّافين الموثّقين.', 'Public, guardian-consented profiles only. Full sporting detail is for verified scouts.')}
        stats={[
          { label: t('النتائج', 'Results'), value: n(results.length), hint: active.length ? t('بعد التصفية', 'after filters') : t('كل الملفات العامة', 'all public profiles') },
          { label: t('مدن', 'Cities'), value: n(cities.length), hint: t('ممثلة في البحث العام', 'represented in public search') },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside aria-label={t('عوامل التصفية', 'Filters')} className="panel h-fit p-5">{filters}</aside>

        <section aria-labelledby="res-h" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="res-h" className="text-[15px] font-bold" aria-live="polite">{summary}</h2>
            <label className="flex items-center gap-2 text-[13px] font-bold">
              {t('ترتيب حسب', 'Sort by')}
              <Select value={sort} onChange={(e) => update('sort', e.target.value)} className="h-9 w-40" options={[{ value: 'rating', label: t('مستوى الأداء', 'Performance') }, { value: 'goals', label: t('المساهمة الهجومية', 'Attacking output') }, { value: 'age', label: t('الأصغر سنًا', 'Youngest first') }]} />
            </label>
          </div>
          {active.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2" aria-label={t('التصفية النشطة', 'Active filters')}>
              {active.map((a) => (
                <li key={a.key}>
                  <button type="button" onClick={() => update(a.key, '')} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[12.5px] font-bold hover:border-line-strong" aria-label={t(`إزالة ${a.label}`, `Remove ${a.label}`)}>
                    {a.label} <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <SigFrame
            status={status}
            skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-64 rounded-[22px]" />)}</div>}
            empty={{ icon: Users, title: t('لا توجد ملفات عامة بعد', 'No public profiles yet'), body: t('تظهر المواهب هنا عندما تنشر الأكاديميات ملفات بموافقة الأسر.', 'Talent appears here once academies publish family-approved profiles.') }}
          >
            {results.length === 0 ? (
              <SigFrame status="empty" empty={{ icon: Users, title: t('لا يوجد لاعبون مطابقون', 'No matching players'), body: t('جرّب توسيع البحث: أزل مركزًا أو مدينة، أو ابحث باسم الأكاديمية.', 'Try broadening your search: remove a position or city, or search by academy name.'), action: <Button variant="secondary" icon={RotateCcw} onClick={reset}>{t('إعادة ضبط البحث', 'Reset search')}</Button> }}><span /></SigFrame>
            ) : (
              <ul className="grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-3">
                {results.map((p, i) => <li key={p.id} style={{ '--i': Math.min(i, 8) } as CSSProperties}><TalentTeaserCard player={p} index={i} /></li>)}
              </ul>
            )}
          </SigFrame>

          <div className="mt-6">
            <StageSection id="scout-adv" kicker={t('للكشّافين الموثّقين', 'For verified scouts')} title={t('بحث متقدم وعدسة الكشّاف', 'Advanced search & Scout Lens')} meaning={t('يشمل ملفات «للكشّافين فقط»، والمهارات والأدلة، والمقارنة والقوائم المختصرة — بموافقة الأسر.', 'Includes scouts-only profiles, skills and evidence, comparison and shortlists — with family consent.')}
              action={<Button size="sm" variant="secondary" icon={Telescope} onClick={() => switchRole('scout', '/scout/search')}>{t('الدخول ككشّاف', 'Sign in as scout')}</Button>}>
              <PrivacyTiers />
            </StageSection>
          </div>
        </section>
      </div>
    </div>
  )
}
