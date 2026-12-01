import { Link } from 'react-router'
import { AlertTriangle, ArrowRight, BadgeCheck, Bot, Building2, Film, LifeBuoy, ScrollText, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useI18n } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import { LinkButton, cn } from '../../components/ui/primitives'
import { BarChart } from '../../components/ui/data'
import { JourneyRail, MeaningStat, SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus, type RailStage } from '../../components/signature/core'

/** Usage meter that says what the number means. */
function Meter({ label, value, max, caption }: { label: string; value: number; max: number; caption?: string }) {
  const { n } = useI18n()
  const r = max ? value / max : 0
  const tone = r > 0.9 ? 'bg-error' : r > 0.7 ? 'bg-gold' : 'bg-emerald'
  return (
    <div className="rounded-2xl border border-line bg-surface p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-[13px] font-bold">{label}</p>
        <p className="shrink-0 text-[12px] font-extrabold num text-ink-2">{n(value)} / {n(max)}</p>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-inset" role="progressbar" aria-label={label} aria-valuenow={Math.round(r * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className={cn('h-full rounded-full', tone)} style={{ width: `${Math.min(100, r * 100)}%` }} />
      </div>
      {caption && <p className="mt-1.5 text-[11.5px] text-ink-3">{caption}</p>}
    </div>
  )
}

