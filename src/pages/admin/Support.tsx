import { useState } from 'react'
import { Ban, CheckCircle2, Flag, LifeBuoy, Send, XCircle } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { ModerationReport, Ticket } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, CardHeader, Select, Tabs, Textarea, type Tone } from '../../components/ui/primitives'
import { ConfirmDialog, Drawer, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { BarChart, DataTable, StatCard } from '../../components/ui/data'
import { KeyValue } from '../../components/ui/domain'

export default function AdminSupport() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [tab, setTab] = useState<'tickets' | 'moderation' | 'reports'>('tickets')
  const [openTicket, setOpenTicket] = useState<string>()
  const [reply, setReply] = useState('')
  const [confirm, setConfirm] = useState<{ id: string; status: 'actioned' | 'dismissed' }>()
  const ticket = state.tickets.find((x) => x.id === openTicket)
  const prio: Record<Ticket['priority'], [Tone, string]> = { high: ['err', t('عالية', 'High')], medium: ['warn', t('متوسطة', 'Medium')], low: ['neutral', t('منخفضة', 'Low')] }
  const stat: Record<Ticket['status'], [Tone, string]> = { open: ['warn', t('مفتوحة', 'Open')], in_progress: ['info', t('قيد المعالجة', 'In progress')], resolved: ['ok', t('محلولة', 'Resolved')] }
  const sev: Record<ModerationReport['severity'], Tone> = { high: 'err', medium: 'warn', low: 'neutral' }
  const rstat: Record<ModerationReport['status'], [Tone, string]> = { open: ['warn', t('مفتوح', 'Open')], actioned: ['ok', t('تم الإجراء', 'Actioned')], dismissed: ['neutral', t('مرفوض', 'Dismissed')] }
  const statusOpts = (Object.keys(stat) as Ticket['status'][]).map((k) => ({ value: k, label: stat[k][1] }))
  const setTicket = (id: string, s: Ticket['status']) => {
    actions.setTicketStatus(id, s)
    toast({ title: t('تم تحديث حالة التذكرة', 'Ticket status updated'), body: `${id} → ${stat[s][1]}` })
  }
  const target = state.reports.find((r) => r.id === confirm?.id)

  return (
    <>
      <PageHeader title={t('الدعم والبلاغات والإشراف', 'Support, reports & moderation')} subtitle={t('تذاكر المنظمات وبلاغات المحتوى مع إجراءات مسجلة.', 'Organization tickets and content reports with logged actions.')} crumbs={[{ label: t('الإدارة', 'Admin'), to: '/admin' }, { label: t('الدعم', 'Support') }]} />
      <ScreenState requiredRoles={['platform_admin', 'support']} empty={<EmptyState icon={LifeBuoy} title={t('لا توجد تذاكر', 'No tickets')} />}>
        <Tabs
          label={t('أقسام الدعم', 'Support sections')}
          value={tab}
          onChange={setTab}
          className="mb-5"
          tabs={[
            { id: 'tickets', label: t('تذاكر الدعم', 'Support tickets'), count: state.tickets.filter((x) => x.status !== 'resolved').length },
            { id: 'moderation', label: t('قائمة الإشراف', 'Moderation queue'), count: state.reports.filter((r) => r.status === 'open').length },
            { id: 'reports', label: t('التقارير', 'Reports') },
          ]}
        />
        {tab === 'tickets' && (
          <Card>
            <DataTable<Ticket>
              caption={t('تذاكر الدعم', 'Support tickets')}
              rows={state.tickets}
              rowKey={(x) => x.id}
              mobileTitle={(x) => <p className="text-[14.5px] font-extrabold">{tl(x.subject)}</p>}
              columns={[
                { key: 'id', header: t('الرقم', 'ID'), render: (x) => <button type="button" className="font-bold text-cyan-ink hover:underline num" onClick={() => setOpenTicket(x.id)}>{x.id}</button> },
                { key: 'subject', header: t('الموضوع', 'Subject'), mobileHidden: true, render: (x) => <span className="font-bold">{tl(x.subject)}</span> },
                { key: 'org', header: t('المنظمة', 'Organization'), render: (x) => tl(x.org) },
                { key: 'cat', header: t('الفئة', 'Category'), render: (x) => tl(x.category) },
                { key: 'prio', header: t('الأولوية', 'Priority'), render: (x) => <Badge tone={prio[x.priority][0]}>{prio[x.priority][1]}</Badge> },
                { key: 'status', header: t('الحالة', 'Status'), render: (x) => <div className="w-36"><Select aria-label={t(`حالة ${x.id}`, `Status of ${x.id}`)} className="h-9 text-[13px]" value={x.status} onChange={(e) => setTicket(x.id, e.target.value as Ticket['status'])} options={statusOpts} /></div> },
              ]}
            />
          </Card>
        )}
        {tab === 'moderation' && (
          <div className="space-y-3">
            {state.reports.map((r) => (
              <Card key={r.id} as="article" className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
                <Flag className="size-5 shrink-0 text-error" aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-[15px] font-extrabold">{tl(r.target)}</h3>
                    <Badge tone={sev[r.severity]}>{r.severity === 'high' ? t('خطورة عالية', 'High severity') : r.severity === 'medium' ? t('متوسطة', 'Medium') : t('منخفضة', 'Low')}</Badge>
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
              </Card>
            ))}
            {!state.reports.length && <Card><EmptyState compact icon={CheckCircle2} title={t('لا توجد بلاغات', 'No reports')} /></Card>}
          </div>
        )}
        {tab === 'reports' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label={t('متوسط زمن الاستجابة', 'Avg. response time')} value={t('٣٫٢ س', '3.2 h')} icon={LifeBuoy} delta={-14} />
              <StatCard label={t('تذاكر محلولة', 'Resolved tickets')} value={state.tickets.filter((x) => x.status === 'resolved').length} icon={CheckCircle2} tone="cyan" />
              <StatCard label={t('بلاغات معالجة', 'Reports handled')} value={state.reports.filter((r) => r.status !== 'open').length} icon={Flag} tone="gold" />
              <StatCard label={t('رضا المنظمات', 'Org satisfaction')} value="94%" icon={CheckCircle2} tone="navy" />
            </div>
            <Card>
              <CardHeader title={t('التذاكر حسب الفئة', 'Tickets by category')} subtitle={t('آخر ٣٠ يومًا — بيانات تجريبية', 'Last 30 days — demo data')} />
              <div className="px-5 pb-5">
                <BarChart label={t('التذاكر حسب الفئة', 'Tickets by category')} data={[{ label: t('الفيديو', 'Video'), value: 18, highlight: true }, { label: t('الحسابات', 'Accounts'), value: 12 }, { label: t('الفوترة', 'Billing'), value: 7 }, { label: t('الذكاء الاصطناعي', 'AI'), value: 9 }, { label: t('الموافقات', 'Consent'), value: 5 }]} />
              </div>
            </Card>
          </div>
        )}
      </ScreenState>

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
              <div className="rounded-2xl rounded-ss-sm bg-canvas p-3 text-[13.5px]">
                <p className="text-[12px] font-bold text-ink-2">{tl(ticket.org)}</p>
                <p className="mt-1">{tl(ticket.subject)} — {t('نرجو المساعدة في أقرب وقت.', 'We’d appreciate help as soon as possible.')}</p>
              </div>
              <div className="ms-8 rounded-2xl rounded-se-sm bg-emerald-soft p-3 text-[13.5px]">
                <p className="text-[12px] font-bold text-emerald-ink">{t('فريق دعم موهبينو', 'MOHIBINO support')}</p>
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
    </>
  )
}
