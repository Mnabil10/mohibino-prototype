import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ArrowRight, Check, Lock, Plus, Trophy, X } from 'lucide-react'
import { useI18n, l, type L } from '../../lib/i18n'
import { useStore } from '../../lib/store'
import type { Fixture, Tournament } from '../../lib/types'
import { Button, Card, Checkbox, Chip, DateField, Field, Input, RadioGroup, Select, Toggle } from '../../components/ui/primitives'
import { Callout, Skeleton, useToast } from '../../components/ui/feedback'
import { KeyValue } from '../../components/ui/domain'
import { JourneyRail, SigFrame, SpotlightHero, StageGate, useSigStatus, type RailStage } from '../../components/signature/core'
import { TOURNAMENT_CAPACITY } from './_shared'

type Team = Tournament['teams'][number]

function addDays(iso: string, n: number) {
  const dt = new Date(iso)
  dt.setDate(dt.getDate() + n)
  return dt.toISOString().slice(0, 10)
}

function generateFixtures(teams: Team[], format: Tournament['format'], start: string, venue: L): Fixture[] {
  const pairs: [Team, Team, L][] = []
  if (format === 'knockout') {
    for (let i = 0; i + 1 < teams.length; i += 2) pairs.push([teams[i], teams[i + 1], l('الدور الأول', 'Round 1')])
  } else {
    const groups = format === 'league' ? ['L'] : Array.from(new Set(teams.map((x) => x.group)))
    groups.forEach((g) => {
      const gs = format === 'league' ? teams : teams.filter((x) => x.group === g)
      for (let i = 0; i < gs.length; i++)
        for (let j = i + 1; j < gs.length; j++) pairs.push([gs[i], gs[j], format === 'league' ? l('الدوري', 'League') : l(`المجموعة ${g}`, `Group ${g}`)])
    })
  }
  const times = ['16:00', '18:00', '20:00']
  return pairs.map(([h, a, round], i) => ({ id: `fx-${Date.now().toString(36)}-${i}`, round, home: h.id, away: a.id, date: addDays(start, Math.floor(i / 3)), time: times[i % 3], venue }))
}

