import { Link } from 'react-router'
import { Activity, ChevronLeft, Eye, HeartHandshake, MessageSquareShare, ShieldCheck, ShieldHalf } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Card, CardHeader, LinkButton } from '../../components/ui/primitives'
import { EmptyState, ScreenState } from '../../components/ui/feedback'
import { Timeline } from '../../components/ui/data'
import { ConsentBadges, ContactStatusBadge, PlayerStatusBadge, VisibilityBadge } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { sel, useStore } from '../../lib/store'

const GUARDIAN_ID = 'g-abdullah'

export default function GuardianDashboardPage() {
  const { state } = useStore()
  const { t, tl, d, n } = useI18n()
  const children = sel.myChildren(state)
  const childIds = children.map((c) => c.id)
  const pending = state.consentRequests.filter((r) => r.guardianId === GUARDIAN_ID && r.status === 'pending')
  const contact = state.contactRequests.filter((r) => childIds.includes(r.playerId) && r.status === 'pending_guardian')
  const names = children.map((c) => c.name.en)
  const activity = state.audit.filter((a) => names.includes(a.target.en)).slice(0, 6)
  const guardian = sel.guardian(state, GUARDIAN_ID)

  return (
    <>
      <PageHeader title={t(`مرحبًا ${guardian?.name.ar.split(' ')[0] ?? ''}`, `Hello, ${guardian?.name.en.split(' ')[0] ?? ''}`)} subtitle={t('أنت المتحكم في ملفات أبنائك وموافقاتهم وطلبات التواصل.', 'You control your children’s profiles, consents and contact requests.')} />
      <ScreenState requiredRoles={['guardian']}>
        <div className="space-y-6">
          {pending.length > 0 && (
            <section aria-label={t('طلبات بانتظارك', 'Waiting for you')} className="space-y-3">
              {pending.map((r) => {
                const child = sel.player(state, r.playerId)
                return (
                  <Link key={r.id} to={`/guardian/consent/${r.id}`} className="flex items-center gap-3 rounded-2xl border-2 border-gold bg-gold-soft p-4 transition-shadow hover:shadow-[var(--shadow-pop)]">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold text-navy"><ShieldHalf className="size-5" aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-bold text-gold-ink">{t('طلب موافقة بانتظارك', 'Consent request waiting')}</span>
                      <span className="block text-[15px] font-extrabold">{tl(r.title)}</span>
                      <span className="block text-[13px] text-ink-2">{tl(child?.name)} · {tl(sel.academy(state, r.academyId)?.short)} · {d(r.createdAt)}</span>
                    </span>
                    <span className="hidden sm:inline-flex h-10 items-center rounded-xl bg-navy px-4 text-sm font-bold text-white">{t('مراجعة', 'Review')}</span>
                    <ChevronLeft className="size-5 sm:hidden ltr:rotate-180" aria-hidden />
                  </Link>
                )
              })}
            </section>
          )}

          <section aria-label={t('أبنائي', 'My children')}>
            <h2 className="mb-3 text-[16px] font-extrabold">{t('أبنائي', 'My children')}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {children.map((c) => (
                <Card key={c.id} className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.name.en} hue={c.hue} size={52} />
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-extrabold">{tl(c.name)}</h3>
                      <p className="text-[13px] text-ink-2">{tl(POSITION_LABEL[c.position])} · <span className="num">{n(c.age)}</span> {t('سنة', 'yrs')} · {tl(sel.team(state, c.teamId)?.name)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2"><PlayerStatusBadge status={c.status} /><VisibilityBadge v={c.visibility} /></div>
                  <div className="mt-2"><ConsentBadges player={c} /></div>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <LinkButton to={`/p/${c.id}`} size="sm" variant="secondary" icon={Eye}>{t('الملف', 'Profile')}</LinkButton>
                    <LinkButton to="/guardian/privacy" size="sm" variant="secondary" icon={ShieldCheck}>{t('الخصوصية', 'Privacy')}</LinkButton>
                    <LinkButton to="/guardian/activity" size="sm" variant="secondary" icon={Activity}>{t('النشاط', 'Activity')}</LinkButton>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title={t('طلبات تواصل الكشافين', 'Scout contact requests')} icon={MessageSquareShare} action={<Badge tone={contact.length ? 'warn' : 'neutral'}>{contact.length}</Badge>} />
              {contact.length === 0 ? (
                <EmptyState compact icon={MessageSquareShare} title={t('لا توجد طلبات بانتظارك', 'No requests waiting for you')} body={t('تصلك الطلبات فقط بعد أن تراجعها الأكاديمية.', 'Requests only reach you after the academy reviews them.')} />
              ) : (
                <ul className="space-y-2 px-5 pb-5">
                  {contact.map((r) => (
                    <li key={r.id}>
                      <Link to="/guardian/activity" className="flex items-center gap-3 rounded-xl border border-line p-3 hover:bg-surface-2">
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
            </Card>
            <Card>
              <CardHeader title={t('آخر النشاطات', 'Recent activity')} icon={Activity} />
              <div className="px-5 pb-5">
                {activity.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('لا يوجد نشاط بعد.', 'No activity yet.')}</p>
                ) : (
                  <Timeline items={activity.map((a) => ({ id: a.id, title: tl(a.action), meta: `${tl(a.target)} · ${tl(a.actor)} · ${d(a.at)}`, tone: a.category === 'consent' ? 'ok' : 'info' }))} />
                )}
              </div>
            </Card>
          </div>

          <Card className="p-5" as="div">
            <h2 className="flex items-center gap-2 text-[15px] font-extrabold"><HeartHandshake className="size-5 text-emerald-ink" aria-hidden /> {t('نصائح السلامة', 'Safety tips')}</h2>
            <ul className="mt-3 grid gap-2 text-[13.5px] text-ink-2 md:grid-cols-3">
              <li className="rounded-xl bg-canvas p-3">{t('لن يحصل أي كشّاف على رقم هاتفك أو بيانات ابنك الخاصة — كل تواصل يمر عبر الأكاديمية.', 'No scout ever receives your phone number or your child’s private details — all contact goes through the academy.')}</li>
              <li className="rounded-xl bg-canvas p-3">{t('يمكنك سحب أي موافقة في أي وقت، وتُزال الملخصات من الملف خلال ٤٨ ساعة.', 'You can withdraw any consent at any time; highlights are removed from the profile within 48 hours.')}</li>
              <li className="rounded-xl bg-canvas p-3">{t('أبلغ الدعم فورًا عن أي رسالة مباشرة من شخص يدّعي أنه كشّاف.', 'Report any direct message from someone claiming to be a scout to support immediately.')}</li>
            </ul>
          </Card>
        </div>
      </ScreenState>
    </>
  )
}
