import { useState } from 'react'
import { ArrowRight, Bot, Check, CreditCard, SlidersHorizontal, TrendingUp, Wallet } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PRICING, activePlayerCount } from '../../lib/pricing'
import type { Organization } from '../../lib/types'
import { Badge, Button, Field, Input, cn } from '../../components/ui/primitives'
import { Callout, Modal, useToast } from '../../components/ui/feedback'
import { BarChart, DataTable } from '../../components/ui/data'
import { MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'

type Plan = { id: Organization['plan']; name: L; price: number; unit: L; players: string; ai: string; storage: string; features: L[]; popular?: boolean }

const PLANS: Plan[] = [
  { id: 'pilot', name: { ar: 'تجربة شهرين', en: '2-month pilot' }, price: PRICING.pilotPrice / PRICING.pilotMonths, unit: { ar: 'ج.م / شهريًا (سعر رمزي)', en: 'EGP / month (nominal)' }, players: '∞', ai: '∞', storage: '—', features: [{ ar: 'كل مزايا باقة الأكاديمية', en: 'Everything in the academy plan' }, { ar: 'ثم تتحول لباقة الأكاديمية', en: 'Then converts to the academy plan' }] },
  { id: 'academy', name: { ar: 'باقة الأكاديمية', en: 'Academy plan' }, price: PRICING.perActivePlayer, unit: { ar: 'ج.م لكل لاعب نشط / شهريًا', en: 'EGP per active player / month' }, players: '∞', ai: '∞', storage: '—', popular: true, features: [{ ar: 'الموافقة والكليبات في الباقة', en: 'Consent and clips included' }, { ar: 'تمارين البيت وتقرير الأسرة', en: 'Home drills & family report' }, { ar: 'الذكاء الاصطناعي بلا عدّاد للعميل', en: 'AI never metered to the customer' }] },
  { id: 'club', name: { ar: 'نادٍ / كشافة', en: 'Club / Scouting' }, price: 5900, unit: { ar: 'ج.م / شهريًا — لاحقًا', en: 'EGP / month — later' }, players: '—', ai: '—', storage: '—', features: [{ ar: 'بحث متقدم ومقارنة', en: 'Advanced search & compare' }, { ar: 'قوائم مختصرة', en: 'Shortlists' }, { ar: 'طلبات تواصل موثقة', en: 'Verified contact requests' }] },
  { id: 'event', name: { ar: 'فعاليات', en: 'Events' }, price: 9900, unit: { ar: 'ج.م / شهريًا — لاحقًا', en: 'EGP / month — later' }, players: '—', ai: '2,000', storage: '2 TB', features: [{ ar: 'إدارة البطولات', en: 'Tournament management' }, { ar: 'تغطية إعلامية', en: 'Media coverage' }, { ar: 'صفحة بطولة عامة', en: 'Public tournament page' }] },
]

/** A full match costs ~90 AI processing minutes. */
const MATCH_MIN = 90

export default function AdminPlans() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const [adjust, setAdjust] = useState<Organization>()
  const [quota, setQuota] = useState('')
  const orgs = state.organizations
  const ai = orgs.filter((o) => o.aiMinutesQuota > 0).sort((a, b) => b.aiMinutesUsed / b.aiMinutesQuota - a.aiMinutesUsed / a.aiMinutesQuota)
  const over = ai.filter((o) => o.aiMinutesUsed / o.aiMinutesQuota > 0.9)
  const planOf = (o: Organization) => PLANS.find((p) => p.id === o.plan)
  const activeOrgs = orgs.filter((o) => o.status === 'active')
  /** Monthly revenue of one organization: academies pay per active player; the pilot is a flat nominal fee. */
  const monthlyOf = (o: Organization) => (o.plan === 'academy' ? PRICING.perActivePlayer * (state.academies.some((a) => a.id === o.id) ? activePlayerCount(state, o.id) : o.members) : (planOf(o)?.price ?? 0))
  const mrr = activeOrgs.reduce((s, o) => s + monthlyOf(o), 0)
  const used = ai.reduce((s, o) => s + o.aiMinutesUsed, 0)
  const total = ai.reduce((s, o) => s + o.aiMinutesQuota, 0)
  const openAdjust = (o: Organization) => { setAdjust(o); setQuota(String(o.aiMinutesQuota)) }

  return (
    <StageGate requiredRoles={['platform_admin', 'support']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={
            <span className="grid size-[72px] place-items-center rounded-[28%] border border-white/20 bg-gradient-to-br from-cyan/60 to-navy text-white shadow-[var(--shadow-pop)]" aria-hidden>
              <CreditCard className="size-8" />
            </span>
          }
          eyebrow={t('غرفة التحكم · الباقات والاستخدام', 'Mission Control · Plans & usage')}
          title={t('الباقات والاشتراكات واستخدام الذكاء الاصطناعي', 'Plans, subscriptions & AI usage')}
          subtitle={t('باقة واحدة للأكاديميات بسعر لكل لاعب نشط، بعد تجربة شهرين. الدقائق تكلفة داخلية تراها هنا فقط — لا تظهر للأكاديمية.', 'One academy plan priced per active player, after a two-month pilot. Minutes are an internal cost shown only here — never to the academy.')}
          objective={over[0] ? { label: t('أولويتك الآن', 'Your priority now'), title: t(`${over[0].name.ar} تجاوزت ٩٠٪ من حصتها`, `${over[0].name.en} is above 90% of its quota`), cta: <Button size="sm" iconEnd={ArrowRight} onClick={() => openAdjust(over[0])}>{t('تعديل الحصة', 'Adjust quota')}</Button> } : undefined}
          stats={[
            { label: t('إيراد شهري تقديري', 'Estimated MRR'), value: `${n(mrr)} ${t('ج.م', 'EGP')}`, hint: t('من المنظمات النشطة فقط', 'from active organizations only') },
            { label: t('اشتراكات نشطة', 'Active subscriptions'), value: n(activeOrgs.length), hint: t(`من ${n(orgs.length)} منظمة`, `of ${orgs.length} organizations`) },
            { label: t('دقائق مستهلكة', 'Minutes used'), value: n(used), hint: t(`من ${n(total)} مخصصة`, `of ${n(total)} allocated`) },
            { label: t('قريبة من الحد', 'Near the limit'), value: n(over.length), hint: t('أكثر من ٩٠٪ من الحصة', 'above 90% of quota') },
          ]}
        />

        <StageSection id="plans-h" kicker={t('الباقات', 'Plans')} title={t('عروض الاشتراك', 'Subscription offers')} meaning={t('بالجنيه المصري شهريًا — أرقام توضيحية.', 'Monthly in Egyptian pounds — illustrative figures.')}>
          <SigFrame status={status}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {PLANS.map((p) => {
                const subs = orgs.filter((o) => o.plan === p.id).length
                return (
                  <article key={p.id} className={cn('flex flex-col rounded-2xl border bg-surface p-4', p.popular ? 'border-2 border-cyan' : 'border-line')}>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-extrabold">{tl(p.name)}</h3>
                      {p.popular && <Badge tone="info">{t('الأكثر طلبًا', 'Most popular')}</Badge>}
                    </div>
                    <p className="mt-2"><span className="text-[24px] font-extrabold num">{n(p.price)}</span> <span className="text-[12px] text-ink-2">{tl(p.unit)}</span></p>
                    <dl className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-inset p-2 text-center text-[11px]">
                      <div><dt className="text-ink-2">{t('لاعبون', 'Players')}</dt><dd className="font-extrabold num">{p.players}</dd></div>
                      <div><dt className="text-ink-2">{t('دقائق AI', 'AI min')}</dt><dd className="font-extrabold num">{p.ai}</dd></div>
                      <div><dt className="text-ink-2">{t('تخزين', 'Storage')}</dt><dd className="font-extrabold num">{p.storage}</dd></div>
                    </dl>
                    <ul className="mt-3 space-y-1.5 text-[13px]">
                      {p.features.map((f) => <li key={f.en} className="flex items-start gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-cyan-ink" aria-hidden />{tl(f)}</li>)}
                    </ul>
                    <p className="mt-auto pt-4 text-[12px] font-bold text-ink-2">{t(`${n(subs)} منظمات مشتركة`, `${subs} subscribed orgs`)}</p>
                  </article>
                )
              })}
            </div>
          </SigFrame>
        </StageSection>

        <StageSection id="quota-h" kicker={t('الاستخدام مقابل الحصة', 'Usage vs quota')} title={t('هل تكفي الدقائق حتى نهاية الشهر؟', 'Will the minutes last the month?')} meaning={t(`كل مباراة كاملة تستهلك نحو ${MATCH_MIN} دقيقة معالجة.`, `Each full match uses about ${MATCH_MIN} processing minutes.`)}>
          <SigFrame status={status === 'ready' && !ai.length ? 'empty' : status} empty={{ icon: Bot, title: t('لا حصص مخصصة بعد', 'No quotas allocated yet'), body: t('تُخصص الحصة عند اشتراك المنظمة في باقة تتضمن تحليل الفيديو.', 'A quota is allocated when an organization subscribes to a plan with video analysis.') }}>
            {over.length > 0 && <div className="mb-4"><Callout tone="warn" title={t('منظمات تجاوزت ٩٠٪ من الحصة', 'Organizations above 90% of quota')}>{over.map((o) => tl(o.name)).join('، ')}</Callout></div>}
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ai.map((o) => {
                const r = o.aiMinutesUsed / o.aiMinutesQuota
                const left = Math.max(0, o.aiMinutesQuota - o.aiMinutesUsed)
                return (
                  <li key={o.id} className="rounded-2xl border border-line bg-surface p-4">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="min-w-0 truncate text-[14px] font-extrabold">{tl(o.name)}</p>
                      <p className="shrink-0 text-[12px] font-extrabold num text-ink-2">{n(Math.round(r * 100))}%</p>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-inset" role="progressbar" aria-label={tl(o.name)} aria-valuenow={Math.round(r * 100)} aria-valuemin={0} aria-valuemax={100}>
                      <div className={cn('h-full rounded-full', r > 0.9 ? 'bg-error' : r > 0.7 ? 'bg-gold' : 'bg-emerald')} style={{ width: `${Math.min(100, r * 100)}%` }} />
                    </div>
                    <p className="mt-2 text-[12px] text-ink-2"><span className="num">{n(o.aiMinutesUsed)} / {n(o.aiMinutesQuota)}</span> {t('دقيقة', 'min')}</p>
                    <p className={cn('mt-0.5 text-[12px] font-bold', r > 0.9 ? 'text-error-ink' : 'text-ink-3')}>
                      {r > 0.9 ? t('قاربت على النفاد — يُقترح الترقية', 'Nearly exhausted — upgrade suggested') : t(`المتبقي يكفي ~${n(Math.floor(left / MATCH_MIN))} مباريات`, `Enough left for ~${Math.floor(left / MATCH_MIN)} matches`)}
                    </p>
                    <Button className="mt-3" size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => openAdjust(o)}>{t('تعديل الحصة', 'Adjust quota')}</Button>
                  </li>
                )
              })}
            </ul>
          </SigFrame>
        </StageSection>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <StageSection id="subs-h" className="min-w-0" kicker={t('الاشتراكات', 'Subscriptions')} title={t('اشتراكات المنظمات', 'Organization subscriptions')} meaning={t(`إيراد شهري متكرر تقديري: ${n(mrr)} ج.م`, `Estimated MRR: EGP ${n(mrr)}`)}>
            <SigFrame status={status} empty={{ icon: Wallet, title: t('لا اشتراكات بعد', 'No subscriptions yet'), body: t('يظهر كل اشتراك هنا بعد توثيق المنظمة واختيارها لباقة.', 'Each subscription appears here once an organization is verified and picks a plan.') }}>
              <div className="-mx-4 -mb-4 sm:-mx-5 sm:-mb-5">
                <DataTable<Organization>
                  caption={t('اشتراكات المنظمات', 'Organization subscriptions')}
                  rows={orgs}
                  rowKey={(o) => o.id}
                  mobileTitle={(o) => <p className="text-[14.5px] font-extrabold">{tl(o.name)}</p>}
                  columns={[
                    { key: 'org', header: t('المنظمة', 'Organization'), mobileHidden: true, render: (o) => <span className="font-bold">{tl(o.name)}</span> },
                    { key: 'plan', header: t('الباقة', 'Plan'), render: (o) => tl(planOf(o)?.name) },
                    { key: 'price', header: t('شهريًا', 'Monthly'), render: (o) => <span className="num">{n(monthlyOf(o))} {t('ج.م', 'EGP')}</span> },
                    { key: 'renew', header: t('التجديد', 'Renewal'), render: (o) => (o.status === 'active' ? t('تلقائي', 'Auto') : <Badge tone="warn">{t('معلق', 'On hold')}</Badge>) },
                    { key: 'act', header: t('الحصة', 'Quota'), render: (o) => (o.aiMinutesQuota ? <Button size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => openAdjust(o)}>{t('تعديل الحصة', 'Adjust quota')}</Button> : <span className="text-ink-2">—</span>) },
                  ]}
                />
              </div>
            </SigFrame>
          </StageSection>

          <aside className="min-w-0 space-y-6" aria-label={t('ملخص الاستهلاك', 'Consumption summary')}>
            <StageSection id="cons-h" kicker={t('الاستهلاك', 'Consumption')} title={t('دقائق الذكاء الاصطناعي حسب المنظمة', 'AI minutes by organization')}>
              <SigFrame status={status}>
                <BarChart label={t('استهلاك الذكاء الاصطناعي', 'AI consumption')} data={ai.map((o) => ({ label: tl(o.name).split(' ').slice(-1)[0], value: o.aiMinutesUsed, highlight: o.aiMinutesUsed / o.aiMinutesQuota > 0.9 }))} />
              </SigFrame>
            </StageSection>
            <SigFrame status={status}>
              <div className="space-y-3">
                <MeaningStat icon={TrendingUp} tone="cyan" label={t('متوسط الاستهلاك', 'Average consumption')} value={`${n(total ? Math.round((used / total) * 100) : 0)}%`} meaning={t('من إجمالي الدقائق المخصصة للمنظمات', 'of all minutes allocated to organizations')} />
                <MeaningStat icon={Bot} tone="sky" label={t('مباريات ممكنة متبقية', 'Matches still possible')} value={n(Math.floor(Math.max(0, total - used) / MATCH_MIN))} meaning={t('على مستوى المنصة بالحصص الحالية', 'platform-wide with current quotas')} />
              </div>
            </SigFrame>
          </aside>
        </div>
      </div>

      <Modal
        open={!!adjust}
        onClose={() => setAdjust(undefined)}
        title={t('تعديل حصة الذكاء الاصطناعي', 'Adjust AI quota')}
        description={adjust && tl(adjust.name)}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdjust(undefined)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={() => { toast({ title: t('تم إرسال طلب تعديل الحصة (محاكاة)', 'Quota change requested (simulated)'), body: t(`الحصة الجديدة: ${quota} دقيقة — تتطلب الفوترة خادمًا فعليًا.`, `New quota: ${quota} minutes — billing requires a real backend.`), tone: 'info' }); setAdjust(undefined) }}>{t('حفظ', 'Save')}</Button>
          </>
        }
      >
        <Field label={t('الحصة الشهرية (دقائق)', 'Monthly quota (minutes)')} htmlFor="quota" hint={adjust ? t(`المستخدم حاليًا: ${adjust.aiMinutesUsed} — كل ${MATCH_MIN} دقيقة ≈ مباراة كاملة`, `Currently used: ${adjust.aiMinutesUsed} — every ${MATCH_MIN} minutes ≈ one full match`) : undefined}>
          <Input id="quota" type="number" min={0} step={100} value={quota} onChange={(e) => setQuota(e.target.value)} />
        </Field>
      </Modal>
    </StageGate>
  )
}
