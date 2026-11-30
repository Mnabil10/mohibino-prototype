import { useState, type FormEvent } from 'react'
import { Lock, Save, UserCircle } from 'lucide-react'
import { PageHeader } from '../../components/layout/shell'
import { Button, Card, CardHeader, Chip, Field, Input, RadioGroup, Select, Textarea } from '../../components/ui/primitives'
import { Callout, EmptyState, ScreenState, useToast } from '../../components/ui/feedback'
import { KeyValue, PlayerCard, VisibilityBadge } from '../../components/ui/domain'
import { l, useI18n, type L } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import type { Foot, Position } from '../../lib/types'

const TAG_POOL: L[] = [
  l('مراوغة', 'Dribbling'), l('سرعة', 'Pace'), l('قدم يسرى', 'Left foot'), l('تمرير', 'Passing'), l('رؤية', 'Vision'), l('إنهاء', 'Finishing'),
  l('تحركات', 'Movement'), l('ألعاب هوائية', 'Aerial'), l('قيادة', 'Leadership'), l('تسديد بعيد', 'Long shots'), l('ضغط عالٍ', 'High press'), l('كرات ثابتة', 'Set pieces'),
]

export default function PlayerProfileEditPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const player = sel.player(state, JOURNEY_PLAYER_ID)
  const [form, setForm] = useState(() => ({
    position: player?.position ?? 'W',
    secondary: player?.secondary ?? '',
    foot: player?.foot ?? 'right',
    heightCm: player?.heightCm ?? 170,
    weightKg: player?.weightKg ?? 60,
    jersey: player?.jersey ?? 10,
    bioAr: player?.bio.ar ?? '',
    bioEn: player?.bio.en ?? '',
    tags: player?.tags.map((x) => x.en) ?? [],
  }))
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (!player) return <EmptyState title={t('الملف غير موجود', 'Profile not found')} />
  const academy = sel.academy(state, player.academyId)
  const positions = (Object.keys(POSITION_LABEL) as Position[]).map((p) => ({ value: p, label: tl(POSITION_LABEL[p]) }))
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const tagsL = TAG_POOL.filter((x) => form.tags.includes(x.en))

  const preview = { ...player, position: form.position as Position, foot: form.foot as Foot, jersey: form.jersey, tags: tagsL }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.heightCm < 120 || form.heightCm > 215) errs.height = t('أدخل طولًا بين ١٢٠ و٢١٥ سم', 'Enter a height between 120 and 215 cm')
    if (form.weightKg < 30 || form.weightKg > 120) errs.weight = t('أدخل وزنًا بين ٣٠ و١٢٠ كجم', 'Enter a weight between 30 and 120 kg')
    if (form.jersey < 1 || form.jersey > 99) errs.jersey = t('رقم بين ١ و٩٩', 'Number between 1 and 99')
    if (form.bioAr.trim().length < 20) errs.bio = t('اكتب نبذة لا تقل عن ٢٠ حرفًا', 'Write a bio of at least 20 characters')
    setErrors(errs)
    if (Object.keys(errs).length) return
    actions.updatePlayer(player.id, {
      position: form.position as Position,
      secondary: (form.secondary || undefined) as Position | undefined,
      foot: form.foot as Foot,
      heightCm: form.heightCm,
      weightKg: form.weightKg,
      jersey: form.jersey,
      bio: { ar: form.bioAr, en: form.bioEn || form.bioAr },
      tags: tagsL,
    })
    toast({ title: t('تم حفظ ملفك الرياضي', 'Sports profile saved'), body: t('تظهر التغييرات في ملفك العام بحسب إعدادات الخصوصية.', 'Changes appear on your public profile according to privacy settings.'), tone: 'ok' })
  }

  return (
    <>
      <PageHeader title={t('تعديل الملف الرياضي', 'Edit sports profile')} subtitle={t('حدّث معلوماتك الرياضية. بعض الحقول تديرها الأكاديمية أو ولي الأمر.', 'Update your sports information. Some fields are managed by the academy or your guardian.')} crumbs={[{ label: t('لوحتي', 'My dashboard'), to: '/player' }, { label: t('الملف الرياضي', 'Sports profile') }]} />
      <ScreenState requiredRoles={['player']}>
        <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6 min-w-0">
            <Card>
              <CardHeader title={t('المعلومات الرياضية', 'Sports information')} icon={UserCircle} />
              <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
                <Field label={t('المركز الأساسي', 'Primary position')} htmlFor="pos">
                  <Select id="pos" value={form.position} onChange={(e) => set('position', e.target.value as Position)} options={positions} />
                </Field>
                <Field label={t('المركز الثانوي', 'Secondary position')} htmlFor="pos2">
                  <Select id="pos2" value={form.secondary} onChange={(e) => set('secondary', e.target.value as Position | '')} options={[{ value: '', label: t('لا يوجد', 'None') }, ...positions]} />
                </Field>
                <div className="sm:col-span-2">
                  <RadioGroup
                    name="foot"
                    legend={t('القدم المفضلة', 'Preferred foot')}
                    value={form.foot}
                    onChange={(v) => set('foot', v)}
                    inline
                    options={[
                      { value: 'right', label: t('اليمنى', 'Right') },
                      { value: 'left', label: t('اليسرى', 'Left') },
                      { value: 'both', label: t('كلتاهما', 'Both') },
                    ]}
                  />
                </div>
                <Field label={t('الطول (سم)', 'Height (cm)')} htmlFor="h" error={errors.height}>
                  <Input id="h" type="number" inputMode="numeric" value={form.heightCm} aria-invalid={!!errors.height} onChange={(e) => set('heightCm', Number(e.target.value))} />
                </Field>
                <Field label={t('الوزن (كجم)', 'Weight (kg)')} htmlFor="w" error={errors.weight}>
                  <Input id="w" type="number" inputMode="numeric" value={form.weightKg} aria-invalid={!!errors.weight} onChange={(e) => set('weightKg', Number(e.target.value))} />
                </Field>
                <Field label={t('رقم القميص', 'Jersey number')} htmlFor="j" error={errors.jersey}>
                  <Input id="j" type="number" inputMode="numeric" value={form.jersey} aria-invalid={!!errors.jersey} onChange={(e) => set('jersey', Number(e.target.value))} />
                </Field>
              </div>
            </Card>
            <Card>
              <CardHeader title={t('النبذة والمهارات', 'Bio & strengths')} />
              <div className="grid gap-4 px-5 pb-5">
                <Field label={t('النبذة بالعربية', 'Bio (Arabic)')} htmlFor="bar" error={errors.bio}>
                  <Textarea id="bar" dir="rtl" value={form.bioAr} aria-invalid={!!errors.bio} onChange={(e) => set('bioAr', e.target.value)} maxLength={280} />
                </Field>
                <Field label={t('النبذة بالإنجليزية', 'Bio (English)')} htmlFor="ben" hint={`${form.bioEn.length}/280`}>
                  <Textarea id="ben" dir="ltr" value={form.bioEn} onChange={(e) => set('bioEn', e.target.value)} maxLength={280} />
                </Field>
                <div>
                  <p className="mb-2 text-[13px] font-bold">{t('المهارات المميزة (حتى ٤)', 'Key strengths (up to 4)')}</p>
                  <div className="flex flex-wrap gap-2">
                    {TAG_POOL.map((tag) => {
                      const on = form.tags.includes(tag.en)
                      return (
                        <Chip
                          key={tag.en}
                          selected={on}
                          onClick={() => {
                            if (!on && form.tags.length >= 4) return toast({ title: t('الحد الأقصى ٤ مهارات', 'Maximum of 4 strengths'), tone: 'warn' })
                            set('tags', on ? form.tags.filter((x) => x !== tag.en) : [...form.tags, tag.en])
                          }}
                        >
                          {tl(tag)}
                        </Chip>
                      )
                    })}
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <CardHeader title={t('حقول تديرها الأكاديمية وولي الأمر', 'Fields managed by academy & guardian')} icon={Lock} />
              <div className="px-5 pb-5">
                <KeyValue
                  items={[
                    { k: t('الاسم', 'Name'), v: tl(player.name) },
                    { k: t('سنة الميلاد', 'Birth year'), v: <span className="num">{player.birthYear}</span> },
                    { k: t('الأكاديمية', 'Academy'), v: tl(academy?.name) },
                    { k: t('الظهور', 'Visibility'), v: <VisibilityBadge v={player.visibility} /> },
                  ]}
                />
                <p className="mt-3 text-[12.5px] text-ink-2">{t('لتغيير هذه الحقول تواصل مع أكاديميتك؛ إعدادات الظهور يتحكم بها ولي أمرك.', 'Contact your academy to change these fields; visibility is controlled by your guardian.')}</p>
              </div>
            </Card>
          </div>
          <aside className="space-y-4">
            <p className="text-[13px] font-bold text-ink-2">{t('معاينة البطاقة', 'Card preview')}</p>
            <PlayerCard player={preview} academy={academy} />
            <Callout tone="info">{t(`يظهر طولك ${n(form.heightCm)} سم ووزنك للكشافين الموثقين فقط عند السماح بذلك.`, `Your height (${n(form.heightCm)} cm) and weight are shown to verified scouts only when permitted.`)}</Callout>
            <Button type="submit" block size="lg" icon={Save}>{t('حفظ التغييرات', 'Save changes')}</Button>
          </aside>
        </form>
      </ScreenState>
    </>
  )
}
