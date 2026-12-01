import { useState, type FormEvent } from 'react'
import { ArrowRight, Eye, Lock, Save, ShieldCheck, UserCircle } from 'lucide-react'
import { Button, Chip, Field, Input, LinkButton, RadioGroup, Select, Textarea } from '../../components/ui/primitives'
import { EmptyState, useToast } from '../../components/ui/feedback'
import { VisibilityBadge } from '../../components/ui/domain'
import { JerseyBadge, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { TalentPassport } from '../../components/signature/talent'
import { l, useI18n, type L } from '../../lib/i18n'
import { POSITION_LABEL } from '../../lib/seed'
import { JOURNEY_PLAYER_ID, sel, useStore } from '../../lib/store'
import { scoutingReadiness } from '../../lib/experience'
import type { Foot, Player, Position } from '../../lib/types'

const TAG_POOL: L[] = [
  l('مراوغة', 'Dribbling'), l('سرعة', 'Pace'), l('قدم يسرى', 'Left foot'), l('تمرير', 'Passing'), l('رؤية', 'Vision'), l('إنهاء', 'Finishing'),
  l('تحركات', 'Movement'), l('ألعاب هوائية', 'Aerial'), l('قيادة', 'Leadership'), l('تسديد بعيد', 'Long shots'), l('ضغط عالٍ', 'High press'), l('كرات ثابتة', 'Set pieces'),
]

/** Talent Passport editor — the player edits sporting identity and sees the passport update live. */
export default function PlayerProfileEditPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const toast = useToast()
  const status = useSigStatus()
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
  const team = sel.team(state, player.teamId)
  const positions = (Object.keys(POSITION_LABEL) as Position[]).map((p) => ({ value: p, label: tl(POSITION_LABEL[p]) }))
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const tagsL = TAG_POOL.filter((x) => form.tags.includes(x.en))

  const preview: Player = {
    ...player,
    position: form.position as Position,
    secondary: (form.secondary || undefined) as Position | undefined,
    foot: form.foot as Foot,
    jersey: form.jersey,
    heightCm: form.heightCm,
    weightKg: form.weightKg,
    bio: { ar: form.bioAr, en: form.bioEn || form.bioAr },
    tags: tagsL,
  }
  const readiness = scoutingReadiness(state, preview)
  const identity = readiness.items.find((i) => i.id === 'identity')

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
    toast({ title: t('تم حفظ جواز موهبتك', 'Talent Passport saved'), body: t('تظهر التغييرات في ملفك العام بحسب إعدادات الخصوصية التي يحددها ولي أمرك.', 'Changes appear on your public profile according to the privacy settings your guardian controls.'), tone: 'ok' })
  }

  return (
    <StageGate requiredRoles={['player']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          identity={<JerseyBadge number={form.jersey} name={player.name.en} hue={player.hue} size={80} />}
          eyebrow={t('جواز الموهبة · تحرير', 'Talent Passport · edit')}
          title={t('جهّز ملفك ليكون جاهزًا للكشّافين', 'Get your profile ready for scouts')}
          subtitle={t('هويتك الكروية كما يراها مدربك والكشّافون الموثّقون — كل تغيير يظهر فورًا في المعاينة.', 'Your football identity as your coach and verified scouts see it — every change shows instantly in the preview.')}
          stats={[
            { label: t('جاهزية الكشّافين', 'Scouting readiness'), value: `${n(readiness.score)}%`, hint: readiness.next ? tl(readiness.next.label) : t('مكتملة', 'Complete') },
            { label: t('الهوية الكروية', 'Football identity'), value: identity?.done ? t('مكتملة', 'Complete') : t('ناقصة', 'Incomplete'), hint: t('+١٠٪ عند اكتمالها', '+10% when complete') },
          ]}
          actions={<LinkButton to={`/p/${player.id}`} variant="outline-light" size="sm" icon={Eye}>{t('معاينة الملف العام', 'Preview public profile')}</LinkButton>}
        />

        <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <StageSection id="sport-h" kicker={t('عليك أنت', 'Your move')} title={t('هويتك الكروية', 'Your football identity')} meaning={t('المركز والقدم والقياسات هي أول ما يصفّي به الكشّافون.', 'Position, foot and measurements are the first filters scouts use.')}>
              <div className="grid gap-4 sm:grid-cols-2">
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
                <Field label={t('الوزن (كجم)', 'Weight (kg)')} htmlFor="w" error={errors.weight} hint={t('يظهر للكشّافين الموثّقين فقط', 'Shown to verified scouts only')}>
                  <Input id="w" type="number" inputMode="numeric" value={form.weightKg} aria-invalid={!!errors.weight} onChange={(e) => set('weightKg', Number(e.target.value))} />
                </Field>
                <Field label={t('رقم القميص', 'Jersey number')} htmlFor="j" error={errors.jersey}>
                  <Input id="j" type="number" inputMode="numeric" value={form.jersey} aria-invalid={!!errors.jersey} onChange={(e) => set('jersey', Number(e.target.value))} />
                </Field>
              </div>
            </StageSection>

            <StageSection id="bio-h" kicker={t('بكلماتك', 'In your words')} title={t('النبذة ونقاط القوة', 'Bio & strengths')} meaning={t('نبذة قصيرة وصادقة تساعد الكشّاف على فهم أسلوب لعبك قبل مشاهدة اللقطات.', 'A short, honest bio helps a scout understand your style before watching the clips.')}>
              <div className="grid gap-4">
                <Field label={t('النبذة بالعربية', 'Bio (Arabic)')} htmlFor="bar" error={errors.bio} hint={`${form.bioAr.length}/280`}>
                  <Textarea id="bar" dir="rtl" value={form.bioAr} aria-invalid={!!errors.bio} onChange={(e) => set('bioAr', e.target.value)} maxLength={280} />
                </Field>
                <Field label={t('النبذة بالإنجليزية', 'Bio (English)')} htmlFor="ben" hint={`${form.bioEn.length}/280`}>
                  <Textarea id="ben" dir="ltr" value={form.bioEn} onChange={(e) => set('bioEn', e.target.value)} maxLength={280} />
                </Field>
                <fieldset>
                  <legend className="mb-2 text-[13px] font-bold">{t('نقاط القوة (حتى ٤)', 'Key strengths (up to 4)')}</legend>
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
                </fieldset>
              </div>
            </StageSection>

            <StageSection id="locked-h" kicker={t('بيد الأكاديمية وولي الأمر', 'With your academy & guardian')} title={t('حقول محمية', 'Protected fields')} meaning={t('هذه الحقول تحميك: يغيّرها من يتحمّل مسؤوليتها فقط.', 'These fields protect you: only the people responsible for them can change them.')}>
              <dl className="grid gap-2 sm:grid-cols-2">
                {[
                  { k: t('الاسم', 'Name'), v: tl(player.name), why: t('تعدّله الأكاديمية وفق الوثائق الرسمية.', 'Changed by the academy from official documents.') },
                  { k: t('سنة الميلاد', 'Birth year'), v: <span className="num">{player.birthYear}</span>, why: t('تحدد فئتك العمرية؛ تثبّتها الأكاديمية.', 'Sets your age group; confirmed by the academy.') },
                  { k: t('الأكاديمية', 'Academy'), v: tl(academy?.name), why: t('أي تواصل مع الكشّافين يمر عبرها.', 'All scout contact goes through it.') },
                  { k: t('الظهور', 'Visibility'), v: <VisibilityBadge v={player.visibility} />, why: t('يقرره ولي أمرك من إعدادات الخصوصية.', 'Decided by your guardian in privacy settings.') },
                ].map((row, i) => (
                  <div key={i} className="rounded-2xl border border-line bg-surface-2 p-3">
                    <dt className="flex items-center gap-1.5 text-[12px] font-bold text-ink-2"><Lock className="size-3.5" aria-hidden />{row.k}</dt>
                    <dd className="mt-1 text-[14px] font-extrabold">{row.v}</dd>
                    <dd className="mt-1 text-[11.5px] text-ink-3">{row.why}</dd>
                  </div>
                ))}
              </dl>
            </StageSection>
          </div>

          <aside className="min-w-0 space-y-4 xl:sticky xl:top-[calc(var(--tb)+80px)] xl:self-start" aria-label={t('معاينة جواز الموهبة', 'Talent Passport preview')}>
            <p className="flex items-center gap-1.5 text-[13px] font-bold text-ink-2"><UserCircle className="size-4" aria-hidden />{t('معاينة حيّة لجواز موهبتك', 'Live preview of your Talent Passport')}</p>
            <TalentPassport status={status} state={state} player={preview} academy={academy} team={team} readiness={readiness.score} />
            <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface p-3 text-[12.5px] text-ink-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-ink" aria-hidden />
              {t(`طولك ${n(form.heightCm)} سم ووزنك يظهران للكشّافين الموثّقين فقط عندما يسمح ولي أمرك بذلك. لا تُعرض أي بيانات تواصل.`, `Your height (${n(form.heightCm)} cm) and weight are shown to verified scouts only when your guardian allows it. No contact details are ever shown.`)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="lg" icon={Save} className="flex-1">{t('حفظ جواز الموهبة', 'Save Talent Passport')}</Button>
              <LinkButton to="/player" size="lg" variant="secondary" iconEnd={ArrowRight}>{t('مركز مسيرتي', 'Career center')}</LinkButton>
            </div>
          </aside>
        </form>
      </div>
    </StageGate>
  )
}
