import { useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useNavigate, useParams, useSearchParams } from 'react-router'
import { FileText, Film, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { Badge, Button, Card, Checkbox, TabPanel, Tabs } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, EmptyState, useToast } from '../../components/ui/feedback'
import { useSession } from '../session'
import type { FamilyReportListItem } from '../types'
import { useResource } from '../useResource'
import { Loading, PageTitle, Problem, UploadPanel, VideoPlayer, useErrorText } from '../ui'
import { ReportFactsView, useCategoryLabel } from './staff'
import { FamilyCardTab } from './card'

/** Family area of one child; refuses children the server does not link to this adult. */
export function ChildGuard() {
  const { playerId = '' } = useParams()
  const { me, loadingMe, meError, refreshMe, token, context, setContext } = useSession()
  const { t } = useI18n()
  const allowed = !!me?.children.some((c) => c.id === playerId)
  useEffect(() => {
    if (allowed && (context?.kind !== 'child' || context.playerId !== playerId)) setContext({ kind: 'child', playerId })
  }, [allowed, playerId, context, setContext])
  if (!token) return <Navigate to="/login" replace />
  if (!me && meError && !loadingMe) return <Problem error={meError} onRetry={() => void refreshMe()} />
  if (loadingMe || !me) return <Loading />
  if (!allowed)
    return (
      <EmptyState
        title={t('هذا الطفل غير مرتبط بحسابك', 'This child is not linked to your account')}
        body={t('قد تكون الدعوة أُلغيت أو انتهت.', 'The invitation may have been revoked or expired.')}
        action={<Link className="font-bold text-cyan-ink" to="/choose">{t('اختر مكانًا آخر', 'Choose another place')}</Link>}
      />
    )
  return <Outlet />
}

function useChild() {
  const { playerId = '' } = useParams()
  const { me } = useSession()
  return { playerId, child: me?.children.find((c) => c.id === playerId) }
}

type FamilyTab = 'card' | 'reel' | 'exercises' | 'notes' | 'reports'

/** Keyed by player id in the router: switching child starts from a clean page. */
export function ChildHome() {
  const { playerId, child } = useChild()
  const { api } = useSession()
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const tab: FamilyTab = (['card', 'reel', 'exercises', 'notes', 'reports'] as const).find((x) => x === params.get('tab')) ?? 'card'
  const consent = useResource(`consent:${playerId}`, (s) => api.consent(playerId, s))
  if (consent.loading) return <Loading />
  if (consent.error) return <Problem error={consent.error} onRetry={consent.reload} />
  const profile = consent.data!.consent.profile
  if (!profile.current)
    return (
      <div className="space-y-5">
        <PageTitle title={child?.displayName} subtitle={child?.academyName} />
        <Card className="space-y-3 p-5">
          <ShieldCheck className="size-7 text-emerald-ink" aria-hidden />
          <h2 className="text-[18px] font-extrabold">{profile.needsReconsent ? t('تغيّرت صياغة الموافقة', 'The consent wording changed') : t('مطلوب موافقتك أولًا', 'Your consent is needed first')}</h2>
          <p className="text-[14px] text-ink-2">
            {t('لن تحفظ الأكاديمية أي مقطع أو ملاحظة أو تقرير عن طفلك قبل موافقتك. يمكنك سحبها في أي وقت.', 'The academy keeps no clip, note or report about your child before you consent. You can withdraw at any time.')}
          </p>
          <Link to={`/child/${playerId}/consent`} className="inline-flex rounded-xl bg-emerald px-4 py-2.5 font-extrabold text-white">
            {t('اقرأ وقرّر', 'Read and decide')}
          </Link>
        </Card>
      </div>
    )
  return (
    <div className="space-y-5">
      <PageTitle title={child?.displayName} subtitle={child?.academyName} action={<Link to={`/child/${playerId}/consent`} className="text-[13px] font-bold text-cyan-ink">{t('الموافقة والخصوصية', 'Consent and privacy')}</Link>} />
      <Tabs
        idBase="child"
        label={t('أقسام الطفل', 'Child sections')}
        value={tab}
        onChange={(v) => setParams({ tab: v }, { replace: true })}
        tabs={[
          { id: 'card', label: t('الكارت والرحلة', 'Card and journey') },
          { id: 'reel', label: t('أبرز المقاطع', 'Highlights') },
          { id: 'exercises', label: t('تمارين البيت', 'Home exercises') },
          { id: 'notes', label: t('ملاحظات المدرب', 'Coach notes') },
          { id: 'reports', label: t('التقارير', 'Reports') },
        ]}
      />
      <TabPanel idBase="child" tabId={tab} className="focus:outline-none">
        {tab === 'card' && <FamilyCardTab playerId={playerId} />}
        {tab === 'reel' && <ReelTab playerId={playerId} />}
        {tab === 'exercises' && <FamilyExercises playerId={playerId} />}
        {tab === 'notes' && <FamilyNotes playerId={playerId} />}
        {tab === 'reports' && <FamilyReports playerId={playerId} />}
      </TabPanel>
    </div>
  )
}

