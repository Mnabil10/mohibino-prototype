import { useState } from 'react'
import { ArrowLeftRight, CalendarClock, Eye, Share2, UserRoundCheck } from 'lucide-react'
import { Badge, Button, Checkbox, Field, RadioGroup, Select } from '../ui/primitives'
import { Callout, useToast } from '../ui/feedback'
import { StageSection } from './core'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { TODAY } from '../../lib/seed'
import type { Player } from '../../lib/types'

/** Arabic count agreement for days: 1 يوم، 2 يومان، 3–10 أيام، 11+ يومًا. */
const daysAr = (k: number, n: (x: number) => string) => (k === 1 ? 'يوم واحد' : k === 2 ? 'يومين' : k <= 10 ? `${n(k)} أيام` : `${n(k)} يومًا`)

/** Yearly consent renewal: due-soon and overdue states, one-tap renewal for the guardian. */
export function ConsentRenewalCard({ p, readOnly }: { p: Player; readOnly?: boolean }) {
  const { state, actions } = useStore()
  const { t, d, n } = useI18n()
  const toast = useToast()
  const r = sel.consentRenewal(state, p.id)
  if (!r) return null
  const first = { ar: p.name.ar.split(' ')[0], en: p.name.en.split(' ')[0] }
  const renew = () => {
    actions.renewConsent(p.id)
    toast({ title: t('جُدّدت الموافقة لسنة', 'Consent renewed for a year'), body: t('بالصلاحيات نفسها. سُجّل في سجل الموافقات.', 'With the same permissions. Recorded in the consent history.'), tone: 'ok' })
  }
  const action = !readOnly && r.status !== 'ok' ? <Button size="sm" icon={CalendarClock} onClick={renew}>{t('جدّد لسنة', 'Renew for a year')}</Button> : undefined
  if (r.status === 'overdue')
    return (
      <Callout tone="err" icon={CalendarClock} title={t(`انتهت موافقة ${first.ar} في ${d(r.dueOn)}`, `${first.en}'s consent lapsed on ${d(r.dueOn)}`)} action={action}>
        {t('توقفت التمارين المنزلية والتقرير الشهري والمشاركة مع الأندية حتى تجدّد. لم يُحذف شيء.', 'Home drills, the monthly report and club sharing are paused until you renew. Nothing was deleted.')}
      </Callout>
    )
  if (r.status === 'due_soon')
    return (
      <Callout tone="warn" icon={CalendarClock} title={t(`تجديد موافقة ${first.ar} خلال ${daysAr(r.daysLeft, n)}`, `${first.en}'s consent renewal is due in ${n(r.daysLeft)} days`)} action={action}>
        {t(`نطلب الموافقة مرة كل سنة لتبقى قرارًا واعيًا. موعد التجديد ${d(r.dueOn)} — الصلاحيات لا تتغير إلا إذا غيّرتها.`, `We ask once a year so consent stays a conscious choice. Renewal is due ${d(r.dueOn)} — permissions stay the same unless you change them.`)}
      </Callout>
    )
  return (
    <p className="flex items-center gap-2 text-[12.5px] text-ink-2">
      <CalendarClock className="size-4 text-ink-3" aria-hidden />
      {t(`الموافقة سارية حتى ${d(r.dueOn)} — نذكّرك قبلها بشهر.`, `Consent is valid until ${d(r.dueOn)} — we'll remind you a month before.`)}
    </p>
  )
}

/** At 18 the player takes over: the guardian can no longer change consent. */
export function AdulthoodCard({ p }: { p: Player }) {
  const { t } = useI18n()
  const { adult, handoverYear } = sel.adulthood(p)
  if (adult)
    return (
      <Callout tone="gold" icon={UserRoundCheck} title={t('الملف الآن بيد اللاعب', 'The player now controls this profile')}>
        {t('أتمّ 18 سنة: الموافقات والمشاركة والتنزيل صارت قراره هو. يبقى لك الاطلاع إن سمح بذلك.', 'They turned 18: consent, sharing and data download are now their decisions. You keep read access if they allow it.')}
      </Callout>
    )
  return (
    <p className="flex items-start gap-2 text-[12.5px] text-ink-2">
      <UserRoundCheck className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden />
      <span>{t(`عند بلوغه 18 سنة (${handoverYear}) ينتقل التحكم في الملف والموافقات إليه، ونطلب موافقته هو.`, `When they turn 18 (${handoverYear}) control of the profile and consent passes to them, and we ask for their own consent.`)}</span>
    </p>
  )
}

