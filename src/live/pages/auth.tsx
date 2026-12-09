import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { MailOpen, Send, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Button, Card, Checkbox, Field, Input, OtpInput } from '../../components/ui/primitives'
import { Callout } from '../../components/ui/feedback'
import { ApiError } from '../api'
import { useSession } from '../session'
import type { OtpChallenge } from '../types'
import { useResource } from '../useResource'
import { Loading, PageTitle, Problem, useErrorText } from '../ui'

/** Accepts "+201001234567", "01001234567" (Egypt) or with spaces/dashes; returns E.164 or null. */
export function normalizePhone(raw: string): string | null {
  let v = raw.replace(/[\s\-()]/g, '')
  v = v.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  if (/^00\d+$/.test(v)) v = `+${v.slice(2)}`
  if (/^01\d{9}$/.test(v)) v = `+20${v.slice(1)}`
  return /^\+[1-9]\d{7,14}$/.test(v) ? v : null
}

const safeNext = (next: string | null) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/')

/** Seconds left until `until`; `from` is when it started, so the first render is not stale. */
function useCountdown(until: number | null, from: number) {
  const [tick, setNow] = useState(() => Date.now())
  const now = Math.max(tick, from)
  useEffect(() => {
    if (!until) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [until])
  return until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0
}

export function LoginPage() {
  const { api, token, signIn, endedBecause } = useSession()
  const { t, n } = useI18n()
  const errorText = useErrorText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [phoneInput, setPhoneInput] = useState('')
  const [agree, setAgree] = useState(false)
  const [challenge, setChallenge] = useState<(OtpChallenge & { phone: string; resendAt: number; sentAt: number }) | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const resendIn = useCountdown(challenge?.resendAt ?? null, challenge?.sentAt ?? 0)
  const expiresIn = useCountdown(challenge ? Date.parse(challenge.expiresAt) : null, challenge?.sentAt ?? 0)

  if (token) return <Navigate to={next} replace />

  const phone = normalizePhone(phoneInput)
  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!phone || !agree) return
    setBusy(true)
    setError(null)
    try {
      const c = await api.requestOtp(phone)
      const sentAt = Date.now()
      setChallenge({ ...c, phone, sentAt, resendAt: sentAt + c.resendAfterSeconds * 1000 })
      setCode('')
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  const verify = async (e: FormEvent) => {
    e.preventDefault()
    if (!challenge || code.length !== 6) return
    setBusy(true)
    setError(null)
    try {
      const res = await api.verifyOtp(challenge.challengeId, challenge.phone, code)
      await signIn(res.token)
      navigate(next, { replace: true })
    } catch (err) {
      setError(err)
      if (err instanceof ApiError && (err.code === 'code_expired' || err.code === 'otp_locked')) setCode('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <PageTitle title={t('تسجيل الدخول', 'Log in')} subtitle={t('برقم الموبايل وكود يصلك على Telegram. لا توجد كلمة مرور.', 'With your mobile number and a code sent on Telegram. No password.')} />
      {endedBecause && (
        <Callout tone="info">
          {endedBecause === 'logged_out_everywhere'
            ? t('تم تسجيل الخروج من كل الأجهزة.', 'You were logged out on every device.')
            : errorText(new ApiError(401, endedBecause, ''))}
        </Callout>
      )}
      {!challenge ? (
        <Card className="p-5">
          <form onSubmit={send} className="space-y-4" noValidate>
            <Field label={t('رقم الموبايل', 'Mobile number')} htmlFor="phone" hint={t('مثال: 01001234567 أو +201001234567', 'e.g. 01001234567 or +201001234567')} error={phoneInput && !phone ? t('اكتب الرقم بصيغة صحيحة.', 'Enter a valid number.') : undefined} required>
              <Input id="phone" dir="ltr" inputMode="tel" autoComplete="tel" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} aria-invalid={!!phoneInput && !phone} />
            </Field>
            <Callout tone="info" icon={Send} title={t('الكود يصل على Telegram', 'The code arrives on Telegram')}>
              {t('نرسل كود الدخول فقط من حساب "Verification Codes" الرسمي على Telegram. يجب أن يكون Telegram مثبتًا على هذا الرقم. لا نرسل عبر Telegram أي فيديو أو تقرير أو بيانات عن الطفل.', 'We only send the login code, from Telegram’s official “Verification Codes” account. Telegram must be installed on this number. We never send videos, reports or anything about a child through Telegram.')}
            </Callout>
            <Checkbox checked={agree} onChange={setAgree} label={t('أوافق على استلام كود الدخول على Telegram لهذا الرقم', 'I agree to receive the login code on Telegram for this number')} />
            {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
            <Button type="submit" block size="lg" disabled={!phone || !agree} loading={busy}>
              {t('أرسل الكود', 'Send code')}
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="p-5">
          <form onSubmit={verify} className="space-y-4">
            <p className="text-[14px] text-ink">
              {t('أدخل الكود المرسل إلى', 'Enter the code sent to')} <bdi dir="ltr" className="font-bold">{challenge.phone}</bdi>
            </p>
            {challenge.channel === 'console' && (
              <Callout tone="warn" title={t('بيئة تطوير', 'Development environment')}>
                {t('لا يُرسل الكود فعليًا: تجده في سجل الخادم.', 'No code is really sent: find it in the server log.')}
              </Callout>
            )}
            {challenge.delivery === 'unknown' && (
              <Callout tone="info">{t('قد تتأخر الرسالة قليلًا. انتظر قبل طلب كود جديد.', 'The message may take a little while. Wait before asking for a new code.')}</Callout>
            )}
            <OtpInput value={code} onChange={setCode} label={t('كود الدخول', 'Login code')} />
            <p className="text-center text-[12.5px] text-ink-2" aria-live="polite">
              {expiresIn > 0 ? t(`ينتهي الكود خلال ${n(Math.floor(expiresIn / 60))}:${String(expiresIn % 60).padStart(2, '0')}`, `Code expires in ${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, '0')}`) : t('انتهت صلاحية الكود.', 'The code expired.')}
            </p>
            {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
            <Button type="submit" block size="lg" disabled={code.length !== 6 || expiresIn === 0} loading={busy}>
              {t('دخول', 'Log in')}
            </Button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setChallenge(null); setError(null) }}>
                {t('تغيير الرقم', 'Change number')}
              </Button>
              <Button variant="secondary" size="sm" disabled={resendIn > 0 || busy} onClick={() => void send()}>
                {resendIn > 0 ? t(`إعادة الإرسال بعد ${n(resendIn)} ث`, `Resend in ${resendIn}s`) : t('إعادة إرسال الكود', 'Resend code')}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}

/** `#/invite/<token>`: preview (public), log in with the invited number, accept. */
export function InvitePage() {
  const { token: inviteToken = '' } = useParams()
  const { api, token, me, refreshMe, setContext, signOut } = useSession()
  const { t, d } = useI18n()
  const errorText = useErrorText()
  const navigate = useNavigate()
  const preview = useResource(`invite:${inviteToken}`, (signal) => api.invite(inviteToken, signal))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const accept = async () => {
    setBusy(true)
    setError(null)
    try {
      const res = await api.acceptInvite(inviteToken)
      await refreshMe()
      setContext({ kind: 'child', playerId: res.player.id })
      navigate(`/child/${res.player.id}/consent`, { replace: true })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  if (preview.loading) return <Loading />
  if (preview.error) return <Problem error={preview.error} />
  const invite = preview.data!.invite
  const mismatch = error instanceof ApiError && error.code === 'phone_mismatch'
  return (
    <div className="mx-auto max-w-md space-y-5">
      <PageTitle title={t('دعوة من الأكاديمية', 'Invitation from the academy')} />
      <Card className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-soft text-emerald-ink">
            <MailOpen className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[16px] font-extrabold text-ink">{invite.academyName}</p>
            <p className="text-[13px] text-ink-2">
              {t('للرقم', 'For the number')} <bdi dir="ltr">{invite.phone}</bdi> · {t('صالحة حتى', 'valid until')} {d(invite.expiresAt)}
            </p>
          </div>
        </div>
        <Callout tone="info" icon={ShieldCheck}>
          {t('بعد القبول ستقرأ موافقة "ملف التطور الخاص" وتقرر بنفسك. لا يظهر أي محتوى عن طفلك قبل موافقتك.', 'After accepting, you will read the “private development profile” consent and decide yourself. Nothing about your child is shown before you agree.')}
        </Callout>
        {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
        {!token ? (
          <Button block size="lg" onClick={() => navigate(`/login?next=${encodeURIComponent(`/invite/${inviteToken}`)}`)}>
            {t('سجّل الدخول بهذا الرقم', 'Log in with this number')}
          </Button>
        ) : mismatch ? (
          <Button block variant="secondary" onClick={() => { signOut(); navigate(`/login?next=${encodeURIComponent(`/invite/${inviteToken}`)}`) }}>
            {t('سجّل الدخول برقم آخر', 'Log in with another number')}
          </Button>
        ) : (
          <Button block size="lg" loading={busy} disabled={!me} onClick={accept}>
            {t('قبول الدعوة', 'Accept the invitation')}
          </Button>
        )}
      </Card>
    </div>
  )
}