function ReelTab({ playerId }: { playerId: string }) {
  const { api } = useSession()
  const { t, d } = useI18n()
  const reel = useResource(`reel:${playerId}`, (s) => api.reel(playerId, s))
  if (reel.loading) return <Loading />
  if (reel.error) return <Problem error={reel.error} onRetry={reel.reload} />
  if (reel.data!.items.length === 0)
    return <EmptyState icon={Film} title={t('لا توجد مقاطع بعد', 'No clips yet')} body={t('تظهر هنا المقاطع بعد أن يعتمدها المدرب.', 'Clips appear here once the coach approves them.')} />
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {reel.data!.items.map((c) => (
        <li key={`${c.kind}:${c.id}`}>
          <Card className="space-y-2 p-3">
            <VideoPlayer link={c} api={api} title={c.title ?? t('مقطع تدريب', 'Training clip')} onExpired={reel.reload} />
            <p className="flex items-center gap-2 text-[13.5px]">
              <span className="flex-1 font-bold">{c.title ?? t('مقطع تدريب', 'Training clip')}</span>
              <span className="text-ink-2">{d(c.date)}</span>
            </p>
          </Card>
        </li>
      ))}
    </ul>
  )
}

function FamilyExercises({ playerId }: { playerId: string }) {
  const { api } = useSession()
  const { t, lang, d } = useI18n()
  const list = useResource(`assignments:${playerId}`, (s) => api.assignments(playerId, s))
  const [open, setOpen] = useState<string | null>(null)
  if (list.loading) return <Loading />
  if (list.error) return <Problem error={list.error} onRetry={list.reload} />
  const items = list.data!.assignments.filter((a) => a.status !== 'cancelled')
  if (items.length === 0) return <EmptyState title={t('لا توجد تمارين حاليًا', 'No exercises right now')} />
  return (
    <ul className="space-y-3">
      {items.map((a) => {
        const title = lang === 'ar' ? a.exercise.titleAr : a.exercise.titleEn
        const last = a.submissions?.[a.submissions.length - 1]
        const canUpload = a.status === 'assigned' && (a.attemptsLeft ?? a.maxAttempts - a.attemptCount) > 0
        return (
          <li key={a.id}>
            <Card className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 flex-1 font-extrabold">{title}</h3>
                <span className="text-[12.5px] text-ink-2">{t('حتى', 'due')} {d(a.dueOn)}</span>
                <Badge tone={a.status === 'reviewed' ? 'ok' : a.status === 'submitted' ? 'info' : 'warn'}>
                  {a.status === 'reviewed' ? t('راجعه المدرب', 'Reviewed by the coach') : a.status === 'submitted' ? t('بانتظار المدرب', 'Waiting for the coach') : t('مطلوب فيديو', 'Video needed')}
                </Badge>
              </div>
              <p className="whitespace-pre-line text-[13.5px] text-ink">{lang === 'ar' ? a.exercise.instructionsAr : a.exercise.instructionsEn}</p>
              {a.coachNote && <Callout tone="info" title={t('ملاحظة المدرب', 'Coach’s note')}>{a.coachNote}</Callout>}
              {last?.reviewNote && (
                <Callout tone={last.outcome === 'done' ? 'ok' : 'warn'} title={last.outcome === 'done' ? t('رأي المدرب: تم', 'Coach: done') : t('المدرب يطلب إعادة', 'The coach asks for a redo')}>
                  {last.reviewNote}
                </Callout>
              )}
              {canUpload &&
                (open === a.id ? (
                  <UploadPanel
                    label={t('ارفع فيديو التمرين', 'Upload the exercise video')}
                    start={(fingerprint, file) =>
                      api.startSubmissionUpload(a.id, { sizeBytes: file.size, contentType: file.type, fingerprint, otherChildrenAck: true, idempotencyKey: `${a.id}:${a.attemptCount + 1}` })
                    }
                    onDone={() => {
                      setOpen(null)
                      list.reload()
                    }}
                  />
                ) : (
                  <Button onClick={() => setOpen(a.id)}>{t('رفع الفيديو', 'Upload the video')}</Button>
                ))}
            </Card>
          </li>
        )
      })}
    </ul>
  )
}

