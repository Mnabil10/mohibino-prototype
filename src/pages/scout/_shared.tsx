import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, Bookmark, BookmarkCheck, Film, GitCompare, ListPlus, MessageSquareShare, NotebookPen, Plus, ScanSearch, Sparkles, Target } from 'lucide-react'
import { useI18n, l, type L } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { developmentLevel, evidenceFor, hash, potential } from '../../lib/experience'
import type { ContactRequest, Player } from '../../lib/types'
import { Button, Checkbox, Field, Input, IconButton, cn } from '../../components/ui/primitives'
import { Modal, useToast } from '../../components/ui/feedback'

/** Max players under the Scout Lens at once (one lens colour each). */
export const LENS_MAX = 3

/** Modal to add/remove a player from existing shortlists or create a new one. */
export function ShortlistModal({ player, open, onClose, onAdded }: { player?: Player; open: boolean; onClose: () => void; onAdded?: (p: Player) => void }) {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const [name, setName] = useState('')
  if (!player) return null
  const create = () => {
    const v = name.trim()
    if (!v) return
    actions.createShortlist(l(v, v), [player.id])
    toast({ title: t('تم إنشاء القائمة وإضافة اللاعب', 'Shortlist created and player added'), body: v })
    setName('')
    onAdded?.(player)
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('إضافة إلى قائمة مختصرة', 'Add to shortlist')}
      description={tl(player.name)}
      footer={<Button onClick={onClose}>{t('تم', 'Done')}</Button>}
    >
      <div className="space-y-3">
        {state.shortlists.length === 0 && <p className="text-[13.5px] text-ink-2">{t('لا توجد قوائم بعد — أنشئ واحدة أدناه.', 'No shortlists yet — create one below.')}</p>}
        {state.shortlists.map((sl) => (
          <div key={sl.id} className="rounded-xl border border-line p-3">
            <Checkbox
              checked={sl.playerIds.includes(player.id)}
              onChange={(on) => {
                actions.toggleShortlist(sl.id, player.id)
                toast({ title: on ? t('أضيف إلى القائمة', 'Added to shortlist') : t('أزيل من القائمة', 'Removed from shortlist'), body: tl(sl.name), tone: on ? 'ok' : 'info' })
                if (on) onAdded?.(player)
              }}
              label={tl(sl.name)}
              description={t(`${sl.playerIds.length} لاعبين`, `${sl.playerIds.length} players`)}
            />
          </div>
        ))}
        <div className="flex items-end gap-2 pt-2">
          <Field label={t('قائمة جديدة', 'New shortlist')} htmlFor="new-sl" className="flex-1">
            <Input id="new-sl" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('مثال: مدافعون تحت ١٧', 'e.g. U17 defenders')} onKeyDown={(e) => e.key === 'Enter' && create()} />
          </Field>
          <Button variant="dark" icon={Plus} onClick={create} disabled={!name.trim()}>{t('إنشاء', 'Create')}</Button>
        </div>
      </div>
    </Modal>
  )
}

/** Footer actions used on scout player cards. */
export function ScoutCardActions({ player, onShortlist }: { player: Player; onShortlist: (p: Player) => void }) {
  const { state } = useStore()
  const { t } = useI18n()
  const navigate = useNavigate()
  const addToLens = useLensToggle()
  const inCompare = state.compare.includes(player.id)
  const shortlisted = state.shortlists.some((s) => s.playerIds.includes(player.id))
  return (
    <div className="flex items-center gap-1.5">
      <Button
        size="sm"
        variant={inCompare ? 'dark' : 'secondary'}
        icon={GitCompare}
        aria-pressed={inCompare}
        onClick={() => {
          addToLens(player.id)
        }}
        className="flex-1"
      >
        {inCompare ? t('في المقارنة', 'Comparing') : t('قارن', 'Compare')}
      </Button>
      <IconButton size="sm" variant={shortlisted ? 'gold' : 'secondary'} label={t('إضافة إلى قائمة مختصرة', 'Add to shortlist')} icon={ListPlus} onClick={() => onShortlist(player)} />
      <IconButton size="sm" variant="secondary" label={t('طلب تواصل عبر الأكاديمية', 'Request contact via academy')} icon={MessageSquareShare} onClick={() => navigate(`/scout/contact/${player.id}`)} />
    </div>
  )
}

