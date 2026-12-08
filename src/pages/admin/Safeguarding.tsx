import { useState } from 'react'
import { CheckCircle2, Clock, Download, Eye, ScrollText, ShieldCheck, ShieldHalf, ShieldX, XCircle } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES } from '../../lib/roles'
import type { AuditEntry } from '../../lib/types'
import { Avatar, Badge, Button, SearchInput, Select, type Tone } from '../../components/ui/primitives'
import { EmptyState, useToast } from '../../components/ui/feedback'
import { DataTable, Pagination, Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'
import { MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'

const PAGE = 8

export default function AdminSafeguarding() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const cr = state.consentRequests
  const minors = state.players.filter((p) => p.age < 18)
  const pending = cr.filter((c) => c.status === 'pending').length
  const granted = cr.filter((c) => c.status === 'granted').length
  const partial = cr.filter((c) => c.status === 'partial').length
  const declined = cr.filter((c) => c.status === 'declined').length
  const profilePct = minors.length ? Math.round((minors.filter((p) => p.consent.profile).length / minors.length) * 100) : 0
  const catLabel: Record<AuditEntry['category'], [Tone, string]> = {
    consent: ['emerald', t('موافقات', 'Consent')],
    contact: ['info', t('تواصل', 'Contact')],
    publish: ['gold', t('نشر', 'Publishing')],
    access: ['neutral', t('وصول', 'Access')],
    account: ['navy', t('حسابات', 'Account')],
    moderation: ['err', t('إشراف', 'Moderation')],
    development: ['info', t('تطوير', 'Development')],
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
    { ok: false, title: t('مراجعة قانونية لسياسة الخصوصية', 'Legal review of privacy policy'), body: t('مطلوبة قبل الإطلاق الفعلي (قانون حماية البيانات الشخصية رقم ١٥١ لسنة ٢٠٢٠).', 'Required before production launch (Personal Data Protection Law 151/2020).') },
  ]
  const exportCsv = () => toast({ title: t('تصدير CSV (محاكاة)', 'CSV export (simulated)'), body: t(`${filtered.length} سجل — يتطلب التصدير الفعلي خادمًا.`, `${filtered.length} entries — real export needs a backend.`), tone: 'info' })

  return (
    <StageGate requiredRoles={['platform_admin', 'support']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={
            <span className="grid size-[72px] place-items-center rounded-[28%] border border-white/20 bg-gradient-to-br from-cyan/60 to-navy text-white shadow-[var(--shadow-pop)]" aria-hidden>
              <ShieldCheck className="size-8" />
            </span>
          }
          eyebrow={t('غرفة التحكم · الحماية والتدقيق', 'Mission Control · Safeguarding & audit')}
          title={t('الموافقات والحماية وسجل التدقيق', 'Consent, safeguarding & audit log')}
          subtitle={t('كل إجراء يمس بيانات قاصر يُسجل بشكل غير قابل للتعديل.', 'Every action touching a minor’s data is recorded immutably.')}
          objective={pending ? { label: t('للمتابعة', 'To follow up'), title: t(`${n(pending)} طلب موافقة لم يحسمه أولياء الأمور بعد`, `${pending} consent request${pending > 1 ? 's' : ''} still undecided by guardians`) } : undefined}
          stats={[
            { label: t('موافقات معلقة', 'Pending consents'), value: n(pending), hint: t('الملف يبقى خاصًا حتى القرار', 'profile stays private until decided') },
            { label: t('ممنوحة بالكامل', 'Fully granted'), value: n(granted), hint: t('الملف والنشر والظهور للكشافين', 'profile, publishing & scout visibility') },
            { label: t('جزئية', 'Partial'), value: n(partial), hint: t('بعض النطاقات فقط', 'only some scopes') },
            { label: t('مرفوضة', 'Declined'), value: n(declined), hint: t('لا يُنشأ ملف ولا نشر', 'no profile, no publishing') },
          ]}
          actions={<Button variant="outline-light" size="sm" icon={Download} onClick={exportCsv}>{t('تصدير CSV', 'Export CSV')}</Button>}
        />

        <div className="grid gap-6 lg:grid-cols-2">
          <StageSection id="health-h" kicker={t('صحة الموافقات', 'Consent health')} title={t('من يمكنه رؤية القاصرين؟', 'Who can see minors?')} meaning={t('ولي الأمر يقرر الظهور. «خاص» يعني أن لا أحد خارج الأكاديمية والأسرة يرى الملف.', 'The guardian decides visibility. “Private” means nobody outside the academy and family sees the profile.')}>
            <SigFrame status={status} empty={{ icon: Eye, title: t('لا ملفات قاصرين بعد', 'No minor profiles yet'), body: t('تظهر الإحصاءات بعد أول دعوة لاعب.', 'Figures appear after the first player invitation.') }}>
              <div className="grid grid-cols-3 gap-2 text-center">
                {(['public', 'scouts', 'private'] as const).map((v) => (
                  <div key={v} className="rounded-xl bg-inset p-3">
                    <p className="text-[22px] font-extrabold num">{n(minors.filter((p) => p.visibility === v).length)}</p>
                    <p className="text-[12px] font-bold text-ink-2">{v === 'public' ? t('عام', 'Public') : v === 'scouts' ? t('للكشافين', 'Scouts only') : t('خاص', 'Private')}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <MeaningStat icon={ShieldCheck} tone="emerald" label={t('موافقة الملف', 'Profile consent')} value={`${n(profilePct)}%`} meaning={t('من القاصرين لديهم ملف مسموح', 'of minors have an approved profile')} />
                <MeaningStat icon={ShieldHalf} tone="cyan" label={t('الظهور للكشافين', 'Scout visibility')} value={n(minors.filter((p) => p.consent.scoutVisibility).length)} meaning={t('فقط هؤلاء يظهرون في بحث الكشافين', 'only these appear in scout search')} />
              </div>
            </SigFrame>
          </StageSection>

          <StageSection id="policy-h" kicker={t('السياسات', 'Policies')} title={t('قائمة سياسات الحماية', 'Safeguarding policy checklist')} meaning={t('ما هو مطبّق في المنتج وما ينتظر قبل الإطلاق.', 'What the product enforces today and what is pending before launch.')}>
            <SigFrame status={status}>
              <ul className="space-y-3">
                {policies.map((p) => (
                  <li key={p.title} className="flex items-start gap-3">
                    {p.ok ? <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success-ink" aria-label={t('مطبق', 'In place')} /> : <ShieldX className="mt-0.5 size-5 shrink-0 text-warning-ink" aria-label={t('مطلوب', 'Required')} />}
                    <div><p className="text-[14px] font-bold">{p.title}</p><p className="text-[12.5px] text-ink-2">{p.body}</p></div>
                  </li>
                ))}
              </ul>
            </SigFrame>
          </StageSection>
        </div>

        <StageSection
          id="audit-h"
          kicker={t('سجل التدقيق', 'Audit history')}
          title={t('سجل التدقيق', 'Audit log')}
          meaning={t(`${n(filtered.length)} سجل — الأحدث أولًا. لا يمكن تعديل أي سجل أو حذفه.`, `${filtered.length} entries — newest first. No entry can be edited or deleted.`)}
          action={<Button size="sm" variant="secondary" icon={Download} onClick={exportCsv}>{t('تصدير', 'Export')}</Button>}
        >
          <SigFrame status={status} empty={{ icon: ScrollText, title: t('لا توجد سجلات بعد', 'No audit entries yet'), body: t('يُسجَّل هنا كل تسجيل دخول وموافقة وطلب تواصل ونشر تلقائيًا.', 'Every sign-in, consent, contact request and publication is recorded here automatically.') }}>
            <div className="-mx-4 -mb-4 sm:-mx-5 sm:-mb-5">
              <div className="grid gap-3 border-y border-line p-4 sm:grid-cols-[minmax(0,1fr)_220px]">
                <SearchInput label={t('بحث في السجل', 'Search log')} placeholder={t('ابحث بالمنفذ أو الإجراء أو الهدف…', 'Search actor, action or target…')} value={q} onChange={(v) => { setQ(v); setPage(1) }} />
                <Select aria-label={t('الفئة', 'Category')} value={cat} onChange={(e) => { setCat(e.target.value); setPage(1) }} options={[{ value: '', label: t('كل الفئات', 'All categories') }, ...(Object.keys(catLabel) as AuditEntry['category'][]).map((k) => ({ value: k, label: catLabel[k][1] }))]} />
              </div>
              {rows.length === 0 ? (
                <EmptyState compact title={t('لا توجد سجلات مطابقة', 'No matching entries')} body={t('جرّب كلمة أخرى أو فئة مختلفة.', 'Try another keyword or category.')} action={<Button variant="secondary" onClick={() => { setQ(''); setCat('') }}>{t('مسح البحث', 'Clear search')}</Button>} />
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
            </div>
          </SigFrame>
        </StageSection>

        <StageSection id="cr-h" kicker={t('مسار التواصل', 'Contact trail')} title={t('مسار تدقيق طلبات التواصل', 'Contact request audit trail')} meaning={t('كل طلب: الكشّاف ← مراجعة الأكاديمية ← قرار ولي الأمر.', 'Every request: scout → academy review → guardian decision.')}>
          <SigFrame status={status === 'ready' && !state.contactRequests.length ? 'empty' : status} empty={{ icon: CheckCircle2, title: t('لا طلبات تواصل', 'No contact requests'), body: t('عندما يرسل كشّاف طلبًا يظهر مساره الكامل هنا.', 'When a scout sends a request, its full trail appears here.') }}>
            <ul className="grid gap-4 lg:grid-cols-2">
              {state.contactRequests.map((r) => {
                const p = state.players.find((x) => x.id === r.playerId)
                const Icon = r.status === 'approved' ? CheckCircle2 : r.status === 'declined' ? XCircle : Clock
                return (
                  <li key={r.id} className="rounded-2xl border border-line bg-surface p-4">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        {p && <Avatar name={p.name.en} hue={p.hue} size={32} />}
                        <span className="truncate text-[14px] font-extrabold">{tl(p?.name)} · {tl(r.club)}</span>
                      </span>
                      <span className="flex items-center gap-1.5"><Icon className="size-4 text-ink-3" aria-hidden /><ContactStatusBadge status={r.status} /></span>
                    </div>
                    <Timeline items={r.history.map((h, i) => ({ id: `${r.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} />
                  </li>
                )
              })}
            </ul>
          </SigFrame>
        </StageSection>
      </div>
    </StageGate>
  )
}
