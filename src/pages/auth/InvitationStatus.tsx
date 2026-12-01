import { useEffect } from 'react'
import { useParams } from 'react-router'
import { BadgeCheck, Eye, EyeOff, Lock, MailOpen, ShieldCheck, UserRound } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { Avatar, Badge, Button, Card, LinkButton } from '../../components/ui/primitives'
import { Callout, EmptyState } from '../../components/ui/feedback'
import { JourneyRail, useSigStatus, type RailStage } from '../../components/signature/core'
import { useSwitchRole } from '../../components/layout/prototype'

export default function InvitationStatus() {
  const { requestId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const switchRole = useSwitchRole()
  const status = useSigStatus()

  const req =
    state.consentRequests.find((r) => r.id === requestId) ??
    state.consentRequests.find((r) => r.kind === 'onboarding' && r.status === 'pending' && r.guardianId === 'g-abdullah') ??
    [...state.consentRequests].filter((r) => r.kind === 'onboarding').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const inv = req ? state.invitations.find((i) => i.consentRequestId === req.id) : undefined
  const invStatus = inv?.status
  const reqId = req?.id

  useEffect(() => {
    if (reqId && invStatus === 'sent') actions.openInvitation(reqId)
  }, [reqId, invStatus, actions])

  if (!req) {
    return (
      <Card as="div">
        <h1 className="sr-only">{t('دعوة غير موجودة', 'Invitation not found')}</h1>
        <EmptyState icon={MailOpen} title={t('لا توجد دعوة', 'No invitation found')} body={t('قد يكون الرابط منتهي الصلاحية. اطلب من الأكاديمية إرسال دعوة جديدة.', 'The link may have expired. Ask the academy to send a new invitation.')} action={<Button onClick={() => switchRole('academy_owner', '/academy/invitations')}>{t('إدارة الدعوات (الأكاديمية)', 'Manage invitations (academy)')}</Button>} />
      </Card>
    )
  }

  const player = sel.player(state, req.playerId)
  const academy = sel.academy(state, req.academyId)
  const team = sel.team(state, inv?.teamId ?? player?.teamId)
  const guardian = sel.guardian(state, req.guardianId)
  const declined = req.status === 'declined'
  const consented = req.status === 'granted' || req.status === 'partial'
  const active = player?.status === 'active'

  const opened = invStatus !== 'sent' || consented || declined
  const stages: RailStage[] = [
    { id: 'sent', label: t('أُرسلت الدعوة', 'Invitation sent'), caption: d(inv?.sentAt ?? req.createdAt), state: 'done' },
    { id: 'opened', label: t('فُتحت الدعوة', 'Invitation opened'), state: opened ? 'done' : 'current' },
    {
      id: 'consent',
      label: t('موافقة ولي الأمر', 'Guardian consent'),
      caption: declined ? t('تم الرفض', 'Declined') : consented ? d(req.respondedAt ?? req.createdAt) : t('بانتظار قرارك', 'Awaiting your decision'),
      state: consented ? 'done' : opened && !declined ? 'current' : 'upcoming',
      locked: declined,
    },
    { id: 'active', label: t('الملف نشط', 'Profile active'), caption: consented && active ? t('بالصلاحيات التي اخترتها', 'With the permissions you chose') : undefined, state: consented && active ? 'done' : 'upcoming', locked: !consented },
  ]

  return (
    <div>
      <div className="flex items-center gap-2">
        <Badge tone="info" icon={MailOpen}>{t('دعوة من أكاديمية', 'Academy invitation')}</Badge>
        {academy?.verified && <Badge tone="emerald" icon={BadgeCheck}>{t('أكاديمية موثقة', 'Verified academy')}</Badge>}
      </div>
      <h1 className="mt-3 text-[24px] font-extrabold leading-snug">
        {t(`${tl(academy?.name)} تدعو ${tl(player?.name).split(' ')[0]} للانضمام إلى موهبينو`, `${tl(academy?.name)} invites ${tl(player?.name).split(' ')[0]} to join MOHIBINO`)}
      </h1>
      <p className="mt-1 text-[14px] text-ink-2">{t(`مرحبًا ${tl(guardian?.name)}، هذه الدعوة موجهة لك بصفتك ولي الأمر.`, `Hello ${tl(guardian?.name)}, this invitation is addressed to you as the guardian.`)}</p>

      {player && (
        <Card as="div" className="mt-5 flex items-center gap-4 p-4">
          <Avatar name={player.name.en} hue={player.hue} size={56} />
          <div className="min-w-0">
            <p className="text-[16px] font-extrabold">{tl(player.name)}</p>
            <p className="text-[13px] text-ink-2">{tl(POSITION_LABEL[player.position])} · <span className="num">{n(player.age)}</span> {t('سنة', 'yrs')} · {tl(team?.name)}</p>
            <p className="text-[12px] text-ink-2">{t('تاريخ الدعوة', 'Invited on')} {d(inv?.sentAt ?? req.createdAt)}</p>
          </div>
        </Card>
      )}

      <Card as="div" className="mt-4 p-5">
        <h2 className="text-[15px] font-extrabold">{t('حالة الدعوة', 'Invitation status')}</h2>
        <p className="mt-1 text-[12.5px] text-ink-2">{t('أربع مراحل، وكلها تبدأ بقرارك أنت.', 'Four stages — and each one starts with your decision.')}</p>
        <div className="mt-4"><JourneyRail status={status} stages={stages} label={t('مراحل الدعوة', 'Invitation stages')} /></div>
      </Card>

      {declined ? (
        <div className="mt-4">
          <Callout tone="err" title={t('تم رفض الدعوة', 'Invitation declined')}>
            {t('لن يُنشأ ملف للاعب ولن تُنشر أي بيانات. يمكن للأكاديمية إرسال دعوة جديدة لاحقًا.', 'No profile will be created and nothing will be published. The academy can send a new invitation later.')}
          </Callout>
        </div>
      ) : consented ? (
        <div className="mt-4 space-y-3">
          <Callout tone="ok" title={t('تم منح الموافقة — الملف نشط', 'Consent granted — profile active')}>
            {t('يمكنك تعديل الموافقات أو سحبها في أي وقت من إعدادات الخصوصية.', 'You can change or withdraw consent at any time from privacy settings.')}
          </Callout>
          <div className="grid gap-2 sm:grid-cols-2">
            <LinkButton to={`/p/${req.playerId}`} icon={UserRound}>{t('عرض ملف اللاعب', 'View player profile')}</LinkButton>
            <Button variant="secondary" icon={ShieldCheck} onClick={() => switchRole('guardian', '/guardian/privacy')}>{t('إدارة الخصوصية', 'Manage privacy')}</Button>
          </div>
        </div>
      ) : (
        <>
          <Card as="div" className="mt-4 p-5">
            <h2 className="text-[15px] font-extrabold">{t('ما الذي ستوافق عليه؟', 'What you will be asked to approve')}</h2>
            <ul className="mt-3 space-y-2.5 text-[14px]">
              <li className="flex items-start gap-2"><UserRound className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /> {t('إنشاء ملف رياضي: الاسم، المركز، العمر، الإحصائيات وتقييمات المدرب.', 'A sports profile: name, position, age, statistics and coach assessments.')}</li>
              <li className="flex items-start gap-2"><Eye className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /> {t('نشر الملخصات المعتمدة من المدرب على يوتيوب وعلى الملف.', 'Publishing coach-approved highlights to YouTube and the profile.')}</li>
              <li className="flex items-start gap-2"><EyeOff className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /> {t('ظهور الملف للكشافين الموثقين — دون أي بيانات تواصل.', 'Visibility to verified scouts — without any contact details.')}</li>
            </ul>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-inset p-3 text-[13px] text-ink-2">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> {t('لا يُنشر أي شيء قبل موافقتك، ويمكنك اختيار كل بند على حدة.', 'Nothing is published before you consent, and you can choose each item separately.')}
            </p>
          </Card>
          <Button className="mt-5 min-h-12" size="lg" block icon={ShieldCheck} onClick={() => switchRole('guardian', `/guardian/consent/${req.id}`)}>
            {t('مراجعة ومنح الموافقة', 'Review and give consent')}
          </Button>
          <p className="mt-2 text-center text-[12px] text-ink-2">{t('سيتم تسجيل دخولك كولي أمر (محاكاة)', 'You’ll be signed in as the guardian (simulated)')}</p>
        </>
      )}
    </div>
  )
}
