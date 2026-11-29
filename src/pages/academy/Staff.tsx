import { useState } from 'react'
import { Check, Minus, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Avatar, Badge, Button, Card, CardHeader, Field, IconButton, Input, Select } from '../../components/ui/primitives'
import { ConfirmDialog, EmptyState, Modal, ScreenState, useToast } from '../../components/ui/feedback'
import { DataTable } from '../../components/ui/data'
import { useI18n, l } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'
import { ROLES, type RoleId } from '../../lib/roles'
import type { StaffMember } from '../../lib/types'

const STAFF_ROLES: RoleId[] = ['academy_owner', 'ops_manager', 'coach', 'media_manager']

export default function StaffPage() {
  const { state, actions } = useStore()
  const { t, tl, d } = useI18n()
  const toast = useToast()
  const acadId = sel.currentAcademyId(state)
  const staff = state.staff.filter((m) => m.academyId === acadId)
  const teams = state.teams.filter((x) => x.academyId === acadId)
  const [open, setOpen] = useState(false)
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', role: 'coach' as RoleId, team: '' })
  const [err, setErr] = useState<Record<string, boolean>>({})
  const canEdit = state.role === 'academy_owner'

  const roleOptions = STAFF_ROLES.map((r) => ({ value: r, label: tl(ROLES[r].label) }))

  const capabilities: { label: string; roles: RoleId[] }[] = [
    { label: t('إدارة الأكاديمية والفروع', 'Manage academy & branches'), roles: ['academy_owner'] },
    { label: t('إدارة الفرق واللاعبين', 'Manage teams & players'), roles: ['academy_owner', 'ops_manager'] },
    { label: t('إرسال دعوات لأولياء الأمور', 'Send guardian invitations'), roles: ['academy_owner', 'ops_manager'] },
    { label: t('تقييم اللاعبين وملاحظات فنية', 'Assess players & technical notes'), roles: ['academy_owner', 'coach'] },
    { label: t('مراجعة مقاطع الذكاء الاصطناعي', 'Review AI clips'), roles: ['academy_owner', 'coach'] },
    { label: t('رفع الفيديو وبناء الملخصات', 'Upload video & build highlights'), roles: ['academy_owner', 'media_manager'] },
    { label: t('النشر على يوتيوب', 'Publish to YouTube'), roles: ['academy_owner', 'media_manager'] },
    { label: t('الموافقة على طلبات التواصل', 'Approve contact requests'), roles: ['academy_owner', 'ops_manager'] },
    { label: t('إدارة الطاقم والصلاحيات', 'Manage staff & permissions'), roles: ['academy_owner'] },
  ]

  const submit = () => {
    const e = { name: !form.name.trim(), email: !/^\S+@\S+\.\S+$/.test(form.email) }
    setErr(e)
    if (e.name || e.email) return
    const [user, domain] = form.email.split('@')
    actions.inviteStaff({ academyId: acadId, name: l(form.name, form.name), role: form.role, emailMasked: `${user.charAt(0)}•••@${domain}`, teams: form.team ? [form.team] : [] })
    toast({ title: t('أُرسلت دعوة الانضمام للطاقم', 'Staff invitation sent'), body: `${form.name} · ${tl(ROLES[form.role].label)}` })
    setOpen(false)
    setForm({ name: '', email: '', role: 'coach', team: '' })
  }

  const removing = staff.find((m) => m.id === removeId)

  return (
    <>
      <PageHeader
        title={t('الطاقم والأدوار والصلاحيات', 'Staff, roles & permissions')}
        subtitle={t('تحكّم بمن يستطيع الوصول إلى بيانات اللاعبين ونشر المحتوى.', 'Control who can access player data and publish content.')}
        crumbs={[{ label: t('الأكاديمية', 'Academy'), to: '/academy' }, { label: t('الطاقم', 'Staff') }]}
        actions={<Button icon={UserPlus} onClick={() => (canEdit ? setOpen(true) : toast({ title: t('صلاحية المالك فقط', 'Owner permission required'), body: t('بدّل إلى دور مالك الأكاديمية لدعوة الطاقم.', 'Switch to the Academy Owner role to invite staff.'), tone: 'warn' }))}>{t('دعوة عضو', 'Invite member')}</Button>}
      />
      <ScreenState requiredRoles={['academy_owner']} empty={<EmptyState icon={Users} title={t('لا يوجد أعضاء طاقم', 'No staff members')} />}>
        {!canEdit && (
          <p className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-[13.5px] text-warning-ink">{t('أنت تشاهد الصفحة بصلاحية القراءة فقط. تعديل الأدوار متاح لمالك الأكاديمية.', 'You are viewing in read-only mode. Changing roles is available to the academy owner.')}</p>
        )}
        <Card>
          <CardHeader icon={Users} title={t('أعضاء الطاقم', 'Staff members')} subtitle={t(`${staff.length} أعضاء`, `${staff.length} members`)} />
          <DataTable<StaffMember>
            caption={t('أعضاء الطاقم', 'Staff members')}
            rows={staff}
            rowKey={(r) => r.id}
            mobileTitle={(r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={(r.id.length * 53) % 360} size={34} /><b>{tl(r.name)}</b></span>}
            columns={[
              { key: 'n', header: t('الاسم', 'Name'), mobileHidden: true, render: (r) => <span className="flex items-center gap-2"><Avatar name={r.name.en} hue={(r.id.length * 53) % 360} size={34} /><span><b className="block">{tl(r.name)}</b><span dir="ltr" className="text-[12px] text-ink-2">{r.emailMasked}</span></span></span> },
              {
                key: 'r', header: t('الدور', 'Role'), render: (r) => (
                  <Select
                    aria-label={t(`دور ${tl(r.name)}`, `Role of ${tl(r.name)}`)}
                    className="h-9 min-w-40"
                    value={r.role}
                    disabled={!canEdit || r.role === 'academy_owner'}
                    onChange={(e) => { actions.updateStaffRole(r.id, e.target.value as RoleId); toast({ title: t('تم تحديث الدور', 'Role updated'), body: tl(r.name) }) }}
                    options={roleOptions}
                  />
                ),
              },
              { key: 't', header: t('الفرق', 'Teams'), render: (r) => r.teams.length ? r.teams.map((id) => tl(sel.team(state, id)?.name)).join('، ') : '—' },
              { key: 's', header: t('الحالة', 'Status'), render: (r) => <Badge tone={r.status === 'active' ? 'ok' : 'warn'} dot>{r.status === 'active' ? t('نشط', 'Active') : t('بانتظار القبول', 'Invited')}</Badge> },
              { key: 'a', header: t('آخر نشاط', 'Last active'), render: (r) => d(r.lastActive) },
              {
                key: 'x', header: <span className="sr-only">{t('إجراءات', 'Actions')}</span>, render: (r) => r.role === 'academy_owner' ? null : (
                  <IconButton label={t(`إزالة ${tl(r.name)}`, `Remove ${tl(r.name)}`)} icon={Trash2} size="sm" disabled={!canEdit} onClick={() => setRemoveId(r.id)} />
                ),
              },
            ]}
          />
        </Card>

        <Card className="mt-6">
          <CardHeader icon={ShieldCheck} title={t('مصفوفة الصلاحيات', 'Permissions matrix')} subtitle={t('صلاحيات افتراضية لكل دور (للعرض)', 'Default capabilities per role (reference)')} />
          <div className="overflow-x-auto scrollbar-thin px-2 pb-4">
            <table className="w-full min-w-[620px] text-[13.5px]">
              <caption className="sr-only">{t('مصفوفة الصلاحيات', 'Permissions matrix')}</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="px-3 py-2.5 text-start text-[12px] font-bold text-ink-2">{t('الصلاحية', 'Capability')}</th>
                  {STAFF_ROLES.map((r) => <th key={r} scope="col" className="px-3 py-2.5 text-center text-[12px] font-bold text-ink-2">{tl(ROLES[r].label)}</th>)}
                </tr>
              </thead>
              <tbody>
                {capabilities.map((c) => (
                  <tr key={c.label} className="border-b border-line/60 last:border-0">
                    <th scope="row" className="px-3 py-2.5 text-start font-semibold">{c.label}</th>
                    {STAFF_ROLES.map((r) => (
                      <td key={r} className="px-3 py-2.5 text-center">
                        {c.roles.includes(r) ? (
                          <span className="inline-grid size-6 place-items-center rounded-full bg-emerald-soft text-emerald-ink"><Check className="size-4" strokeWidth={3} aria-label={t('مسموح', 'Allowed')} /></span>
                        ) : (
                          <Minus className="mx-auto size-4 text-line" aria-label={t('غير مسموح', 'Not allowed')} />
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </ScreenState>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('دعوة عضو للطاقم', 'Invite a staff member')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t('إلغاء', 'Cancel')}</Button>
            <Button onClick={submit}>{t('إرسال الدعوة', 'Send invitation')}</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('الاسم الكامل', 'Full name')} htmlFor="st-n" required error={err.name ? t('مطلوب', 'Required') : undefined}>
            <Input id="st-n" aria-invalid={err.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label={t('البريد الإلكتروني', 'Email')} htmlFor="st-e" required error={err.email ? t('بريد غير صالح', 'Invalid email') : undefined}>
            <Input id="st-e" type="email" dir="ltr" aria-invalid={err.email} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@academy.example" />
          </Field>
          <Field label={t('الدور', 'Role')} htmlFor="st-r">
            <Select id="st-r" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as RoleId })} options={roleOptions.filter((o) => o.value !== 'academy_owner')} />
          </Field>
          <Field label={t('الفريق (اختياري)', 'Team (optional)')} htmlFor="st-t">
            <Select id="st-t" value={form.team} onChange={(e) => setForm({ ...form, team: e.target.value })} options={[{ value: '', label: t('بدون', 'None') }, ...teams.map((x) => ({ value: x.id, label: tl(x.name) }))]} />
          </Field>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoveId(null)}
        onConfirm={() => {
          if (removing) {
            actions.removeStaff(removing.id)
            toast({ title: t('تمت إزالة العضو', 'Member removed'), body: tl(removing.name) })
          }
        }}
        title={t('إزالة عضو الطاقم؟', 'Remove staff member?')}
        body={t(`سيفقد ${tl(removing?.name)} الوصول إلى بيانات الأكاديمية فورًا.`, `${tl(removing?.name)} will immediately lose access to academy data.`)}
        confirmLabel={t('إزالة', 'Remove')}
        tone="danger"
      />
    </>
  )
}