function FamilyNotes({ playerId }: { playerId: string }) {
  const { api } = useSession()
  const { t, d } = useI18n()
  const cat = useCategoryLabel()
  const notes = useResource(`notes:${playerId}`, (s) => api.notes(playerId, s))
  if (notes.loading) return <Loading />
  if (notes.error) return <Problem error={notes.error} onRetry={notes.reload} />
  if (notes.data!.notes.length === 0) return <EmptyState title={t('لا توجد ملاحظات مشاركة بعد', 'No shared notes yet')} />
  return (
    <ul className="space-y-2">
      {notes.data!.notes.map((n) => (
        <li key={n.id} className="rounded-xl border border-line bg-surface p-3 text-[13.5px]">
          <div className="mb-1 flex items-center gap-2 text-[12.5px] text-ink-2">
            <Badge tone="info">{cat(n.category)}</Badge>
            {n.authorName && <span>{n.authorName}</span>}
            <span>{d(n.createdAt)}</span>
          </div>
          <p className="whitespace-pre-line">{n.body}</p>
        </li>
      ))}
    </ul>
  )
}

function FamilyReports({ playerId }: { playerId: string }) {
  const { api } = useSession()
  const { t, d } = useI18n()
  const reports = useResource(`reports:${playerId}`, (s) => api.reports(playerId, s))
  if (reports.loading) return <Loading />
  if (reports.error) return <Problem error={reports.error} onRetry={reports.reload} />
  const items = reports.data!.reports as FamilyReportListItem[]
  if (items.length === 0) return <EmptyState icon={FileText} title={t('لا توجد تقارير بعد', 'No reports yet')} />
  return (
    <ul className="space-y-2">
      {items.map((r) => (
        <li key={r.id}>
          <Link to={`/child/${playerId}/reports/${r.id}`} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3 text-[13.5px] hover:border-line-strong">
            <span className="flex-1 font-bold">{t(`تقرير ${r.month}/${r.year}`, `Report ${r.month}/${r.year}`)}{r.version > 1 ? ` · ${t(`نسخة ${r.version}`, `version ${r.version}`)}` : ''}</span>
            <span className="text-ink-2">{d(r.sentAt)}</span>
            {r.superseded && <Badge tone="neutral">{t('صدرت نسخة أحدث', 'A newer version exists')}</Badge>}
            {!r.readAt && <Badge tone="warn" dot>{t('جديد', 'New')}</Badge>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function ReportView() {
  const { playerId, reportId = '' } = useParams()
  const { api } = useSession()
  const { t } = useI18n()
  const res = useResource(`family-report:${reportId}`, (s) => api.familyReport(reportId, s))
  if (res.loading) return <Loading />
  if (res.error) return <Problem error={res.error} onRetry={res.reload} />
  const r = res.data!.report
  return (
    <div className="space-y-5">
      <PageTitle
        title={t(`التقرير الشهري ${r.month}/${r.year}`, `Monthly report ${r.month}/${r.year}`)}
        subtitle={`${r.playerName} · ${r.academyName}${r.version > 1 ? ` · ${t(`نسخة ${r.version}`, `version ${r.version}`)}` : ''}`}
        action={<Link to={`/child/${playerId}?tab=reports`} className="text-[13px] font-bold text-cyan-ink">{t('كل التقارير', 'All reports')}</Link>}
      />
      {r.summary && (
        <Card className="space-y-2 p-4">
          <h2 className="font-extrabold">{t('الملخص', 'Summary')}</h2>
          <p className="whitespace-pre-line text-[14px]">{r.summary}</p>
        </Card>
      )}
      {(r.strengths || r.nextStep) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {r.strengths && (
            <Card className="space-y-1 p-4">
              <h2 className="font-extrabold">{t('نقاط القوة', 'Strengths')}</h2>
              <p className="whitespace-pre-line text-[14px]">{r.strengths}</p>
            </Card>
          )}
          {r.nextStep && (
            <Card className="space-y-1 p-4">
              <h2 className="font-extrabold">{t('الخطوة القادمة', 'Next step')}</h2>
              <p className="whitespace-pre-line text-[14px]">{r.nextStep}</p>
            </Card>
          )}
        </div>
      )}
      <Card className="space-y-3 p-4">
        <h2 className="font-extrabold">{t('ما حدث هذا الشهر', 'What happened this month')}</h2>
        <ReportFactsView facts={r.facts} />
      </Card>
    </div>
  )
}

export function ConsentPage() {
  const { playerId, child } = useChild()
  const { api } = useSession()
  const { t, lang, d } = useI18n()
  const errorText = useErrorText()
  const toast = useToast()
  const navigate = useNavigate()
  const texts = useResource('consent-texts', (s) => api.consentTexts(s))
  const consent = useResource(`consent:${playerId}`, (s) => api.consent(playerId, s))
  const [agree, setAgree] = useState(false)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  if (texts.loading || consent.loading) return <Loading />
  if (texts.error || consent.error) return <Problem error={texts.error ?? consent.error} onRetry={() => (texts.reload(), consent.reload())} />
  const text = texts.data!.texts.profile
  const state = consent.data!.consent.profile
  const act = async (action: 'grant' | 'withdraw') => {
    setBusy(true)
    setError(null)
    try {
      await api.setConsent(playerId, 'profile', action, action === 'grant' ? text.version : (state.version ?? text.version))
      if (action === 'grant') {
        toast({ title: t('سُجّلت موافقتك', 'Your consent is recorded'), tone: 'ok' })
        navigate(`/child/${playerId}`)
      } else {
        toast({ title: t('سُحبت الموافقة', 'Consent withdrawn'), tone: 'ok' })
        setAgree(false)
        consent.reload()
      }
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="space-y-5">
      <PageTitle title={t('الموافقة على حفظ بيانات طفلك', 'Consent to keep your child’s data')} subtitle={child ? `${child.displayName} · ${child.academyName}` : undefined} />
      {text.legalReview === 'pending' && (
        <Callout tone="warn" title={t('صياغة تجريبية', 'Draft wording')}>
          {t('هذا النص مسودة للتجربة ولم يراجعه مستشار قانوني بعد.', 'This text is a pilot draft and has not been reviewed by a lawyer yet.')}
        </Callout>
      )}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex-1 text-[17px] font-extrabold">{t('الملف والمقاطع والتمارين والتقارير', 'Profile, clips, exercises and reports')}</h2>
          {state.current ? <Badge tone="ok" dot>{t('موافقة سارية', 'Consent given')}</Badge> : state.needsReconsent ? <Badge tone="warn" dot>{t('تحتاج موافقة جديدة', 'Needs new consent')}</Badge> : <Badge tone="neutral" dot>{t('لا توجد موافقة', 'No consent')}</Badge>}
        </div>
        <div className="whitespace-pre-line rounded-xl bg-surface-2 p-4 text-[14px] leading-7">
          {lang === 'ar' ? text.ar : text.en}
        </div>
        {state.current && state.at && <p className="text-[12.5px] text-ink-2">{t(`وافقت في ${d(state.at)}`, `You consented on ${d(state.at)}`)}</p>}
        {error !== null && <Callout tone="err">{errorText(error)}</Callout>}
        {state.current ? (
          <Button variant="danger" onClick={() => setConfirmWithdraw(true)}>{t('سحب الموافقة', 'Withdraw consent')}</Button>
        ) : (
          <div className="space-y-3">
            <Checkbox id="agree" checked={agree} onChange={setAgree} label={t('أنا ولي أمر هذا الطفل، وقرأت النص وأوافق.', 'I am this child’s guardian, I have read the text and I agree.')} />
            <Button loading={busy} disabled={!agree || !text.available} onClick={() => void act('grant')}>{t('أوافق', 'I agree')}</Button>
          </div>
        )}
      </Card>
      <Card className="space-y-1 p-5">
        <h2 className="font-extrabold">{t('التحليل الآلي للمباريات', 'Automatic match analysis')}</h2>
        <p className="text-[13.5px] text-ink-2">{t('متوقف في هذه التجربة. لا يُطلب منك قرار الآن، ولا يُستخدم التعرف على الوجوه أبدًا.', 'Off in this pilot. No decision is needed now, and face recognition is never used.')}</p>
      </Card>
      <ConfirmDialog
        open={confirmWithdraw}
        onClose={() => setConfirmWithdraw(false)}
        onConfirm={() => void act('withdraw')}
        tone="danger"
        title={t('سحب الموافقة؟', 'Withdraw consent?')}
        body={t('ستُخفى فورًا كل المقاطع والفيديوهات والملاحظات والتقارير عن طفلك، وتُلغى التمارين المفتوحة، ثم تُحذف لاحقًا حسب سياسة الحذف. الموافقة من جديد لا تعيدها.', 'All clips, videos, notes and reports about your child are hidden at once, open exercises are cancelled, and the data is deleted later under the retention policy. Consenting again does not bring it back.')}
        confirmLabel={t('سحب الموافقة', 'Withdraw consent')}
      />
    </div>
  )
}
