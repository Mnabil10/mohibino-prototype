import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { LogIn, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { ROLES, type RoleId } from '../../lib/roles'
import { Button, Checkbox, Field, Input, PasswordInput, Tabs } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'
import { useSwitchRole } from '../../components/layout/prototype'

export default function SignIn() {
  const { t, tl } = useI18n()
  const navigate = useNavigate()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const [mode, setMode] = useState<'phone' | 'email'>('phone')
  const [id, setId] = useState('')
  const [pw, setPw] = useState('')
  const [remember, setRemember] = useState(true)
  const [errors, setErrors] = useState<{ id?: string; pw?: string }>({})
  const [loading, setLoading] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (!id.trim()) next.id = mode === 'phone' ? t('أدخل رقم الجوال', 'Enter your mobile number') : t('أدخل البريد الإلكتروني', 'Enter your email')
    else if (mode === 'email' && !/^\S+@\S+\.\S+$/.test(id)) next.id = t('صيغة البريد غير صحيحة', 'Email format is invalid')
    if (!pw) next.pw = t('أدخل كلمة المرور', 'Enter your password')
    setErrors(next)
    if (Object.keys(next).length) return
    setLoading(true)
    window.setTimeout(() => navigate(`/auth/otp?to=${mode}`), 700)
  }

  const quick: RoleId[] = ['academy_owner', 'guardian', 'scout', 'media_manager']

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-emerald-soft text-emerald-ink"><LogIn className="size-6" aria-hidden /></span>
      <h1 className="mt-4 text-[26px] font-extrabold">{t('تسجيل الدخول', 'Sign in')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">{t('أهلًا بعودتك. سنرسل رمز تحقق لحماية حسابك وحسابات الأسر المرتبطة به.', 'Welcome back. We send a verification code to protect your account and the families linked to it.')}</p>
      <div className="mt-5">
        <Callout tone="gold">{t('نموذج أولي: أدخل أي قيم — لا تُستخدم بيانات دخول حقيقية ولا تُرسل لأي خادم.', 'Prototype: enter any values — no real credentials are used or sent anywhere.')}</Callout>
      </div>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <Tabs label={t('طريقة الدخول', 'Sign-in method')} value={mode} onChange={(m) => { setMode(m); setId(''); setErrors({}) }} tabs={[{ id: 'phone', label: t('رقم الجوال', 'Mobile number') }, { id: 'email', label: t('البريد الإلكتروني', 'Email') }]} />
        <Field label={mode === 'phone' ? t('رقم الجوال', 'Mobile number') : t('البريد الإلكتروني', 'Email')} htmlFor="si-id" error={errors.id}>
          <Input id="si-id" dir="ltr" inputMode={mode === 'phone' ? 'tel' : 'email'} placeholder={mode === 'phone' ? '+20 1X XXXX XXXX' : 'name@academy.example'} value={id} onChange={(e) => setId(e.target.value)} aria-invalid={!!errors.id} className="text-start" />
        </Field>
        <Field label={t('كلمة المرور', 'Password')} htmlFor="si-pw" error={errors.pw}>
          <PasswordInput id="si-pw" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!errors.pw} autoComplete="current-password" />
        </Field>
        <div className="flex items-center justify-between gap-3">
          <Checkbox checked={remember} onChange={setRemember} label={t('تذكرني', 'Remember me')} />
          <button type="button" className="text-[13px] font-bold text-cyan-ink hover:underline" onClick={() => toast({ title: t('تم إرسال رابط إعادة التعيين (محاكاة)', 'Reset link sent (simulated)'), body: t('لا تُرسل رسائل فعلية في النموذج.', 'No real messages are sent in the prototype.'), tone: 'info' })}>
            {t('نسيت كلمة المرور؟', 'Forgot password?')}
          </button>
        </div>
        <Button type="submit" size="lg" block icon={LogIn} loading={loading}>{t('متابعة إلى رمز التحقق', 'Continue to verification')}</Button>
        <p className="flex items-start gap-2 text-[12px] text-ink-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden />{t('لا نشارك رقمك مع أي كشّاف أو نادٍ — التواصل يمر دائمًا عبر الأكاديمية.', 'We never share your number with scouts or clubs — contact always goes through the academy.')}</p>
      </form>
      <p className="mt-5 text-center text-[14px] text-ink-2">
        {t('ليس لديك حساب؟', 'No account?')} <Link to="/auth/sign-up" className="font-bold text-cyan-ink hover:underline">{t('أنشئ حسابًا', 'Create one')}</Link>
      </p>
      <div className="mt-8 rounded-2xl border border-line bg-surface-2 p-4">
        <p className="text-[13px] font-bold text-ink-2">{t('أو جرّب النموذج مباشرة بدور تجريبي', 'Or try the prototype directly as a demo role')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {quick.map((r) => <Button key={r} variant="secondary" size="sm" onClick={() => switchRole(r)}>{tl(ROLES[r].label)}</Button>)}
        </div>
        <Link to="/auth/role" className="mt-3 inline-block text-[13px] font-bold text-cyan-ink hover:underline">{t('كل الأدوار', 'All roles')}</Link>
      </div>
    </div>
  )
}
