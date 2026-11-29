import { useState } from 'react'
import { BadgeCheck, Ban, Building2, RotateCcw } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Organization } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, ProgressBar, SearchInput, Select, type Tone } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, Drawer, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { KeyValue } from '../../components/ui/domain'

export function OrgStatusBadge({ status }: { status: Organization['status'] }) {
  const { t } = useI18n()
  const map: Record<Organization['status'], [Tone, string]> = { active: ['ok', t('نشطة', 'Active')], pending: ['warn', t('بانتظار التحقق', 'Pending verification')], suspended: ['err', t('معلّقة', 'Suspended')] }
  return <Badge tone={map[status][0]} dot>{map[status][1]}</Badge>
}

export default function AdminOrganizations() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const [kind, setKind] = useState('')
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string>()
  const [suspend, setSuspend] = useState(false)
  const org = state.organizations.find((o) => o.id === openId)
  const kindLabel = (k: Organization['kind']) => ({ academy: t('أكاديمية', 'Academy'), club: t('نادٍ / كشافة', 'Club / scouting'), organizer: t('منظم بطولات', 'Organizer') })[k]
  const rows = state.organizations
    .filter((o) => (!kind || o.kind === kind) && (!status || o.status === status) && (!q || o.name.ar.includes(q) || o.name.en.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0))
  const pending = state.organizations.filter((o) => o.status === 'pending')
  const setOrg = (s: Organization['status']) => {
    if (!org) return
    actions.setOrgStatus(org.id, s)
    toast({ title: s === 'active' ? t('تم التحقق وتفعيل المنظمة', 'Organization verified & activated') : s === 'suspended' ? t('تم تعليق المنظمة', 'Organization suspended') : t('أعيدت للمراجعة', 'Returned to review'), body: tl(org.name), tone: s === 'suspended' ? 'warn' : 'ok' })
  }

  return (
    <>
      <PageHeader title={t('المنظمات والأكاديميات', 'Organizations & academies')} subtitle={t('التحقق من الأكاديميات والأندية ومنظمي البطولات وإدارة حالتهم.', 'Verify academies, clubs and organizers and manage their status.')} crumbs={[{ label: t('الإدارة', 'Admin'), to: '/admin' }, { label: t('المنظمات', 'Organizations') }]} />
      <ScreenState requiredRoles={['platform_admin', 'support']} empty={<EmptyState icon={Building2} title={t('لا توجد منظمات', 'No organizations')} />}>
        {pending.length > 0 && (
          <div className="mb-4">
            <Callout tone="warn" title={t(`${pending.length} منظمة بانتظار التحقق`, `${pending.length} organization(s) awaiting verification`)} action={<Button size="sm" variant="secondary" onClick={() => setOpenId(pending[0].id)}>{t('مراجعة', 'Review')}</Button>}>
              {pending.map((o) => tl(o.name)).join('، ')}
            </Callout>
          </div>
        )}
        <Card>
          <div className="grid gap-3 border-b border-line p-4 sm:grid-cols-[1fr_200px_200px]">
            <SearchInput label={t('بحث', 'Search')} placeholder={t('ابحث باسم المنظمة…', 'Search organization…')} value={q} onChange={setQ} />
            <Select aria-label={t('النوع', 'Kind')} value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: '', label: t('كل الأنواع', 'All kinds') }, { value: 'academy', label: kindLabel('academy') }, { value: 'club', label: kindLabel('club') }, { value: 'organizer', label: kindLabel('organizer') }]} />
            <Select aria-label={t('الحالة', 'Status')} value={status} onChange={(e) => setStatus(e.target.value)} options={[{ value: '', label: t('كل الحالات', 'All statuses') }, { value: 'active', label: t('نشطة', 'Active') }, { value: 'pending', label: t('بانتظار التحقق', 'Pending') }, { value: 'suspended', label: t('معلّقة', 'Suspended') }]} />
          </div>
          {rows.length === 0 ? (
            <EmptyState compact title={t('لا توجد نتائج', 'No results')} action={<Button variant="secondary" onClick={() => { setKind(''); setStatus(''); setQ('') }}>{t('مسح الفلاتر', 'Clear filters')}</Button>} />
          ) : (
            <DataTable<Organization>
              caption={t('المنظمات', 'Organizations')}
              rows={rows}
              rowKey={(o) => o.id}
              onRowClick={(o) => setOpenId(o.id)}
              mobileTitle={(o) => <p className="text-[15px] font-extrabold">{tl(o.name)}</p>}
              columns={[
                { key: 'name', header: t('المنظمة', 'Organization'), mobileHidden: true, render: (o) => <span className={o.status === 'pending' ? 'font-extrabold text-warning-ink' : 'font-bold'}>{tl(o.name)}</span> },
                { key: 'kind', header: t('النوع', 'Kind'), render: (o) => kindLabel(o.kind) },
                { key: 'city', header: t('المدينة', 'City'), render: (o) => tl(o.city) },
                { key: 'plan', header: t('الباقة', 'Plan'), render: (o) => <Badge tone="neutral">{o.plan}</Badge> },
                { key: 'status', header: t('الحالة', 'Status'), render: (o) => <OrgStatusBadge status={o.status} /> },
                { key: 'members', header: t('الأعضاء', 'Members'), render: (o) => <span className="num">{n(o.members)}</span> },
                { key: 'ai', header: t('الذكاء الاصطناعي', 'AI usage'), render: (o) => (o.aiMinutesQuota ? <div className="w-28"><ProgressBar value={o.aiMinutesUsed} max={o.aiMinutesQuota} tone={o.aiMinutesUsed / o.aiMinutesQuota > 0.9 ? 'err' : 'emerald'} label={t('استخدام الذكاء الاصطناعي', 'AI usage')} /><span className="text-[11px] text-ink-2 num">{o.aiMinutesUsed}/{o.aiMinutesQuota}</span></div> : <span className="text-ink-2">—</span>) },
              ]}
            />
          )}
        </Card>
      </ScreenState>

      <Drawer
        open={!!org}
        onClose={() => setOpenId(undefined)}
        title={org ? tl(org.name) : ''}
        footer={
          org && (
            <div className="flex w-full flex-wrap gap-2">
              {org.status !== 'active' && <Button icon={BadgeCheck} onClick={() => setOrg('active')}>{org.status === 'pending' ? t('توثيق وتفعيل', 'Verify & activate') : t('إعادة التفعيل', 'Reactivate')}</Button>}
              {org.status !== 'suspended' && <Button variant="danger" icon={Ban} onClick={() => setSuspend(true)}>{t('تعليق', 'Suspend')}</Button>}
              {org.status !== 'pending' && <Button variant="secondary" icon={RotateCcw} onClick={() => setOrg('pending')}>{t('إعادة للمراجعة', 'Return to review')}</Button>}
            </div>
          )
        }
      >
        {org && (
          <div className="space-y-5">
            <OrgStatusBadge status={org.status} />
            <KeyValue
              items={[
                { k: t('النوع', 'Kind'), v: kindLabel(org.kind) },
                { k: t('المدينة', 'City'), v: tl(org.city) },
                { k: t('الباقة', 'Plan'), v: org.plan },
                { k: t('الأعضاء', 'Members'), v: <span className="num">{n(org.members)}</span> },
                { k: t('تاريخ الانضمام', 'Joined'), v: d(org.joinedAt) },
                { k: t('دقائق الذكاء الاصطناعي', 'AI minutes'), v: <span className="num">{org.aiMinutesUsed}/{org.aiMinutesQuota}</span> },
              ]}
            />
            {org.status === 'pending' && (
              <div>
                <h3 className="mb-2 text-[14px] font-extrabold">{t('مستندات التحقق (محاكاة)', 'Verification documents (simulated)')}</h3>
                <ul className="space-y-2 text-[13px]">
                  {[t('السجل التجاري', 'Commercial registration'), t('ترخيص النشاط الرياضي', 'Sports activity licence'), t('سياسة حماية القاصرين الموقعة', 'Signed minor-safeguarding policy')].map((x) => (
                    <li key={x} className="flex items-center justify-between rounded-xl border border-line p-3"><span>{x}</span><Badge tone="ok">{t('مرفوع', 'Uploaded')}</Badge></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={suspend}
        onClose={() => setSuspend(false)}
        onConfirm={() => setOrg('suspended')}
        title={t('تعليق المنظمة؟', 'Suspend organization?')}
        body={t('سيُمنع أعضاؤها من الدخول وتُخفى ملفاتها العامة حتى إعادة التفعيل. يُسجل الإجراء في سجل التدقيق.', 'Members lose access and public profiles are hidden until reactivated. The action is recorded in the audit log.')}
        confirmLabel={t('تعليق', 'Suspend')}
        tone="danger"
      />
    </>
  )
}