export default function TournamentSetup() {
  const { state, actions } = useStore()
  const { t, tl } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const status = useSigStatus()
  const [step, setStep] = useState(0)
  const [b, setB] = useState({ nameAr: 'كأس الشتاء للناشئين', nameEn: 'Winter Youth Cup', city: 'cairo', venueAr: 'ملاعب موهبينو', venueEn: 'MOHIBINO Fields', start: '2027-01-08', end: '2027-01-11', age: 'U15' })
  const [format, setFormat] = useState<Tournament['format']>('groups_knockout')
  const [size, setSize] = useState(String(TOURNAMENT_CAPACITY))
  const [academies, setAcademies] = useState<string[]>(['a-nokhba', 'a-sahel', 'a-suqoor'])
  const [custom, setCustom] = useState<string[]>(['أكاديمية الأفق'])
  const [newTeam, setNewTeam] = useState('')
  const [filming, setFilming] = useState(true)
  const [featured, setFeatured] = useState(true)
  const cities: Record<string, L> = { cairo: l('القاهرة', 'Cairo'), giza: l('الجيزة', 'Giza'), alexandria: l('الإسكندرية', 'Alexandria'), tanta: l('طنطا', 'Tanta'), mansoura: l('المنصورة', 'Mansoura') }
  const steps = [t('الأساسيات', 'Basics'), t('النظام', 'Format'), t('الفرق', 'Teams'), t('الإعلام والموافقات', 'Media & consent'), t('المراجعة', 'Review')]
  const totalTeams = academies.length + custom.length
  const basicsValid = b.nameAr.trim() && b.nameEn.trim() && b.start && b.end && b.end >= b.start
  const canNext = step === 0 ? !!basicsValid : step === 2 ? totalTeams >= 2 : true
  const formatLabel: Record<Tournament['format'], string> = { groups_knockout: t('مجموعات ثم خروج المغلوب', 'Groups + knockout'), league: t('دوري', 'League'), knockout: t('خروج المغلوب', 'Knockout') }

  const create = () => {
    const teams: Team[] = [
      ...academies.map((id, i) => ({ id: `nt-${id}`, name: l(`${state.academies.find((a) => a.id === id)?.short.ar} ${b.age.replace('U', 'تحت ')}`, `${state.academies.find((a) => a.id === id)?.short.en} ${b.age}`), academyId: id, group: i % 2 === 0 ? 'A' : 'B' })),
      ...custom.map((c, i) => ({ id: `nt-c${i}`, name: l(c, c), group: (academies.length + i) % 2 === 0 ? 'A' : 'B' })),
    ]
    const venue = l(b.venueAr, b.venueEn)
    actions.addTournament({
      name: l(b.nameAr, b.nameEn),
      city: cities[b.city],
      venue,
      start: b.start,
      end: b.end,
      ageGroup: b.age,
      format,
      status: 'registration',
      teams,
      fixtures: generateFixtures(teams, format, b.start, venue),
      featuredPlayerIds: [],
      hue: 140 + ((state.tournaments.length * 37) % 80),
      about: l('بطولة جديدة أنشئت عبر معالج موهبينو.', 'A new tournament created with the MOHIBINO wizard.'),
      sponsors: [],
    })
    toast({ title: t('تم إنشاء البطولة', 'Tournament created'), body: t('تم توليد جدول المباريات تلقائيًا', 'Fixtures were generated automatically') })
    navigate('/tournament/fixtures')
  }

  const captions = [t('الاسم والمكان والتواريخ', 'Name, place & dates'), t('مجموعات أو دوري', 'Groups or league'), t(`${totalTeams} فرق`, `${totalTeams} teams`), t('الموافقة إلزامية', 'Consent is mandatory'), t('ثم يُولَّد الجدول', 'Then fixtures generate')]

  return (
    <StageGate requiredRoles={['organizer']}>
      <div className="space-y-6">
        <SpotlightHero
          compact
          status={status}
          eyebrow={t('غرفة يوم المباراة · بطولة جديدة', 'Matchday control · New tournament')}
          title={t('إنشاء بطولة', 'Set up a tournament')}
          subtitle={t('خمس خطوات لإطلاق بطولة مع جدول وتغطية إعلامية تراعي موافقات الأسر.', 'Five steps to launch a tournament with fixtures and consent-aware media coverage.')}
        />
        <div className="panel p-4">
          <JourneyRail label={t('خطوات الإعداد', 'Setup steps')} stages={steps.map((label, i): RailStage => ({ id: String(i), label, caption: captions[i], state: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))} />
        </div>
        <SigFrame status={status} skeleton={<Skeleton className="mx-auto h-96 max-w-3xl" />}>
        <Card className="mx-auto max-w-3xl p-5 sm:p-6">
          <h2 className="mb-5 text-[18px] font-extrabold">{steps[step]}</h2>
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('الاسم بالعربية', 'Name (Arabic)')} htmlFor="n-ar" required><Input id="n-ar" dir="rtl" value={b.nameAr} onChange={(e) => setB({ ...b, nameAr: e.target.value })} aria-invalid={!b.nameAr.trim()} /></Field>
              <Field label={t('الاسم بالإنجليزية', 'Name (English)')} htmlFor="n-en" required><Input id="n-en" dir="ltr" value={b.nameEn} onChange={(e) => setB({ ...b, nameEn: e.target.value })} aria-invalid={!b.nameEn.trim()} /></Field>
              <Field label={t('المدينة', 'City')} htmlFor="city"><Select id="city" value={b.city} onChange={(e) => setB({ ...b, city: e.target.value })} options={Object.entries(cities).map(([k, v]) => ({ value: k, label: tl(v) }))} /></Field>
              <Field label={t('الفئة العمرية', 'Age group')} htmlFor="age"><Select id="age" value={b.age} onChange={(e) => setB({ ...b, age: e.target.value })} options={['U13', 'U15', 'U17'].map((a) => ({ value: a, label: a }))} /></Field>
              <Field label={t('الملعب بالعربية', 'Venue (Arabic)')} htmlFor="v-ar"><Input id="v-ar" dir="rtl" value={b.venueAr} onChange={(e) => setB({ ...b, venueAr: e.target.value })} /></Field>
              <Field label={t('الملعب بالإنجليزية', 'Venue (English)')} htmlFor="v-en"><Input id="v-en" dir="ltr" value={b.venueEn} onChange={(e) => setB({ ...b, venueEn: e.target.value })} /></Field>
              <Field label={t('تاريخ البداية', 'Start date')} htmlFor="start"><DateField id="start" value={b.start} onChange={(e) => setB({ ...b, start: e.target.value })} /></Field>
              <Field label={t('تاريخ النهاية', 'End date')} htmlFor="end" error={b.end < b.start ? t('يجب أن تكون بعد البداية', 'Must be after the start date') : undefined}><DateField id="end" value={b.end} onChange={(e) => setB({ ...b, end: e.target.value })} /></Field>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-5">
              <RadioGroup<Tournament['format']>
                name="format"
                legend={t('نظام البطولة', 'Tournament format')}
                value={format}
                onChange={setFormat}
                options={[
                  { value: 'groups_knockout', label: formatLabel.groups_knockout, description: t('مجموعتان ثم نصف نهائي ونهائي', 'Two groups then semi-finals and a final') },
                  { value: 'league', label: formatLabel.league, description: t('كل فريق يواجه الجميع', 'Every team plays every other team') },
                  { value: 'knockout', label: formatLabel.knockout, description: t('مباراة واحدة لكل دور', 'Single match per round') },
                ]}
              />
              <Field label={t('عدد الفرق المستهدف', 'Target number of teams')} htmlFor="size"><Select id="size" value={size} onChange={(e) => setSize(e.target.value)} options={['4', '8', '12', '16'].map((s) => ({ value: s, label: s }))} /></Field>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-5">
              <fieldset>
                <legend className="mb-2 text-[13px] font-bold">{t('دعوة أكاديميات على المنصة', 'Invite academies on the platform')}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {state.academies.map((a) => (
                    <div key={a.id} className="rounded-xl border border-line p-3">
                      <Checkbox checked={academies.includes(a.id)} onChange={(on) => setAcademies((xs) => (on ? [...xs, a.id] : xs.filter((x) => x !== a.id)))} label={tl(a.name)} description={a.verified ? t('موثقة', 'Verified') : t('بانتظار التحقق', 'Verification pending')} />
                    </div>
                  ))}
                </div>
              </fieldset>
              <div>
                <p className="mb-2 text-[13px] font-bold">{t('فرق خارج المنصة', 'Teams not on the platform')}</p>
                <div className="flex flex-wrap gap-2">
                  {custom.map((c) => <Chip key={c} onRemove={() => setCustom((xs) => xs.filter((x) => x !== c))}>{c}</Chip>)}
                </div>
                <div className="mt-3 flex gap-2">
                  <Input aria-label={t('اسم الفريق', 'Team name')} value={newTeam} onChange={(e) => setNewTeam(e.target.value)} placeholder={t('اسم الفريق', 'Team name')} onKeyDown={(e) => { if (e.key === 'Enter' && newTeam.trim()) { setCustom((xs) => [...xs, newTeam.trim()]); setNewTeam('') } }} />
                  <Button variant="dark" icon={Plus} disabled={!newTeam.trim()} onClick={() => { setCustom((xs) => [...xs, newTeam.trim()]); setNewTeam('') }}>{t('إضافة', 'Add')}</Button>
                </div>
              </div>
              <Callout tone={totalTeams >= 2 ? 'info' : 'warn'}>{t(`${totalTeams} فرق من أصل ${size} مستهدفة. ستصل الدعوات للأكاديميات كإشعار (محاكاة).`, `${totalTeams} of ${size} target teams. Academies receive the invitation as a notification (simulated).`)}</Callout>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-5">
              <Toggle checked={filming} onChange={setFilming} label={t('تصوير المباريات كاملة', 'Film all matches')} description={t('تُرفع للمعالجة بالذكاء الاصطناعي مع مراجعة بشرية', 'Uploaded for AI processing with human review')} />
              <Toggle checked={featured} onChange={setFeatured} label={t('إبراز المواهب في صفحة البطولة', 'Feature talent on the tournament page')} description={t('فقط اللاعبون الذين لديهم موافقة نشر', 'Only players with publishing consent')} />
              <div className="flex items-start justify-between gap-4 rounded-2xl border border-emerald/40 bg-emerald-soft p-4">
                <div>
                  <p className="flex items-center gap-2 text-[14px] font-bold"><Lock className="size-4" aria-hidden /> {t('الملخصات تتطلب موافقة ولي الأمر', 'Highlights require guardian consent')}</p>
                  <p className="mt-1 text-[12.5px] text-ink-2">{t('إعداد إلزامي على مستوى المنصة ولا يمكن إيقافه.', 'A mandatory platform-level setting that cannot be turned off.')}</p>
                </div>
                <span className="grid size-7 place-items-center rounded-full bg-emerald text-navy"><Check className="size-4" aria-label={t('مفعل', 'On')} /></span>
              </div>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-4">
              <KeyValue
                items={[
                  { k: t('الاسم', 'Name'), v: t(b.nameAr, b.nameEn) },
                  { k: t('المكان', 'Location'), v: `${tl(cities[b.city])} · ${t(b.venueAr, b.venueEn)}` },
                  { k: t('التواريخ', 'Dates'), v: <span className="num">{b.start} → {b.end}</span> },
                  { k: t('الفئة', 'Age group'), v: b.age },
                  { k: t('النظام', 'Format'), v: formatLabel[format] },
                  { k: t('الفرق', 'Teams'), v: <span className="num">{totalTeams}</span> },
                  { k: t('التصوير', 'Filming'), v: filming ? t('مفعل', 'On') : t('متوقف', 'Off') },
                  { k: t('إبراز المواهب', 'Featured talent'), v: featured ? t('مفعل', 'On') : t('متوقف', 'Off') },
                ]}
              />
              <Callout tone="gold" icon={Trophy}>{t('سيتم توليد جدول المباريات تلقائيًا ويمكنك تعديله لاحقًا.', 'Fixtures will be generated automatically and can be edited later.')}</Callout>
            </div>
          )}
          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-between">
            <Button variant="secondary" icon={X} onClick={() => (step === 0 ? navigate('/tournament') : setStep(step - 1))}>{step === 0 ? t('إلغاء', 'Cancel') : t('رجوع', 'Back')}</Button>
            {step < steps.length - 1 ? (
              <Button iconEnd={ArrowRight} disabled={!canNext} onClick={() => setStep(step + 1)}>{t('التالي', 'Next')}</Button>
            ) : (
              <Button icon={Trophy} onClick={create}>{t('إنشاء البطولة وفتح التسجيل', 'Create & open registration')}</Button>
            )}
          </div>
        </Card>
        </SigFrame>
      </div>
    </StageGate>
  )
}
