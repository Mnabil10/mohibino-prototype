import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Cpu, FileVideo, Film, Lightbulb, Lock, Scissors, Send, ShieldCheck, Sparkles, Upload as UploadIcon, Wand2, X } from 'lucide-react'
import { Button, DateField, Field, Input, ProgressBar, RadioGroup, Select } from '../../components/ui/primitives'
import { Callout, useToast } from '../../components/ui/feedback'
import { SigFrame, SpotlightHero, StageGate, StageSection, useSigStatus } from '../../components/signature/core'
import { FileUpload } from '../../components/ui/domain'
import { useI18n } from '../../lib/i18n'
import { sel, useStore } from '../../lib/store'

export default function MediaUploadPage() {
  const { state, actions } = useStore()
  const { t, tl, n } = useI18n()
  const status = useSigStatus()
  const navigate = useNavigate()
  const toast = useToast()
  // The coach films and uploads from the phone (/coach/upload); the media studio keeps the desktop flow (/media/upload).
  const inCoach = useLocation().pathname.startsWith('/coach')
  const base = inCoach ? '/coach' : '/media'
  const [length, setLength] = useState<'half' | 'full'>(inCoach ? 'half' : 'full')
  const academyId = sel.currentAcademyId(state)
  const teams = state.teams.filter((tm) => tm.academyId === academyId)
  const [kind, setKind] = useState<'match' | 'training'>('match')
  const [teamId, setTeamId] = useState(teams.find((tm) => tm.id === 't-u15')?.id ?? teams[0]?.id ?? '')
  const [opponent, setOpponent] = useState('')
  const [date, setDate] = useState('2026-11-29')
  const [titleAr, setTitleAr] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [edited, setEdited] = useState(false)
  const [file, setFile] = useState<{ name: string; sizeMb: number } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const team = sel.team(state, teamId)

  // Auto-suggest a bilingual title from team + opponent until the user edits it.
  const suggestedAr = !team ? '' : kind === 'training' ? `حصة تدريبية — ${team.name.ar}` : `${team.name.ar} ضد ${opponent || '…'}`
  const suggestedEn = !team ? '' : kind === 'training' ? `Training session — ${team.name.en}` : `${team.name.en} vs ${opponent || '…'}`
  const shownAr = edited ? titleAr : suggestedAr
  const shownEn = edited ? titleEn : suggestedEn
  const startEdit = () => {
    if (!edited) {
      setTitleAr(suggestedAr)
      setTitleEn(suggestedEn)
      setEdited(true)
    }
  }

  useEffect(() => () => window.clearInterval(timer.current), [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!shownAr.trim() || shownAr.includes('…')) errs.title = t('أدخل عنوانًا واضحًا للفيديو', 'Enter a clear video title')
    if (kind === 'match' && !opponent.trim()) errs.opponent = t('أدخل اسم الخصم', 'Enter the opponent')
    if (!teamId) errs.team = t('اختر الفريق', 'Choose a team')
    if (!file) errs.file = t('اختر ملف الفيديو أو استخدم الملف التجريبي', 'Choose a video file or use the sample file')
    setErrors(errs)
    if (Object.keys(errs).length) {
      toast({ title: t('يرجى إكمال الحقول المطلوبة', 'Please complete the required fields'), tone: 'warn' })
      return
    }
    setUploading(0)
    let p = 0
    timer.current = window.setInterval(() => {
      p = Math.min(100, p + 14)
      setUploading(p)
      if (p >= 100) {
        window.clearInterval(timer.current)
        const id = actions.uploadVideo({
          title: { ar: shownAr, en: shownEn || shownAr },
          kind,
          teamId,
          opponent: kind === 'match' ? { ar: opponent, en: opponent } : undefined,
          date,
          fileName: file!.name,
          sizeMb: file!.sizeMb,
          durationSec: length === 'full' ? 5400 : 2700,
        })
        toast({ title: t('اكتمل الرفع (محاكاة)', 'Upload complete (simulated)'), body: t('بدأ التحليل بالذكاء الاصطناعي', 'AI analysis has started'), tone: 'ok' })
        navigate(`${base}/processing/${id}`)
      }
    }, 200)
  }

  const nextSteps = inCoach
    ? [
        { icon: Cpu, title: t('الذكاء الاصطناعي يقترح اللقطات', 'AI suggests the clips'), body: t('لكل لاعب عبر رقم القميص وقائمة الفريق.', 'For each player, via jersey number and the roster.') },
        { icon: Scissors, title: t('أنت تعتمد', 'You approve'), body: t('لا تصل أي لقطة للأسرة قبل قرارك.', 'No clip reaches a family before you decide.') },
        { icon: Film, title: t('ريل العائلة', 'The family reel'), body: t('اللقطات المعتمدة تذهب تلقائيًا لريل كل أسرة وافقت على الملف — خاص.', 'Approved clips go straight to the reel of every family that consented — private.') },
        { icon: Send, title: t('ملخص عام؟ اختياري', 'Public highlight? Optional'), body: t('فقط لمن لديهم موافقة نشر منفصلة.', 'Only for players with separate publishing consent.') },
      ]
    : [
    { icon: Cpu, title: t('الذكاء الاصطناعي يلتقط اللحظات', 'The AI finds the moments'), body: t('تقطيع المشاهد ورصد الأهداف والمراوغات والتعرّف على اللاعبين.', 'Scene cuts, goals, dribbles and player identification.') },
    { icon: Scissors, title: t('المدرب يعتمد', 'The coach approves'), body: t('لا تُستخدم أي لقطة قبل مراجعة بشرية.', 'No clip is used before human review.') },
    { icon: Wand2, title: t('أنت تصنع الملخص', 'You craft the highlight'), body: t('ترتيب اللحظات وهوية الأكاديمية.', 'Order the moments and add academy branding.') },
    { icon: Send, title: t('على المسرح', 'On stage'), body: t('يُنشر ويُرفق بملفات من لديهم موافقة نشر فقط.', 'Published and attached only to players with publishing consent.') },
      ]

  return (
    <StageGate requiredRoles={inCoach ? ['coach', 'academy_owner'] : ['media_manager', 'academy_owner']}>
      <div className="space-y-6">
        <SpotlightHero
          status={status}
          compact
          eyebrow={inCoach ? t('مركز التدريب · صوّر وارفع', 'Training center · Film & upload') : t('استوديو اللحظات · أضف مباراة', 'Moments studio · Add a match')}
          title={inCoach ? t('صوّر المباراة بموبايلك', 'Film the match on your phone') : t('أضف مباراة — ودع اللحظات تظهر', 'Add a match — let the moments surface')}
          subtitle={inCoach ? t('دون كاميرا خاصة. الذكاء الاصطناعي يقترح لقطات لكل لاعب، وأنت تعتمدها، فتصل لريل كل أسرة.', 'No special camera. AI suggests clips for each player, you approve them, and they reach each family’s reel.') : t('سيحلل الذكاء الاصطناعي الفيديو ويقترح اللقطات، ثم يراجعها المدرب قبل أي نشر.', 'AI will analyse the video and suggest moments, then a coach reviews them before anything is published.')}
        />
        <SigFrame status={status} empty={{ icon: FileVideo, title: t('لا توجد فرق لرفع مبارياتها بعد', 'No teams to upload matches for yet'), body: t('أنشئ فريقًا في الأكاديمية أولًا، ثم أضف مباراته هنا.', 'Create a team in the academy first, then add its match here.') }}>
        <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <StageSection id="file-h" kicker={t('الخطوة ١', 'Step 1')} title={inCoach ? t('فيديو المباراة', 'Match video') : t('ملف المباراة', 'Match file')} meaning={inCoach ? t('شوط أو مباراة كاملة أو تقسيمة — من جانب الملعب.', 'A half, a full match or a scrimmage — from the touchline.') : t('ملف واحد للمباراة كاملة أو الحصة — حتى ٥ جيجابايت.', 'One file for the full match or session — up to 5 GB.')}>
              <div>
                {file ? (
                  <div className="flex items-center gap-3 rounded-2xl border border-line bg-inset p-4">
                    <span className="grid size-11 place-items-center rounded-xl bg-cyan-soft text-cyan-ink"><FileVideo className="size-5" aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-bold" dir="ltr">{file.name}</p>
                      <p className="text-[12.5px] text-ink-2 num">{n(file.sizeMb)} MB</p>
                    </div>
                    <Button variant="ghost" size="sm" icon={X} onClick={() => setFile(null)} disabled={uploading !== null}>{t('إزالة', 'Remove')}</Button>
                  </div>
                ) : (
                  <FileUpload phone={inCoach} sample={inCoach ? { name: 'u15_phone_half_2026-11-29.mp4', sizeMb: 1450 } : undefined} hint={inCoach ? t('فيديو الموبايل العادي يكفي (أفقي، ‎1080p‎). لا يُرفع أي ملف فعليًا في النموذج.', 'A normal phone video is enough (landscape, 1080p). Nothing is actually uploaded in the prototype.') : undefined} onFile={(f) => { setFile(f); setErrors((e) => ({ ...e, file: '' })) }} />
                )}
                {errors.file && <p role="alert" className="mt-2 text-[12px] font-semibold text-error-ink">{errors.file}</p>}
                {uploading !== null && (
                  <div className="mt-4" aria-live="polite">
                    <div className="mb-1.5 flex justify-between text-[13px] font-bold">
                      <span>{t('جارٍ الرفع…', 'Uploading…')}</span>
                      <span className="num">{n(uploading)}%</span>
                    </div>
                    <ProgressBar value={uploading} tone="cyan" label={t('تقدم الرفع', 'Upload progress')} />
                  </div>
                )}
              </div>
            </StageSection>

            <StageSection id="details-h" kicker={t('الخطوة ٢', 'Step 2')} title={t('تفاصيل المباراة', 'Match details')} meaning={t('يُقترح العنوان تلقائيًا من الفريق والخصم.', 'The title is suggested from the team and opponent.')}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <RadioGroup
                    name="kind"
                    legend={t('نوع الفيديو', 'Video type')}
                    value={kind}
                    onChange={setKind}
                    inline
                    options={[
                      { value: 'match', label: t('مباراة أو تقسيمة', 'Match or scrimmage'), description: t('رسمية أو ودية أو تقسيمة في الحصة', 'Official, friendly or an in-session scrimmage') },
                      { value: 'training', label: t('حصة تدريبية', 'Training session'), description: t('تمارين ومهارات فردية', 'Drills and individual skills') },
                    ]}
                  />
                </div>
                <div className="sm:col-span-2">
                  <RadioGroup
                    name="length"
                    legend={t('ماذا صوّرت؟', 'What did you film?')}
                    value={length}
                    onChange={setLength}
                    inline
                    options={[
                      { value: 'half', label: t('شوط أو جزء', 'A half or part'), description: t('حتى ٤٥ دقيقة', 'Up to 45 minutes') },
                      { value: 'full', label: t('المباراة كاملة', 'The full match'), description: t('حتى ٩٠ دقيقة', 'Up to 90 minutes') },
                    ]}
                  />
                </div>
                <Field label={t('الفريق', 'Team')} htmlFor="team" required error={errors.team}>
                  <Select id="team" value={teamId} onChange={(e) => setTeamId(e.target.value)} options={teams.map((tm) => ({ value: tm.id, label: tl(tm.name) }))} />
                </Field>
                {kind === 'match' ? (
                  <Field label={t('الخصم', 'Opponent')} htmlFor="opp" required error={errors.opponent}>
                    <Input id="opp" value={opponent} aria-invalid={!!errors.opponent} onChange={(e) => setOpponent(e.target.value)} placeholder={t('مثال: صقور الدلتا', 'e.g. Delta Falcons')} />
                  </Field>
                ) : (
                  <div />
                )}
                <Field label={t('تاريخ التصوير', 'Recorded on')} htmlFor="date">
                  <DateField id="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </Field>
                <div />
                <Field label={t('العنوان بالعربية', 'Title (Arabic)')} htmlFor="tar" required error={errors.title} hint={!edited ? t('مقترح تلقائيًا — يمكنك تعديله', 'Auto-suggested — you can edit it') : undefined}>
                  <Input id="tar" dir="rtl" value={shownAr} aria-invalid={!!errors.title} onFocus={startEdit} onChange={(e) => { startEdit(); setTitleAr(e.target.value) }} />
                </Field>
                <Field label={t('العنوان بالإنجليزية', 'Title (English)')} htmlFor="ten">
                  <Input id="ten" dir="ltr" value={shownEn} onFocus={startEdit} onChange={(e) => { startEdit(); setTitleEn(e.target.value) }} />
                </Field>
              </div>
            </StageSection>
          </div>

          <aside className="space-y-4">
            {inCoach ? (
              <Callout tone="ok" icon={Lock} title={t('الريل خاص بالأسرة', 'The reel is private to the family')}>
                {t('اللقطات المعتمدة تصل فقط لأسر من وافقوا على الملف. لا يُنشر شيء للعامة دون موافقة النشر.', 'Approved clips reach only families who consented to the profile. Nothing goes public without publishing consent.')}
              </Callout>
            ) : (
              <Callout tone="ok" icon={ShieldCheck} title={t('النشر يحترم الموافقات', 'Publishing respects consent')}>
                {t('اللاعبون الذين لا يملكون موافقة نشر من ولي الأمر يُستبعدون تلقائيًا من أي ملخص منشور.', 'Players without guardian publishing consent are automatically excluded from any published highlight.')}
              </Callout>
            )}
            <Callout tone="info" icon={Lightbulb} title={t('نصائح تصوير بالموبايل', 'Phone filming tips')}>
              <ul className="list-disc space-y-0.5 ps-4">
                <li>{t('صوّر أفقيًا من عند خط المنتصف ومن مكان مرتفع إن أمكن.', 'Film in landscape from the halfway line, from higher ground if you can.')}</li>
                <li>{t('ثبّت الموبايل على حامل أو سور ولا تقرّب الصورة.', 'Prop the phone on a stand or a fence and don’t zoom.')}</li>
                <li>{t('أرقام قمصان واضحة تساعد الذكاء الاصطناعي على التعرّف على اللاعبين.', 'Clear shirt numbers help the AI recognise players.')}</li>
              </ul>
            </Callout>
            <Callout tone="gold" title={t('معالجة محاكاة', 'Simulated processing')}>
              {t('لا يتم رفع أي ملف فعليًا ولا تُستخدم خدمة ذكاء اصطناعي حقيقية في هذا النموذج.', 'No file is actually uploaded and no real AI service is used in this prototype.')}
            </Callout>
            <section className="panel p-4" aria-labelledby="next-h">
              <h2 id="next-h" className="flex items-center gap-2 text-[14px] font-extrabold"><Sparkles className="size-4 text-[var(--role-ink)]" aria-hidden />{t('ما الذي سيحدث بعد ذلك؟', 'What happens next?')}</h2>
              <ol className="relative mt-3 space-y-3 border-s border-line ps-4">
                {nextSteps.map((st, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -start-[27px] top-0 grid size-6 place-items-center rounded-full border border-line bg-surface-2 text-[var(--role-ink)]"><st.icon className="size-3.5" aria-hidden /></span>
                    <p className="text-[13px] font-extrabold">{st.title}</p>
                    <p className="text-[12px] text-ink-2">{st.body}</p>
                  </li>
                ))}
              </ol>
            </section>
            <Button type="submit" size="lg" block icon={UploadIcon} loading={uploading !== null}>
              {t('رفع وبدء التحليل', 'Upload & start analysis')}
            </Button>
          </aside>
        </form>
        </SigFrame>
      </div>
    </StageGate>
  )
}
