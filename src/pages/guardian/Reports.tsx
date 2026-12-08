import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowRight, CheckCircle2, FileText, Mail } from 'lucide-react'
import { Avatar, Badge, LinkButton, cn } from '../../components/ui/primitives'
import { EmptyState } from '../../components/ui/feedback'
import { SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { MonthlyReport } from '../../components/signature/report'
import { useI18n } from '../../lib/i18n'
import { monthLabel } from '../../lib/month'
import { sel, useStore } from '../../lib/store'

/** The family's monthly reports from the coach — what the academy sells to families so they renew. */
export default function GuardianReportsPage() {
  const { reportId } = useParams()
  const { state, actions } = useStore()
  const { t, tl, n, d } = useI18n()
  const status = useSigStatus()
  const children = sel.myChildren(state)
  const ids = new Set(children.map((c) => c.id))
  const reports = state.familyReports.filter((r) => ids.has(r.playerId)).sort((a, b) => b.month.localeCompare(a.month) || b.sentAt.localeCompare(a.sentAt))
  const current = reportId ? reports.find((r) => r.id === reportId) : reports[0]
  const child = current ? sel.player(state, current.playerId) : undefined
  const unread = reports.filter((r) => !r.readAt).length

  useEffect(() => {
    if (current && !current.readAt) actions.markReportRead(current.id)
  }, [current, actions])

  if (reportId && !current)
    return (
      <StageGate requiredRoles={['guardian']}>
        <div className="space-y-6">
          <SpotlightHero compact status={status} eyebrow={t('التقارير الشهرية', 'Monthly reports')} title={t('التقرير غير متاح', 'Report unavailable')} />
          <div className="panel">
            <EmptyState icon={FileText} title={t('لم نجد هذا التقرير', 'We couldn’t find this report')} body={t('ربما حُذف بعد سحب موافقة الملف، أو أُعيد ضبط بيانات العرض.', 'It may have been deleted after profile consent was withdrawn, or the demo data was reset.')} action={<LinkButton to="/guardian/reports" iconEnd={ArrowRight}>{t('كل التقارير', 'All reports')}</LinkButton>} />
          </div>
        </div>
      </StageGate>
    )

  return (
    <StageGate requiredRoles={['guardian']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('التقارير الشهرية', 'Monthly reports')}
          title={current && child ? t(`تقرير ${monthLabel(current.month).ar} — ${child.name.ar}`, `${monthLabel(current.month).en} report — ${child.name.en}`) : t('تقارير المدرب الشهرية', 'The coach’s monthly reports')}
          subtitle={t('كل شهر يرسل المدرب ما تعلّمه ابنك: لقطاته من المباريات، تمارين البيت، وملاحظته — خاص بكم.', 'Every month the coach sends what your child learned: match clips, home drills and the coach’s note — private to you.')}
          stats={[
            { label: t('تقارير وصلت', 'Reports received'), value: n(reports.length), hint: t('لكل أبنائك', 'across your children') },
            { label: t('غير مقروءة', 'Unread'), value: n(unread), hint: unread ? t('تنتظرك', 'waiting for you') : t('قرأت كل شيء', 'all read') },
          ]}
        />

        {reports.length === 0 ? (
          <div className="panel">
            <EmptyState icon={Mail} title={t('لا تقارير بعد', 'No reports yet')} body={t('في آخر كل شهر يرسل المدرب تقريرًا عن تقدّم ابنك، ويصلك إشعار هنا.', 'At the end of each month the coach sends a report on your child’s progress, and you get a notification here.')} action={<LinkButton to="/guardian" iconEnd={ArrowRight}>{t('مركز الأسرة', 'Family centre')}</LinkButton>} />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            {current && child && (
              <StageSection id="report-h" kicker={tl(child.name)} title={t(`ماذا حدث في ${monthLabel(current.month).ar}`, `What happened in ${monthLabel(current.month).en}`)} meaning={t(`من ${current.sentBy.ar} · ${d(current.sentAt.slice(0, 10))}`, `From ${current.sentBy.en} · ${d(current.sentAt.slice(0, 10))}`)}>
                <MonthlyReport playerId={child.id} month={current.month} report={current} />
              </StageSection>
            )}
            <aside aria-labelledby="all-reports-h" className="panel h-fit p-4">
              <h2 id="all-reports-h" className="mb-3 text-[15px] font-extrabold">{t('كل التقارير', 'All reports')}</h2>
              <ul className="space-y-2">
                {reports.map((r) => {
                  const p = sel.player(state, r.playerId)
                  const active = r.id === current?.id
                  return (
                    <li key={r.id}>
                      <Link to={`/guardian/reports/${r.id}`} aria-current={active ? 'page' : undefined} className={cn('flex min-h-11 items-center gap-3 rounded-xl border p-3', active ? 'border-emerald/50 bg-emerald-soft' : 'border-line hover:bg-surface-2')}>
                        {p && <Avatar name={p.name.en} hue={p.hue} size={32} />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold">{tl(monthLabel(r.month))} · {tl(p?.name)}</span>
                          <span className="block text-[12px] text-ink-2">{tl(r.sentBy)}</span>
                        </span>
                        {r.readAt ? <CheckCircle2 className="size-4 text-emerald-ink" aria-label={t('مقروء', 'Read')} /> : <Badge tone="gold">{t('جديد', 'New')}</Badge>}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </aside>
          </div>
        )}
      </div>
    </StageGate>
  )
}
