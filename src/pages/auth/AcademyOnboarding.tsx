import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, Check, FileCheck2, Plus, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { PLAN_INCLUDES, PRICING } from '../../lib/pricing'
import type { AcademyPlan } from '../../lib/types'
import { Badge, Button, Card, Checkbox, Chip, Field, Input, MultiSelect, Textarea, cn } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'
import { FileUpload, KeyValue } from '../../components/ui/domain'
import { Breadcrumbs } from '../../components/layout/shell'
import { useSwitchRole } from '../../components/layout/prototype'
import { JourneyRail } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'

type Plan = AcademyPlan
const AGE_GROUPS = ['U9', 'U11', 'U13', 'U15', 'U17', 'U19']

export default function AcademyOnboarding() {
  const { t, tl, n } = useI18n()
  const { state, actions } = useStore()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const { celebrate } = useSpotlightMoment()
  const celebrated = useRef(false)
  const base = state.academies.find((a) => a.id === 'a-nokhba') ?? state.academies[0]
  const baseBranch = state.branches.find((b) => b.academyId === base.id)

  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    nameAr: base.name.ar, nameEn: base.name.en, cityAr: base.city.ar, cityEn: base.city.en,
    founded: String(base.founded), website: base.website, aboutAr: base.about.ar, aboutEn: base.about.en,
  })
  const [branchName, setBranchName] = useState(baseBranch ? tl(baseBranch.name) : '')
  const [pitches, setPitches] = useState(String(baseBranch?.pitches ?? 2))
  const [facilities, setFacilities] = useState<string[]>(baseBranch ? baseBranch.facilities.map((f) => tl(f)) : [])
  const [newFacility, setNewFacility] = useState('')
  const [sports, setSports] = useState<string[]>(['football'])
  const [ages, setAges] = useState<string[]>(['U13', 'U15', 'U17'])
  const [plan, setPlan] = useState<Plan>(base.plan)
  const [doc, setDoc] = useState<{ name: string; sizeMb: number } | null>(null)
  const [policy, setPolicy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState(false)

  // Academy acceptance — a Spotlight Moment shown once, on top of the completion screen.
  useEffect(() => {
    if (!done || celebrated.current || state.experience.seenMoments.includes('academy-onboarded')) return
    celebrated.current = true
    celebrate({
      id: 'academy-onboarded',
      kind: 'milestone',
      eyebrow: t('انضمام الأكاديمية', 'Academy accepted'),
      title: form.nameAr && t(form.nameAr, form.nameEn),
      body: t('ملف أكاديميتك جاهز وطلب التحقق في الطريق. أنشئ أول فريق وادعُ الأهالي — بعد موافقتهم يبدأ ملف تطوّر كل لاعب.', 'Your academy profile is ready and verification is on its way. Create your first squad and invite the parents — once they consent, each player’s development file starts.'),
      next: { label: t('إنشاء فريق', 'Create a team'), to: '/academy/teams' },
      onClose: () => actions.markMomentSeen('academy-onboarded'),
    })
    // oxlint-disable-next-line react/exhaustive-deps -- fire once when the wizard completes
  }, [done])

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const steps = [t('هوية الأكاديمية', 'Academy identity'), t('الفروع والمرافق', 'Branches & facilities'), t('البرامج والباقة', 'Programmes & plan'), t('التحقق والمراجعة', 'Verification & review')]

  const validate = (s: number) => {
    const er: Record<string, string> = {}
    if (s === 0) {
      if (form.nameAr.trim().length < 3) er.nameAr = t('أدخل اسم الأكاديمية بالعربية', 'Enter the Arabic academy name')
      if (form.nameEn.trim().length < 3) er.nameEn = t('أدخل الاسم بالإنجليزية', 'Enter the English name')
      if (!form.cityAr.trim()) er.cityAr = t('أدخل المدينة', 'Enter the city')
      if (!/^\d{4}$/.test(form.founded) || +form.founded > 2026) er.founded = t('سنة غير صحيحة', 'Invalid year')
    }
    if (s === 1) {
      if (!branchName.trim()) er.branch = t('أدخل اسم الفرع الرئيسي', 'Enter the main branch name')
      if (!(+pitches > 0)) er.pitches = t('عدد الملاعب يجب أن يكون ١ أو أكثر', 'Pitches must be 1 or more')
    }
    if (s === 2) {
      if (ages.length === 0) er.ages = t('اختر فئة عمرية واحدة على الأقل', 'Choose at least one age group')
    }
    if (s === 3) {
      if (!doc) er.doc = t('ارفع السجل التجاري أو ترخيص النشاط', 'Upload the commercial registration or activity licence')
      if (!policy) er.policy = t('يجب الإقرار بسياسة الموافقة أولًا', 'You must acknowledge the consent-first policy')
    }
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const next = () => {
    if (!validate(step)) return
    if (step < 3) setStep(step + 1)
    else {
      actions.completeOnboarding({ nameAr: form.nameAr, nameEn: form.nameEn, cityAr: form.cityAr, cityEn: form.cityEn || form.cityAr, aboutAr: form.aboutAr, aboutEn: form.aboutEn })
      actions.updateAcademy(base.id, { plan })
      setDone(true)
      toast({ title: t('تم إنشاء ملف الأكاديمية', 'Academy profile created'), body: t('أُرسل طلب التحقق لفريق موهبينو (محاكاة).', 'Verification request sent to the MOHIBINO team (simulated).'), tone: 'ok' })
    }
  }

  const plans: { id: Plan; name: string; price: string; note: string }[] = [
    { id: 'pilot', name: t('ابدأ بتجربة شهرين', 'Start with a 2-month pilot'), price: t(`${n(PRICING.pilotPrice)} ج.م للتجربة كلها`, `EGP ${PRICING.pilotPrice} for the whole pilot`), note: t('كل المزايا من اليوم الأول، ثم تقرر.', 'Every feature from day one, then you decide.') },
    { id: 'academy', name: t('باقة الأكاديمية', 'Academy plan'), price: t(`${n(PRICING.perActivePlayer)} ج.م لكل لاعب نشط شهريًا`, `EGP ${PRICING.perActivePlayer} per active player / month`), note: t('تدفع فقط عن اللاعبين الذين وافقت أسرهم.', 'You pay only for players whose family consented.') },
  ]

  if (done) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <Card as="div" className="p-8 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald text-navy"><Check className="size-8" strokeWidth={3} aria-hidden /></span>
          <h1 className="mt-5 text-[24px] font-extrabold">{t('أكاديميتك جاهزة!', 'Your academy is ready!')}</h1>
          <p className="mt-2 text-ink-2">{t(`تم حفظ ملف «${form.nameAr}». الخطوة التالية: أنشئ فريقًا وادعُ لاعبيك.`, `“${form.nameEn}” has been saved. Next: create a team and invite your players.`)}</p>
          <p className="mt-2 text-[12.5px] text-ink-3">{t('يراجع فريق موهبينو وثيقة التحقق خلال يومي عمل (محاكاة).', 'The MOHIBINO team reviews the verification document within two working days (simulated).')}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => switchRole('academy_owner', '/academy/teams')} iconEnd={ArrowRight}>{t('إنشاء فريق', 'Create a team')}</Button>
            <Button variant="secondary" onClick={() => switchRole('academy_owner', '/academy')}>{t('لوحة الأكاديمية', 'Academy dashboard')}</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-6">
        <Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/' }, { label: t('تسجيل أكاديمية', 'Register academy') }]} />
        <p className="mt-3 text-[11.5px] font-extrabold uppercase tracking-[0.12em] text-emerald-ink">{t('أول يوم لأكاديميتك على موهبينو', 'Your academy’s first day on MOHIBINO')}</p>
        <h1 className="mt-1 flex flex-wrap items-center gap-2 text-[24px] font-black leading-tight sm:text-[28px]">
          {t('تسجيل أكاديمية', 'Register your academy')}
          {state.onboardingDone && <Badge tone="ok" icon={BadgeCheck}>{t('مكتمل سابقًا', 'Completed before')}</Badge>}
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] text-ink-2">{t('أربع خطوات لإنشاء ملف أكاديمية موثّق. البيانات مُعبأة مسبقًا للعرض ويمكنك تعديلها.', 'Four steps to create a verified academy profile. Data is prefilled for the demo and can be edited.')}</p>
      </header>
      <Card as="div" className="p-4 sm:p-6">
        <JourneyRail label={t('خطوات التسجيل', 'Registration steps')} stages={steps.map((label, i) => ({ id: String(i), label, state: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))} />
        <p className="mt-3 text-[13px] font-bold text-ink-2 md:hidden">{t('الخطوة', 'Step')} <span className="num">{n(step + 1)}</span>/{n(4)} — {steps[step]}</p>
      </Card>

      <Card as="div" className="mt-4 p-5 sm:p-7">
        <h2 className="mb-5 text-[18px] font-extrabold">{steps[step]}</h2>

        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('اسم الأكاديمية (عربي)', 'Academy name (Arabic)')} htmlFor="ob-nar" error={errors.nameAr} required><Input id="ob-nar" dir="rtl" value={form.nameAr} onChange={set('nameAr')} aria-invalid={!!errors.nameAr} /></Field>
            <Field label={t('اسم الأكاديمية (إنجليزي)', 'Academy name (English)')} htmlFor="ob-nen" error={errors.nameEn} required><Input id="ob-nen" dir="ltr" value={form.nameEn} onChange={set('nameEn')} aria-invalid={!!errors.nameEn} /></Field>
            <Field label={t('المدينة (عربي)', 'City (Arabic)')} htmlFor="ob-car" error={errors.cityAr} required><Input id="ob-car" dir="rtl" value={form.cityAr} onChange={set('cityAr')} aria-invalid={!!errors.cityAr} /></Field>
            <Field label={t('المدينة (إنجليزي)', 'City (English)')} htmlFor="ob-cen"><Input id="ob-cen" dir="ltr" value={form.cityEn} onChange={set('cityEn')} /></Field>
            <Field label={t('سنة التأسيس', 'Year founded')} htmlFor="ob-f" error={errors.founded} required><Input id="ob-f" inputMode="numeric" value={form.founded} onChange={set('founded')} aria-invalid={!!errors.founded} /></Field>
            <Field label={t('الموقع الإلكتروني', 'Website')} htmlFor="ob-w"><Input id="ob-w" dir="ltr" value={form.website} onChange={set('website')} /></Field>
            <Field className="sm:col-span-2" label={t('نبذة (عربي)', 'About (Arabic)')} htmlFor="ob-aar"><Textarea id="ob-aar" dir="rtl" value={form.aboutAr} onChange={set('aboutAr')} /></Field>
            <Field className="sm:col-span-2" label={t('نبذة (إنجليزي)', 'About (English)')} htmlFor="ob-aen"><Textarea id="ob-aen" dir="ltr" value={form.aboutEn} onChange={set('aboutEn')} /></Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('اسم الفرع الرئيسي', 'Main branch name')} htmlFor="ob-b" error={errors.branch} required><Input id="ob-b" value={branchName} onChange={(e) => setBranchName(e.target.value)} aria-invalid={!!errors.branch} /></Field>
              <Field label={t('عدد الملاعب', 'Number of pitches')} htmlFor="ob-p" error={errors.pitches} required><Input id="ob-p" type="number" min={1} value={pitches} onChange={(e) => setPitches(e.target.value)} aria-invalid={!!errors.pitches} /></Field>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-bold">{t('المرافق', 'Facilities')}</p>
              <div className="flex flex-wrap gap-2">
                {facilities.map((f) => <Chip key={f} selected onRemove={() => setFacilities((xs) => xs.filter((x) => x !== f))}>{f}</Chip>)}
                {facilities.length === 0 && <p className="text-[13px] text-ink-2">{t('لا توجد مرافق بعد', 'No facilities yet')}</p>}
              </div>
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  const v = newFacility.trim()
                  if (v && !facilities.includes(v)) setFacilities((xs) => [...xs, v])
                  setNewFacility('')
                }}
              >
                <label htmlFor="ob-nf" className="sr-only">{t('إضافة مرفق', 'Add facility')}</label>
                <Input id="ob-nf" value={newFacility} onChange={(e) => setNewFacility(e.target.value)} placeholder={t('مثال: غرفة تبديل ملابس', 'e.g. Changing rooms')} />
                <Button type="submit" variant="secondary" icon={Plus}>{t('إضافة', 'Add')}</Button>
              </form>
            </div>
            <Callout tone="info">{t('يمكنك إضافة فروع أخرى لاحقًا من صفحة «الفروع والمرافق».', 'You can add more branches later from “Branches & facilities”.')}</Callout>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <MultiSelect
                  label={t('الرياضات', 'Sports')}
                  value={sports}
                  onChange={(v) => {
                    if (v.some((x) => x !== 'football')) toast({ title: t('رياضات أخرى قريبًا', 'Other sports coming soon'), body: t('يبدأ الإطلاق بكرة القدم.', 'Launch starts with football.'), tone: 'info' })
                    setSports(v.filter((x) => x === 'football').length ? ['football'] : [])
                  }}
                  options={[{ value: 'football', label: t('كرة القدم', 'Football') }, { value: 'basketball', label: t('كرة السلة (قريبًا)', 'Basketball (coming soon)') }, { value: 'athletics', label: t('ألعاب القوى (قريبًا)', 'Athletics (coming soon)') }, { value: 'swimming', label: t('السباحة (قريبًا)', 'Swimming (coming soon)') }]}
                />
                <p className="mt-1 text-[12px] text-ink-2">{t('المنصة مصممة للتوسع لرياضات أخرى.', 'The platform is designed to expand to other sports.')}</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-[13px] font-bold">{t('الفئات العمرية', 'Age groups')}</p>
              <div className="flex flex-wrap gap-2">
                {AGE_GROUPS.map((a) => <Chip key={a} selected={ages.includes(a)} onClick={() => setAges((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]))}>{a}</Chip>)}
              </div>
              {errors.ages && <p role="alert" className="mt-1 text-[12px] font-semibold text-error-ink">{errors.ages}</p>}
            </div>
            <fieldset>
              <legend className="mb-2 text-[13px] font-bold">{t('الباقة — واحدة لكل الأكاديميات', 'Plan — one for every academy')}</legend>
              <div className="grid gap-3 md:grid-cols-2">
                {plans.map((p) => (
                  <label key={p.id} className={cn('relative cursor-pointer rounded-2xl border-2 p-4 transition-colors', plan === p.id ? 'border-emerald bg-emerald-soft' : 'border-line bg-surface hover:border-line-strong')}>
                    <input type="radio" name="plan" value={p.id} checked={plan === p.id} onChange={() => setPlan(p.id)} className="sr-only" />
                    {p.id === 'pilot' && <Badge tone="gold" className="absolute -top-2.5 end-3">{t('موصى به للبداية', 'Recommended to start')}</Badge>}
                    <span className="block text-[16px] font-extrabold">{p.name}</span>
                    <span className="block text-[13px] font-bold text-emerald-ink">{p.price}</span>
                    <span className="mt-1 block text-[12.5px] text-ink-2">{p.note}</span>
                  </label>
                ))}
              </div>
              <div className="mt-3 rounded-2xl border border-line bg-surface-2 p-4">
                <p className="text-[13px] font-extrabold">{t('كل ذلك في الباقة — بلا عدّاد دقائق', 'All of this in the plan — no minute counter')}</p>
                <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                  {PLAN_INCLUDES.map((f) => <li key={f.en} className="flex items-center gap-1.5 text-[13px]"><Check className="size-3.5 shrink-0 text-emerald-ink" aria-hidden /> {tl(f)}</li>)}
                </ul>
              </div>
              <p className="mt-2 text-[12px] text-ink-2">{t('أرقام مبدئية نختبرها مع الأكاديميات — لا يتم أي دفع في النموذج.', 'Placeholder figures we are testing with academies — no payment happens in the prototype.')}</p>
            </fieldset>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            {doc ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald bg-emerald-soft/50 p-4">
                <span className="flex items-center gap-3"><FileCheck2 className="size-6 text-emerald-ink" aria-hidden /><span><b className="block text-[14px]">{doc.name}</b><span className="text-[12px] text-ink-2 num">{n(doc.sizeMb)} MB · {t('بانتظار تحقق فريق موهبينو', 'Pending MOHIBINO review')}</span></span></span>
                <Button size="sm" variant="ghost" onClick={() => setDoc(null)}>{t('استبدال', 'Replace')}</Button>
              </div>
            ) : (
              <div>
                <FileUpload accept="application/pdf,image/*" hint={t('السجل التجاري أو ترخيص النشاط الرياضي — PDF أو صورة. لا يُرفع فعليًا.', 'Commercial registration or sports licence — PDF or image. Not actually uploaded.')} onFile={(f) => setDoc(f.name.endsWith('.mp4') ? { name: 'commercial_registration.pdf', sizeMb: 2 } : f)} />
                {errors.doc && <p role="alert" className="mt-1 text-[12px] font-semibold text-error-ink">{errors.doc}</p>}
              </div>
            )}
            <Card as="div" className="p-4">
              <h3 className="mb-1 flex items-center gap-2 text-[15px] font-extrabold"><Building2 className="size-4" aria-hidden /> {t('ملخص', 'Summary')}</h3>
              <KeyValue items={[
                { k: t('الاسم', 'Name'), v: `${form.nameAr} · ${form.nameEn}` },
                { k: t('المدينة', 'City'), v: form.cityAr },
                { k: t('الفرع الرئيسي', 'Main branch'), v: `${branchName} (${n(+pitches || 0)} ${t('ملاعب', 'pitches')})` },
                { k: t('الفئات', 'Age groups'), v: ages.join(' · ') },
                { k: t('الباقة', 'Plan'), v: plans.find((p) => p.id === plan)?.name },
              ]} />
            </Card>
            <div className="rounded-2xl border border-line p-4">
              <Checkbox checked={policy} onChange={setPolicy} label={t('أقر بسياسة «الموافقة أولًا» لحماية القاصرين', 'I acknowledge the consent-first child-safeguarding policy')} description={t('لن يُنشر أي ملف أو فيديو لقاصر دون موافقة ولي الأمر، ولن تُشارك بيانات التواصل مع الكشافين.', 'No minor’s profile or video is published without guardian consent, and contact details are never shared with scouts.')} />
              {errors.policy && <p role="alert" className="mt-2 text-[12px] font-semibold text-error-ink">{errors.policy}</p>}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
          <Button variant="secondary" icon={ArrowLeft} className="[&>svg]:rtl:-scale-x-100" disabled={step === 0} onClick={() => { setErrors({}); setStep(step - 1) }}>{t('السابق', 'Back')}</Button>
          <Button onClick={next} iconEnd={step < 3 ? ArrowRight : undefined} icon={step === 3 ? ShieldCheck : undefined}>{step < 3 ? t('التالي', 'Next') : t('إنهاء وإرسال للتحقق', 'Finish and submit for verification')}</Button>
        </div>
      </Card>
    </div>
  )
}
