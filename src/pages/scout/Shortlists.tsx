import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ListChecks, Plus, Trash2 } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { potential } from '../../lib/experience'
import { Button, Field, IconButton, Input } from '../../components/ui/primitives'
import { ConfirmDialog, Modal, Skeleton, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, useSigStatus } from '../../components/signature/core'
import { evidenceStrength } from './_shared'

export default function Shortlists() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [creating, setCreating] = useState(false)
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [toDelete, setToDelete] = useState<string>()
  const del = state.shortlists.find((s) => s.id === toDelete)
  const visible = new Set(sel.discoverable(state).map((p) => p.id))
  const totalPlayers = new Set(state.shortlists.flatMap((s) => s.playerIds)).size

  const create = () => {
    if (!nameAr.trim() && !nameEn.trim()) return
    const ar = nameAr.trim() || nameEn.trim()
    const en = nameEn.trim() || nameAr.trim()
    actions.createShortlist(l(ar, en))
    toast({ title: t('تم إنشاء القائمة', 'Shortlist created'), body: t(ar, en) })
    setNameAr('')
    setNameEn('')
    setCreating(false)
  }

  const empty = {
    icon: ListChecks,
    title: t('أنشئ أول قائمة مختصرة', 'Create your first shortlist'),
    body: t('القائمة تجمع المواهب التي تريد مقارنتها ومتابعتها — مثل «أجنحة لبرنامج الاختبارات الشتوي». لا يراها أحد غيرك.', 'A shortlist gathers prospects you want to compare and follow — e.g. “wingers for the winter trials”. Only you can see it.'),
    action: <Button icon={Plus} onClick={() => setCreating(true)}>{t('قائمة جديدة', 'New shortlist')}</Button>,
  }

  return (
    <StageGate requiredRoles={['scout']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('عدسة الكشّاف · القوائم المختصرة', 'Scout Lens · Shortlists')}
          title={t('قوائمك المختصرة', 'Your shortlists')}
          subtitle={t('قوائم خاصة بحسابك — لا يراها اللاعب ولا الأكاديمية. افتح أي قائمة لمقارنة لاعبيها تحت العدسة.', 'Private to your account — never visible to players or academies. Open a list to compare its players under the lens.')}
          stats={[
            { label: t('القوائم', 'Lists'), value: n(state.shortlists.length) },
            { label: t('لاعبون مختلفون', 'Distinct players'), value: n(totalPlayers), hint: t('عبر كل القوائم', 'across all lists') },
          ]}
          actions={<Button icon={Plus} onClick={() => setCreating(true)}>{t('قائمة جديدة', 'New shortlist')}</Button>}
        />

        <SigFrame status={state.shortlists.length === 0 && status === 'ready' ? 'empty' : status} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-56" />)}</div>} empty={empty}>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {state.shortlists.map((s) => {
              const ps = s.playerIds.map((id) => state.players.find((p) => p.id === id)).filter((p) => !!p)
              const avgPot = ps.length ? Math.round(ps.reduce((a, p) => a + potential(p).potential, 0) / ps.length) : 0
              const evidence = ps.reduce((a, p) => a + evidenceStrength(state, p).total, 0)
              const hidden = ps.filter((p) => !visible.has(p.id)).length
              return (
                <li key={s.id} className="panel flex flex-col p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/scout/shortlists/${s.id}`} className="min-w-0 hover:underline">
                      <h2 className="truncate text-[16px] font-extrabold">{tl(s.name)}</h2>
                    </Link>
                    <IconButton size="sm" label={t(`حذف ${tl(s.name)}`, `Delete ${tl(s.name)}`)} icon={Trash2} onClick={() => setToDelete(s.id)} />
                  </div>
                  <p className="mt-1 min-h-10 text-[12.5px] text-ink-2">{tl(s.description) || t('بدون وصف', 'No description')}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t('اللاعبون', 'Players')}>
                    {ps.slice(0, 6).map((p) => (
                      <li key={p.id} className="grid size-9 place-items-center rounded-xl font-en text-[13px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${p.hue} 65% 40%), hsl(${(p.hue + 40) % 360} 70% 18%))` }} title={tl(p.name)}>
                        <span aria-hidden>{p.jersey}</span><span className="sr-only">{tl(p.name)}</span>
                      </li>
                    ))}
                    {ps.length === 0 && <li className="text-[12.5px] text-ink-3">{t('فارغة — أضف لاعبين من الاكتشاف', 'Empty — add players from discovery')}</li>}
                  </ul>
                  <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-line bg-inset p-2 text-center">
                    <div><dt className="text-[10.5px] font-bold text-ink-3">{t('لاعبون', 'Players')}</dt><dd className="text-[15px] font-black num">{n(ps.length)}</dd></div>
                    <div><dt className="text-[10.5px] font-bold text-ink-3">{t('متوسط الإمكانات', 'Avg potential')}</dt><dd className="text-[15px] font-black text-gold-ink num">{ps.length ? n(avgPot) : '—'}</dd></div>
                    <div><dt className="text-[10.5px] font-bold text-ink-3">{t('أدلة', 'Evidence')}</dt><dd className="text-[15px] font-black num">{n(evidence)}</dd></div>
                  </dl>
                  {hidden > 0 && <p className="mt-2 text-[11.5px] font-bold text-warning-ink">{t(`${n(hidden)} لاعب لم يعد ظاهرًا للكشّافين — لن تُعرض بياناته.`, `${n(hidden)} player is no longer visible to scouts — their data stays hidden.`)}</p>}
                  <p className="mt-3 text-[11.5px] text-ink-3">{t('أنشئت', 'Created')} {d(s.createdAt)}</p>
                  <Link to={`/scout/shortlists/${s.id}`} className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 text-sm font-bold text-ink hover:border-line-strong">
                    {t('افتح القائمة', 'Open shortlist')} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        </SigFrame>
      </div>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title={t('قائمة مختصرة جديدة', 'New shortlist')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreating(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={create} disabled={!nameAr.trim() && !nameEn.trim()}>{t('إنشاء', 'Create')}</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t('الاسم بالعربية', 'Name (Arabic)')} htmlFor="sl-ar"><Input id="sl-ar" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} placeholder="مدافعون تحت ١٧" /></Field>
          <Field label={t('الاسم بالإنجليزية', 'Name (English)')} htmlFor="sl-en"><Input id="sl-en" dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} placeholder="U17 defenders" /></Field>
        </div>
      </Modal>
      <ConfirmDialog
        open={!!del}
        onClose={() => setToDelete(undefined)}
        onConfirm={() => {
          if (!del) return
          actions.deleteShortlist(del.id)
          toast({ title: t('تم حذف القائمة', 'Shortlist deleted'), body: tl(del.name), tone: 'info' })
        }}
        title={t('حذف القائمة المختصرة؟', 'Delete shortlist?')}
        body={t('سيتم حذف القائمة وملاحظاتها. لن يتأثر اللاعبون أو ملفاتهم.', 'The list and its notes will be removed. Players and their profiles are not affected.')}
        confirmLabel={t('حذف', 'Delete')}
        tone="danger"
      />
    </StageGate>
  )
}
