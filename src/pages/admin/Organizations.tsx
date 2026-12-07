import { useState } from 'react'
import { ArrowRight, BadgeCheck, Ban, Building2, FileCheck2, RotateCcw } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Organization } from '../../lib/types'
import { Badge, Button, ProgressBar, SearchInput, Select, type Tone } from '../../components/ui/primitives'
import { ConfirmDialog, Drawer, EmptyState, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { KeyValue } from '../../components/ui/domain'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'

export function OrgStatusBadge({ status }: { status: Organization['status'] }) {
  const { t } = useI18n()
  const map: Record<Organization['status'], [Tone, string]> = { active: ['ok', t('نشطة', 'Active')], pending: ['warn', t('بانتظار التحقق', 'Pending verification')], suspended: ['err', t('معلّقة', 'Suspended')] }
  return <Badge tone={map[status][0]} dot>{map[status][1]}</Badge>
}

export default function AdminOrganizations() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [kind, setKind] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string>()
  const [suspend, setSuspend] = useState(false)
  const org = state.organizations.find((o) => o.id === openId)
  const kindLabel = (k: Organization['kind']) => ({ academy: t('أكاديمية', 'Academy'), club: t('نادٍ / كشافة', 'Club / scouting'), organizer: t('منظم بطولات', 'Organizer') })[k]
  const rows = state.organizations
    .filter((o) => (!kind || o.kind === kind) && (!statusFilter || o.status === statusFilter) && (!q || o.name.ar.includes(q) || o.name.en.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0))
  const pending = state.organizations.filter((o) => o.status === 'pending')
  const active = state.organizations.filter((o) => o.status === 'active').length
  const suspended = state.organizations.filter((o) => o.status === 'suspended').length
  const docs = [t('السجل التجاري', 'Commercial registration'), t('ترخيص النشاط الرياضي', 'Sports activity licence'), t('سياسة حماية القاصرين الموقعة', 'Signed minor-safeguarding policy')]
  const setOrg = (s: Organization['status']) => {
    if (!org) return
    actions.setOrgStatus(org.id, s)
    toast({ title: s === 'active' ? t('تم التحقق وتفعيل المنظمة', 'Organization verified & activated') : s === 'suspended' ? t('تم تعليق المنظمة', 'Organization suspended') : t('أعيدت للمراجعة', 'Returned to review'), body: tl(org.name), tone: s === 'suspended' ? 'warn' : 'ok' })
  }

  return (
    <StageGate requiredRoles={['platform_admin', 'support']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={
            <span className="grid size-[72px] place-items-center rounded-[28%] border border-white/20 bg-gradient-to-br from-cyan/60 to-navy text-white shadow-[var(--shadow-pop)]" aria-hidden>
              <Building2 className="size-8" />
            </span>
          }
          eyebrow={t('غرفة التحكم · الثقة والتحقق', 'Mission Control · Trust & verification')}
          title={pending.length ? t(`${n(pending.length)} منظمة بانتظار التحقق`, `${pending.length} organization${pending.length > 1 ? 's' : ''} awaiting verification`) : t('المنظمات والأكاديميات', 'Organizations & academies')}
          subtitle={t('التحقق من الأكاديميات والأندية ومنظمي البطولات قبل أن يصلوا إلى أي بيانات لاعبين.', 'Verify academies, clubs and organizers before they can reach any player data.')}
          objective={pending[0] ? { label: t('أولويتك الآن', 'Your priority now'), title: t(`راجع مستندات ${pending[0].name.ar}`, `Review ${pending[0].name.en}’s documents`), cta: <Button size="sm" iconEnd={ArrowRight} onClick={() => setOpenId(pending[0].id)}>{t('مراجعة', 'Review')}</Button> } : undefined}
          stats={[
            { label: t('كل المنظمات', 'All organizations'), value: n(state.organizations.length), hint: t('أكاديميات وأندية ومنظمون', 'academies, clubs and organizers') },
            { label: t('نشطة', 'Active'), value: n(active), hint: t('موثقة ويمكنها العمل', 'verified and operating') },
            { label: t('بانتظار التحقق', 'Pending'), value: n(pending.length), hint: t('لا وصول قبل التوثيق', 'no access until verified') },
            { label: t('معلّقة', 'Suspended'), value: n(suspended), hint: t('ملفاتها العامة مخفية', 'public profiles hidden') },
          ]}
        />

        <StageSection id="queue-h" kicker={t('قائمة التحقق', 'Verification queue')} title={t('تنتظر قرارك', 'Waiting for your decision')} meaning={t('لكل طلب ثلاثة مستندات إلزامية. التوثيق يفعّل الحساب ويُسجَّل في سجل التدقيق.', 'Each request has three mandatory documents. Verifying activates the account and is recorded in the audit log.')}>
          <SigFrame status={status === 'ready' && !pending.length ? 'empty' : status} empty={{ icon: BadgeCheck, title: t('لا طلبات تحقق معلقة', 'No pending verifications'), body: t('عندما تسجّل منظمة جديدة تظهر مستنداتها هنا للمراجعة.', 'When a new organization registers, its documents appear here for review.') }}>
            <ul className="grid gap-3 md:grid-cols-2">
              {pending.map((o) => (
                <li key={o.id} className="flex flex-col gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-extrabold">{tl(o.name)}</p>
                      <p className="text-[12.5px] text-ink-2">{kindLabel(o.kind)} · {tl(o.city)} · {t('انضمت', 'joined')} {d(o.joinedAt)}</p>
                    </div>
                    <OrgStatusBadge status={o.status} />
                  </div>
                  <ul className="flex flex-wrap gap-1.5">
                    {docs.map((x) => <li key={x}><Badge tone="ok" icon={FileCheck2}>{x}</Badge></li>)}
                  </ul>
                  <div><Button size="sm" iconEnd={ArrowRight} onClick={() => setOpenId(o.id)}>{t('مراجعة وقرار', 'Review & decide')}</Button></div>
                </li>
              ))}
            </ul>
          </SigFrame>
        </StageSection>

        <StageSection id="dir-h" kicker={t('الدليل', 'Directory')} title={t('كل المنظمات', 'All organizations')} meaning={t('اضغط على أي صف لفتح التفاصيل والتحقق أو التعليق.', 'Select any row to open details, verify or suspend.')}>
          <SigFrame status={status} empty={{ icon: Building2, title: t('لا توجد منظمات بعد', 'No organizations yet'), body: t('تظهر المنظمات هنا بعد أول تسجيل أكاديمية أو نادٍ.', 'Organizations appear here after the first academy or club registers.') }}>
            <div className="-mx-4 -mb-4 sm:-mx-5 sm:-mb-5">
              <div className="grid gap-3 border-y border-line p-4 sm:grid-cols-[minmax(0,1fr)_200px_200px]">
                <SearchInput label={t('بحث', 'Search')} placeholder={t('ابحث باسم المنظمة…', 'Search organization…')} value={q} onChange={setQ} />
                <Select aria-label={t('النوع', 'Kind')} value={kind} onChange={(e) => setKind(e.target.value)} options={[{ value: '', label: t('كل الأنواع', 'All kinds') }, { value: 'academy', label: kindLabel('academy') }, { value: 'club', label: kindLabel('club') }, { value: 'organizer', label: kindLabel('organizer') }]} />
                <Select aria-label={t('الحالة', 'Status')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} options={[{ value: '', label: t('كل الحالات', 'All statuses') }, { value: 'active', label: t('نشطة', 'Active') }, { value: 'pending', label: t('بانتظار التحقق', 'Pending') }, { value: 'suspended', label: t('معلّقة', 'Suspended') }]} />
              </div>
              {rows.length === 0 ? (
                <EmptyState compact title={t('لا توجد نتائج', 'No results')} body={t('جرّب نوعًا أو حالة أخرى.', 'Try another kind or status.')} action={<Button variant="secondary" onClick={() => { setKind(''); setStatusFilter(''); setQ('') }}>{t('مسح الفلاتر', 'Clear filters')}</Button>} />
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
            </div>
          </SigFrame>
        </StageSection>
      </div>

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
                  {docs.map((x) => (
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
    </StageGate>
  )
}
