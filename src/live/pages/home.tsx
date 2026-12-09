import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Building2, ChevronLeft, ChevronRight, Mail, UserRound } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Button, Card, Field, Input } from '../../components/ui/primitives'
import { Callout } from '../../components/ui/feedback'
import { contextAllowed, useSession, type LiveContext } from '../session'
import { Loading, PageTitle, Problem, useErrorText } from '../ui'

const pathFor = (c: LiveContext) => (c.kind === 'academy' ? `/academy/${c.academyId}` : `/child/${c.playerId}`)

/** `/`: go to the remembered context if it is still allowed, or to the picker. */
export function HomeRedirect() {
  const { token, me, loadingMe, meError, refreshMe, context } = useSession()
  if (!token) return <Navigate to="/login" replace />
  if (!me && meError && !loadingMe) return <Problem error={meError} onRetry={() => void refreshMe()} />
  if (loadingMe || !me) return <Loading />
  if (context && contextAllowed(me, context)) return <Navigate to={pathFor(context)} replace />
  const all: LiveContext[] = [...me.academies.map((a) => ({ kind: 'academy' as const, academyId: a.id })), ...me.children.map((c) => ({ kind: 'child' as const, playerId: c.id }))]
  if (all.length === 1 && me.pendingInvites === 0) return <Navigate to={pathFor(all[0])} replace />
  return <Navigate to="/choose" replace />
}

/**
 * Roles come from the server (`/me`). One person can be staff in several academies and a guardian
 * at the same time; they choose where they are working. There is no role switcher.
 */
export function ChoosePage() {
  const { token, me, loadingMe, meError, setContext, refreshMe } = useSession()
  const { t, dir } = useI18n()
  const navigate = useNavigate()
  if (!token) return <Navigate to="/login" replace />
  if (loadingMe) return <Loading />
  if (!me) return <Problem error={meError ?? new Error('me')} onRetry={() => void refreshMe()} />
  const Chevron = dir === 'rtl' ? ChevronLeft : ChevronRight
  const go = (c: LiveContext) => {
    setContext(c)
    navigate(pathFor(c))
  }
  const roleLabel = (r: string) => (r === 'owner' ? t('مالك', 'Owner') : t('مدرب', 'Coach'))
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <PageTitle title={t('أين تريد أن تعمل؟', 'Where do you want to work?')} subtitle={me.user.phone} />
      {me.pendingInvites > 0 && (
        <Callout tone="gold" icon={Mail} title={t(`لديك ${me.pendingInvites} دعوة`, `You have ${me.pendingInvites} invitation(s)`)}>
          {t('افتح رابط الدعوة الذي أرسلته لك الأكاديمية لتقبلها.', 'Open the invitation link the academy sent you to accept it.')}
        </Callout>
      )}
      {me.academies.length > 0 && (
        <section aria-labelledby="acad-h" className="space-y-2">
          <h2 id="acad-h" className="text-[13px] font-extrabold uppercase tracking-wide text-ink-2">{t('الأكاديميات', 'Academies')}</h2>
          {me.academies.map((a) => (
            <button key={a.id} type="button" onClick={() => go({ kind: 'academy', academyId: a.id })} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-start hover:border-line-strong">
              <Building2 className="size-5 text-emerald-ink" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-ink">{a.name}</span>
                <span className="block text-[12.5px] text-ink-2">{roleLabel(a.role)}</span>
              </span>
              <Chevron className="size-4 text-ink-2" aria-hidden />
            </button>
          ))}
        </section>
      )}
      {me.children.length > 0 && (
        <section aria-labelledby="kids-h" className="space-y-2">
          <h2 id="kids-h" className="text-[13px] font-extrabold uppercase tracking-wide text-ink-2">{t('أبنائي', 'My children')}</h2>
          {me.children.map((c) => (
            <button key={c.id} type="button" onClick={() => go({ kind: 'child', playerId: c.id })} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-start hover:border-line-strong">
              <UserRound className="size-5 text-cyan-ink" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-ink">{c.displayName}</span>
                <span className="block text-[12.5px] text-ink-2">{c.academyName} · {t('ولي أمر', 'Guardian')}</span>
              </span>
              <Chevron className="size-4 text-ink-2" aria-hidden />
            </button>
          ))}
        </section>
      )}
      {me.academies.length === 0 && me.children.length === 0 && me.pendingInvites === 0 && (
        <Callout tone="info">{t('حسابك غير مرتبط بأكاديمية أو بطفل بعد. إن كنت ولي أمر، افتح رابط الدعوة من الأكاديمية.', 'Your account is not linked to an academy or a child yet. If you are a guardian, open the invitation link from the academy.')}</Callout>
      )}
      <CreateAcademy onCreated={async (id) => { await refreshMe(); go({ kind: 'academy', academyId: id }) }} />
    </div>
  )
}

function CreateAcademy({ onCreated }: { onCreated: (id: string) => Promise<void> }) {
  const { api } = useSession()
  const { t } = useI18n()
  const errorText = useErrorText()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { academy } = await api.createAcademy(name.trim(), city.trim() || undefined)
      await onCreated(academy.id)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  if (!open)
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        {t('+ إنشاء أكاديمية', '+ Create an academy')}
      </Button>
    )
  return (
    <Card className="p-5">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-[15px] font-extrabold">{t('أكاديمية جديدة', 'New academy')}</h2>
        <Field label={t('الاسم', 'Name')} htmlFor="acad-name" required>
          <Input id="acad-name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} required />
        </Field>
        <Field label={t('المدينة', 'City')} htmlFor="acad-city">
          <Input id="acad-city" value={city} onChange={(e) => setCity(e.target.value)} />
        </Field>
        {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
        <Button type="submit" loading={busy} disabled={name.trim().length < 2}>
          {t('إنشاء', 'Create')}
        </Button>
      </form>
    </Card>
  )
}
