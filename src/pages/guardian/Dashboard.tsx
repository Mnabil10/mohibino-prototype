import { Link } from 'react-router'
import { Activity, ArrowRight, Award, Dumbbell, Eye, FileText, Film, HeartHandshake, Lock, MessageSquareQuote, MessageSquareShare, ShieldCheck, ShieldHalf, Sparkles } from 'lucide-react'
import { Avatar, Badge, LinkButton, cn } from '../../components/ui/primitives'
import { Timeline } from '../../components/ui/data'
import { ConsentBadges, ContactStatusBadge } from '../../components/ui/domain'
import { JourneyRail, MatchdayTimeline, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'
import { useI18n, type L } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'
import { developmentLevel, matchdayFor } from '../../lib/experience'
import { DrillCard, FamilyReel, drillSummary } from '../../components/signature/drills'
import { REPORT_MONTH, monthLabel } from '../../lib/month'
import type { AppState, Player } from '../../lib/types'
import { useShowLater } from '../../lib/mvp'

const GUARDIAN_ID = 'g-abdullah'

/** The consent journey of one child, from the guardian's point of view. */
function consentStages(s: AppState, p: Player, t: (ar: string, en: string) => string): RailStage[] {
  const live = p.status === 'active' && p.consent.profile
  const reel = sel.familyReel(s, p.id).length > 0
  const scouts = p.consent.scoutVisibility && p.visibility !== 'private'
  const stages: RailStage[] = [
    { id: 'invite', label: t('دعوة الأكاديمية', 'Academy invitation'), state: 'done' },
    { id: 'consent', label: t('موافقتك', 'Your consent'), caption: p.consent.profile ? t('تمت', 'Given') : t('بانتظارك', 'Waiting for you'), state: p.consent.profile ? 'done' : 'current' },
    { id: 'profile', label: t('الملف نشط', 'Profile active'), state: live ? 'done' : 'upcoming', locked: !p.consent.profile },
    { id: 'reel', label: t('أول لقطات في ريل العائلة', 'First clips in the family reel'), caption: t('خاص بكم', 'Private to you'), state: reel ? 'done' : live ? 'current' : 'upcoming', locked: !p.consent.profile },
    { id: 'scouts', label: t('ظاهر للكشّافين', 'Visible to scouts'), caption: scouts ? t('بقرارك', 'Your choice') : t('اختياري', 'Optional'), state: scouts ? 'done' : 'upcoming', locked: !scouts },
  ]
  // Scout visibility is a later feature; the MVP rail ends at the family reel.
  return s.showLater ? stages : stages.filter((x) => x.id !== 'scouts')
}

function ChildStory({ p }: { p: Player }) {
  const { state } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const level = developmentLevel(p)
  const team = sel.team(state, p.teamId)
  const academy = sel.academy(state, p.academyId)
  const note = state.coachNotes.filter((c) => c.playerId === p.id).sort((a, b) => b.date.localeCompare(a.date))[0]
  const proud = [...p.achievements].sort((a, b) => b.date.localeCompare(a.date))[0]
  const week = matchdayFor(state, p.teamId).filter((i) => i.kind !== 'deadline')
  const drills = sel.drillsOf(state, p.id)
  const sum = drillSummary(drills)
  const report = sel.reportsOf(state, p.id)[0]
  const thisMonth = monthLabel(REPORT_MONTH)
  return (
    <article className="panel overflow-hidden" aria-labelledby={`child-${p.id}`}>
      <header className="flex flex-wrap items-center gap-3 border-b border-line p-4 sm:p-5">
        <Avatar name={p.name.en} hue={p.hue} size={52} />
        <div className="min-w-0 flex-1">
          <h3 id={`child-${p.id}`} className="text-[17px] font-extrabold">{tl(p.name)}</h3>
          <p className="text-[13px] text-ink-2">{tl(POSITION_LABEL[p.position])} · <span className="num">{n(p.age)}</span> {t('سنة', 'yrs')} · {tl(team?.name)} · {tl(academy?.short)}</p>
        </div>
        <div className="flex flex-wrap gap-1.5"><ConsentBadges player={p} /></div>
      </header>

      <div className="space-y-5 p-4 sm:p-5">
        <section aria-label={t('رحلة الموافقة', 'Consent journey')}>
          <p className="mb-3 text-[12.5px] font-bold text-ink-2">{t('رحلة الموافقة — أنت من يفتح كل مرحلة', 'Consent journey — you open every stage')}</p>
          <JourneyRail status={status} stages={consentStages(state, p, t)} label={t(`رحلة موافقة ${p.name.ar}`, `${p.name.en}'s consent journey`)} />
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <MeaningStat icon={Sparkles} tone="emerald" label={t('مستوى التطور', 'Development level')} value={tl(level.level.name)} meaning={tl(level.level.meaning)} />
          <MeaningStat
            icon={Award}
            tone="gold"
            label={t('تقدّم هذا الموسم', 'Progress this season')}
            value={<>+{n(level.seasonGain)}</>}
            meaning={level.seasonGain > 0 ? t('نقاط تحسّن في مهارات مركزه حسب تقييمات المدرب.', 'points of improvement in his position skills, from coach assessments.') : t('ستظهر بعد أول تقييم من المدرب.', 'Appears after the coach’s first assessment.')}
          />
        </div>

        {proud && (
          <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-3.5">
            <Award className="mt-0.5 size-5 shrink-0 text-gold-ink" aria-hidden />
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-gold-ink">{t('لحظة تستحق الفخر', 'A moment to be proud of')}</p>
              <p className="text-[14px] font-extrabold">{tl(proud.title)}</p>
              <p className="text-[12px] text-ink-2">{d(proud.date)} · {t('الأهم هو الاستمتاع والتعلّم — لا ضغط على النتائج.', 'What matters most is enjoying and learning — no pressure on results.')}</p>
            </div>
          </div>
        )}

        {note && (
          <figure className="rounded-2xl border border-line bg-surface-2 p-4">
            <MessageSquareQuote className="size-5 text-cyan-ink" aria-hidden />
            <blockquote className="mt-2 text-[14px] font-semibold leading-relaxed" lang="ar" dir="rtl">{note.text}</blockquote>
            <figcaption className="mt-2 text-[12px] text-ink-2">{t('ملخص ملاحظة المدرب', 'Coach feedback summary')} · {tl(note.author)} · {d(note.date)}</figcaption>
          </figure>
        )}

        {report ? (
          <Link to={`/guardian/reports/${report.id}`} className={cn('flex min-h-11 items-center gap-3 rounded-2xl border p-3.5 transition-colors', report.readAt ? 'border-line bg-surface-2 hover:border-line-strong' : 'border-emerald/50 bg-emerald-soft hover:border-emerald')}>
            <FileText className="size-5 shrink-0 text-emerald-ink" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-extrabold">{t(`تقرير ${monthLabel(report.month).ar} من المدرب`, `${monthLabel(report.month).en} report from the coach`)}</span>
              <span className="block text-[12.5px] text-ink-2">{report.readAt ? t('قرأته — افتحه مرة أخرى', 'Read — open it again') : t('وصل ولم تقرأه بعد: لقطات وتمارين وملاحظة المدرب', 'New and unread: clips, drills and the coach’s note')}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 rtl:-scale-x-100" aria-hidden />
          </Link>
        ) : (
          <p className="flex items-center gap-2 rounded-2xl border border-dashed border-line-strong p-3 text-[12.5px] text-ink-2">
            <FileText className="size-4 shrink-0" aria-hidden />
            {p.consent.profile ? t(`يصلك تقرير ${thisMonth.ar} من المدرب في آخر الشهر.`, `The coach’s ${thisMonth.en} report reaches you at the end of the month.`) : t('تبدأ التقارير الشهرية بعد موافقتك على الملف.', 'Monthly reports start after you consent to the profile.')}
          </p>
        )}

        <section aria-labelledby={`drills-${p.id}`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <p id={`drills-${p.id}`} className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink-2"><Dumbbell className="size-4 text-emerald-ink" aria-hidden />{t('تمارين البيت من المدرب', 'Home drills from the coach')}</p>
            {sum.total > 0 && <span className="text-[12px] text-ink-3">{t(`أنجز ${n(sum.done)} من ${n(sum.total)}`, `${sum.done} of ${sum.total} done`)}</span>}
          </div>
          {drills.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong p-3 text-[12.5px] text-ink-2">
              {p.consent.profile ? t('لا تمارين بعد. عندما يرسل المدرب تمرينًا مرتبطًا بتقييمه يظهر هنا مع سببه وتعليقه.', 'No drills yet. When the coach sends a drill tied to his assessment, it appears here with the reason and his comment.') : t('تبدأ التمارين بعد موافقتك على الملف.', 'Drills start after you consent to the profile.')}
            </p>
          ) : (
            <div className="grid gap-2">
              {drills.slice(0, 2).map((a) => <DrillCard key={a.id} assignment={a} audience="other" />)}
            </div>
          )}
        </section>

        <section aria-labelledby={`reel-${p.id}`}>
          <p id={`reel-${p.id}`} className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-ink-2"><Film className="size-4 text-cyan-ink" aria-hidden />{t('ريل العائلة — لقطات اعتمدها المدرب', 'Family reel — clips the coach approved')}</p>
          <FamilyReel playerId={p.id} />
        </section>

        <section aria-label={t('أسبوعه في الأكاديمية', 'His week at the academy')}>
          <p className="mb-2 text-[12.5px] font-bold text-ink-2">{t('أسبوعه في الأكاديمية — الحضور والمواعيد', 'His week at the academy — attendance and schedule')}</p>
          <MatchdayTimeline status={status} items={week} variant="strip" limit={4} />
        </section>

        <div className="grid grid-cols-3 gap-2">
          <LinkButton to={`/p/${p.id}`} size="sm" variant="secondary" icon={Eye} className="min-h-11">{t('الملف', 'Profile')}</LinkButton>
          <LinkButton to="/guardian/privacy" size="sm" variant="secondary" icon={ShieldCheck} className="min-h-11">{t('الخصوصية', 'Privacy')}</LinkButton>
          <LinkButton to="/guardian/activity" size="sm" variant="secondary" icon={Activity} className="min-h-11">{t('النشاط', 'Activity')}</LinkButton>
        </div>
      </div>
    </article>
  )
}

type Decision = { id: string; title: L; why: L; meta: string; to: string; tone: 'gold' | 'cyan' }

export default function GuardianDashboardPage() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const status = useSigStatus()
  // Scout contact requests are a later feature; the MVP home is consent, reports, drills and the reel.
  const scouts = useShowLater()
  const children = sel.myChildren(state)
  const childIds = children.map((c) => c.id)
  const pending = state.consentRequests.filter((r) => r.guardianId === GUARDIAN_ID && r.status === 'pending')
  const contact = scouts ? state.contactRequests.filter((r) => childIds.includes(r.playerId) && r.status === 'pending_guardian') : []
  const atAcademy = scouts ? state.contactRequests.filter((r) => childIds.includes(r.playerId) && r.status === 'pending_academy') : []
  const names = children.map((c) => c.name.en)
  const activity = state.audit.filter((a) => names.includes(a.target.en)).slice(0, 6)
  const guardian = sel.guardian(state, GUARDIAN_ID)
  const first = (guardian ? tl(guardian.name) : '').split(' ')[0]
  const achievements = children.reduce((sum, c) => sum + c.achievements.length, 0)

  const decisions: Decision[] = [
    ...pending.map((r) => ({
      id: r.id,
      title: r.title,
      why: { ar: 'لن يُنشأ أو يُنشر شيء دون قرارك. اختر كل بند على حدة.', en: 'Nothing is created or published without your decision. Choose each item separately.' },
      meta: `${tl(sel.player(state, r.playerId)?.name)} · ${tl(sel.academy(state, r.academyId)?.short)} · ${d(r.createdAt)}`,
      to: `/guardian/consent/${r.id}`,
      tone: 'gold' as const,
    })),
    // Yearly renewal: shows a month ahead, and stays until renewed.
    ...children.flatMap((c) => {
      const r = sel.consentRenewal(state, c.id)
      if (!r || r.status === 'ok' || sel.adulthood(c).adult) return []
      return [{
        id: `renew-${c.id}`,
        title: r.status === 'overdue'
          ? { ar: `انتهت موافقة ${c.name.ar.split(' ')[0]} — جدّدها`, en: `${c.name.en.split(' ')[0]}'s consent lapsed — renew it` }
          : { ar: `جدّد موافقة ${c.name.ar.split(' ')[0]} لسنة`, en: `Renew ${c.name.en.split(' ')[0]}'s consent for a year` },
        why: { ar: 'نطلب الموافقة مرة كل سنة لتبقى قرارًا واعيًا. الصلاحيات نفسها إلا إذا غيّرتها.', en: 'We ask once a year so consent stays a conscious choice. Same permissions unless you change them.' },
        meta: `${tl(c.name)} · ${t('موعد التجديد', 'due')} ${d(r.dueOn)}`,
        to: '/guardian/privacy',
        tone: 'gold' as const,
      }]
    }),
    ...contact.map((r) => ({
      id: r.id,
      title: { ar: `طلب تواصل من ${r.club.ar}`, en: `Contact request from ${r.club.en}` },
      why: { ar: 'راجعته الأكاديمية وأحالته إليك. لا يحصل الكشّاف على أي بيانات تواصل.', en: 'Reviewed and forwarded by the academy. The scout never receives contact details.' },
      meta: `${tl(sel.player(state, r.playerId)?.name)} · ${d(r.createdAt)}`,
      to: '/guardian/activity',
      tone: 'cyan' as const,
    })),
  ]
  const next = decisions[0]

  return (
    <StageGate requiredRoles={['guardian']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('مركز الأسرة', 'Family centre')}
          title={t(`مرحبًا ${first}`, `Hello, ${first}`)}
          subtitle={t('ماذا تعلّم ابنك، ماذا يتمرّن في البيت، ولقطاته من المباريات — في مكان واحد، وأنت من يقرر ما يُشارك ومع من.', 'What your child learned, what he practises at home and his match clips — in one place, and you decide what is shared, and with whom.')}
          objective={
            next
              ? { label: t('قرار ينتظرك', 'A decision is waiting'), title: tl(next.title), cta: <LinkButton to={next.to} size="sm" iconEnd={ArrowRight}>{t('مراجعة', 'Review')}</LinkButton> }
              : { label: t('لا قرارات معلقة', 'No pending decisions'), title: t('كل الموافقات محسومة — يمكنك تغيير أي منها في أي وقت.', 'All consents are decided — you can change any of them at any time.') }
          }
          stats={[
            { label: t('أبنائي', 'My children'), value: n(children.length), hint: t('ملفات تحت إشرافك', 'profiles under your care') },
            { label: t('قرارات بانتظارك', 'Decisions waiting'), value: n(decisions.length), hint: decisions.length ? t('لا شيء يتقدم قبل ردك', 'nothing moves before you reply') : t('لا شيء الآن', 'nothing right now') },
            ...(scouts ? [{ label: t('قيد مراجعة الأكاديمية', 'With the academy'), value: n(atAcademy.length), hint: t('طلبات لم تصلك بعد', 'requests not with you yet') }] : []),
            { label: t('إنجازات الموسم', 'Season achievements'), value: n(achievements), hint: t('لحظات للاحتفاء، لا للمقارنة', 'moments to celebrate, not compare') },
          ]}
        />

        <StageSection id="decisions-h" kicker={t('مركز القرارات', 'Action centre')} title={t('ما يحتاج قرارك', 'What needs your decision')} meaning={t('كل خطوة تخص أبناءك تمر من هنا أولًا.', 'Every step concerning your children passes through here first.')}>
          <SigFrame status={status} empty={{ icon: ShieldCheck, title: t('لا قرارات معلقة', 'No pending decisions'), body: t('عندما ترسل الأكاديمية طلب موافقة أو يحيل إليك طلب تواصل، يظهر هنا.', 'When the academy sends a consent request or forwards a contact request, it appears here.') }}>
            {decisions.length === 0 ? (
              <p className="flex items-center gap-2 rounded-2xl border border-dashed border-line-strong p-4 text-[13.5px] text-ink-2">
                <ShieldCheck className="size-5 shrink-0 text-emerald-ink" aria-hidden />
                {t('لا قرارات معلقة. عندما ترسل الأكاديمية طلب موافقة أو يُحال إليك طلب تواصل، يظهر هنا.', 'No pending decisions. When the academy sends a consent request or a contact request is forwarded to you, it appears here.')}
              </p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {decisions.map((x, i) => (
                  <li key={x.id}>
                    <Link to={x.to} className={cn('group flex h-full flex-col rounded-2xl border p-4 transition-colors', x.tone === 'gold' ? 'border-gold/50 bg-gold-soft hover:border-gold' : 'border-cyan/40 bg-cyan-soft hover:border-cyan')}>
                      <span className="flex items-center gap-2 text-[12px] font-extrabold">
                        {x.tone === 'gold' ? <ShieldHalf className="size-4 text-gold-ink" aria-hidden /> : <MessageSquareShare className="size-4 text-cyan-ink" aria-hidden />}
                        <span className={x.tone === 'gold' ? 'text-gold-ink' : 'text-cyan-ink'}>{i === 0 ? t('قرارك التالي', 'Your next decision') : x.tone === 'gold' ? t('طلب موافقة', 'Consent request') : t('طلب تواصل', 'Contact request')}</span>
                      </span>
                      <span className="mt-1.5 text-[15px] font-extrabold leading-snug">{tl(x.title)}</span>
                      <span className="mt-1 text-[12.5px] text-ink-2">{tl(x.why)}</span>
                      <span className="mt-auto flex items-center justify-between gap-2 pt-3 text-[12px] text-ink-3">
                        <span className="truncate">{x.meta}</span>
                        <span className="inline-flex min-h-11 items-center gap-1 font-extrabold text-ink">{t('مراجعة', 'Review')} <ArrowRight className="size-4 rtl:-scale-x-100" aria-hidden /></span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SigFrame>
        </StageSection>

        <section aria-labelledby="children-h">
          <h2 id="children-h" className="mb-3 text-[18px] font-extrabold">{t('قصة تطور أبنائي', 'My children’s progress story')}</h2>
          <SigFrame status={status} empty={{ icon: HeartHandshake, title: t('لا أبناء مرتبطون بعد', 'No linked children yet'), body: t('يرتبط ملف ابنك بحسابك عندما تقبل دعوة الأكاديمية الأولى.', 'Your child’s profile links to your account when you accept the academy’s first invitation.') }}>
            <div className="grid gap-5 xl:grid-cols-2">
              {children.map((c) => <ChildStory key={c.id} p={c} />)}
            </div>
          </SigFrame>
        </section>

        <div className={cn('grid gap-6', scouts && 'lg:grid-cols-2')}>
          {scouts && <StageSection id="scout-h" kicker={t('تواصل آمن', 'Safe communication')} title={t('طلبات الكشّافين', 'Scout requests')} meaning={t('تصلك الطلبات فقط بعد أن تراجعها الأكاديمية.', 'Requests reach you only after the academy reviews them.')} action={<Badge tone={contact.length ? 'warn' : 'neutral'}>{n(contact.length)}</Badge>}>
            {[...contact, ...atAcademy].length === 0 ? (
              <p className="text-[13px] text-ink-2">{t('لا طلبات حاليًا. عندما يهتم كشّاف موثّق بابنك، تراجع الأكاديمية الطلب أولًا ثم يصلك هنا.', 'No requests right now. When a verified scout is interested in your child, the academy reviews it first, then it reaches you here.')}</p>
            ) : (
              <ul className="space-y-2">
                {[...contact, ...atAcademy].map((r) => (
                  <li key={r.id}>
                    <Link to="/guardian/activity" className="flex min-h-11 items-center gap-3 rounded-xl border border-line p-3 hover:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-bold">{tl(r.club)}</span>
                        <span className="block text-[12.5px] text-ink-2">{tl(sel.player(state, r.playerId)?.name)} · {d(r.createdAt)}</span>
                      </span>
                      <ContactStatusBadge status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-inset p-3 text-[12.5px] text-ink-2">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t('لن يحصل أي كشّاف على رقم هاتفك أو بيانات ابنك الخاصة — كل تواصل يمر عبر الأكاديمية وبحضور ولي الأمر.', 'No scout ever receives your phone number or your child’s private details — all contact goes through the academy, with a guardian present.')}
            </p>
          </StageSection>}

          <StageSection id="activity-h" kicker={t('سجل شفاف', 'Transparent record')} title={t('آخر النشاطات', 'Recent activity')} meaning={t('كل تغيير على ملفات أبنائك مسجّل هنا.', 'Every change to your children’s profiles is recorded here.')} action={<LinkButton to="/guardian/activity" size="sm" variant="ghost" iconEnd={ArrowRight}>{t('الكل', 'All')}</LinkButton>}>
            {activity.length === 0 ? (
              <p className="text-[13px] text-ink-2">{t('لا نشاط بعد. أول نشاط سيكون قرارك على طلب الأكاديمية.', 'No activity yet. The first entry will be your decision on the academy’s request.')}</p>
            ) : (
              <Timeline items={activity.map((a) => ({ id: a.id, title: tl(a.action), meta: `${tl(a.target)} · ${tl(a.actor)} · ${d(a.at)}`, tone: a.category === 'consent' ? 'ok' : 'info' }))} />
            )}
          </StageSection>
        </div>

        <section className="panel p-5" aria-labelledby="safety-h">
          <h2 id="safety-h" className="flex items-center gap-2 text-[15px] font-extrabold"><HeartHandshake className="size-5 text-emerald-ink" aria-hidden /> {t('كيف نحمي أبناءك', 'How we protect your children')}</h2>
          <ul className="mt-3 grid gap-2 text-[13.5px] text-ink-2 md:grid-cols-3">
            <li className="rounded-xl bg-inset p-3">{t('لا يحصل أي كشّاف على رقم هاتفك أو بيانات ابنك الخاصة — كل تواصل يمر عبر الأكاديمية.', 'No scout ever receives your phone number or your child’s private details — all contact goes through the academy.')}</li>
            <li className="rounded-xl bg-inset p-3">{t('يمكنك سحب أي موافقة في أي وقت، ويُزال أثرها فورًا — من الملف والريل والتمارين.', 'You can withdraw any consent at any time, and it takes effect immediately — across the profile, the reel and the drills.')}</li>
            <li className="rounded-xl bg-inset p-3">{t('أبلغ الدعم فورًا عن أي رسالة مباشرة من شخص يدّعي أنه كشّاف.', 'Report any direct message from someone claiming to be a scout to support immediately.')}</li>
          </ul>
        </section>
      </div>
    </StageGate>
  )
}
