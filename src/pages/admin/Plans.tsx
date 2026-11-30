import { useState } from 'react'
import { Check, CreditCard, SlidersHorizontal } from 'lucide-react'
import { useI18n, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Organization } from '../../lib/types'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, CardHeader, Field, Input, cn } from '../../components/ui/primitives'
import { Callout, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { BarChart, DataTable, ProgressCard } from '../../components/ui/data'

type Plan = { id: Organization['plan']; name: L; price: number; players: string; ai: string; storage: string; features: L[]; popular?: boolean }

const PLANS: Plan[] = [
  { id: 'starter', name: { ar: 'البداية', en: 'Starter' }, price: 2900, players: '60', ai: '300', storage: '200 GB', features: [{ ar: 'ملفات لاعبين وموافقات', en: 'Player profiles & consent' }, { ar: 'فريقان', en: '2 teams' }, { ar: 'نشر على يوتيوب', en: 'YouTube publishing' }] },
  { id: 'pro', name: { ar: 'أكاديمية برو', en: 'Academy Pro' }, price: 7900, players: '250', ai: '1,200', storage: '1 TB', popular: true, features: [{ ar: 'فرق غير محدودة', en: 'Unlimited teams' }, { ar: 'مراجعة مقاطع الذكاء الاصطناعي', en: 'AI clip review' }, { ar: 'تقارير تطور اللاعبين', en: 'Development reports' }, { ar: 'طلبات الكشافين', en: 'Scout requests' }] },
  { id: 'elite', name: { ar: 'النخبة', en: 'Elite' }, price: 17900, players: '∞', ai: '3,000', storage: '5 TB', features: [{ ar: 'فروع متعددة', en: 'Multi-branch' }, { ar: 'تحليلات متقدمة', en: 'Advanced analytics' }, { ar: 'مدير حساب مخصص', en: 'Dedicated success manager' }] },
  { id: 'club', name: { ar: 'نادٍ / كشافة', en: 'Club / Scouting' }, price: 5900, players: '—', ai: '—', storage: '—', features: [{ ar: 'بحث متقدم ومقارنة', en: 'Advanced search & compare' }, { ar: 'قوائم مختصرة', en: 'Shortlists' }, { ar: 'طلبات تواصل موثقة', en: 'Verified contact requests' }] },
  { id: 'event', name: { ar: 'فعاليات', en: 'Events' }, price: 9900, players: '—', ai: '2,000', storage: '2 TB', features: [{ ar: 'إدارة البطولات', en: 'Tournament management' }, { ar: 'تغطية إعلامية', en: 'Media coverage' }, { ar: 'صفحة بطولة عامة', en: 'Public tournament page' }] },
]

export default function AdminPlans() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const [adjust, setAdjust] = useState<Organization>()
  const [quota, setQuota] = useState('')
  const orgs = state.organizations
  const ai = orgs.filter((o) => o.aiMinutesQuota > 0)
  const over = ai.filter((o) => o.aiMinutesUsed / o.aiMinutesQuota > 0.9)
  const planOf = (o: Organization) => PLANS.find((p) => p.id === o.plan)
  const mrr = orgs.filter((o) => o.status === 'active').reduce((s, o) => s + (planOf(o)?.price ?? 0), 0)

  return (
    <>
      <PageHeader title={t('الباقات والاشتراكات واستخدام الذكاء الاصطناعي', 'Plans, subscriptions & AI usage')} subtitle={t('الأسعار تجريبية لأغراض النموذج فقط.', 'Prices are illustrative for the prototype only.')} crumbs={[{ label: t('الإدارة', 'Admin'), to: '/admin' }, { label: t('الباقات', 'Plans') }]} />
      <ScreenState requiredRoles={['platform_admin', 'support']} empty={<EmptyState icon={CreditCard} title={t('لا توجد اشتراكات', 'No subscriptions')} />}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {PLANS.map((p) => (
            <Card key={p.id} as="article" className={cn('flex flex-col p-5', p.popular && 'border-2 border-emerald')}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[16px] font-extrabold">{tl(p.name)}</h2>
                {p.popular && <Badge tone="emerald">{t('الأكثر طلبًا', 'Most popular')}</Badge>}
              </div>
              <p className="mt-2"><span className="text-[26px] font-extrabold num">{n(p.price)}</span> <span className="text-[12.5px] text-ink-2">{t('ج.م / شهريًا', 'EGP / month')}</span></p>
              <dl className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-canvas p-2 text-center text-[11px]">
                <div><dt className="text-ink-2">{t('لاعبون', 'Players')}</dt><dd className="font-extrabold num">{p.players}</dd></div>
                <div><dt className="text-ink-2">{t('دقائق AI', 'AI min')}</dt><dd className="font-extrabold num">{p.ai}</dd></div>
                <div><dt className="text-ink-2">{t('تخزين', 'Storage')}</dt><dd className="font-extrabold num">{p.storage}</dd></div>
              </dl>
              <ul className="mt-3 space-y-1.5 text-[13px]">
                {p.features.map((f) => <li key={f.en} className="flex items-start gap-1.5"><Check className="mt-0.5 size-3.5 shrink-0 text-emerald-ink" aria-hidden />{tl(f)}</li>)}
              </ul>
              <p className="mt-auto pt-4 text-[12px] font-bold text-ink-2">{t(`${orgs.filter((o) => o.plan === p.id).length} منظمات مشتركة`, `${orgs.filter((o) => o.plan === p.id).length} subscribed orgs`)}</p>
            </Card>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title={t('الاشتراكات', 'Subscriptions')} subtitle={t(`إيراد شهري متكرر تقديري: ${n(mrr)} ج.م`, `Estimated MRR: EGP ${n(mrr)}`)} />
            <DataTable<Organization>
              caption={t('اشتراكات المنظمات', 'Organization subscriptions')}
              rows={orgs}
              rowKey={(o) => o.id}
              mobileTitle={(o) => <p className="text-[14.5px] font-extrabold">{tl(o.name)}</p>}
              columns={[
                { key: 'org', header: t('المنظمة', 'Organization'), mobileHidden: true, render: (o) => <span className="font-bold">{tl(o.name)}</span> },
                { key: 'plan', header: t('الباقة', 'Plan'), render: (o) => tl(planOf(o)?.name) },
                { key: 'price', header: t('شهريًا', 'Monthly'), render: (o) => <span className="num">{n(planOf(o)?.price ?? 0)} {t('ج.م', 'EGP')}</span> },
                { key: 'renew', header: t('التجديد', 'Renewal'), render: (o) => (o.status === 'active' ? t('تلقائي', 'Auto') : <Badge tone="warn">{t('معلق', 'On hold')}</Badge>) },
                { key: 'act', header: t('الحصة', 'Quota'), render: (o) => (o.aiMinutesQuota ? <Button size="sm" variant="secondary" icon={SlidersHorizontal} onClick={() => { setAdjust(o); setQuota(String(o.aiMinutesQuota)) }}>{t('تعديل الحصة', 'Adjust quota')}</Button> : <span className="text-ink-2">—</span>) },
              ]}
            />
          </Card>
          <Card>
            <CardHeader title={t('استهلاك الذكاء الاصطناعي (دقائق)', 'AI consumption (minutes)')} />
            <div className="px-5 pb-5">
              <BarChart label={t('استهلاك الذكاء الاصطناعي', 'AI consumption')} data={ai.map((o) => ({ label: tl(o.name).split(' ').slice(-1)[0], value: o.aiMinutesUsed, highlight: o.aiMinutesUsed / o.aiMinutesQuota > 0.9 }))} />
            </div>
          </Card>
        </div>

        <section className="mt-6" aria-labelledby="quota-h">
          <h2 id="quota-h" className="mb-3 text-[17px] font-extrabold">{t('الحصص حسب المنظمة', 'Quotas by organization')}</h2>
          {over.length > 0 && <div className="mb-3"><Callout tone="warn" title={t('منظمات تجاوزت ٩٠٪ من الحصة', 'Organizations above 90% of quota')}>{over.map((o) => tl(o.name)).join('، ')}</Callout></div>}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {ai.map((o) => {
              const r = o.aiMinutesUsed / o.aiMinutesQuota
              return <ProgressCard key={o.id} title={tl(o.name)} value={o.aiMinutesUsed} max={o.aiMinutesQuota} tone={r > 0.9 ? 'err' : r > 0.7 ? 'gold' : 'emerald'} caption={r > 0.9 ? t('⚠ قارب على النفاد — يُقترح الترقية', '⚠ Nearly exhausted — upgrade suggested') : t('ضمن الحدود', 'Within limits')} />
            })}
          </div>
        </section>
      </ScreenState>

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
        <Field label={t('الحصة الشهرية (دقائق)', 'Monthly quota (minutes)')} htmlFor="quota" hint={adjust ? t(`المستخدم حاليًا: ${adjust.aiMinutesUsed}`, `Currently used: ${adjust.aiMinutesUsed}`) : undefined}>
          <Input id="quota" type="number" min={0} step={100} value={quota} onChange={(e) => setQuota(e.target.value)} />
        </Field>
      </Modal>
    </>
  )
}
