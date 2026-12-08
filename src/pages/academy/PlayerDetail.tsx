import { useState } from 'react'
import { useParams } from 'react-router'
import { ArrowRight, ExternalLink, Pause, Pencil, Play, Star, UserRound, Send } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Badge, Button, Field, Input, LinkButton, Select, Tabs, cn } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, Modal, Callout, useToast } from '../../components/ui/feedback'
import { ConsentBadges, KeyValue, PlayerStatusBadge, VideoCard, VisibilityBadge } from '../../components/ui/domain'
import { JerseyBadge, ProgressStory, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { TalentPassport } from '../../components/signature/talent'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { ATTR_LABEL, developmentLevel, familyMonth } from '../../lib/experience'
import type { Attributes, Position } from '../../lib/types'
import { useShowLater } from '../../lib/mvp'

type Tab = 'development' | 'notes' | 'videos'

const OWNER_LABEL = {
  player: { ar: 'اللاعب', en: 'Player' },
  guardian: { ar: 'ولي الأمر', en: 'Guardian' },
  coach: { ar: 'المدرب', en: 'Coach' },
  media: { ar: 'فريق الإعلام', en: 'Media team' },
  academy: { ar: 'الأكاديمية', en: 'Academy' },
} as const

export default function PlayerDetailPage() {
  const { playerId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const showLater = useShowLater()
  const toast = useToast()
  const sig = useSigStatus()
  const [tab, setTab] = useState<Tab>('development')
  const [confirmInvite, setConfirmInvite] = useState(false)
  const [confirmPause, setConfirmPause] = useState(false)
  const [edit, setEdit] = useState(false)
  const player = sel.player(state, playerId)
  const [form, setForm] = useState({ jersey: String(player?.jersey ?? ''), position: player?.position ?? 'CM' })

  if (!player) {
    return (
      <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
        <Breadcrumbs items={[{ label: t('اللاعبون', 'Players'), to: '/academy/players' }, { label: '—' }]} />
        <h1 className="mt-3 text-[24px] font-black">{t('اللاعب غير موجود', 'Player not found')}</h1>
        <div className="panel mt-4">
          <EmptyState icon={UserRound} title={t('لم نعثر على هذا اللاعب', 'We couldn’t find this player')} body={t('ربما تمت إعادة ضبط بيانات العرض.', 'The demo data may have been reset.')} action={<LinkButton to="/academy/players">{t('العودة للدليل', 'Back to directory')}</LinkButton>} />
        </div>
      </StageGate>
    )
  }

  const team = sel.team(state, player.teamId)
  const academy = sel.academy(state, player.academyId)
  const guardian = sel.guardian(state, player.guardianId)
  const notes = state.coachNotes.filter((c) => c.playerId === player.id)
  const videos = state.videos.filter((v) => player.videoIds.includes(v.id))
  const invitation = state.invitations.find((i) => i.playerId === player.id)
  const level = developmentLevel(player)
  // What the family received this month — replaces scouting readiness (discovery is a later feature).
  const month = familyMonth(state, player)
  const next = month.next
  const inviteStatus: Record<string, string> = { sent: t('أُرسلت', 'Sent'), opened: t('فُتحت', 'Opened'), consented: t('تمت الموافقة', 'Consented'), declined: t('مرفوضة', 'Declined'), expired: t('منتهية', 'Expired') }

  return (
    <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('اللاعبون', 'Players'), to: '/academy/players' }, { label: tl(player.name) }]} />
        <SpotlightHero
          compact
          status={sig}
          identity={<JerseyBadge number={player.jersey} name={player.name.en} hue={player.hue} size={84} />}
          eyebrow={<span className="inline-flex flex-wrap items-center gap-2">{t('ملف التطور — ملك اللاعب وأسرته', 'Development profile — owned by the player and family')} · {team?.ageGroup} <PlayerStatusBadge status={player.status} /></span>}
          title={tl(player.name)}
          subtitle={`${tl(POSITION_LABEL[player.position])} · ${tl(team?.name)} · ${tl(level.level.name)}`}
          objective={player.status === 'draft'
            ? { label: t('خطوة الأكاديمية التالية', 'Academy’s next step'), title: t('أرسل الدعوة لولي الأمر — الملف خاص حتى يوافق', 'Send the guardian invitation — the profile stays private until consent'), cta: <Button size="sm" icon={Send} onClick={() => setConfirmInvite(true)}>{t('دعوة ولي الأمر', 'Invite guardian')}</Button> }
            : next
              ? { label: t(`الخطوة التالية · ${OWNER_LABEL[next.owner].ar}`, `Next step · ${OWNER_LABEL[next.owner].en}`), title: tl(next.label) }
              : { label: t('شهر الأسرة', 'Family’s month'), title: t('وصل للأسرة كل ما وعدت به الأكاديمية هذا الشهر', 'The family got everything the academy promised this month') }}
          stats={[
            { label: t('شهر الأسرة', 'Family’s month'), value: `${n(month.score)}%`, hint: t('من ٦ خطوات هذا الشهر', 'across 6 steps this month') },
            { label: t('تقييم المركز', 'Position rating'), value: <>{n(level.rating)} <span className="text-[12px] text-emerald-ink">+{n(level.seasonGain)}</span></>, hint: t('منذ بداية الموسم', 'since season start') },
            { label: t('مباريات', 'Matches'), value: n(player.stats.matches), hint: t(`${n(player.stats.minutes)} دقيقة`, `${n(player.stats.minutes)} minutes`) },
          ]}
          actions={
            <>
              {showLater && <LinkButton to={`/p/${player.id}`} size="sm" variant="outline-light" icon={ExternalLink}>{t('الملف العام', 'Public profile')}</LinkButton>}
              <Button size="sm" variant="outline-light" icon={Pencil} onClick={() => { setForm({ jersey: String(player.jersey), position: player.position }); setEdit(true) }}>{t('تعديل', 'Edit')}</Button>
              <Button size="sm" variant="outline-light" icon={player.status === 'paused' ? Play : Pause} onClick={() => setConfirmPause(true)}>{player.status === 'paused' ? t('إعادة التفعيل', 'Reactivate') : t('إيقاف مؤقت', 'Pause')}</Button>
            </>
          }
        />

        {player.status === 'draft' && (
          <Callout tone="warn" title={t('لم تُرسل الدعوة بعد', 'Invitation not sent yet')} action={<Button size="sm" onClick={() => setConfirmInvite(true)}>{t('إرسال', 'Send')}</Button>}>
            {t('الملف مسودة داخلية. لا يظهر لأي جهة حتى يمنح ولي الأمر موافقته.', 'This profile is an internal draft. Nobody can see it until the guardian grants consent.')}
          </Callout>
        )}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <TalentPassport status={sig} state={state} player={player} academy={academy} team={team} actions={<LinkButton size="sm" variant="secondary" to={`/coach/players/${player.id}/report`} iconEnd={ArrowRight}>{t('تقرير التطور الكامل', 'Full development report')}</LinkButton>} />
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('الأسرة وشهرها', 'Family and their month')}>
            <StageSection id="guardian-h" kicker={t('الأسرة', 'Family')} title={t('ولي الأمر والموافقات', 'Guardian & consent')} meaning={t('بيانات التواصل الكاملة لا تظهر إلا لمسؤولي الأكاديمية المخوّلين.', 'Full contact details are only shown to authorised academy admins.')}>
              <KeyValue
                items={[
                  { k: t('ولي الأمر', 'Guardian'), v: tl(guardian?.name) },
                  { k: t('صلة القرابة', 'Relation'), v: tl(guardian?.relation) },
                  { k: t('الجوال (مخفي)', 'Mobile (masked)'), v: <bdi dir="ltr" className="num">{guardian?.phoneMasked}</bdi> },
                  { k: t('آخر تحديث للموافقة', 'Consent updated'), v: player.consent.updatedAt ? d(player.consent.updatedAt) : '—' },
                  { k: t('الدعوة', 'Invitation'), v: invitation ? <Badge tone={invitation.status === 'consented' ? 'ok' : 'warn'}>{inviteStatus[invitation.status] ?? invitation.status}</Badge> : '—' },
                ]}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2"><ConsentBadges player={player} /><VisibilityBadge v={player.visibility} /></div>
            </StageSection>

            <StageSection id="month-h" kicker={t('شهر الأسرة', 'Family’s month')} title={t(`${n(month.score)}٪ مكتمل`, `${month.score}% complete`)} meaning={t('ما وصل للأسرة هذا الشهر، ومن يملك كل خطوة ناقصة.', 'What reached the family this month, and who owns each missing step.')}>
              <ul className="space-y-2">
                {month.items.map((it) => (
                  <li key={it.id} className="flex items-start gap-2.5">
                    <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-black', it.done ? 'bg-emerald text-navy' : 'border border-line-strong text-ink-3')} aria-hidden>{it.done ? '✓' : ''}</span>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-[13px] font-bold', it.done && 'text-ink-2')}>{tl(it.label)}</p>
                      <p className="text-[11.5px] text-ink-3">{it.done ? t('مكتمل', 'Done') : `${tl(OWNER_LABEL[it.owner])} · +${n(it.weight)}%`}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </StageSection>
          </aside>
        </div>

        <section className="panel" aria-label={t('أقسام ملف اللاعب', 'Player profile sections')}>
          <Tabs<Tab>
            label={t('أقسام ملف اللاعب', 'Player profile sections')}
            className="px-3 pt-2"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'development', label: t('قصة التطور', 'Progress story'), count: player.development.length },
              { id: 'notes', label: t('ملاحظات المدرب', 'Coach notes'), count: notes.length },
              { id: 'videos', label: t('الملخصات', 'Highlights'), count: videos.length },
            ]}
          />
          <div className="p-5">
            <SigFrame status={sig} empty={{ icon: Star, title: t('لا توجد بيانات تطور بعد', 'No development data yet'), body: t('بعد أول تقييم من المدرب ستظهر هنا قصة تطور اللاعب.', 'After the coach’s first assessment, the player’s progress story appears here.') }}>
              {tab === 'development' && (
                player.development.length ? (
                  <ProgressStory
                    from={{ label: t('بداية الموسم', 'Season start'), value: n(Math.round((level.rating - level.seasonGain) * 10) / 10) }}
                    to={{ label: t('الآن', 'Now'), value: n(level.rating) }}
                    chapters={player.development.map((e, i) => ({
                      id: e.id,
                      date: e.date,
                      title: tl(e.title),
                      note: tl(e.note),
                      tone: i === 0 ? 'emerald' : 'cyan',
                      deltas: Object.entries(e.delta).map(([k, v]) => ({ label: tl(ATTR_LABEL[k as keyof Attributes]), value: v ?? 0 })),
                    }))}
                  />
                ) : <EmptyState compact title={t('لا توجد تقييمات بعد', 'No assessments yet')} body={t('اطلب من المدرب أول تقييم لبدء قصة التطور.', 'Ask the coach for a first assessment to start the progress story.')} />
              )}
              {tab === 'notes' && (
                notes.length ? (
                  <ul className="space-y-3">
                    {notes.map((c) => (
                      <li key={c.id} className="rounded-xl border border-line bg-surface-2 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <b className="text-[14px]">{tl(c.author)}</b>
                          <span className="flex items-center gap-0.5" aria-label={t(`تقييم ${c.rating} من 5`, `Rated ${c.rating} of 5`)}>
                            {Array.from({ length: 5 }, (_, i) => <Star key={i} className={i < c.rating ? 'size-4 fill-gold text-gold' : 'size-4 text-line-strong'} aria-hidden />)}
                          </span>
                        </div>
                        <p className="mt-1 text-[14px]" lang="ar" dir="rtl">{c.text}</p>
                        <p className="mt-1 text-[12px] text-ink-2">{d(c.date)}</p>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState compact title={t('لا توجد ملاحظات', 'No notes yet')} body={t('ملاحظات المدرب تساعد الأسرة واللاعب على فهم الخطوة التالية.', 'Coach notes help the family and player understand the next step.')} action={<LinkButton size="sm" to="/coach/notes">{t('إضافة ملاحظة', 'Add a note')}</LinkButton>} />
              )}
              {tab === 'videos' && (
                videos.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{videos.map((v) => <VideoCard key={v.id} video={v} to={`/p/${player.id}`} />)}</div>
                ) : <EmptyState compact title={t('لا توجد ملخصات منشورة', 'No published highlights')} body={t('تظهر الملخصات هنا بعد مراجعة المدرب والنشر بموافقة ولي الأمر.', 'Highlights appear here after coach review and publishing with guardian consent.')} />
              )}
            </SigFrame>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-3" aria-label={t('بيانات أساسية', 'Basic details')}>
          {[
            [t('سنة الميلاد', 'Birth year'), <span key="b" className="num">{player.birthYear}</span>],
            [t('المدينة', 'City'), tl(player.city)],
            [t('انضم في', 'Joined'), d(player.joinedAt)],
          ].map(([k, v], i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface px-4 py-3">
              <p className="text-[12px] font-bold text-ink-3">{k}</p>
              <p className="text-[15px] font-extrabold">{v}</p>
            </div>
          ))}
        </section>
      </div>

      <ConfirmDialog
        open={confirmInvite}
        onClose={() => setConfirmInvite(false)}
        onConfirm={() => {
          actions.invitePlayer({ playerId: player.id, teamId: player.teamId, channel: 'whatsapp' })
          toast({ title: t('أُرسلت الدعوة', 'Invitation sent'), body: t('عبر واتساب إلى ولي الأمر (محاكاة)', 'Via WhatsApp to the guardian (simulated)') })
        }}
        title={t('إرسال دعوة لولي الأمر؟', 'Send invitation to guardian?')}
        body={t(`سيتلقى ${tl(guardian?.name)} رسالة واتساب برابط مراجعة الدعوة ومنح الموافقة.`, `${tl(guardian?.name)} will receive a WhatsApp message with a link to review and consent.`)}
        confirmLabel={t('إرسال الدعوة', 'Send invitation')}
      />
      <ConfirmDialog
        open={confirmPause}
        onClose={() => setConfirmPause(false)}
        onConfirm={() => {
          const nextStatus = player.status === 'paused' ? 'active' : 'paused'
          actions.updatePlayer(player.id, { status: nextStatus })
          toast({ title: nextStatus === 'paused' ? t('تم إيقاف اللاعب مؤقتًا', 'Player paused') : t('أعيد تفعيل اللاعب', 'Player reactivated') })
        }}
        title={player.status === 'paused' ? t('إعادة تفعيل اللاعب؟', 'Reactivate player?') : t('إيقاف اللاعب مؤقتًا؟', 'Pause this player?')}
        body={t('عند الإيقاف يُخفى الملف من البحث والكشافين مؤقتًا.', 'While paused, the profile is hidden from search and scouts.')}
        confirmLabel={player.status === 'paused' ? t('إعادة التفعيل', 'Reactivate') : t('إيقاف', 'Pause')}
        tone={player.status === 'paused' ? 'primary' : 'danger'}
      />
      <Modal
        open={edit}
        onClose={() => setEdit(false)}
        title={t('تعديل بيانات اللاعب', 'Edit player details')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={() => {
              actions.updatePlayer(player.id, { jersey: Number(form.jersey) || player.jersey, position: form.position as Position })
              toast({ title: t('تم حفظ التعديلات', 'Changes saved') })
              setEdit(false)
            }}>{t('حفظ', 'Save')}</Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Field label={t('رقم القميص', 'Jersey number')} htmlFor="pd-j"><Input id="pd-j" type="number" min={1} max={99} value={form.jersey} onChange={(e) => setForm({ ...form, jersey: e.target.value })} /></Field>
          <Field label={t('المركز', 'Position')} htmlFor="pd-p">
            <Select id="pd-p" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value as Position })} options={(Object.keys(POSITION_LABEL) as Position[]).map((k) => ({ value: k, label: tl(POSITION_LABEL[k]) }))} />
          </Field>
        </div>
      </Modal>
    </StageGate>
  )
}
