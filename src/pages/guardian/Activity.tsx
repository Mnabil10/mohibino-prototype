import { useState } from 'react'
import { Activity, CheckCircle2, MessageSquareShare, NotebookPen, PlaySquare, ShieldCheck, XCircle } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, Field, Tabs, Textarea } from '../../components/ui/primitives'
import { Callout, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { ContactRequest } from '../../lib/types'

export default function GuardianActivityPage() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const children = sel.myChildren(state)
  const ids = children.map((c) => c.id)
  const names = children.map((c) => c.name.en)
  const requests = state.contactRequests.filter((r) => ids.includes(r.playerId))
  const pending = requests.filter((r) => r.status === 'pending_guardian')
  const decided = requests.filter((r) => r.status === 'approved' || r.status === 'declined')
  const atAcademy = requests.filter((r) => r.status === 'pending_academy')
  const [tab, setTab] = useState<'requests' | 'activity'>('requests')
  const [decision, setDecision] = useState<{ id: string; approve: boolean } | null>(null)
  const [note, setNote] = useState('')

  const purposeLabel: Record<ContactRequest['purpose'], string> = {
    trial: t('دعوة لاختبار', 'Trial invitation'),
    visit: t('زيارة كشفية', 'Scouting visit'),
    partnership: t('شراكة أكاديمية', 'Academy partnership'),
    tournament: t('دعوة لبطولة', 'Tournament invitation'),
  }

  type FeedItem = { id: string; at: string; title: string; meta: string; tone: 'info' | 'ok' | 'warn' | 'err' }
  const feed: FeedItem[] = [
    ...state.videos
      .filter((v) => v.status === 'published' && v.attachedPlayerIds.some((p) => ids.includes(p)))
      .map((v) => ({ id: v.id, at: v.publishedAt ?? v.date, title: t(`نُشر ملخص: ${v.highlightTitle?.ar ?? v.title.ar}`, `Highlight published: ${v.highlightTitle?.en ?? v.title.en}`), meta: v.attachedPlayerIds.filter((p) => ids.includes(p)).map((p) => tl(sel.player(state, p)?.name)).join('، '), tone: 'ok' as const })),
    ...state.coachNotes
      .filter((c) => ids.includes(c.playerId))
      .map((c) => ({ id: c.id, at: c.date, title: t('ملاحظة جديدة من المدرب', 'New coach note'), meta: `${tl(sel.player(state, c.playerId)?.name)} · ${tl(c.author)} · ${'★'.repeat(c.rating)}`, tone: 'info' as const })),
    ...state.audit
      .filter((a) => names.includes(a.target.en))
      .map((a) => ({ id: a.id, at: a.at, title: tl(a.action), meta: `${tl(a.target)} · ${tl(a.actor)}`, tone: (a.category === 'consent' ? 'ok' : 'info') as 'ok' | 'info' })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  const submit = () => {
    if (!decision) return
    actions.decideContact(decision.id, 'guardian', decision.approve, note.trim())
    toast({
      title: decision.approve ? t('تمت الموافقة على الطلب', 'Request approved') : t('تم رفض الطلب', 'Request declined'),
      body: decision.approve ? t('سينسّق منسق الأكاديمية الموعد مع الكشّاف. لن تُشارك بياناتك.', 'The academy liaison will coordinate with the scout. Your details are not shared.') : t('تم إبلاغ الكشّاف عبر الأكاديمية.', 'The scout was informed via the academy.'),
      tone: decision.approve ? 'ok' : 'warn',
    })
    setDecision(null)
    setNote('')
  }

  const RequestCard = ({ r, actionable }: { r: ContactRequest; actionable?: boolean }) => {
    const child = sel.player(state, r.playerId)
    return (
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <Avatar name={child?.name.en ?? ''} hue={child?.hue} size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-extrabold">{tl(r.club)}</p>
            <p className="text-[13px] text-ink-2">{tl(r.scoutName)} · {t('بخصوص', 'about')} {tl(child?.name)} · {d(r.createdAt)}</p>
          </div>
          <ContactStatusBadge status={r.status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2"><Badge tone="info">{purposeLabel[r.purpose]}</Badge><Badge tone="ok" icon={ShieldCheck}>{t('كشّاف موثّق', 'Verified scout')}</Badge></div>
        <blockquote className="mt-3 rounded-xl bg-canvas p-3 text-[14px]">“{r.message}”</blockquote>
        <div className="mt-4"><Timeline items={r.history.map((h, i) => ({ id: `${r.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} /></div>
        {actionable && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={XCircle} onClick={() => setDecision({ id: r.id, approve: false })}>{t('اعتذار', 'Decline')}</Button>
            <Button icon={CheckCircle2} onClick={() => setDecision({ id: r.id, approve: true })}>{t('موافقة', 'Approve')}</Button>
          </div>
        )}
      </Card>
    )
  }

  return (
    <>
      <PageHeader title={t('النشاط وطلبات الكشافين', 'Activity & scout requests')} subtitle={t('كل ما يحدث في ملفات أبنائك، وكل طلب تواصل يحتاج موافقتك.', 'Everything happening on your children’s profiles, and every contact request that needs your approval.')} crumbs={[{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('النشاط', 'Activity') }]} />
      <ScreenState requiredRoles={['guardian']}>
        <Callout tone="ok" icon={ShieldCheck} title={t('بياناتك محمية', 'Your details are protected')}>
          {t('لا يحصل الكشّاف أبدًا على رقم هاتفك أو بيانات ابنك الخاصة. عند الموافقة ينسّق منسق الأكاديمية كل شيء.', 'The scout never receives your phone number or your child’s private details. When you approve, the academy liaison coordinates everything.')}
        </Callout>
        <Tabs
          className="mt-6"
          label={t('أقسام النشاط', 'Activity sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'requests', label: t('طلبات التواصل', 'Contact requests'), count: pending.length },
            { id: 'activity', label: t('سجل النشاط', 'Activity feed'), count: feed.length },
          ]}
        />
        <div className="mt-6">
          {tab === 'requests' ? (
            <div className="space-y-6">
              <section aria-label={t('بانتظار قرارك', 'Waiting for your decision')} className="space-y-3">
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><MessageSquareShare className="size-5 text-warning" aria-hidden /> {t('بانتظار قرارك', 'Waiting for your decision')}</h2>
                {pending.length === 0 ? (
                  <Card><EmptyState compact icon={MessageSquareShare} title={t('لا توجد طلبات بانتظارك', 'No requests waiting for you')} body={t('تصلك الطلبات بعد أن تراجعها الأكاديمية وتوافق عليها.', 'Requests reach you after the academy reviews and approves them.')} /></Card>
                ) : (
                  pending.map((r) => <RequestCard key={r.id} r={r} actionable />)
                )}
              </section>
              {atAcademy.length > 0 && (
                <section aria-label={t('قيد مراجعة الأكاديمية', 'Under academy review')} className="space-y-3">
                  <h2 className="text-[15px] font-extrabold">{t('قيد مراجعة الأكاديمية', 'Under academy review')}</h2>
                  {atAcademy.map((r) => <RequestCard key={r.id} r={r} />)}
                </section>
              )}
              {decided.length > 0 && (
                <section aria-label={t('السجل', 'History')} className="space-y-3">
                  <h2 className="text-[15px] font-extrabold">{t('السجل', 'History')}</h2>
                  {decided.map((r) => <RequestCard key={r.id} r={r} />)}
                </section>
              )}
            </div>
          ) : (
            <Card>
              <CardHeader title={t('سجل النشاط', 'Activity feed')} icon={Activity} />
              <div className="px-5 pb-5">
                {feed.length === 0 ? (
                  <EmptyState compact icon={Activity} title={t('لا يوجد نشاط بعد', 'No activity yet')} />
                ) : (
                  <Timeline items={feed.map((f) => ({ id: f.id, title: f.title, meta: `${f.meta} · ${d(f.at)}`, tone: f.tone }))} />
                )}
                <div className="mt-4 flex flex-wrap gap-3 text-[12.5px] text-ink-2">
                  <span className="inline-flex items-center gap-1"><PlaySquare className="size-4" aria-hidden /> {t('ملخصات', 'Highlights')}</span>
                  <span className="inline-flex items-center gap-1"><NotebookPen className="size-4" aria-hidden /> {t('ملاحظات المدرب', 'Coach notes')}</span>
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="size-4" aria-hidden /> {t('الموافقات', 'Consents')}</span>
                </div>
              </div>
            </Card>
          )}
        </div>

        <Modal
          open={!!decision}
          onClose={() => setDecision(null)}
          size="sm"
          title={decision?.approve ? t('الموافقة على طلب التواصل', 'Approve contact request') : t('الاعتذار عن طلب التواصل', 'Decline contact request')}
          description={decision?.approve ? t('سينسق منسق الأكاديمية الموعد ويحضر ولي الأمر. لن تُشارك أرقامك.', 'The academy liaison will arrange the meeting with a guardian present. Your numbers are not shared.') : t('سيُبلغ الكشّاف بالاعتذار عبر الأكاديمية دون ذكر بياناتك.', 'The scout will be informed via the academy without your details.')}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDecision(null)}>{t('إلغاء', 'Cancel')}</Button>
              <Button variant={decision?.approve ? 'primary' : 'danger'} onClick={submit}>{decision?.approve ? t('تأكيد الموافقة', 'Confirm approval') : t('تأكيد الاعتذار', 'Confirm decline')}</Button>
            </>
          }
        >
          <Field label={t('ملاحظة (اختيارية)', 'Note (optional)')} htmlFor="gnote" hint={t('تظهر في سجل الطلب', 'Shown in the request history')}>
            <Textarea id="gnote" value={note} onChange={(e) => setNote(e.target.value)} placeholder={decision?.approve ? t('مثال: نفضّل موعدًا بعد المدرسة', 'e.g. We prefer after school hours') : t('مثال: التركيز على الدراسة هذا الفصل', 'e.g. Focusing on school this term')} />
          </Field>
        </Modal>
      </ScreenState>
    </>
  )
}
