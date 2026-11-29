import { useState } from 'react'
import { Check, Inbox, ShieldCheck, UserRound, X, ExternalLink } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, Field, LinkButton, Tabs, Textarea } from '../../components/ui/primitives'
import { Callout, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'
import { useSwitchRole } from '../../components/layout/prototype'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { ContactRequest } from '../../lib/types'

type Filter = 'all' | ContactRequest['status']

export default function RequestsPage() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const acadId = sel.currentAcademyId(state)
  const all = state.contactRequests.filter((r) => sel.player(state, r.playerId)?.academyId === acadId)
  const [filter, setFilter] = useState<Filter>(() => (all.some((r) => r.status === 'pending_academy') ? 'pending_academy' : 'all'))
  const [decision, setDecision] = useState<{ id: string; approve: boolean } | null>(null)
  const [note, setNote] = useState('')
  const list = filter === 'all' ? all : all.filter((r) => r.status === filter)

  const purpose: Record<ContactRequest['purpose'], string> = {
    trial: t('دعوة لاختبار', 'Trial invitation'),
    visit: t('زيارة كشفية', 'Scouting visit'),
    partnership: t('شراكة مع الأكاديمية', 'Academy partnership'),
    tournament: t('دعوة لبطولة', 'Tournament invitation'),
  }
  const count = (s: ContactRequest['status']) => all.filter((r) => r.status === s).length

  const confirm = () => {
    if (!decision) return
    actions.decideContact(decision.id, 'academy', decision.approve, note.trim())
    toast({
      title: decision.approve ? t('تمت الموافقة وأُحيل الطلب لولي الأمر', 'Approved and forwarded to the guardian') : t('تم رفض الطلب', 'Request declined'),
      body: t('سُجّل القرار في سجل التدقيق.', 'The decision was recorded in the audit log.'),
      tone: decision.approve ? 'ok' : 'warn',
    })
    setDecision(null)
    setNote('')
  }

  return (
    <>
      <PageHeader
        title={t('طلبات تواصل الكشافين', 'Scout contact requests')}
        subtitle={t('تمر كل الطلبات عبر الأكاديمية ثم ولي الأمر قبل أي تواصل.', 'Every request passes through the academy and then the guardian before any contact.')}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('طلبات التواصل', 'Contact requests') }]}
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']} empty={<EmptyState icon={Inbox} title={t('لا توجد طلبات تواصل', 'No contact requests')} body={t('ستظهر هنا طلبات الأندية والكشافين الموثقين.', 'Requests from verified clubs and scouts will appear here.')} />}>
        <Callout tone="info" icon={ShieldCheck} title={t('سياسة حماية القاصرين', 'Minor safeguarding policy')}>
          {t('لا يحصل الكشافون أبدًا على بيانات التواصل الخاصة باللاعب أو ولي الأمر. بعد الموافقة يتم التنسيق عبر منسق الأكاديمية فقط، ويُسجل كل قرار في سجل التدقيق.', 'Scouts never receive the player’s or guardian’s private contact details. After approval, coordination happens only through the academy liaison, and every decision is recorded in the audit log.')}
        </Callout>

        <Card className="mt-6">
          <Tabs<Filter>
            label={t('تصفية الطلبات', 'Filter requests')}
            className="px-3 pt-2"
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: 'pending_academy', label: t('بانتظار الأكاديمية', 'Awaiting academy'), count: count('pending_academy') },
              { id: 'pending_guardian', label: t('بانتظار ولي الأمر', 'Awaiting guardian'), count: count('pending_guardian') },
              { id: 'approved', label: t('مقبولة', 'Approved'), count: count('approved') },
              { id: 'declined', label: t('مرفوضة', 'Declined'), count: count('declined') },
              { id: 'all', label: t('الكل', 'All'), count: all.length },
            ]}
          />
          <div className="space-y-4 p-4 sm:p-5">
            {list.length === 0 && <EmptyState compact icon={Inbox} title={t('لا توجد طلبات في هذه الحالة', 'No requests with this status')} />}
            {list.map((r) => {
              const p = sel.player(state, r.playerId)
              return (
                <article key={r.id} className="rounded-2xl border border-line p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar name={p?.name.en ?? '?'} hue={p?.hue} size={44} />
                      <div className="min-w-0">
                        <h2 className="text-[16px] font-extrabold">{tl(p?.name)}</h2>
                        <p className="text-[13px] text-ink-2">{p && tl(POSITION_LABEL[p.position])} · {tl(sel.team(state, p?.teamId)?.name)}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <Badge tone="info">{purpose[r.purpose]}</Badge>
                          <Badge tone="neutral">{tl(r.club)}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-1 sm:items-end">
                      <ContactStatusBadge status={r.status} />
                      <span className="text-[12px] text-ink-2">{d(r.createdAt)}</span>
                    </div>
                  </div>
                  <div className="mt-3 rounded-xl bg-canvas p-3 text-[14px]">
                    <p className="text-[12px] font-bold text-ink-2">{t('من', 'From')} {tl(r.scoutName)} — {tl(r.club)}</p>
                    <p className="mt-1">{r.message}</p>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer text-[13px] font-bold text-cyan-ink">{t('سجل الطلب', 'Request history')} ({r.history.length})</summary>
                    <div className="mt-3">
                      <Timeline items={r.history.map((h, i) => ({ id: `${r.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} />
                    </div>
                  </details>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.status === 'pending_academy' && (
                      <>
                        <Button icon={Check} onClick={() => setDecision({ id: r.id, approve: true })}>{t('موافقة وإحالة لولي الأمر', 'Approve & forward to guardian')}</Button>
                        <Button variant="secondary" icon={X} onClick={() => setDecision({ id: r.id, approve: false })}>{t('رفض', 'Decline')}</Button>
                      </>
                    )}
                    {r.status === 'pending_guardian' && (
                      <Button variant="secondary" iconEnd={ExternalLink} onClick={() => switchRole('guardian', '/guardian/activity')}>{t('بانتظار ولي الأمر — فتح كولي أمر', 'Awaiting guardian — open as guardian')}</Button>
                    )}
                    {r.status === 'approved' && <Badge tone="ok" icon={ShieldCheck}>{t('التنسيق عبر منسق الأكاديمية', 'Coordinated via academy liaison')}</Badge>}
                    {p && <LinkButton variant="ghost" icon={UserRound} to={`/academy/players/${p.id}`}>{t('ملف اللاعب', 'Player profile')}</LinkButton>}
                  </div>
                </article>
              )
            })}
          </div>
        </Card>
      </ScreenState>

      <Modal
        open={!!decision}
        onClose={() => setDecision(null)}
        size="sm"
        title={decision?.approve ? t('الموافقة على الطلب وإحالته؟', 'Approve and forward this request?') : t('رفض الطلب؟', 'Decline this request?')}
        description={decision?.approve ? t('سيتلقى ولي الأمر الطلب ليتخذ القرار النهائي.', 'The guardian will receive the request to make the final decision.') : t('سيُبلَّغ الكشّاف بالرفض دون مشاركة أي بيانات.', 'The scout will be notified without sharing any data.')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDecision(null)}>{t('إلغاء', 'Cancel')}</Button>
            <Button variant={decision?.approve ? 'primary' : 'danger'} onClick={confirm}>{decision?.approve ? t('تأكيد الموافقة', 'Confirm approval') : t('تأكيد الرفض', 'Confirm decline')}</Button>
          </>
        }
      >
        <Field label={t('ملاحظة (اختياري)', 'Note (optional)')} htmlFor="req-note" hint={t('تظهر في سجل الطلب', 'Shown in the request history')}>
          <Textarea id="req-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('مثال: يفضّل التنسيق بعد الاختبارات المدرسية', 'e.g. Prefer to coordinate after school exams')} />
        </Field>
      </Modal>
    </>
  )
}
