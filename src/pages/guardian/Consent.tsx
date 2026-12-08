import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Building2, CalendarDays, CheckCircle2, Clock, Eye, FileText, Lock, MonitorPlay, ShieldCheck, ShieldHalf, ShieldOff, UserRound, Users, XCircle, type LucideIcon } from 'lucide-react'
import { Breadcrumbs, type Crumb } from '../../components/layout/shell'
import { Avatar, Badge, Button, LinkButton, OtpInput, RadioGroup, cn, type Tone } from '../../components/ui/primitives'
import { Callout, ConfirmDialog, Modal, useToast } from '../../components/ui/feedback'
import { JourneyRail, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { ConsentRequest, ConsentScopes, Visibility } from '../../lib/types'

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

/* ---------------- Request list ---------------- */

function RequestList() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const status = useSigStatus()
  const badge = useStatusBadge()
  const mine = state.consentRequests.filter((r) => r.guardianId === GUARDIAN_ID)
  const pending = mine.filter((r) => r.status === 'pending')
  const history = mine.filter((r) => r.status !== 'pending')
  const Row = ({ r }: { r: ConsentRequest }) => {
    const child = sel.player(state, r.playerId)
    return (
      <li>
        <Link to={`/guardian/consent/${r.id}`} className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 hover:bg-surface-2">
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
      <SpotlightHero
        compact
        status={status}
        eyebrow={t('القرارات والموافقات', 'Decisions & consent')}
        title={t('طلبات الموافقة', 'Consent requests')}
        subtitle={t('راجع ما تطلبه الأكاديمية لأبنائك وقرّر بنفسك. لا شيء يُنشأ أو يُنشر قبل موافقتك.', 'Review what the academy is asking for your children and decide yourself. Nothing is created or published before you agree.')}
        stats={[
          { label: t('بانتظار ردك', 'Waiting for you'), value: n(pending.length), hint: t('القرار لك وحدك', 'the decision is yours alone') },
          { label: t('قرارات سابقة', 'Past decisions'), value: n(history.length), hint: t('يمكن تعديلها من الخصوصية', 'editable from privacy') },
        ]}
      />
      <StageSection id="pending-h" kicker={t('الآن', 'Now')} title={t('بانتظار ردك', 'Waiting for your reply')} action={<Badge tone={pending.length ? 'warn' : 'neutral'}>{n(pending.length)}</Badge>}>
        <SigFrame status={status} empty={{ icon: ShieldCheck, title: t('لا طلبات معلقة', 'No pending requests'), body: t('عندما ترسل الأكاديمية طلبًا جديدًا يظهر هنا مع شرح كامل لما سيُشارك.', 'When the academy sends a new request it appears here with a full explanation of what will be shared.') }}>
          {pending.length === 0 ? (
            <p className="text-[13px] text-ink-2">{t('لا طلبات معلقة. عندما ترسل الأكاديمية طلبًا جديدًا يظهر هنا مع شرح كامل لما سيُشارك.', 'No pending requests. When the academy sends a new request it appears here with a full explanation of what will be shared.')}</p>
          ) : (
            <ul className="space-y-1">{pending.map((r) => <Row key={r.id} r={r} />)}</ul>
          )}
        </SigFrame>
      </StageSection>
      <StageSection id="history-h" kicker={t('سجل القرارات', 'Decision record')} title={t('السجل', 'History')} meaning={t('كل قرار مؤرخ ومسجّل في سجل التدقيق.', 'Every decision is dated and recorded in the audit log.')}>
        {history.length === 0 ? (
          <p className="text-[13px] text-ink-2">{t('لا قرارات بعد. أول قرار تتخذه سيظهر هنا.', 'No decisions yet. Your first decision will appear here.')}</p>
        ) : (
          <ul className="space-y-1">{history.map((r) => <Row key={r.id} r={r} />)}</ul>
        )}
      </StageSection>
    </div>
  )
}

export default function GuardianConsentPage() {
  const { requestId } = useParams()
  const { t } = useI18n()
  const crumbs = [{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('طلبات الموافقة', 'Consent requests'), to: '/guardian/consent' }]
  if (!requestId)
    return (
      <StageGate requiredRoles={['guardian']}>
        <div className="mb-4"><Breadcrumbs items={[crumbs[0], { label: t('طلبات الموافقة', 'Consent requests') }]} /></div>
        <RequestList />
      </StageGate>
    )
  return <ConsentDetail key={requestId} requestId={requestId} crumbs={crumbs} />
}

/* ---------------- Scope card ---------------- */

function ScopeCard({ icon: Icon, title, description, shared, audience, withdraw, checked, onChange }: {
  icon: LucideIcon
  title: string
  description: string
  shared: string
  audience: string
  withdraw: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const { t } = useI18n()
  const rows: { icon: LucideIcon; k: string; v: string }[] = [
    { icon: FileText, k: t('ما يُشارك', 'What is shared'), v: shared },
    { icon: Users, k: t('من يراه', 'Who sees it'), v: audience },
    { icon: ShieldOff, k: t('كيف تسحبه', 'How to withdraw'), v: withdraw },
  ]
  return (
    <div className={cn('rounded-2xl border-2 p-4 transition-colors sm:p-5', checked ? 'border-emerald bg-emerald-soft' : 'border-line bg-surface')}>
      <div className="flex items-start gap-3">
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', checked ? 'bg-emerald text-navy' : 'bg-inset text-ink-2')}><Icon className="size-5" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-[15.5px] font-extrabold">{title}</h3>
            <button type="button" role="switch" aria-checked={checked} aria-label={title} onClick={() => onChange(!checked)} className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-emerald' : 'bg-line-strong')}>
              <span className={cn('absolute top-1 size-5 rounded-full bg-white shadow transition-all', checked ? 'start-6' : 'start-1')} />
            </button>
          </div>
          <p className="mt-1 text-[13.5px] text-ink-2">{description}</p>
          <dl className="mt-3 grid gap-2 sm:grid-cols-3">
            {rows.map((r) => (
              <div key={r.k} className="rounded-xl bg-surface/70 p-2.5">
                <dt className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-ink-2"><r.icon className="size-3.5" aria-hidden />{r.k}</dt>
                <dd className="mt-0.5 text-[12.5px] leading-snug text-ink">{r.v}</dd>
              </div>
            ))}
          </dl>
          <p className={cn('mt-2 inline-flex items-center gap-1 text-[12px] font-bold', checked ? 'text-emerald-ink' : 'text-ink-2')}>
            {checked ? <ShieldCheck className="size-3.5" aria-hidden /> : <ShieldOff className="size-3.5" aria-hidden />}
            {checked ? t('مسموح', 'Allowed') : t('غير مسموح', 'Not allowed')}
          </p>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Detail ---------------- */

function ConsentDetail({ requestId, crumbs }: { requestId: string; crumbs: Crumb[] }) {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const showLater = !!state.showLater
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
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
      <StageGate requiredRoles={['guardian']}>
        <div className="mb-4"><Breadcrumbs items={crumbs} /></div>
        <h1 className="mb-4 text-[24px] font-extrabold">{t('طلب الموافقة', 'Consent request')}</h1>
        <SigFrame status="empty" empty={{ icon: ShieldHalf, title: t('الطلب غير موجود', 'Request not found'), body: t('ربما تمت إعادة ضبط بيانات العرض. كل طلباتك متاحة في قائمة الموافقات.', 'The demo data may have been reset. All your requests are in the consent list.'), action: <LinkButton to="/guardian/consent">{t('كل الطلبات', 'All requests')}</LinkButton> }}>
          <span />
        </SigFrame>
      </StageGate>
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

  const momentId = `consent-${req.id}`
  const confirm = () => {
    actions.respondConsent(req.id, scopes)
    if (visibility === 'public' && scopes.scoutVisibility) actions.updatePrivacy(child.id, { visibility: 'public' })
    setOtpOpen(false)
    setDone('granted')
    toast({ title: t('تم حفظ موافقتك', 'Your consent was saved'), body: t('تم إبلاغ الأكاديمية وتسجيل القرار في سجل التدقيق.', 'The academy was notified and the decision recorded in the audit log.'), tone: 'ok' })
    if (scopes.profile && !state.experience.seenMoments.includes(momentId)) {
      celebrate({
        id: momentId,
        kind: 'milestone',
        eyebrow: t('قرارك صنع الفرق', 'Your decision made the difference'),
        title: t('مسرح ابنك جاهز', 'Your child’s stage is open'),
        body: t(`أصبح ملف ${child.name.ar.split(' ')[0]} نشطًا بالصلاحيات التي اخترتها فقط. يمكنك تغييرها في أي وقت.`, `${child.name.en.split(' ')[0]}'s profile is now active with only the permissions you chose. You can change them at any time.`),
        identity: { name: tl(child.name), jersey: child.jersey, hue: child.hue, caption: tl(sel.team(state, child.teamId)?.name) },
        next: { label: t('العودة إلى مركز الأسرة', 'Back to the family centre'), to: '/guardian' },
        onClose: () => actions.markMomentSeen(momentId),
      })
    }
  }

  const hero = (title: ReactNode, subtitle: ReactNode) => (
    <SpotlightHero
      compact
      status={status}
      identity={<Avatar name={child.name.en} hue={child.hue} size={72} />}
      eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{tl(req.title)} {badge(req.status)}</span>}
      title={title}
      subtitle={subtitle}
      stats={[
        { label: t('الأكاديمية', 'Academy'), value: <span className="inline-flex items-center gap-1.5 text-[15px]"><Building2 className="size-4" aria-hidden />{tl(academy?.short)}</span>, hint: academy?.verified ? t('أكاديمية موثّقة', 'verified academy') : t('بانتظار التحقق', 'verification pending') },
        { label: t('تاريخ الطلب', 'Requested'), value: <span className="inline-flex items-center gap-1.5 text-[15px]"><CalendarDays className="size-4" aria-hidden />{d(req.createdAt)}</span>, hint: tl(sel.team(state, child.teamId)?.name) },
      ]}
    />
  )

  const scopeRows = ([
    ['profile', t('إنشاء الملف الرياضي', 'Sports profile')],
    ['publishing', t('نشر الملخصات', 'Publishing highlights')],
    ['scoutVisibility', showLater ? t('الظهور للكشافين الموثقين', 'Visible to verified scouts') : t('الظهور للكشافين — لاحقًا واختياري', 'Visible to scouts — later and optional')],
  ] as const)

  if (done || req.status !== 'pending') {
    const granted = done ? done === 'granted' : req.status !== 'declined'
    return (
      <StageGate requiredRoles={['guardian']}>
        <div className="mb-4"><Breadcrumbs items={crumbs} /></div>
        <div className="mx-auto max-w-2xl space-y-4">
          {done && (
            <Callout tone={granted ? 'ok' : 'warn'} icon={granted ? CheckCircle2 : XCircle} title={granted ? t('شكرًا! تم حفظ موافقتك', 'Thank you! Your consent is saved') : t('تم رفض الطلب', 'Request declined')}>
              {granted ? t('أصبح ملف ابنك نشطًا وفق الصلاحيات التي اخترتها. يمكنك تغييرها في أي وقت.', 'Your child’s profile is now active with the permissions you chose. You can change them at any time.') : t('لن يتم إنشاء ملف أو نشر أي محتوى. تم إبلاغ الأكاديمية.', 'No profile will be created and nothing will be published. The academy was notified.')}
            </Callout>
          )}
          {hero(t('طلب الموافقة', 'Consent request'), tl(child.name))}
          <StageSection id="recorded-h" kicker={t('مسجّل في سجل التدقيق', 'Recorded in the audit log')} title={t('القرار المسجل', 'Recorded decision')}>
            <ul className="space-y-2 text-[14px]">
              {scopeRows.map(([k, label]) => {
                const on = req.status !== 'declined' && req.scopes[k]
                return (
                  <li key={k} className="flex min-h-9 items-center justify-between gap-3">
                    <span>{label}</span>
                    <Badge tone={on ? 'ok' : 'neutral'}>{on ? t('مسموح', 'Allowed') : t('غير مسموح', 'Not allowed')}</Badge>
                  </li>
                )
              })}
            </ul>
            {req.respondedAt && <p className="mt-3 text-[12.5px] text-ink-2">{t('تاريخ القرار', 'Decided on')} {d(req.respondedAt)}</p>}
          </StageSection>
          <div className="grid gap-2 sm:grid-cols-3">
            {granted && <LinkButton to={`/p/${child.id}`} icon={Eye} className="min-h-11">{t('عرض ملف ابني', 'View child’s profile')}</LinkButton>}
            <LinkButton to="/guardian/privacy" variant="secondary" icon={Lock} className="min-h-11">{t('تغيير الصلاحيات', 'Change permissions')}</LinkButton>
            <LinkButton to="/guardian" variant="secondary" className="min-h-11">{t('العودة للرئيسية', 'Back to home')}</LinkButton>
          </div>
        </div>
      </StageGate>
    )
  }

  const chosen = (Object.keys(scopes) as (keyof ConsentScopes)[]).some((k) => scopes[k])
  const steps: RailStage[] = [
    { id: 'read', label: t('اقرأ الطلب', 'Read the request'), state: 'done' },
    { id: 'choose', label: t('اختر الصلاحيات', 'Choose permissions'), caption: chosen ? t('تم الاختيار', 'Chosen') : t('لم تختر شيئًا', 'Nothing chosen'), state: chosen ? 'done' : 'current' },
    { id: 'confirm', label: t('أكّد برمز', 'Confirm with a code'), state: chosen ? 'current' : 'upcoming' },
  ]

  return (
    <StageGate requiredRoles={['guardian']}>
      <div className="mb-4"><Breadcrumbs items={crumbs} /></div>
      <div className="mx-auto max-w-2xl space-y-4 pb-24 lg:pb-0">
        {hero(t(`مراجعة طلب الموافقة — ${child.name.ar.split(' ')[0]}`, `Review consent — ${child.name.en.split(' ')[0]}`), t('أنت من يقرر ما يُسمح به. خذ وقتك؛ يمكنك تغيير قرارك لاحقًا.', 'You decide what is allowed. Take your time; you can change your decision later.'))}

        <SigFrame status={status} skeleton={<div className="space-y-3"><div className="skeleton h-24 rounded-2xl" /><div className="skeleton h-40 rounded-2xl" /></div>}>
          <div className="space-y-4">
            <div className="panel p-4 sm:p-5">
              <JourneyRail stages={steps} label={t('خطوات القرار', 'Decision steps')} />
            </div>

            <StageSection id="academy-h" kicker={t('بوضوح', 'Plainly')} title={t('ماذا ستفعل الأكاديمية؟', 'What will the academy do?')}>
              <ul className="list-disc space-y-1 ps-5 text-[13.5px] text-ink-2">
                <li>{t('إنشاء ملف رياضي يتضمن المركز والإحصاءات وتقييمات المدربين.', 'Create a sports profile with position, stats and coach assessments.')}</li>
                <li>{t('تصوير المباريات والتدريبات واستخدام الذكاء الاصطناعي لاقتراح لقطات يراجعها المدرب.', 'Film matches and training and use AI to suggest clips that a coach reviews.')}</li>
                <li>{t('عدم مشاركة رقم هاتفك أو عنوانك أو مدرسة ابنك مع أي جهة.', 'Never share your phone, address or your child’s school with anyone.')}</li>
              </ul>
            </StageSection>

            <section aria-labelledby="scopes-h" className="space-y-3">
              <h2 id="scopes-h" className="text-[17px] font-extrabold">{t('اختر كل صلاحية على حدة', 'Choose each permission separately')}</h2>
              <ScopeCard
                icon={UserRound}
                title={t('إنشاء الملف الرياضي', 'Create sports profile')}
                description={t('ملف تطوّر ملك ابنك وأسرتك، تديره الأكاديمية بإذنكم: تقييمات المدرب، تمارين البيت، تقرير شهري، وريل عائلي خاص بلقطات يعتمدها المدرب.', 'A development profile owned by your child and family, managed by the academy with your permission: coach assessments, home drills, a monthly report and a private family reel of coach-approved clips.')}
                shared={t('الاسم والمركز وتقييمات المدرب وفيديوهات التمارين ولقطات المباريات', 'Name, position, coach assessments, drill videos and match clips')}
                audience={t('الأكاديمية والأسرة فقط', 'Only the academy and your family')}
                withdraw={t('بضغطة من صفحة الخصوصية — تُزال اللقطات وفيديوهات التمارين فورًا', 'One tap on the privacy page — clips and drill videos are removed immediately')}
                checked={scopes.profile}
                onChange={(v) => setScope('profile', v)}
              />
              <ScopeCard
                icon={MonitorPlay}
                title={t('النشر العام — لاحقًا واختياري', 'Public publishing — later and optional')}
                description={t('غير مطلوب لريل العائلة أو التقرير الشهري. لو فعّلته لاحقًا تُنشر ملخصات يعتمدها المدرب على الملف العام.', 'Not needed for the family reel or the monthly report. If you turn it on later, coach-approved highlights are published on the public profile.')}
                shared={t('لقطات مباريات اعتمدها المدرب فقط', 'Only coach-approved match clips')}
                audience={t('حسب مستوى الظهور الذي تختاره أدناه', 'Depends on the visibility you choose below')}
                withdraw={t('تُخفى الملخصات عن الصفحات العامة فور السحب', 'Highlights are hidden from public pages the moment you withdraw')}
                checked={scopes.publishing}
                onChange={(v) => setScope('publishing', v)}
              />
              <ScopeCard
                icon={Eye}
                title={showLater ? t('الظهور للكشافين الموثقين', 'Visible to verified scouts') : t('الظهور للكشافين — لاحقًا واختياري', 'Visible to scouts — later and optional')}
                description={t('يظهر الملف في بحث الكشافين الموثقين. التواصل فقط عبر الأكاديمية وبموافقتك.', 'The profile appears in verified scout search. Contact only via the academy and with your approval.')}
                shared={t('الأدلة الرياضية فقط — بلا أي بيانات تواصل', 'Sporting evidence only — never contact details')}
                audience={t('كشّافون تحققت منهم المنصة', 'Scouts verified by the platform')}
                withdraw={t('يختفي من البحث فور إيقافه', 'Disappears from search as soon as you switch it off')}
                checked={scopes.scoutVisibility}
                onChange={(v) => setScope('scoutVisibility', v)}
              />
            </section>

            <StageSection id="visibility-h" kicker={t('مستوى الظهور', 'Visibility level')} title={t('من يمكنه رؤية الملف؟', 'Who can see the profile?')} meaning={t('«الكشافون الموثقون فقط» هو الخيار الموصى به للقُصّر.', '“Verified scouts only” is the recommended option for minors.')}>
              <RadioGroup
                name="visibility"
                legend={t('من يمكنه رؤية الملف؟', 'Who can see the profile?')}
                value={visibility}
                onChange={chooseVisibility}
                options={[
                  { value: 'public', label: t('عام', 'Public'), description: t('أي زائر يرى عرضًا تشويقيًا آمنًا؛ الأدلة الكاملة للكشافين الموثقين فقط', 'Any visitor sees a safe teaser; full evidence stays with verified scouts') },
                  { value: 'scouts', label: t('الكشافون الموثقون فقط', 'Verified scouts only'), description: t('موصى به للقُصّر', 'Recommended for minors') },
                  { value: 'private', label: t('خاص', 'Private'), description: t('الأكاديمية والأسرة فقط', 'Academy and family only') },
                ]}
              />
            </StageSection>

            <Callout tone="info" title={t('الاحتفاظ بالبيانات وسحب الموافقة', 'Data retention & withdrawal')}>
              {t('تُحفظ البيانات طوال فترة التسجيل في الأكاديمية. يمكنك سحب الموافقة في أي وقت من صفحة الخصوصية، وتُزال البيانات خلال ٣٠ يومًا.', 'Data is kept while your child is registered with the academy. You can withdraw consent at any time from the privacy page; data is removed within 30 days.')}
            </Callout>
          </div>
        </SigFrame>

        <div className="sticky bottom-24 z-10 -mx-4 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
          <div className="grid grid-cols-[1fr_2fr] gap-2">
            <Button variant="secondary" className="min-h-11" onClick={() => setDeclineOpen(true)}>{t('رفض', 'Decline')}</Button>
            <Button icon={ShieldCheck} className="min-h-11" onClick={() => { setCode(''); setOtpOpen(true) }} disabled={!chosen}>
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
        <div className="mt-4 rounded-xl bg-inset p-3 text-[13px]">
          <p className="font-bold">{t('ملخص قرارك', 'Summary of your decision')}</p>
          <p className="mt-1 text-ink-2">
            {[scopes.profile && t('الملف', 'Profile'), scopes.publishing && t('النشر', 'Publishing'), scopes.scoutVisibility && t('الكشافون', 'Scouts')].filter(Boolean).join(' · ') || t('لا شيء', 'Nothing')}
            {' — '}
            {visibility === 'public' ? t('عام', 'Public') : visibility === 'scouts' ? t('الكشافون الموثقون', 'Verified scouts') : t('خاص', 'Private')}
          </p>
        </div>
        <button type="button" onClick={() => toast({ title: t('أُعيد إرسال الرمز (محاكاة)', 'Code resent (simulated)'), tone: 'info' })} className="mt-3 inline-flex min-h-11 items-center text-[13px] font-bold text-cyan-ink hover:underline">
          <Clock className="me-1.5 size-4" aria-hidden />{t('إعادة إرسال الرمز', 'Resend code')}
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
    </StageGate>
  )
}
