import { useState } from 'react'
import { Link } from 'react-router'
import { ListChecks, Plus, Trash2 } from 'lucide-react'
import { useI18n, l } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Button, Card, Field, IconButton, Input } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'

export default function Shortlists() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [creating, setCreating] = useState(false)
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [toDelete, setToDelete] = useState<string>()
  const del = state.shortlists.find((s) => s.id === toDelete)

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

  const emptyNode = <EmptyState icon={ListChecks} title={t('لا توجد قوائم مختصرة', 'No shortlists yet')} body={t('أنشئ قائمة لتنظيم المواهب التي تتابعها.', 'Create a list to organise the talent you follow.')} action={<Button icon={Plus} onClick={() => setCreating(true)}>{t('قائمة جديدة', 'New shortlist')}</Button>} />

  return (
    <>
      <PageHeader
        title={t('القوائم المختصرة', 'Shortlists')}
        subtitle={t('قوائم خاصة بحسابك فقط — لا يراها اللاعب أو الأكاديمية.', 'Private to your account — not visible to players or academies.')}
        crumbs={[{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('القوائم المختصرة', 'Shortlists') }]}
        actions={<Button icon={Plus} onClick={() => setCreating(true)}>{t('قائمة جديدة', 'New shortlist')}</Button>}
      />
      <ScreenState requiredRoles={['scout']} empty={emptyNode}>
        {state.shortlists.length === 0 ? (
          <Card>{emptyNode}</Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {state.shortlists.map((s) => {
              const ps = s.playerIds.map((id) => state.players.find((p) => p.id === id)).filter((p) => !!p)
              return (
                <Card key={s.id} as="article" className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/scout/shortlists/${s.id}`} className="min-w-0 hover:underline">
                      <h2 className="truncate text-[16px] font-extrabold">{tl(s.name)}</h2>
                    </Link>
                    <IconButton size="sm" label={t(`حذف ${tl(s.name)}`, `Delete ${tl(s.name)}`)} icon={Trash2} onClick={() => setToDelete(s.id)} />
                  </div>
                  <p className="mt-1 min-h-10 text-[13px] text-ink-2">{tl(s.description) || t('بدون وصف', 'No description')}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="flex -space-x-2 rtl:space-x-reverse">
                      {ps.slice(0, 5).map((p) => <Avatar key={p.id} name={p.name.en} hue={p.hue} size={32} ring />)}
                      {ps.length === 0 && <span className="text-[12.5px] text-ink-2">{t('فارغة', 'Empty')}</span>}
                    </span>
                    <span className="text-[13px] font-bold num">{t(`${ps.length} لاعبين`, `${ps.length} players`)}</span>
                  </div>
                  <p className="mt-3 text-[12px] text-ink-2">{t('أنشئت', 'Created')} {d(s.createdAt)}</p>
                  <Link to={`/scout/shortlists/${s.id}`} className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-line text-sm font-bold text-ink hover:bg-surface-2">{t('فتح القائمة', 'Open shortlist')}</Link>
                </Card>
              )
            })}
          </div>
        )}
      </ScreenState>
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
    </>
  )
}
