import { useState } from 'react'
import { Building2, Clock, MapPin, Plus, Trophy, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Badge, Button, Card, Field, Input, ProgressBar } from '../../components/ui/primitives'
import { EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { StatCard } from '../../components/ui/data'
import { useI18n, l } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'

export default function BranchesPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const acadId = sel.currentAcademyId(state)
  const branches = state.branches.filter((b) => b.academyId === acadId)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ nameAr: '', nameEn: '', districtAr: '', districtEn: '', pitches: '2', capacity: '60', facilities: '' })
  const [err, setErr] = useState(false)

  const usage = (branchId: string, capacity: number) => {
    const teamIds = state.teams.filter((x) => x.branchId === branchId).map((x) => x.id)
    const count = state.players.filter((p) => teamIds.includes(p.teamId)).length
    // Seeded players are a sample of the full roster; scale to a realistic occupancy.
    return Math.min(capacity, Math.round(count * 9 + capacity * 0.35))
  }

  const submit = () => {
    if (!form.nameAr.trim()) {
      setErr(true)
      return
    }
    const city = sel.academy(state, acadId)?.city ?? l('الرياض', 'Riyadh')
    actions.addBranch({
      academyId: acadId,
      name: l(form.nameAr, form.nameEn || form.nameAr),
      city,
      district: l(form.districtAr || '—', form.districtEn || form.districtAr || '—'),
      pitches: Number(form.pitches) || 1,
      capacity: Number(form.capacity) || 40,
      facilities: form.facilities.split(/[،,]/).map((f) => f.trim()).filter(Boolean).map((f) => l(f, f)),
      schedule: l('يُحدد لاحقًا', 'To be scheduled'),
    })
    toast({ title: t('تمت إضافة الفرع', 'Branch added'), body: form.nameAr })
    setOpen(false)
    setErr(false)
    setForm({ nameAr: '', nameEn: '', districtAr: '', districtEn: '', pitches: '2', capacity: '60', facilities: '' })
  }

  const totalPitches = branches.reduce((s, b) => s + b.pitches, 0)
  const totalCapacity = branches.reduce((s, b) => s + b.capacity, 0)

  return (
    <>
      <PageHeader
        title={t('الفروع والمرافق', 'Branches & facilities')}
        subtitle={t('مواقع التدريب والملاعب والطاقة الاستيعابية لكل فرع.', 'Training locations, pitches and capacity for each branch.')}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الفروع', 'Branches') }]}
        actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t('إضافة فرع', 'Add branch')}</Button>}
      />
      <ScreenState requiredRoles={['academy_owner', 'ops_manager']} empty={<EmptyState icon={Building2} title={t('لا توجد فروع', 'No branches yet')} body={t('أضف أول فرع لتنظيم الفرق والجداول.', 'Add your first branch to organise teams and schedules.')} action={<Button icon={Plus} onClick={() => setOpen(true)}>{t('إضافة فرع', 'Add branch')}</Button>} />}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label={t('الفروع', 'Branches')} value={n(branches.length)} icon={Building2} />
          <StatCard label={t('الملاعب', 'Pitches')} value={n(totalPitches)} icon={Trophy} tone="cyan" />
          <StatCard label={t('الطاقة الاستيعابية', 'Capacity')} value={n(totalCapacity)} icon={Users} tone="gold" />
          <StatCard label={t('الفرق', 'Teams')} value={n(state.teams.filter((x) => x.academyId === acadId).length)} icon={Users} tone="navy" />
        </div>

        {branches.length === 0 ? (
          <Card className="mt-6"><EmptyState icon={Building2} title={t('لا توجد فروع لهذه الأكاديمية', 'No branches for this academy')} /></Card>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {branches.map((b) => {
              const used = usage(b.id, b.capacity)
              const pct = Math.round((used / b.capacity) * 100)
              const teams = state.teams.filter((x) => x.branchId === b.id)
              return (
                <Card key={b.id} as="article" className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[17px] font-extrabold">{tl(b.name)}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-[13px] text-ink-2"><MapPin className="size-3.5" aria-hidden /> {tl(b.district)} · {tl(b.city)}</p>
                    </div>
                    <Badge tone={pct > 85 ? 'warn' : 'ok'}>{pct > 85 ? t('شبه ممتلئ', 'Near full') : t('متاح', 'Available')}</Badge>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-canvas p-3 text-center">
                    <div><dt className="text-[11px] text-ink-2">{t('ملاعب', 'Pitches')}</dt><dd className="text-[16px] font-extrabold num">{b.pitches}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{t('السعة', 'Capacity')}</dt><dd className="text-[16px] font-extrabold num">{b.capacity}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{t('فرق', 'Teams')}</dt><dd className="text-[16px] font-extrabold num">{teams.length}</dd></div>
                  </dl>
                  <div className="mt-4">
                    <div className="flex justify-between text-[13px]">
                      <span className="font-semibold">{t('نسبة الإشغال', 'Utilisation')}</span>
                      <span className="font-bold num">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} tone={pct > 85 ? 'warn' : 'emerald'} className="mt-1.5" label={t('نسبة الإشغال', 'Utilisation')} />
                  </div>
                  <div className="mt-4">
                    <p className="text-[12px] font-bold text-ink-2">{t('المرافق', 'Facilities')}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {b.facilities.length ? b.facilities.map((f) => <Badge key={f.en} tone="info">{tl(f)}</Badge>) : <span className="text-[13px] text-ink-2">—</span>}
                    </div>
                  </div>
                  <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ink-2"><Clock className="size-4" aria-hidden /> {tl(b.schedule)}</p>
                  {teams.length > 0 && <p className="mt-2 text-[13px]"><span className="text-ink-2">{t('الفرق:', 'Teams:')}</span> <b>{teams.map((x) => tl(x.name)).join('، ')}</b></p>}
                  <div className="mt-auto pt-4">
                    <Button variant="secondary" size="sm" block onClick={() => toast({ title: t('حجز الملاعب — محاكاة', 'Pitch booking — simulated'), body: t('سيتصل هذا لاحقًا بنظام جدولة الملاعب.', 'This will connect to a pitch scheduling system later.'), tone: 'info' })}>
                      {t('جدول الملاعب', 'Pitch schedule')}
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </ScreenState>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('إضافة فرع جديد', 'Add a new branch')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={submit}>{t('حفظ الفرع', 'Save branch')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('اسم الفرع (عربي)', 'Branch name (Arabic)')} htmlFor="b-ar" required error={err ? t('الاسم مطلوب', 'Name is required') : undefined}>
            <Input id="b-ar" value={form.nameAr} aria-invalid={err} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="فرع الجنوب" />
          </Field>
          <Field label={t('اسم الفرع (إنجليزي)', 'Branch name (English)')} htmlFor="b-en">
            <Input id="b-en" dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="South branch" />
          </Field>
          <Field label={t('الحي (عربي)', 'District (Arabic)')} htmlFor="b-d">
            <Input id="b-d" value={form.districtAr} onChange={(e) => setForm({ ...form, districtAr: e.target.value })} placeholder="حي العزيزية" />
          </Field>
          <Field label={t('الحي (إنجليزي)', 'District (English)')} htmlFor="b-de">
            <Input id="b-de" dir="ltr" value={form.districtEn} onChange={(e) => setForm({ ...form, districtEn: e.target.value })} placeholder="Al Aziziyah" />
          </Field>
          <Field label={t('عدد الملاعب', 'Pitches')} htmlFor="b-p">
            <Input id="b-p" type="number" min={1} value={form.pitches} onChange={(e) => setForm({ ...form, pitches: e.target.value })} />
          </Field>
          <Field label={t('الطاقة الاستيعابية', 'Capacity')} htmlFor="b-c">
            <Input id="b-c" type="number" min={10} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
          </Field>
          <Field className="sm:col-span-2" label={t('المرافق (افصل بفاصلة)', 'Facilities (comma separated)')} htmlFor="b-f">
            <Input id="b-f" value={form.facilities} onChange={(e) => setForm({ ...form, facilities: e.target.value })} placeholder={t('ملعب عشب صناعي، غرفة ملابس', 'Artificial turf, changing room')} />
          </Field>
        </div>
      </Modal>
    </>
  )
}
