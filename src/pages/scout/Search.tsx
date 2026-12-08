import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, BellRing, Bookmark, BookmarkCheck, Eye, Film, GitCompare, LayoutGrid, List, ListPlus, MessageSquareShare, NotebookPen, ScanSearch, SearchX, SlidersHorizontal, Sparkles, Target, X } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_LABEL, LEVELS, developmentLevel, evidenceFor, hash, potential, topSkills } from '../../lib/experience'
import type { Player, Position } from '../../lib/types'
import { Button, IconButton, MultiSelect, SearchInput, Select, Toggle, Field, cn } from '../../components/ui/primitives'
import { Drawer, Skeleton, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { CompareTray, ShortlistModal, useLensToggle } from './_shared'

type Sort = 'potential' | 'rating' | 'evidence' | 'youngest'
type Filters = {
  q: string
  positions: string[]
  ageGroups: string[]
  foot: string
  city: string
  academy: string
  minLevel: string
  hasEvidence: boolean
}

const POSITIONS: Position[] = ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST']
const EMPTY: Filters = { q: '', positions: [], ageGroups: [], foot: '', city: '', academy: '', minLevel: '', hasEvidence: false }
const SAVED_SEARCH: Filters = { ...EMPTY, positions: ['W', 'AM'], ageGroups: ['U15', 'U17'], hasEvidence: true }

/** Scout talent discovery — North Star #7 (part 1). Only consented, scout-visible players are ever listed. */
export default function ScoutSearch() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const toggleLens = useLensToggle()
  const [params] = useSearchParams()
  const initialPos = params.get('position')
  const [f, setF] = useState<Filters>({ ...EMPTY, positions: initialPos && POSITIONS.includes(initialPos as Position) ? [initialPos] : [] })
  const [sort, setSort] = useState<Sort>('potential')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [drawer, setDrawer] = useState(false)
  const [slPlayer, setSlPlayer] = useState<Player>()
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }))

  const pool = sel.discoverable(state)
  const ageGroupOf = (p: Player) => sel.team(state, p.teamId)?.ageGroup ?? '—'
  const academyOf = (p: Player) => sel.academy(state, p.academyId)
  const hasEvidence = (p: Player) => p.videoIds.length > 0 || evidenceFor(state, p).clips.length > 0
  const isNew = (p: Player) => hash(p.id + 'wk') % 3 === 0
  const cities = Array.from(new Map(pool.map((p) => [p.city.en, p.city])).values())
  const academies = state.academies.filter((a) => pool.some((p) => p.academyId === a.id))
  const ageGroups = Array.from(new Set(pool.map(ageGroupOf))).sort()

  const results = (() => {
    const q = f.q.trim().toLowerCase()
    const r = pool.filter((p) => {
      if (q && !p.name.ar.includes(f.q.trim()) && !p.name.en.toLowerCase().includes(q)) return false
      if (f.positions.length && !f.positions.includes(p.position)) return false
      if (f.ageGroups.length && !f.ageGroups.includes(ageGroupOf(p))) return false
      if (f.foot && p.foot !== f.foot) return false
      if (f.city && p.city.en !== f.city) return false
      if (f.academy && p.academyId !== f.academy) return false
      if (f.minLevel && developmentLevel(p).index < Number(f.minLevel)) return false
      if (f.hasEvidence && !hasEvidence(p)) return false
      return true
    })
    const key: Record<Sort, (p: Player) => number> = {
      potential: (p) => -potential(p).potential,
      rating: (p) => -developmentLevel(p).rating,
      evidence: (p) => -evidenceFor(state, p).count,
      youngest: (p) => p.age,
    }
    return r.sort((a, b) => key[sort](a) - key[sort](b))
  })()

  /* Active filters as removable chips + a plain-language summary */
  const chips: { id: string; label: string; clear: () => void }[] = [
    ...f.positions.map((p) => ({ id: `pos-${p}`, label: tl(POSITION_LABEL[p as Position]), clear: () => set('positions', f.positions.filter((x) => x !== p)) })),
    ...f.ageGroups.map((g) => ({ id: `age-${g}`, label: g, clear: () => set('ageGroups', f.ageGroups.filter((x) => x !== g)) })),
    ...(f.foot ? [{ id: 'foot', label: f.foot === 'left' ? t('القدم اليسرى', 'Left foot') : f.foot === 'right' ? t('القدم اليمنى', 'Right foot') : t('بالقدمين', 'Both feet'), clear: () => set('foot', '') }] : []),
    ...(f.city ? [{ id: 'city', label: tl(cities.find((c) => c.en === f.city)), clear: () => set('city', '') }] : []),
    ...(f.academy ? [{ id: 'academy', label: tl(academies.find((a) => a.id === f.academy)?.short), clear: () => set('academy', '') }] : []),
    ...(f.minLevel ? [{ id: 'level', label: t(`من «${LEVELS[Number(f.minLevel)].name.ar}»`, `${LEVELS[Number(f.minLevel)].name.en}+`), clear: () => set('minLevel', '') }] : []),
    ...(f.hasEvidence ? [{ id: 'ev', label: t('بأدلة فيديو موثّقة', 'Verified video evidence'), clear: () => set('hasEvidence', false) }] : []),
  ]
  const summary = [
    t(`${n(results.length)} موهبة`, `${results.length} ${results.length === 1 ? 'prospect' : 'prospects'}`),
    f.positions.length ? f.positions.map((p) => tl(POSITION_LABEL[p as Position])).join(t(' أو ', ' or ')) : null,
    f.ageGroups.length ? (f.ageGroups.length > 1 ? `${f.ageGroups[0]}–${f.ageGroups[f.ageGroups.length - 1]}` : f.ageGroups[0]) : null,
    f.hasEvidence ? t('بأدلة فيديو موثّقة', 'with verified video evidence') : null,
  ].filter(Boolean).join(' · ')

  const onShortlistAdded = (p: Player) => {
    if (state.experience.seenMoments.includes('first-shortlist')) return
    actions.markMomentSeen('first-shortlist')
    setSlPlayer(undefined)
    celebrate({
      id: 'first-shortlist',
      kind: 'shortlist',
      eyebrow: t('أول موهبة في قائمتك المختصرة', 'First prospect on your shortlist'),
      title: tl(p.name),
      body: t('سنُعلمك عند إضافة لقطات أو تقييمات جديدة له. أي تواصل يتم عبر الأكاديمية وبموافقة الأسرة.', 'We’ll let you know when new clips or assessments are added. Any contact goes through the academy with family consent.'),
      identity: { name: tl(p.name), jersey: p.jersey, hue: p.hue, caption: `${tl(POSITION_LABEL[p.position])} · ${ageGroupOf(p)} · ${tl(academyOf(p)?.short)}` },
      next: { label: t('افتح قوائمي المختصرة', 'Open my shortlists'), to: '/scout/shortlists' },
    })
  }

  const watch = (p: Player) => {
    const on = state.experience.watchlist.some((w) => w.playerId === p.id)
    actions.toggleWatch(p.id)
    toast(on ? { title: t('أُزيل من المتابعة', 'Removed from watchlist'), body: tl(p.name), tone: 'info' } : { title: t('أُضيف إلى المتابعة', 'Added to watchlist'), body: t(`سنذكّرك بمراجعته في ${d('2026-12-07')}`, `We’ll remind you to review him on ${d('2026-12-07')}`), tone: 'ok' })
  }

  const watchlist = state.experience.watchlist.map((w) => ({ w, p: sel.player(state, w.playerId) })).filter((x): x is { w: typeof x.w; p: Player } => !!x.p && pool.includes(x.p))
  const withEvidence = pool.filter(hasEvidence).length
  const newCount = pool.filter(isNew).length
  const levelOptions = LEVELS.map((lv, i) => ({ value: String(i), label: tl(lv.name) })).slice(1)

  const filters: ReactNode = (
    <div className="space-y-4">
      <MultiSelect label={t('المركز', 'Position')} options={POSITIONS.map((p) => ({ value: p, label: tl(POSITION_LABEL[p]) }))} value={f.positions} onChange={(v) => set('positions', v)} />
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-bold">{t('الفئة العمرية', 'Age group')}</legend>
        <div className="flex flex-wrap gap-1.5">
          {ageGroups.map((g) => {
            const on = f.ageGroups.includes(g)
            return (
              <button key={g} type="button" aria-pressed={on} onClick={() => set('ageGroups', on ? f.ageGroups.filter((x) => x !== g) : [...f.ageGroups, g])} className={cn('h-9 rounded-full border px-3.5 text-[13px] font-bold', on ? 'border-gold/60 bg-gold-soft text-gold-ink' : 'border-line bg-surface-2 text-ink-2 hover:border-line-strong')}>
                {g}
              </button>
            )
          })}
        </div>
      </fieldset>
      <Field label={t('أدنى مستوى تطور', 'Minimum development level')} htmlFor="f-level">
        <Select id="f-level" value={f.minLevel} onChange={(e) => set('minLevel', e.target.value)} options={[{ value: '', label: t('أي مستوى', 'Any level') }, ...levelOptions]} />
      </Field>
      <Field label={t('القدم المفضلة', 'Preferred foot')} htmlFor="f-foot">
        <Select id="f-foot" value={f.foot} onChange={(e) => set('foot', e.target.value)} options={[{ value: '', label: t('أي', 'Any') }, { value: 'right', label: t('اليمنى', 'Right') }, { value: 'left', label: t('اليسرى', 'Left') }, { value: 'both', label: t('كلتاهما', 'Both') }]} />
      </Field>
      <Field label={t('المدينة', 'City')} htmlFor="f-city">
        <Select id="f-city" value={f.city} onChange={(e) => set('city', e.target.value)} options={[{ value: '', label: t('كل المدن', 'All cities') }, ...cities.map((c) => ({ value: c.en, label: tl(c) }))]} />
      </Field>
      <Field label={t('الأكاديمية', 'Academy')} htmlFor="f-academy">
        <Select id="f-academy" value={f.academy} onChange={(e) => set('academy', e.target.value)} options={[{ value: '', label: t('كل الأكاديميات', 'All academies') }, ...academies.map((a) => ({ value: a.id, label: tl(a.name) }))]} />
      </Field>
      <Toggle checked={f.hasEvidence} onChange={(v) => set('hasEvidence', v)} label={t('بأدلة فيديو موثّقة', 'Verified video evidence')} description={t('لقطات اعتمدها المدرب أو ملخص منشور', 'Coach-approved clips or a published highlight')} />
      <Button variant="ghost" block onClick={() => setF(EMPTY)} disabled={chips.length === 0 && !f.q}>{t('مسح كل الفلاتر', 'Clear all filters')}</Button>
    </div>
  )

  return (
    <StageGate requiredRoles={['scout']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('عدسة الكشّاف · اكتشاف المواهب', 'Scout Lens · Talent discovery')}
          title={t('اكتشف الموهبة بالأدلة، لا بالانطباع', 'Discover talent on evidence, not impressions')}
          subtitle={t('تظهر فقط ملفات اللاعبين الذين منح أولياء أمورهم موافقة الظهور للكشّافين الموثّقين. أي تواصل يمر عبر الأكاديمية.', 'Only players whose guardians granted verified-scout visibility appear. All contact goes through the academy.')}
          objective={{
            label: t('بحثك المحفوظ', 'Your saved search'),
            title: t(`أجنحة وصنّاع لعب U15–U17 بأدلة موثّقة — ${n(newCount)} جدد هذا الأسبوع`, `Wingers & playmakers U15–U17 with verified evidence — ${newCount} new this week`),
            cta: <Button size="sm" variant="gold" icon={Target} onClick={() => setF(SAVED_SEARCH)}>{t('طبّق البحث', 'Apply search')}</Button>,
          }}
          stats={[
            { label: t('مواهب قابلة للاكتشاف', 'Discoverable prospects'), value: n(pool.length), hint: t('بموافقة الأسرة', 'With family consent') },
            { label: t('بأدلة فيديو', 'With video evidence'), value: n(withEvidence), hint: t('لقطات اعتمدها المدربون', 'Coach-approved clips') },
            { label: t('في قائمة المتابعة', 'On your watchlist'), value: n(watchlist.length), hint: t('مع تذكير للمتابعة', 'With follow-up reminders') },
            { label: t('تحت العدسة', 'Under the lens'), value: `${n(sel.comparePlayers(state).length)}/3`, hint: t('للمقارنة المباشرة', 'For side-by-side comparison') },
          ]}
        />

        {watchlist.length > 0 && status === 'ready' && (
          <section aria-labelledby="watch-h" className="panel p-4">
            <div className="mb-3 flex items-center gap-2">
              <BellRing className="size-4 text-gold" aria-hidden />
              <h2 id="watch-h" className="text-[15px] font-extrabold">{t('قائمة المتابعة', 'Watchlist')}</h2>
              <p className="text-[12px] text-ink-3">{t('مواهب تريد مراجعتها مرة أخرى', 'Prospects you want to revisit')}</p>
            </div>
            <ul className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
              {watchlist.map(({ w, p }) => (
                <li key={p.id} className="flex w-[240px] shrink-0 items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl font-en text-[16px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${p.hue} 65% 40%), hsl(${(p.hue + 40) % 360} 70% 18%))` }} aria-hidden>{p.jersey}</span>
                  <div className="min-w-0 flex-1">
                    <Link to={`/p/${p.id}`} className="block truncate text-[13.5px] font-extrabold hover:underline">{tl(p.name)}</Link>
                    <p className="truncate text-[11.5px] text-gold-ink">{t('تذكير:', 'Reminder:')} {d(w.remindOn)}</p>
                  </div>
                  <IconButton size="sm" label={t(`إلغاء متابعة ${p.name.ar}`, `Stop watching ${p.name.en}`)} icon={X} onClick={() => watch(p)} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:block" aria-label={t('الفلاتر', 'Filters')}>
            <div className="panel sticky top-[calc(var(--tb)+80px)] p-4">
              <h2 className="mb-1 flex items-center gap-2 text-[15px] font-extrabold"><SlidersHorizontal className="size-4 text-gold" aria-hidden />{t('فلاتر ذكية', 'Smart filters')}</h2>
              <p className="mb-4 text-[12px] text-ink-3">{t('تُحدَّث النتائج فورًا.', 'Results update instantly.')}</p>
              {filters}
            </div>
          </aside>

          <section className="min-w-0" aria-labelledby="feed-h">
            <h2 id="feed-h" className="sr-only">{t('خلاصة الاكتشاف', 'Discovery feed')}</h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <SearchInput className="flex-1" label={t('ابحث بالاسم', 'Search by name')} placeholder={t('ابحث باسم اللاعب…', 'Search player name…')} value={f.q} onChange={(v) => set('q', v)} />
              <div className="flex items-center gap-2">
                <Button variant="secondary" icon={SlidersHorizontal} className="lg:hidden" onClick={() => setDrawer(true)}>
                  {t('الفلاتر', 'Filters')} {chips.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-black text-navy num">{n(chips.length)}</span>}
                </Button>
                <div className="w-44">
                  <Select aria-label={t('الترتيب', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value as Sort)} options={[{ value: 'potential', label: t('الأعلى إمكانات', 'Highest potential') }, { value: 'rating', label: t('الأعلى تقييمًا للمركز', 'Top position rating') }, { value: 'evidence', label: t('الأقوى أدلة', 'Strongest evidence') }, { value: 'youngest', label: t('الأصغر سنًا', 'Youngest') }]} />
                </div>
                <div className="flex rounded-xl border border-line bg-surface p-0.5" role="group" aria-label={t('طريقة العرض', 'View')}>
                  {([['grid', LayoutGrid, t('بطاقات', 'Cards')], ['list', List, t('قائمة', 'List')]] as const).map(([v, Icon, label]) => (
                    <button key={v} type="button" aria-pressed={view === v} aria-label={label} onClick={() => setView(v)} className={cn('grid size-9 place-items-center rounded-lg', view === v ? 'bg-gold text-navy' : 'text-ink-2 hover:bg-surface-2')}>
                      <Icon className="size-4" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <p className="me-1 text-[13.5px] font-bold text-ink" aria-live="polite">{summary}</p>
              {chips.map((c) => (
                <button key={c.id} type="button" onClick={c.clear} className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold-soft px-2.5 py-1 text-[12px] font-bold text-gold-ink hover:border-gold" aria-label={t(`إزالة فلتر ${c.label}`, `Remove filter ${c.label}`)}>
                  {c.label} <X className="size-3" aria-hidden />
                </button>
              ))}
            </div>

            <SigFrame
              status={status === 'ready' && results.length === 0 ? 'empty' : status}
              className="mt-4"
              skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-80 rounded-[22px]" />)}</div>}
              empty={{
                icon: SearchX,
                title: status === 'empty' ? t('لا مواهب قابلة للاكتشاف بعد', 'No discoverable prospects yet') : t('لا توجد مواهب مطابقة', 'No matching prospects'),
                body: status === 'empty' ? t('تظهر المواهب هنا عندما تمنح الأسر موافقة الظهور للكشّافين. احفظ بحثك لنُعلمك فور توفرها.', 'Prospects appear here once families grant scout visibility. Save your search and we’ll notify you.') : t('وسّع الفئة العمرية أو أزل فلتر «الأدلة الموثّقة» لرؤية مواهب أكثر.', 'Widen the age group or remove the “verified evidence” filter to see more prospects.'),
                action: <Button variant="secondary" onClick={() => setF(EMPTY)}>{t('مسح الفلاتر', 'Clear filters')}</Button>,
              }}
            >
              {view === 'grid' ? (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 stagger">
                  {results.map((p, i) => (
                    <li key={p.id} style={{ '--i': Math.min(i, 8) } as CSSProperties}>
                      <ProspectCard
                        player={p}
                        ageGroup={ageGroupOf(p)}
                        academyShort={tl(academyOf(p)?.short)}
                        isNew={isNew(p)}
                        inLens={state.compare.includes(p.id)}
                        watched={state.experience.watchlist.some((w) => w.playerId === p.id)}
                        shortlisted={state.shortlists.some((s) => s.playerIds.includes(p.id))}
                        onLens={() => toggleLens(p.id)}
                        onShortlist={() => setSlPlayer(p)}
                        onWatch={() => watch(p)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="panel divide-y divide-line">
                  {results.map((p) => {
                    const pot = potential(p)
                    const ev = evidenceFor(state, p)
                    const inLens = state.compare.includes(p.id)
                    return (
                      <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                        <Link to={`/p/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl">
                          <span className="grid size-11 shrink-0 place-items-center rounded-xl font-en text-[17px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${p.hue} 65% 40%), hsl(${(p.hue + 40) % 360} 70% 18%))` }} aria-hidden>{p.jersey}</span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-2 truncate text-[15px] font-extrabold">{tl(p.name)}{isNew(p) && <span className="rounded-full bg-gold px-1.5 text-[10px] font-black text-navy">{t('جديد', 'New')}</span>}</span>
                            <span className="block truncate text-[12.5px] text-ink-2">{tl(POSITION_LABEL[p.position])} · {ageGroupOf(p)} · {tl(academyOf(p)?.short)}</span>
                          </span>
                        </Link>
                        <dl className="flex gap-5 text-center text-[12px]">
                          <div><dt className="text-ink-3">{t('الحالي', 'Current')}</dt><dd className="text-[14px] font-black num">{n(pot.current)}</dd></div>
                          <div><dt className="text-ink-3">{t('الإمكانات', 'Potential')}</dt><dd className="text-[14px] font-black num text-gold-ink">{n(pot.potential)}</dd></div>
                          <div><dt className="text-ink-3">{t('الأدلة', 'Evidence')}</dt><dd className="text-[14px] font-black num">{n(ev.count)}</dd></div>
                        </dl>
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant={inLens ? 'gold' : 'secondary'} icon={GitCompare} aria-pressed={inLens} onClick={() => toggleLens(p.id)}>{inLens ? t('تحت العدسة', 'In lens') : t('العدسة', 'Lens')}</Button>
                          <IconButton size="sm" variant="secondary" label={t('إضافة إلى قائمة مختصرة', 'Add to shortlist')} icon={ListPlus} onClick={() => setSlPlayer(p)} />
                          <Link to={`/scout/contact/${p.id}`} aria-label={t(`طلب تواصل بشأن ${p.name.ar} عبر الأكاديمية`, `Request contact about ${p.name.en} via the academy`)} title={t('طلب تواصل عبر الأكاديمية', 'Request contact via academy')} className="grid size-8 place-items-center rounded-lg border border-line bg-surface-2 text-ink hover:border-line-strong">
                            <MessageSquareShare className="size-4" aria-hidden />
                          </Link>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </SigFrame>
            <CompareTray />
          </section>
        </div>
      </div>

      <Drawer open={drawer} onClose={() => setDrawer(false)} title={t('فلاتر ذكية', 'Smart filters')} footer={<Button block onClick={() => setDrawer(false)}>{t(`عرض ${results.length} موهبة`, `Show ${results.length} prospects`)}</Button>}>
        {filters}
      </Drawer>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} onAdded={onShortlistAdded} />
    </StageGate>
  )
}

/* ---------------- Broadcast-style scouting card ---------------- */

function ProspectCard({ player: p, ageGroup, academyShort, isNew, inLens, watched, shortlisted, onLens, onShortlist, onWatch }: {
  player: Player
  ageGroup: string
  academyShort: string
  isNew: boolean
  inLens: boolean
  watched: boolean
  shortlisted: boolean
  onLens: () => void
  onShortlist: () => void
  onWatch: () => void
}) {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const pot = potential(p)
  const lv = developmentLevel(p)
  const ev = evidenceFor(state, p)
  const skills = topSkills(p)
  return (
    <article className={cn('group relative flex h-full flex-col overflow-hidden rounded-[22px] border bg-surface transition-[border-color,transform] duration-200 hover:-translate-y-0.5', inLens ? 'border-gold/60' : 'border-line hover:border-line-strong')} aria-label={tl(p.name)}>
      {/* Broadcast band */}
      <div className="relative h-24 overflow-hidden px-4 pt-3" style={{ background: `radial-gradient(ellipse 90% 140% at 0% 0%, hsl(${p.hue} 65% 34%), transparent 70%), linear-gradient(160deg, #0c2a57, #04102a)` }}>
        <svg viewBox="0 0 200 60" className="absolute inset-0 h-full w-full opacity-[0.14]" preserveAspectRatio="none" aria-hidden>
          <line x1="100" y1="0" x2="100" y2="60" stroke="white" strokeWidth="0.8" />
          <circle cx="100" cy="60" r="22" fill="none" stroke="white" strokeWidth="0.8" />
        </svg>
        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-night/70 px-2 py-0.5 text-[11px] font-extrabold text-white">{tl(POSITION_LABEL[p.position])}</span>
            <span className="rounded-md bg-night/70 px-2 py-0.5 font-en text-[11px] font-extrabold text-white/85">{ageGroup}</span>
            {isNew && <span className="inline-flex items-center gap-1 rounded-md bg-gold px-2 py-0.5 text-[11px] font-black text-navy"><Sparkles className="size-3" aria-hidden />{t('جديد هذا الأسبوع', 'New this week')}</span>}
          </div>
          <button type="button" onClick={onWatch} aria-pressed={watched} aria-label={watched ? t(`إلغاء متابعة ${p.name.ar}`, `Stop watching ${p.name.en}`) : t(`تابع ${p.name.ar} مع تذكير`, `Watch ${p.name.en} with a reminder`)} title={watched ? t('في قائمة المتابعة', 'On your watchlist') : t('تابع مع تذكير', 'Watch with reminder')} className={cn('grid size-8 shrink-0 place-items-center rounded-lg transition-colors', watched ? 'bg-gold text-navy' : 'bg-night/60 text-white/80 hover:text-white')}>
            {watched ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          </button>
        </div>
        <span className="absolute -bottom-3 end-3 font-en text-[64px] font-black leading-none text-white/15 num" aria-hidden>{p.jersey}</span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <Link to={`/p/${p.id}`} className="rounded-lg">
          <h3 className="truncate text-[16px] font-extrabold group-hover:underline">{tl(p.name)}</h3>
        </Link>
        <p className="truncate text-[12px] text-ink-2">{academyShort} · {tl(p.city)} · {p.foot === 'left' ? t('يسرى', 'Left foot') : p.foot === 'right' ? t('يمنى', 'Right foot') : t('بالقدمين', 'Both feet')}</p>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <p className="text-[12.5px] font-extrabold text-emerald-ink">{tl(lv.level.name)}</p>
          <p className="text-[11.5px] text-ink-3">{t('تقييم المركز', 'Position rating')} <span className="font-black text-ink num">{n(lv.rating)}</span></p>
        </div>

        {/* Current vs potential */}
        <div className="mt-2">
          <div className="relative h-2.5 rounded-full bg-line" role="img" aria-label={t(`الحالي ${pot.current} والإمكانات ${pot.potential} من 100`, `Current ${pot.current}, potential ${pot.potential} of 100`)}>
            <div className="absolute inset-y-0 start-0 rounded-full bg-gold/30" style={{ width: `${pot.potential}%` }} />
            <div className="sweep absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-gold to-[#ffd666] rtl:bg-gradient-to-l" style={{ width: `${pot.current}%` }} />
          </div>
          <div className="mt-1 flex justify-between text-[11px] font-bold text-ink-3">
            <span>{t('الحالي', 'Current')} <span className="text-ink num">{n(pot.current)}</span></span>
            <span>{t('الإمكانات', 'Potential')} <span className="text-gold-ink num">{n(pot.potential)}</span></span>
          </div>
        </div>

        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t('أبرز المهارات', 'Top skills')}>
          {skills.map((k) => (
            <li key={k} className="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[11.5px] font-bold">
              {tl(ATTR_LABEL[k])} <span className="num text-cyan-ink">{n(p.attributes[k])}</span>
            </li>
          ))}
        </ul>

        <dl className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-inset p-2 text-center" aria-label={t('قوة الأدلة', 'Evidence strength')}>
          <div><dt className="flex items-center justify-center gap-1 text-[10.5px] font-bold text-ink-3"><Film className="size-3" aria-hidden />{t('لقطات', 'Clips')}</dt><dd className="text-[14px] font-black num">{n(ev.clips.length)}</dd></div>
          <div><dt className="flex items-center justify-center gap-1 text-[10.5px] font-bold text-ink-3"><Target className="size-3" aria-hidden />{t('تقييمات', 'Assess.')}</dt><dd className="text-[14px] font-black num">{n(ev.evaluations.length)}</dd></div>
          <div><dt className="flex items-center justify-center gap-1 text-[10.5px] font-bold text-ink-3"><NotebookPen className="size-3" aria-hidden />{t('ملاحظات', 'Notes')}</dt><dd className="text-[14px] font-black num">{n(ev.notes.length)}</dd></div>
        </dl>

        <div className="mt-auto flex items-center gap-1.5 pt-4">
          <Button size="sm" variant={inLens ? 'gold' : 'secondary'} icon={inLens ? ScanSearch : GitCompare} aria-pressed={inLens} onClick={onLens} className="flex-1">
            {inLens ? t('تحت العدسة', 'In the lens') : t('ضع تحت العدسة', 'Add to lens')}
          </Button>
          <IconButton size="sm" variant={shortlisted ? 'gold' : 'secondary'} label={t('إضافة إلى قائمة مختصرة', 'Add to shortlist')} icon={ListPlus} onClick={onShortlist} />
          <Link to={`/scout/contact/${p.id}`} aria-label={t(`طلب تواصل بشأن ${p.name.ar} عبر الأكاديمية`, `Request contact about ${p.name.en} via the academy`)} title={t('طلب تواصل عبر الأكاديمية', 'Request contact via academy')} className="grid size-8 place-items-center rounded-lg border border-line bg-surface-2 text-ink hover:border-line-strong">
            <MessageSquareShare className="size-4" aria-hidden />
          </Link>
        </div>
        <Link to={`/p/${p.id}`} className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[12.5px] font-extrabold text-gold-ink hover:underline">
          <Eye className="size-3.5" aria-hidden />{t('افتح جواز الموهبة', 'Open Talent Passport')} <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-hidden />
        </Link>
      </div>
    </article>
  )
}
