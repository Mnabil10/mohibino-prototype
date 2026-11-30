import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GitCompare, ListPlus, MessageSquareShare, Plus } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Player } from '../../lib/types'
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
