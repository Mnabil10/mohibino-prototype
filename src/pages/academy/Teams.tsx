import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, CalendarDays, Plus, Users } from 'lucide-react'
import { Breadcrumbs } from '../../components/layout/shell'
import { Badge, Button, Field, Input, LinkButton, Select } from '../../components/ui/primitives'
import { EmptyState, Modal, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, useSigStatus } from '../../components/signature/core'
import { teamHealth } from '../../lib/experience'
import { useI18n, l } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'

const AGE_GROUPS = ['U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'U18']

export default function TeamsPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const status = useSigStatus()
  const acadId = sel.currentAcademyId(state)
  const branches = state.branches.filter((b) => b.academyId === acadId)
  const [branch, setBranch] = useState('all')
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState(false)
  const [form, setForm] = useState({ nameAr: 'النخبة تحت ١٦', nameEn: 'Nokhba U16', ageGroup: 'U16', branchId: branches[0]?.id ?? '', coach: 'ك. ماجد سليمان', days: 'الأحد، الثلاثاء، الخميس' })

  const teams = state.teams.filter((x) => x.academyId === acadId && (branch === 'all' || x.branchId === branch))
  const count = (id: string) => state.players.filter((p) => p.teamId === id).length

  const submit = () => {
    if (!form.nameAr.trim()) {
      setErr(true)
      return
    }
    const id = actions.addTeam({
      academyId: acadId,
      name: l(form.nameAr, form.nameEn || form.nameAr),
      ageGroup: form.ageGroup,
      branchId: form.branchId || branches[0]?.id || '',
      coachName: l(form.coach, form.coach.replace('ك.', 'Coach')),
      season: '2026/27',
      trainingDays: l(form.days, form.days),
    })
    toast({ title: t('تم إنشاء الفريق', 'Team created'), body: form.nameAr })
    setOpen(false)
    navigate(`/academy/teams/${id}`)
  }

  const health = teamHealth(state, acadId)
  const hOf = (id: string) => health.find((h) => h.team.id === id)
  const allTeams = state.teams.filter((x) => x.academyId === acadId)
  const avgAttendance = health.length ? Math.round(health.reduce((sum, h) => sum + h.attendance, 0) / health.length) : 0
  const totalPlayers = allTeams.reduce((sum, tm) => sum + count(tm.id), 0)
  const lowest = [...health].sort((x, y) => x.attendance - y.attendance)[0]
  const newTeamBtn = <Button icon={Plus} onClick={() => setOpen(true)}>{t('فريق جديد', 'New team')}</Button>

  return (
    <>
      <StageGate requiredRoles={['academy_owner', 'ops_manager']}>
        <div className="space-y-6">
          <Breadcrumbs items={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفرق', 'Teams') }]} />
          <SpotlightHero
            compact
            status={status}
            eyebrow={t('الفرق · الموسم ٢٠٢٦/٢٧', 'Squads · season 2026/27')}
            title={t('الفرق', 'Teams')}
            subtitle={t('كل فئة سنية مسار تطوير له مدرب وجدول وأدلة فيديو.', 'Every age group is a development pathway with a coach, a schedule and video evidence.')}
            objective={lowest ? { label: t('يستحق انتباهك', 'Worth your attention'), title: t(`${lowest.team.name.ar}: حضور ${n(lowest.attendance)}٪ — الأقل بين الفرق`, `${lowest.team.name.en}: ${lowest.attendance}% attendance — lowest of all squads`), cta: <LinkButton to={`/academy/teams/${lowest.team.id}`} size="sm" variant="outline-light" iconEnd={ArrowRight}>{t('افتح الفريق', 'Open squad')}</LinkButton> } : undefined}
            stats={[
              { label: t('الفرق', 'Squads'), value: n(allTeams.length), hint: t(`في ${n(branches.length)} فروع`, `across ${branches.length} branches`) },
              { label: t('اللاعبون', 'Players'), value: n(totalPlayers), hint: t('في كل الفئات', 'across all age groups') },
              { label: t('متوسط الحضور', 'Avg attendance'), value: `${n(avgAttendance)}%`, hint: t('آخر ٤ أسابيع', 'last 4 weeks') },
            ]}
            actions={newTeamBtn}
          />

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full max-w-xs">
              <Field label={t('تصفية حسب الفرع', 'Filter by branch')} htmlFor="branch-filter">
                <Select id="branch-filter" value={branch} onChange={(e) => setBranch(e.target.value)} options={[{ value: 'all', label: t('كل الفروع', 'All branches') }, ...branches.map((b) => ({ value: b.id, label: tl(b.name) }))]} />
              </Field>
            </div>
            <p className="text-[12.5px] text-ink-2">{t('الحضور والاستمرارية يقيسان صحة البرنامج، لا النتائج وحدها.', 'Attendance and retention measure programme health — not results alone.')}</p>
          </div>

          <SigFrame status={status} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-48 rounded-[var(--radius-card)]" />)}</div>} empty={{ icon: Users, title: t('لا توجد فرق بعد', 'No teams yet'), body: t('أنشئ أول فريق لتبدأ بدعوة اللاعبين وأسرهم.', 'Create your first team to start inviting players and their families.'), action: newTeamBtn }}>
            {teams.length === 0 ? (
              <div className="panel"><EmptyState icon={Users} title={t('لا توجد فرق في هذا الفرع', 'No teams in this branch')} body={t('أنشئ فريقًا لهذا الفرع أو اختر فرعًا آخر.', 'Create a squad for this branch or pick another branch.')} action={newTeamBtn} /></div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {teams.map((tm) => {
                  const h = hOf(tm.id)
                  const players = count(tm.id)
                  return (
                    <li key={tm.id}>
                      <button type="button" onClick={() => navigate(`/academy/teams/${tm.id}`)} className="panel block h-full w-full p-5 text-start transition-[transform,border-color] hover:-translate-y-0.5 hover:border-line-strong">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-[17px] font-extrabold">{tl(tm.name)}</h2>
                            <p className="text-[13px] text-ink-2">{tl(tm.coachName)}</p>
                          </div>
                          <Badge tone="navy">{tm.ageGroup}</Badge>
                        </div>
                        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-xl bg-inset px-2 py-2"><dt className="text-[11px] font-bold text-ink-3">{t('لاعبون', 'Players')}</dt><dd className="text-[16px] font-black num">{n(players)}</dd></div>
                          <div className="rounded-xl bg-inset px-2 py-2"><dt className="text-[11px] font-bold text-ink-3">{t('حضور', 'Attend.')}</dt><dd className="text-[16px] font-black num">{n(h?.attendance ?? 0)}%</dd></div>
                          <div className="rounded-xl bg-inset px-2 py-2"><dt className="text-[11px] font-bold text-ink-3">{t('موافقات', 'Consent')}</dt><dd className="text-[16px] font-black num">{n(h?.consented ?? 0)}/{n(players)}</dd></div>
                        </dl>
                        <p className="mt-3 flex items-center justify-between gap-2 text-[12.5px] text-ink-2">
                          <span className="flex min-w-0 items-center gap-1"><CalendarDays className="size-4 shrink-0" aria-hidden /> <span className="truncate">{tl(tm.trainingDays)} · {tl(state.branches.find((b) => b.id === tm.branchId)?.name)}</span></span>
                          <bdi dir="ltr" className="num shrink-0 font-bold" aria-label={t('السجل', 'Record')}>
                            <span className="text-success-ink">{tm.record.w}</span>-<span>{tm.record.d}</span>-<span className="text-error-ink">{tm.record.l}</span>
                          </bdi>
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </SigFrame>
        </div>
      </StageGate>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('إنشاء فريق جديد', 'Create a new team')}
        description={t('يمكنك دعوة اللاعبين مباشرة بعد إنشاء الفريق.', 'You can invite players right after creating the team.')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={submit}>{t('إنشاء الفريق', 'Create team')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('اسم الفريق (عربي)', 'Team name (Arabic)')} htmlFor="tm-ar" required error={err ? t('الاسم مطلوب', 'Name is required') : undefined}>
            <Input id="tm-ar" value={form.nameAr} aria-invalid={err} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </Field>
          <Field label={t('اسم الفريق (إنجليزي)', 'Team name (English)')} htmlFor="tm-en">
            <Input id="tm-en" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </Field>
          <Field label={t('الفئة العمرية', 'Age group')} htmlFor="tm-age">
            <Select id="tm-age" value={form.ageGroup} onChange={(e) => setForm({ ...form, ageGroup: e.target.value })} options={AGE_GROUPS.map((a) => ({ value: a, label: a }))} />
          </Field>
          <Field label={t('الفرع', 'Branch')} htmlFor="tm-br">
            <Select id="tm-br" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} options={branches.map((b) => ({ value: b.id, label: tl(b.name) }))} />
          </Field>
          <Field label={t('المدرب', 'Coach')} htmlFor="tm-coach">
            <Select id="tm-coach" value={form.coach} onChange={(e) => setForm({ ...form, coach: e.target.value })} options={[{ value: 'ك. ماجد سليمان', label: t('ك. ماجد سليمان', 'Coach Maged Soliman') }, { value: 'ك. عادل فوزي', label: t('ك. عادل فوزي', 'Coach Adel Fawzy') }]} />
          </Field>
          <Field label={t('أيام التدريب', 'Training days')} htmlFor="tm-days">
            <Input id="tm-days" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </>
  )
}
