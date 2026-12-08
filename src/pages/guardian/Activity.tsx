import { useState } from 'react'
import { Activity, BadgeCheck, Building2, CheckCircle2, MessageSquareShare, NotebookPen, PlaySquare, ShieldCheck, XCircle } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Avatar, Badge, Button, Field, Tabs, Textarea } from '../../components/ui/primitives'
import { Callout, Modal, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useSpotlightMoment } from '../../components/signature/moment'
import { Timeline } from '../../components/ui/data'
import { ContactStatusBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { ContactRequest } from '../../lib/types'
import { useShowLater } from '../../lib/mvp'

export default function GuardianActivityPage() {
  const { state, actions } = useStore()
  const { t, tl, d, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
  const { celebrate } = useSpotlightMoment()
  const children = sel.myChildren(state)
  const ids = children.map((c) => c.id)
  const names = children.map((c) => c.name.en)
  const requests = state.contactRequests.filter((r) => ids.includes(r.playerId))
  const pending = requests.filter((r) => r.status === 'pending_guardian')
  const decided = requests.filter((r) => r.status === 'approved' || r.status === 'declined')
  const atAcademy = requests.filter((r) => r.status === 'pending_academy')
  const [tab, setTab] = useState<'requests' | 'activity'>('requests')
  // Scout contact requests are a later feature: the MVP page is the activity feed alone.
  const scouts = useShowLater()
  const view = scouts ? tab : 'activity'
  const [decision, setDecision] = useState<{ id: string; approve: boolean } | null>(null)
  const [note, setNote] = useState('')

  const purposeLabel: Record<ContactRequest['purpose'], string> = {
    trial: t('دعوة لاختبار', 'Trial invitation'),
    visit: t('زيارة كشفية', 'Scouting visit'),
    partnership: t('شراكة أكاديمية', 'Academy partnership'),
    tournament: t('دعوة لبطولة', 'Tournament invitation'),
  }

  type FeedItem = { id: string; at: string; title: string; meta: string; tone: 'info' | 'ok' | 'warn' | 'err' }
  const feed: FeedItem[] = [
    ...state.videos
      .filter((v) => v.status === 'published' && v.attachedPlayerIds.some((p) => ids.includes(p)))
      .map((v) => ({ id: v.id, at: v.publishedAt ?? v.date, title: t(`نُشر ملخص: ${v.highlightTitle?.ar ?? v.title.ar}`, `Highlight published: ${v.highlightTitle?.en ?? v.title.en}`), meta: v.attachedPlayerIds.filter((p) => ids.includes(p)).map((p) => tl(sel.player(state, p)?.name)).join('، '), tone: 'ok' as const })),
    ...state.coachNotes
      .filter((c) => ids.includes(c.playerId))
      .map((c) => ({ id: c.id, at: c.date, title: t('ملاحظة جديدة من المدرب', 'New coach note'), meta: `${tl(sel.player(state, c.playerId)?.name)} · ${tl(c.author)} · ${'★'.repeat(c.rating)}`, tone: 'info' as const })),
    ...state.audit
      .filter((a) => names.includes(a.target.en))
      .map((a) => ({ id: a.id, at: a.at, title: tl(a.action), meta: `${tl(a.target)} · ${tl(a.actor)}`, tone: (a.category === 'consent' ? 'ok' : 'info') as 'ok' | 'info' })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  const submit = () => {
    if (!decision) return
    const req = requests.find((r) => r.id === decision.id)
    actions.decideContact(decision.id, 'guardian', decision.approve, note.trim())
    toast({
      title: decision.approve ? t('تمت الموافقة على الطلب', 'Request approved') : t('تم رفض الطلب', 'Request declined'),
      body: decision.approve ? t('سينسّق منسق الأكاديمية الموعد مع الكشّاف. لن تُشارك بياناتك.', 'The academy liaison will coordinate with the scout. Your details are not shared.') : t('تم إبلاغ الكشّاف عبر الأكاديمية.', 'The scout was informed via the academy.'),
      tone: decision.approve ? 'ok' : 'warn',
    })
    setDecision(null)
    setNote('')
    // A trial invitation the family approved is a real milestone: celebrate it once, briefly.
    const momentId = 'trial-' + decision.id
    const child = req ? sel.player(state, req.playerId) : undefined
    if (decision.approve && req?.purpose === 'trial' && child && !state.experience.seenMoments.includes(momentId)) {
      celebrate({
        id: momentId,
        kind: 'trial',
        eyebrow: t('دعوة لاختبار — بموافقتك', 'Trial invitation — with your approval'),
        title: t(child.name.ar.split(' ')[0] + ' مدعو لاختبار', child.name.en.split(' ')[0] + ' is invited to a trial'),
        body: t('سينسّق منسق الأكاديمية الموعد مع ' + req.club.ar + ' بحضور ولي الأمر. لا تُشارك بياناتك.', 'The academy liaison will arrange it with ' + req.club.en + ', with a guardian present. Your details are not shared.'),
        identity: { name: tl(child.name), jersey: child.jersey, hue: child.hue, caption: tl(req.club) },
        next: { label: t('العودة إلى مركز الأسرة', 'Back to the family centre'), to: '/guardian' },
        onClose: () => actions.markMomentSeen(momentId),
      })
    }
  }

  const RequestCard = ({ r, actionable }: { r: ContactRequest; actionable?: boolean }) => {
    const child = sel.player(state, r.playerId)
    return (
      <article className="panel p-4 sm:p-5" aria-label={tl(r.club) + ' — ' + tl(child?.name)}>
        <div className="flex flex-wrap items-start gap-3">
          <Avatar name={child?.name.en ?? ''} hue={child?.hue} size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-extrabold">{tl(r.club)}</p>
            <p className="text-[13px] text-ink-2">{tl(r.scoutName)} · {t('بخصوص', 'about')} {tl(child?.name)} · {d(r.createdAt)}</p>
          </div>
          <ContactStatusBadge status={r.status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2"><Badge tone="info">{purposeLabel[r.purpose]}</Badge><Badge tone="ok" icon={ShieldCheck}>{t('كشّاف موثّق', 'Verified scout')}</Badge></div>
        <blockquote className="mt-3 rounded-xl bg-inset p-3 text-[14px]">“{r.message}”</blockquote>
        <dl className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-3">
          <div className="flex items-start gap-2 rounded-xl border border-line p-2.5"><BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden /><div><dt className="font-extrabold">{t('هوية موثّقة', 'Verified identity')}</dt><dd className="text-ink-2">{t('تحققت المنصة من النادي والكشّاف', 'The platform verified the club and scout')}</dd></div></div>
          <div className="flex items-start gap-2 rounded-xl border border-line p-2.5"><Building2 className="mt-0.5 size-4 shrink-0 text-cyan-ink" aria-hidden /><div><dt className="font-extrabold">{t('راجعته الأكاديمية', 'Academy reviewed')}</dt><dd className="text-ink-2">{r.status === 'pending_academy' ? t('قيد المراجعة الآن', 'Under review now') : t('وافقت وأحالته إليك', 'Approved and forwarded to you')}</dd></div></div>
          <div className="flex items-start gap-2 rounded-xl border border-line p-2.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-ink" aria-hidden /><div><dt className="font-extrabold">{t('بلا بيانات تواصل', 'No contact details')}</dt><dd className="text-ink-2">{t('أي لقاء يتم عبر الأكاديمية وبحضورك', 'Any meeting goes via the academy, with you present')}</dd></div></div>
        </dl>
        <div className="mt-4"><Timeline items={r.history.map((h, i) => ({ id: `${r.id}-${i}`, title: tl(h.action), meta: `${tl(h.actor)} · ${d(h.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, tone: h.tone }))} /></div>
        {actionable && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" icon={XCircle} className="min-h-11" onClick={() => setDecision({ id: r.id, approve: false })}>{t('اعتذار', 'Decline')}</Button>
            <Button icon={CheckCircle2} className="min-h-11" onClick={() => setDecision({ id: r.id, approve: true })}>{t('موافقة', 'Approve')}</Button>
          </div>
        )}
      </article>
    )
  }

  return (
    <StageGate requiredRoles={['guardian']}>
      <div className="mb-4"><Breadcrumbs items={[{ label: t('الرئيسية', 'Home'), to: '/guardian' }, { label: t('النشاط', 'Activity') }]} /></div>
      <SpotlightHero
        compact
        status={status}
        className="mb-6"
        eyebrow={scouts ? t('تواصل آمن', 'Safe communication') : t('سجل شفاف', 'Transparent record')}
        title={scouts ? t('النشاط وطلبات الكشافين', 'Activity & scout requests') : t('النشاط', 'Activity')}
        subtitle={scouts ? t('كل ما يحدث في ملفات أبنائك، وكل طلب تواصل يحتاج موافقتك.', 'Everything happening on your children’s profiles, and every contact request that needs your approval.') : t('كل ما يحدث في ملفات أبنائك — لقطات وملاحظات المدرب وقراراتك، بالترتيب.', 'Everything happening on your children’s profiles — clips, coach notes and your decisions, in order.')}
        stats={!scouts ? undefined : [
          { label: t('بانتظار قرارك', 'Waiting for you'), value: n(pending.length), hint: t('لا يتقدم شيء قبل ردك', 'nothing moves before you reply') },
          { label: t('قيد مراجعة الأكاديمية', 'With the academy'), value: n(atAcademy.length), hint: t('تصلك بعد مراجعتها', 'reach you after review') },
          { label: t('قرارات سابقة', 'Past decisions'), value: n(decided.length), hint: t('محفوظة في السجل', 'kept in the record') },
        ]}
      />
      {scouts && <><Callout tone="ok" icon={ShieldCheck} title={t('بياناتك محمية', 'Your details are protected')}>
          {t('لا يحصل الكشّاف أبدًا على رقم هاتفك أو بيانات ابنك الخاصة. عند الموافقة ينسّق منسق الأكاديمية كل شيء.', 'The scout never receives your phone number or your child’s private details. When you approve, the academy liaison coordinates everything.')}
        </Callout>
        <Tabs
          className="mt-6"
          label={t('أقسام النشاط', 'Activity sections')}
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'requests', label: t('طلبات التواصل', 'Contact requests'), count: pending.length },
            { id: 'activity', label: t('سجل النشاط', 'Activity feed'), count: feed.length },
          ]}
        /></>}
        <div className="mt-6">
          {view === 'requests' ? (
            <div className="space-y-6">
              <section aria-label={t('بانتظار قرارك', 'Waiting for your decision')} className="space-y-3">
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><MessageSquareShare className="size-5 text-warning" aria-hidden /> {t('بانتظار قرارك', 'Waiting for your decision')}</h2>
                <SigFrame status={status} empty={{ icon: MessageSquareShare, title: t('لا توجد طلبات بانتظارك', 'No requests waiting for you'), body: t('عندما يهتم كشّاف موثّق بابنك، تراجع الأكاديمية الطلب أولًا ثم يصلك هنا لتقرر.', 'When a verified scout is interested in your child, the academy reviews it first, then it reaches you here to decide.') }}>
                  {pending.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-line-strong p-4 text-[13.5px] text-ink-2">{t('لا طلبات بانتظارك. عندما يهتم كشّاف موثّق بابنك، تراجع الأكاديمية الطلب أولًا ثم يصلك هنا لتقرر.', 'Nothing waiting for you. When a verified scout is interested in your child, the academy reviews it first, then it reaches you here to decide.')}</p>
                  ) : (
                    <div className="space-y-3">{pending.map((r) => <RequestCard key={r.id} r={r} actionable />)}</div>
                  )}
                </SigFrame>
              </section>
              {atAcademy.length > 0 && (
                <section aria-label={t('قيد مراجعة الأكاديمية', 'Under academy review')} className="space-y-3">
                  <h2 className="text-[15px] font-extrabold">{t('قيد مراجعة الأكاديمية', 'Under academy review')}</h2>
                  {atAcademy.map((r) => <RequestCard key={r.id} r={r} />)}
                </section>
              )}
              {decided.length > 0 && (
                <section aria-label={t('السجل', 'History')} className="space-y-3">
                  <h2 className="text-[15px] font-extrabold">{t('السجل', 'History')}</h2>
                  {decided.map((r) => <RequestCard key={r.id} r={r} />)}
                </section>
              )}
            </div>
          ) : (
            <StageSection id="feed-h" kicker={t('سجل شفاف', 'Transparent record')} title={t('سجل النشاط', 'Activity feed')} meaning={t('ملخصات منشورة وملاحظات المدرب وقراراتك — بالترتيب.', 'Published highlights, coach notes and your decisions — in order.')} action={<Activity className="size-5 text-ink-3" aria-hidden />}>
              <div>
                {feed.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('لا نشاط بعد. سيظهر هنا أول ملخص أو ملاحظة مدرب أو قرار تتخذه.', 'No activity yet. The first highlight, coach note or decision you make will appear here.')}</p>
                ) : (
                  <Timeline items={feed.map((f) => ({ id: f.id, title: f.title, meta: `${f.meta} · ${d(f.at)}`, tone: f.tone }))} />
                )}
                <div className="mt-4 flex flex-wrap gap-3 text-[12.5px] text-ink-2">
                  <span className="inline-flex items-center gap-1"><PlaySquare className="size-4" aria-hidden /> {t('ملخصات', 'Highlights')}</span>
                  <span className="inline-flex items-center gap-1"><NotebookPen className="size-4" aria-hidden /> {t('ملاحظات المدرب', 'Coach notes')}</span>
                  <span className="inline-flex items-center gap-1"><ShieldCheck className="size-4" aria-hidden /> {t('الموافقات', 'Consents')}</span>
                </div>
              </div>
            </StageSection>
          )}
        </div>

        <Modal
          open={!!decision}
          onClose={() => setDecision(null)}
          size="sm"
          title={decision?.approve ? t('الموافقة على طلب التواصل', 'Approve contact request') : t('الاعتذار عن طلب التواصل', 'Decline contact request')}
          description={decision?.approve ? t('سينسق منسق الأكاديمية الموعد ويحضر ولي الأمر. لن تُشارك أرقامك.', 'The academy liaison will arrange the meeting with a guardian present. Your numbers are not shared.') : t('سيُبلغ الكشّاف بالاعتذار عبر الأكاديمية دون ذكر بياناتك.', 'The scout will be informed via the academy without your details.')}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDecision(null)}>{t('إلغاء', 'Cancel')}</Button>
              <Button variant={decision?.approve ? 'primary' : 'danger'} onClick={submit}>{decision?.approve ? t('تأكيد الموافقة', 'Confirm approval') : t('تأكيد الاعتذار', 'Confirm decline')}</Button>
            </>
          }
        >
          <Field label={t('ملاحظة (اختيارية)', 'Note (optional)')} htmlFor="gnote" hint={t('تظهر في سجل الطلب', 'Shown in the request history')}>
            <Textarea id="gnote" value={note} onChange={(e) => setNote(e.target.value)} placeholder={decision?.approve ? t('مثال: نفضّل موعدًا بعد المدرسة', 'e.g. We prefer after school hours') : t('مثال: التركيز على الدراسة هذا الفصل', 'e.g. Focusing on school this term')} />
          </Field>
        </Modal>
    </StageGate>
  )
}
