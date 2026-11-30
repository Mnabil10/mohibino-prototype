import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Building2, CalendarDays, CheckCircle2, Clock, Eye, FileText, Lock, MonitorPlay, ShieldCheck, ShieldHalf, UserRound, XCircle } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, LinkButton, OtpInput, RadioGroup, type Tone } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { ConsentRequest, ConsentScopes, Visibility } from '../../lib/types'
import { ConsentCard } from '../../components/ui/domain'

const GUARDIAN_ID = 'g-abdullah'

function useStatusBadge() {
  const { t } = useI18n()
  return (s: ConsentRequest['status']) => {
    const map: Record<ConsentRequest['status'], [Tone, string]> = {
      pending: ['warn', t('بانتظار ردك', 'Awaiting your reply')],
      granted: ['ok', t('موافقة كاملة', 'Fully granted')],
      partial: ['info', t('موافقة جزئية', 'Partially granted')],
      declined: ['err', t('مرفوض', 'Declined')],
    }
    return <Badge tone={map[s][0]} dot>{map[s][1]}</Badge>
  }
}

function RequestList() {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const badge = useStatusBadge()
  const mine = state.consentRequests.filter((r) => r.guardianId === GUARDIAN_ID)
  const pending = mine.filter((r) => r.status === 'pending')
  const history = mine.filter((r) => r.status !== 'pending')
  const Row = ({ r }: { r: ConsentRequest }) => {
    const child = sel.player(state, r.playerId)
    return (
      <li>
        <Link to={`/guardian/consent/${r.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-2">
          <Avatar name={child?.name.en ?? ''} hue={child?.hue} size={40} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-bold">{tl(r.title)}</span>
            <span className="block text-[12.5px] text-ink-2">{tl(child?.name)} · {tl(sel.academy(state, r.academyId)?.short)} · {d(r.createdAt)}</span>
          </span>
          {badge(r.status)}
        </Link>
      </li>
    )
  }
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={t('بانتظار ردك', 'Waiting for your reply')} icon={Clock} action={<Badge tone={pending.length ? 'warn' : 'neutral'}>{pending.length}</Badge>} />
        {pending.length === 0 ? <EmptyState compact icon={ShieldCheck} title={t('لا توجد طلبات معلقة', 'No pending requests')} body={t('ستصلك الطلبات الجديدة من الأكاديمية هنا.', 'New requests from the academy will appear here.')} /> : <ul className="divide-y divide-line">{pending.map((r) => <Row key={r.id} r={r} />)}</ul>}
      </Card>
      <Card>
        <CardHeader title={t('السجل', 'History')} icon={FileText} />
        {history.length === 0 ? <EmptyState compact title={t('لا يوجد سجل بعد', 'No history yet')} /> : <ul className="divide-y divide-line">{history.map((r) => <Row key={r.id} r={r} />)}</ul>}
      </Card>
    </div>
  )
}

export default function GuardianConsentPage() {
  const { requestId } = useParams()
  const { t } = useI18n()
  const crumbs = [{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('طلبات الموافقة', 'Consent requests'), to: '/guardian/consent' }]
  if (!requestId)
    return (
      <>
        <PageHeader title={t('طلبات الموافقة', 'Consent requests')} subtitle={t('راجع ما تطلبه الأكاديمية لأبنائك وقرّر بنفسك.', 'Review what the academy is asking for your children and decide yourself.')} crumbs={[crumbs[0], { label: t('طلبات الموافقة', 'Consent requests') }]} />
        <ScreenState requiredRoles={['guardian']}><RequestList /></ScreenState>
      </>
    )
  return <ConsentDetail key={requestId} requestId={requestId} crumbs={crumbs} />
}

function ConsentDetail({ requestId, crumbs }: { requestId: string; crumbs: { label: string; to?: string }[] }) {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const badge = useStatusBadge()
  const req = state.consentRequests.find((r) => r.id === requestId)
  const child = sel.player(state, req?.playerId)
  const academy = sel.academy(state, req?.academyId)
  const [scopes, setScopes] = useState<ConsentScopes>(() => req?.scopes ?? { profile: true, publishing: true, scoutVisibility: true })
  const [visibility, setVisibility] = useState<Visibility>(() => (req?.scopes.scoutVisibility ? 'scouts' : 'private'))
  const [otpOpen, setOtpOpen] = useState(false)
  const [code, setCode] = useState('')
  const [declineOpen, setDeclineOpen] = useState(false)
  const [done, setDone] = useState<null | 'granted' | 'declined'>(null)

  useEffect(() => {
    actions.openInvitation(requestId)
  }, [actions, requestId])

  if (!req || !child)
    return (
      <>
        <PageHeader title={t('طلب الموافقة', 'Consent request')} crumbs={crumbs} />
        <Card><EmptyState icon={ShieldHalf} title={t('الطلب غير موجود', 'Request not found')} body={t('ربما تمت إعادة ضبط بيانات العرض.', 'The demo data may have been reset.')} action={<LinkButton to="/guardian/consent">{t('كل الطلبات', 'All requests')}</LinkButton>} /></Card>
      </>
    )

  const setScope = (k: keyof ConsentScopes, v: boolean) => {
    setScopes((s) => {
      const next = { ...s, [k]: v }
      if (k === 'profile' && !v) {
        next.publishing = false
        next.scoutVisibility = false
      }
      if (k !== 'profile' && v) next.profile = true
      return next
    })
    if (k === 'scoutVisibility') setVisibility(v ? 'scouts' : 'private')
    if (k === 'profile' && !v) setVisibility('private')
  }
  const chooseVisibility = (v: Visibility) => {
    setVisibility(v)
    setScopes((s) => ({ ...s, scoutVisibility: v !== 'private', profile: v !== 'private' ? true : s.profile }))
  }

  const confirm = () => {
    actions.respondConsent(req.id, scopes)
    if (visibility === 'public' && scopes.scoutVisibility) actions.updatePrivacy(child.id, { visibility: 'public' })
    setOtpOpen(false)
    setDone('granted')
    toast({ title: t('تم حفظ موافقتك', 'Your consent was saved'), body: t('تم إبلاغ الأكاديمية وتسجيل القرار في سجل التدقيق.', 'The academy was notified and the decision recorded in the audit log.'), tone: 'ok' })
  }

  const header = (
    <Card className="overflow-hidden">
      <div className="pitch-bg p-5 text-white">
        <div className="flex items-center gap-3">
          <Avatar name={child.name.en} hue={child.hue} size={52} ring />
          <div className="min-w-0">
            <p className="text-[12px] font-bold text-emerald">{tl(req.title)}</p>
            <h2 className="text-[18px] font-extrabold">{tl(child.name)}</h2>
            <p className="text-[13px] text-white/75">{tl(sel.team(state, child.teamId)?.name)}</p>
          </div>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 p-4 text-[13px]">
        <div className="flex items-center gap-2"><Building2 className="size-4 text-ink-2" aria-hidden /><span className="min-w-0"><dt className="text-ink-2 text-[11.5px]">{t('الأكاديمية', 'Academy')}</dt><dd className="font-bold truncate">{tl(academy?.name)}</dd></span></div>
        <div className="flex items-center gap-2"><CalendarDays className="size-4 text-ink-2" aria-hidden /><span><dt className="text-ink-2 text-[11.5px]">{t('تاريخ الطلب', 'Requested')}</dt><dd className="font-bold">{d(req.createdAt)}</dd></span></div>
      </dl>
    </Card>
  )

  if (done || req.status !== 'pending') {
    const granted = done ? done === 'granted' : req.status !== 'declined'
    return (
      <>
        <PageHeader title={t('طلب الموافقة', 'Consent request')} crumbs={crumbs} badge={badge(req.status)} />
        <div className="mx-auto max-w-xl space-y-4">
          {done && (
            <Callout tone={granted ? 'ok' : 'warn'} icon={granted ? CheckCircle2 : XCircle} title={granted ? t('شكرًا! تم حفظ موافقتك', 'Thank you! Your consent is saved') : t('تم رفض الطلب', 'Request declined')}>
              {granted ? t('أصبح ملف ابنك نشطًا وفق الصلاحيات التي اخترتها. يمكنك تغييرها في أي وقت.', 'Your child’s profile is now active with the permissions you chose. You can change them at any time.') : t('لن يتم إنشاء ملف أو نشر أي محتوى. تم إبلاغ الأكاديمية.', 'No profile will be created and nothing will be published. The academy was notified.')}
            </Callout>
          )}
          {header}
          <Card className="p-5" as="div">
            <h3 className="text-[15px] font-extrabold">{t('القرار المسجل', 'Recorded decision')}</h3>
            <ul className="mt-3 space-y-2 text-[14px]">
              {([
                ['profile', t('إنشاء الملف الرياضي', 'Sports profile')],
                ['publishing', t('نشر الملخصات', 'Publishing highlights')],
                ['scoutVisibility', t('الظهور للكشافين الموثقين', 'Visible to verified scouts')],
              ] as const).map(([k, label]) => {
                const on = req.status !== 'declined' && req.scopes[k]
                return (
                  <li key={k} className="flex items-center justify-between gap-3">
                    <span>{label}</span>
                    <Badge tone={on ? 'ok' : 'neutral'}>{on ? t('مسموح', 'Allowed') : t('غير مسموح', 'Not allowed')}</Badge>
                  </li>
                )
              })}
            </ul>
            {req.respondedAt && <p className="mt-3 text-[12.5px] text-ink-2">{t('تاريخ القرار', 'Decided on')} {d(req.respondedAt)}</p>}
          </Card>
          <div className="grid gap-2 sm:grid-cols-3">
            {granted && <LinkButton to={`/p/${child.id}`} icon={Eye}>{t('عرض ملف ابني', 'View child’s profile')}</LinkButton>}
            <LinkButton to="/guardian/privacy" variant="secondary" icon={Lock}>{t('تغيير الصلاحيات', 'Change permissions')}</LinkButton>
            <LinkButton to="/guardian" variant="secondary">{t('العودة للرئيسية', 'Back to home')}</LinkButton>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t('مراجعة طلب الموافقة', 'Review consent request')} subtitle={t('أنت من يقرر ما يُسمح به. يمكنك تغيير قرارك لاحقًا.', 'You decide what is allowed. You can change your decision later.')} crumbs={crumbs} badge={badge(req.status)} />
      <ScreenState requiredRoles={['guardian']}>
        <div className="mx-auto max-w-xl space-y-4 pb-24 lg:pb-0">
          {header}
          <Card className="p-5" as="div">
            <h3 className="text-[15px] font-extrabold">{t('ماذا ستفعل الأكاديمية؟', 'What will the academy do?')}</h3>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-[13.5px] text-ink-2">
              <li>{t('إنشاء ملف رياضي يتضمن المركز والإحصاءات وتقييمات المدربين.', 'Create a sports profile with position, stats and coach assessments.')}</li>
              <li>{t('تصوير المباريات والتدريبات واستخدام الذكاء الاصطناعي لاقتراح لقطات يراجعها المدرب.', 'Film matches and training and use AI to suggest clips that a coach reviews.')}</li>
              <li>{t('عدم مشاركة رقم هاتفك أو عنوانك أو مدرسة ابنك مع أي جهة.', 'Never share your phone, address or your child’s school with anyone.')}</li>
            </ul>
          </Card>

          <ConsentCard icon={UserRound} title={t('إنشاء الملف الرياضي', 'Create sports profile')} description={t('ملف داخل موهبينو تديره الأكاديمية ويطّلع عليه الطاقم الفني.', 'A MOHIBINO profile managed by the academy and visible to its coaching staff.')} checked={scopes.profile} onChange={(v) => setScope('profile', v)} details={[t('الاسم الأول واسم العائلة والمركز', 'First and family name, position'), t('الإحصاءات وتقييمات المدرب', 'Stats and coach assessments')]} />
          <ConsentCard icon={MonitorPlay} title={t('نشر الملخصات', 'Publish highlights')} description={t('نشر ملخصات يعتمدها المدرب على يوتيوب وعلى ملف موهبينو.', 'Publish coach-approved highlights on YouTube and the MOHIBINO profile.')} checked={scopes.publishing} onChange={(v) => setScope('publishing', v)} details={[t('لا يُنشر شيء قبل مراجعة بشرية', 'Nothing is published before human review'), t('يمكن حذف أي ملخص بطلبك', 'Any highlight can be removed on request')]} />
          <ConsentCard icon={Eye} title={t('الظهور للكشافين الموثقين', 'Visible to verified scouts')} description={t('يظهر الملف في بحث الكشافين الموثقين. التواصل فقط عبر الأكاديمية وبموافقتك.', 'The profile appears in verified scout search. Contact only via the academy and with your approval.')} checked={scopes.scoutVisibility} onChange={(v) => setScope('scoutVisibility', v)} details={[t('لا يرى الكشّاف أي بيانات اتصال', 'Scouts never see contact details'), t('كل طلب تواصل يحتاج موافقتك', 'Every contact request needs your approval')]} />

          <Card className="p-5" as="div">
            <RadioGroup
              name="visibility"
              legend={t('من يمكنه رؤية الملف؟', 'Who can see the profile?')}
              value={visibility}
              onChange={chooseVisibility}
              options={[
                { value: 'public', label: t('عام', 'Public'), description: t('أي زائر لموقع موهبينو يرى الملف الرياضي والملخصات', 'Any MOHIBINO visitor sees the sports profile and highlights') },
                { value: 'scouts', label: t('الكشافون الموثقون فقط', 'Verified scouts only'), description: t('موصى به للقُصّر', 'Recommended for minors') },
                { value: 'private', label: t('خاص', 'Private'), description: t('الأكاديمية والأسرة فقط', 'Academy and family only') },
              ]}
            />
          </Card>

          <Callout tone="info" title={t('الاحتفاظ بالبيانات وسحب الموافقة', 'Data retention & withdrawal')}>
            {t('تُحفظ البيانات طوال فترة التسجيل في الأكاديمية. يمكنك سحب الموافقة في أي وقت من صفحة الخصوصية، وتُزال البيانات خلال ٣٠ يومًا.', 'Data is kept while your child is registered with the academy. You can withdraw consent at any time from the privacy page; data is removed within 30 days.')}
          </Callout>

          <div className="sticky bottom-16 lg:static z-10 -mx-4 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
            <div className="grid grid-cols-[1fr_2fr] gap-2">
              <Button variant="secondary" onClick={() => setDeclineOpen(true)}>{t('رفض', 'Decline')}</Button>
              <Button icon={ShieldCheck} onClick={() => { setCode(''); setOtpOpen(true) }} disabled={!scopes.profile && !scopes.publishing && !scopes.scoutVisibility}>
                {t('تأكيد الموافقة', 'Confirm consent')}
              </Button>
            </div>
          </div>
        </div>

        <Modal
          open={otpOpen}
          onClose={() => setOtpOpen(false)}
          size="sm"
          title={t('أكّد برمز التحقق', 'Confirm with verification code')}
          description={<>{t('أرسلنا رمزًا من ٦ أرقام إلى', 'We sent a 6-digit code to')} <bdi dir="ltr" className="num">{sel.guardian(state, GUARDIAN_ID)?.phoneMasked ?? ''}</bdi> {t('(محاكاة — أدخل أي ٦ أرقام).', '(simulated — enter any 6 digits).')}</>}
          footer={
            <>
              <Button variant="secondary" onClick={() => setOtpOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
              <Button onClick={confirm} disabled={code.length < 6}>{t('تأكيد وإرسال', 'Confirm & submit')}</Button>
            </>
          }
        >
          <OtpInput value={code} onChange={setCode} label={t('رمز التحقق', 'Verification code')} />
          <div className="mt-4 rounded-xl bg-canvas p-3 text-[13px]">
            <p className="font-bold">{t('ملخص قرارك', 'Summary of your decision')}</p>
            <p className="mt-1 text-ink-2">
              {[scopes.profile && t('الملف', 'Profile'), scopes.publishing && t('النشر', 'Publishing'), scopes.scoutVisibility && t('الكشافون', 'Scouts')].filter(Boolean).join(' · ') || t('لا شيء', 'Nothing')}
              {' — '}
              {visibility === 'public' ? t('عام', 'Public') : visibility === 'scouts' ? t('الكشافون الموثقون', 'Verified scouts') : t('خاص', 'Private')}
            </p>
          </div>
          <button type="button" onClick={() => toast({ title: t('أُعيد إرسال الرمز (محاكاة)', 'Code resent (simulated)'), tone: 'info' })} className="mt-3 text-[13px] font-bold text-cyan-ink hover:underline">
            {t('إعادة إرسال الرمز', 'Resend code')}
          </button>
        </Modal>

        <ConfirmDialog
          open={declineOpen}
          onClose={() => setDeclineOpen(false)}
          onConfirm={() => {
            actions.respondConsent(req.id, scopes, true)
            setDone('declined')
            toast({ title: t('تم رفض الطلب', 'Request declined'), tone: 'warn' })
          }}
          title={t('رفض طلب الموافقة؟', 'Decline this consent request?')}
          body={t('لن يتم إنشاء ملف أو نشر أي محتوى لابنك. يمكن للأكاديمية إرسال طلب جديد لاحقًا.', 'No profile will be created and nothing will be published. The academy can send a new request later.')}
          confirmLabel={t('رفض الطلب', 'Decline request')}
          tone="danger"
        />
      </ScreenState>
    </>
  )
}
