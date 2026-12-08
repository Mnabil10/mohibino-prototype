import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, BellRing, CheckCircle2, Clock, Eye, ListChecks, ScanSearch, Search, Share2, Users, X } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import type { ContactRequest, Player } from '../../lib/types'
import { Avatar, Button, Chip, LinkButton, cn } from '../../components/ui/primitives'
import { MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { Skeleton } from '../../components/ui/feedback'
import { ProspectMini, PURPOSE_LABEL, ShortlistModal, isNewProspect } from './_shared'

/** Scout Lens home — discovery feed, watchlist follow-ups and request pipeline. */
export default function ScoutDashboard() {
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const navigate = useNavigate()
  const status = useSigStatus()
  const [slPlayer, setSlPlayer] = useState<Player>()

  const pool = sel.discoverable(state)
  // Profiles a family shared with this scout's club for a limited time — may be private to everyone else.
  const sharedWithUs = state.profileShares
    .filter((x) => x.orgId === state.orgId && sel.activeShare(state, x.playerId, state.orgId)?.id === x.id && sel.consentCurrent(state, x.playerId))
    .map((x) => ({ share: x, player: sel.player(state, x.playerId) }))
    .filter((x): x is { share: typeof x.share; player: Player } => x.player?.status === 'active')
  const poolIds = new Set(pool.map((p) => p.id))
  const fresh = pool.filter(isNewProspect)
  const feed = [...pool].sort((a, b) => Number(isNewProspect(b)) - Number(isNewProspect(a)) || b.stats.rating - a.stats.rating).slice(0, 4)
  // Watchlist follows the privacy rule too: a player who lost scout visibility drops out.
  const watch = state.experience.watchlist
    .map((w) => ({ ...w, p: pool.find((p) => p.id === w.playerId) }))
    .filter((w): w is typeof w & { p: Player } => !!w.p)
    .sort((a, b) => a.remindOn.localeCompare(b.remindOn))
  const dueSoon = watch.filter((w) => w.remindOn <= '2026-12-03').length
  const reqs = state.contactRequests
  const shortlisted = new Set(state.shortlists.flatMap((s) => s.playerIds.filter((id) => poolIds.has(id)))).size

  const saved: { label: string; to: string }[] = [
    { label: t('أجنحة وصنّاع لعب', 'Wingers & playmakers'), to: '/scout/search?position=W' },
    { label: t('مهاجمون', 'Strikers'), to: '/scout/search?position=ST' },
    { label: t('قلوب دفاع', 'Centre-backs'), to: '/scout/search?position=CB' },
    { label: t('صنّاع ألعاب', 'Playmakers'), to: '/scout/search?position=AM' },
    { label: t('حراس مرمى', 'Goalkeepers'), to: '/scout/search?position=GK' },
  ]

  const pipeline: { id: string; label: string; meaning: string; match: (r: ContactRequest) => boolean; tone: string }[] = [
    { id: 'academy', label: t('مراجعة الأكاديمية', 'Academy review'), meaning: t('الأكاديمية تتحقق من الغرض', 'The academy checks the purpose'), match: (r) => r.status === 'pending_academy', tone: 'bg-cyan' },
    { id: 'guardian', label: t('قرار ولي الأمر', 'Guardian decision'), meaning: t('الأسرة تقرر بحرية', 'The family decides freely'), match: (r) => r.status === 'pending_guardian', tone: 'bg-gold' },
    { id: 'approved', label: t('مقبولة', 'Approved'), meaning: t('تنسيق عبر منسق الأكاديمية', 'Coordinated by the academy liaison'), match: (r) => r.status === 'approved', tone: 'bg-emerald' },
    { id: 'declined', label: t('اعتذرت الأسرة', 'Declined'), meaning: t('نحترم القرار — ٩٠ يومًا قبل إعادة الطلب', 'Respected — 90 days before asking again'), match: (r) => r.status === 'declined', tone: 'bg-line-strong' },
  ]

  return (
    <StageGate requiredRoles={['scout']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('عدسة الكشّاف · الرئيسية', 'Scout Lens · Home')}
          title={t('ابحث عن الدليل قبل الانطباع', 'Look for evidence before impressions')}
          subtitle={t('تظهر هنا فقط المواهب التي منح أولياء أمورها موافقة الظهور للكشّافين الموثّقين. كل تواصل يمر عبر الأكاديمية ثم الأسرة.', 'Only talent whose guardians granted verified-scout visibility appears here. Every contact goes through the academy, then the family.')}
          objective={{
            label: t('بحثك المحفوظ', 'Your saved search'),
            title: t(`${n(fresh.length)} مواهب جديدة هذا الأسبوع تطابق «أجنحة وصنّاع لعب»`, `${n(fresh.length)} new prospects this week match “wingers & playmakers”`),
            cta: <LinkButton to="/scout/search?position=W" size="sm" variant="gold" icon={ScanSearch}>{t('افتح الاكتشاف', 'Open discovery')}</LinkButton>,
          }}
          stats={[
            { label: t('قابلة للاكتشاف', 'Discoverable'), value: n(pool.length), hint: t('بموافقة الأسرة', 'with family consent') },
            { label: t('في قوائمك', 'In your shortlists'), value: n(shortlisted), hint: t('لاعبون تتابعهم بجدية', 'players you follow closely') },
            { label: t('تذكيرات قريبة', 'Reminders due'), value: n(dueSoon), hint: t('خلال ٣ أيام', 'within 3 days') },
            { label: t('طلبات نشطة', 'Active requests'), value: n(reqs.filter((r) => r.status.startsWith('pending')).length), hint: t('بانتظار الأكاديمية أو الأسرة', 'with the academy or family') },
          ]}
        />

        {/* Saved searches */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('عمليات البحث المحفوظة', 'Saved searches')}>
          <span className="text-[12.5px] font-bold text-ink-2">{t('عمليات البحث المحفوظة', 'Saved searches')}</span>
          {saved.map((s) => <Chip key={s.to} icon={Search} onClick={() => navigate(s.to)}>{s.label}</Chip>)}
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            {sharedWithUs.length > 0 && (
              <StageSection id="shared-h" kicker={t('شاركته الأسر معك', 'Shared with you')} title={t('ملفات مفتوحة لناديك لمدة محددة', 'Profiles open to your club for a limited time')} meaning={t('مشاركة من ولي الأمر نفسه. زيارتك تُسجَّل وتراها الأسرة.', 'Shared by the guardian themselves. Your visit is logged for the family.')} action={<Share2 className="size-5 text-ink-3" aria-hidden />}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {sharedWithUs.map(({ share, player }) => (
                    <li key={share.id}>
                      <Link to={`/p/${player.id}`} className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-3 transition-colors hover:border-gold">
                        <Avatar name={player.name.en} hue={player.hue} size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-extrabold">{tl(player.name)}</span>
                          <span className="block text-[12px] text-ink-2">{tl(POSITION_LABEL[player.position])} · {t(`حتى ${d(share.expiresOn)}`, `until ${d(share.expiresOn)}`)}</span>
                        </span>
                        <ArrowRight className="size-4 text-ink-3 rtl:rotate-180" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </StageSection>
            )}
            <StageSection
              id="feed-h"
              kicker={t('موجز الاكتشاف', 'Discovery feed')}
              title={t('مواهب تستحق نظرة ثانية', 'Prospects worth a second look')}
              meaning={t('الأحدث أولًا ثم الأعلى تقييمًا. قوة الأدلة = لقطات معتمدة + تقييمات + ملاحظات مدربين.', 'Newest first, then highest rated. Evidence strength = approved clips + assessments + coach notes.')}
              action={<LinkButton to="/scout/search" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('كل المواهب', 'All prospects')}</LinkButton>}
            >
              <SigFrame
                status={status}
                skeleton={<div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-72" />)}</div>}
                empty={{ icon: Users, title: t('لا مواهب قابلة للاكتشاف بعد', 'No discoverable talent yet'), body: t('تظهر المواهب هنا فور منح أولياء الأمور موافقة الظهور للكشّافين. جرّب حفظ بحث لتصلك تنبيهات.', 'Talent appears here as soon as guardians grant scout visibility. Save a search to get alerts.'), action: <LinkButton to="/scout/search" size="sm">{t('اذهب إلى الاكتشاف', 'Go to discovery')}</LinkButton> }}
              >
                {feed.length ? (
                  <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
                    {feed.map((p) => <li key={p.id}><ProspectMini player={p} onShortlist={setSlPlayer} /></li>)}
                  </ul>
                ) : (
                  <p className="text-[13px] text-ink-2">{t('لا مواهب قابلة للاكتشاف حاليًا.', 'No discoverable talent right now.')}</p>
                )}
              </SigFrame>
            </StageSection>

            <StageSection id="pipe-h" kicker={t('طلبات التواصل', 'Contact requests')} title={t('أين وصلت طلباتك؟', 'Where are your requests?')} meaning={t('كل طلب يمر بالأكاديمية ثم الأسرة — لا تواصل مباشر مع القاصر.', 'Every request passes the academy, then the family — never direct contact with a minor.')} action={<LinkButton to="/scout/requests" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('متابعة الطلبات', 'Track requests')}</LinkButton>}>
              <SigFrame status={status} skeleton={<Skeleton className="h-36" />} empty={{ icon: Clock, title: t('لم ترسل طلبًا بعد', 'No requests sent yet'), body: t('افتح جواز موهبة واطلب التواصل عبر الأكاديمية — ستتابع كل خطوة هنا.', 'Open a Talent Passport and request contact via the academy — you’ll follow every step here.') }}>
                <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {pipeline.map((st) => {
                    const items = reqs.filter(st.match)
                    return (
                      <li key={st.id} className="rounded-2xl border border-line bg-surface-2 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-[12.5px] font-extrabold"><span className={cn('size-2 rounded-full', st.tone)} aria-hidden />{st.label}</span>
                          <span className="text-[18px] font-black num">{n(items.length)}</span>
                        </div>
                        <p className="mt-0.5 text-[11.5px] text-ink-3">{st.meaning}</p>
                        <ul className="mt-2 space-y-1">
                          {items.slice(0, 2).map((r) => {
                            const p = state.players.find((x) => x.id === r.playerId)
                            return (
                              <li key={r.id} className="truncate text-[12px]">
                                <span className="font-bold">{tl(p?.name)}</span> <span className="text-ink-3">· {tl(PURPOSE_LABEL[r.purpose])} · {d(r.createdAt, { day: 'numeric', month: 'short' })}</span>
                              </li>
                            )
                          })}
                        </ul>
                      </li>
                    )
                  })}
                </ol>
              </SigFrame>
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('المتابعة والقوائم', 'Follow-ups and lists')}>
            <StageSection id="watch-h" kicker={t('قائمة المتابعة', 'Watchlist')} title={t('تذكيرات المتابعة', 'Follow-up reminders')} meaning={t('مواهب تريد مشاهدتها مرة أخرى قبل اتخاذ قرار.', 'Prospects you want to see again before deciding.')}>
              <SigFrame status={status} skeleton={<Skeleton className="h-40" />} empty={{ icon: BellRing, title: t('لا متابعات بعد', 'No follow-ups yet'), body: t('اضغط رمز الإشارة على أي بطاقة موهبة لتصلك تذكرة متابعة.', 'Tap the bookmark on any prospect card to get a follow-up reminder.') }}>
                {watch.length ? (
                  <ul className="space-y-2">
                    {watch.map((w) => {
                      const due = w.remindOn <= '2026-12-03'
                      return (
                        <li key={w.playerId} className={cn('flex items-center gap-3 rounded-2xl border p-3', due ? 'border-gold/50 bg-gold-soft' : 'border-line bg-surface-2')}>
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl font-en text-[15px] font-black text-white num" style={{ background: `linear-gradient(150deg, hsl(${w.p.hue} 65% 40%), hsl(${(w.p.hue + 40) % 360} 70% 18%))` }} aria-hidden>{w.p.jersey}</span>
                          <div className="min-w-0 flex-1">
                            <Link to={`/p/${w.p.id}`} className="block truncate text-[13.5px] font-extrabold hover:underline">{tl(w.p.name)}</Link>
                            <p className={cn('text-[11.5px] font-bold', due ? 'text-gold-ink' : 'text-ink-3')}>{due ? t('تذكير قريب', 'Due soon') : t('تذكير', 'Reminder')}: {d(w.remindOn)}</p>
                          </div>
                          <button type="button" onClick={() => actions.toggleWatch(w.playerId)} aria-label={t(`إزالة ${w.p.name.ar} من المتابعة`, `Remove ${w.p.name.en} from the watchlist`)} className="grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-ink/[0.06] hover:text-ink">
                            <X className="size-4" aria-hidden />
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="text-[13px] text-ink-2">{t('اضغط رمز الإشارة على بطاقة موهبة لإضافتها مع تذكير.', 'Tap the bookmark on a prospect card to add it with a reminder.')}</p>
                )}
              </SigFrame>
            </StageSection>

            <StageSection id="lists-h" kicker={t('القوائم المختصرة', 'Shortlists')} title={t('قوائمك', 'Your lists')} action={<Link to="/scout/shortlists" className="text-[12.5px] font-bold text-gold-ink hover:underline">{t('إدارة', 'Manage')}</Link>}>
              <SigFrame status={status} skeleton={<Skeleton className="h-32" />} empty={{ icon: ListChecks, title: t('لا قوائم بعد', 'No lists yet'), body: t('أنشئ قائمة لكل احتياج — مثل «أجنحة لبرنامج الاختبارات».', 'Create a list per need — e.g. “wingers for the trial programme”.'), action: <LinkButton to="/scout/shortlists" size="sm">{t('قائمة جديدة', 'New list')}</LinkButton> }}>
                <ul className="divide-y divide-line">
                  {state.shortlists.slice(0, 4).map((s) => (
                    <li key={s.id}>
                      <Link to={`/scout/shortlists/${s.id}`} className="flex items-center justify-between gap-2 py-2.5">
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-extrabold hover:underline">{tl(s.name)}</span>
                          <span className="block text-[11.5px] text-ink-3">{t(`${n(s.playerIds.length)} لاعبين`, `${n(s.playerIds.length)} players`)}</span>
                        </span>
                        <span className="flex -space-x-2 rtl:space-x-reverse">
                          {s.playerIds.slice(0, 3).map((id) => {
                            const p = state.players.find((x) => x.id === id)
                            return p ? <Avatar key={id} name={p.name.en} hue={p.hue} size={26} /> : null
                          })}
                        </span>
                      </Link>
                    </li>
                  ))}
                  {!state.shortlists.length && <li className="py-3 text-[13px] text-ink-2">{t('لا توجد قوائم بعد.', 'No shortlists yet.')}</li>}
                </ul>
              </SigFrame>
            </StageSection>

            <div className="grid gap-2">
              <MeaningStat icon={CheckCircle2} tone="emerald" label={t('طلبات مقبولة', 'Approved requests')} value={n(reqs.filter((r) => r.status === 'approved').length)} meaning={t('لقاءات تُرتب عبر الأكاديمية بحضور الأسرة', 'Meetings arranged by the academy with the family present')} />
              <MeaningStat icon={Eye} tone="gold" label={t('أحدث مركز مكتشف', 'Latest position found')} value={feed[0] ? tl(POSITION_LABEL[feed[0].position]) : '—'} meaning={t('من موجز هذا الأسبوع', 'from this week’s feed')} />
            </div>
            <Button variant="secondary" block icon={ScanSearch} onClick={() => navigate('/scout/compare')}>{t('افتح المقارنة تحت العدسة', 'Open the lens comparison')}</Button>
          </aside>
        </div>
      </div>
      <ShortlistModal player={slPlayer} open={!!slPlayer} onClose={() => setSlPlayer(undefined)} />
    </StageGate>
  )
}
