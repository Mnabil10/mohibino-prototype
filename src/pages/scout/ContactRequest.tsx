import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowRight, Building2, ChevronDown, Inbox, Lock, MessageSquareShare, ShieldCheck, UserRound } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { ContactRequest as Req } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, Checkbox, DateField, Field, LinkButton, RadioGroup, Stepper, Tabs, Textarea, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'

const PURPOSE: Record<Req['purpose'], L> = {
  trial: { ar: 'دعوة لاختبار', en: 'Trial invitation' },
  visit: { ar: 'زيارة كشفية', en: 'Scouting visit' },
  partnership: { ar: 'شراكة مع الأكاديمية', en: 'Academy partnership' },
  tournament: { ar: 'دعوة لبطولة', en: 'Tournament invitation' },
}

function useStatusFlow() {
  const { t } = useI18n()
  return [t('أُرسل الطلب', 'Submitted'), t('مراجعة الأكاديمية', 'Academy review'), t('موافقة ولي الأمر', 'Guardian decision'), t('تنسيق عبر الأكاديمية', 'Coordinated via academy')]
}
const stepOf = (s: Req['status']) => ({ pending_academy: 1, pending_guardian: 2, approved: 4, declined: 4 })[s]

function RequestStatus({ req }: { req: Req }) {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const flow = useStatusFlow()
  const player = state.players.find((p) => p.id === req.playerId)
  const academy = state.academies.find((a) => a.id === player?.academyId)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <ContactStatusBadge status={req.status} />
        <Badge>{tl(PURPOSE[req.purpose])}</Badge>
        <span className="text-[12.5px] text-ink-2">{d(req.createdAt)}</span>
      </div>
      <Stepper steps={flow} current={req.status === 'declined' ? flow.length : stepOf(req.status)} />
      {req.status === 'approved' && (
        <Callout tone="ok" icon={Building2} title={t('التنسيق عبر منسق الأكاديمية', 'Coordination via the academy liaison')}>
          {t(`سيتواصل معك مكتب ${tl(academy?.name)} لترتيب الموعد بحضور ولي الأمر — محاكاة. لا تُشارك أرقام هواتف شخصية.`, `The ${tl(academy?.name)} office will contact you to arrange the meeting with the guardian present — simulated. No personal phone numbers are shared.`)}
        </Callout>
      )}
      {req.status === 'declined' && (
        <Callout tone="err" title={t('تم رفض الطلب', 'Request declined')}>
          {t('نحترم قرار الأسرة. لا يمكن إعادة إرسال طلب لنفس الغرض قبل ٩٠ يومًا (قاعدة نموذجية).', 'We respect the family’s decision. A request for the same purpose cannot be resent for 90 days (prototype rule).')}
        </Callout>
      )}
      <blockquote className="rounded-xl bg-canvas p-3 text-[13.5px] text-ink">“{req.message}”</blockquote>
      <Timeline items={req.history.map((h, i) => ({ id: `${req.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} />
    </div>
  )
}

function RequestsList() {
  const { state } = useStore()
  const { t, tl } = useI18n()
  const [tab, setTab] = useState<'all' | 'pending' | 'approved' | 'declined'>('all')
  const [open, setOpen] = useState<string | null>(state.contactRequests[0]?.id ?? null)
  const reqs = state.contactRequests.filter((r) => tab === 'all' || (tab === 'pending' ? r.status.startsWith('pending') : r.status === tab))
  const count = (f: (r: Req) => boolean) => state.contactRequests.filter(f).length
  const emptyNode = <EmptyState icon={Inbox} title={t('لا توجد طلبات', 'No requests')} body={t('ابدأ من البحث المتقدم واطلب التواصل عبر الأكاديمية.', 'Start from advanced search and request contact via the academy.')} action={<LinkButton to="/scout/search">{t('ابحث عن مواهب', 'Search talent')}</LinkButton>} />
  return (
    <>
      <PageHeader
        title={t('طلبات التواصل', 'Contact requests')}
        subtitle={t('كل طلب يمر بمراجعة الأكاديمية ثم قرار ولي الأمر، مع سجل تدقيق كامل.', 'Every request goes through academy review then the guardian’s decision, with a full audit trail.')}
        crumbs={[{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('طلبات التواصل', 'Contact requests') }]}
        actions={<LinkButton to="/scout/search" icon={MessageSquareShare}>{t('طلب جديد', 'New request')}</LinkButton>}
      />
      <ScreenState requiredRoles={['scout']} empty={emptyNode}>
        <Tabs
          label={t('تصفية الطلبات', 'Filter requests')}
          value={tab}
          onChange={setTab}
          className="mb-4"
          tabs={[
            { id: 'all', label: t('الكل', 'All'), count: state.contactRequests.length },
            { id: 'pending', label: t('قيد المراجعة', 'In review'), count: count((r) => r.status.startsWith('pending')) },
            { id: 'approved', label: t('مقبولة', 'Approved'), count: count((r) => r.status === 'approved') },
            { id: 'declined', label: t('مرفوضة', 'Declined'), count: count((r) => r.status === 'declined') },
          ]}
        />
        {reqs.length === 0 ? (
          <Card>{emptyNode}</Card>
        ) : (
          <ul className="space-y-3">
            {reqs.map((r) => {
              const p = state.players.find((x) => x.id === r.playerId)
              const a = state.academies.find((x) => x.id === p?.academyId)
              const expanded = open === r.id
              return (
                <Card as="li" key={r.id} className="overflow-hidden">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : r.id)} className="flex w-full items-center gap-3 p-4 text-start hover:bg-surface-2/60">
                    {p && <Avatar name={p.name.en} hue={p.hue} size={40} />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-extrabold">{tl(p?.name)}</span>
                      <span className="block text-[12.5px] text-ink-2">{tl(PURPOSE[r.purpose])} · {tl(a?.short)}</span>
                    </span>
                    <ContactStatusBadge status={r.status} />
                    <ChevronDown className={cn('size-4 text-ink-2 transition-transform', expanded && 'rotate-180')} aria-hidden />
                  </button>
                  {expanded && (
                    <div className="border-t border-line p-4 sm:p-5">
                      <RequestStatus req={r} />
                      {p && <Link to={`/p/${p.id}`} className="mt-4 inline-block text-[13px] font-bold text-cyan-ink hover:underline">{t('عرض الملف الرياضي', 'View sports profile')}</Link>}
                    </div>
                  )}
                </Card>
              )
            })}
          </ul>
        )}
      </ScreenState>
    </>
  )
}

function ContactWorkflow({ playerId }: { playerId: string }) {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [purpose, setPurpose] = useState<Req['purpose']>('trial')
  const [message, setMessage] = useState('')
  const [date, setDate] = useState('2026-12-14')
  const [touched, setTouched] = useState(false)
  const [ack, setAck] = useState({ via: false, noDirect: false, use: false })
  const [submittedId, setSubmittedId] = useState<string>()
  const player = state.players.find((p) => p.id === playerId)
  const discoverable = sel.discoverable(state).some((p) => p.id === playerId)
  const academy = state.academies.find((a) => a.id === player?.academyId)
  const open = state.contactRequests.find((r) => r.playerId === playerId && r.status.startsWith('pending') && r.id !== submittedId)
  const submitted = state.contactRequests.find((r) => r.id === submittedId)
  const msgError = touched && message.trim().length < 30 ? t('اكتب ٣٠ حرفًا على الأقل لتوضيح الغرض.', 'Write at least 30 characters to explain the purpose.') : undefined
  const crumbs = [{ label: t('الكشّاف', 'Scout'), to: '/scout' }, { label: t('طلبات التواصل', 'Contact requests'), to: '/scout/requests' }, { label: tl(player?.name) || '—' }]

  if (!player || !discoverable) {
    return (
      <>
        <PageHeader title={t('طلب تواصل', 'Contact request')} crumbs={crumbs} />
        <Card><EmptyState icon={Lock} title={t('هذا الملف غير متاح للكشافين', 'This profile isn’t available to scouts')} body={t('لم يمنح ولي الأمر موافقة الظهور للكشافين، لذا لا يمكن إرسال طلب.', 'The guardian hasn’t granted scout visibility, so a request can’t be sent.')} action={<LinkButton to="/scout/search">{t('العودة للبحث', 'Back to search')}</LinkButton>} /></Card>
      </>
    )
  }

  const summary = (
    <Card>
      <div className="flex items-center gap-3 p-5">
        <Avatar name={player.name.en} hue={player.hue} size={52} />
        <div className="min-w-0">
          <p className="truncate text-[16px] font-extrabold">{tl(player.name)}</p>
          <p className="text-[13px] text-ink-2">{tl(POSITION_LABEL[player.position])} · {player.age} {t('سنة', 'yrs')}</p>
        </div>
      </div>
      <div className="space-y-3 border-t border-line p-5 text-[13.5px]">
        <p className="flex items-center gap-2"><Building2 className="size-4 text-ink-2" aria-hidden /> {tl(academy?.name)}</p>
        <p className="flex items-center gap-2"><UserRound className="size-4 text-ink-2" aria-hidden /> {t('ولي الأمر: محجوب لحماية القاصر', 'Guardian: hidden to protect the minor')}</p>
        <p className="flex items-start gap-2 text-ink-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /> {t('لن تُعرض أي بيانات تواصل شخصية. الأكاديمية هي نقطة الاتصال الوحيدة.', 'No personal contact data is shown. The academy is the only point of contact.')}</p>
      </div>
    </Card>
  )

  if (open && !submitted) {
    return (
      <>
        <PageHeader title={t('طلب قائم بالفعل', 'A request is already open')} subtitle={tl(player.name)} crumbs={crumbs} />
        <ScreenState requiredRoles={['scout']}>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Card className="p-5"><RequestStatus req={open} /></Card>
            {summary}
          </div>
        </ScreenState>
      </>
    )
  }

  const steps = [t('تفاصيل الطلب', 'Request details'), t('إقرار الحماية', 'Safeguarding'), t('تم الإرسال', 'Submitted')]
  const allAck = ack.via && ack.noDirect && ack.use

  return (
    <>
      <PageHeader title={t('طلب تواصل عبر الأكاديمية', 'Request contact via the academy')} subtitle={t('يُرسل الطلب للأكاديمية أولًا، ثم لولي الأمر. لن يتلقى اللاعب أي رسالة مباشرة.', 'The request goes to the academy first, then the guardian. The player never receives a direct message.')} crumbs={crumbs} />
      <ScreenState requiredRoles={['scout']}>
        <Stepper steps={steps} current={submitted ? 3 : step} className="mb-6" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="p-5 sm:p-6">
            {submitted ? (
              <div className="space-y-5">
                <Callout tone="ok" title={t('تم إرسال طلبك إلى الأكاديمية', 'Your request was sent to the academy')}>
                  {t('ستصلك إشعارات عند كل خطوة. يمكنك متابعة الحالة من صفحة الطلبات.', 'You’ll be notified at each step. Track the status from the requests page.')}
                </Callout>
                <RequestStatus req={submitted} />
                <div className="flex flex-wrap gap-2">
                  <LinkButton to="/scout/requests">{t('متابعة الطلبات', 'Track requests')}</LinkButton>
                  <LinkButton to="/scout/search" variant="secondary">{t('العودة للبحث', 'Back to search')}</LinkButton>
                </div>
              </div>
            ) : step === 0 ? (
              <div className="space-y-5">
                <RadioGroup<Req['purpose']>
                  name="purpose"
                  legend={t('غرض التواصل', 'Purpose of contact')}
                  value={purpose}
                  onChange={setPurpose}
                  options={(Object.keys(PURPOSE) as Req['purpose'][]).map((k) => ({ value: k, label: tl(PURPOSE[k]) }))}
                  inline
                />
                <Field label={t('رسالة للأكاديمية وولي الأمر', 'Message to the academy and guardian')} htmlFor="msg" required error={msgError} hint={t(`${message.trim().length}/٣٠ حرفًا كحد أدنى`, `${message.trim().length}/30 characters minimum`)}>
                  <Textarea id="msg" value={message} aria-invalid={!!msgError} onBlur={() => setTouched(true)} onChange={(e) => setMessage(e.target.value)} placeholder={t('مثال: نرغب بدعوة اللاعب لاختبارات الفريق تحت ١٨ بحضور ولي الأمر…', 'e.g. We’d like to invite the player to U18 trials with the guardian present…')} />
                </Field>
                <Field label={t('التاريخ المقترح', 'Proposed date')} htmlFor="date" hint={t('تُحدد المواعيد النهائية مع الأكاديمية.', 'Final dates are agreed with the academy.')}>
                  <DateField id="date" value={date} min="2026-11-30" onChange={(e) => setDate(e.target.value)} />
                </Field>
                <div className="flex justify-end">
                  <Button iconEnd={ArrowRight} onClick={() => { setTouched(true); if (message.trim().length >= 30) setStep(1) }}>{t('التالي', 'Next')}</Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-[16px] font-extrabold">{t('إقرار سياسة حماية القاصرين', 'Minor safeguarding acknowledgement')}</h2>
                <div className="space-y-3 rounded-2xl border border-line p-4">
                  <Checkbox checked={ack.via} onChange={(v) => setAck((a) => ({ ...a, via: v }))} label={t('أفهم أن التواصل يتم عبر الأكاديمية وولي الأمر فقط', 'I understand contact happens only through the academy and guardian')} />
                  <Checkbox checked={ack.noDirect} onChange={(v) => setAck((a) => ({ ...a, noDirect: v }))} label={t('لن أتواصل مع اللاعب القاصر مباشرة بأي وسيلة', 'I will not contact the minor directly by any means')} />
                  <Checkbox checked={ack.use} onChange={(v) => setAck((a) => ({ ...a, use: v }))} label={t('سأستخدم البيانات لأغراض الكشف الرياضي فقط', 'I will use the data for scouting purposes only')} description={t('تُسجل هذه الموافقة في سجل التدقيق.', 'This acknowledgement is recorded in the audit log.')} />
                </div>
                <div className="rounded-xl bg-canvas p-3 text-[13px]">
                  <p><b>{t('الغرض:', 'Purpose:')}</b> {tl(PURPOSE[purpose])} · <b>{t('التاريخ:', 'Date:')}</b> <span className="num">{date}</span></p>
                  <p className="mt-1 text-ink-2">“{message}”</p>
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                  <Button variant="secondary" icon={ArrowRight} className="[&>svg]:ltr:rotate-180" onClick={() => setStep(0)}>{t('رجوع', 'Back')}</Button>
                  <Button
                    disabled={!allAck}
                    icon={MessageSquareShare}
                    onClick={() => {
                      const id = actions.submitContactRequest({ playerId, purpose, message: `${message.trim()} (${date})` })
                      setSubmittedId(id)
                      setStep(2)
                      toast({ title: t('تم إرسال الطلب', 'Request submitted'), body: t('بانتظار مراجعة الأكاديمية', 'Awaiting academy review') })
                    }}
                  >
                    {t('إرسال الطلب للأكاديمية', 'Send request to academy')}
                  </Button>
                </div>
              </div>
            )}
          </Card>
          <div className="space-y-4">
            {summary}
            <Card>
              <CardHeader title={t('كيف تتم المعالجة؟', 'How is it handled?')} />
              <ol className="space-y-2 px-5 pb-5 text-[13px] text-ink-2">
                <li>1. {t('الأكاديمية تراجع الطلب خلال ٤٨ ساعة', 'Academy reviews within 48 hours')}</li>
                <li>2. {t('ولي الأمر يقرر القبول أو الاعتذار', 'Guardian approves or declines')}</li>
                <li>3. {t('منسق الأكاديمية يرتب اللقاء', 'Academy liaison arranges the meeting')}</li>
              </ol>
              <div className="px-5 pb-5"><Button variant="ghost" size="sm" onClick={() => navigate(`/p/${player.id}`)}>{t('عرض الملف الرياضي', 'View sports profile')}</Button></div>
            </Card>
          </div>
        </div>
      </ScreenState>
    </>
  )
}

export default function ContactRequestPage() {
  const { playerId } = useParams()
  return playerId ? <ContactWorkflow key={playerId} playerId={playerId} /> : <RequestsList />
}
