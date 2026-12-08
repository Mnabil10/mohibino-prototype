import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { CheckCircle2, ExternalLink, MailCheck, MessageCircle, RefreshCw, Send, UserPlus } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Avatar, Badge, Button, Field, Input, LinkButton, RadioGroup, Select, SimTag, type Tone } from '../../components/ui/primitives'
import { Callout, EmptyState, Modal, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { JourneyRail, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { useSwitchRole } from '../../components/layout/prototype'
import { IncomingTransfers } from '../../components/signature/familyControl'
import { useI18n } from '../../lib/i18n'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Invitation, Position } from '../../lib/types'

type Channel = 'whatsapp' | 'sms' | 'email'

export default function InvitationsPage() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const switchRole = useSwitchRole()
  const sig = useSigStatus()
  const [params] = useSearchParams()
  const acadId = sel.currentAcademyId(state)
  const teams = state.teams.filter((x) => x.academyId === acadId)
  const drafts = state.players.filter((p) => p.academyId === acadId && p.status === 'draft')
  const invitations = state.invitations.filter((i) => i.academyId === acadId)
  const presetTeam = params.get('team')

  const [open, setOpen] = useState(!!presetTeam)
  const [mode, setMode] = useState<'existing' | 'new'>(drafts.length ? 'existing' : 'new')
  const [playerId, setPlayerId] = useState(drafts.find((p) => p.id === JOURNEY_PLAYER_ID)?.id ?? drafts[0]?.id ?? '')
  const [teamId, setTeamId] = useState(presetTeam ?? sel.player(state, playerId)?.teamId ?? teams[0]?.id ?? '')
  const [channel, setChannel] = useState<Channel>('whatsapp')
  const [np, setNp] = useState({ nameAr: '', nameEn: '', age: '14', position: 'CM' as Position, guardianName: '', guardianPhone: '' })
  const [errors, setErrors] = useState<Record<string, boolean>>({})
  const [sentId, setSentId] = useState<string | null>(null)

  const sent = sentId ? state.invitations.find((i) => i.id === sentId) : undefined
  const effectiveMode = drafts.length ? mode : 'new'
  const selected = sel.player(state, playerId)
  const previewName = effectiveMode === 'existing' ? tl(selected?.name) : np.nameAr || t('اسم اللاعب', 'player name')
  const academy = sel.academy(state, acadId)

  const counts = {
    sent: invitations.filter((i) => i.status === 'sent').length,
    opened: invitations.filter((i) => i.status === 'opened').length,
    consented: invitations.filter((i) => i.status === 'consented').length,
    declined: invitations.filter((i) => i.status === 'declined' || i.status === 'expired').length,
  }
  const total = Math.max(invitations.length, 1)
  const activeCount = invitations.filter((i) => sel.player(state, i.playerId)?.status === 'active').length
  const funnel = [
    { id: 'sent', label: t('أُرسلت', 'Sent'), value: invitations.length, owner: t('الأكاديمية أرسلت الرابط', 'Academy sent the link') },
    { id: 'opened', label: t('فُتحت', 'Opened'), value: counts.opened + counts.consented + counts.declined, owner: t('الأسرة تراجع ما سيُشارك', 'Family reviews what is shared') },
    { id: 'consented', label: t('موافقة', 'Consented'), value: counts.consented, owner: t('الأسرة منحت الموافقة برمز', 'Family consented with a code') },
    { id: 'active', label: t('ملف نشط', 'Active profile'), value: activeCount, owner: t('الملف جاهز للتطوير والنشر', 'Profile ready to develop & publish') },
  ]
  const funnelStages: RailStage[] = funnel.map((f, i) => ({
    id: f.id,
    label: f.label,
    caption: `${n(f.value)}`,
    state: f.value === 0 ? 'upcoming' : i === funnel.length - 1 || funnel[i + 1].value < f.value ? 'current' : 'done',
  }))

  const statusMap: Record<Invitation['status'], [Tone, string]> = {
    sent: ['info', t('أُرسلت', 'Sent')],
    opened: ['warn', t('فُتحت', 'Opened')],
    consented: ['ok', t('تمت الموافقة', 'Consented')],
    declined: ['err', t('مرفوضة', 'Declined')],
    expired: ['neutral', t('منتهية', 'Expired')],
  }
  const channelLabel: Record<Channel, string> = { whatsapp: t('واتساب', 'WhatsApp'), sms: t('رسالة نصية', 'SMS'), email: t('بريد إلكتروني', 'Email') }

  const submit = () => {
    const e: Record<string, boolean> = {}
    if (!teamId) e.team = true
    if (effectiveMode === 'existing' && !playerId) e.player = true
    if (effectiveMode === 'new') {
      if (!np.nameAr.trim()) e.nameAr = true
      if (!np.guardianName.trim()) e.guardianName = true
      if (np.guardianPhone.replace(/\D/g, '').length < 9) e.guardianPhone = true
    }
    setErrors(e)
    if (Object.keys(e).length) return
    const id = effectiveMode === 'existing'
      ? actions.invitePlayer({ playerId, teamId, channel })
      : actions.invitePlayer({ newPlayer: { nameAr: np.nameAr, nameEn: np.nameEn, age: Number(np.age) || 14, position: np.position, teamId, guardianName: np.guardianName, guardianPhone: np.guardianPhone }, teamId, channel })
    setOpen(false)
    setSentId(id)
    toast({ title: t('أُرسلت الدعوة وطلب الموافقة', 'Invitation and consent request sent'), body: `${channelLabel[channel]} · ${previewName}` })
  }

  return (
    <>
      <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الدعوات', 'Invitations') }]} />
        <SpotlightHero
          compact
          status={sig}
          eyebrow={t('الموافقة أولًا', 'Consent first')}
          title={t('الدعوات وموافقات أولياء الأمور', 'Invitations & guardian consent')}
          subtitle={t('لا يُنشأ أي ملف عام لقاصر قبل موافقة ولي الأمر الصريحة.', 'No public profile is created for a minor before explicit guardian consent.')}
          objective={{
            label: t('بانتظار الأسر', 'Waiting on families'),
            title: counts.sent + counts.opened ? t(`${n(counts.sent + counts.opened)} أسرة لم تحسم الموافقة — ذكّرها بلطف`, `${counts.sent + counts.opened} families haven’t decided — send a gentle reminder`) : t('كل الأسر حسمت قرارها', 'Every family has decided'),
          }}
          stats={[
            { label: t('معدل الموافقة', 'Consent rate'), value: `${n(Math.round((counts.consented / total) * 100))}%`, hint: t('من كل الدعوات المرسلة', 'of all invitations sent') },
            { label: t('مرفوضة / منتهية', 'Declined / expired'), value: n(counts.declined), hint: t('قرار الأسرة محترم دائمًا', 'the family’s decision always stands') },
          ]}
          actions={<Button icon={UserPlus} onClick={() => setOpen(true)}>{t('دعوة لاعب', 'Invite player')}</Button>}
        />
        {drafts.length > 0 && (
          <Callout tone="gold" title={t(`${drafts.length} لاعب بحالة مسودة بانتظار الدعوة`, `${drafts.length} draft players waiting to be invited`)} action={<Button size="sm" onClick={() => { setMode('existing'); setOpen(true) }}>{t('دعوة الآن', 'Invite now')}</Button>}>
            {drafts.map((p) => tl(p.name)).join(t('، ', ', '))}
          </Callout>
        )}

        <IncomingTransfers />

        <StageSection id="funnel-h" kicker={t('مسار الموافقة', 'Consent funnel')} title={t('من إرسال الدعوة حتى تفعيل الملف', 'From invitation to active profile')} meaning={t('كل مرحلة لها مالك واضح — الأكاديمية تدعو، والأسرة تقرّر.', 'Each stage has a clear owner — the academy invites, the family decides.')}>
          <JourneyRail status={sig} label={t('مسار الموافقة', 'Consent funnel')} stages={funnelStages} />
          <ul className="mt-4 grid gap-2 sm:grid-cols-4">
            {funnel.map((f) => (
              <li key={f.id} className="rounded-xl bg-inset px-3 py-2.5">
                <p className="flex items-baseline justify-between gap-2"><span className="text-[12.5px] font-bold">{f.label}</span><b className="text-[18px] num">{n(f.value)}</b></p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden><div className="h-full rounded-full bg-[var(--role-a)]" style={{ width: `${(f.value / total) * 100}%` }} /></div>
                <p className="mt-1 text-[11.5px] text-ink-3">{f.owner}</p>
              </li>
            ))}
          </ul>
        </StageSection>

        <StageSection id="tracker-h" kicker={t('المتابعة', 'Follow-up')} title={t('متتبع الدعوات', 'Invitation tracker')} meaning={t('أعد الإرسال لمن لم يفتح الدعوة، أو افتح رابط ولي الأمر كما يراه.', 'Resend to families who haven’t opened it, or open the guardian link as they see it.')}>
          <SigFrame status={sig} empty={{ icon: MailCheck, title: t('لا توجد دعوات بعد', 'No invitations yet'), body: t('أول دعوة ترسل لولي الأمر رابطًا آمنًا لمراجعة ما سيُشارك ومنح الموافقة.', 'The first invitation sends the guardian a secure link to review what is shared and give consent.'), action: <Button onClick={() => setOpen(true)}>{t('دعوة لاعب', 'Invite player')}</Button> }}>
          {invitations.length === 0 ? (
            <EmptyState compact icon={MailCheck} title={t('لا توجد دعوات', 'No invitations')} body={t('ابدأ بدعوة لاعب وأسرته.', 'Start by inviting a player and family.')} />
          ) : (
            <DataTable<Invitation>
              caption={t('متتبع الدعوات', 'Invitation tracker')}
              rows={invitations}
              rowKey={(r) => r.id}
              mobileTitle={(r) => <b>{tl(sel.player(state, r.playerId)?.name)}</b>}
              columns={[
                { key: 'p', header: t('اللاعب', 'Player'), mobileHidden: true, render: (r) => { const p = sel.player(state, r.playerId); return <span className="flex items-center gap-2"><Avatar name={p?.name.en ?? '?'} hue={p?.hue} size={32} /><b>{tl(p?.name)}</b></span> } },
                { key: 'g', header: t('ولي الأمر', 'Guardian'), render: (r) => tl(sel.guardian(state, r.guardianId)?.name) },
                { key: 'team', header: t('الفريق', 'Team'), render: (r) => tl(sel.team(state, r.teamId)?.name) },
                { key: 'ch', header: t('القناة', 'Channel'), render: (r) => channelLabel[r.channel] },
                { key: 'st', header: t('الحالة', 'Status'), render: (r) => <Badge tone={statusMap[r.status][0]} dot>{statusMap[r.status][1]}</Badge> },
                { key: 'cr', header: t('طلب الموافقة', 'Consent request'), render: (r) => { const c = state.consentRequests.find((x) => x.id === r.consentRequestId); return c ? <Badge tone={c.status === 'granted' ? 'ok' : c.status === 'partial' ? 'gold' : c.status === 'declined' ? 'err' : 'warn'}>{c.status === 'granted' ? t('كاملة', 'Granted') : c.status === 'partial' ? t('جزئية', 'Partial') : c.status === 'declined' ? t('مرفوضة', 'Declined') : t('معلقة', 'Pending')}</Badge> : '—' } },
                { key: 'dt', header: t('أُرسلت في', 'Sent on'), render: (r) => d(r.sentAt) },
                {
                  key: 'act', header: t('إجراءات', 'Actions'), render: (r) => (
                    <span className="flex flex-wrap gap-1.5">
                      {r.status !== 'consented' && (
                        <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => { actions.resendInvitation(r.id); toast({ title: t('أعيد إرسال الدعوة', 'Invitation resent'), body: channelLabel[r.channel], tone: 'info' }) }}>{t('إعادة إرسال', 'Resend')}</Button>
                      )}
                      <LinkButton size="sm" variant="ghost" icon={ExternalLink} to={`/invite/${r.consentRequestId}`}>{t('رابط ولي الأمر', 'Guardian link')}</LinkButton>
                    </span>
                  ),
                },
              ]}
            />
          )}
          </SigFrame>
        </StageSection>
      </div>
      </StageGate>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title={t('دعوة لاعب وولي أمره', 'Invite a player and guardian')}
        description={t('يتلقى ولي الأمر رابطًا لمراجعة الدعوة ومنح الموافقات. لا يظهر الملف قبل ذلك.', 'The guardian receives a link to review the invitation and grant consent. The profile stays hidden until then.')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button icon={Send} onClick={submit}>{t('إرسال الدعوة', 'Send invitation')}</Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            {drafts.length > 0 && (
              <RadioGroup
                name="mode"
                inline
                legend={t('اللاعب', 'Player')}
                value={effectiveMode}
                onChange={setMode}
                options={[
                  { value: 'existing', label: t('لاعب مسجّل (مسودة)', 'Existing draft player') },
                  { value: 'new', label: t('لاعب جديد', 'New player') },
                ]}
              />
            )}
            {effectiveMode === 'existing' ? (
              <Field label={t('اختر اللاعب', 'Choose player')} htmlFor="inv-p" error={errors.player ? t('اختر لاعبًا', 'Choose a player') : undefined}>
                <Select id="inv-p" value={playerId} onChange={(e) => { setPlayerId(e.target.value); const p = sel.player(state, e.target.value); if (p && !presetTeam) setTeamId(p.teamId) }} options={drafts.map((p) => ({ value: p.id, label: `${tl(p.name)} — ${tl(POSITION_LABEL[p.position])}` }))} />
              </Field>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('الاسم (عربي)', 'Name (Arabic)')} htmlFor="np-ar" required error={errors.nameAr ? t('مطلوب', 'Required') : undefined}>
                  <Input id="np-ar" aria-invalid={errors.nameAr} value={np.nameAr} onChange={(e) => setNp({ ...np, nameAr: e.target.value })} placeholder="عمر خالد" />
                </Field>
                <Field label={t('الاسم (إنجليزي)', 'Name (English)')} htmlFor="np-en">
                  <Input id="np-en" dir="ltr" value={np.nameEn} onChange={(e) => setNp({ ...np, nameEn: e.target.value })} placeholder="Omar Khaled" />
                </Field>
                <Field label={t('العمر', 'Age')} htmlFor="np-age">
                  <Input id="np-age" type="number" min={8} max={21} value={np.age} onChange={(e) => setNp({ ...np, age: e.target.value })} />
                </Field>
                <Field label={t('المركز', 'Position')} htmlFor="np-pos">
                  <Select id="np-pos" value={np.position} onChange={(e) => setNp({ ...np, position: e.target.value as Position })} options={(Object.keys(POSITION_LABEL) as Position[]).map((k) => ({ value: k, label: tl(POSITION_LABEL[k]) }))} />
                </Field>
                <Field label={t('اسم ولي الأمر', 'Guardian name')} htmlFor="np-g" required error={errors.guardianName ? t('مطلوب', 'Required') : undefined}>
                  <Input id="np-g" aria-invalid={errors.guardianName} value={np.guardianName} onChange={(e) => setNp({ ...np, guardianName: e.target.value })} />
                </Field>
                <Field label={t('جوال ولي الأمر', 'Guardian mobile')} htmlFor="np-ph" required hint={t('يُخزَّن مخفيًا ولا يظهر للكشافين', 'Stored masked, never shown to scouts')} error={errors.guardianPhone ? t('رقم غير صالح', 'Invalid number') : undefined}>
                  <Input id="np-ph" dir="ltr" inputMode="tel" aria-invalid={errors.guardianPhone} value={np.guardianPhone} onChange={(e) => setNp({ ...np, guardianPhone: e.target.value })} placeholder="01X XXXX XXXX" />
                </Field>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('الفريق', 'Team')} htmlFor="inv-team" error={errors.team ? t('اختر فريقًا', 'Choose a team') : undefined}>
                <Select id="inv-team" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={teams.map((x) => ({ value: x.id, label: tl(x.name) }))} />
              </Field>
              <Field label={t('قناة الإرسال', 'Channel')} htmlFor="inv-ch">
                <Select id="inv-ch" value={channel} onChange={(e) => setChannel(e.target.value as Channel)} options={(['whatsapp', 'sms', 'email'] as Channel[]).map((c) => ({ value: c, label: channelLabel[c] }))} />
              </Field>
            </div>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-2 text-[13px] font-bold">{t('معاينة الرسالة', 'Message preview')} <SimTag /></p>
            <div className="rounded-2xl bg-inset p-3">
              <div className="rounded-xl rounded-ss-none bg-surface-3 p-3 text-[13px] leading-relaxed shadow-sm">
                <p className="flex items-center gap-1 font-bold text-emerald-ink"><MessageCircle className="size-4" aria-hidden /> MOHIBINO</p>
                <p className="mt-1">
                  {t(
                    `السلام عليكم، تدعوكم ${tl(academy?.name)} لتسجيل ${previewName} في ${tl(sel.team(state, teamId)?.name)}. لمراجعة الدعوة ومنح الموافقة: mohibino.example/i/•••`,
                    `Hello, ${tl(academy?.name)} invites ${previewName} to join ${tl(sel.team(state, teamId)?.name)}. Review and consent: mohibino.example/i/•••`,
                  )}
                </p>
              </div>
            </div>
            <p className="mt-2 text-[12px] text-ink-2">{t('لا تُرسل رسائل حقيقية في النموذج الأولي.', 'No real messages are sent in the prototype.')}</p>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!sent}
        onClose={() => setSentId(null)}
        title={t('تم إرسال الدعوة', 'Invitation sent')}
        description={t('الخطوة التالية في الرحلة: يراجع ولي الأمر الدعوة ويمنح الموافقة.', 'Next journey step: the guardian reviews the invitation and grants consent.')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSentId(null)}>{t('البقاء هنا', 'Stay here')}</Button>
            {sent && <Button iconEnd={ExternalLink} onClick={() => { setSentId(null); switchRole('guardian', `/invite/${sent.consentRequestId}`) }}>{t('فتح كولي أمر', 'Open as guardian')}</Button>}
          </>
        }
      >
        {sent && (
          <div className="flex items-center gap-3 rounded-2xl bg-emerald-soft p-4">
            <CheckCircle2 className="size-8 text-emerald-ink" aria-hidden />
            <div className="text-[14px]">
              <p className="font-extrabold">{tl(sel.player(state, sent.playerId)?.name)}</p>
              <p className="text-ink-2">{tl(sel.guardian(state, sent.guardianId)?.name)} · {channelLabel[sent.channel]}</p>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
