import { useState } from 'react'
import { CheckCircle2, Clock, Download, ScrollText, ShieldCheck, ShieldX, ShieldHalf, XCircle } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES } from '../../lib/roles'
import type { AuditEntry } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, SearchInput, Select, type Tone } from '../../components/ui/primitives'
import { EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { DataTable, Pagination, StatCard, Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'

const PAGE = 8

export default function AdminSafeguarding() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const cr = state.consentRequests
  const minors = state.players.filter((p) => p.age < 18)
  const catLabel: Record<AuditEntry['category'], [Tone, string]> = {
    consent: ['emerald', t('موافقات', 'Consent')],
    contact: ['info', t('تواصل', 'Contact')],
    publish: ['gold', t('نشر', 'Publishing')],
    access: ['neutral', t('وصول', 'Access')],
    account: ['navy', t('حسابات', 'Account')],
    moderation: ['err', t('إشراف', 'Moderation')],
  }
  const filtered = state.audit.filter((a) => (!cat || a.category === cat) && (!q || [a.actor.ar, a.actor.en, a.action.ar, a.action.en, a.target.ar, a.target.en].some((s) => s.toLowerCase().includes(q.toLowerCase()))))
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const cur = Math.min(page, pages)
  const rows = filtered.slice((cur - 1) * PAGE, cur * PAGE)
  const policies = [
    { ok: true, title: t('لا تواصل مباشر بين الكشافين والقاصرين', 'No direct scout-to-minor contact'), body: t('كل الطلبات تمر عبر الأكاديمية ثم ولي الأمر.', 'All requests go through the academy then the guardian.') },
    { ok: true, title: t('مراجعة بشرية لكل مقطع ذكاء اصطناعي', 'Human review for every AI clip'), body: t('لا يُنشر أي مقطع دون اعتماد مدرب.', 'No clip is published without coach approval.') },
    { ok: true, title: t('حق ولي الأمر في سحب الموافقة', 'Guardian right to withdraw consent'), body: t('السحب يخفي الملف والمقاطع فورًا.', 'Withdrawal hides the profile and clips immediately.') },
    { ok: true, title: t('إخفاء بيانات التواصل الشخصية', 'Personal contact data masked'), body: t('أرقام الهواتف مقنّعة في كل الواجهات.', 'Phone numbers are masked across all interfaces.') },
    { ok: false, title: t('مراجعة قانونية لسياسة الخصوصية', 'Legal review of privacy policy'), body: t('مطلوبة قبل الإطلاق الفعلي (نظام حماية البيانات الشخصية).', 'Required before production launch (personal data protection law).') },
  ]

  return (
    <>
      <PageHeader
        title={t('الموافقات والحماية وسجل التدقيق', 'Consent, safeguarding & audit log')}
        subtitle={t('كل إجراء يمس بيانات قاصر يُسجل بشكل غير قابل للتعديل.', 'Every action touching a minor’s data is recorded immutably.')}
        crumbs={[{ label: t('الإدارة', 'Admin'), to: '/admin' }, { label: t('الحماية', 'Safeguarding') }]}
        actions={<Button variant="secondary" icon={Download} onClick={() => toast({ title: t('تصدير CSV (محاكاة)', 'CSV export (simulated)'), body: t(`${filtered.length} سجل — يتطلب التصدير الفعلي خادمًا.`, `${filtered.length} entries — real export needs a backend.`), tone: 'info' })}>{t('تصدير CSV', 'Export CSV')}</Button>}
      />
      <ScreenState requiredRoles={['platform_admin', 'support']} empty={<EmptyState icon={ScrollText} title={t('لا توجد سجلات', 'No audit entries')} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('موافقات معلقة', 'Pending consents')} value={cr.filter((c) => c.status === 'pending').length} icon={Clock} tone="gold" />
          <StatCard label={t('ممنوحة بالكامل', 'Fully granted')} value={cr.filter((c) => c.status === 'granted').length} icon={CheckCircle2} />
          <StatCard label={t('جزئية', 'Partial')} value={cr.filter((c) => c.status === 'partial').length} icon={ShieldHalf} tone="cyan" />
          <StatCard label={t('مرفوضة', 'Declined')} value={cr.filter((c) => c.status === 'declined').length} icon={XCircle} tone="navy" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title={t('ظهور ملفات القاصرين', 'Minors’ profile visibility')} icon={ShieldCheck} />
            <div className="grid grid-cols-3 gap-3 px-5 pb-5 text-center">
              {(['public', 'scouts', 'private'] as const).map((v) => (
                <div key={v} className="rounded-xl bg-canvas p-3">
                  <p className="text-[22px] font-extrabold num">{minors.filter((p) => p.visibility === v).length}</p>
                  <p className="text-[12px] font-bold text-ink-2">{v === 'public' ? t('عام', 'Public') : v === 'scouts' ? t('للكشافين', 'Scouts only') : t('خاص', 'Private')}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader title={t('قائمة سياسات الحماية', 'Safeguarding policy checklist')} />
            <ul className="space-y-3 px-5 pb-5">
              {policies.map((p) => (
                <li key={p.title} className="flex items-start gap-3">
                  {p.ok ? <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-label={t('مطبق', 'In place')} /> : <ShieldX className="mt-0.5 size-5 shrink-0 text-warning" aria-label={t('مطلوب', 'Required')} />}
                  <div><p className="text-[14px] font-bold">{p.title}</p><p className="text-[12.5px] text-ink-2">{p.body}</p></div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader title={t('سجل التدقيق', 'Audit log')} subtitle={t(`${filtered.length} سجل`, `${filtered.length} entries`)} icon={ScrollText} />
          <div className="grid gap-3 border-y border-line p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
            <SearchInput label={t('بحث في السجل', 'Search log')} placeholder={t('ابحث بالمنفذ أو الإجراء أو الهدف…', 'Search actor, action or target…')} value={q} onChange={(v) => { setQ(v); setPage(1) }} />
            <Select aria-label={t('الفئة', 'Category')} value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }} options={[{ value: '', label: t('كل الفئات', 'All categories') }, ...(Object.keys(catLabel) as AuditEntry['category'][]).map((k) => ({ value: k, label: catLabel[k][1] }))]} />
          </div>
          {rows.length === 0 ? (
            <EmptyState compact title={t('لا توجد سجلات مطابقة', 'No matching entries')} />
          ) : (
            <DataTable<AuditEntry>
              caption={t('سجل التدقيق', 'Audit log')}
              rows={rows}
              rowKey={(a) => a.id}
              mobileTitle={(a) => <p className="text-[14px] font-bold">{tl(a.action)}</p>}
              columns={[
                { key: 'at', header: t('الوقت', 'Time'), render: (a) => <span className="whitespace-nowrap text-[13px] num">{d(a.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> },
                { key: 'actor', header: t('المنفذ', 'Actor'), render: (a) => <span><span className="font-bold">{tl(a.actor)}</span><span className="block text-[12px] text-ink-2">{tl(ROLES[a.role].label)}</span></span> },
                { key: 'cat', header: t('الفئة', 'Category'), render: (a) => <Badge tone={catLabel[a.category][0]}>{catLabel[a.category][1]}</Badge> },
                { key: 'action', header: t('الإجراء', 'Action'), mobileHidden: true, render: (a) => tl(a.action) },
                { key: 'target', header: t('الهدف', 'Target'), render: (a) => tl(a.target) },
              ]}
            />
          )}
          <Pagination page={cur} pageCount={pages} onChange={setPage} />
        </Card>

        <section className="mt-6" aria-labelledby="cr-h">
          <h2 id="cr-h" className="mb-3 text-[17px] font-extrabold">{t('مسار تدقيق طلبات التواصل', 'Contact request audit trail')}</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {state.contactRequests.map((r) => {
              const p = state.players.find((x) => x.id === r.playerId)
              return (
                <Card key={r.id} className="p-5">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      {p && <Avatar name={p.name.en} hue={p.hue} size={32} />}
                      <span className="truncate text-[14px] font-extrabold">{tl(p?.name)} · {tl(r.club)}</span>
                    </span>
                    <ContactStatusBadge status={r.status} />
                  </div>
                  <Timeline items={r.history.map((h, i) => ({ id: `${r.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} />
                </Card>
              )
            })}
          </div>
        </section>
      </ScreenState>
    </>
  )
}