/** Time-limited share with one club's scouts, plus the list of shares. */
export function ShareSection({ p, readOnly }: { p: Player; readOnly?: boolean }) {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const clubs = state.organizations.filter((o) => o.kind === 'club')
  const [orgId, setOrgId] = useState(clubs[0]?.id ?? '')
  const [days, setDays] = useState<'7' | '14' | '30'>('14')
  const shares = sel.sharesOf(state, p.id)
  const can = sel.consentCurrent(state, p.id) && p.status === 'active'
  const orgName = (id: string) => tl(state.organizations.find((o) => o.id === id)?.name)
  const live = (x: (typeof shares)[number]) => !x.revokedAt && x.expiresOn >= TODAY

  return (
    <StageSection id="share-h" kicker={t('مشاركة محددة', 'Targeted sharing')} title={t('شارك الملف مع نادٍ لمدة محددة', 'Share the profile with one club for a set time')} meaning={t('يرى كشّافو هذا النادي فقط الملف كاملًا — حتى لو كان خاصًا — وتنتهي المشاركة وحدها.', 'Only that club’s scouts see the full profile — even if it’s private — and the share ends by itself.')} action={<Share2 className="size-5 text-ink-3" aria-hidden />}>
      {!readOnly && (
        can ? (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Field label={t('النادي', 'Club')} htmlFor={`share-org-${p.id}`}>
              <Select id={`share-org-${p.id}`} value={orgId} onChange={(e) => setOrgId(e.target.value)} options={clubs.map((c) => ({ value: c.id, label: tl(c.name) }))} />
            </Field>
            <RadioGroup<'7' | '14' | '30'>
              name={`share-days-${p.id}`}
              legend={t('المدة', 'Duration')}
              inline
              value={days}
              onChange={setDays}
              options={[{ value: '7', label: t('7 أيام', '7 days') }, { value: '14', label: t('14 يومًا', '14 days') }, { value: '30', label: t('30 يومًا', '30 days') }]}
            />
            <Button className="sm:col-span-2 sm:justify-self-start" icon={Share2} onClick={() => {
              const id = actions.shareProfile(p.id, orgId, Number(days))
              toast(id ? { title: t(`شاركت الملف مع ${orgName(orgId)}`, `Shared with ${orgName(orgId)}`), body: t('ستعرف هنا متى فتحه كشّافوهم.', 'You’ll see here when their scouts open it.'), tone: 'ok' } : { title: t('تعذّرت المشاركة', 'Couldn’t share'), tone: 'warn' })
            }}>{t('شارك', 'Share')}</Button>
          </div>
        ) : (
          <p className="text-[13px] text-ink-2">{t('المشاركة تحتاج موافقة سارية على الملف الرياضي.', 'Sharing needs current sports-profile consent.')}</p>
        )
      )}
      {shares.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-t border-line">
          {shares.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="min-w-0">
                <p className="text-[14px] font-bold">{orgName(x.orgId)}</p>
                <p className="text-[12.5px] text-ink-2">
                  {live(x) ? t(`حتى ${d(x.expiresOn)}`, `Until ${d(x.expiresOn)}`) : x.revokedAt ? t(`أوقفتها في ${d(x.revokedAt)}`, `Stopped on ${d(x.revokedAt)}`) : t(`انتهت في ${d(x.expiresOn)}`, `Ended on ${d(x.expiresOn)}`)}
                </p>
              </div>
              {live(x) ? (
                <div className="flex items-center gap-2">
                  <Badge tone="emerald" dot>{t('نشطة', 'Active')}</Badge>
                  {!readOnly && <Button size="sm" variant="secondary" onClick={() => { actions.revokeShare(x.id); toast({ title: t('أوقفت المشاركة', 'Sharing stopped'), tone: 'ok' }) }}>{t('أوقف', 'Stop')}</Button>}
                </div>
              ) : (
                <Badge>{t('منتهية', 'Ended')}</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </StageSection>
  )
}

/** Who opened the full profile: club, scout and date. */
export function ViewLog({ p }: { p: Player }) {
  const { state } = useStore()
  const { t, tl, d } = useI18n()
  const views = sel.viewsOf(state, p.id)
  return (
    <StageSection id="views-h" kicker={t('شفافية', 'Transparency')} title={t('من شاهد ملف ابنك', 'Who viewed your child’s profile')} action={<Eye className="size-5 text-ink-3" aria-hidden />}>
      {views.length === 0 ? (
        <p className="text-[13px] text-ink-2">{t('لم يفتح أي كشّاف الملف الكامل بعد. كل زيارة تظهر هنا بالنادي والتاريخ.', 'No scout has opened the full profile yet. Every visit appears here with the club and date.')}</p>
      ) : (
        <ul className="space-y-3">
          {views.map((v) => (
            <li key={v.id} className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold">{tl(v.viewer)}</p>
                <p className="text-[12px] text-ink-2">{v.via === 'share' ? t('عبر مشاركتك', 'Through your share') : t('عبر الظهور للكشّافين', 'Through scout visibility')}</p>
              </div>
              <span className="shrink-0 text-[12px] text-ink-3">{d(v.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </StageSection>
  )
}

/** Move the profile to another academy; the receiving academy accepts it into a team. */
export function TransferSection({ p, readOnly }: { p: Player; readOnly?: boolean }) {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const targets = state.academies.filter((a) => a.id !== p.academyId)
  const [to, setTo] = useState(targets[0]?.id ?? '')
  const [notes, setNotes] = useState(false)
  const [drills, setDrills] = useState(true)
  const reqs = state.transferRequests.filter((x) => x.playerId === p.id)
  const pending = reqs.find((x) => x.status === 'pending')
  const acad = (id: string) => tl(state.academies.find((a) => a.id === id)?.name)
  const statusLabel = { accepted: t('قُبل', 'Accepted'), declined: t('رُفض', 'Declined'), cancelled: t('أُلغي', 'Cancelled'), pending: t('بانتظار الأكاديمية', 'Waiting for the academy') }

  return (
    <StageSection id="transfer-h" kicker={t('انتقال', 'Transfer')} title={t('نقل الملف إلى أكاديمية أخرى', 'Move the profile to another academy')} meaning={t('ينتقل الملف بموافقتك، وتختار ما يرافقه.', 'The profile moves with your consent, and you choose what goes with it.')} action={<ArrowLeftRight className="size-5 text-ink-3" aria-hidden />}>
      {pending ? (
        <Callout tone="info" title={t(`طلب الانتقال إلى ${acad(pending.toAcademyId)} بانتظار قبولها`, `Transfer to ${acad(pending.toAcademyId)} is waiting for them to accept`)} action={!readOnly && <Button size="sm" variant="secondary" onClick={() => { actions.cancelTransfer(pending.id); toast({ title: t('ألغيت الطلب', 'Request cancelled'), tone: 'ok' }) }}>{t('إلغاء الطلب', 'Cancel request')}</Button>}>
          {t(`أُرسل في ${d(pending.requestedAt)}. يبقى الملف في أكاديميته الحالية حتى القبول.`, `Sent on ${d(pending.requestedAt)}. The profile stays with the current academy until then.`)}
        </Callout>
      ) : readOnly ? null : !p.consent.profile ? (
        <p className="text-[13px] text-ink-2">{t('النقل يحتاج موافقة على الملف الرياضي.', 'A transfer needs sports-profile consent.')}</p>
      ) : (
        <div className="space-y-4">
          <Field label={t('الأكاديمية الجديدة', 'New academy')} htmlFor={`tr-to-${p.id}`}>
            <Select id={`tr-to-${p.id}`} value={to} onChange={(e) => setTo(e.target.value)} options={targets.map((a) => ({ value: a.id, label: tl(a.name) }))} />
          </Field>
          <fieldset className="space-y-3">
            <legend className="mb-2 text-[13px] font-bold">{t('ما ينتقل مع الملف', 'What moves with the profile')}</legend>
            <p className="text-[12.5px] text-ink-2">{t('ينتقل دائمًا: الملف والتقييمات والموافقات والتقارير الشهرية.', 'Always moves: the profile, assessments, consent and monthly reports.')}</p>
            <Checkbox id={`tr-notes-${p.id}`} checked={notes} onChange={setNotes} label={t('ملاحظات المدرب', 'Coach notes')} description={t('ملاحظات كتبها مدربو الأكاديمية الحالية.', 'Notes written by the current academy’s coaches.')} />
            <Checkbox id={`tr-drills-${p.id}`} checked={drills} onChange={setDrills} label={t('التمارين المنزلية', 'Home drills')} description={t('التمارين المفتوحة وتقييماتها.', 'Open drills and their reviews.')} />
            <p className="rounded-xl bg-surface-2 p-3 text-[12.5px] text-ink-2">{t('لقطات المباريات تبقى في الأكاديمية القديمة لأن فيها أطفالًا آخرين. نزّل ما تريد الاحتفاظ به قبل النقل.', 'Match clips stay with the old academy because other children appear in them. Download what you want to keep before the move.')}</p>
          </fieldset>
          <Button icon={ArrowLeftRight} disabled={!to} onClick={() => {
            const id = actions.requestTransfer({ playerId: p.id, toAcademyId: to, carry: { notes, drills } })
            toast(id ? { title: t(`أُرسل الطلب إلى ${acad(to)}`, `Request sent to ${acad(to)}`), body: t('نخبرك عند قبولها.', 'We’ll tell you when they accept.'), tone: 'ok' } : { title: t('تعذّر إرسال الطلب', 'Couldn’t send the request'), tone: 'warn' })
          }}>{t('اطلب النقل', 'Request transfer')}</Button>
        </div>
      )}
      {reqs.some((x) => x.status !== 'pending') && (
        <ul className="mt-4 space-y-1 border-t border-line pt-3 text-[12.5px] text-ink-2">
          {reqs.filter((x) => x.status !== 'pending').map((x) => (
            <li key={x.id}>{acad(x.toAcademyId)} · {statusLabel[x.status]} · {d(x.decidedAt ?? x.requestedAt)}</li>
          ))}
        </ul>
      )}
    </StageSection>
  )
}

/** Receiving academy: transfer requests families sent to this academy. Accept into a team, or decline. */
export function IncomingTransfers() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const acadId = sel.currentAcademyId(state)
  const teams = state.teams.filter((x) => x.academyId === acadId)
  const incoming = state.transferRequests.filter((x) => x.toAcademyId === acadId && x.status === 'pending')
  // Youngest age group the player still fits in, else the oldest team.
  const fitTeam = (age: number) => [...teams].sort((a, b) => a.ageGroup.localeCompare(b.ageGroup, undefined, { numeric: true })).find((x) => Number(x.ageGroup.replace(/\D/g, '')) >= age) ?? teams[teams.length - 1]
  const [picked, setPicked] = useState<Record<string, string>>({})
  if (incoming.length === 0) return null
  return (
    <StageSection id="transfers-h" kicker={t('انتقالات', 'Transfers')} title={t('طلبات انتقال من أسر', 'Transfer requests from families')} meaning={t('الأسرة طلبت نقل ملف ابنها إليكم. لا ينتقل إلا ما وافقت عليه الأسرة.', 'A family asked to move their child’s profile to you. Only what the family agreed to moves.')} action={<ArrowLeftRight className="size-5 text-ink-3" aria-hidden />}>
      <ul className="space-y-3">
        {incoming.map((r) => {
          const p = sel.player(state, r.playerId)
          if (!p) return null
          const teamId = picked[r.id] ?? fitTeam(p.age)?.id ?? ''
          return (
            <li key={r.id} className="rounded-2xl border border-line bg-surface-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-extrabold">{tl(p.name)}</p>
                  <p className="text-[12.5px] text-ink-2">{t('من', 'From')} {tl(sel.academy(state, r.fromAcademyId)?.name)} · {tl(r.requestedBy)} · {d(r.requestedAt)}</p>
                </div>
                <Badge tone="gold">{t('بانتظاركم', 'Waiting for you')}</Badge>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2 text-[12px]">
                <li><Badge tone="ok">{t('الملف والتقييمات والموافقات', 'Profile, assessments & consent')}</Badge></li>
                <li><Badge tone={r.carry.drills ? 'ok' : 'neutral'}>{r.carry.drills ? t('التمارين المنزلية', 'Home drills') : t('بدون التمارين', 'No drills')}</Badge></li>
                <li><Badge tone={r.carry.notes ? 'ok' : 'neutral'}>{r.carry.notes ? t('ملاحظات المدرب', 'Coach notes') : t('بدون ملاحظات المدرب', 'No coach notes')}</Badge></li>
                <li><Badge>{t('لقطات المباريات تبقى هناك', 'Match clips stay behind')}</Badge></li>
              </ul>
              <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,240px)_auto_auto] sm:items-end">
                <Field label={t('الفريق', 'Team')} htmlFor={`tr-team-${r.id}`}>
                  <Select id={`tr-team-${r.id}`} value={teamId} onChange={(e) => setPicked({ ...picked, [r.id]: e.target.value })} options={teams.map((x) => ({ value: x.id, label: tl(x.name) }))} />
                </Field>
                <Button disabled={!teamId} onClick={() => { actions.decideTransfer(r.id, true, teamId); toast({ title: t(`انضم ${p.name.ar} إلى الأكاديمية`, `${p.name.en} joined the academy`), body: t('أُبلغت الأسرة.', 'The family was notified.'), tone: 'ok' }) }}>{t('اقبل الانتقال', 'Accept transfer')}</Button>
                <Button variant="secondary" onClick={() => { actions.decideTransfer(r.id, false); toast({ title: t('اعتذرتم عن الطلب', 'Request declined'), body: t('أُبلغت الأسرة، ويبقى الملف في أكاديميته.', 'The family was told, and the profile stays where it is.'), tone: 'ok' }) }}>{t('اعتذر', 'Decline')}</Button>
              </div>
            </li>
          )
        })}
      </ul>
    </StageSection>
  )
}