/** Toggles a player under the Scout Lens, replacing the oldest when the lens is full. */
export function useLensToggle() {
  const { state, actions } = useStore()
  const { t } = useI18n()
  const toast = useToast()
  return (id: string) => {
    if (!state.compare.includes(id) && state.compare.length >= LENS_MAX) {
      toast({ title: t('العدسة تتسع لـ ٣ لاعبين', 'The lens holds 3 players'), body: t('استبدلنا أقدم لاعب في المقارنة.', 'We replaced the oldest player in the comparison.'), tone: 'warn' })
      state.compare.slice(0, state.compare.length - LENS_MAX + 1).forEach((x) => actions.toggleCompare(x))
    }
    actions.toggleCompare(id)
  }
}

export function CompareTray() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const navigate = useNavigate()
  const players = state.compare.map((id) => state.players.find((p) => p.id === id)).filter((p): p is Player => !!p)
  if (!players.length) return null
  return (
    <div className="sticky bottom-28 z-30 mt-6 lg:bottom-4" role="region" aria-label={t('عدسة المقارنة', 'Comparison lens')}>
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-gold/40 bg-night/95 px-4 py-3 text-white shadow-[var(--shadow-pop)] backdrop-blur">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gold text-navy"><GitCompare className="size-[18px]" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold text-gold-ink">{t(`تحت العدسة · ${players.length} من ${LENS_MAX}`, `Under the lens · ${players.length} of ${LENS_MAX}`)}</p>
          <p className="truncate text-[13.5px] font-bold">{players.map((p) => tl(p.name)).join('، ')}</p>
        </div>
        <button type="button" onClick={actions.clearCompare} className={cn('rounded-lg px-2 py-1 text-[13px] font-bold text-white/70 hover:text-white')}>{t('مسح', 'Clear')}</button>
        <Button size="sm" variant="gold" onClick={() => navigate('/scout/compare')}>{t('افتح العدسة', 'Open the lens')}</Button>
      </div>
    </div>
  )
}

/* ---------------- Phase 5 additions (scouting depth) ---------------- */

export const PURPOSE_LABEL: Record<ContactRequest['purpose'], L> = {
  trial: { ar: 'دعوة لاختبار', en: 'Trial invitation' },
  visit: { ar: 'زيارة كشفية', en: 'Scouting visit' },
  partnership: { ar: 'شراكة مع الأكاديمية', en: 'Academy partnership' },
  tournament: { ar: 'دعوة لبطولة', en: 'Tournament invitation' },
}

/** Same "new this week" rule as discovery, so both screens agree. */
export const isNewProspect = (p: Player) => hash(p.id + 'wk') % 3 === 0

/** Evidence strength in one sentence-sized number (clips + assessments + notes). */
export function evidenceStrength(state: Parameters<typeof evidenceFor>[0], p: Player) {
  const ev = evidenceFor(state, p)
  return { ...ev, total: ev.clips.length + ev.evaluations.length + ev.notes.length }
}

