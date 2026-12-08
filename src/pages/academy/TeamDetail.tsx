import { useNavigate, useParams } from 'react-router'
import { Activity, CalendarDays, Clapperboard, ShieldCheck, Trophy, UserPlus, Users } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Avatar, LinkButton, cn } from '../../components/ui/primitives'
import { EmptyState } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { ConsentBadges, PlayerStatusBadge, VideoCard } from '../../components/ui/domain'
import { MatchdayTimeline, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { POSITION_LABEL } from '../../lib/seed'
import { matchdayFor, squadReadiness, type ReadinessFlag } from '../../lib/experience'
import type { Player } from '../../lib/types'
import { useShowLater } from '../../lib/mvp'

const FLAG_META: Record<ReadinessFlag, { cls: string; ar: string; en: string; meanAr: string; meanEn: string }> = {
  ready: { cls: 'bg-success-soft text-success-ink', ar: 'جاهز', en: 'Ready', meanAr: 'حضور منتظم وتقييم حديث', meanEn: 'Regular attendance and a recent assessment' },
  load: { cls: 'bg-warning-soft text-warning-ink', ar: 'حمل مرتفع', en: 'High load', meanAr: 'خفّف الشدة في الحصة القادمة', meanEn: 'Ease intensity at the next session' },
  watch: { cls: 'bg-error-soft text-error-ink', ar: 'حضور منخفض', en: 'Low attendance', meanAr: 'تواصل مع الأسرة عبر الأكاديمية', meanEn: 'Follow up with the family via the academy' },
  eval: { cls: 'bg-cyan-soft text-cyan-ink', ar: 'يحتاج تقييمًا', en: 'Needs assessment', meanAr: 'لا يوجد تقييم خلال أسبوعين', meanEn: 'No assessment in the last two weeks' },
}

export default function TeamDetailPage() {
  const { teamId } = useParams()
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const showLater = useShowLater()
  const navigate = useNavigate()
  const status = useSigStatus()
  const team = sel.team(state, teamId)

  if (!team) {
    return (
      <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
        <Breadcrumbs items={[{ label: t('الفرق', 'Teams'), to: '/academy/teams' }, { label: '—' }]} />
        <h1 className="mt-3 text-[24px] font-black">{t('الفريق غير موجود', 'Team not found')}</h1>
        <div className="panel mt-4">
          <EmptyState icon={Users} title={t('لم نعثر على هذا الفريق', 'We couldn’t find this team')} body={t('ربما تمت إعادة ضبط بيانات العرض.', 'The demo data may have been reset.')} action={<LinkButton to="/academy/teams">{t('العودة للفرق', 'Back to teams')}</LinkButton>} />
        </div>
      </StageGate>
    )
  }

  const roster = state.players.filter((p) => p.teamId === team.id)
  const readiness = squadReadiness(state, [team.id])
  const videos = state.videos.filter((v) => v.teamId === team.id)
  const consented = roster.filter((p) => p.consent.profile).length
  const branch = state.branches.find((b) => b.id === team.branchId)
  const avgAttendance = readiness.length ? Math.round(readiness.reduce((s, r) => s + r.attendance, 0) / readiness.length) : 0
  const needAction = readiness.filter((r) => r.flag !== 'ready')
  // The academy sees the team's week without the player/guardian deep links.
  const schedule = matchdayFor(state, team.id).map((it) => (it.kind === 'match' ? it : { ...it, to: undefined }))
  const invite = `/academy/invitations?team=${team.id}`

  return (
    <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
      <div className="space-y-6">
        <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفرق', 'Teams'), to: '/academy/teams' }, { label: tl(team.name) }]} />
        <SpotlightHero
          compact
          status={status}
          identity={<span className="grid size-[76px] place-items-center rounded-[26%] border border-white/20 bg-white/[0.06] font-en text-[22px] font-black">{team.ageGroup}</span>}
          eyebrow={t(`الفريق · الموسم ${team.season}`, `Squad · season ${team.season}`)}
          title={tl(team.name)}
          subtitle={`${tl(team.coachName)} · ${tl(branch?.name)} · ${tl(team.trainingDays)}`}
          objective={{
            label: t('أولوية الفريق', 'Squad priority'),
            title: needAction.length ? t(`${n(needAction.length)} لاعبين يحتاجون متابعة هذا الأسبوع`, `${needAction.length} players need follow-up this week`) : t('كل اللاعبين جاهزون للحصة القادمة', 'Every player is ready for the next session'),
            cta: <LinkButton to={invite} size="sm" icon={UserPlus}>{t('إضافة / دعوة لاعب', 'Add / invite player')}</LinkButton>,
          }}
          stats={[
            { label: t('اللاعبون', 'Players'), value: n(roster.length), hint: t(`${n(consented)} بموافقة الأسرة`, `${consented} with family consent`) },
            { label: t('السجل', 'Record'), value: <bdi dir="ltr" className="num">{team.record.w}-{team.record.d}-{team.record.l}</bdi>, hint: t('فوز · تعادل · خسارة', 'won · drawn · lost') },
            { label: t('متوسط الحضور', 'Avg attendance'), value: `${n(avgAttendance)}%`, hint: t('آخر ٤ أسابيع', 'last 4 weeks') },
            { label: t('فيديوهات', 'Videos'), value: n(videos.length), hint: t('مباريات وحصص مصوّرة', 'filmed matches & sessions') },
          ]}
          actions={showLater ? <LinkButton to="/coach/performance" variant="outline-light" size="sm" icon={Activity}>{t('قصة الفريق', 'Team progress')}</LinkButton> : undefined}
        />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="ready-h" kicker={t('جاهزية الفريق', 'Squad readiness')} title={t('من جاهز، ومن يحتاج الأكاديمية؟', 'Who is ready, and who needs the academy?')} meaning={t('مرتّب حسب الأولوية — كل علامة تقول ما المطلوب.', 'Sorted by priority — every flag says what to do.')}>
              <SigFrame status={status} empty={{ icon: Users, title: t('لا يوجد لاعبون بعد', 'No players yet'), body: t('ادعُ أول لاعب وأسرته لتبدأ متابعة الجاهزية.', 'Invite the first player and family to start tracking readiness.'), action: <LinkButton size="sm" to={invite}>{t('دعوة لاعب', 'Invite player')}</LinkButton> }}>
                {readiness.length === 0 ? (
                  <EmptyState compact icon={UserPlus} title={t('لا يوجد لاعبون بعد', 'No players yet')} body={t('ادعُ أول لاعب وأسرته لتبدأ متابعة الجاهزية.', 'Invite the first player and family to start tracking readiness.')} action={<LinkButton size="sm" to={invite}>{t('دعوة لاعب', 'Invite player')}</LinkButton>} />
                ) : (
                  <ul className="grid gap-2.5 sm:grid-cols-2">
                    {[...readiness].sort((a, b) => Number(a.flag === 'ready') - Number(b.flag === 'ready')).map((r) => {
                      const m = FLAG_META[r.flag]
                      return (
                        <li key={r.p.id}>
                          <button type="button" onClick={() => navigate(`/academy/players/${r.p.id}`)} className="flex w-full items-start gap-3 rounded-2xl border border-line bg-surface-2 p-3 text-start transition-colors hover:border-line-strong">
                            <Avatar name={r.p.name.en} hue={r.p.hue} size={38} />
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center justify-between gap-2">
                                <span className="truncate text-[14px] font-extrabold">{tl(r.p.name)}</span>
                                <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold', m.cls)}>{t(m.ar, m.en)}</span>
                              </span>
                              <span className="block text-[12px] text-ink-2">{tl(POSITION_LABEL[r.p.position])} · {tl(r.level.level.name)}</span>
                              <span className="mt-1 block text-[11.5px] text-ink-3">{t(m.meanAr, m.meanEn)} · {t('حضور', 'attendance')} <span className="num">{n(r.attendance)}%</span></span>
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </SigFrame>
            </StageSection>

            <StageSection id="roster-h" kicker={t('القائمة', 'Roster')} title={t('لاعبو الفريق', 'Squad list')} meaning={t('اضغط على لاعب لفتح جواز موهبته الداخلي.', 'Select a player to open the internal Talent Passport.')}>
              <SigFrame status={status} empty={{ icon: Users, title: t('القائمة فارغة', 'The roster is empty'), body: t('ستظهر هنا بيانات اللاعبين بعد أول دعوة.', 'Players appear here after the first invitation.') }}>
                {roster.length === 0 ? (
                  <p className="text-[13px] text-ink-2">{t('ستظهر هنا بيانات اللاعبين بعد أول دعوة.', 'Players appear here after the first invitation.')}</p>
                ) : (
                  <DataTable<Player>
                    caption={t('قائمة لاعبي الفريق', 'Team roster')}
                    rows={roster}
                    rowKey={(r) => r.id}
                    onRowClick={(r) => navigate(`/academy/players/${r.id}`)}
                    mobileTitle={(r) => (
                      <div className="flex items-center gap-2">
                        <Avatar name={r.name.en} hue={r.hue} size={36} />
                        <b>{tl(r.name)}</b>
                      </div>
                    )}
                    columns={[
                      { key: 'name', header: t('اللاعب', 'Player'), mobileHidden: true, render: (r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={r.hue} size={32} /><b>{tl(r.name)}</b></span> },
                      { key: 'no', header: '#', render: (r) => <span className="num">{r.jersey}</span> },
                      { key: 'pos', header: t('المركز', 'Position'), render: (r) => tl(POSITION_LABEL[r.position]) },
                      { key: 'age', header: t('العمر', 'Age'), render: (r) => <span className="num">{n(r.age)}</span> },
                      { key: 'status', header: t('الحالة', 'Status'), render: (r) => <PlayerStatusBadge status={r.status} /> },
                      { key: 'consent', header: t('الموافقات', 'Consent'), render: (r) => <ConsentBadges player={r} /> },
                    ]}
                  />
                )}
              </SigFrame>
            </StageSection>

            <StageSection id="videos-h" kicker={t('أدلة الفيديو', 'Video evidence')} title={t('فيديوهات الفريق', 'Team videos')} meaning={t('كل مباراة مصوّرة تتحول إلى لقطات يراجعها المدرب.', 'Every filmed match becomes coach-reviewed clips.')} action={<LinkButton size="sm" variant="secondary" icon={Clapperboard} to="/media/upload">{t('أضف مباراة', 'Add a match')}</LinkButton>}>
              {videos.length === 0 ? (
                <p className="text-[13px] text-ink-2">{t('لم تُرفع فيديوهات لهذا الفريق بعد — أول مباراة مصوّرة تبدأ شريط لقطات اللاعبين.', 'No videos for this team yet — the first filmed match starts the players’ reels.')}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {videos.map((v) => <VideoCard key={v.id} video={v} to={v.status === 'review' || !showLater ? `/coach/clips/${v.id}` : `/media/editor/${v.id}`} />)}
                </div>
              )}
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('أسبوع الفريق', 'Team week')}>
            <StageSection id="week-h" kicker={t('جدول المباريات', 'Matchday')} title={t('أسبوع الفريق', 'The squad’s week')}>
              <MatchdayTimeline items={schedule} status={status} />
            </StageSection>
            <div className="grid gap-3">
              <MeaningStat icon={ShieldCheck} tone="emerald" label={t('موافقات الأسر', 'Family consent')} value={`${n(consented)}/${n(roster.length)}`} meaning={consented === roster.length ? t('يمكن تطوير ونشر كل الملفات', 'Every profile can be developed and published') : t('اللاعبون بدون موافقة لا تُنشر لقطاتهم', 'Players without consent never have clips published')} />
              <MeaningStat icon={Trophy} tone="gold" label={t('نتائج الموسم', 'Season results')} value={<bdi dir="ltr" className="num">{team.record.w}-{team.record.d}-{team.record.l}</bdi>} meaning={t('النتائج تُكمّل قصة التطور ولا تختصرها', 'Results add to the development story, they don’t replace it')} />
              <MeaningStat icon={CalendarDays} tone="sky" label={t('الفرع', 'Branch')} value={tl(branch?.name)} meaning={`${tl(branch?.district)} · ${tl(branch?.city)}`} />
            </div>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
