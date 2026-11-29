import { useState } from 'react'
import { useNavigate } from 'react-router'
import { CalendarDays, Plus, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, Field, Input, Select } from '../../components/ui/primitives'
import { EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { useI18n, l } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import type { Team } from '../../lib/types'

const AGE_GROUPS = ['U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'U18']

export default function TeamsPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const acadId = sel.currentAcademyId(state)
  const branches = state.branches.filter((b) => b.academyId === acadId)
  const [branch, setBranch] = useState('all')
  const [open, setOpen] = useState(false)
  const [err, setErr] = useState(false)
  const [form, setForm] = useState({ nameAr: 'النخبة تحت ١٦', nameEn: 'Nokhba U16', ageGroup: 'U16', branchId: branches[0]?.id ?? '', coach: 'ك. ماجد الشهري', days: 'الأحد، الثلاثاء، الخميس' })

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

  return (
    <>
      <PageHeader
        title={t('الفرق', 'Teams')}
        subtitle={t('فرق الفئات السنية للموسم ٢٠٢٦/٢٧.', 'Age-group squads for the 2026/27 season.')}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفرق', 'Teams') }]}
        actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t('فريق جديد', 'New team')}</Button>}
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']} empty={<EmptyState icon={Users} title={t('لا توجد فرق بعد', 'No teams yet')} body={t('أنشئ أول فريق لتبدأ بدعوة اللاعبين.', 'Create your first team to start inviting players.')} action={<Button icon={Plus} onClick={() => setOpen(true)}>{t('فريق جديد', 'New team')}</Button>} />}>
        <div className="mb-4 max-w-xs">
          <Field label={t('تصفية حسب الفرع', 'Filter by branch')} htmlFor="branch-filter">
            <Select id="branch-filter" value={branch} onChange={(e) => setBranch(e.target.value)} options={[{ value: 'all', label: t('كل الفروع', 'All branches') }, ...branches.map((b) => ({ value: b.id, label: tl(b.name) }))]} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {teams.map((tm) => (
            <Card key={tm.id} as="article" className="p-5">
              <button type="button" onClick={() => navigate(`/academy/teams/${tm.id}`)} className="block w-full text-start">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[17px] font-extrabold">{tl(tm.name)}</h2>
                    <p className="text-[13px] text-ink-2">{tl(tm.coachName)}</p>
                  </div>
                  <Badge tone="navy">{tm.ageGroup}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-4 text-[13px]">
                  <span className="flex items-center gap-1"><Users className="size-4 text-ink-2" aria-hidden /> <b className="num">{n(count(tm.id))}</b> {t('لاعب', 'players')}</span>
                  <span className="num font-bold" aria-label={t('السجل', 'Record')}>
                    <span className="text-success">{tm.record.w}{t('ف', 'W')}</span> · <span className="text-ink-2">{tm.record.d}{t('ت', 'D')}</span> · <span className="text-error">{tm.record.l}{t('خ', 'L')}</span>
                  </span>
                </div>
                <p className="mt-3 flex items-center gap-1 text-[12.5px] text-ink-2"><CalendarDays className="size-4" aria-hidden /> {tl(tm.trainingDays)} · {tl(state.branches.find((b) => b.id === tm.branchId)?.name)}</p>
              </button>
            </Card>
          ))}
        </div>
        {teams.length === 0 && <Card className="mt-4"><EmptyState icon={Users} title={t('لا توجد فرق في هذا الفرع', 'No teams in this branch')} /></Card>}

        <Card className="mt-6">
          <DataTable<Team>
            caption={t('جدول الفرق', 'Teams table')}
            rows={teams}
            rowKey={(r) => r.id}
            onRowClick={(r) => navigate(`/academy/teams/${r.id}`)}
            mobileTitle={(r) => <p className="font-extrabold">{tl(r.name)}</p>}
            columns={[
              { key: 'name', header: t('الفريق', 'Team'), render: (r) => <b>{tl(r.name)}</b>, mobileHidden: true },
              { key: 'age', header: t('الفئة', 'Age group'), render: (r) => r.ageGroup },
              { key: 'coach', header: t('المدرب', 'Coach'), render: (r) => tl(r.coachName) },
              { key: 'players', header: t('اللاعبون', 'Players'), render: (r) => <span className="num">{count(r.id)}</span> },
              { key: 'record', header: t('ف/ت/خ', 'W/D/L'), render: (r) => <span className="num">{r.record.w}/{r.record.d}/{r.record.l}</span> },
              { key: 'season', header: t('الموسم', 'Season'), render: (r) => <span className="num">{r.season}</span> },
            ]}
          />
        </Card>
      </ScreenState>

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
            <Select id="tm-coach" value={form.coach} onChange={(e) => setForm({ ...form, coach: e.target.value })} options={[{ value: 'ك. ماجد الشهري', label: t('ك. ماجد الشهري', 'Coach Majed Al-Shehri') }, { value: 'ك. عادل الحربي', label: t('ك. عادل الحربي', 'Coach Adel Al-Harbi') }]} />
          </Field>
          <Field label={t('أيام التدريب', 'Training days')} htmlFor="tm-days">
            <Input id="tm-days" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </>
  )
}
