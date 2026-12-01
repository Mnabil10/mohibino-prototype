import { useState } from 'react'
import { ArrowRight, Ban, CheckCircle2, Clock, Flag, Inbox, LifeBuoy, Send, Timer, XCircle } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { ModerationReport, Ticket } from '../../lib/types'
import { Badge, Button, Select, Tabs, Textarea, cn, type Tone } from '../../components/ui/primitives'
import { ConfirmDialog, Drawer, useToast } from '../../components/ui/feedback'
import { BarChart } from '../../components/ui/data'
import { KeyValue } from '../../components/ui/domain'
import { JourneyRail, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'

const PRIO_ORDER: Record<Ticket['priority'], number> = { high: 0, medium: 1, low: 2 }
const SEV_ORDER: Record<ModerationReport['severity'], number> = { high: 0, medium: 1, low: 2 }

export default function AdminSupport() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [tab, setTab] = useState<'tickets' | 'moderation' | 'reports'>('tickets')
  const [openTicket, setOpenTicket] = useState<string>()
  const [reply, setReply] = useState('')
  const [confirm, setConfirm] = useState<{ id: string; status: 'actioned' | 'dismissed' }>()
  const ticket = state.tickets.find((x) => x.id === openTicket)
  const prio: Record<Ticket['priority'], [Tone, string]> = { high: ['err', t('عالية', 'High')], medium: ['warn', t('متوسطة', 'Medium')], low: ['neutral', t('منخفضة', 'Low')] }
  const stat: Record<Ticket['status'], [Tone, string]> = { open: ['warn', t('مفتوحة', 'Open')], in_progress: ['info', t('قيد المعالجة', 'In progress')], resolved: ['ok', t('محلولة', 'Resolved')] }
  const sev: Record<ModerationReport['severity'], [Tone, string]> = { high: ['err', t('خطورة عالية', 'High severity')], medium: ['warn', t('متوسطة', 'Medium')], low: ['neutral', t('منخفضة', 'Low')] }
  const rstat: Record<ModerationReport['status'], [Tone, string]> = { open: ['warn', t('مفتوح', 'Open')], actioned: ['ok', t('تم الإجراء', 'Actioned')], dismissed: ['neutral', t('مرفوض', 'Dismissed')] }
  const statusOpts = (Object.keys(stat) as Ticket['status'][]).map((k) => ({ value: k, label: stat[k][1] }))
  const setTicket = (id: string, s: Ticket['status']) => {
    actions.setTicketStatus(id, s)
    toast({ title: t('تم تحديث حالة التذكرة', 'Ticket status updated'), body: `${id} → ${stat[s][1]}` })
  }
  const target = state.reports.find((r) => r.id === confirm?.id)

  const byPrio = (a: Ticket, b: Ticket) => PRIO_ORDER[a.priority] - PRIO_ORDER[b.priority]
  const queues: { id: Ticket['status']; title: string; meaning: string; icon: typeof Inbox }[] = [
    { id: 'open', title: t('بانتظار الفرز', 'Awaiting triage'), meaning: t('لم يرد عليها أحد بعد — الأعلى أولوية أولًا', 'No reply yet — highest priority first'), icon: Inbox },
    { id: 'in_progress', title: t('قيد المعالجة', 'In progress'), meaning: t('رُدّ عليها وتنتظر الحل', 'Replied, waiting for a fix'), icon: Timer },
    { id: 'resolved', title: t('محلولة', 'Resolved'), meaning: t('مغلقة — يمكن إعادة فتحها بتغيير الحالة', 'Closed — reopen by changing the status'), icon: CheckCircle2 },
  ]
  const openReports = state.reports.filter((r) => r.status === 'open').sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
  const closedReports = state.reports.filter((r) => r.status !== 'open')
  const openTickets = state.tickets.filter((x) => x.status === 'open').sort(byPrio)
  const inProgress = state.tickets.filter((x) => x.status === 'in_progress').length
  const resolvedTickets = state.tickets.filter((x) => x.status === 'resolved').length
  const highReport = openReports.find((r) => r.severity === 'high')
  const highTicket = openTickets.find((x) => x.priority === 'high')
  const waiting = openReports.length + openTickets.length

  const stages: RailStage[] = [
    { id: 'reported', label: t('أُبلغ', 'Reported'), caption: t(`${n(state.tickets.length + state.reports.length)} عنصرًا`, `${state.tickets.length + state.reports.length} items`), state: 'done' },
    { id: 'triaged', label: t('فُرز', 'Triaged'), caption: t(`${n(waiting)} بانتظار`, `${waiting} waiting`), state: waiting ? 'current' : 'done' },
    { id: 'actioned', label: t('اتُّخذ إجراء', 'Actioned'), caption: t(`${n(inProgress + state.reports.filter((r) => r.status === 'actioned').length)}`, `${inProgress + state.reports.filter((r) => r.status === 'actioned').length}`), state: waiting ? 'upcoming' : inProgress ? 'current' : 'done' },
    { id: 'resolved', label: t('حُلّ', 'Resolved'), caption: t(`${n(resolvedTickets + state.reports.filter((r) => r.status === 'dismissed').length)} مغلقًا`, `${resolvedTickets + state.reports.filter((r) => r.status === 'dismissed').length} closed`), state: waiting + inProgress ? 'upcoming' : 'done' },
  ]

  const ReportCard = ({ r }: { r: ModerationReport }) => (
    <li className={cn('flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center', r.status === 'open' && r.severity === 'high' ? 'border-error/40 bg-error-soft' : 'border-line bg-surface')}>
      <Flag className={cn('size-5 shrink-0', r.status === 'open' ? 'text-error-ink' : 'text-ink-3')} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-extrabold">{tl(r.target)}</h3>
          <Badge tone={sev[r.severity][0]}>{sev[r.severity][1]}</Badge>
          <Badge tone={rstat[r.status][0]} dot>{rstat[r.status][1]}</Badge>
        </div>
        <p className="mt-1 text-[13px] text-ink-2">{tl(r.reason)} · {t('المُبلّغ:', 'Reporter:')} {tl(r.reporter)} · {d(r.createdAt)} · <span className="num">{r.id}</span></p>
      </div>
      {r.status === 'open' ? (
        <div className="flex gap-2">
          <Button size="sm" variant="danger" icon={Ban} onClick={() => setConfirm({ id: r.id, status: 'actioned' })}>{t('اتخاذ إجراء', 'Take action')}</Button>
          <Button size="sm" variant="secondary" icon={XCircle} onClick={() => setConfirm({ id: r.id, status: 'dismissed' })}>{t('رفض البلاغ', 'Dismiss')}</Button>
        </div>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => { actions.setReportStatus(r.id, 'open'); toast({ title: t('أعيد فتح البلاغ', 'Report reopened'), tone: 'info' }) }}>{t('إعادة فتح', 'Reopen')}</Button>
      )}
    </li>
  )

  return (
    <StageGate requiredRoles={['platform_admin', 'support']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={
            <span className="grid size-[72px] place-items-center rounded-[28%] border border-white/20 bg-gradient-to-br from-cyan/60 to-navy text-white shadow-[var(--shadow-pop)]" aria-hidden>
              <LifeBuoy className="size-8" />
            </span>
          }
          eyebrow={t('غرفة التحكم · الدعم والإشراف', 'Mission Control · Support & moderation')}
          title={waiting ? t(`${n(waiting)} عناصر بانتظار قرارك`, `${waiting} items waiting for your decision`) : t('لا شيء ينتظر — كل البلاغات والتذاكر مفروزة', 'Nothing waiting — every report and ticket is triaged')}
          subtitle={t('تذاكر المنظمات وبلاغات المحتوى مع إجراءات مسجلة في سجل التدقيق.', 'Organization tickets and content reports, with every action logged in the audit trail.')}
          objective={
            highReport
              ? { label: t('صعّد الآن', 'Escalate now'), title: t(`بلاغ عالي الخطورة: ${highReport.target.ar}`, `High-severity report: ${highReport.target.en}`), cta: <Button size="sm" iconEnd={ArrowRight} onClick={() => setTab('moderation')}>{t('قائمة الإشراف', 'Moderation queue')}</Button> }
              : highTicket
                ? { label: t('صعّد الآن', 'Escalate now'), title: t(`تذكرة عالية الأولوية: ${highTicket.subject.ar}`, `High-priority ticket: ${highTicket.subject.en}`), cta: <Button size="sm" iconEnd={ArrowRight} onClick={() => setOpenTicket(highTicket.id)}>{t('افتح التذكرة', 'Open ticket')}</Button> }
                : undefined
          }
          stats={[
            { label: t('بانتظار الفرز', 'Awaiting triage'), value: n(openTickets.length), hint: t('تذاكر بلا رد', 'tickets without a reply') },
            { label: t('قيد المعالجة', 'In progress'), value: n(inProgress), hint: t('رُدّ عليها وتنتظر الحل', 'replied, awaiting a fix') },
            { label: t('بلاغات مفتوحة', 'Open reports'), value: n(openReports.length), hint: t('المحتوى ظاهر حتى القرار', 'content visible until decided') },
            { label: t('متوسط الاستجابة', 'Avg. response'), value: t('٣٫٢ س', '3.2 h'), hint: t('الهدف أقل من ٤ ساعات', 'target under 4 hours') },
          ]}
        />

        <StageSection id="esc-h" kicker={t('مسار التصعيد', 'Escalation path')} title={t('من البلاغ إلى الحل', 'From report to resolution')} meaning={t('المرحلة الحالية هي حيث تتراكم العناصر — ابدأ منها.', 'The current stage is where items pile up — start there.')}>
          <JourneyRail status={status} stages={stages} label={t('مسار التصعيد', 'Escalation path')} />
        </StageSection>

        <Tabs
          label={t('أقسام الدعم', 'Support sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'tickets', label: t('تذاكر الدعم', 'Support tickets'), count: state.tickets.filter((x) => x.status !== 'resolved').length },
            { id: 'moderation', label: t('قائمة الإشراف', 'Moderation queue'), count: openReports.length },
            { id: 'reports', label: t('التقارير', 'Reports') },
          ]}
        />

        {tab === 'tickets' && (
          <SigFrame status={status === 'ready' && !state.tickets.length ? 'empty' : status} empty={{ icon: LifeBuoy, title: t('لا توجد تذاكر', 'No tickets'), body: t('عندما تطلب منظمة المساعدة تظهر تذكرتها هنا مرتبة حسب الأولوية.', 'When an organization asks for help, its ticket appears here sorted by priority.') }}>
            <div className="grid gap-4 lg:grid-cols-3">
              {queues.map((qu) => {
                const list = state.tickets.filter((x) => x.status === qu.id).sort(byPrio)
                return (
                  <section key={qu.id} className="panel min-w-0 p-4" aria-labelledby={`q-${qu.id}`}>
                    <header className="mb-3 flex items-start gap-2.5">
                      <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', qu.id === 'open' ? 'bg-warning-soft text-warning-ink' : qu.id === 'in_progress' ? 'bg-cyan-soft text-cyan-ink' : 'bg-success-soft text-success-ink')}><qu.icon className="size-[18px]" aria-hidden /></span>
                      <div className="min-w-0">
                        <h2 id={`q-${qu.id}`} className="text-[15px] font-extrabold">{qu.title} <span className="num text-ink-3">({n(list.length)})</span></h2>
                        <p className="text-[12px] text-ink-2">{qu.meaning}</p>
                      </div>
                    </header>
                    {list.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-line-strong p-4 text-center text-[12.5px] text-ink-2">{qu.id === 'open' ? t('لا شيء بانتظار الفرز.', 'Nothing awaiting triage.') : qu.id === 'in_progress' ? t('افتح تذكرة وأرسل ردًا لتنتقل هنا.', 'Open a ticket and reply to move it here.') : t('التذاكر المحلولة تظهر هنا.', 'Resolved tickets appear here.')}</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {list.map((x) => (
                          <li key={x.id} className={cn('rounded-xl border p-3', x.priority === 'high' && x.status !== 'resolved' ? 'border-error/40' : 'border-line', 'bg-surface')}>
                            <div className="flex items-center justify-between gap-2">
                              <button type="button" className="text-[12px] font-bold text-cyan-ink hover:underline num" onClick={() => setOpenTicket(x.id)}>{x.id}</button>
                              <Badge tone={prio[x.priority][0]}>{prio[x.priority][1]}</Badge>
                            </div>
                            <button type="button" onClick={() => setOpenTicket(x.id)} className="mt-1 block text-start text-[13.5px] font-extrabold leading-snug hover:underline">{tl(x.subject)}</button>
                            <p className="mt-0.5 text-[12px] text-ink-2">{tl(x.org)} · {tl(x.category)} · {d(x.createdAt)}</p>
                            <div className="mt-2">
                              <Select aria-label={t(`حالة ${x.id}`, `Status of ${x.id}`)} className="h-9 text-[13px]" value={x.status} onChange={(e) => setTicket(x.id, e.target.value as Ticket['status'])} options={statusOpts} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )
              })}
            </div>
          </SigFrame>
        )}

        {tab === 'moderation' && (
          <SigFrame status={status === 'ready' && !state.reports.length ? 'empty' : status} empty={{ icon: CheckCircle2, title: t('لا توجد بلاغات', 'No reports'), body: t('عندما يبلّغ مستخدم عن محتوى يظهر هنا مرتبًا حسب الخطورة.', 'When someone reports content, it appears here sorted by severity.') }}>
            <div className="space-y-6">
              <StageSection id="mod-open-h" kicker={t('بانتظار القرار', 'Awaiting decision')} title={t('بلاغات مفتوحة', 'Open reports')} meaning={t('الأعلى خطورة أولًا. «اتخاذ إجراء» يخفي المحتوى ويبلغ صاحبه.', 'Highest severity first. “Take action” hides the content and notifies its owner.')}>
                {openReports.length ? <ul className="space-y-3">{openReports.map((r) => <ReportCard key={r.id} r={r} />)}</ul> : <p className="text-[13px] text-ink-2">{t('كل البلاغات محسومة.', 'Every report is decided.')}</p>}
              </StageSection>
              {closedReports.length > 0 && (
                <StageSection id="mod-closed-h" kicker={t('محسومة', 'Decided')} title={t('بلاغات مغلقة', 'Closed reports')} meaning={t('يمكن إعادة فتح أي بلاغ إذا ظهرت معلومات جديدة.', 'Any report can be reopened if new information appears.')}>
                  <ul className="space-y-3">{closedReports.map((r) => <ReportCard key={r.id} r={r} />)}</ul>
                </StageSection>
              )}
            </div>
          </SigFrame>
        )}

        {tab === 'reports' && (
          <SigFrame status={status}>
            <div className="space-y-6">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MeaningStat icon={Clock} tone="cyan" label={t('متوسط زمن الاستجابة', 'Avg. response time')} value={t('٣٫٢ س', '3.2 h')} meaning={t('أسرع بنسبة ١٤٪ من الشهر الماضي', '14% faster than last month')} />
                <MeaningStat icon={CheckCircle2} tone="emerald" label={t('تذاكر محلولة', 'Resolved tickets')} value={n(resolvedTickets)} meaning={t('مغلقة بعد تأكيد المنظمة', 'closed after the organization confirmed')} />
                <MeaningStat icon={Flag} tone="gold" label={t('بلاغات معالجة', 'Reports handled')} value={n(closedReports.length)} meaning={t('بإجراء أو رفض مسجّل', 'with a logged action or dismissal')} />
                <MeaningStat icon={LifeBuoy} tone="sky" label={t('رضا المنظمات', 'Org satisfaction')} value="94%" meaning={t('من استبيان ما بعد الحل (تجريبي)', 'from the post-resolution survey (demo)')} />
              </div>
              <StageSection id="cat-h" kicker={t('الاتجاهات', 'Trends')} title={t('التذاكر حسب الفئة', 'Tickets by category')} meaning={t('آخر ٣٠ يومًا — بيانات تجريبية. الفيديو هو أكثر ما يحتاج دعمًا.', 'Last 30 days — demo data. Video needs the most support.')}>
                <BarChart label={t('التذاكر حسب الفئة', 'Tickets by category')} data={[{ label: t('الفيديو', 'Video'), value: 18, highlight: true }, { label: t('الحسابات', 'Accounts'), value: 12 }, { label: t('الفوترة', 'Billing'), value: 7 }, { label: t('الذكاء الاصطناعي', 'AI'), value: 9 }, { label: t('الموافقات', 'Consent'), value: 5 }]} />
              </StageSection>
            </div>
          </SigFrame>
        )}
      </div>

      <Drawer
        open={!!ticket}
        onClose={() => { setOpenTicket(undefined); setReply('') }}
        title={ticket ? `${ticket.id} · ${tl(ticket.subject)}` : ''}
        footer={
          ticket && (
            <div className="flex w-full flex-col gap-2">
              <Textarea aria-label={t('الرد', 'Reply')} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('اكتب ردك للمنظمة…', 'Write your reply to the organization…')} className="min-h-20" />
              <div className="flex gap-2">
                <Button icon={Send} disabled={!reply.trim()} onClick={() => { toast({ title: t('أرسل الرد (محاكاة)', 'Reply sent (simulated)'), body: ticket.id }); setReply(''); if (ticket.status === 'open') actions.setTicketStatus(ticket.id, 'in_progress') }}>{t('إرسال الرد', 'Send reply')}</Button>
                {ticket.status !== 'resolved' && <Button variant="secondary" icon={CheckCircle2} onClick={() => setTicket(ticket.id, 'resolved')}>{t('تحديد كمحلولة', 'Mark resolved')}</Button>}
              </div>
            </div>
          )
        }
      >
        {ticket && (
          <div className="space-y-5">
            <KeyValue items={[{ k: t('المنظمة', 'Organization'), v: tl(ticket.org) }, { k: t('الأولوية', 'Priority'), v: <Badge tone={prio[ticket.priority][0]}>{prio[ticket.priority][1]}</Badge> }, { k: t('الحالة', 'Status'), v: <Badge tone={stat[ticket.status][0]}>{stat[ticket.status][1]}</Badge> }, { k: t('فُتحت', 'Opened'), v: d(ticket.createdAt) }]} />
            <div className="space-y-3">
              <div className="rounded-2xl rounded-ss-sm bg-inset p-3 text-[13.5px]">
                <p className="text-[12px] font-bold text-ink-2">{tl(ticket.org)}</p>
                <p className="mt-1">{tl(ticket.subject)} — {t('نرجو المساعدة في أقرب وقت.', 'We’d appreciate help as soon as possible.')}</p>
              </div>
              <div className="ms-8 rounded-2xl rounded-se-sm bg-cyan-soft p-3 text-[13.5px]">
                <p className="text-[12px] font-bold text-cyan-ink">{t('فريق دعم موهبينو', 'MOHIBINO support')}</p>
                <p className="mt-1">{t('شكرًا لتواصلكم، نراجع الحالة ونعود إليكم خلال ساعات العمل.', 'Thanks for reaching out — we are reviewing and will reply within business hours.')}</p>
              </div>
            </div>
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(undefined)}
        onConfirm={() => {
          if (!confirm) return
          actions.setReportStatus(confirm.id, confirm.status)
          toast({ title: confirm.status === 'actioned' ? t('تم اتخاذ الإجراء وإخفاء المحتوى', 'Action taken and content hidden') : t('تم رفض البلاغ', 'Report dismissed'), body: tl(target?.target), tone: confirm.status === 'actioned' ? 'warn' : 'info' })
        }}
        title={confirm?.status === 'actioned' ? t('اتخاذ إجراء على البلاغ؟', 'Take action on this report?') : t('رفض البلاغ؟', 'Dismiss this report?')}
        body={confirm?.status === 'actioned' ? t('سيُخفى المحتوى ويُبلّغ صاحبه. يُسجل الإجراء في سجل التدقيق.', 'The content will be hidden and its owner notified. The action is logged.') : t('سيُغلق البلاغ دون إجراء. يمكن إعادة فتحه لاحقًا.', 'The report will be closed without action. It can be reopened later.')}
        confirmLabel={confirm?.status === 'actioned' ? t('اتخاذ إجراء', 'Take action') : t('رفض', 'Dismiss')}
        tone={confirm?.status === 'actioned' ? 'danger' : 'primary'}
      />
    </StageGate>
  )
}
