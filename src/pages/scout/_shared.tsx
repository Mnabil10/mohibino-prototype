import { useState } from 'react'
import { useNavigate } from 'react-router'
import { GitCompare, ListPlus, MessageSquareShare, Plus } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Player } from '../../lib/types'
import { Button, Checkbox, Field, Input, IconButton, cn } from '../../components/ui/primitives'
import { Modal, useToast } from '../../components/ui/feedback'

/** Modal to add/remove a player from existing shortlists or create a new one. */
export function ShortlistModal({ player, open, onClose }: { player?: Player; open: boolean; onClose: () => void }) {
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
  const { state, actions } = useStore()
  const { t } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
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
          if (!inCompare && state.compare.length >= 4) toast({ title: t('الحد الأقصى ٤ لاعبين للمقارنة', 'Compare is limited to 4 players'), body: t('سيُستبدل أقدم لاعب في المقارنة.', 'The oldest player in the comparison will be replaced.'), tone: 'warn' })
          actions.toggleCompare(player.id)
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

export function CompareTray() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const navigate = useNavigate()
  const players = state.compare.map((id) => state.players.find((p) => p.id === id)).filter((p): p is Player => !!p)
  if (!players.length) return null
  return (
    <div className="sticky bottom-20 lg:bottom-4 z-30 mt-6">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 rounded-2xl bg-navy px-4 py-3 text-white shadow-[var(--shadow-pop)]">
        <GitCompare className="size-5 text-emerald" aria-hidden />
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-bold">
          {t('المقارنة:', 'Comparing:')} {players.map((p) => tl(p.name)).join('، ')}
        </p>
        <button type="button" onClick={actions.clearCompare} className={cn('text-[13px] font-bold text-white/70 hover:text-white')}>{t('مسح', 'Clear')}</button>
        <Button size="sm" onClick={() => navigate('/scout/compare')}>{t(`قارن (${players.length})`, `Compare (${players.length})`)}</Button>
      </div>
    </div>
  )
}
