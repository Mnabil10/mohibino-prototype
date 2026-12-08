import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Button, Checkbox, Field, Input, PasswordInput, RadioGroup, cn } from '../../components/ui/primitives'
import { useToast } from '../../components/ui/feedback'

type Kind = 'academy' | 'guardian' | 'scout' | 'organizer'
const NEXT: Record<Kind, [string, string]> = {
  academy: ['/onboarding/academy', 'academy_owner'],
  guardian: ['/guardian', 'guardian'],
  scout: ['/scout', 'scout'],
  organizer: ['/tournament', 'organizer'],
}

function strength(pw: string) {
  let s = 0
  if (pw.length >= 8) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return s
}

export default function SignUp() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const toast = useToast()
  const [kind, setKind] = useState<Kind>('academy')
  const [form, setForm] = useState({ name: '', phone: '', email: '', pw: '' })
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const s = strength(form.pw)
  const sLabel = [t('ضعيفة جدًا', 'Very weak'), t('ضعيفة', 'Weak'), t('متوسطة', 'Fair'), t('جيدة', 'Good'), t('قوية', 'Strong')][s]
  const sColor = ['bg-error', 'bg-error', 'bg-warning', 'bg-cyan', 'bg-emerald'][s]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (form.name.trim().length < 3) er.name = t('أدخل الاسم الكامل', 'Enter your full name')
    if (form.phone.replace(/\D/g, '').length < 9) er.phone = t('أدخل رقم جوال صحيح', 'Enter a valid mobile number')
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = t('صيغة البريد غير صحيحة', 'Email format is invalid')
    if (s < 2) er.pw = t('كلمة المرور ضعيفة — استخدم ٨ أحرف وأرقامًا', 'Password too weak — use 8+ characters and numbers')
    if (!terms) er.terms = t('يجب الموافقة على الشروط وسياسة حماية القاصرين', 'You must accept the terms and child-safeguarding policy')
    setErrors(er)
    if (Object.keys(er).length) {
      toast({ title: t('يرجى تصحيح الحقول المظللة', 'Please fix the highlighted fields'), tone: 'warn' })
      return
    }
    const [next, role] = NEXT[kind]
    navigate(`/auth/otp?next=${encodeURIComponent(next)}&role=${role}&to=phone`)
  }

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-emerald-soft text-emerald-ink"><UserPlus className="size-6" aria-hidden /></span>
      <h1 className="mt-4 text-[26px] font-extrabold">{t('إنشاء حساب', 'Create an account')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{t('اختر نوع حسابك. حسابات اللاعبين القاصرين لا تُنشأ هنا — بل بدعوة من الأكاديمية وبموافقة ولي الأمر فقط.', 'Choose your account type. Minor players’ accounts aren’t created here — only via academy invitation with guardian consent.')}</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <RadioGroup
          name="kind"
          legend={t('نوع الحساب', 'Account type')}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'academy', label: t('أكاديمية', 'Academy'), description: t('ملف تطوّر لكل لاعب يراه الأهالي', 'A development file for every player, seen by parents') },
            { value: 'guardian', label: t('ولي أمر', 'Parent / guardian'), description: t('شاهد ابنك يتطوّر وقرّر من يراه', 'Watch your child improve and decide who sees it') },
            { value: 'scout', label: t('كشّاف / نادٍ', 'Scout / club'), description: t('لاحقًا — يتطلب التحقق من النادي وموافقة الأسرة', 'Later — needs club verification and family consent') },
            { value: 'organizer', label: t('منظم بطولات', 'Tournament organizer'), description: t('أنشئ بطولات وجداول', 'Create tournaments and fixtures') },
          ]}
        />
        <p className="rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[12.5px] text-ink-2" aria-live="polite">
          <span className="font-extrabold text-ink">{t('ما الخطوة التالية؟', 'What happens next?')} </span>
          {kind === 'academy' && t('رمز تحقق، ثم معالج تسجيل الأكاديمية من ٤ خطوات ومراجعة التحقق.', 'A verification code, then the 4-step academy onboarding and a verification review.')}
          {kind === 'guardian' && t('رمز تحقق، ثم تربط أكاديمية ابنك حسابك بدعوة — وأنت من يمنح الموافقات.', 'A verification code; your child’s academy then links your account by invitation — and you grant consent.')}
          {kind === 'scout' && t('رمز تحقق، ثم التحقق من النادي قبل رؤية أي ملف للكشّافين.', 'A verification code, then club verification before you see any scouts-only profile.')}
          {kind === 'organizer' && t('رمز تحقق، ثم إنشاء بطولتك الأولى وجدول المباريات.', 'A verification code, then you set up your first tournament and fixtures.')}
        </p>
        <Field label={t('الاسم الكامل', 'Full name')} htmlFor="su-name" error={errors.name} required>
          <Input id="su-name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('رقم الجوال', 'Mobile number')} htmlFor="su-phone" error={errors.phone} required>
            <Input id="su-phone" dir="ltr" inputMode="tel" placeholder="+20 1X XXXX XXXX" value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} className="text-start" />
          </Field>
          <Field label={t('البريد الإلكتروني (اختياري)', 'Email (optional)')} htmlFor="su-email" error={errors.email}>
            <Input id="su-email" dir="ltr" type="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} className="text-start" />
          </Field>
        </div>
        <Field label={t('كلمة المرور', 'Password')} htmlFor="su-pw" error={errors.pw} required>
          <PasswordInput id="su-pw" value={form.pw} onChange={set('pw')} aria-invalid={!!errors.pw} autoComplete="new-password" />
          <div className="mt-1 flex items-center gap-2" aria-live="polite">
            <div className="flex flex-1 gap-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => <span key={i} className={cn('h-1.5 flex-1 rounded-full', i < s ? sColor : 'bg-line')} />)}
            </div>
            <span className="text-[12px] font-bold text-ink-2">{form.pw ? sLabel : t('القوة', 'Strength')}</span>
          </div>
        </Field>
        <div>
          <Checkbox checked={terms} onChange={setTerms} label={t('أوافق على الشروط وسياسة الخصوصية وسياسة حماية القاصرين', 'I accept the terms, privacy policy and child-safeguarding policy')} description={t('نص قانوني توضيحي في النموذج الأولي', 'Illustrative legal text in the prototype')} />
          {errors.terms && <p role="alert" className="mt-1 text-[12px] font-semibold text-error">{errors.terms}</p>}
        </div>
        <Button type="submit" size="lg" block icon={UserPlus}>{t('إنشاء الحساب والمتابعة للتحقق', 'Create account & verify')}</Button>
        <p className="flex items-start gap-2 text-[12px] text-ink-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden />{t('بياناتك لا تُعرض لأي مستخدم آخر. أرقام الهواتف لا تظهر للكشّافين أبدًا.', 'Your details are never shown to other users. Phone numbers are never visible to scouts.')}</p>
      </form>
      <p className="mt-5 text-center text-[14px] text-ink-2">
        {t('لديك حساب؟', 'Already registered?')} <Link to="/auth/sign-in" className="font-bold text-cyan-ink hover:underline">{t('تسجيل الدخول', 'Sign in')}</Link>
      </p>
    </div>
  )
}