/** Compact broadcast-style prospect card used on the Scout Lens home. */
export function ProspectMini({ player: p, onShortlist }: { player: Player; onShortlist: (p: Player) => void }) {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const addToLens = useLensToggle()
  const inLens = state.compare.includes(p.id)
  const watched = state.experience.watchlist.some((w) => w.playerId === p.id)
  const pot = potential(p)
  const lv = developmentLevel(p)
  const ev = evidenceStrength(state, p)
  const ageGroup = sel.team(state, p.teamId)?.ageGroup ?? '—'
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-surface transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong" aria-label={tl(p.name)}>
      <div className="relative h-20 overflow-hidden px-3.5 pt-3" style={{ background: `radial-gradient(ellipse 90% 140% at 0% 0%, hsl(${p.hue} 65% 34%), transparent 70%), linear-gradient(160deg, #0c2a57, #04102a)` }}>
        <div className="relative flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-night/70 px-2 py-0.5 text-[11px] font-extrabold text-white">{tl(POSITION_LABEL[p.position])}</span>
            <span className="rounded-md bg-night/70 px-2 py-0.5 font-en text-[11px] font-extrabold text-white/85">{ageGroup}</span>
            {isNewProspect(p) && <span className="inline-flex items-center gap-1 rounded-md bg-gold px-2 py-0.5 text-[11px] font-black text-navy"><Sparkles className="size-3" aria-hidden />{t('جديد', 'New')}</span>}
          </div>
          <button type="button" onClick={() => actions.toggleWatch(p.id)} aria-pressed={watched} aria-label={watched ? t(`إلغاء متابعة ${p.name.ar}`, `Stop watching ${p.name.en}`) : t(`تابع ${p.name.ar} مع تذكير`, `Watch ${p.name.en} with a reminder`)} className={cn('grid size-8 shrink-0 place-items-center rounded-lg transition-colors', watched ? 'bg-gold text-navy' : 'bg-night/60 text-white/80 hover:text-white')}>
            {watched ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          </button>
        </div>
        <span className="absolute -bottom-3 end-3 font-en text-[56px] font-black leading-none text-white/15 num" aria-hidden>{p.jersey}</span>
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <Link to={`/p/${p.id}`} className="rounded-lg"><h3 className="truncate text-[15px] font-extrabold group-hover:underline">{tl(p.name)}</h3></Link>
        <p className="truncate text-[12px] text-ink-2">{tl(sel.academy(state, p.academyId)?.short)} · {tl(p.city)}</p>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="text-[12px] font-extrabold text-emerald-ink">{tl(lv.level.name)}</p>
          <p className="text-[11px] text-ink-3">{t('الإمكانات', 'Potential')} <span className="font-black text-gold-ink num">{n(pot.potential)}</span></p>
        </div>
        <div className="relative mt-1.5 h-2 rounded-full bg-line" role="img" aria-label={t(`الحالي ${pot.current} والإمكانات ${pot.potential} من 100`, `Current ${pot.current}, potential ${pot.potential} of 100`)}>
          <div className="absolute inset-y-0 start-0 rounded-full bg-gold/30" style={{ width: `${pot.potential}%` }} />
          <div className="absolute inset-y-0 start-0 rounded-full bg-gold" style={{ width: `${pot.current}%` }} />
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-line bg-inset p-1.5 text-center" aria-label={t('قوة الأدلة', 'Evidence strength')}>
          <div><dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-ink-3"><Film className="size-3" aria-hidden />{t('لقطات', 'Clips')}</dt><dd className="text-[13px] font-black num">{n(ev.clips.length)}</dd></div>
          <div><dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-ink-3"><Target className="size-3" aria-hidden />{t('تقييمات', 'Assess.')}</dt><dd className="text-[13px] font-black num">{n(ev.evaluations.length)}</dd></div>
          <div><dt className="flex items-center justify-center gap-1 text-[10px] font-bold text-ink-3"><NotebookPen className="size-3" aria-hidden />{t('ملاحظات', 'Notes')}</dt><dd className="text-[13px] font-black num">{n(ev.notes.length)}</dd></div>
        </dl>
        <div className="mt-auto flex items-center gap-1.5 pt-3">
          <Button size="sm" variant={inLens ? 'gold' : 'secondary'} icon={inLens ? ScanSearch : GitCompare} aria-pressed={inLens} onClick={() => addToLens(p.id)} className="flex-1">
            {inLens ? t('تحت العدسة', 'In the lens') : t('ضع تحت العدسة', 'Add to lens')}
          </Button>
          <IconButton size="sm" variant="secondary" label={t('إضافة إلى قائمة مختصرة', 'Add to shortlist')} icon={ListPlus} onClick={() => onShortlist(p)} />
          <Link to={`/p/${p.id}`} aria-label={t(`افتح جواز موهبة ${p.name.ar}`, `Open ${p.name.en}'s Talent Passport`)} className="grid size-8 place-items-center rounded-lg border border-line bg-surface-2 text-ink hover:border-line-strong">
            <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  )
}
