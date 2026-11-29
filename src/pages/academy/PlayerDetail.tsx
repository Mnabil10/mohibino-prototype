import { useState } from 'react'
import { useParams } from 'react-router'
import { ExternalLink, Pause, Pencil, Play, ShieldCheck, Star, UserRound, Send } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, Field, Input, LinkButton, Select, Tabs } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, Modal, ScreenState, Callout, useToast } from '../../components/ui/feedback'
import { AttributeBars, Timeline } from '../../components/ui/data'
import { ConsentBadges, KeyValue, PlayerStatusBadge, VideoCard, VisibilityBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { Position } from '../../lib/types'

type Tab = 'overview' | 'development' | 'notes' | 'videos'

export default function PlayerDetailPage() {
  const { playerId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('overview')
  const [confirmInvite, setConfirmInvite] = useState(false)
  const [confirmPause, setConfirmPause] = useState(false)
  const [edit, setEdit] = useState(false)
  const player = sel.player(state, playerId)
  const [form, setForm] = useState({ jersey: String(player?.jersey ?? ''), position: player?.position ?? 'CM' })

  if (!player) {
    return (
      <>
        <PageHeader title={t('اللاعب غير موجود', 'Player not found')} crumbs={[{ label: t('اللاعبون', 'Players'), to: '/academy/players' }, { label: '—' }]} />
        <Card><EmptyState icon={UserRound} title={t('لم نعثر على هذا اللاعب', 'We couldn’t find this player')} action={<LinkButton to="/academy/players">{t('العودة للدليل', 'Back to directory')}</LinkButton>} /></Card>
      </>
    )
  }

  const team = sel.team(state, player.teamId)
  const guardian = sel.guardian(state, player.guardianId)
  const notes = state.coachNotes.filter((c) => c.playerId === player.id)
  const videos = state.videos.filter((v) => player.videoIds.includes(v.id))
  const invitation = state.invitations.find((i) => i.playerId === player.id)
  const A = player.attributes

  return (
    <>
      <PageHeader
        title={tl(player.name)}
        badge={<PlayerStatusBadge status={player.status} />}
        subtitle={`${tl(POSITION_LABEL[player.position])} · ${tl(team?.name)} · #${player.jersey}`}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('اللاعبون', 'Players'), to: '/academy/players' }, { label: tl(player.name) }]}
        actions={
          <>
            {player.status === 'draft' && <Button icon={Send} onClick={() => setConfirmInvite(true)}>{t('دعوة ولي الأمر', 'Invite guardian')}</Button>}
            <LinkButton to={`/p/${player.id}`} variant="secondary" icon={ExternalLink}>{t('الملف العام', 'Public profile')}</LinkButton>
            <Button variant="secondary" icon={Pencil} onClick={() => { setForm({ jersey: String(player.jersey), position: player.position }); setEdit(true) }}>{t('تعديل', 'Edit')}</Button>
            <Button variant="ghost" icon={player.status === 'paused' ? Play : Pause} onClick={() => setConfirmPause(true)}>{player.status === 'paused' ? t('إعادة التفعيل', 'Reactivate') : t('إيقاف مؤقت', 'Pause')}</Button>
          </>
        }
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']}>
        {player.status === 'draft' && (
          <div className="mb-4">
            <Callout tone="warn" title={t('لم تُرسل الدعوة بعد', 'Invitation not sent yet')} action={<Button size="sm" onClick={() => setConfirmInvite(true)}>{t('إرسال', 'Send')}</Button>}>
              {t('الملف مسودة داخلية. لا يظهر لأي جهة حتى يمنح ولي الأمر موافقته.', 'This profile is an internal draft. Nobody can see it until the guardian grants consent.')}
            </Callout>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <Avatar name={player.name.en} hue={player.hue} size={64} />
              <div>
                <p className="text-[17px] font-extrabold">{tl(player.name)}</p>
                <p className="text-[13px] text-ink-2">{tl(player.city)} · <span className="num">{player.age}</span> {t('سنة', 'yrs')}</p>
                <div className="mt-1"><VisibilityBadge v={player.visibility} /></div>
              </div>
            </div>
            <div className="mt-4">
              <KeyValue
                items={[
                  { k: t('سنة الميلاد', 'Birth year'), v: <span className="num">{player.birthYear}</span> },
                  { k: t('القدم', 'Foot'), v: player.foot === 'left' ? t('يسرى', 'Left') : player.foot === 'right' ? t('يمنى', 'Right') : t('كلتاهما', 'Both') },
                  { k: t('الطول / الوزن', 'Height / weight'), v: <span className="num">{player.heightCm} cm · {player.weightKg} kg</span> },
                  { k: t('انضم في', 'Joined'), v: d(player.joinedAt) },
                ]}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-[16px] font-extrabold"><ShieldCheck className="size-5 text-emerald-ink" aria-hidden /> {t('ولي الأمر والموافقات', 'Guardian & consent')}</h2>
            <div className="mt-3">
              <KeyValue
                items={[
                  { k: t('ولي الأمر', 'Guardian'), v: tl(guardian?.name) },
                  { k: t('صلة القرابة', 'Relation'), v: tl(guardian?.relation) },
                  { k: t('الجوال (مخفي)', 'Mobile (masked)'), v: <span dir="ltr" className="num">{guardian?.phoneMasked}</span> },
                  { k: t('آخر تحديث للموافقة', 'Consent updated'), v: player.consent.updatedAt ? d(player.consent.updatedAt) : '—' },
                  { k: t('الدعوة', 'Invitation'), v: invitation ? <Badge tone={invitation.status === 'consented' ? 'ok' : 'warn'}>{invitation.status}</Badge> : '—' },
                ]}
              />
            </div>
            <div className="mt-3"><ConsentBadges player={player} /></div>
            <p className="mt-3 text-[12px] text-ink-2">{t('بيانات التواصل الكاملة لا تظهر إلا لمسؤولي الأكاديمية المخوّلين.', 'Full contact details are only shown to authorised academy admins.')}</p>
          </Card>

          <Card className="p-5">
            <h2 className="text-[16px] font-extrabold">{t('إحصائيات الموسم', 'Season stats')}</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                [t('مباريات', 'Apps'), player.stats.matches],
                [t('دقائق', 'Minutes'), n(player.stats.minutes)],
                [t('أهداف', 'Goals'), player.stats.goals],
                [t('صناعة', 'Assists'), player.stats.assists],
                [t('تمرير ٪', 'Pass %'), player.stats.passAcc],
                [t('التقييم', 'Rating'), player.stats.rating.toFixed(1)],
              ].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl bg-canvas p-2">
                  <dt className="text-[11px] text-ink-2">{k}</dt>
                  <dd className="text-[17px] font-extrabold num">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <Card className="mt-6">
          <Tabs<Tab>
            label={t('أقسام ملف اللاعب', 'Player profile sections')}
            className="px-3 pt-2"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'overview', label: t('الخصائص', 'Attributes') },
              { id: 'development', label: t('التطور', 'Development'), count: player.development.length },
              { id: 'notes', label: t('ملاحظات المدرب', 'Coach notes'), count: notes.length },
              { id: 'videos', label: t('الفيديوهات', 'Videos'), count: videos.length },
            ]}
          />
          <div className="p-5">
            {tab === 'overview' && (
              <div className="grid gap-6 md:grid-cols-2">
                <AttributeBars
                  items={[
                    { label: t('السرعة', 'Pace'), value: A.pace },
                    { label: t('المهارة', 'Technique'), value: A.technique },
                    { label: t('الرؤية', 'Vision'), value: A.vision },
                    { label: t('البدنية', 'Physical'), value: A.physical },
                    { label: t('الإنهاء', 'Finishing'), value: A.finishing },
                    { label: t('الدفاع', 'Defending'), value: A.defending },
                  ]}
                />
                <div>
                  <p className="text-[13px] font-bold text-ink-2">{t('نبذة', 'Bio')}</p>
                  <p className="mt-1 text-[14px] leading-relaxed">{tl(player.bio)}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{player.tags.map((tg) => <Badge key={tg.en} tone="info">{tl(tg)}</Badge>)}</div>
                  <LinkButton className="mt-4" size="sm" variant="secondary" to={`/coach/players/${player.id}/report`}>{t('تقرير التطور الكامل', 'Full development report')}</LinkButton>
                </div>
              </div>
            )}
            {tab === 'development' && (
              player.development.length ? (
                <Timeline items={player.development.map((e) => ({ id: e.id, title: tl(e.title), meta: `${d(e.date)} — ${tl(e.note)}`, tone: 'ok' }))} />
              ) : <EmptyState compact title={t('لا توجد تقييمات بعد', 'No assessments yet')} />
            )}
            {tab === 'notes' && (
              notes.length ? (
                <ul className="space-y-3">
                  {notes.map((c) => (
                    <li key={c.id} className="rounded-xl border border-line p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b className="text-[14px]">{tl(c.author)}</b>
                        <span className="flex items-center gap-0.5" aria-label={`${c.rating}/5`}>
                          {Array.from({ length: 5 }, (_, i) => <Star key={i} className={i < c.rating ? 'size-4 fill-gold text-gold' : 'size-4 text-line'} aria-hidden />)}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px]">{c.text}</p>
                      <p className="mt-1 text-[12px] text-ink-2">{d(c.date)}</p>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState compact title={t('لا توجد ملاحظات', 'No notes yet')} action={<LinkButton size="sm" to="/coach/notes">{t('إضافة ملاحظة', 'Add a note')}</LinkButton>} />
            )}
            {tab === 'videos' && (
              videos.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{videos.map((v) => <VideoCard key={v.id} video={v} to={`/p/${player.id}`} />)}</div>
              ) : <EmptyState compact title={t('لا توجد ملخصات منشورة', 'No published highlights')} body={t('تظهر الملخصات هنا بعد مراجعة المدرب والنشر بموافقة ولي الأمر.', 'Highlights appear here after coach review and publishing with guardian consent.')} />
            )}
          </div>
        </Card>
      </ScreenState>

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
          const next = player.status === 'paused' ? 'active' : 'paused'
          actions.updatePlayer(player.id, { status: next })
          toast({ title: next === 'paused' ? t('تم إيقاف اللاعب مؤقتًا', 'Player paused') : t('أعيد تفعيل اللاعب', 'Player reactivated') })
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
    </>
  )
}