export default function AdminOverview() {
  const { state } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const orgs = state.organizations
  const academies = state.academies
  const verified = academies.filter((a) => a.verified).length
  const pendingOrgs = orgs.filter((o) => o.status === 'pending')
  const minors = state.players.filter((p) => p.age < 18)
  const consented = minors.filter((p) => p.consent.profile).length
  const consentPct = minors.length ? Math.round((consented / minors.length) * 100) : 0
  const aiUsed = orgs.reduce((s, o) => s + o.aiMinutesUsed, 0)
  const aiQuota = orgs.reduce((s, o) => s + o.aiMinutesQuota, 0)
  const published = state.videos.filter((v) => v.status === 'published').length
  const openTickets = state.tickets.filter((x) => x.status === 'open').length
  const inProgress = state.tickets.filter((x) => x.status === 'in_progress').length
  const openReports = state.reports.filter((r) => r.status === 'open').length
  const actionedReports = state.reports.filter((r) => r.status === 'actioned').length
  const resolved = state.tickets.filter((x) => x.status === 'resolved').length + state.reports.filter((r) => r.status === 'dismissed').length
  const months = [
    { label: t('يونيو', 'Jun'), value: 14 },
    { label: t('يوليو', 'Jul'), value: 19 },
    { label: t('أغسطس', 'Aug'), value: 31 },
    { label: t('سبتمبر', 'Sep'), value: 46 },
    { label: t('أكتوبر', 'Oct'), value: 52 },
    { label: t('نوفمبر', 'Nov'), value: 61, highlight: true },
  ]
  const aiOrgs = orgs.filter((o) => o.aiMinutesQuota > 0).sort((a, b) => b.aiMinutesUsed / b.aiMinutesQuota - a.aiMinutesUsed / a.aiMinutesQuota)
  const alerts = [
    ...state.reports.filter((r) => r.status === 'open' && r.severity === 'high').map((r) => ({ id: r.id, tone: 'err' as const, text: t(`بلاغ عالي الخطورة: ${tl(r.target)}`, `High-severity report: ${tl(r.target)}`), to: '/admin/support' })),
    ...pendingOrgs.map((o) => ({ id: o.id, tone: 'warn' as const, text: t(`${tl(o.name)} بانتظار التحقق`, `${tl(o.name)} awaiting verification`), to: '/admin/organizations' })),
    ...aiOrgs.filter((o) => o.aiMinutesUsed / o.aiMinutesQuota > 0.9).map((o) => ({ id: `ai-${o.id}`, tone: 'warn' as const, text: t(`${tl(o.name)} استهلكت أكثر من ٩٠٪ من دقائق الذكاء الاصطناعي`, `${tl(o.name)} used over 90% of AI minutes`), to: '/admin/plans' })),
    ...state.consentRequests.filter((c) => c.status === 'pending').slice(0, 2).map((c) => ({ id: c.id, tone: 'info' as const, text: t(`طلب موافقة معلق: ${tl(state.players.find((p) => p.id === c.playerId)?.name)}`, `Pending consent: ${tl(state.players.find((p) => p.id === c.playerId)?.name)}`), to: '/admin/safeguarding' })),
  ]
  const escalations = alerts.filter((a) => a.tone !== 'info').length + openTickets
  const top = alerts[0]

  // Escalation pipeline across tickets and content reports.
  const waiting = openTickets + openReports
  const stages: RailStage[] = [
    { id: 'reported', label: t('أُبلغ', 'Reported'), caption: t(`${n(state.tickets.length + state.reports.length)} عنصرًا`, `${state.tickets.length + state.reports.length} items`), state: 'done' },
    { id: 'triaged', label: t('فُرز', 'Triaged'), caption: t(`${n(waiting)} بانتظار الفرز`, `${waiting} awaiting triage`), state: waiting > 0 ? 'current' : 'done' },
    { id: 'actioned', label: t('اتُّخذ إجراء', 'Actioned'), caption: t(`${n(inProgress + actionedReports)} قيد المعالجة أو مُنفّذ`, `${inProgress + actionedReports} in progress or actioned`), state: waiting > 0 ? 'upcoming' : inProgress > 0 ? 'current' : 'done' },
    { id: 'resolved', label: t('حُلّ', 'Resolved'), caption: t(`${n(resolved)} مغلقًا`, `${resolved} closed`), state: waiting + inProgress > 0 ? 'upcoming' : 'done' },
  ]

  // Activity by role (audit entries) and by academy.
  const roleCounts = Object.entries(
    state.audit.reduce<Record<string, number>>((acc, a) => ((acc[a.role] = (acc[a.role] ?? 0) + 1), acc), {}),
  ).sort((a, b) => b[1] - a[1])
  const maxRole = Math.max(1, ...roleCounts.map(([, v]) => v))
  const byAcademy = academies.map((a) => ({ a, players: state.players.filter((p) => p.academyId === a.id).length, videos: state.videos.filter((v) => v.academyId === a.id && v.status === 'published').length }))

  return (
    <StageGate requiredRoles={['platform_admin', 'support']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={
            <span className="grid size-[72px] place-items-center rounded-[28%] border border-white/20 bg-gradient-to-br from-cyan/60 to-navy text-white shadow-[var(--shadow-pop)]" aria-hidden>
              <ShieldCheck className="size-8" />
            </span>
          }
          eyebrow={t('غرفة التحكم · منصة موهبينو', 'Mission Control · MOHIBINO platform')}
          title={escalations ? t(`${n(escalations)} عناصر تحتاج تصعيدًا أو قرارًا`, `${escalations} items need escalation or a decision`) : t('المنصة مستقرة — لا تصعيدات مفتوحة', 'Platform stable — no open escalations')}
          subtitle={t('صحة المنصة: التحقق من المنظمات، موافقات أولياء الأمور، الإشراف على المحتوى واستخدام الذكاء الاصطناعي.', 'Platform health: organization verification, guardian consent, content moderation and AI usage.')}
          objective={top ? { label: t('أولويتك الآن', 'Your priority now'), title: top.text, cta: <LinkButton to={top.to} size="sm" iconEnd={ArrowRight}>{t('افتح', 'Open')}</LinkButton> } : undefined}
          stats={[
            { label: t('المنظمات', 'Organizations'), value: n(orgs.length), hint: t(`${n(pendingOrgs.length)} بانتظار التحقق`, `${pendingOrgs.length} awaiting verification`) },
            { label: t('موافقة أولياء الأمور', 'Guardian consent'), value: `${n(consentPct)}%`, hint: t('من القاصرين لديهم ملف مسموح', 'of minors have an approved profile') },
            { label: t('بلاغات مفتوحة', 'Open reports'), value: n(openReports), hint: t('محتوى ينتظر قرار الإشراف', 'content awaiting a moderation decision') },
            { label: t('تذاكر مفتوحة', 'Open tickets'), value: n(openTickets + inProgress), hint: t('طلبات دعم من المنظمات', 'support requests from organizations') },
          ]}
          actions={
            <>
              <LinkButton to="/admin/organizations" size="sm" variant="outline-light" icon={Building2}>{t('التحقق', 'Verification')}</LinkButton>
              <LinkButton to="/admin/safeguarding" size="sm" variant="outline-light" icon={ScrollText}>{t('سجل التدقيق', 'Audit log')}</LinkButton>
              <LinkButton to="/admin/support" size="sm" variant="outline-light" icon={LifeBuoy}>{t('الدعم والإشراف', 'Support & moderation')}</LinkButton>
            </>
          }
        />

        <StageSection id="esc-h" kicker={t('مسار التصعيد', 'Escalation path')} title={t('من البلاغ إلى الحل', 'From report to resolution')} meaning={t('تذاكر الدعم وبلاغات المحتوى معًا. المرحلة الحالية هي حيث تتراكم العناصر.', 'Support tickets and content reports together. The current stage is where items are piling up.')} action={<LinkButton to="/admin/support" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('قائمة الإشراف', 'Moderation queue')}</LinkButton>}>
          <JourneyRail status={status} stages={stages} label={t('مسار التصعيد', 'Escalation path')} />
        </StageSection>

        <SigFrame status={status} empty={{ icon: ShieldCheck, title: t('لا توجد إشارات صحة بعد', 'No health signals yet'), body: t('تظهر الإشارات بعد انضمام أول أكاديمية وتسجيل أول موافقة.', 'Signals appear once the first academy joins and the first consent is recorded.') }}>
          <section aria-labelledby="health-h">
            <h2 id="health-h" className="mb-3 text-[17px] font-extrabold">{t('إشارات صحة المنصة', 'Platform health signals')}</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MeaningStat icon={BadgeCheck} tone="cyan" label={t('أكاديميات موثقة', 'Verified academies')} value={`${n(verified)}/${n(academies.length)}`} meaning={verified === academies.length ? t('كل الأكاديميات موثقة', 'Every academy is verified') : t('الأكاديميات غير الموثقة لا تظهر للكشافين', 'Unverified academies stay hidden from scouts')} />
              <MeaningStat icon={ShieldCheck} tone="emerald" label={t('موافقة الملف للقاصرين', 'Minor profile consent')} value={`${n(consentPct)}%`} meaning={t('بدون موافقة يبقى الملف خاصًا تمامًا', 'Without consent a profile stays fully private')} />
              <MeaningStat icon={Film} tone="gold" label={t('ملخصات منشورة', 'Published highlights')} value={n(published)} meaning={t('كلها مرّت بمراجعة مدرب وموافقة نشر', 'All passed coach review and publishing consent')} />
              <MeaningStat icon={Bot} tone={aiQuota && aiUsed / aiQuota > 0.8 ? 'warn' : 'sky'} label={t('دقائق الذكاء الاصطناعي', 'AI minutes')} value={`${n(aiUsed)}`} meaning={t(`من أصل ${n(aiQuota)} دقيقة مخصصة هذا الشهر`, `of ${n(aiQuota)} allocated minutes this month`)} />
            </div>
          </section>
        </SigFrame>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <StageSection id="verify-h" kicker={t('قائمة التحقق', 'Verification queue')} title={t('منظمات تنتظر التوثيق', 'Organizations awaiting verification')} meaning={t('لا تُفعّل أي منظمة قبل مراجعة السجل التجاري والترخيص وسياسة حماية القاصرين.', 'No organization goes live before its registration, licence and minor-safeguarding policy are reviewed.')} action={<LinkButton to="/admin/organizations" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('كل المنظمات', 'All organizations')}</LinkButton>}>
              <SigFrame status={status === 'ready' && !pendingOrgs.length ? 'empty' : status} empty={{ icon: BadgeCheck, title: t('لا طلبات تحقق معلقة', 'No pending verifications'), body: t('عندما تسجّل أكاديمية أو نادٍ جديد تظهر مستنداته هنا للمراجعة.', 'When a new academy or club registers, its documents appear here for review.') }}>
                <ul className="space-y-2">
                  {pendingOrgs.map((o) => (
                    <li key={o.id}>
                      <Link to="/admin/organizations" className="flex items-center gap-3 rounded-2xl border border-warning/40 bg-warning-soft p-3.5 hover:border-warning">
                        <Building2 className="size-5 shrink-0 text-warning-ink" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-extrabold">{tl(o.name)}</span>
                          <span className="block text-[12px] text-ink-2">{tl(o.city)} · {t('٣ مستندات مرفوعة', '3 documents uploaded')}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-ink-3 rtl:-scale-x-100" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>

            <StageSection id="growth-h" kicker={t('النمو', 'Growth')} title={t('تسجيلات المنظمات الشهرية', 'Monthly organization sign-ups')} meaning={t('بيانات تجريبية ثابتة — كل تسجيل يدخل قائمة التحقق أولًا.', 'Static demo data — every sign-up enters the verification queue first.')}>
              <SigFrame status={status}>
                <BarChart data={months} label={t('التسجيلات الشهرية', 'Monthly sign-ups')} />
              </SigFrame>
            </StageSection>

            <StageSection id="ai-h" kicker={t('الاستخدام', 'Usage')} title={t('استخدام الذكاء الاصطناعي حسب المنظمة', 'AI usage by organization')} meaning={t('المباراة الكاملة تستهلك نحو ٩٠ دقيقة معالجة.', 'A full match uses about 90 processing minutes.')} action={<LinkButton to="/admin/plans" size="sm" variant="secondary" iconEnd={ArrowRight}>{t('الباقات', 'Plans')}</LinkButton>}>
              <SigFrame status={status === 'ready' && !aiOrgs.length ? 'empty' : status} empty={{ icon: Bot, title: t('لا استخدام بعد', 'No usage yet'), body: t('يبدأ العدّ عند رفع أول مباراة للتحليل.', 'Counting starts when the first match is uploaded for analysis.') }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {aiOrgs.map((o) => {
                    const left = o.aiMinutesQuota - o.aiMinutesUsed
                    return <Meter key={o.id} label={tl(o.name)} value={o.aiMinutesUsed} max={o.aiMinutesQuota} caption={o.aiMinutesUsed / o.aiMinutesQuota > 0.9 ? t('قاربت على النفاد — اقترح الترقية', 'Nearly exhausted — suggest an upgrade') : t(`متبقٍ يكفي ~${n(Math.floor(left / 90))} مباريات`, `Enough left for ~${Math.floor(left / 90)} matches`)} />
                  })}
                </div>
              </SigFrame>
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-6" aria-label={t('التنبيهات والنشاط', 'Alerts and activity')}>
            <StageSection id="alerts-h" kicker={t('تنبيهات السلامة', 'Safety alerts')} title={t('ما يحتاج انتباهك', 'What needs your attention')}>
              <SigFrame status={status === 'ready' && !alerts.length ? 'empty' : status} empty={{ icon: AlertTriangle, title: t('لا تنبيهات', 'No alerts'), body: t('ستظهر هنا البلاغات عالية الخطورة وطلبات التحقق وتجاوز الحصص.', 'High-severity reports, verification requests and quota overruns appear here.') }}>
                <ul className="space-y-2">
                  {alerts.map((a) => (
                    <li key={a.id}>
                      <Link to={a.to} className="flex items-start gap-2.5 rounded-xl border border-line p-3 text-[13px] font-semibold hover:bg-surface-2">
                        {a.tone === 'err' ? <ShieldAlert className="mt-0.5 size-4 shrink-0 text-error-ink" aria-hidden /> : <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', a.tone === 'warn' ? 'bg-warning' : 'bg-cyan')} aria-hidden />}
                        <span className="min-w-0">{a.text}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>

            <StageSection id="consent-h" kicker={t('الموافقات', 'Consent')} title={t('صحة الموافقات', 'Consent health')} meaning={t('القاصرون بدون موافقة لا يظهرون للعامة أو الكشافين.', 'Minors without consent are hidden from the public and scouts.')} action={<Link to="/admin/safeguarding" className="text-[13px] font-bold text-cyan-ink hover:underline">{t('التفاصيل', 'Details')}</Link>}>
              <SigFrame status={status}>
                <div className="space-y-3">
                  {[
                    { label: t('موافقة الملف', 'Profile consent'), v: minors.filter((p) => p.consent.profile).length },
                    { label: t('موافقة النشر', 'Publishing consent'), v: minors.filter((p) => p.consent.publishing).length },
                    { label: t('الظهور للكشافين', 'Scout visibility'), v: minors.filter((p) => p.consent.scoutVisibility).length },
                  ].map((x) => <Meter key={x.label} label={x.label} value={x.v} max={minors.length || 1} />)}
                </div>
              </SigFrame>
            </StageSection>

            <StageSection id="activity-h" kicker={t('النشاط', 'Activity')} title={t('النشاط حسب الدور', 'Activity by role')} meaning={t('من سجل التدقيق — كل إجراء مسجّل.', 'From the audit log — every action is recorded.')}>
              <SigFrame status={status === 'ready' && !roleCounts.length ? 'empty' : status} empty={{ icon: Users, title: t('لا نشاط مسجّل', 'No recorded activity'), body: t('يظهر النشاط بعد أول تسجيل دخول أو موافقة.', 'Activity appears after the first sign-in or consent.') }}>
                <ul className="space-y-2.5">
                  {roleCounts.slice(0, 6).map(([role, v]) => (
                    <li key={role}>
                      <div className="flex justify-between text-[12.5px]"><span className="font-bold">{tl(ROLES[role as RoleId]?.label)}</span><span className="num text-ink-2">{n(v)}</span></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-inset"><div className="h-full rounded-full bg-cyan" style={{ width: `${(v / maxRole) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>

            <StageSection id="acad-h" kicker={t('الأكاديميات', 'Academies')} title={t('النشاط حسب الأكاديمية', 'Activity by academy')}>
              <SigFrame status={status}>
                <ul className="divide-y divide-line">
                  {byAcademy.map(({ a, players, videos }) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{tl(a.name)}</span>
                        <span className="block text-[11.5px] text-ink-3">{tl(a.city)} · {a.verified ? t('موثقة', 'Verified') : t('بانتظار التحقق', 'Pending')}</span>
                      </span>
                      <span className="shrink-0 text-end text-[11.5px] text-ink-2"><span className="num font-extrabold text-ink">{n(players)}</span> {t('لاعب', 'players')} · <span className="num font-extrabold text-ink">{n(videos)}</span> {t('ملخص', 'highlights')}</span>
                    </li>
                  ))}
                </ul>
              </SigFrame>
            </StageSection>
          </aside>
        </div>
      </div>
    </StageGate>
  )
}
