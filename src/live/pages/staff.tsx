import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Outlet, useNavigate, useParams, useSearchParams } from 'react-router'
import { CalendarCheck, CheckCircle2, ClipboardCheck, Copy, FileText, Film, Send, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Badge, Button, Card, CardHeader, Field, Input, RadioGroup, Select, TabPanel, Tabs, Textarea } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, EmptyState, useToast } from '../../components/ui/feedback'
import type { OtherChildrenCheck } from '../api'
import { useSession } from '../session'
import type { ConsentScope, ConsentScopeState, Report } from '../types'
import { useResource } from '../useResource'
import { Loading, PageTitle, Problem, UploadPanel, VideoPlayer, useErrorText } from '../ui'
import { StaffCardTab, useCardLabels } from './card'

/** Current month in the academy's time zone. */
export function monthIn(timeZone: string | null | undefined, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone ?? 'Africa/Cairo', year: 'numeric', month: '2-digit' }).formatToParts(date)
  return { year: Number(parts.find((p) => p.type === 'year')!.value), month: Number(parts.find((p) => p.type === 'month')!.value) }
}

export function ConsentBadge({ consent }: { consent?: Record<ConsentScope, ConsentScopeState> }) {
  const { t } = useI18n()
  const p = consent?.profile
  if (p?.current) return <Badge tone="ok" dot>{t('موافقة سارية', 'Consent given')}</Badge>
  if (p?.needsReconsent) return <Badge tone="warn" dot>{t('تحتاج موافقة جديدة', 'Needs new consent')}</Badge>
  if (p && !p.granted && p.at) return <Badge tone="err" dot>{t('سُحبت الموافقة', 'Consent withdrawn')}</Badge>
  return <Badge tone="neutral" dot>{t('بانتظار ولي الأمر', 'Waiting for the guardian')}</Badge>
}

/** Staff area of one academy; refuses academies the server does not list for this user. */
export function AcademyGuard() {
  const { academyId = '' } = useParams()
  const { me, loadingMe, meError, refreshMe, token, context, setContext } = useSession()
  const { t } = useI18n()
  const allowed = !!me?.academies.some((a) => a.id === academyId)
  useEffect(() => {
    if (allowed && (context?.kind !== 'academy' || context.academyId !== academyId)) setContext({ kind: 'academy', academyId })
  }, [allowed, academyId, context, setContext])
  if (!token) return <Navigate to="/login" replace />
  if (!me && meError && !loadingMe) return <Problem error={meError} onRetry={() => void refreshMe()} />
  if (loadingMe || !me) return <Loading />
  if (!allowed)
    return (
      <EmptyState
        title={t('لا تملك صلاحية على هذه الأكاديمية', 'You don’t have access to this academy')}
        action={<Link className="font-bold text-cyan-ink" to="/choose">{t('اختر مكانًا آخر', 'Choose another place')}</Link>}
      />
    )
  return <Outlet />
}

function useAcademy() {
  const { academyId = '' } = useParams()
  const { me } = useSession()
  return { academyId, academy: me?.academies.find((a) => a.id === academyId) }
}

function CopyLink({ url }: { url: string }) {
  const { t } = useI18n()
  const toast = useToast()
  return (
    <div className="space-y-2 rounded-xl border border-emerald/40 bg-emerald-soft/40 p-3">
      <p className="text-[13px] font-bold text-ink">{t('رابط الدعوة', 'Invitation link')}</p>
      <div className="flex gap-2">
        <Input readOnly dir="ltr" value={url} aria-label={t('رابط الدعوة', 'Invitation link')} onFocus={(e) => e.currentTarget.select()} />
        <Button
          variant="secondary"
          icon={Copy}
          onClick={() =>
            void navigator.clipboard?.writeText(url).then(
              () => toast({ title: t('تم النسخ', 'Copied'), tone: 'ok' }),
              () => toast({ title: t('انسخ الرابط يدويًا', 'Copy the link manually'), tone: 'warn' }),
            )
          }
        >
          {t('نسخ', 'Copy')}
        </Button>
      </div>
      <p className="text-[12px] text-ink-2">{t('أرسل الرابط بنفسك لولي الأمر (واتساب أو يدويًا). التطبيق لا يرسل أي رسالة.', 'Send the link to the guardian yourself (WhatsApp or in person). The app sends no message.')}</p>
    </div>
  )
}

