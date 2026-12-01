import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { MessageSquareLock, RotateCw, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { Button, OtpInput } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'

export default function Otp() {
  const { t, tl } = useI18n()
  const { state, actions } = useStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [seconds, setSeconds] = useState(45)
  const via = params.get('to') === 'email' ? 'email' : 'phone'
  const roleParam = params.get('role') as RoleId | null
  const role: RoleId = roleParam && roleParam in ROLES ? roleParam : state.role
  const next = params.get('next') ?? ROLES[role].home

  useEffect(() => {
    if (seconds <= 0) return
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [seconds])

  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (code.length < 6) {
      setError(t('أدخل الرمز المكوّن من ٦ أرقام', 'Enter the 6-digit code'))
      return
    }
    setError('')
    setLoading(true)
    window.setTimeout(() => {
      if (role !== state.role) actions.setRole(role)
      toast({ title: t('تم التحقق بنجاح', 'Verified successfully'), body: `${tl(ROLES[role].persona)} — ${tl(ROLES[role].label)}`, tone: 'ok' })
      navigate(next)
    }, 900)
  }

  return (
    <div>
      <span className="grid size-12 place-items-center rounded-2xl bg-emerald-soft text-emerald-ink">
        <MessageSquareLock className="size-6" aria-hidden />
      </span>
      <h1 className="mt-4 text-[26px] font-extrabold">{t('أدخل رمز التحقق', 'Enter verification code')}</h1>
      <p className="mt-1 text-[14px] text-ink-2">
        {t('أرسلنا رمزًا من ٦ أرقام إلى', 'We sent a 6-digit code to')}{' '}
        <bdi dir="ltr" className="font-bold text-ink num">{via === 'email' ? 'f•••@academy.example' : '+20 1• •••• •412'}</bdi>. {t('صالح لمدة ١٠ دقائق.', 'Valid for 10 minutes.')}
      </p>
      <form onSubmit={verify} noValidate className="mt-8 space-y-5">
        <OtpInput value={code} onChange={(v) => { setCode(v); if (error) setError('') }} label={t('رمز التحقق', 'Verification code')} />
        {error && <p role="alert" className="text-center text-[13px] font-semibold text-error">{error}</p>}
        <Callout tone="gold">{t('نموذج أولي: أي ٦ أرقام تعمل (مثل 123456).', 'Prototype: any 6 digits work (e.g. 123456).')}</Callout>
        <Button type="submit" size="lg" block icon={ShieldCheck} loading={loading}>{loading ? t('جارٍ التحقق…', 'Verifying…') : t('تحقق ومتابعة', 'Verify and continue')}</Button>
      </form>
      <div className="mt-5 text-center text-[14px]" aria-live="polite">
        {seconds > 0 ? (
          <p className="text-ink-2">
            {t('يمكنك إعادة الإرسال خلال', 'You can resend in')} <bdi dir="ltr" className="font-bold num text-ink">0:{String(seconds).padStart(2, '0')}</bdi>
          </p>
        ) : (
          <Button
            variant="ghost"
            icon={RotateCw}
            onClick={() => {
              setSeconds(45)
              setCode('')
              toast({ title: t('تم إرسال رمز جديد (محاكاة)', 'New code sent (simulated)'), tone: 'info' })
            }}
          >
            {t('إعادة إرسال الرمز', 'Resend code')}
          </Button>
        )}
      </div>
    </div>
  )
}