export function AcademyHome() {
  const { academyId, academy } = useAcademy()
  const { api } = useSession()
  const { t } = useI18n()
  const errorText = useErrorText()
  const players = useResource(`players:${academyId}`, (s) => api.players(academyId, s))
  const teams = useResource(`teams:${academyId}`, (s) => api.teams(academyId, s))
  const queue = useResource(`queue:${academyId}`, (s) => api.reviewQueue(academyId, s))
  const subs = useResource(`subs:${academyId}`, (s) => api.submissionQueue(academyId, s))
  const [form, setForm] = useState({ displayName: '', birthYear: '', teamId: '', defaultNumber: '', guardianPhone: '' })
  const [teamName, setTeamName] = useState('')
  const [invite, setInvite] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const addPlayer = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const res = await api.addPlayer(academyId, {
        displayName: form.displayName.trim(),
        birthYear: Number(form.birthYear),
        guardianPhone: form.guardianPhone.trim(),
        ...(form.teamId ? { teamId: form.teamId } : {}),
        ...(form.defaultNumber ? { defaultNumber: Number(form.defaultNumber) } : {}),
      })
      setInvite(res.invite.url)
      setForm({ displayName: '', birthYear: '', teamId: form.teamId, defaultNumber: '', guardianPhone: '' })
      players.reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  const addTeam = async () => {
    try {
      await api.createTeam(academyId, teamName.trim(), teamName.trim())
      setTeamName('')
      teams.reload()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <div className="space-y-6">
      <PageTitle title={academy?.name} subtitle={academy?.role === 'owner' ? t('مالك', 'Owner') : t('مدرب', 'Coach')} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to={`/academy/${academyId}/review`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
          <Film className="size-5 text-emerald-ink" aria-hidden />
          <span className="flex-1 font-extrabold">{t('مقاطع بانتظار المراجعة', 'Clips waiting for review')}</span>
          <Badge tone={queue.data?.items.length ? 'warn' : 'neutral'}>{queue.data?.items.length ?? '…'}</Badge>
        </Link>
        <Link to={`/academy/${academyId}/submissions`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
          <ClipboardCheck className="size-5 text-cyan-ink" aria-hidden />
          <span className="flex-1 font-extrabold">{t('فيديوهات تمارين للمراجعة', 'Exercise videos to review')}</span>
          <Badge tone={subs.data?.items.length ? 'warn' : 'neutral'}>{subs.data?.items.length ?? '…'}</Badge>
        </Link>
        <Link to={`/academy/${academyId}/attendance`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
          <CalendarCheck className="size-5 text-gold-ink" aria-hidden />
          <span className="flex-1 font-extrabold">{t('تسجيل الحضور', 'Take attendance')}</span>
        </Link>
      </div>

      <Card>
        <CardHeader icon={Users} title={t('اللاعبون', 'Players')} />
        <div className="px-5 pb-5">
          {players.loading ? (
            <Loading />
          ) : players.error ? (
            <Problem error={players.error} onRetry={players.reload} />
          ) : players.data!.players.length === 0 ? (
            <EmptyState compact title={t('لا يوجد لاعبون بعد', 'No players yet')} body={t('أضف أول لاعب بالأسفل.', 'Add the first player below.')} />
          ) : (
            <ul className="divide-y divide-line">
              {players.data!.players.map((p) => (
                <li key={p.id}>
                  <Link to={`/academy/${academyId}/players/${p.id}`} className="flex flex-wrap items-center gap-3 py-3 hover:text-cyan-ink">
                    <span className="min-w-0 flex-1 font-bold">
                      {p.displayName} {p.defaultNumber !== null && <span className="text-ink-2">#{p.defaultNumber}</span>}
                    </span>
                    <ConsentBadge consent={p.consent} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title={t('إضافة لاعب ودعوة ولي الأمر', 'Add a player and invite the guardian')} subtitle={t('اسم عرض وسنة الميلاد فقط عن الطفل.', 'Only a display name and birth year about the child.')} />
        <form onSubmit={addPlayer} className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
          <Field label={t('اسم العرض', 'Display name')} htmlFor="p-name" required>
            <Input id="p-name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} required />
          </Field>
          <Field label={t('سنة الميلاد', 'Birth year')} htmlFor="p-year" required>
            <Input id="p-year" inputMode="numeric" dir="ltr" value={form.birthYear} onChange={(e) => setForm({ ...form, birthYear: e.target.value.replace(/\D/g, '').slice(0, 4) })} required />
          </Field>
          <Field label={t('الفريق', 'Team')} htmlFor="p-team">
            <Select id="p-team" value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })} options={[{ value: '', label: t('بدون', 'None') }, ...(teams.data?.teams ?? []).map((tm) => ({ value: tm.id, label: tm.name }))]} />
          </Field>
          <Field label={t('رقم القميص', 'Shirt number')} htmlFor="p-num">
            <Input id="p-num" inputMode="numeric" dir="ltr" value={form.defaultNumber} onChange={(e) => setForm({ ...form, defaultNumber: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
          </Field>
          <Field label={t('موبايل ولي الأمر', 'Guardian’s mobile')} htmlFor="p-phone" hint="+201001234567" required className="sm:col-span-2">
            <Input id="p-phone" dir="ltr" inputMode="tel" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} required />
          </Field>
          {error !== null && <div className="sm:col-span-2"><Callout tone="err">{errorText(error)}</Callout></div>}
          <div className="sm:col-span-2">
            <Button type="submit" loading={busy} disabled={!form.displayName.trim() || form.birthYear.length !== 4 || !form.guardianPhone.trim()}>
              {t('إضافة وإنشاء رابط الدعوة', 'Add and create the invitation link')}
            </Button>
          </div>
          {invite && <div className="sm:col-span-2"><CopyLink url={invite} /></div>}
        </form>
        {academy?.role === 'owner' && (
          <div className="flex flex-wrap items-end gap-2 border-t border-line px-5 py-4">
            <Field label={t('فريق جديد', 'New team')} htmlFor="t-name" className="min-w-48 flex-1">
              <Input id="t-name" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="U12" />
            </Field>
            <Button variant="secondary" disabled={teamName.trim().length < 1} onClick={() => void addTeam()}>
              {t('إضافة فريق', 'Add team')}
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}


/** Keyed by player id in the router, so nothing from the previous child survives a switch. */
export function StaffPlayer() {
  const { academyId, academy } = useAcademy()
  const { playerId = '' } = useParams()
  const { api } = useSession()
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const tab = (['card', 'clips', 'exercises', 'notes', 'reports'] as const).find((x) => x === params.get('tab')) ?? 'clips'
  const info = useResource(`player:${playerId}`, (s) => api.player(playerId, s))
  const [link, setLink] = useState<string | null>(null)
  if (info.loading) return <Loading />
  if (info.error) return <Problem error={info.error} onRetry={info.reload} />
  const { player, consent, guardians } = info.data!
  if (player.academyId !== academyId) return <Navigate to={`/academy/${player.academyId}/players/${player.id}`} replace />
  const consented = consent.profile.current
  return (
    <div className="space-y-5">
      <PageTitle title={player.displayName} subtitle={<ConsentBadge consent={consent} />} action={<Link to={`/academy/${academyId}`} className="text-[13px] font-bold text-cyan-ink">{t('كل اللاعبين', 'All players')}</Link>} />
      <Card className="p-4">
        <p className="mb-2 text-[13px] font-extrabold text-ink-2">{t('أولياء الأمور', 'Guardians')}</p>
        <ul className="space-y-2">
          {(guardians ?? []).map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-2 text-[13.5px]">
              <bdi dir="ltr">{g.phone}</bdi>
              <Badge tone={g.status === 'active' ? 'ok' : g.status === 'invited' ? 'info' : 'neutral'}>{g.status === 'active' ? t('مرتبط', 'Linked') : g.status === 'invited' ? (g.inviteExpired ? t('الدعوة انتهت', 'Invite expired') : t('مدعو', 'Invited')) : g.status}</Badge>
              {g.status === 'invited' && (
                <Button size="sm" variant="ghost" onClick={() => void api.reinvite(player.id, g.id).then((r) => setLink(r.invite.url))}>
                  {t('رابط جديد', 'New link')}
                </Button>
              )}
            </li>
          ))}
        </ul>
        {link && <div className="mt-3"><CopyLink url={link} /></div>}
      </Card>
      {!consented && <Callout tone="warn">{t('لا يمكن رفع أو إضافة أي شيء عن هذا الطفل قبل موافقة ولي الأمر.', 'Nothing can be uploaded or added for this child before the guardian consents.')}</Callout>}
      <Tabs
        idBase="staff-player"
        label={t('أقسام اللاعب', 'Player sections')}
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        tabs={[
          { id: 'clips', label: t('مقاطع التدريب', 'Training clips') },
          { id: 'exercises', label: t('التمارين', 'Exercises') },
          { id: 'notes', label: t('الملاحظات', 'Notes') },
          { id: 'reports', label: t('التقارير', 'Reports') },
          { id: 'card', label: t('التقييم والكارت', 'Rating and card') },
        ]}
      />
      <TabPanel idBase="staff-player" tabId={tab} className="focus:outline-none">
        {tab === 'clips' && <ClipsTab playerId={player.id} consented={consented} />}
        {tab === 'card' && <StaffCardTab player={player} consented={consented} timezone={academy?.timezone} onPlayerChanged={info.reload} />}
        {tab === 'exercises' && <ExercisesTab academyId={academyId} playerId={player.id} consented={consented} />}
        {tab === 'notes' && <NotesTab playerId={player.id} consented={consented} />}
        {tab === 'reports' && <ReportsTab academyId={academyId} playerId={player.id} consented={consented} timezone={academy?.timezone} />}
      </TabPanel>
    </div>
  )
}

const reviewLabel = (t: (a: string, b: string) => string, s?: string) =>
  s === 'approved' ? t('معتمد', 'Approved') : s === 'rejected' ? t('مرفوض', 'Rejected') : t('بانتظار المراجعة', 'Waiting for review')

function ClipsTab({ playerId, consented }: { playerId: string; consented: boolean }) {
  const { api } = useSession()
  const { t, d } = useI18n()
  const clips = useResource(`clips:${playerId}`, (s) => api.trainingClips(playerId, s))
  const [caption, setCaption] = useState('')
  return (
    <div className="space-y-4">
      {consented && (
        <>
          <Field label={t('عنوان المقطع (اختياري)', 'Clip caption (optional)')} htmlFor="cap">
            <Input id="cap" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} />
          </Field>
          <UploadPanel
            label={t('رفع مقطع تدريب', 'Upload a training clip')}
            start={(fingerprint, file) => api.startTrainingUpload(playerId, { sizeBytes: file.size, contentType: file.type, fingerprint, otherChildrenAck: true, ...(caption.trim() ? { caption: caption.trim() } : {}) })}
            onDone={() => {
              setCaption('')
              clips.reload()
            }}
          />
        </>
      )}
      {clips.loading ? (
        <Loading />
      ) : clips.error ? (
        <Problem error={clips.error} onRetry={clips.reload} />
      ) : clips.data!.items.length === 0 ? (
        <EmptyState compact title={t('لا توجد مقاطع بعد', 'No clips yet')} />
      ) : (
        <ul className="space-y-2">
          {clips.data!.items.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3 text-[13.5px]">
              <span className="min-w-0 flex-1 font-bold">{c.caption ?? t('مقطع تدريب', 'Training clip')}</span>
              <span className="text-ink-2">{d(c.createdAt)}</span>
              {c.status === 'failed' ? (
                <Badge tone="err">{t('فشل الرفع: الملف غير صالح', 'Upload failed: invalid file')}</Badge>
              ) : c.status !== 'ready' ? (
                <Badge tone="info">{t('الرفع لم يكتمل', 'Upload not finished')}</Badge>
              ) : (
                <Badge tone={c.reviewStatus === 'approved' ? 'ok' : c.reviewStatus === 'rejected' ? 'err' : 'warn'}>{reviewLabel(t, c.reviewStatus)}</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ExercisesTab({ academyId, playerId, consented }: { academyId: string; playerId: string; consented: boolean }) {
  const { api } = useSession()
  const { t, lang, d } = useI18n()
  const errorText = useErrorText()
  const library = useResource(`exercises:${academyId}`, (s) => api.exercises(academyId, s))
  const list = useResource(`assignments:${playerId}`, (s) => api.assignments(playerId, s))
  const [exerciseId, setExerciseId] = useState('')
  const [dueOn, setDueOn] = useState(() => new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10))
  const [coachNote, setCoachNote] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const assign = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await api.assign(playerId, { exerciseId, dueOn, ...(coachNote.trim() ? { coachNote: coachNote.trim() } : {}) })
      setCoachNote('')
      list.reload()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  const statusText: Record<string, string> = { assigned: t('بانتظار الفيديو', 'Waiting for the video'), submitted: t('بانتظار مراجعتك', 'Waiting for your review'), reviewed: t('تمت المراجعة', 'Reviewed'), cancelled: t('أُلغي', 'Cancelled') }
  return (
    <div className="space-y-4">
      {consented && (
        <Card className="p-4">
          <form onSubmit={assign} className="grid gap-3 sm:grid-cols-2">
            <Field label={t('التمرين', 'Exercise')} htmlFor="ex" required className="sm:col-span-2">
              <Select id="ex" value={exerciseId} onChange={(e) => setExerciseId(e.target.value)} options={[{ value: '', label: t('اختر تمرينًا', 'Choose an exercise') }, ...(library.data?.exercises ?? []).map((x) => ({ value: x.id, label: lang === 'ar' ? x.titleAr : x.titleEn }))]} />
            </Field>
            <Field label={t('آخر موعد', 'Due date')} htmlFor="due" required>
              <Input id="due" type="date" dir="ltr" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
            </Field>
            <Field label={t('ملاحظة للأسرة', 'Note for the family')} htmlFor="cn">
              <Input id="cn" value={coachNote} onChange={(e) => setCoachNote(e.target.value)} maxLength={300} />
            </Field>
            {error !== null && <div className="sm:col-span-2"><Callout tone="err">{errorText(error)}</Callout></div>}
            <div className="sm:col-span-2">
              <Button type="submit" loading={busy} disabled={!exerciseId}>{t('تكليف', 'Assign')}</Button>
            </div>
          </form>
          {library.data?.exercises.length === 0 && <p className="mt-2 text-[12.5px] text-ink-2">{t('مكتبة التمارين فارغة. شغّل seed التمارين المشتركة على الخادم.', 'The exercise library is empty. Run the shared exercises seed on the server.')}</p>}
        </Card>
      )}
      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <Problem error={list.error} onRetry={list.reload} />
      ) : list.data!.assignments.length === 0 ? (
        <EmptyState compact title={t('لا توجد تمارين بعد', 'No exercises yet')} />
      ) : (
        <ul className="space-y-2">
          {list.data!.assignments.map((a) => (
            <li key={a.id} className="space-y-1 rounded-xl border border-line bg-surface p-3 text-[13.5px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 font-bold">{lang === 'ar' ? a.exercise.titleAr : a.exercise.titleEn}</span>
                <span className="text-ink-2">{t('حتى', 'due')} {d(a.dueOn)}</span>
                <Badge tone={a.status === 'submitted' ? 'warn' : a.status === 'reviewed' ? 'ok' : 'neutral'}>{statusText[a.status]}</Badge>
                {a.status === 'assigned' && (
                  <Button size="sm" variant="ghost" onClick={() => void api.cancelAssignment(a.id).then(list.reload)}>
                    {t('إلغاء', 'Cancel')}
                  </Button>
                )}
              </div>
              {(a.submissions ?? []).map((s) => (
                <p key={s.id} className="text-[12.5px] text-ink-2">
                  {t(`محاولة ${s.attemptNo}`, `Attempt ${s.attemptNo}`)}: {s.outcome === 'done' ? t('تم', 'Done') : s.outcome === 'redo' ? t('إعادة', 'Redo') : t('بانتظار المراجعة', 'Waiting for review')}
                  {s.reviewNote ? ` · ${s.reviewNote}` : ''}
                </p>
              ))}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const NOTE_CATEGORIES = ['technique', 'tactics', 'fitness', 'attitude', 'general'] as const
export function useCategoryLabel() {
  const { t } = useI18n()
  return (c: string) =>
    ({ technique: t('مهارة', 'Technique'), tactics: t('تكتيك', 'Tactics'), fitness: t('لياقة', 'Fitness'), attitude: t('سلوك', 'Attitude'), general: t('عام', 'General') })[c] ?? c
}

function NotesTab({ playerId, consented }: { playerId: string; consented: boolean }) {
  const { api } = useSession()
  const { t, d } = useI18n()
  const errorText = useErrorText()
  const cat = useCategoryLabel()
  const notes = useResource(`notes:${playerId}`, (s) => api.notes(playerId, s))
  const [category, setCategory] = useState<(typeof NOTE_CATEGORIES)[number]>('technique')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<'staff_only' | 'shared_with_family'>('shared_with_family')
  const [error, setError] = useState<unknown>(null)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await api.addNote(playerId, { category, body: body.trim(), visibility })
      setBody('')
      notes.reload()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <div className="space-y-4">
      {consented && (
        <Card className="p-4">
          <form onSubmit={save} className="space-y-3">
            <Field label={t('النوع', 'Category')} htmlFor="nc">
              <Select id="nc" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} options={NOTE_CATEGORIES.map((c) => ({ value: c, label: cat(c) }))} />
            </Field>
            <Field label={t('الملاحظة', 'Note')} htmlFor="nb" required>
              <Textarea id="nb" rows={3} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} />
            </Field>
            <RadioGroup
              name="vis"
              inline
              legend={t('من يراها؟', 'Who can see it?')}
              value={visibility}
              onChange={setVisibility}
              options={[
                { value: 'shared_with_family', label: t('الأسرة والجهاز الفني', 'Family and staff') },
                { value: 'staff_only', label: t('الجهاز الفني فقط', 'Staff only'), description: t('لا تظهر للأسرة ولا في التقرير', 'Never shown to the family or in the report') },
              ]}
            />
            {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
            <Button type="submit" disabled={!body.trim()}>{t('حفظ', 'Save')}</Button>
          </form>
        </Card>
      )}
      {notes.loading ? (
        <Loading />
      ) : notes.error ? (
        <Problem error={notes.error} onRetry={notes.reload} />
      ) : notes.data!.notes.length === 0 ? (
        <EmptyState compact title={t('لا توجد ملاحظات بعد', 'No notes yet')} />
      ) : (
        <ul className="space-y-2">
          {notes.data!.notes.map((nt) => (
            <li key={nt.id} className="rounded-xl border border-line bg-surface p-3 text-[13.5px]">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-2">
                <Badge tone="info">{cat(nt.category)}</Badge>
                {nt.visibility === 'staff_only' && <Badge tone="neutral">{t('الجهاز الفني فقط', 'Staff only')}</Badge>}
                <span>{nt.authorName}</span>
                <span>{d(nt.createdAt)}</span>
              </div>
              <p className="whitespace-pre-line text-ink">{nt.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ReportsTab({ academyId, playerId, consented, timezone }: { academyId: string; playerId: string; consented: boolean; timezone?: string | null }) {
  const { api } = useSession()
  const { t } = useI18n()
  const errorText = useErrorText()
  const navigate = useNavigate()
  const reports = useResource(`reports:${playerId}`, (s) => api.reports(playerId, s))
  const [error, setError] = useState<unknown>(null)
  const { year, month } = monthIn(timezone)
  const prepare = async () => {
    setError(null)
    try {
      const { report } = await api.draftReport(playerId, year, month)
      navigate(`/academy/${academyId}/reports/${report.id}`)
    } catch (err) {
      setError(err)
    }
  }
  return (
    <div className="space-y-4">
      {consented && (
        <Button icon={FileText} onClick={() => void prepare()}>
          {t(`تحضير تقرير ${month}/${year}`, `Prepare the ${month}/${year} report`)}
        </Button>
      )}
      {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
      {reports.loading ? (
        <Loading />
      ) : reports.error ? (
        <Problem error={reports.error} onRetry={reports.reload} />
      ) : reports.data!.reports.length === 0 ? (
        <EmptyState compact title={t('لا توجد تقارير بعد', 'No reports yet')} />
      ) : (
        <ul className="space-y-2">
          {(reports.data!.reports as Report[]).map((r) => (
            <li key={r.id}>
              <Link to={`/academy/${academyId}/reports/${r.id}`} className="flex items-center gap-2 rounded-xl border border-line bg-surface p-3 text-[13.5px] hover:border-line-strong">
                <span className="flex-1 font-bold">{r.month}/{r.year} · {t(`نسخة ${r.version}`, `version ${r.version}`)}</span>
                <Badge tone={r.status === 'sent' ? 'ok' : 'warn'}>{r.status === 'sent' ? t('أُرسل', 'Sent') : t('مسودة', 'Draft')}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ReviewQueue() {
  const { academyId } = useAcademy()
  const { api } = useSession()
  const { t, d } = useI18n()
  const errorText = useErrorText()
  const toast = useToast()
  const queue = useResource(`queue:${academyId}`, (s) => api.reviewQueue(academyId, s))
  const [checks, setChecks] = useState<Record<string, OtherChildrenCheck | ''>>({})
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [error, setError] = useState<unknown>(null)
  const decide = async (id: string, decision: 'approve' | 'reject') => {
    const check = checks[id]
    if (!check) return
    setError(null)
    try {
      await api.reviewClip(id, { decision, otherChildrenCheck: check, ...(notes[id]?.trim() ? { note: notes[id].trim() } : {}) })
      toast({ title: decision === 'approve' ? t('اعتُمد المقطع ووصل للأسرة', 'Approved: the family can see it') : t('رُفض المقطع', 'Clip rejected'), tone: 'ok' })
      queue.reload()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <div className="space-y-5">
      <PageTitle title={t('مراجعة مقاطع التدريب', 'Review training clips')} subtitle={t('لا يصل أي مقطع للأسرة قبل اعتمادك.', 'No clip reaches a family before you approve it.')} />
      {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
      {queue.loading ? (
        <Loading />
      ) : queue.error ? (
        <Problem error={queue.error} onRetry={queue.reload} />
      ) : queue.data!.items.length === 0 ? (
        <EmptyState icon={CheckCircle2} title={t('لا توجد مقاطع بانتظار المراجعة', 'Nothing waiting for review')} />
      ) : (
        <ul className="space-y-4">
          {queue.data!.items.map((c) => {
            const check = checks[c.id] ?? ''
            return (
              <li key={c.id}>
                <Card className="space-y-3 p-4">
                  <p className="font-extrabold">{c.caption ?? t('مقطع تدريب', 'Training clip')} <span className="text-[12.5px] font-normal text-ink-2">· {d(c.createdAt)}</span></p>
                  <VideoPlayer link={c} api={api} title={c.caption ?? t('مقطع تدريب', 'Training clip')} onExpired={queue.reload} />
                  <RadioGroup<OtherChildrenCheck | ''>
                    name={`check-${c.id}`}
                    legend={t('هل يظهر أطفال آخرون؟', 'Are other children visible?')}
                    value={check}
                    onChange={(v) => setChecks({ ...checks, [c.id]: v })}
                    options={[
                      { value: 'none_visible', label: t('لا يظهر أطفال آخرون بوضوح', 'No other child clearly visible') },
                      { value: 'visible_with_permission', label: t('يظهر طفل آخر لديه إذن', 'Another child with permission is visible') },
                      { value: 'visible_not_permitted', label: t('يظهر طفل بلا إذن', 'A child without permission is visible'), description: t('لا يمكن الاعتماد', 'Cannot be approved') },
                    ]}
                  />
                  <Field label={t('ملاحظة داخلية (لا تراها الأسرة)', 'Internal note (not shown to the family)')} htmlFor={`rn-${c.id}`}>
                    <Input id={`rn-${c.id}`} value={notes[c.id] ?? ''} onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })} maxLength={500} />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={!check || check === 'visible_not_permitted'} onClick={() => void decide(c.id, 'approve')}>{t('اعتماد', 'Approve')}</Button>
                    <Button variant="secondary" disabled={!check} onClick={() => void decide(c.id, 'reject')}>{t('رفض', 'Reject')}</Button>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function SubmissionQueue() {
  const { academyId } = useAcademy()
  const { api } = useSession()
  const { t, lang } = useI18n()
  const errorText = useErrorText()
  const toast = useToast()
  const queue = useResource(`subs:${academyId}`, (s) => api.submissionQueue(academyId, s))
  const [form, setForm] = useState<Record<string, { rubric: '' | 'needs_work' | 'good' | 'excellent'; note: string }>>({})
  const [error, setError] = useState<unknown>(null)
  const review = async (id: string, outcome: 'done' | 'redo') => {
    const f = form[id]
    if (!f?.note.trim()) return
    setError(null)
    try {
      await api.reviewSubmission(id, { outcome, note: f.note.trim(), ...(f.rubric ? { rubric: f.rubric } : {}) })
      toast({ title: t('أُرسلت المراجعة للأسرة', 'Review sent to the family'), tone: 'ok' })
      queue.reload()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <div className="space-y-5">
      <PageTitle title={t('فيديوهات التمارين المنزلية', 'Home-exercise videos')} />
      {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
      {queue.loading ? (
        <Loading />
      ) : queue.error ? (
        <Problem error={queue.error} onRetry={queue.reload} />
      ) : queue.data!.items.length === 0 ? (
        <EmptyState icon={CheckCircle2} title={t('لا توجد فيديوهات للمراجعة', 'No videos to review')} />
      ) : (
        <ul className="space-y-4">
          {queue.data!.items.map((s) => {
            const f = form[s.id] ?? { rubric: '', note: '' }
            const title = lang === 'ar' ? s.assignment.exercise.titleAr : s.assignment.exercise.titleEn
            return (
              <li key={s.id}>
                <Card className="space-y-3 p-4">
                  <p className="font-extrabold">{s.player.displayName} · {title} <span className="text-[12.5px] font-normal text-ink-2">· {t(`محاولة ${s.attemptNo}`, `attempt ${s.attemptNo}`)}</span></p>
                  <VideoPlayer link={s.video} api={api} title={title} onExpired={queue.reload} />
                  <Field label={t('التقييم', 'Rating')} htmlFor={`rb-${s.id}`}>
                    <Select id={`rb-${s.id}`} value={f.rubric} onChange={(e) => setForm({ ...form, [s.id]: { ...f, rubric: e.target.value as typeof f.rubric } })} options={[{ value: '', label: t('بدون', 'None') }, { value: 'needs_work', label: t('يحتاج تدريب', 'Needs work') }, { value: 'good', label: t('جيد', 'Good') }, { value: 'excellent', label: t('ممتاز', 'Excellent') }]} />
                  </Field>
                  <Field label={t('ملاحظتك للأسرة', 'Your note for the family')} htmlFor={`sn-${s.id}`} required>
                    <Textarea id={`sn-${s.id}`} rows={2} value={f.note} onChange={(e) => setForm({ ...form, [s.id]: { ...f, note: e.target.value } })} maxLength={1000} />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    <Button disabled={!f.note.trim()} onClick={() => void review(s.id, 'done')}>{t('تم', 'Done')}</Button>
                    <Button variant="secondary" disabled={!f.note.trim() || s.assignment.attemptCount >= s.assignment.maxAttempts} onClick={() => void review(s.id, 'redo')}>{t('اطلب إعادة', 'Ask for a redo')}</Button>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <dt className="text-[12px] font-bold text-ink-2">{label}</dt>
      <dd className="mt-0.5 text-[18px] font-extrabold text-ink num">{value}</dd>
    </div>
  )
}

export function ReportFactsView({ facts }: { facts: Report['facts'] }) {
  const { t, n } = useI18n()
  const cat = useCategoryLabel()
  const L = useCardLabels()
  const attendance = facts.attendance
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Row label={t('مقاطع تدريب معتمدة', 'Approved training clips')} value={facts.clips.trainingApproved} />
        <Row label={t('تمارين مطلوبة', 'Exercises assigned')} value={facts.exercises.assigned} />
        <Row label={t('فيديوهات مُرسلة', 'Videos sent')} value={facts.exercises.videosSubmitted} />
        <Row label={t('تمارين روجعت', 'Exercises reviewed')} value={facts.exercises.reviewed} />
      </dl>
      {attendance.tracked ? (
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Row label={t('حضر', 'Present')} value={attendance.present} />
          <Row label={t('غاب', 'Absent')} value={attendance.absent} />
          <Row label={t('بعذر', 'Excused')} value={attendance.excused} />
          <Row label={t('نسبة الحضور', 'Attendance rate')} value={attendance.rate === null ? '–' : `${n(Math.round(attendance.rate * 100))}%`} />
        </dl>
      ) : (
        <p className="text-[12.5px] text-ink-2">{t('لم يُسجَّل حضور هذا الشهر.', 'No attendance was recorded this month.')}</p>
      )}
      {facts.rating && (
        <div className="space-y-2 rounded-xl bg-surface-2 p-3">
          <p className="text-[13.5px] font-bold">
            {t(`تقييم المدرب: ${n(facts.rating.overall)}`, `Coach rating: ${facts.rating.overall}`)}
            {facts.rating.change !== null && <span className="ms-2 text-ink-2" dir="ltr">({facts.rating.change > 0 ? `+${facts.rating.change}` : facts.rating.change})</span>}
          </p>
          <p className="text-[12.5px] text-ink-2">
            {(Object.keys(facts.rating.skills) as (keyof typeof facts.rating.skills)[]).map((s) => `${L.skill(s)} ${n(facts.rating!.skills[s])}`).join(' · ')}
          </p>
        </div>
      )}
      {facts.sharedNotes.length > 0 && (
        <ul className="space-y-1">
          {facts.sharedNotes.map((n, i) => (
            <li key={i} className="text-[13.5px]"><Badge tone="info">{cat(n.category)}</Badge> {n.body}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ReportEditor() {
  const { reportId = '' } = useParams()
  const { api } = useSession()
  const res = useResource(`report:${reportId}`, (s) => api.staffReport(reportId, s))
  if (res.loading && !res.data) return <Loading />
  if (res.error) return <Problem error={res.error} onRetry={res.reload} />
  // Remount the form when the report is sent, so the text shown is the frozen one.
  const { report, reads } = res.data!
  return <ReportForm key={`${report.id}:${report.status}`} report={report} reads={reads} reload={res.reload} />
}

function ReportForm({ report, reads, reload }: { report: Report; reads: { userId: string; name: string | null; firstReadAt: string }[]; reload: () => void }) {
  const { academyId } = useAcademy()
  const { api } = useSession()
  const { t, d } = useI18n()
  const errorText = useErrorText()
  const toast = useToast()
  const navigate = useNavigate()
  const [text, setText] = useState({ summary: report.summary ?? '', strengths: report.strengths ?? '', nextStep: report.nextStep ?? '' })
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const draft = report.status === 'draft'
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setError(null)
    try {
      await fn()
      if (ok) toast({ title: ok, tone: 'ok' })
      reload()
    } catch (err) {
      setError(err)
    }
  }
  return (
    <div className="space-y-5">
      <PageTitle
        title={t(`التقرير الشهري ${report.month}/${report.year}`, `Monthly report ${report.month}/${report.year}`)}
        subtitle={`${t(`نسخة ${report.version}`, `Version ${report.version}`)} · ${draft ? t('مسودة', 'Draft') : t('أُرسل', 'Sent')}`}
        action={<Link to={`/academy/${academyId}/players/${report.playerId}?tab=reports`} className="text-[13px] font-bold text-cyan-ink">{t('رجوع للاعب', 'Back to the player')}</Link>}
      />
      <Card className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">{t('الحقائق من السجلات', 'Facts from the records')}</h2>
          {draft && <Button size="sm" variant="ghost" onClick={() => void run(() => api.refreshReport(report.id))}>{t('تحديث', 'Refresh')}</Button>}
        </div>
        <ReportFactsView facts={report.facts} />
      </Card>
      <Card className="space-y-3 p-4">
        <Field label={t('الملخص', 'Summary')} htmlFor="r-sum" required>
          <Textarea id="r-sum" rows={3} disabled={!draft} value={text.summary} onChange={(e) => setText({ ...text, summary: e.target.value })} maxLength={2000} />
        </Field>
        <Field label={t('نقاط القوة', 'Strengths')} htmlFor="r-str">
          <Textarea id="r-str" rows={2} disabled={!draft} value={text.strengths} onChange={(e) => setText({ ...text, strengths: e.target.value })} maxLength={1000} />
        </Field>
        <Field label={t('الخطوة القادمة', 'Next step')} htmlFor="r-next">
          <Textarea id="r-next" rows={2} disabled={!draft} value={text.nextStep} onChange={(e) => setText({ ...text, nextStep: e.target.value })} maxLength={1000} />
        </Field>
        {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
        {draft ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void run(() => api.updateReport(report.id, text), t('حُفظت المسودة', 'Draft saved'))}>{t('حفظ المسودة', 'Save draft')}</Button>
            <Button icon={Send} disabled={!text.summary.trim()} onClick={() => setConfirm(true)}>{t('إرسال للأسرة', 'Send to the family')}</Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[13px] text-ink-2">
              {reads.length ? t(`قرأه: ${reads.map((r) => `${r.name ?? 'ولي أمر'} (${d(r.firstReadAt)})`).join('، ')}`, `Read by: ${reads.map((r) => `${r.name ?? 'a guardian'} (${d(r.firstReadAt)})`).join(', ')}`) : t('لم يُقرأ بعد.', 'Not read yet.')}
            </p>
            <Button variant="secondary" onClick={() => void api.draftReport(report.playerId, report.year, report.month).then((r) => navigate(`/academy/${academyId}/reports/${r.report.id}`), setError)}>
              {t('تصحيح (نسخة جديدة)', 'Correct it (new version)')}
            </Button>
          </div>
        )}
      </Card>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => void run(async () => { await api.updateReport(report.id, text); await api.sendReport(report.id) }, t('أُرسل التقرير', 'Report sent'))}
        title={t('إرسال التقرير؟', 'Send the report?')}
        body={t('ستصل للأسرة نسخة ثابتة لا تتغير. أي تصحيح لاحق يُرسل كنسخة جديدة.', 'The family receives a fixed copy that does not change. Any later correction is sent as a new version.')}
        confirmLabel={t('إرسال', 'Send')}
      />
    </div>
  )
}
